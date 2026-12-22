/* power: "no significant difference" is not "equally good". Every possible outcome of n vs n trials is one cell
 * (x = SensorPerch successes, y = best-placement successes). Red = a two-sided Fisher exact test says p < 0.05.
 * Cell brightness = probability of that outcome under the true rates A, B. Power = total probability of the red cells.
 * Speed: the p-value matrix is cached per n; the cells are drawn as a few <path>s (one per colour × opacity bucket). */
DD.register('power', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*STATS-BEGIN*/
  function ddStats() {
    var LF = [0];
    function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
    function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
    /* two-sided Fisher exact test, a/n1 vs b/n2 successes: sum of the hypergeometric probabilities
       that are <= the observed one (relative tolerance 1e-7, as scipy does) */
    function fisher(a, n1, b, n2) {
      var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
      var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
      for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
      return Math.min(1, p);
    }
    /* Binomial(n, pr) pmf as an array 0..n */
    function binom(n, pr) {
      var out = new Float64Array(n + 1), k;
      if (pr <= 0) { out[0] = 1; return out; }
      if (pr >= 1) { out[n] = 1; return out; }
      var la = Math.log(pr), lb = Math.log(1 - pr);
      for (k = 0; k <= n; k++) out[k] = Math.exp(lch(n, k) + k * la + (n - k) * lb);
      return out;
    }
    /* p-value matrix for n vs n trials: M[y * (n + 1) + x] = Fisher p of y/n vs x/n.
       One hypergeometric pmf per column total K serves every cell on that anti-diagonal. */
    function pmatrix(n) {
      var m = n + 1, M = new Float64Array(m * m), K, lo, hi, den, q, y, z, p, th;
      for (K = 0; K <= 2 * n; K++) {
        lo = Math.max(0, K - n); hi = Math.min(n, K); den = lch(2 * n, K); q = [];
        for (y = lo; y <= hi; y++) q.push(Math.exp(lch(n, y) + lch(n, K - y) - den));
        for (y = lo; y <= hi; y++) {
          th = q[y - lo] * (1 + 1e-7); p = 0;
          for (z = 0; z < q.length; z++) if (q[z] <= th) p += q[z];
          M[y * m + (K - y)] = Math.min(1, p);
        }
      }
      return M;
    }
    /* probability that the test says p < alpha when the true rates are A (rows, y) and B (columns, x) */
    function power(n, A, B, M, alpha) {
      var m = n + 1, pa = binom(n, A), pb = binom(n, B), s = 0, y, x;
      alpha = alpha || 0.05; M = M || pmatrix(n);
      for (y = 0; y <= n; y++) for (x = 0; x <= n; x++) if (M[y * m + x] < alpha) s += pa[y] * pb[x];
      return s;
    }
    function stars(p) { return p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns'; }
    function fmtP(p) {
      if (p >= 0.9999) return 'p = 1';
      if (p < 0.001) return 'p < 0.001';
      return 'p = ' + p.toPrecision(2);
    }
    return { fisher: fisher, binom: binom, pmatrix: pmatrix, power: power, stars: stars, fmtP: fmtP };
  }
  /*STATS-END*/
  var S = ddStats();

  /* ---------- grid ---------- */
  var GX = 84, GY = 34, GS = 380, ALPHA = 0.05;
  var NB = 8, FAINT = { sig: 0.1, non: 0.06 };
  var COL = { sig: C.red, non: C.soft }, GBG = '#0f141a';
  /* opaque colours (colour blended over the grid background): touching cells then show no see-through seams */
  function mix(hex, a) {
    function ch(h, i) { return parseInt(h.substr(1 + 2 * i, 2), 16); }
    var out = '#';
    for (var i = 0; i < 3; i++) out += ('0' + Math.round(ch(GBG, i) + (ch(hex, i) - ch(GBG, i)) * a).toString(16)).slice(-2);
    return out;
  }
  s('rect', { x: GX - 1, y: GY - 1, width: GS + 2, height: GS + 2, fill: GBG, stroke: C.line, 'stroke-width': 1 }, svg);
  var gCells = s('g', {}, svg), paths = { sig: [], non: [] };
  ['non', 'sig'].forEach(function (k) {
    for (var b = 0; b <= NB; b++) paths[k].push(s('path', { d: '', fill: mix(COL[k], FAINT[k] + (1 - FAINT[k]) * b / NB) }, gCells));
  });
  var diag = DD.line(svg, 0, 0, 0, 0, C.blue, 1.2, '4 5');
  diag.setAttribute('opacity', '0.7');
  var ring = s('circle', { r: 7, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, svg);
  var gTicks = s('g', {}, svg);
  T(svg, GX - 4, 22, '↑ 最佳位置 成功次數', 'sm');
  T(svg, GX + GS / 2, 452, 'SensorPerch 成功次數 →', 'sm', 'middle');

  var cache = {};   /* n → { M, cells: per-cell path snippets } */
  function forN(n) {
    if (cache[n]) return cache[n];
    /* small grids: 1 px gaps between cells; dense grids: cells touch and overlap by 0.6 unit (up/right) so
       antialiasing leaves no hairline seams */
    var m = n + 1, c = GS / m, gap = c > 10 ? 1 : 0, w = gap ? c - gap : c + 0.6, cells = new Array(m * m), x, y, ws;
    ws = w.toFixed(2);
    for (y = 0; y <= n; y++) for (x = 0; x <= n; x++)
      cells[y * m + x] = 'M' + Math.min(GX + x * c + gap / 2, GX + GS - w).toFixed(2) + ' ' + Math.max(GY + GS - (y + 1) * c + gap / 2 - (gap ? 0 : 0.6), GY).toFixed(2) + 'h' + ws + 'v' + ws + 'h-' + ws + 'z';
    cache[n] = { M: S.pmatrix(n), cells: cells, c: c };
    return cache[n];
  }
  var tickN = -1;
  function ticks(n, c) {
    if (tickN === n) return; tickN = n;
    while (gTicks.firstChild) gTicks.removeChild(gTicks.firstChild);
    [0, n / 2, n].forEach(function (v) {
      var px = GX + (v + 0.5) * c, py = GY + GS - (v + 0.5) * c;
      DD.line(gTicks, px, GY + GS + 1, px, GY + GS + 6, C.mute, 1);
      T(gTicks, px, GY + GS + 21, String(v), 'tk', 'middle');
      DD.line(gTicks, GX - 6, py, GX - 1, py, C.mute, 1);
      T(gTicks, GX - 10, py + 4, String(v), 'tk', 'end');
    });
    DD.set(diag, { x1: GX + 0.5 * c, y1: GY + GS - 0.5 * c, x2: GX + (n + 0.5) * c, y2: GY + GS - (n + 0.5) * c });
  }

  /* ---------- right panel ---------- */
  var RX = 516;
  var head = T(svg, RX, 52, '測得出差異的機率', 'hd');
  var halo = s('rect', { x: RX - 12, y: 66, width: 210, height: 62, rx: 10, fill: 'none', stroke: C.red, 'stroke-width': 2, opacity: 0 }, svg);
  var big = T(svg, RX, 114, '', 'big');
  big.style.fontSize = '46px'; big.style.fill = C.red;
  s('rect', { x: RX, y: 140, width: 350, height: 12, rx: 6, fill: C.line }, svg);
  var pbar = s('rect', { x: RX, y: 140, width: 0, height: 12, rx: 6, fill: C.red }, svg);
  T(svg, RX, 176, '＝ 紅色格的機率加總', 'sm');
  var t1note = T(svg, RX, 197, 'Fisher 精確檢定偏保守，實際誤判率常低於 5%', 'sm');
  t1note.style.fill = C.orange;
  var l1 = T(svg, RX, 222, '', 'lab'), l2 = T(svg, RX, 245, '', 'lab');
  /* 論文的 n = 20 chip */
  s('rect', { x: RX - 2, y: 258, width: 138, height: 29, rx: 8, fill: 'rgba(244,211,69,0.08)', stroke: '#5a4f1c', 'stroke-width': 1 }, svg);
  T(svg, RX + 10, 277, '論文的 n =', 'lab');
  T(svg, RX + 94, 277, '20', 'num');
  /* legend */
  var LY = 314;
  function sq(x, y, col, opv) { return s('rect', { x: x, y: y - 11, width: 13, height: 13, rx: 2, fill: col, 'fill-opacity': opv }, svg); }
  sq(RX, LY, C.red, 1); T(svg, RX + 22, LY, '檢定說「有差異」（p < 0.05）', 'sm');
  sq(RX, LY + 24, C.soft, 1); T(svg, RX + 22, LY + 24, '檢定說不出差異', 'sm');
  [0.15, 0.4, 0.7, 1].forEach(function (o, i) { sq(RX + i * 15, LY + 48, C.soft, o); });
  T(svg, RX + 66, LY + 48, '同色內越亮越可能（相對目前的分布）', 'sm');
  s('circle', { cx: RX + 7, cy: LY + 67, r: 6, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, svg);
  T(svg, RX + 22, LY + 72, '最可能的結果附近', 'sm');
  DD.line(svg, RX, LY + 91, RX + 14, LY + 91, C.blue, 1.5, '4 4');
  T(svg, RX + 22, LY + 96, '兩邊成功次數一樣', 'sm');
  T(svg, RX, 432, '本站假設兩組試驗獨立、成功率固定；', 'sm');
  T(svg, RX, 450, '把 Fisher 雙尾 p < 0.05 的格子機率加總', 'sm');

  /* ---------- redraw ---------- */
  var sl = {};
  function redraw() {
    var n = Math.round(sl.n.get()), A = sl.A.get() / 100, B = sl.B.get() / 100;
    var F = forN(n), m = n + 1, M = F.M, pa = S.binom(n, A), pb = S.binom(n, B), max = 0, x, y, i, pr, k, b;
    for (y = 0; y <= n; y++) for (x = 0; x <= n; x++) { pr = pa[y] * pb[x]; if (pr > max) max = pr; }
    var buf = { sig: [], non: [] }, pow = 0;
    for (b = 0; b <= NB; b++) { buf.sig.push([]); buf.non.push([]); }
    for (y = 0; y <= n; y++) for (x = 0; x <= n; x++) {
      i = y * m + x; pr = pa[y] * pb[x];
      k = M[i] < ALPHA ? 'sig' : 'non';
      if (k === 'sig') pow += pr;
      b = pr / max < 0.02 ? 0 : Math.max(1, Math.ceil(pr / max * NB));
      buf[k][b].push(F.cells[i]);
    }
    ['sig', 'non'].forEach(function (kk) { for (b = 0; b <= NB; b++) paths[kk][b].setAttribute('d', buf[kk][b].join('')); });
    ticks(n, F.c);
    DD.set(ring, { cx: GX + (n * B + 0.5) * F.c, cy: GY + GS - (n * A + 0.5) * F.c });
    big.textContent = (pow > 0 && pow < 0.0005) ? '< 0.1 %' : (pow > 0.9995) ? '> 99.9 %' : (pow * 100).toFixed(1) + ' %';
    var same = Math.round(A * 100) === Math.round(B * 100);   /* no true difference: red mass = false-alarm rate */
    head.textContent = same ? '誤判有差異的機率（第一類錯誤）' : '測得出差異的機率';
    t1note.setAttribute('display', same ? 'inline' : 'none');
    pbar.setAttribute('width', (350 * pow).toFixed(1));
    l1.textContent = '假設真實成功率：最佳位置 ' + Math.round(A * 100) + ' %、SensorPerch ' + Math.round(B * 100) + ' %';
    var d = Math.round((A - B) * 100);
    l2.textContent = (d === 0 ? '假設兩者一樣好' : '真的差了 ' + Math.abs(d) + ' 個百分點') + '，各試 ' + n + ' 次';
    return pow;
  }

  /* ---------- steps + sliders ---------- */
  var prog = false, stepper = null;
  function setAll(A, B, n) { if (!sl.n) return; prog = true; sl.A.set(A); sl.B.set(B); sl.n.set(n); prog = false; redraw(); }
  function pulse() {
    st.loop(function (t) { halo.setAttribute('opacity', (0.35 + 0.65 * (0.5 + 0.5 * Math.cos(t * 4))).toFixed(2)); });
  }
  var fromSlider = false;
  stepper = st.stepper([
    { say: '假設兩種做法真正的成功率是 85% 和 70%，各試 20 次。每一格是一種可能的結果，同一種顏色裡越亮越可能發生；紅色格代表檢定會說「有顯著差異」。',
      enter: function () { halo.setAttribute('opacity', 0); setAll(85, 70, 20); } },
    { say: '把紅色格的機率加起來，只有大約 12%：真的差了 15 個百分點，各試 20 次，將近九成的機會測不出來。',
      enter: function () { setAll(85, 70, 20); pulse(); } },
    { say: '把次數加到各 100 次，同樣 15 點的差距，測得出來的機會也只升到大約三分之二。',
      enter: function () { halo.setAttribute('opacity', 0); setAll(85, 70, 100); } },
    { say: '所以論文說「和最佳位置沒有顯著差異」，意思是「沒測到差異」，不是「證明一樣好」。拖動滑桿自己試試。',
      enter: function () { halo.setAttribute('opacity', 0); if (!fromSlider) setAll(85, 70, 20); fromSlider = false; } }
  ]);
  function onSlide() {
    if (prog) return;
    if (stepper && stepper.current() !== 3) { fromSlider = true; stepper.go(3); }
    redraw();
  }
  sl.A = st.slider({ label: '假設真實成功率 A（人工最佳位置）', min: 50, max: 100, step: 1, value: 85, fmt: function (v) { return v + ' %'; }, oninput: onSlide });
  sl.B = st.slider({ label: '假設真實成功率 B（SensorPerch）', min: 30, max: 100, step: 1, value: 70, fmt: function (v) { return v + ' %'; }, oninput: onSlide });
  sl.n = st.slider({ label: '試驗次數 n', min: 10, max: 100, step: 10, value: 20, fmt: function (v) { return '各 ' + v + ' 次'; }, oninput: onSlide });
  [sl.A, sl.B, sl.n].forEach(function (x) { prog = true; x.fire(); prog = false; });
  stepper.go(0);
});
