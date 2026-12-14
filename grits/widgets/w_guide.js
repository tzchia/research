/* guide: gradient guidance during denoising (shared bowl scene, full bowl y_f 200, all numbers 示意).
 * Toy denoiser (SPECS §5): the trajectory is y_0..y_9 at fixed x_i = 260 + 40 i, b_i = sin(π i / 9).
 *   noise      y_i = clamp(285 + 85 n_i, 120, 420), n_i seeded standard normal (seed 155)
 *   estimate   d_proj = Σ b_i (y_i − 150) / Σ b_i²,  d̂ = clamp(0.5 d_proj + 100, 40, 240),  A0|k: y_l = 150 + d̂ b_l
 *   step j     (j = 16..1)  y ← A0 + ((j − 1) / j)(y − A0)
 *   guidance   at j ≤ 6 (k ≤ 30 on DP's DDIM schedule k = 90, 84, …, 6, 0), in the paper's Algorithm 1 order: first the
 *              ordinary step A_{k−1} = D(A_k), then A_{k−1} ← A_{k−1} − ρ G ∂P/∂y_i, the gradient taken at A_k through A0|k(A_k):
 *              ∂P/∂y_i = Σ_l P(1−P)/130 · 1(y0_l > y_f) · 0.5 b_l b_i / Σ b²   (0 while the clamp is active)
 *   G = 14000 (display gain): ρ 0 → load 746 會灑, ρ 2.5 → load 292 安全舀到, ρ ≥ 5 → 舀空. Checked by shots/guide_math.js. */
DD.register('guide', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FOOD = '#d9a066', CX = 450, CY = 170, RB = 230, TABLE = 405, YF = 200, NW = 10, SEED = 155, G = 14000, RHO0 = 2.5;
  var GREY = '#8b949e';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function halo(el) { DD.set(el, { stroke: '#0d1117', 'stroke-width': 5, 'stroke-linejoin': 'round' }); el.style.paintOrder = 'stroke'; return el; }
  function tint(el, col) { el.style.fill = col; return el; }
  /* linear-time tween (st.anim is eased); cancelled with the step like any other */
  function run(dur, fn, done) {
    if (DD.reduce) { fn(1); if (done) done(); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) { stop(); if (done) done(); } });
  }

  /* ---------- toy model ---------- */
  var B = [], XS = [], SB2 = 0, i;
  for (i = 0; i < NW; i++) { B.push(Math.sin(Math.PI * i / 9)); XS.push(260 + 40 * i); SB2 += B[i] * B[i]; }
  function noise() { var r = rng(SEED), y = [], k; for (k = 0; k < NW; k++) y.push(DD.clamp(285 + 85 * gauss(r), 120, 420)); return y; }
  function est(y) {
    var sum = 0, k; for (k = 0; k < NW; k++) sum += B[k] * (y[k] - 150);
    var d = 0.5 * (sum / SB2) + 100;
    return { d: DD.clamp(d, 40, 240), clamped: d < 40 || d > 240 };
  }
  function pathOf(d) { return B.map(function (b) { return 150 + d * b; }); }
  function loadOf(y) { var L = 0; y.forEach(function (v) { L += Math.max(0, v - YF); }); return L; }
  function pOf(L) { return 1 / (1 + Math.exp(-(L - 450) / 130)); }
  function verdict(L, p) { return p >= 0.5 ? ['會灑', C.red] : L < 80 ? ['舀空', GREY] : ['安全舀到', C.green]; }
  /* push = ρ G ∂P/∂y_i through A0|k (array, px, positive = down into the food; y ← y − push) */
  function push(y, rho) {
    var e = est(y), out = [], k;
    for (k = 0; k < NW; k++) out.push(0);
    if (e.clamped || rho === 0) return out;
    var y0 = pathOf(e.d), p = pOf(loadOf(y0)), sIn = 0;
    for (k = 0; k < NW; k++) if (y0[k] > YF) sIn += B[k];
    for (k = 0; k < NW; k++) out[k] = rho * G * p * (1 - p) / 130 * 0.5 * B[k] * sIn / SB2;
    return out;
  }
  /* full run: states[s-1] for denoising step s = 1..16 (j = 17 − s): a = before, d = after the plain step D(A_k) (guided only), b = after */
  function denoise(rho) {
    var y = noise(), states = [], j, k;
    for (j = 16; j >= 1; j--) {
      var o = { s: 17 - j, a: y.slice(), d: null, g: null };
      if (j <= 6 && rho > 0) o.g = push(y, rho);             /* gradient at A_k, through A0|k(A_k) */
      var A0 = pathOf(est(y).d);
      for (k = 0; k < NW; k++) y[k] = A0[k] + ((j - 1) / j) * (y[k] - A0[k]);
      if (o.g) { o.d = y.slice(); y = y.map(function (v, q) { return v - o.g[q]; }); }   /* applied to D(A_k) */
      o.b = y.slice();
      states.push(o);
    }
    return { states: states, fin: y };
  }
  var UNG = denoise(0), GUI = denoise(RHO0);
  var FROZEN = UNG.states[10].a;                 /* after step 10: the input of step 11 (j = 6), the first guided step */
  var FROZEN_A0 = pathOf(est(FROZEN).d), FROZEN_P = pOf(loadOf(FROZEN_A0)), FROZEN_PUSH = push(FROZEN, RHO0);

  /* ---------- scene ---------- */
  DD.line(svg, 40, TABLE, 870, TABLE, C.line, 2);
  var bowlD = 'M' + (CX - RB) + ',' + CY + ' A' + RB + ' ' + RB + ' 0 0 0 ' + (CX + RB) + ',' + CY;
  s('path', { d: bowlD + ' Z', fill: '#0d1117' }, svg);
  var gPart = s('g', {}, svg);
  (function () {
    var r = rng(3), R = RB - 3 - 7, x, y;
    for (y = 379; y >= 207; y -= 15) for (x = CX - R + 9; x <= CX + R; x += 15) {
      var px = x + (r() - 0.5) * 4, py = y + (r() - 0.5) * 4;
      if ((px - CX) * (px - CX) + (py - CY) * (py - CY) <= R * R && py >= YF + 7) s('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 7, fill: FOOD, 'fill-opacity': 0.35 }, gPart);   /* per-circle, not group opacity (Chrome artefacts) */
    }
  })();
  s('path', { d: bowlD, fill: 'none', stroke: C.soft, 'stroke-width': 6, 'stroke-linecap': 'round' }, svg);
  T(svg, 248, 306, '碗', 'lab', 'end');
  var wx = Math.sqrt(RB * RB - (YF - CY) * (YF - CY)) - 4;
  DD.line(svg, CX - wx, YF, CX + wx, YF, C.mute, 1.2, '4 5');
  T(svg, 212, YF + 5, '食物表面', 'sm', 'end');

  function chain(col, w, r, dash) {
    var o = { g: s('g', {}, svg), dots: [] }, k;
    var a = { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    o.line = s('polyline', a, o.g);
    for (k = 0; k < NW; k++) o.dots.push(s('circle', { r: r, fill: col, stroke: '#0d1117', 'stroke-width': 1.5 }, o.g));
    o.set = function (y) {
      o.line.setAttribute('points', y.map(function (v, q) { return XS[q] + ',' + v.toFixed(1); }).join(' '));
      o.dots.forEach(function (d, q) { DD.set(d, { cx: XS[q], cy: y[q].toFixed(1) }); });
    };
    o.col = function (c) { o.line.setAttribute('stroke', c); o.dots.forEach(function (d) { d.setAttribute('fill', c); }); };
    o.show = function (on) { show(o.g, on); };
    return o;
  }
  var cRef = chain(GREY, 2.2, 3.5, '6 6'); cRef.line.setAttribute('stroke-opacity', 0.75); cRef.dots.forEach(function (d) { d.setAttribute('fill-opacity', 0.75); });
  var cA0 = chain(C.purple, 2.5, 4, '8 6');
  var cMain = chain(C.yellow, 3.5, 5.5);

  /* push arrows on the waypoints (endpoints have b = 0, so no arrow) */
  var gArr = s('g', {}, svg), arrows = [];
  for (i = 0; i < NW; i++) arrows.push(DD.arrow(svg, gArr, 0, 0, 0, 1, C.red, 2.5));
  /* fixed 11 px heads so that short pushes still show a shaft */
  arrows.forEach(function (a) { var m = svg.querySelector(a.getAttribute('marker-end').slice(4, -1)); DD.set(m, { markerUnits: 'userSpaceOnUse', markerWidth: 11, markerHeight: 11 }); });
  function setArrows(y, len, op) {
    arrows.forEach(function (a, q) {
      var L = len[q];
      if (L < 14) { show(a, false); return; }
      show(a, true);
      DD.set(a, { x1: XS[q], y1: (y[q] - 6).toFixed(1), x2: XS[q], y2: (y[q] - L).toFixed(1), opacity: op == null ? 1 : op });
    });
  }

  /* spoon glyph at the end of the final path (the path point is the bottom of the spoon bowl) */
  var gSpoon = s('g', { transform: 'translate(620,150)' }, svg);
  s('line', { x1: 27, y1: -13, x2: 66, y2: -66, stroke: C.soft, 'stroke-width': 7, 'stroke-linecap': 'round' }, gSpoon);
  s('path', { d: 'M-31,-14 A31 14 0 0 0 31,-14', fill: 'rgba(201,209,217,0.10)', stroke: C.soft, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gSpoon);

  /* left: step counter + legend */
  var labCount = T(svg, 24, 40, '', 'hd');
  var gLeg = s('g', {}, svg), LEG = {};
  function legItem(key, col, dash, str) {
    var g = s('g', {}, gLeg), o = { g: g };
    o.sw = DD.line(g, 24, 0, 52, 0, col, key === 'push' ? 3 : 3, dash);
    o.t = tint(T(g, 60, 5, str, 'lab'), col);
    LEG[key] = o;
  }
  legItem('ak', mix(C.orange, C.yellow, 0.6), null, '現在的軌跡 A_k');
  legItem('a0', C.purple, '7 5', '估計的乾淨軌跡 A0|k');
  legItem('push', C.red, null, '推的方向（−梯度）');
  legItem('ref', GREY, '6 6', '沒有引導');
  legItem('gui', C.yellow, null, '有引導（ρ = 2.5）');
  function legend(keys) {
    Object.keys(LEG).forEach(function (k) { show(LEG[k].g, false); });
    keys.forEach(function (k, q) { show(LEG[k].g, true); LEG[k].g.setAttribute('transform', 'translate(0,' + (238 + 28 * q) + ')'); });
  }

  /* right: predictor read-out */
  var gRight = s('g', {}, svg);
  var labPred = T(gRight, 706, 208, '灑出預測器看 A0|k', 'sm');
  var labP = tint(T(gRight, 706, 236, '', 'lab'), C.teal);
  var labL = T(gRight, 706, 262, '', 'lab');
  var gChip = s('g', {}, gRight);
  var chipR = s('rect', { x: 706, y: 278, width: 96, height: 30, rx: 7, 'stroke-width': 1.6 }, gChip);
  var chipT = T(gChip, 754, 298, '', 'lab', 'middle');
  function readout(y, withChip) {
    var L = loadOf(y), p = pOf(L), v = verdict(L, p);
    labP.textContent = 'P(灑出) = ' + p.toFixed(2) + '（示意）';
    labL.textContent = '舀到的量 = ' + Math.round(L) + '（示意）';
    show(labL, true); show(gChip, !!withChip);
    DD.set(chipR, { fill: v[1], 'fill-opacity': 0.16, stroke: v[1] });
    chipT.textContent = v[0]; tint(chipT, v[1]);
  }

  /* bottom: 16-cell timeline (step 4) */
  var gTime = s('g', {}, svg), cells = [];
  T(gTime, 232, 455, '去雜訊', 'sm', 'end');
  for (i = 1; i <= 16; i++) {
    var guided = i >= 11;
    cells.push(s('rect', { x: 240 + (i - 1) * 26, y: 440, width: 22, height: 20, rx: 4, fill: 'none', stroke: guided ? C.red : C.line, 'stroke-width': guided ? 2 : 1.5 }, gTime));
  }
  tint(T(gTime, 664, 455, 'k ≤ 30：推', 'lab'), C.red);
  function lightCells(cur) {
    cells.forEach(function (c, q) {
      var n = q + 1, col = n >= 11 ? C.red : C.mute;
      c.setAttribute('fill', n === cur ? col : n < cur ? col : 'none');
      c.setAttribute('fill-opacity', n === cur ? 0.85 : 0.22);
    });
  }

  /* ---------- views ---------- */
  var sl = null, note = null, cur = -1;
  function setup(o) {
    cMain.show(!!o.main); cRef.show(!!o.ref); cA0.show(!!o.a0);
    show(gArr, !!o.arrows); show(gSpoon, !!o.spoon); show(gRight, !!o.right); show(labPred, !!o.pred);
    show(gTime, !!o.time); show(labCount, !!o.count);
    legend(o.legend || []);
    if (sl) sl.el.parentNode.style.display = o.slider ? '' : 'none';
    if (note) note.style.display = o.slider ? '' : 'none';
  }
  function finalView(y, chip) { cMain.set(y); cMain.col(C.yellow); readout(y, chip); }

  /* animate a denoising run as segments: an initial pause, then per step an optional push and the denoise move */
  function play(R, onEnd) {
    var segs = [{ s: 0, from: R.states[0].a, to: R.states[0].a, dur: 450 }], tot = 0;
    R.states.forEach(function (o) {
      if (o.d) { segs.push({ s: o.s, from: o.a, to: o.d, dur: 280 }); segs.push({ s: o.s, from: o.d, to: o.b, dur: 320, push: o.g }); }
      else segs.push({ s: o.s, from: o.a, to: o.b, dur: 240 });
    });
    segs.forEach(function (g) { tot += g.dur; });
    run(tot, function (t) {
      var ms = t * tot, q = 0;
      while (q < segs.length - 1 && ms > segs[q].dur) { ms -= segs[q].dur; q++; }
      var g = segs[q], u = t >= 1 ? 1 : DD.ease(DD.clamp(ms / g.dur, 0, 1));
      var y = g.from.map(function (v, k) { return DD.lerp(v, g.to[k], u); });
      var prog = t >= 1 ? 16 : Math.max(0, g.s - 1 + u);
      cMain.set(y); cMain.col(mix(C.orange, C.yellow, prog / 16));
      labCount.textContent = '去雜訊 第 ' + (t >= 1 ? 16 : g.s) + ' / 16 步';
      if (g.push && t < 1) { show(gArr, true); setArrows(g.from, g.push.map(function (v) { return 2.5 * v; }), 1); }   /* same 2.5× drawing scale as step 3 */ else show(gArr, false);
      lightCells(t >= 1 ? 0 : g.s);
    }, onEnd);
  }

  st.stepper([
    { say: '先看沒有引導的情況：從一串亂數開始，每一步去掉一些雜訊，最後變成示範那種深舀。碗是滿的，這條會灑。', enter: function () {
      cur = 0; setup({ main: true, count: true });
      play(UNG, function () { setup({ main: true, count: true, right: true, spoon: true }); finalView(UNG.fin, true); });
    } },
    { say: '中途的軌跡還帶著雜訊，預測器只在乾淨軌跡上訓練過。所以每一步先估「如果現在就去完雜訊，軌跡會長怎樣」，記作 A0|k。', enter: function () {
      cur = 1; setup({ main: true, a0: true, count: true, legend: ['ak', 'a0'] });
      labCount.textContent = '去雜訊 第 11 / 16 步（暫停）';
      cMain.set(FROZEN); cMain.col(mix(C.orange, C.yellow, 0.6));
      cA0.set(FROZEN);
      st.anim(1100, function (t) { cA0.set(FROZEN.map(function (v, k) { return DD.lerp(v, FROZEN_A0[k], t); })); });
    } },
    { say: '把 A0|k 交給預測器，算出灑出機率，再對每個路徑點的位置求梯度：這一點往哪邊挪，灑出機率上升最快。這裡是往下（挖更深、舀更多），所以紅箭頭往反方向、往上推。', enter: function () {
      cur = 2; setup({ main: true, a0: true, arrows: true, right: true, pred: true, count: true, legend: ['ak', 'a0', 'push'] });
      labCount.textContent = '去雜訊 第 11 / 16 步（暫停）';
      cMain.set(FROZEN); cMain.col(mix(C.orange, C.yellow, 0.6)); cA0.set(FROZEN_A0);
      labP.textContent = 'P(灑出) = ' + FROZEN_P.toFixed(2) + '（示意）'; show(labL, false); show(gChip, false);
      /* arrow length ∝ the push of the next (first guided) step, drawn 2.5× so it reads */
      st.anim(900, function (t) { setArrows(FROZEN, FROZEN_PUSH.map(function (v) { return 2.5 * v * t; }), 1); });
    } },
    { say: '沿著梯度的反方向推一小步，強度是 ρ，接著繼續去雜訊。只在後段 k ≤ 30 時這樣做，大約是 16 步裡的最後幾步。', enter: function () {
      cur = 3; setup({ main: true, count: true, time: true });
      LEG.gui.t.textContent = '有引導（ρ = 2.5）';
      cRef.set(UNG.fin);
      play(GUI, function () {
        setup({ main: true, ref: true, count: true, time: true, right: true, spoon: true, legend: ['gui', 'ref'] });
        lightCells(0); finalView(GUI.fin, true);
      });
    } },
    { say: '自己試：拖動引導強度 ρ。太小擋不住灑出，太大會把湯匙推出食物，變成舀空。', enter: function () {
      cur = 4; setup({ main: true, ref: true, right: true, spoon: true, slider: true, legend: ['gui', 'ref'] });
      cRef.set(UNG.fin); sl.set(sl.get());
    } }
  ]);
  function renderRho(v) {
    LEG.gui.t.textContent = '有引導（ρ = ' + v.toFixed(1) + '）';
    finalView(denoise(v).fin, true);
  }
  sl = st.slider({ label: '引導強度 ρ', min: 0, max: 6, step: 0.5, value: RHO0, fmt: function (v) { return v.toFixed(1); }, oninput: function (v) {
    if (cur !== 4) return;
    renderRho(v);
  } });
  note = DD.h('span', 'dd-cap', st.bar, '論文用 2.5（這裡的單位是示意）');
  sl.el.parentNode.style.display = 'none'; note.style.display = 'none';
});
