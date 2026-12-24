/* s_results: VT-Refine success rates before / after RL fine-tuning (arXiv 2510.14930, Tab. 1 and Tab. 2 of the compiled PDF).
 * Yellow numbers are the paper's. Averages, differences, p-values and intervals are computed by this site
 * (tools/check_s.py asserts them, and runs the STATS block below against its own implementation).
 * The paper does not state the number of trials: step 5 ASSUMES 20 independent trials in every real cell (the smallest
 * common count that can produce every reported rate) and says so on the picture. It is a demonstration under that
 * assumption, not a bound of any kind: Fisher p-values change with the trial counts and not monotonically in general. */
DD.register('s_results', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }

  /*STATS-BEGIN*/
  function ddStats() {
    var LF = [0];
    function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
    function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
    /* two-sided Fisher exact test of a/n1 vs b/n2: sum of hypergeometric probabilities <= the observed one */
    function fisher(a, n1, b, n2) {
      var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
      var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
      for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
      return Math.min(1, p);
    }
    function cdf(k, n, p) {   /* P(X <= k), X ~ Bin(n, p) */
      if (k < 0) return 0; if (k >= n) return 1;
      if (p <= 0) return 1; if (p >= 1) return 0;
      var sum = 0, i, la = Math.log(p), lb = Math.log(1 - p);
      for (i = 0; i <= k; i++) sum += Math.exp(lch(n, i) + i * la + (n - i) * lb);
      return Math.min(1, sum);
    }
    function root25(f, inc) {
      var a = 0, b = 1, i, m;
      for (i = 0; i < 60; i++) { m = (a + b) / 2; if ((f(m) < 0.025) === inc) a = m; else b = m; }
      return (a + b) / 2;
    }
    /* Clopper–Pearson exact 95 % interval for k successes in n trials */
    function cp(k, n) {
      var lo = k === 0 ? 0 : root25(function (p) { return 1 - cdf(k - 1, n, p); }, true);
      var hi = k === n ? 1 : root25(function (p) { return cdf(k, n, p); }, false);
      return [lo, hi];
    }
    function fmtP(p) {
      if (p >= 0.9995) return 'p=1';
      if (p < 0.001) return 'p<0.001';
      if (p < 0.01) return 'p=' + p.toFixed(4);
      return 'p=' + p.toFixed(3);
    }
    return { fisher: fisher, cp: cp, fmtP: fmtP };
  }
  /*STATS-END*/
  var S = ddStats();

  /* ---------- the paper's tables ---------- */
  var A5 = ['00081', '00186', '00007', '00446', '00581'];
  var T1 = { vp: [.35, .40, .40, .20, .35], vf: [.50, .65, .75, .30, .45], tp: [.55, .55, .65, .40, .35], tf: [.85, .90, .95, .80, .75] };   /* Tab. 1 table-top, real */
  var H1 = { vp: [.15, .25, .35], vf: [.35, .30, .45], tp: [.30, .30, .35], tf: [.60, .65, .65] };                                          /* Tab. 1 semi-humanoid, real */
  var T2 = { vp: [.28, .32, .42, .12, .18], vf: [.57, .72, .84, .36, .52], tp: [.45, .48, .54, .34, .31], tf: [.82, .94, .98, .76, .78] };   /* Tab. 2 table-top, sim */
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  /* a mean as displayed: 2 decimals when that is exact, otherwise 3, so that the printed difference matches the printed means */
  function m3(v) { return Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? v.toFixed(2) : v.toFixed(3); }
  function pts(v) { var x = Math.round(v * 1000) / 10; return (x > 0 ? '＋' : x < 0 ? '−' : '') + Math.abs(x).toFixed(Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1); }

  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  /* ---------- steps 1-3: before -> after per asset (hollow circle = pre-trained, solid = fine-tuned, joined by a line) ---------- */
  function pairs(title, src, D, n, scratch) {
    clear();
    var Y0 = 392, Y1 = 96, SL = n === 5 ? 152 : 240, X0 = n === 5 ? 110 : 130;
    function py(v) { return Y0 - (Y0 - Y1) * v; }
    T(root, 20, 26, title, 'hd'); T(root, 880, 26, src, 'sm', 'end');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { DD.line(root, 76, py(v), 880, py(v), C.line, 1, v ? '3 5' : null); T(root, 68, py(v) + 4, v.toFixed(2), 'tk', 'end'); });
    T(root, 20, 70, '成功率', 'sm');
    var movers = [];
    A5.slice(0, n).forEach(function (a, i) {
      var cx = X0 + SL * i + SL / 2;
      T(root, cx, Y0 + 28, '零件 ' + a, 'lab', 'middle');
      [['vp', 'vf', C.orange, -34], ['tp', 'tf', C.blue, 34]].forEach(function (k) {
        var x = cx + k[3], a0 = D[k[0]][i], a1 = D[k[1]][i];
        var ln = DD.line(root, x, py(a0), x, py(a0), k[2], 3);
        s('circle', { cx: x, cy: py(a0), r: 6, fill: C.bg, stroke: k[2], 'stroke-width': 2.5 }, root);
        var dot = s('circle', { cx: x, cy: py(a0), r: 6.5, fill: k[2] }, root);
        T(root, x, py(a0) + 22, a0.toFixed(2), 'num', 'middle');
        var lab = T(root, x, py(a1) - 12, a1.toFixed(2), 'num', 'middle');
        movers.push(function (t) { var y = DD.lerp(py(a0), py(a1), t); ln.setAttribute('y2', y.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); lab.setAttribute('opacity', t > 0.95 ? 1 : 0); });
      });
      if (scratch) { tint(T(root, cx, Y0 + 5, '✕', 'lab', 'middle'), C.red); }
    });
    st.anim(900, function (t) { movers.forEach(function (f) { f(t); }); });
    var ly = 446;
    s('circle', { cx: 30, cy: ly - 4, r: 6, fill: C.bg, stroke: C.mute, 'stroke-width': 2.5 }, root); T(root, 42, ly, '預訓練（只用真機示範）', 'sm');
    s('circle', { cx: 210, cy: ly - 4, r: 6.5, fill: C.mute }, root); T(root, 222, ly, '模擬微調後', 'sm');
    DD.line(root, 330, ly - 4, 354, ly - 4, C.orange, 3); T(root, 360, ly, '只有視覺', 'sm');
    DD.line(root, 440, ly - 4, 464, ly - 4, C.blue, 3); T(root, 470, ly, '視覺＋觸覺', 'sm');
    if (scratch) { tint(T(root, 580, ly, '✕', 'lab'), C.red); T(root, 598, ly, '不經預訓練、直接微調：十格全部 0.00', 'sm'); }
    var dv = mean(D.vf) - mean(D.vp), dt = mean(D.tf) - mean(D.tp);
    T(root, 20, 480, '平均（本站計算）', 'lab');
    tint(T(root, 150, 480, '只有視覺 ' + m3(mean(D.vp)) + ' → ' + m3(mean(D.vf)) + '（' + pts(dv) + ' 個百分點）', 'lab'), C.orange);
    tint(T(root, 510, 480, '視覺＋觸覺 ' + m3(mean(D.tp)) + ' → ' + m3(mean(D.tf)) + '（' + pts(dt) + ' 個百分點）', 'lab'), C.blue);
    var inexact = [D.vp, D.vf, D.tp, D.tf].some(function (a) { return m3(mean(a)).length > 4; });
    T(root, 20, 506, (scratch ? '模擬裡每格試幾回合，論文沒有寫；公開的評估設定檔是一次 100 個環境。' : '每格試了幾次，論文沒有寫。數字都是 0.05 的倍數，和「每格 20 次」相容（本站推算，見第 5 步）。') +
      (inexact && n === 3 ? '平均與差值各自四捨五入。' : ''), 'sm');
  }

  /* ---------- step 4: real <-> sim chains for the five table-top assets ---------- */
  function gaps() {
    clear();
    T(root, 20, 26, '真機 ↔ 模擬差多少？桌面雙臂的五個零件', 'hd'); T(root, 880, 26, '論文表 1、表 2；差值為本站計算', 'sm', 'end');
    var Y0 = 318, Y1 = 92;
    function py(v) { return Y0 - (Y0 - Y1) * v; }
    A5.forEach(function (a, i) {
      var x0 = 44 + i * 170, xs = [x0 + 20, x0 + 60, x0 + 100, x0 + 140];
      s('rect', { x: x0, y: 62, width: 80, height: 268, fill: 'rgba(185,163,255,0.07)' }, root);
      s('rect', { x: x0 + 80, y: 62, width: 80, height: 268, fill: 'rgba(88,196,221,0.07)' }, root);
      T(root, x0 + 80, 56, '零件 ' + a, 'lab', 'middle');
      T(root, x0 + 40, 80, '預訓練', 'sm', 'middle'); T(root, x0 + 120, 80, '微調後', 'sm', 'middle');
      [0, 0.5, 1].forEach(function (v) { DD.line(root, x0, py(v), x0 + 160, py(v), C.line, 1, '3 5'); });
      ['真', '模', '模', '真'].forEach(function (l, k) { T(root, xs[k], Y0 + 30, l, 'sm', 'middle'); });
      [[[T1.vp[i], T2.vp[i], T2.vf[i], T1.vf[i]], C.orange], [[T1.tp[i], T2.tp[i], T2.tf[i], T1.tf[i]], C.blue]].forEach(function (sr) {
        var v = sr[0], k;
        for (k = 0; k < 3; k++) DD.line(root, xs[k], py(v[k]), xs[k + 1], py(v[k + 1]), sr[1], k === 1 ? 1.5 : 3, k === 1 ? '4 4' : null);
        for (k = 0; k < 4; k++) s('circle', { cx: xs[k], cy: py(v[k]), r: 4.5, fill: sr[1] }, root);
      });
      tint(T(root, x0 + 80, 374, '觸 ' + pts(T2.tp[i] - T1.tp[i]) + '　' + pts(T1.tf[i] - T2.tf[i]), 'tk', 'middle'), C.blue);
      tint(T(root, x0 + 80, 394, '視 ' + pts(T2.vp[i] - T1.vp[i]) + '　' + pts(T1.vf[i] - T2.vf[i]), 'tk', 'middle'), C.orange);
    });
    T(root, 38, 96, '1.0', 'tk', 'end'); T(root, 38, py(0.5) + 4, '0.5', 'tk', 'end'); T(root, 38, Y0 + 4, '0', 'tk', 'end');
    T(root, 20, 424, '每個零件下面兩個數：左＝預訓練策略從真機搬到模擬的變化，右＝微調後從模擬搬回真機的變化（百分點）。', 'sm');
    T(root, 20, 452, '平均（本站計算）', 'lab');
    tint(T(root, 150, 452, '視覺＋觸覺：真機→模擬 ' + pts(mean(T2.tp) - mean(T1.tp)) + '，模擬→真機 ' + pts(mean(T1.tf) - mean(T2.tf)), 'lab'), C.blue);
    tint(T(root, 150, 476, '只有視覺：真機→模擬 ' + pts(mean(T2.vp) - mean(T1.vp)) + '，模擬→真機 ' + pts(mean(T1.vf) - mean(T2.vf)), 'lab'), C.orange);
    T(root, 20, 506, '若真機每格 20 次、模擬每格 100 回合（本站假設），20 格裡沒有任何一格的真機／模擬差異達 p < 0.1。半人形沒有模擬數字。', 'sm');
  }

  /* ---------- step 5: evidence strength under the assumption n = 20 ---------- */
  function strength() {
    clear();
    var N = 20;
    T(root, 20, 26, '假設每格 20 次，哪些比較達到未校正的顯著門檻？', 'hd');
    tint(T(root, 880, 26, '論文沒寫試驗次數；20 次是本站的假設', 'sm', 'end'), C.red);
    var CX = [310, 530, 750], CW = 212;
    ['只有視覺：預訓練 → 微調', '視覺＋觸覺：預訓練 → 微調', '微調後：只有視覺 → ＋觸覺'].forEach(function (h, j) { T(root, CX[j], 54, h, 'lab', 'middle'); });
    var y = 60;
    function k20(v) { return Math.round(v * N); }
    function row(label, cells, bold) {
      T(root, 20, y + 21, label, bold ? 'hd' : 'lab');
      cells.forEach(function (c, j) {
        var p = S.fisher(c[0], c[2], c[1], c[2]), sig = p < 0.05, x = CX[j] - CW / 2 + 6;
        s('rect', { x: x, y: y + 3, width: CW - 12, height: 26, rx: 6, fill: sig ? 'rgba(131,193,103,0.18)' : 'rgba(255,255,255,0.03)', stroke: sig ? C.green : C.line }, root);
        tint(T(root, CX[j] + 12, y + 21, c[0] + '/' + c[2] + ' → ' + c[1] + '/' + c[2], 'tk', 'end'), C.yellow);
        tint(T(root, CX[j] + 22, y + 21, S.fmtP(p), 'tk'), sig ? C.green : C.mute);
      });
      y += 32;
    }
    function block(name, D, n) {
      T(root, 20, y + 20, name, 'sm'); y += 24;
      var sum = [0, 0, 0, 0], i;
      for (i = 0; i < n; i++) {
        var a = [k20(D.vp[i]), k20(D.vf[i]), k20(D.tp[i]), k20(D.tf[i])];
        a.forEach(function (v, k) { sum[k] += v; });
        row('零件 ' + A5[i], [[a[0], a[1], N], [a[2], a[3], N], [a[1], a[3], N]]);
      }
      row('合計', [[sum[0], sum[1], N * n], [sum[2], sum[3], N * n], [sum[1], sum[3], N * n]], true);
    }
    block('桌面雙臂（真機）', T1, 5);
    block('半人形（真機）', H1, 3);
    T(root, 20, 464, '綠框：p < 0.05（雙尾 Fisher 精確檢定，本站計算；各格分開算，未做多重比較校正）。「合計」把不同零件當同質試驗相加，僅供探索。', 'sm');
    T(root, 20, 484, '單看一個零件，20 次很難分出高下：11/20 的 95% 信賴區間是 32%～77%，18/20 是 68%～99%（Clopper–Pearson，本站計算）。', 'sm');
    T(root, 20, 504, '這只示範「各格都是 20 次獨立試驗」這個假設下的結果；試驗次數會影響檢定結果（例如 4/10 對 8/10，p ≈ 0.170）。', 'sm');
  }

  st.stepper([
    { say: '桌面雙臂、真機。每個零件兩條線：空心圓是只用示範預訓練，實心圓是模擬微調之後。十格全部進步；平均而言加了觸覺的進步較多，零件 00007 是例外。',
      enter: function () { pairs('桌面雙臂・真機', '論文表 1', T1, 5, false); } },
    { say: '半人形、真機，三個零件。視覺＋觸覺平均從約 0.32 到約 0.63；只有視覺的從 0.25 到約 0.37，其中零件 00186 只多了 5 個百分點。',
      enter: function () { pairs('半人形・真機', '論文表 1', H1, 3, false); } },
    { say: '桌面雙臂在模擬裡的同一批策略。微調讓只有視覺的平均多約 34 個百分點，視覺＋觸覺多約 43 個。不經預訓練、直接微調的對照組，十格全部是 0。',
      enter: function () { pairs('桌面雙臂・模擬', '論文表 2', T2, 5, true); } },
    { say: '桌面雙臂的真機和模擬差多少？預訓練策略搬進模擬，平均掉 7.6 個百分點。微調後搬回真機，視覺＋觸覺幾乎沒掉（0.6），只有視覺掉 7.2。',
      enter: gaps },
    { say: '論文沒寫每格試幾次。若假設各格都是 20 次獨立試驗：加觸覺的微調，桌面五個零件有四個單獨達 p < 0.05（未校正）；只有視覺的，沒有一個零件單獨達到。',
      enter: strength }
  ]);
});
