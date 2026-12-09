/* flow: flow matching on the same obstacle scene as `diff`. One action = a whole trajectory of 14 waypoints.
 * Clean c_i = upper Bézier at t = i/13; noisy n_i = c_i + seeded Gaussian offset (σ 85 px), clamped; ends pinned.
 * The "routes" are the paths each WAYPOINT takes from n_i to c_i in action space, not the arm's path:
 *   straight  p(τ) = (1−τ)·n_i + τ·c_i
 *   curved    p(τ) = O + cos(πτ/2)·(n_i − O) + sin(πτ/2)·(c_i − O),  O = (450, 230)
 * Step 5 integrates either route with n Euler steps x ← x + p′(k/n)/n (analytic p′) and shows the real mean
 * end-point distance to c_i over the 12 interior waypoints. */
DD.register('flow', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text, H = st.H;
  var SX = 120, SY = 230, GX = 780, GY = 230, OX = 450, OY = 230, NW = 13;
  var SEED = 580, HL = 6;              /* seed and highlighted waypoint picked so no noisy point sits on a label */

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function dOf(pts) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L'); }
  function dist(p, q) { return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])); }
  function halo(t, col) { DD.set(t, { stroke: col || C.bg, 'stroke-width': 5, 'stroke-linejoin': 'round' }); t.style.paintOrder = 'stroke'; return t; }
  function label(x, y, str, col, anchor, cls) { var t = halo(T(svg, x, y, str, cls || 'lab', anchor || 'middle')); if (col) t.style.fill = col; return t; }
  /* linear-time tween (st.anim is eased; equal speed matters here) */
  function run(dur, fn, done) {
    if (DD.reduce) { fn(1); if (done) done(); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) { stop(); if (done) done(); } });
  }

  /* ---------- geometry ---------- */
  var c = [], n = [], i, r = rng(SEED);
  for (i = 0; i <= NW; i++) { var t = i / NW; c.push([SX + (GX - SX) * t, (1 - t) * (1 - t) * SY + 2 * t * (1 - t) * 40 + t * t * GY]); }
  for (i = 0; i <= NW; i++) {
    if (i === 0 || i === NW) { n.push(c[i].slice()); continue; }
    var dx = gauss(r) * 85, dy = gauss(r) * 85;
    n.push([DD.clamp(c[i][0] + dx, 140, 760), DD.clamp(c[i][1] + dy, 60, 400)]);
  }
  function pStraight(k, tau) { return [n[k][0] + (c[k][0] - n[k][0]) * tau, n[k][1] + (c[k][1] - n[k][1]) * tau]; }
  function vStraight(k) { return [c[k][0] - n[k][0], c[k][1] - n[k][1]]; }
  function pCurved(k, tau) {
    var a = Math.cos(Math.PI * tau / 2), b = Math.sin(Math.PI * tau / 2);
    return [OX + a * (n[k][0] - OX) + b * (c[k][0] - OX), OY + a * (n[k][1] - OY) + b * (c[k][1] - OY)];
  }
  function vCurved(k, tau) {
    var w = Math.PI / 2, a = -w * Math.sin(w * tau), b = w * Math.cos(w * tau);
    return [a * (n[k][0] - OX) + b * (c[k][0] - OX), a * (n[k][1] - OY) + b * (c[k][1] - OY)];
  }
  function routePts(k, curved) { var p = [], q; for (q = 0; q <= 40; q++) p.push(curved ? pCurved(k, q / 40) : pStraight(k, q / 40)); return p; }
  function chainAt(curved, tau) {   /* S and G are pinned (the arc formula would swing them out) */
    var p = [c[0]], k; for (k = 1; k < NW; k++) p.push(curved ? pCurved(k, tau) : pStraight(k, tau));
    p.push(c[NW]); return p;
  }
  /* Euler walk of waypoint k: returns the N+1 iterates */
  function euler(k, curved, N) {
    var x = n[k][0], y = n[k][1], pts = [[x, y]], j, v;
    for (j = 0; j < N; j++) { v = curved ? vCurved(k, j / N) : vStraight(k); x += v[0] / N; y += v[1] / N; pts.push([x, y]); }
    return pts;
  }
  function meanErr(curved, N) {
    var e = 0, k, w;
    for (k = 1; k < NW; k++) { w = euler(k, curved, N); e += dist(w[N], c[k]); }
    return Math.round(e / (NW - 1));
  }

  /* ---------- drawing ---------- */
  s('circle', { cx: OX, cy: OY, r: 70, fill: '#0d1117', stroke: C.line, 'stroke-width': 2 }, svg);
  var labOb = T(svg, OX, 235, '障礙物', 'lab', 'middle'); halo(labOb, '#0d1117');

  var gGuide = s('g', { fill: 'none', 'stroke-linecap': 'round' }, svg), guides = [];
  for (i = 1; i < NW; i++) guides[i] = s('path', { stroke: C.soft, 'stroke-width': 1.3, 'stroke-opacity': 0.45, 'stroke-dasharray': '4 5' }, gGuide);
  var g6 = s('g', { fill: 'none', 'stroke-linecap': 'round' }, svg);   /* step 6: both routes of the highlighted waypoint */
  var g6Line = s('path', { d: dOf(routePts(HL, false)), stroke: C.ink, 'stroke-width': 2.5, 'stroke-dasharray': '6 5' }, g6);
  var g6Arc = s('path', { d: dOf(routePts(HL, true)), stroke: C.purple, 'stroke-width': 2.5, 'stroke-dasharray': '6 5' }, g6);

  function chain(col, rad, wid) {
    var o = { g: s('g', {}, svg), dots: [] }, k;
    o.path = s('path', { fill: 'none', stroke: col, 'stroke-width': wid, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, o.g);
    for (k = 1; k < NW; k++) o.dots[k] = s('circle', { r: rad, fill: col, stroke: C.bg, 'stroke-width': 1.5 }, o.g);
    o.set = function (pts) { o.path.setAttribute('d', dOf(pts)); for (var q = 1; q < NW; q++) DD.set(o.dots[q], { cx: pts[q][0].toFixed(1), cy: pts[q][1].toFixed(1) }); };
    o.col = function (cl) { o.path.setAttribute('stroke', cl); for (var q = 1; q < NW; q++) o.dots[q].setAttribute('fill', cl); };
    /* per-element opacity (group opacity left compositing artefacts in Chrome) */
    o.look = function (lineOp, dotOp, lineW) {
      DD.set(o.path, { 'stroke-opacity': lineOp, 'stroke-width': lineW || wid }); show(o.path, lineOp > 0);
      for (var q = 1; q < NW; q++) o.dots[q].setAttribute('opacity', dotOp);
    };
    return o;
  }
  var demo = chain(C.green, 5.5, 2.5), noisy = chain(C.orange, 5.5, 2), mov = chain(C.yellow, 6, 3);
  demo.set(c); noisy.set(n);

  /* step 5: Euler walk of the highlighted waypoint + its miss */
  var gEu = s('g', {}, svg);
  var euMiss = DD.line(gEu, 0, 0, 0, 0, C.red, 2.5, '5 4');
  var euPath = s('path', { fill: 'none', stroke: C.yellow, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, gEu), euDots = [];
  for (i = 0; i <= 10; i++) euDots.push(s('circle', { r: 3.2, fill: C.yellow }, gEu));
  var gOff = s('g', {}, svg);            /* markers for Euler end points that land outside the picture */

  /* step 3: velocity arrows on three waypoints (constant vectors on the straight route) */
  var VEL = [3, 9, 11], vmax = 0;
  VEL.forEach(function (k) { vmax = Math.max(vmax, dist(n[k], c[k])); });
  var VS = 70 / vmax, gVel = s('g', {}, svg);
  var arrows = VEL.map(function (k) { return DD.arrow(svg, gVel, 0, 0, 1, 1, C.yellow, 2.5); });

  s('circle', { cx: SX, cy: SY, r: 7, fill: C.soft, stroke: C.bg, 'stroke-width': 2 }, svg);
  s('circle', { cx: GX, cy: GY, r: 7, fill: C.green, stroke: C.bg, 'stroke-width': 2 }, svg);
  halo(T(svg, SX - 16, SY + 5, '起點', 'lab', 'end'));
  halo(T(svg, GX + 16, GY + 5, '目標', 'lab', 'start'));

  /* highlight rings */
  var ringN = s('circle', { cx: n[HL][0], cy: n[HL][1], r: 11, fill: 'none', stroke: C.orange, 'stroke-width': 2.5 }, svg);
  var ringC = s('circle', { cx: c[HL][0], cy: c[HL][1], r: 11, fill: 'none', stroke: C.green, 'stroke-width': 2.5 }, svg);

  /* labels */
  var labDemo = label(450, 112, '示範軌跡（這就是一個動作）', C.green);
  var labNoisy = label(0, 0, '雜訊軌跡', C.orange);
  var labRN = label(0, 0, '雜訊位置', C.orange), labRC = label(0, 0, '正確位置', C.green);
  var labVel = label(0, 0, '速度', C.yellow, 'start');
  var labArc = label(0, 0, '彎曲路線（示意）', C.soft);
  var lab6L = label(0, 0, '白線：直線（flow matching）', C.ink), lab6A = label(0, 0, '紫線：弧線（diffusion 常見）', C.purple);
  var labErr = label(450, 428, '', C.red, 'middle', 'num'), labOff = label(880, 428, '', C.mute, 'end', 'sm');
  function at(el, x, y, anchor) { DD.set(el, { x: x.toFixed(1), y: y.toFixed(1) }); if (anchor) el.setAttribute('text-anchor', anchor); }

  /* fixed label positions (picked for SEED / HL) */
  (function place() {
    var lo = 1, k; for (k = 2; k < NW; k++) if (n[k][1] > n[lo][1]) lo = k;
    at(labNoisy, n[lo][0], n[lo][1] + 26);
    at(labRN, n[HL][0], n[HL][1] + 30);
    at(labRC, c[HL][0], c[HL][1] - 20);
    var m = pCurved(HL, 0.5), ml = pStraight(HL, 0.5), ux = m[0] - ml[0], uy = m[1] - ml[1], L = Math.sqrt(ux * ux + uy * uy) || 1;
    ux /= L; uy /= L;
    var q2 = pCurved(HL, 0.2);
    at(labArc, q2[0] + 14, q2[1] + 5, 'start');        /* inside the lower part of the highlighted arc, below the obstacle */
    at(lab6A, n[HL][0] - 18, n[HL][1] + 36, 'end');
    var q = pStraight(HL, 0.08);
    at(lab6L, n[HL][0] + 18, n[HL][1] + 36, 'start');   /* colour-keyed pair under the noisy end of the highlighted waypoint */
  })();

  var sl = null, slN = null, chBox = null, slBox = null, slNBox = null, choice = null, auto = false, cur = -1, curved = true, nSteps = 2;

  function setup(o) {
    /* faint demo = a soft green band the moving chain lands on */
    show(demo.g, !!o.demo); if (o.demo === 'faint') demo.look(0.28, 0.45, 9); else demo.look(1, 1);
    show(noisy.g, !!o.noisy); if (o.noisy === 'faint') noisy.look(0, 0.4); else if (o.noisy === 'dots') noisy.look(0.3, 1); else noisy.look(1, 1);
    show(mov.g, !!o.mov);
    show(gGuide, !!o.guides);
    for (var k = 1; k < NW; k++) {
      guides[k].setAttribute('d', dOf(routePts(k, !!o.curvedGuides)));
      show(guides[k], o.guides === 'hl' ? k === HL : true);
      var hi = o.hl && k === HL;
      DD.set(guides[k], { 'stroke-opacity': hi ? 1 : 0.45, 'stroke-width': hi ? 2.2 : 1.3 });
    }
    show(g6, !!o.both); show(lab6L, !!o.both); show(lab6A, !!o.both);
    show(gEu, !!o.euler); show(gOff, !!o.euler); show(labErr, !!o.euler); show(labOff, !!o.euler);
    show(gVel, !!o.vel); show(labVel, !!o.vel);
    show(ringN, !!o.rings); show(ringC, !!o.rings && o.rings !== 'n'); show(labRN, o.rings === true); show(labRC, o.rings === true);
    show(labDemo, !!o.labDemo); show(labNoisy, !!o.labNoisy); show(labArc, !!o.labArc);
    if (slBox) slBox.style.display = o.slider ? '' : 'none';
    if (slNBox) slNBox.style.display = o.euler ? '' : 'none';
    if (chBox) chBox.style.display = o.euler ? '' : 'none';
    while (gOff.firstChild) gOff.removeChild(gOff.firstChild);
  }

  /* steps 3 and 4: the whole chain at progress tau along the chosen routes */
  function morph(isCurved, tau) {
    mov.set(chainAt(isCurved, tau)); mov.col(mix(C.orange, C.yellow, tau));
    if (!isCurved) VEL.forEach(function (k, j) {
      var p = pStraight(k, tau), v = vStraight(k);
      DD.set(arrows[j], { x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: (p[0] + v[0] * VS).toFixed(1), y2: (p[1] + v[1] * VS).toFixed(1) });
      if (j === 0) at(labVel, p[0] + v[0] * VS + 10, p[1] + v[1] * VS + 5);
    });
  }
  function setSl(v) { if (sl && Math.abs(sl.get() - v) > 1e-9) { auto = true; sl.set(v); auto = false; } }
  function playMorph(isCurved) {
    setSl(0); morph(isCurved, 0);
    run(3000, function (t) { morph(isCurved, t); setSl(Math.round(t * 100) / 100); });
  }

  /* step 5: Euler result; f in 0..1 = how much of the walk is shown (for the hop animation) */
  function renderEuler(f) {
    var N = nSteps, walks = [], k, ends = [], done = f * N, whole = Math.floor(done + 1e-9), u = done - whole, offN = 0;
    for (k = 0; k <= NW; k++) walks.push(k === 0 || k === NW ? null : euler(k, curved, N));
    for (k = 0; k <= NW; k++) {
      if (!walks[k]) { ends.push(c[k]); continue; }
      var w = walks[k], a = w[Math.min(whole, N)], b = w[Math.min(whole + 1, N)];
      ends.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
    mov.set(ends); mov.col(mix(C.orange, C.yellow, f));
    var hw = walks[HL], vis = hw.slice(0, Math.min(whole, N) + 1);
    if (whole < N) vis.push(ends[HL]);
    euPath.setAttribute('d', dOf(vis));
    euDots.forEach(function (d, j) { show(d, j <= N && j <= whole); if (j <= N) DD.set(d, { cx: hw[j][0].toFixed(1), cy: hw[j][1].toFixed(1) }); });
    var e = meanErr(curved, N), end = hw[N], miss = dist(end, c[HL]) > 0.5 && f >= 1;
    show(euMiss, miss); DD.set(euMiss, { x1: end[0].toFixed(1), y1: end[1].toFixed(1), x2: c[HL][0], y2: c[HL][1] });
    labErr.textContent = curved ? '平均偏差：' + e + '（示意）' : '平均偏差：' + e;
    labErr.style.fill = curved ? C.red : C.soft;
    while (gOff.firstChild) gOff.removeChild(gOff.firstChild);
    for (k = 1; k < NW; k++) {
      var p = ends[k], qx = DD.clamp(p[0], 10, 890), qy = DD.clamp(p[1], 10, H - 10);
      if (p[0] >= 0 && p[0] <= 900 && p[1] >= 0 && p[1] <= H) continue;   /* still (partly) visible */
      offN++;
      var ang = Math.atan2(p[1] - qy, p[0] - qx), ca = Math.cos(ang), sa = Math.sin(ang);
      s('path', { d: 'M' + (qx + 9 * ca).toFixed(1) + ',' + (qy + 9 * sa).toFixed(1) + ' L' + (qx - 6 * ca - 6 * sa).toFixed(1) + ',' + (qy - 6 * sa + 6 * ca).toFixed(1) +
        ' L' + (qx - 6 * ca + 6 * sa).toFixed(1) + ',' + (qy - 6 * sa - 6 * ca).toFixed(1) + ' z', fill: C.yellow }, gOff);
    }
    labOff.textContent = offN ? offN + ' 個點跑出畫面外' : '';
  }
  function playEuler() {
    st.stopAll(); renderEuler(0);
    run(Math.min(1800, 450 * nSteps), renderEuler);
  }

  st.stepper([
    { say: '在這裡，一個「動作」是一整條軌跡：從起點到目標的一串點。雜訊是同樣多的點，但位置全亂掉。', enter: function () {
      cur = 0; setup({ demo: true, noisy: true, labDemo: true, labNoisy: true });
    } },
    { say: '注意：等一下說的「直線」「彎曲」不是手臂在空間裡走的路，而是每個點從雜訊位置搬到正確位置的路線。', enter: function () {
      cur = 1; setup({ demo: true, noisy: 'dots', guides: true, hl: true, rings: true });
    } },
    { say: 'Flow matching 訓練時，讓每個點都沿直線、等速地從雜訊位置搬到正確位置。網路要學的，就是每個點在每一刻的速度。', enter: function () {
      cur = 2; setup({ demo: 'faint', noisy: 'faint', mov: true, guides: true, hl: true, vel: true, slider: true });
      playMorph(false);
    } },
    { say: 'Diffusion 常用的加雜訊方式，讓每個點走的是彎的弧線。', enter: function () {
      cur = 3; setup({ demo: 'faint', noisy: 'faint', mov: true, guides: true, hl: true, curvedGuides: true, labArc: true, slider: true });
      playMorph(true);
    } },
    { say: '執行時沒有正確答案可抄，只能照網路給的速度走幾大步。路線直，大步走也準；路線彎，步數少就會走歪。', enter: function () {
      cur = 4; curved = true; nSteps = 2;
      setup({ demo: 'faint', mov: true, guides: 'hl', hl: true, curvedGuides: true, euler: true });
      if (choice) choice.pick(1, true);
      if (slN) { auto = true; slN.set(2); auto = false; }
      playEuler();
    } },
    { say: '兩者是同一家族，都是從雜訊走到動作。Flow matching 選了直的路線，所以通常只要少數幾步。', enter: function () {
      cur = 5; setup({ mov: true, both: true, rings: 'n' });
      mov.set(c); mov.col(C.yellow);
    } }
  ]);

  sl = st.slider({ label: '搬移進度', min: 0, max: 1, step: 0.01, value: 0, fmt: function (v) { return v.toFixed(2); }, oninput: function (v) {
    if (auto || (cur !== 2 && cur !== 3)) return;
    st.stopAll(); morph(cur === 3, v);
  } });
  slBox = sl.el.parentNode;
  choice = st.choice({ items: [{ label: '直線路線', value: 0 }, { label: '彎曲路線', value: 1 }], initial: 1, onpick: function (v) {
    if (cur !== 4) return;
    curved = v === 1;
    for (var k = 1; k < NW; k++) guides[k].setAttribute('d', dOf(routePts(k, curved)));
    playEuler();
  } });
  chBox = st.bar.lastChild;
  slN = st.slider({ label: '步數', min: 1, max: 10, step: 1, value: 2, fmt: function (v) { return v + ' 步'; }, oninput: function (v) {
    nSteps = v; if (auto || cur !== 4) return;
    playEuler();
  } });
  slNBox = slN.el.parentNode;
  slBox.style.display = 'none'; slNBox.style.display = 'none'; chBox.style.display = 'none';
});
