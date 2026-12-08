/* cotrain: 粗糙的模擬（形狀對、幅度偏高）加一點實機資料。
 * 第 1–5 步的圖是玩具模型（示意，固定種子）；第 6 步才是 Gotta Scoop 'Em All 論文的數字。 */
DD.register('cotrain', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*MODEL-BEGIN  pure functions, no DOM */
  var M = (function () {
    function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function clamp(v) { return Math.max(0, Math.min(100, v)); }
    function fTrue(x) { return 80 * (1 - Math.exp(-3.4 * x)); }          /* the hidden real response, in % */
    function fSim(x) { return Math.min(100, 1.3 * fTrue(x)); }           /* cheap simulation: right shape, 1.3× too big */
    var r = rng(20261208), sim = [], real = [], i, x, NMAX = 50;
    for (i = 0; i < 200; i++) { x = (i + r()) / 200; sim.push([x, clamp(fSim(x) + 1.8 * gauss(r))]); }
    /* real samples: the first 12 all sit in one stretch of the x range; later ones spread out a little more */
    for (i = 0; i < NMAX; i++) { x = (i < 12 || r() < 0.4) ? 0.27 + 0.36 * r() : 0.03 + 0.94 * r(); real.push([x, clamp(fTrue(x) + 5 * gauss(r))]); }
    function solve(A, b) {
      var n = b.length, i, j, k, p, t;
      for (i = 0; i < n; i++) {
        p = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
        t = A[i]; A[i] = A[p]; A[p] = t; t = b[i]; b[i] = b[p]; b[p] = t;
        for (j = i + 1; j < n; j++) { t = A[j][i] / A[i][i]; for (k = i; k < n; k++) A[j][k] -= t * A[i][k]; b[j] -= t * b[i]; }
      }
      for (i = n - 1; i >= 0; i--) { for (j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; }
      return b;
    }
    /* real only: polynomial of degree min(5, n − 1) in t = 2x − 1, least squares on the first n real samples */
    function fitOnly(n) {
      if (n < 1) return null;
      var p = Math.min(5, n - 1) + 1, A = [], b = [], i, j, k, t, pw;
      for (i = 0; i < p; i++) { A.push([]); b.push(0); for (j = 0; j < p; j++) A[i].push(i === j ? 1e-9 : 0); }
      for (k = 0; k < n; k++) {
        t = 2 * real[k][0] - 1; pw = [1]; for (i = 1; i < p; i++) pw.push(pw[i - 1] * t);
        for (i = 0; i < p; i++) { b[i] += pw[i] * real[k][1]; for (j = 0; j < p; j++) A[i][j] += pw[i] * pw[j]; }
      }
      return solve(A, b);
    }
    function predOnly(c, x) { var t = 2 * x - 1, v = 0, i; for (i = c.length - 1; i >= 0; i--) v = v * t + c[i]; return clamp(v); }
    /* together: y = a·fSim(x) + b, least squares on the first n real samples, with a weak pull toward a = 1, b = 0
     * (the simulated samples are still in the training set). n = 0 gives exactly the sim-only line. */
    function fitCo(n) {
      var sff = 100, sf = 0, s1 = 4, sfy = 100, sy = 0, k, f, y, det;
      for (k = 0; k < n; k++) { f = fSim(real[k][0]); y = real[k][1]; sff += f * f; sf += f; s1 += 1; sfy += f * y; sy += y; }
      det = sff * s1 - sf * sf;
      return [(sfy * s1 - sf * sy) / det, (sff * sy - sf * sfy) / det];
    }
    function predCo(ab, x) { return clamp(ab[0] * fSim(x) + ab[1]); }
    function rmse(fn) { var e = 0, i, d; for (i = 0; i <= 100; i++) { d = fn(i / 100) - fTrue(i / 100); e += d * d; } return Math.sqrt(e / 101); }
    var fits = [], n;
    for (n = 0; n <= NMAX; n++) (function (n) {
      var c = fitOnly(n), ab = fitCo(n);
      fits.push({ c: c, ab: ab, eOnly: c ? rmse(function (x) { return predOnly(c, x); }) : null, eCo: rmse(function (x) { return predCo(ab, x); }) });
    })(n);
    return { NMAX: NMAX, fTrue: fTrue, fSim: fSim, sim: sim, real: real, fits: fits, predOnly: predOnly, predCo: predCo, eSim: rmse(fSim) };
  })();
  /*MODEL-END*/

  var PX0 = 78, PX1 = 596, PY0 = 372, PY1 = 40, DEF_N = 12;
  function xp(x) { return PX0 + (PX1 - PX0) * x; }
  function yp(v) { return PY0 - (PY0 - PY1) * v / 100; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function lineD(fn, x0, x1) {
    var d = '', i, x;
    for (i = 0; i <= 120; i++) { x = x0 + (x1 - x0) * i / 120; d += (i ? ' L' : 'M') + xp(x).toFixed(1) + ',' + yp(fn(x)).toFixed(1); }
    return d;
  }
  function f1(v) { return v.toFixed(1); }

  /* ---------- plot ---------- */
  var gPlot = s('g', {}, svg), i;
  T(gPlot, PX0, 26, '示意，不是論文數據', 'sm');
  [0, 50, 100].forEach(function (v) {
    DD.line(gPlot, PX0, yp(v), PX1, yp(v), C.line, 1, v ? '3 5' : null);
    T(gPlot, PX0 - 8, yp(v) + 4, v + ' %', 'tk', 'end');
  });
  DD.line(gPlot, PX0, PY0, PX0, PY1, C.line, 1);
  T(gPlot, PX0, PY0 + 20, '小', 'sm', 'middle'); T(gPlot, PX1, PY0 + 20, '大', 'sm', 'middle');
  T(gPlot, (PX0 + PX1) / 2, PY0 + 46, '動作幅度（例如湯匙掃多遠）', 'lab', 'middle');
  s('text', { x: 0, y: 0, 'class': 'lab', 'text-anchor': 'middle', transform: 'translate(24,' + ((PY0 + PY1) / 2) + ') rotate(-90)' }, gPlot).textContent = '效果：被推走的顆粒比例';
  var simDots = M.sim.map(function (p) { return s('circle', { cx: xp(p[0]).toFixed(1), cy: yp(p[1]).toFixed(1), r: 1.9, fill: C.blue, 'fill-opacity': 0.75 }, gPlot); });
  var lTruth = s('path', { d: lineD(M.fTrue, 0, 1), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-dasharray': '7 6' }, gPlot);
  var lSim = s('path', { fill: 'none', stroke: C.blue, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, gPlot);
  var lOnly = s('path', { fill: 'none', stroke: C.orange, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, gPlot);
  var lCo = s('path', { fill: 'none', stroke: C.green, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, gPlot);
  var realDots = M.real.map(function (p) { return s('circle', { cx: xp(p[0]).toFixed(1), cy: yp(p[1]).toFixed(1), r: 5, fill: C.orange, stroke: '#10151c', 'stroke-width': 1.5 }, gPlot); });
  /* data labels, in the empty corner under the curves */
  var LX = xp(0.5);
  s('rect', { x: LX - 12, y: yp(22) - 20, width: 268, height: 34, rx: 5, fill: C.bg }, gPlot);
  s('circle', { cx: LX, cy: yp(22) - 5, r: 3, fill: C.blue }, gPlot);
  tint(T(gPlot, LX + 12, yp(22), '模擬資料：200 點代表 2,500 筆', 'lab'), C.blue);
  var gRealLab = s('g', {}, gPlot);
  s('rect', { x: LX - 12, y: yp(12) - 20, width: 268, height: 34, rx: 5, fill: C.bg }, gRealLab);
  s('circle', { cx: LX, cy: yp(12) - 5, r: 5, fill: C.orange }, gRealLab);
  var realLab = tint(T(gRealLab, LX + 12, yp(12), '', 'lab'), C.orange);

  /* ---------- right panel: the three fitted lines, their error, and error vs n ---------- */
  var RX = 628, RR = 886, gPan = s('g', {}, svg);
  var gErrHd = s('g', {}, gPan);
  T(gErrHd, RX, 44, '誤差', 'hd'); T(gErrHd, RX + 38, 44, '跟真實曲線平均差幾個百分點', 'sm');
  function row(y, col, name, dash) {
    var g = s('g', {}, gPan), l = DD.line(g, RX, y - 5, RX + 30, y - 5, col, 3, dash);
    return { g: g, l: l, name: tint(T(g, RX + 40, y, name, 'lab'), col), num: T(g, RR, y, '', 'num', 'end') };
  }
  var rSim = row(78, C.blue, '只用模擬'), rOnly = row(110, C.orange, '只用實機'), rCo = row(142, C.green, '一起訓練'), rTruth = row(196, '#ffffff', '真實（平常看不到）', '6 5');
  var coSub = T(rCo.g, RX + 40, 162, '', 'sm');
  var gIn = s('g', {}, gPan), IX0 = 664, IX1 = 880, IY0 = 342, IY1 = 246, EMAX = 60;
  function ix(n) { return IX0 + (IX1 - IX0) * n / M.NMAX; }
  function iy(e) { return IY0 - (IY0 - IY1) * Math.min(e, EMAX) / EMAX; }
  T(gIn, RX, 232, '誤差隨實機資料筆數的變化', 'sm');
  DD.line(gIn, IX0, IY0, IX1, IY0, C.line, 1); DD.line(gIn, IX0, IY0, IX0, IY1, C.line, 1);
  T(gIn, IX0 - 6, IY0 + 4, '0', 'tk', 'end'); T(gIn, IX0 - 6, IY1 + 4, String(EMAX), 'tk', 'end');
  T(gIn, IX0, IY0 + 18, '0', 'tk', 'middle'); T(gIn, IX1, IY0 + 18, '50 筆', 'tk', 'end');
  DD.line(gIn, IX0, iy(M.eSim), IX1, iy(M.eSim), C.blue, 2);
  (function () {
    var dO = '', dC = '', n;
    for (n = 0; n <= M.NMAX; n++) {
      dC += (n ? ' L' : 'M') + ix(n).toFixed(1) + ',' + iy(M.fits[n].eCo).toFixed(1);
      if (n >= 1) dO += (n > 1 ? ' L' : 'M') + ix(n).toFixed(1) + ',' + iy(M.fits[n].eOnly).toFixed(1);
    }
    s('path', { d: dO, fill: 'none', stroke: C.orange, 'stroke-width': 2, 'stroke-linejoin': 'round' }, gIn);
    s('path', { d: dC, fill: 'none', stroke: C.green, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, gIn);
  })();
  var inMark = DD.line(gIn, 0, IY0, 0, IY1, C.yellow, 1.5, '3 3');
  var inDotO = s('circle', { r: 4, fill: C.orange }, gIn), inDotC = s('circle', { r: 4, fill: C.green }, gIn);

  /* ---------- state → picture ---------- */
  var n = DEF_N, vis = {}, A = { sim: 1, real: 1, only: 1, co: 1, fade: 1 };
  function render() {
    var F = M.fits[n], k, ab = [DD.lerp(1, F.ab[0], A.co), DD.lerp(0, F.ab[1], A.co)];
    simDots.forEach(function (d, j) { op(d, M.sim[j][0] <= A.sim ? 1 : 0); });
    lSim.setAttribute('d', lineD(M.fSim, 0, Math.max(A.sim, 0.001)));
    for (k = 0; k < M.NMAX; k++) { show(realDots[k], vis.real && k < n); realDots[k].setAttribute('r', (5 * DD.clamp(A.real * Math.max(n, 1) - k, 0, 1)).toFixed(2)); }
    show(gRealLab, !!vis.real); realLab.textContent = '實機資料：' + n + ' 筆';
    show(lOnly, vis.only && n >= 1);
    if (vis.only && n >= 1) lOnly.setAttribute('d', lineD(function (x) { return M.predOnly(F.c, x); }, 0.45 - 0.45 * A.only, 0.45 + 0.55 * A.only));
    show(lCo, !!vis.co);
    if (vis.co) lCo.setAttribute('d', lineD(function (x) { return M.predCo(ab, x); }, 0, 1));
    show(lTruth, !!vis.truth); op(lTruth, A.fade);
    show(rSim.g, true); show(rOnly.g, !!vis.only); show(rCo.g, !!vis.co); show(rTruth.g, !!vis.truth); op(rTruth.g, A.fade);
    show(gErrHd, !!vis.err); op(gErrHd, A.fade);
    [rSim, rOnly, rCo].forEach(function (r) { show(r.num, !!vis.err); op(r.num, A.fade); });
    rSim.num.textContent = f1(M.eSim); rOnly.num.textContent = n >= 1 ? f1(F.eOnly) : '沒有資料'; rCo.num.textContent = f1(F.eCo);
    coSub.textContent = '＝ 模擬曲線 × ' + F.ab[0].toFixed(2) + (F.ab[1] < 0 ? ' − ' : ' + ') + f1(Math.abs(F.ab[1]));
    show(gIn, !!vis.inset); op(gIn, vis.inset ? A.fade2 : 1);
    DD.set(inMark, { x1: ix(n), x2: ix(n) }); DD.set(inDotC, { cx: ix(n), cy: iy(F.eCo) });
    show(inDotO, n >= 1); if (n >= 1) DD.set(inDotO, { cx: ix(n), cy: iy(F.eOnly) });
  }

  /* ---------- step 6: the paper's numbers ---------- */
  var gBar = s('g', {}, svg), BX = 196, BS = 14;
  T(gBar, 40, 38, "論文數字 · Gotta Scoop 'Em All", 'hd');
  T(gBar, 40, 62, '機器人用湯匙把堅果舀出容器。2,500 筆模擬加 50 筆實機一起訓練，動作預算 18 步。', 'sm');
  tint(T(gBar, 40, 108, '一起訓練，舀出的杏仁', 'lab'), C.green);
  T(gBar, 240, 112, '100 %', 'big');
  T(gBar, 40, 152, '最後舀出的量，比其他做法多幾個百分點（深色：杏仁，淺色：開心果）', 'lab');
  var BARS = [{ name: '比啟發式', a: '29.7', p: '25.3' }, { name: '比只用實機', a: '26.5', p: '18.9' }, { name: '比只用模擬', a: '13.8', p: '7.5' }];
  BARS.forEach(function (b, j) {
    var y = 180 + j * 58;
    T(gBar, 40, y + 15, b.name, 'lab');
    b.ra = s('rect', { x: BX, y: y, width: 0, height: 20, rx: 3, fill: C.green }, gBar);
    b.rp = s('rect', { x: BX, y: y + 26, width: 0, height: 12, rx: 3, fill: C.green, 'fill-opacity': 0.45 }, gBar);
    T(gBar, BX + parseFloat(b.a) * BS + 10, y + 16, '+' + b.a, 'num');
    T(gBar, BX + parseFloat(b.p) * BS + 10, y + 37, '開心果 +' + b.p, 'sm');
  });
  DD.line(gBar, BX, 172, BX, 356, C.line, 1);
  T(gBar, 40, 388, '論文也寫到：只用模擬的模型一直高估動作的效果。', 'sm');
  T(gBar, 40, 410, '沒有測米粒這麼小的顆粒。', 'sm');
  function drawBars(t) { BARS.forEach(function (b) { b.ra.setAttribute('width', (t * parseFloat(b.a) * BS).toFixed(1)); b.rp.setAttribute('width', (t * parseFloat(b.p) * BS).toFixed(1)); }); }

  /* ---------- steps ---------- */
  var sl = null;
  function base(o) {     /* everything that is not animated in the step; n always returns to the default */
    show(gPlot, !o.bars); show(gPan, !o.bars); show(gBar, !!o.bars);
    vis = o; A = { sim: 1, real: 1, only: 1, co: 1, fade: 1, fade2: 1 };
    if (sl) { sl.el.disabled = !o.real || !!o.bars; sl.set(DEF_N); } else { n = DEF_N; render(); }
  }
  st.stepper([
    { say: '模擬很便宜，要幾千筆都有。但顆粒被簡化成一顆顆硬球，結果形狀對、幅度偏高。', enter: function () {
      base({}); st.anim(1000, function (t) { A.sim = t; render(); });
    } },
    { say: '實機資料才準，可是很貴，筆數很少，還集中在某一段。', enter: function () {
      base({ real: true }); st.anim(1200, function (t) { A.real = t; render(); });
    } },
    { say: '只用實機資料訓練：有資料的地方還行，沒資料的地方亂飄。', enter: function () {
      base({ real: true, only: true }); st.anim(1400, function (t) { A.only = t; render(); });
    } },
    { say: '兩種一起訓練：模擬給形狀，實機資料把高度拉回來。', enter: function () {
      base({ real: true, only: true, co: true, truth: true, err: true });
      st.anim(2200, function (t) { A.co = seg(t, 0.1, 0.7); A.fade = seg(t, 0.7, 1); render(); });
    } },
    { say: '拉滑桿改變實機資料筆數：綠線很快就貼近真實；橘線要很多資料才追得上。', enter: function () {
      base({ real: true, only: true, co: true, truth: true, err: true, inset: true });
      st.anim(700, function (t) { A.fade2 = t; render(); });
    } },
    { say: "論文數字：Gotta Scoop 'Em All，2,500 筆模擬加 50 筆實機，18 步內把杏仁舀完，舀出的量比只用模擬多 13.8 個百分點。", enter: function () {
      base({ bars: true }); st.anim(1200, function (t) { drawBars(t); });
    } }
  ]);
  sl = st.slider({ label: '實機資料筆數', min: 0, max: M.NMAX, step: 1, value: DEF_N, fmt: function (v) { return v + ' 筆'; }, oninput: function (v) { n = v; render(); } });
  sl.fire(); sl.el.disabled = true;
});
