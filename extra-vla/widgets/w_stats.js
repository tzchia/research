/* stats: how strong is the evidence? Counts are the paper's (Tables 1, 4; App. C). Intervals (Clopper–Pearson 95 %)
 * and p-values (two-sided Fisher exact, uncorrected) are computed here; tools/test_widget_stats.mjs checks the code. */
DD.register('stats', function (st) {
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
      var s = 0, i, la = Math.log(p), lb = Math.log(1 - p);
      for (i = 0; i <= k; i++) s += Math.exp(lch(n, i) + i * la + (n - i) * lb);
      return Math.min(1, s);
    }
    /* p in [0,1] where f(p) = 0.025; f monotone (inc = increasing) */
    function root25(f, inc) {
      var a = 0, b = 1, i, m;
      for (i = 0; i < 60; i++) { m = (a + b) / 2; if ((f(m) < 0.025) === inc) a = m; else b = m; }
      return (a + b) / 2;
    }
    /* Clopper–Pearson exact 95 % interval for k successes in n trials */
    function cp(k, n) {
      var lo = k === 0 ? 0 : root25(function (p) { return 1 - cdf(k - 1, n, p); }, true);   /* P(X >= k) */
      var hi = k === n ? 1 : root25(function (p) { return cdf(k, n, p); }, false);          /* P(X <= k) */
      return [lo, hi];
    }
    function fmtP(p) {
      if (p >= 0.9995) return 'p = 1';
      if (p < 0.001) return 'p < 0.001';
      if (p < 0.01) return 'p = ' + p.toFixed(4);
      return 'p = ' + p.toFixed(3);
    }
    return { fisher: fisher, cp: cp, fmtP: fmtP };
  }
  /*STATS-END*/
  var S = ddStats();
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function pct(v) { return (100 * v).toFixed(0) + '%'; }
  function pctCI(v) { var x = 100 * v; return (x > 0 && x < 1) || (x > 99 && x < 100) ? x.toFixed(1) + '%' : x.toFixed(0) + '%'; }

  var sl = st.slider({ label: '20 次裡成功幾次', min: 0, max: 20, step: 1, value: 15, fmt: function (v) { return v + ' / 20'; }, oninput: function (v) { if (live) live(v); } });
  var slEl = sl.el.parentNode; slEl.style.display = 'none';
  var live = null;

  /* ---------- step 1: interval width ---------- */
  function ciStep() {
    clear();
    var X0 = 190, W = 660, rows = [{ n: 20, y: 130, lab: '20 次（論文每格）' }, { n: 80, y: 250, lab: '80 次（本站假設示意）' }];
    function xs(p) { return X0 + W * p; }
    T(root, 20, 34, '同一個成功率，試的次數不同，可信範圍差很多', 'hd');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { DD.line(root, xs(p), 70, xs(p), 300, C.line, 1, '3 5'); T(root, xs(p), 320, pct(p), 'tk', 'middle'); });
    var el = rows.map(function (r) {
      T(root, 20, r.y + 5, r.lab, 'lab');
      var band = s('rect', { x: 0, y: r.y - 12, width: 0, height: 24, rx: 12, fill: 'rgba(131,193,103,0.25)', stroke: C.green }, root);
      var dot = s('circle', { cy: r.y, r: 8, fill: C.yellow }, root);
      var t = T(root, 0, r.y - 22, '', 'sm', 'middle'); t.style.fill = C.soft;
      return { r: r, band: band, dot: dot, t: t };
    });
    T(root, 20, 370, '綠色帶＝95% 信賴區間（Clopper–Pearson，本站計算）；黃點＝觀察到的成功率。', 'sm');
    T(root, 20, 392, '80 次那一列是假設的（同樣比例、成功次數 × 4），只為了比較寬度，不是論文的數字。', 'sm');
    live = function (k) {
      el.forEach(function (e) {
        var kk = k * e.r.n / 20, ci = S.cp(kk, e.r.n), p = kk / e.r.n;
        DD.set(e.band, { x: xs(ci[0]).toFixed(1), width: Math.max(xs(ci[1]) - xs(ci[0]), 2).toFixed(1) });
        DD.set(e.dot, { cx: xs(p).toFixed(1) });
        e.t.textContent = kk + '/' + e.r.n + '：' + pctCI(ci[0]) + '～' + pctCI(ci[1]);
        e.t.setAttribute('x', DD.clamp(xs(p), 200, 780).toFixed(1));
      });
    };
    sl.set(15);
  }

  /* ---------- step 2: per-task grid ---------- */
  var ROWS = [
    ['π0.5', [7, 7, 12, 6], [15, 20, 15, 18], [9, 8], [16, 17]],
    ['TA-VLA', [12, 18, 6, 16], [15, 20, 13, 20], [12, 13], [18, 15]],
    ['FACT (Joint)', [13, 10, 9, 9], [18, 17, 14, 15], null, null],
    ['FACT (Wrench)', [11, 10, 8, 9], [16, 19, 13, 15], [15, 16], [18, 18]]
  ];
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function grid() {
    clear();
    T(root, 20, 30, '每一格：指令訓練 → 加 ExTra 的成功次數，和本站重算的 p 值', 'hd');
    var X0 = 140, CW = 92, Y0 = 92, RH = 62;
    var cols = ['插頭', 'USB', '按鈕', '拔插頭', '合計', '插頭', '按鈕', '合計'];
    T(root, X0 + CW * 2.5, 58, 'KUKA iiwa（每格 20 次；合計 80 次）', 'sm', 'middle');
    T(root, X0 + CW * 6.5, 58, 'UR5e（合計 40 次）', 'sm', 'middle');
    cols.forEach(function (c, j) { T(root, X0 + CW * (j + 0.5), 80, c, j === 4 || j === 7 ? 'hd' : 'lab', 'middle'); });
    DD.line(root, X0 + CW * 5, 46, X0 + CW * 5, Y0 + RH * 4, C.mute, 1);
    ROWS.forEach(function (r, i) {
      var y = Y0 + RH * i;
      T(root, 20, y + 36, r[0], 'lab');
      var cells = [];
      r[1].forEach(function (b, j) { cells.push([b, r[2][j], 20]); });
      cells.push([sum(r[1]), sum(r[2]), 80]);
      if (r[3]) { r[3].forEach(function (b, j) { cells.push([b, r[4][j], 20]); }); cells.push([sum(r[3]), sum(r[4]), 40]); }
      else cells.push(null, null, null);
      cells.forEach(function (c, j) {
        var x = X0 + CW * j + 4, w = CW - 8;
        if (!c) { T(root, x + w / 2, y + 36, '未評估', 'sm', 'middle'); return; }
        var p = S.fisher(c[1], c[2], c[0], c[2]), sig = p < 0.05;
        s('rect', { x: x, y: y + 6, width: w, height: RH - 12, rx: 6, fill: sig ? 'rgba(131,193,103,0.18)' : 'rgba(255,255,255,0.03)', stroke: sig ? C.green : C.line }, root);
        T(root, x + w / 2, y + 28, c[0] + ' → ' + c[1], 'tk', 'middle').style.fill = C.yellow;
        tint(T(root, x + w / 2, y + 46, S.fmtP(p).replace('p = ', 'p=').replace('p < ', 'p<'), 'sm', 'middle'), sig ? C.green : C.mute);
      });
    });
    T(root, 20, 358, '綠框：p < 0.05（雙尾 Fisher，各格分開算、未校正）。論文附錄報告的是合併 Fisher 和依任務分層的 CMH 整體檢定。', 'sm');
    T(root, 20, 378, '22 格＝iiwa 4 種配置 × 4 任務＋UR5e 3 種配置 × 2 任務（不含共用 π0.5）：7 格 p < 0.05，22 格成功次數全部較高。', 'sm');
    T(root, 20, 398, '對 22 格做 Holm 多重比較校正後，仍顯著的是 π0.5 的 USB 和拔插頭兩格（本站計算）。', 'sm');
  }

  /* ---------- step 3: small differences ---------- */
  var PAIRS = [
    ['共用殘差 vs 各任務殘差', '表 1，KUKA 四任務', [61, 80, '各任務'], [62, 80, '共用']],
    ['估計力矩 vs 感測器外力矩', '表 4，三個單臂任務', [47, 60, '感測器'], [50, 60, '估計']],
    ['UR5e FACT (Wrench)', '表 1，指令訓練 → ＋ExTra', [31, 40, '基線'], [36, 40, '＋ExTra']],
    ['UR5e TA-VLA', '表 1，指令訓練 → ＋ExTra', [25, 40, '基線'], [33, 40, '＋ExTra']],
    ['插頭：殘差讀不讀力矩', '附錄 C', [8, 20, '不讀'], [15, 20, '讀']]
  ];
  function small() {
    clear();
    T(root, 20, 30, '「比較好」還是「沒測到差別」？', 'hd');
    var X0 = 330, W = 420; function xs(p) { return X0 + W * p; }
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { DD.line(root, xs(p), 48, xs(p), 362, C.line, 1, '3 5'); T(root, xs(p), 378, pct(p), 'tk', 'middle'); });
    PAIRS.forEach(function (r, i) {
      var y = 74 + i * 62;
      T(root, 20, y + 6, r[0], 'lab'); T(root, 20, y + 24, r[1], 'sm');
      [r[2], r[3]].forEach(function (a, j) {
        var yy = y - 6 + j * 22, ci = S.cp(a[0], a[1]), col = j ? C.green : C.mute;
        DD.line(root, xs(ci[0]), yy, xs(ci[1]), yy, col, 3);
        s('circle', { cx: xs(a[0] / a[1]), cy: yy, r: 5.5, fill: col }, root);
        tint(T(root, xs(ci[0]) - 8, yy + 4, a[2] + ' ' + a[0] + '/' + a[1], 'sm', 'end'), j ? C.green : C.soft);
      });
      var p = S.fisher(r[3][0], r[3][1], r[2][0], r[2][1]);
      T(root, 880, y + 10, S.fmtP(p), 'num', 'end');
    });
    T(root, 20, 404, '線段＝95% 信賴區間，只表示估計精度；跨任務合計的區間採簡化二項模型（假設各任務成功率相同），未涵蓋重新訓練的變異。', 'sm');
    T(root, 20, 424, '差異要看 p（雙尾 Fisher，本站重算），不能看區間是否重疊；p 大於 0.05 只能說「沒測到差別」，也不代表「一樣好」。', 'sm');
  }

  /* ---------- step 4: scope ---------- */
  function scope() {
    clear();
    T(root, 20, 30, '這些數字涵蓋的範圍', 'hd');
    var items = [
      ['一個訓練種子', '每格是一個訓練好的策略試 20 次；換個種子重訓會差多少，沒有量。'],
      ['擺放範圍 30 × 20 cm', '物體隨機擺在和示範相同的範圍內；起始姿勢固定。'],
      ['四個任務、兩種機器人', '插頭、USB、按鈕、雙臂拔插頭；UR5e 只做插頭和按鈕。都是主要沿一個方向施力（本站觀察）。'],
      ['需要柔順控制', '兩台都設 K = 1000 Nm/rad；Δ ≈ −K⁻¹τ 依賴這個「彈簧」。純位置控制的手臂沒有測。'],
      ['要同時記下指令與到達', '示範時必須記錄每一步的指令位置和實際位置；只記其中一種的資料，算不出偏移（本站推論）。'],
      ['共用殘差只認得訓練過的任務', '它讀的是任務編號（one-hot），沒在新任務上測過（論文自己列的限制）。']
    ];
    items.forEach(function (it, i) {
      var y = 52 + i * 60;
      s('rect', { x: 20, y: y, width: 860, height: 50, rx: 8, fill: '#10151c', stroke: C.line }, root);
      tint(T(root, 36, y + 21, it[0], 'lab'), C.yellow);
      T(root, 36, y + 40, it[1], 'sm');
    });
  }

  st.stepper([
    { say: '每格只有 20 次。20 次成功 15 次，真正的成功率落在 51%～91% 都說得通（95% 信賴區間，本站用 Clopper–Pearson 算）。拉拉看：次數少，區間就寬。',
      enter: function () { slEl.style.display = ''; ciStep(); } },
    { say: '所以一個任務一個任務比，多數不顯著。下表是每一格「指令訓練 → 加 ExTra」的成功次數和本站重算的 p 值（雙尾 Fisher，未做多重比較校正）。π0.5 在 KUKA 四個任務有三個顯著；TA-VLA 沒有一個單一任務顯著，要合併四個任務才顯著（p = 0.006）。',
      enter: function () { slEl.style.display = 'none'; live = null; grid(); } },
    { say: '有些「比較好」只差幾次成功：共用殘差 62/80 對各任務殘差 61/80；估計力矩 50/60 對感測器 47/60（p = 0.64）；UR5e 上 FACT (Wrench) 31/40 → 36/40（p = 0.225）。這些只能說「沒測到差別」，不能說「一樣好」或「更好」。',
      enter: function () { slEl.style.display = 'none'; live = null; small(); } },
    { say: '數字之外的範圍：每格只用一個訓練種子；物體只在 30 × 20 cm 內隨機擺；四個任務都是插、按、拔；手臂必須是柔順控制，而且要同時記下指令和到達位置。',
      enter: function () { slEl.style.display = 'none'; live = null; scope(); } }
  ]);
  st.bar.appendChild(slEl);
});
