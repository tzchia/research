/* l_vitac: how strong is 3D-ViTac's evidence? Success rates are the paper's (arXiv 2410.24091 Tab. 1, 2, 3 and the bar
 * labels of Fig. 6), converted to counts out of 20 (rate × 20 episodes). Intervals (Clopper–Pearson 95 %) and p-values
 * (two-sided Fisher exact, uncorrected) are computed here; tools/check_l.py recomputes them with scipy. */
DD.register('l_vitac', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }
  function ddStats() {
    var LF = [0];
    function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
    function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
    function fisher(a, n1, b, n2) {
      var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
      var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
      for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
      return Math.min(1, p);
    }
    function cdf(k, n, p) {
      if (k < 0) return 0; if (k >= n) return 1;
      if (p <= 0) return 1; if (p >= 1) return 0;
      var sum = 0, i, la = Math.log(p), lb = Math.log(1 - p);
      for (i = 0; i <= k; i++) sum += Math.exp(lch(n, i) + i * la + (n - i) * lb);
      return Math.min(1, sum);
    }
    function root25(f, inc) { var a = 0, b = 1, i, m; for (i = 0; i < 60; i++) { m = (a + b) / 2; if ((f(m) < 0.025) === inc) a = m; else b = m; } return (a + b) / 2; }
    function cp(k, n) {
      var lo = k === 0 ? 0 : root25(function (p) { return 1 - cdf(k - 1, n, p); }, true);
      var hi = k === n ? 1 : root25(function (p) { return cdf(k, n, p); }, false);
      return [lo, hi];
    }
    function fmtP(p) { if (p >= 0.9995) return 'p = 1'; if (p < 0.001) return 'p < 0.001'; if (p < 0.01) return 'p = ' + p.toFixed(4); return 'p = ' + p.toFixed(3); }
    return { fisher: fisher, cp: cp, fmtP: fmtP };
  }
  var S = ddStats();
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function pct(v) { return (100 * v).toFixed(0) + '%'; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function shortP(p) { return S.fmtP(p).replace('p = ', 'p=').replace('p < ', 'p<'); }

  /* Table 1, whole-task successes out of 20: Egg Steaming, Fruit Preparation, Hex Key Collection, Sandwich Serving */
  var T1 = [['RGB', [10, 9, 9, 12]], ['RGB＋觸覺圖', [14, 14, 12, 15]], ['點雲', [11, 9, 13, 13]], ['點雲＋觸覺圖', [14, 13, 10, 13]], ['點雲＋3D 觸覺點', [17, 16, 18, 17]]];
  var TASKS = [['蒸蛋', '30 段示範'], ['備水果', '30 段示範'], ['收六角扳手', '30 段示範'], ['盛三明治', '50 段示範']];

  /* ---- step 1: grid ---- */
  function grid() {
    clear();
    T(root, 20, 30, '表 1：四個雙臂任務的「整個任務」成功次數（每格 20 次）', 'hd');
    var X0 = 196, CW = 136, Y0 = 86, RH = 64, ours = T1[4][1];
    TASKS.forEach(function (t, j) { T(root, X0 + CW * (j + 0.5), 58, t[0], 'lab', 'middle'); T(root, X0 + CW * (j + 0.5), 76, t[1], 'sm', 'middle'); });
    T(root, X0 + CW * 4.5, 58, '四任務合計', 'hd', 'middle'); T(root, X0 + CW * 4.5, 76, '80 次（簡化）', 'sm', 'middle');
    T1.forEach(function (r, i) {
      var y = Y0 + RH * i, isO = i === 4, cells = r[1].map(function (k, j) { return [k, 20, ours[j]]; });
      cells.push([sum(r[1]), 80, sum(ours)]);
      tint(T(root, 20, y + 30, r[0], 'lab'), isO ? C.green : C.soft);
      T(root, 20, y + 48, isO ? '（論文的方法）' : '', 'sm');
      cells.forEach(function (c, j) {
        var x = X0 + CW * j + 5, w = CW - 10, p = isO ? 1 : S.fisher(c[2], c[1], c[0], c[1]), sig = !isO && p < 0.05;
        s('rect', { x: x, y: y + 5, width: w, height: RH - 10, rx: 6, fill: isO ? 'rgba(131,193,103,0.10)' : sig ? 'rgba(131,193,103,0.18)' : 'rgba(255,255,255,0.03)', stroke: sig ? C.green : C.line }, root);
        s('rect', { x: x + 8, y: y + RH - 15, width: w - 16, height: 4, rx: 2, fill: C.line }, root);
        s('rect', { x: x + 8, y: y + RH - 15, width: (w - 16) * c[0] / c[1], height: 4, rx: 2, fill: isO ? C.green : C.blue }, root);
        tint(T(root, x + (isO ? w / 2 : 40), y + 30, c[0] + '/' + c[1], 'tk', 'middle'), C.yellow);
        if (!isO) tint(T(root, x + w - 8, y + 30, shortP(p), 'sm', 'end'), sig ? C.green : C.mute);
      });
    });
    T(root, 20, 428, '次數＝論文的成功率 × 20（本站換算）。p＝和最下面一列比（雙尾 Fisher，本站計算，各格分開算、未做多重比較校正）。', 'sm');
    T(root, 20, 450, '綠框：p < 0.05。最下面一列是比較基準（淡綠底）：16 個單一任務的格子裡，它的成功次數全部較高，其中 5 格 p < 0.05。', 'sm');
    T(root, 20, 472, '合計欄把四個不同任務的 80 次當成同一批來算，只用來看整體趨勢；論文本身沒有做任何統計檢定。', 'sm');
  }

  /* ---- generic CI rows ---- */
  function axis(X0, W, y1, y2) {
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { DD.line(root, X0 + W * p, y1, X0 + W * p, y2, C.line, 1, '3 5'); T(root, X0 + W * p, y2 + 16, pct(p), 'tk', 'middle'); });
  }
  function ciRow(X0, W, y, k, n, col, lab) {
    var ci = S.cp(k, n);
    DD.line(root, X0 + W * ci[0], y, X0 + W * ci[1], y, col, 3);
    s('circle', { cx: X0 + W * k / n, cy: y, r: 5.5, fill: col }, root);
    if (lab) tint(T(root, X0 + W * ci[0] - 8, y + 4, lab, 'sm', 'end'), col === C.mute ? C.soft : col);
  }

  /* ---- step 2: which change mattered ---- */
  var PAIRS = [
    ['RGB 加上觸覺圖', '觸覺當影像、走另一支 CNN', [40, 'RGB'], [55, 'RGB＋觸覺圖']],
    ['點雲加上觸覺圖', '同上，但視覺換成點雲（PointNet++）', [46, '點雲'], [50, '點雲＋觸覺圖']],
    ['觸覺圖改成 3D 觸覺點', '加了空間座標，也改成同一個點雲編碼器', [50, '點雲＋觸覺圖'], [68, '點雲＋3D 點']],
    ['點雲加上 3D 觸覺點', '論文的主要對照', [46, '點雲'], [68, '點雲＋3D 點']]
  ];
  function pairs() {
    clear();
    T(root, 20, 30, '是「有觸覺」還是「觸覺的給法」造成差別？（四任務合計，各 80 次）', 'hd');
    var X0 = 380, W = 380;
    axis(X0, W, 50, 370);
    PAIRS.forEach(function (r, i) {
      var y = 86 + i * 78;
      T(root, 20, y + 4, r[0], 'lab'); T(root, 20, y + 24, r[1], 'sm');
      ciRow(X0, W, y - 8, r[2][0], 80, C.mute, r[2][1] + ' ' + r[2][0] + '/80');
      ciRow(X0, W, y + 16, r[3][0], 80, C.green, r[3][1] + ' ' + r[3][0] + '/80');
      T(root, 880, y + 8, S.fmtP(S.fisher(r[3][0], 80, r[2][0], 80)), 'num', 'end');
    });
    T(root, 20, 424, '線段＝95% 信賴區間（Clopper–Pearson，本站計算）；合計採簡化二項模型（把四個任務當同一批），沒有涵蓋重新訓練的變異。', 'sm');
    T(root, 20, 446, '第 2 列：點雲再加一支獨立 CNN 讀的觸覺圖，46 → 50，沒測到顯著改善。第 3 列：改成 3D 觸覺點，50 → 68。', 'sm');
    T(root, 20, 468, '注意第 3 列一次換了兩件事：觸覺帶了空間座標，而且和視覺點進同一個編碼器；兩者各自的貢獻分不開。', 'sm');
  }

  /* ---- step 3: ablations ---- */
  var ABL = [
    ['只有觸覺點（沒有相機）', 2, 3, C.purple], ['單相機點雲', 10, 6, C.mute], ['單相機點雲＋觸覺點', 16, 14, C.green],
    ['三相機點雲', 11, 13, C.mute], ['三相機＋4 × 4 觸覺', 15, 15, C.teal], ['三相機＋8 × 8 觸覺', 17, 17, C.teal],
    ['三相機＋16 × 16 二值', 12, 15, C.orange], ['三相機＋16 × 16 連續', 17, 18, C.green]
  ];
  function ablate() {
    clear();
    T(root, 20, 30, '拿掉相機、降低觸覺解析度，各掉多少？（整個任務；次數依每組 20 次換算）', 'hd');
    var XA = 250, XB = 580, W = 280;
    T(root, XA + W / 2, 58, '蒸蛋', 'lab', 'middle'); T(root, XB + W / 2, 58, '收六角扳手', 'lab', 'middle');
    axis(XA, W, 68, 340); axis(XB, W, 68, 340);
    ABL.forEach(function (r, i) {
      var y = 86 + i * 33;
      tint(T(root, 20, y + 4, r[0], 'sm'), C.soft);
      ciRow(XA, W, y, r[1], 20, r[3]); ciRow(XB, W, y, r[2], 20, r[3]);
      tint(T(root, XA - 8, y + 4, r[1] + '/20', 'tk', 'end'), C.yellow);
      tint(T(root, XB - 8, y + 4, r[2] + '/20', 'tk', 'end'), C.yellow);
    });
    DD.line(root, 20, 86 + 3 * 33 - 17, 880, 86 + 3 * 33 - 17, C.line, 1);
    T(root, 20, 386, '上三列：表 2。下五列：圖 6 柱上標示（都配三相機點雲）。兩處都沒另載試驗次數，本站依主實驗每組 20 次換算與檢定。', 'sm');
    T(root, 20, 408, '只用觸覺點：2/20、3/20，仍有少數成功，但成功率很低。單相機＋觸覺 vs 三相機無觸覺：16 vs 11（' + shortP(S.fisher(16, 20, 11, 20)) + '）、14 vs 13（' + shortP(S.fisher(14, 20, 13, 20)) + '）。', 'sm');
    T(root, 20, 430, '8 × 8 vs 16 × 16：17 vs 17、17 vs 18，分不出來（論文文字寫 16 × 16「略勝」）。', 'sm');
    T(root, 20, 452, '二值 vs 連續（同為 16 × 16）：12 vs 17（' + shortP(S.fisher(17, 20, 12, 20)) + '）、15 vs 18（' + shortP(S.fisher(18, 20, 15, 20)) + '）；兩任務合計 27/40 vs 35/40（' + shortP(S.fisher(35, 40, 27, 40)) + '）。', 'sm');
    T(root, 20, 474, '表 1 的任務名是 Egg Steaming，表 2 寫成 Egg Cooking；同一欄的數字相同，本站視為同一個任務。', 'sm');
  }

  /* ---- step 4: single-arm + human study ---- */
  var BULB = [['RGB', 17, C.mute], ['RGB＋觸覺圖', 19, C.mute], ['點雲', 17, C.mute], ['點雲＋3D 觸覺點', 20, C.green], ['同上，換一組新感測器', 20, C.teal], ['同上，感測器位置稍微移動', 18, C.teal]];
  var PEG = [['RGB', 6, C.mute], ['RGB＋觸覺圖', 13, C.mute], ['點雲', 13, C.mute], ['點雲＋3D 觸覺點', 17, C.green]];
  function single() {
    clear();
    T(root, 20, 30, '附錄的單臂任務，和一個不是成功率的實驗', 'hd');
    var X0 = 250, W = 250;
    T(root, 20, 58, '表 3：取下燈泡（最後一步「放到桌上」，20 次）', 'lab');
    axis(X0, W, 64, 196);
    BULB.forEach(function (r, i) { var y = 80 + i * 21; tint(T(root, 20, y + 4, r[0], 'sm'), C.soft); ciRow(X0, W, y, r[1], 20, r[2]); tint(T(root, X0 + W + 44, y + 4, r[1] + '/20', 'tk', 'end'), C.yellow); });
    T(root, 20, 246, '表 3：插銷入孔（最後一步「插入」，20 次）', 'lab');
    axis(X0, W, 252, 342);
    PEG.forEach(function (r, i) { var y = 268 + i * 21; tint(T(root, 20, y + 4, r[0], 'sm'), C.soft); ciRow(X0, W, y, r[1], 20, r[2]); tint(T(root, X0 + W + 44, y + 4, r[1] + '/20', 'tk', 'end'), C.yellow); });
    T(root, 20, 386, '插入：點雲＋3D 觸覺點 17/20 對 RGB 6/20（' + shortP(S.fisher(17, 20, 6, 20)) + '），對另外兩種 13/20（' + shortP(S.fisher(17, 20, 13, 20)) + '）。', 'sm');
    T(root, 20, 408, '換感測器 20/20、移位置 18/20：只在燈泡這一個任務上測，都沒測到差別；不等於「換了一定沒差」。', 'sm');
    /* human study card */
    s('rect', { x: 566, y: 50, width: 314, height: 300, rx: 10, fill: '#10151c', stroke: C.orange }, root);
    tint(T(root, 582, 76, '圖 5：示範者看不看得到觸覺畫面', 'lab'), C.orange);
    [['量的是', '完成一次任務的秒數'], ['不是', '策略的成功率'], ['人數', '10 位新手，兩組各 5 人'], ['任務', '蒸蛋、收六角扳手'], ['次數', '每人連做 5 次']].forEach(function (r, i) {
      T(root, 582, 106 + i * 26, r[0], 'sm'); tint(T(root, 640, 106 + i * 26, r[1], 'sm'), i < 2 ? C.yellow : C.soft);
    });
    T(root, 582, 246, '論文只給曲線，沒有數字表，', 'sm');
    T(root, 582, 266, '也沒有檢定；更沒有拿兩組的', 'sm');
    T(root, 582, 286, '資料各訓練一個策略來比。', 'sm');
    T(root, 582, 316, '所以它支持的是「做得比較快」，', 'sm');
    T(root, 582, 336, '不是「訓練出來的策略比較好」。', 'sm');
    T(root, 20, 440, '表 3 沒有「整個任務」欄，這裡取每個任務的最後一步；也沒有「點雲＋觸覺圖」這個對照組。', 'sm');
    T(root, 20, 462, '兩個單臂任務各用 30 段示範；N_finger = 2，所以點雲是 512 ＋ 512 點。', 'sm');
  }

  /* ---- step 5: scope ---- */
  function scope() {
    clear();
    T(root, 20, 30, '這些數字涵蓋的範圍', 'hd');
    var items = [
      ['每格 20 次，訓練幾次沒寫', '論文沒說每種方法重訓幾次、用幾個種子；20 次裡成功 17 次，95% 區間是 62%～97%（本站計算）。'],
      ['示範 30 或 50 段', '四個雙臂任務各 30、30、30、50 段遙操作示範；表 1 的方法都訓練 2,000 個 epoch、都用三台相機。'],
      ['隨機範圍只寫了一項', '蒸蛋的蛋盒起始位置在 7–10 cm 的範圍內變動；其餘任務的擺放範圍沒有給數字。'],
      ['步驟欄怎麼算沒寫', '任務各有四步，表裡列三步＋整個任務；步驟欄由左到右不增，看起來是累計，但論文沒有說明。'],
      ['觸覺讀值的尺度', '論文只說換感測器後「normalization 之後」分布幾乎相同，沒有寫公式；讀值不能直接當成絕對力。'],
      ['作者自己列的限制', '真實多模態資料很貴；缺乏這款觸覺感測器的模擬，限制了隨機化與資料擴充的規模。']
    ];
    items.forEach(function (it, i) {
      var y = 52 + i * 68;
      s('rect', { x: 20, y: y, width: 860, height: 56, rx: 8, fill: '#10151c', stroke: C.line }, root);
      tint(T(root, 36, y + 23, it[0], 'lab'), C.yellow);
      T(root, 36, y + 44, it[1], 'sm');
    });
  }

  st.stepper([
    { say: '表 1 每格 20 次。四個任務裡「點雲＋3D 觸覺點」的成功次數都最高；但單看一個任務，多數差距並不顯著。', enter: grid },
    { say: '四個任務合計：點雲加獨立 CNN 讀的觸覺圖，沒測到顯著改善（46 → 50）；改成 3D 觸覺點後 50 → 68，但一次換了兩件事。', enter: pairs },
    { say: '消融：只用觸覺點成功率很低；單相機加觸覺對三相機不加觸覺，沒測到差別；8 × 8 和 16 × 16 也分不出來。', enter: ablate },
    { say: '附錄的單臂任務方向一致。另外，「示範者看得到觸覺畫面」那個實驗量的是完成時間，不是成功率。', enter: single },
    { say: '讀這些數字時要記得：每格 20 次、種子數沒寫、隨機範圍只交代了一項，而且論文沒有做統計檢定。', enter: scope }
  ]);
});
