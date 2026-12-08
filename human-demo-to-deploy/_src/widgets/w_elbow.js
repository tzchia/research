/* elbow: a hand path that is easy for a person can demand impossible joint speeds from the arm.
 * Planar 2-link arm (illustration), analytic IK with warm start, fixed 60 Hz simulation steps,
 * strip chart of joint rate / limit. All numbers on the chart are illustrative. */
DD.register('elbow', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, clamp = DD.clamp;
  var BX = 150, BY = 222, L = 92;                 // base (px), link length (px). Arm space: unit = one link, y up
  var TILT = 12 * Math.PI / 180, CT = Math.cos(TILT), ST = Math.sin(TILT);
  var EA = 0.45, EB = 0.14;                       // hand path: ellipse, long axis pointing away from the base
  var PER = 216;                                  // frames per lap (60 Hz)
  var NH = 240, HOLD = 18, CAP = 0.88;            // chart window (4 s), colour peak-hold (0.3 s), guided ratio
  var CX0 = 440, CX1 = 790, CY0 = 250, UNIT = 95, YMAX = 2;   // chart: ratio 0 at CY0, 1 unit = 95 px

  /* ── hand paths (constant speed along the curve) ── */
  function mkPath(cx, cy) {
    var n = 720, pts = [], len = [0], i, u, x, y;
    for (i = 0; i <= n; i++) {
      u = Math.PI + 2 * Math.PI * i / n; x = cx + EA * Math.cos(u); y = cy + EB * Math.sin(u);
      pts.push([x * CT - y * ST, x * ST + y * CT]);
      if (i) len.push(len[i - 1] + Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)));
    }
    return { cx: cx, cy: cy, total: len[n], at: function (s) {
      s = ((s % len[n]) + len[n]) % len[n];
      var lo = 0, hi = n, m, t;
      while (hi - lo > 1) { m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
      t = (s - len[lo]) / (len[hi] - len[lo]);
      return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
    } };
  }
  var MID = mkPath(1.15, 0), EDGE = mkPath(2 - 0.002 - EA, 0), NEAR = mkPath(0.47, 0.09);
  var V = MID.total / PER;                        // hand speed, links per frame (same in every step)
  var LIM = 3.6 * V;                              // joint-rate limit, rad per frame (illustrative)
  var HOME = [1.3 * CT, 1.3 * ST];
  var F1 = Math.round(PER * 0.3), F2 = Math.round(PER * 0.72);   // frames where the per-frame solver jumps branch

  /* ── kinematics ── */
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function solve(x, y, sgn, phiPrev) {
    var r = Math.sqrt(x * x + y * y), rr = Math.min(r, 2);
    return { phi: r < 1e-6 ? phiPrev : Math.atan2(y, x), q2: sgn * Math.acos(clamp(rr * rr / 2 - 1, -1, 1)), reach: r <= 2 + 1e-9 };
  }
  var S = { x: 0, y: 0, phi: 0, q2: 0, sgn: -1, reach: true, ratio: 0, hist: [], s: 0, k: 0, mode: 'still', sub: '', path: null, gx: 0, gy: 0, after: null };
  function rate(sol) { var d2 = sol.q2 - S.q2, d1 = wrap(sol.phi - S.phi) - d2 / 2; return Math.max(Math.abs(d1), Math.abs(d2)) / LIM; }
  function moveTo(x, y) {
    var sol = solve(x, y, S.sgn, S.phi);
    S.ratio = rate(sol); S.x = x; S.y = y; S.phi = sol.phi; S.q2 = sol.q2; S.reach = sol.reach;
    S.hist.push(S.ratio); S.hist.shift();
  }
  function place(p) {                             // put the arm somewhere with no history
    var i, sol;
    S.sgn = -1; sol = solve(p[0], p[1], S.sgn, 0);
    S.x = S.gx = p[0]; S.y = S.gy = p[1]; S.phi = sol.phi; S.q2 = sol.q2; S.reach = sol.reach; S.ratio = 0; S.s = 0; S.k = 0; S.after = null;
    for (i = 0; i < NH; i++) S.hist[i] = 0;
  }
  function tick() {
    var p, ds, i, sol, dx, dy, d;
    if (S.after && --S.after.life <= 0) S.after = null;
    if (S.mode === 'loop' || (S.mode === 'free' && S.sub === 'loop')) {
      S.s += V; p = S.path.at(S.s); moveTo(p[0], p[1]);
    } else if (S.mode === 'flip') {               // each frame solved on its own: the solution may jump branch
      if (S.k % PER === F1 || S.k % PER === F2) { S.after = { phi: S.phi, q2: S.q2, x: S.x, y: S.y, life: 48 }; S.sgn = -S.sgn; }
      S.s += V; p = S.path.at(S.s); moveTo(p[0], p[1]);
    } else if (S.mode === 'guide') {              // the demonstrator slows down as soon as the warning comes on
      ds = V;
      for (i = 0; i < 6; i++) { p = S.path.at(S.s + ds); sol = solve(p[0], p[1], S.sgn, S.phi); if (rate(sol) <= CAP) break; ds *= CAP / rate(sol) * 0.98; }
      S.s += ds; moveTo(p[0], p[1]);
    } else if (S.mode === 'free') {               // hand moves towards the goal at the fixed hand speed
      dx = S.gx - S.x; dy = S.gy - S.y; d = Math.sqrt(dx * dx + dy * dy);
      if (d <= V) { moveTo(S.gx, S.gy); if (S.sub === 'goto') { S.sub = 'loop'; S.s = 0; } }
      else moveTo(S.x + dx / d * V, S.y + dy / d * V);
    } else moveTo(S.x, S.y);
    S.k++;
  }

  /* ── arm scene ── */
  function px(x) { return BX + L * x; }
  function py(y) { return BY - L * y; }
  DD.s('circle', { cx: BX, cy: BY, r: 2 * L, fill: 'rgba(88,196,221,0.05)', stroke: C.line, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }, svg);
  DD.text(svg, 14, 24, '兩節手臂，示意（FeasibleCap 實際用 7 個關節的手臂）', 'sm');
  DD.text(svg, BX, BY + 2 * L - 12, '伸得到的範圍', 'sm', 'middle');
  var prevEl = DD.s('ellipse', { cx: BX + L * 1.15, cy: BY, rx: L * EA, ry: L * EB, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '2 6', opacity: 0.35, transform: 'rotate(-12 ' + BX + ' ' + BY + ')' }, svg);
  var pathEl = DD.s('ellipse', { rx: L * EA, ry: L * EB, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '5 5', opacity: 0.7, transform: 'rotate(-12 ' + BX + ' ' + BY + ')' }, svg);
  function limb(color, w, dash) {
    var g = DD.s('g', {}, svg), o = { g: g };
    o.a = DD.line(g, 0, 0, 0, 0, color, w, dash); o.b = DD.line(g, 0, 0, 0, 0, color, w, dash);
    o.e = DD.s('circle', { r: w * 0.62, fill: color }, g);
    return o;
  }
  function pose(o, phi, q2, hx, hy) {            // draw a limb for joint angles (phi - q2/2, q2); out of reach → straight
    var t1 = phi - q2 / 2, ex = Math.cos(t1), ey = Math.sin(t1), tx = ex + Math.cos(t1 + q2), ty = ey + Math.sin(t1 + q2);
    DD.set(o.a, { x1: BX, y1: BY, x2: px(ex), y2: py(ey) }); DD.set(o.b, { x1: px(ex), y1: py(ey), x2: px(tx), y2: py(ty) });
    DD.set(o.e, { cx: px(ex), cy: py(ey) });
    return [px(ex), py(ey)];
  }
  var ghost = limb(C.dim, 4, '6 6'), after = limb(C.red, 8), arm = limb(C.green, 11);
  DD.s('rect', { x: BX - 13, y: BY - 13, width: 26, height: 26, rx: 5, fill: '#30363d', stroke: C.mute, 'stroke-width': 1.5 }, svg);
  DD.s('circle', { cx: BX, cy: BY, r: 4, fill: C.mute }, svg);
  DD.text(svg, BX - 20, BY + 5, '基座', 'sm', 'end');
  var goalLine = DD.line(svg, 0, 0, 0, 0, C.blue, 1.5, '3 4');
  var vib = DD.s('g', {}, svg);
  ['M13,-7 Q18,0 13,7', 'M18,-10 Q26,0 18,10', 'M-13,-7 Q-18,0 -13,7', 'M-18,-10 Q-26,0 -18,10'].forEach(function (d) {
    DD.s('path', { d: d, fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, vib);
  });
  var hand = DD.s('circle', { r: 8, fill: C.blue, stroke: '#0d1117', 'stroke-width': 2 }, svg);
  var handT = DD.text(svg, 0, 0, '手', 'lab'); handT.style.fill = C.blue;
  var upT = DD.text(svg, 0, 0, '手肘朝上', 'lab', 'middle'), dnT = DD.text(svg, 0, 0, '手肘朝下（另一種擺法）', 'sm', 'middle');
  var handle = DD.s('g', {}, svg);
  DD.s('circle', { r: 24, fill: 'rgba(0,0,0,0)' }, handle);
  DD.s('circle', { r: 14, fill: 'none', stroke: C.blue, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, handle);

  /* ── strip chart ── */
  function cy(r) { return CY0 - r * UNIT; }
  var gChart = DD.s('g', {}, svg);
  DD.text(gChart, CX0, 42, '關節速度 ÷ 上限（示意）', 'hd');
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: YMAX * UNIT, fill: '#0d1117', stroke: C.line }, gChart);
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: (YMAX - 1) * UNIT, fill: C.red, opacity: 0.07 }, gChart);
  DD.s('rect', { x: CX0, y: cy(1), width: CX1 - CX0, height: 0.2 * UNIT, fill: C.yellow, opacity: 0.08 }, gChart);
  DD.line(gChart, CX0, cy(1), CX1, cy(1), C.red, 2);
  DD.line(gChart, CX0, cy(0.8), CX1, cy(0.8), C.yellow, 2);
  DD.text(gChart, CX1 + 8, cy(1) + 3, '1.0 上限', 'sm').style.fill = C.red;
  DD.text(gChart, CX1 + 8, cy(0.8) + 6, '0.8 提示', 'sm').style.fill = C.yellow;
  [0, 1, 2].forEach(function (v) { DD.text(gChart, CX0 - 8, cy(v) + 4, String(v), 'tk', 'end'); });
  DD.text(gChart, CX0, CY0 + 18, '4 秒前', 'tk'); DD.text(gChart, CX1, CY0 + 18, '現在', 'tk', 'end');
  var clip = DD.s('clipPath', { id: 'dd-elbow-clip' }, svg.querySelector('defs') || DD.s('defs', {}, svg));
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: YMAX * UNIT }, clip);
  var trace = DD.s('polyline', { fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round', 'clip-path': 'url(#dd-elbow-clip)' }, gChart);
  var marks = [0, 1, 2, 3].map(function () { return DD.s('path', { d: 'M-6,0 L6,0 L0,-9 z', fill: C.red }, gChart); });   // spike leaves the chart
  var lamp = DD.s('circle', { cx: CX0 + 12, cy: 298, r: 11 }, gChart);
  var statT = DD.text(gChart, CX0 + 34, 303, '', 'hd');
  var numT = DD.text(gChart, CX0, 338, '', 'num');
  var fact1 = DD.text(gChart, CX0, 384, '', 'sm'), fact2 = DD.text(gChart, CX0, 406, '', 'sm');

  /* ── results (step 6): numbers from the FeasibleCap paper ── */
  var gRes = DD.s('g', {}, svg), bars = [];
  DD.text(gRes, 410, 56, 'FeasibleCap：把錄到的示範拿到手臂上重播', 'hd');
  [['兩項合計', 16, 20, 10, 20], ['夾取放置', 10, 10, 8, 10], ['拋擲', 6, 10, 2, 10]].forEach(function (r, i) {
    var y = 86 + 64 * i;
    DD.text(gRes, 410, y + 13, r[0], 'lab');
    [[r[1], r[2], '有提示', C.teal], [r[3], r[4], '沒有提示', C.dim]].forEach(function (b, j) {
      var yy = y + 26 * j, w = 240 * b[0] / b[1];
      DD.text(gRes, 486, yy + 13, b[2], 'sm');
      DD.s('rect', { x: 548, y: yy, width: 240, height: 16, rx: 3, fill: '#0d1117', stroke: C.line }, gRes);
      bars.push({ el: DD.s('rect', { x: 548, y: yy, width: w, height: 16, rx: 3, fill: b[3] }, gRes), w: w });
      DD.text(gRes, 548 + 240 + 10, yy + 14, b[0] + '/' + b[1], 'num').style.fill = j ? C.soft : C.teal;
    });
  });
  DD.text(gRes, 410, 300, '拋擲還是會失敗：作者說關節速度的尖峰太短，示範者來不及反應。', 'sm');
  DD.text(gRes, 410, 330, '夾取放置裡，違反可行性條件的格數占比（不等於失敗率）：', 'sm');
  DD.text(gRes, 410, 356, '沒有提示 83.1 %　→　有提示 14.1 %', 'num');

  /* ── render ── */
  var showElbowLabels = false, presets = null, pending = -1;
  function render() {
    var i, hold = 0, mx = 0, col, txt, e, eg, pts = [], nm = 0, x, w = S.mode === 'guide';
    for (i = 0; i < NH; i++) { if (S.hist[i] > mx) mx = S.hist[i]; if (i >= NH - HOLD && S.hist[i] > hold) hold = S.hist[i]; }
    if (!S.reach) { col = C.red; txt = '伸不到'; }
    else if (hold > 1) { col = C.red; txt = S.after ? '解跳到另一種擺法：遠超過上限' : '超過上限'; }
    else if (hold >= 0.8) { col = C.yellow; txt = w ? 'FeasibleCap：黃燈＋震動，手放慢' : '接近上限'; }
    else { col = C.green; txt = '跟得上'; }
    eg = pose(ghost, S.phi, -S.q2);
    if (S.after) { pose(after, S.after.phi, S.after.q2); after.g.style.display = ''; after.g.setAttribute('opacity', 0.55 * S.after.life / 48); } else after.g.style.display = 'none';
    e = pose(arm, S.phi, S.q2);
    [arm.a, arm.b].forEach(function (l) { l.setAttribute('stroke', col); }); arm.e.setAttribute('fill', col);
    DD.set(hand, { cx: px(S.x), cy: py(S.y) });
    DD.set(handT, { x: px(S.x) + 14, y: py(S.y) - 12 });
    vib.setAttribute('transform', 'translate(' + px(S.x) + ' ' + py(S.y) + ')');
    vib.style.display = w && hold >= 0.8 ? '' : 'none';
    if (showElbowLabels) { DD.set(upT, { x: e[0], y: e[1] - 18 }); DD.set(dnT, { x: eg[0] + 26, y: eg[1] + 30 }); }
    upT.style.display = dnT.style.display = showElbowLabels ? '' : 'none';
    if (S.mode === 'free') {
      var chase = S.sub === 'chase', gx = chase ? S.gx : S.x, gy = chase ? S.gy : S.y;
      handle.style.display = ''; handle.setAttribute('transform', 'translate(' + px(gx) + ' ' + py(gy) + ')');
      DD.set(goalLine, { x1: px(S.x), y1: py(S.y), x2: px(gx), y2: py(gy) }); goalLine.style.display = chase ? '' : 'none';
      pathEl.style.display = chase ? 'none' : '';
    } else { handle.style.display = 'none'; goalLine.style.display = 'none'; }
    for (i = 0; i < NH; i++) {
      x = CX0 + (CX1 - CX0) * i / (NH - 1);
      pts.push(x.toFixed(1) + ',' + cy(Math.min(S.hist[i], YMAX + 0.3)).toFixed(1));
      if (S.hist[i] > YMAX && nm < marks.length) { marks[nm].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + (cy(YMAX) - 3) + ')'); marks[nm].style.display = ''; nm++; }
    }
    for (i = nm; i < marks.length; i++) marks[i].style.display = 'none';
    trace.setAttribute('points', pts.join(' '));
    lamp.setAttribute('fill', col); statT.textContent = txt; statT.style.fill = col;
    numT.textContent = '現在 ' + num(S.ratio) + '　最近 4 秒最高 ' + num(mx);
  }
  function num(v) { return v >= 10 ? v.toFixed(0) : v.toFixed(2); }
  function setPath(p) { S.path = p; DD.set(pathEl, { cx: px(p.cx), cy: py(p.cy) }); }
  function settlePeak(frames) {                   // no animation: show the frame with the highest ratio of the first lap
    var best = -1, bi = 0, i;
    for (i = 0; i < frames; i++) { tick(); if (S.ratio > best + 1e-9) { best = S.ratio; bi = i; } }
    place(S.path.at(0));
    for (i = 0; i <= bi; i++) tick();
  }
  function start(o) {
    S.mode = o.mode; S.sub = o.sub || '';
    if (o.path) setPath(o.path);
    pathEl.style.display = o.path ? '' : 'none'; prevEl.style.display = o.prev ? '' : 'none';
    place(o.path ? o.path.at(0) : HOME);
    showElbowLabels = !!o.elbows;
    gChart.style.display = o.results ? 'none' : ''; gRes.style.display = o.results ? '' : 'none';
    fact1.textContent = o.f1 || ''; fact2.textContent = o.f2 || '';
    if (o.results) bars.forEach(function (b) { b.el.setAttribute('width', 0); });
    if (o.results) st.anim(900, function (t) { bars.forEach(function (b) { b.el.setAttribute('width', b.w * t); }); });
    if (o.mode === 'still') { render(); return; }
    if (DD.reduce) { settlePeak(o.mode === 'guide' ? PER * 2 : PER); render(); return; }
    var done = 0;
    st.loop(function (sec) {
      var want = Math.floor(sec * 60), n = Math.min(want - done, 8);
      done = want;
      while (n-- > 0) tick();
      render();
    });
  }
  function pick(i) { if (presets) presets.pick(i, true); }
  var PRE = [MID, EDGE, NEAR];

  var steps = st.stepper([
    { say: '同一個手的位置，手臂有兩種擺法：手肘朝上或朝下。',
      enter: function () { pick(-1); start({ mode: 'still', elbows: 1 }); } },
    { say: '人拿著夾爪畫一條順順的路徑，手臂在中間範圍跟得很輕鬆。',
      enter: function () { pick(-1); start({ mode: 'loop', path: MID }); } },
    { say: '同樣的路徑搬到手臂伸直的極限旁邊：手多伸一點點，關節就得轉很多，速度衝過上限。',
      enter: function () { pick(-1); start({ mode: 'loop', path: EDGE, prev: 1 }); } },
    { say: '如果每一格各自求解，解還可能突然跳到另一種擺法，手臂瞬間甩半圈。',
      enter: function () { pick(-1); start({ mode: 'flip', path: MID }); } },
    { say: 'FeasibleCap 在錄的當下每一格都檢查（60 Hz）：到上限的 0.8 就亮黃燈並震動，示範者當場修正（這裡是放慢）。',
      enter: function () { pick(-1); start({ mode: 'guide', path: EDGE, f1: 'FeasibleCap 每一格檢查四件事：', f2: '伸不伸得到、關節速度、自我碰撞、可操作度（manipulability）' }); } },
    { say: '結果：重播成功 16/20，沒有提示時是 10/20。但拋擲只有 6/10，速度尖峰太短，人來不及反應。',
      enter: function () { pick(-1); start({ mode: 'still', results: 1 }); } },
    { say: '自己拖手的位置試試看（手會用固定的速度跟過去），哪裡會變黃、變紅？',
      enter: function () { var p = pending < 0 ? 0 : pending; pending = -1; pick(p); start({ mode: 'free', sub: 'loop', path: PRE[p], f1: '拖藍色的手：手會用和前面一樣的速度，走向虛線圈的位置。', f2: '或按下面的按鈕，讓同一條路徑在三個地方各畫一次。' }); } }
  ]);
  presets = st.choice({ label: '同一條路徑放在', items: [{ label: '中間範圍', value: 0 }, { label: '伸直邊緣', value: 1 }, { label: '靠近基座', value: 2 }],
    onpick: function (v) {
      if (steps.current() !== 6 || DD.reduce) { pending = v; steps.go(6); return; }
      setPath(PRE[v]); S.sub = 'goto'; var p = PRE[v].at(0); S.gx = p[0]; S.gy = p[1];   // walk to the start of the path, then loop
    } });
  pick(-1);

  st.drag(handle, function (x, y) {
    if (S.mode !== 'free') return;
    S.gx = (clamp(x, 12, 388) - BX) / L; S.gy = (BY - clamp(y, 40, 408)) / L; S.sub = 'chase';
    pick(-1);
    if (DD.reduce) { for (var i = 0; i < 3000 && (S.x !== S.gx || S.y !== S.gy); i++) tick(); render(); }
  });
});
