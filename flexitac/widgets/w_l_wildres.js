/* l_wildres: how strong is Touch in the Wild's evidence? Success rates are the paper's (arXiv 2507.15062 Tab. 1–3),
 * converted to counts out of 20 (rate × 20 trials); Fig. 7 values were read off the plot (all multiples of 0.05).
 * Intervals (Clopper–Pearson 95 %) and p-values (two-sided Fisher exact, uncorrected) are computed here;
 * tools/check_l.py recomputes them with scipy. */
DD.register('l_wildres', function (st) {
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

  /* Table 1, whole-task successes out of 20: Test Tube Collection, Pencil Insertion, Fluid Transfer, Whiteboard Erasing */
  var T1 = [['只用視覺', [5, 9, 11, 11]], ['觸覺 CNN 直接串接', [10, 14, 14, 9]], ['聯合編碼器，不預訓練', [14, 15, 16, 12]], ['聯合編碼器＋預訓練', [17, 17, 18, 14]]];
  var TASKS = [['收試管', '197 段示範'], ['鉛筆插削筆機', '170 段示範'], ['移液', '160 段示範'], ['擦白板', '105 段示範']];

  function grid() {
    clear();
    T(root, 20, 30, '表 1：四個任務的「整個任務」成功次數（每格 20 次）', 'hd');
    var X0 = 206, CW = 134, Y0 = 92, RH = 70, ours = T1[3][1];
    TASKS.forEach(function (t, j) { T(root, X0 + CW * (j + 0.5), 60, t[0], 'lab', 'middle'); T(root, X0 + CW * (j + 0.5), 78, t[1], 'sm', 'middle'); });
    T(root, X0 + CW * 4.5, 60, '四任務合計', 'hd', 'middle'); T(root, X0 + CW * 4.5, 78, '80 次（簡化）', 'sm', 'middle');
    T1.forEach(function (r, i) {
      var y = Y0 + RH * i, isO = i === 3, cells = r[1].map(function (k, j) { return [k, 20, ours[j]]; });
      cells.push([sum(r[1]), 80, sum(ours)]);
      tint(T(root, 20, y + 32, r[0], 'lab'), isO ? C.green : C.soft);
      T(root, 20, y + 50, ['論文稱 Vision-Only', '論文稱 w/o Cross-Attention', '論文稱 w/o Pretraining', '（論文的方法）'][i], 'sm');
      cells.forEach(function (c, j) {
        var x = X0 + CW * j + 5, w = CW - 10, p = isO ? 1 : S.fisher(c[2], c[1], c[0], c[1]), sig = !isO && p < 0.05;
        s('rect', { x: x, y: y + 6, width: w, height: RH - 12, rx: 6, fill: isO ? 'rgba(131,193,103,0.10)' : sig ? 'rgba(131,193,103,0.18)' : 'rgba(255,255,255,0.03)', stroke: sig ? C.green : C.line }, root);
        s('rect', { x: x + 8, y: y + RH - 17, width: w - 16, height: 4, rx: 2, fill: C.line }, root);
        s('rect', { x: x + 8, y: y + RH - 17, width: (w - 16) * c[0] / c[1], height: 4, rx: 2, fill: isO ? C.green : C.blue }, root);
        tint(T(root, x + (isO ? w / 2 : 38), y + 32, c[0] + '/' + c[1], 'tk', 'middle'), C.yellow);
        if (!isO) tint(T(root, x + w - 8, y + 32, shortP(p), 'sm', 'end'), sig ? C.green : C.mute);
      });
    });
    T(root, 20, 392, '四列都另外輸入本體感覺（末端位姿、夾爪開度）；「只用視覺」指不給觸覺。', 'sm');
    T(root, 20, 410, '「預訓練」專指視觸覺預訓練；「不預訓練」那一列的影像骨幹仍從 CLIP 的權重起步。', 'sm');
    T(root, 20, 428, '次數＝論文的成功率 × 20（本站換算）。p＝和最下面一列比（雙尾 Fisher，本站計算，各格分開算、未做多重比較校正）。', 'sm');
    T(root, 20, 446, '綠框：p < 0.05。最下面一列是比較基準（淡綠底）：12 格裡它全部較高，4 格 p < 0.05，其中 3 格在「只用視覺」那一列。', 'sm');
    T(root, 20, 464, '「不預訓練 → 預訓練」那一列，四個任務單獨看都不顯著，合計 57/80 對 66/80 也沒到（p = 0.133）。', 'sm');
    T(root, 20, 482, '合計欄把四個不同任務當成同一批，只用來看整體趨勢；論文本身沒有做統計檢定。', 'sm');
  }

  function axis(X0, W, y1, y2) {
    [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { DD.line(root, X0 + W * p, y1, X0 + W * p, y2, C.line, 1, '3 5'); T(root, X0 + W * p, y2 + 16, pct(p), 'tk', 'middle'); });
  }
  function ciRow(X0, W, y, k, n, col, lab) {
    var ci = S.cp(k, n);
    DD.line(root, X0 + W * ci[0], y, X0 + W * ci[1], y, col, 3);
    s('circle', { cx: X0 + W * k / n, cy: y, r: 5.5, fill: col }, root);
    if (lab) tint(T(root, X0 + W * ci[0] - 8, y + 4, lab, 'sm', 'end'), col === C.mute ? C.soft : col);
  }

  var PAIRS = [
    ['加上觸覺（直接串接）', '只用視覺 → 影像特徵＋觸覺 CNN', [36, '只用視覺'], [47, '串接']],
    ['換成聯合編碼器', '串接 → 聯合編碼器（都沒做視觸覺預訓練）', [47, '串接'], [57, '聯合']],
    ['加上視觸覺預訓練', '同一個聯合編碼器，差在起點', [57, '不預訓練'], [66, '預訓練']],
    ['三步合起來', '只用視覺 → 論文的完整方法', [36, '只用視覺'], [66, '完整']]
  ];
  function pairs() {
    clear();
    T(root, 20, 30, '每加一樣東西，多了多少？（四任務合計，各 80 次）', 'hd');
    var X0 = 400, W = 360;
    axis(X0, W, 50, 370);
    PAIRS.forEach(function (r, i) {
      var y = 86 + i * 78;
      T(root, 20, y + 4, r[0], 'lab'); T(root, 20, y + 24, r[1], 'sm');
      ciRow(X0, W, y - 8, r[2][0], 80, C.mute, r[2][1] + ' ' + r[2][0] + '/80');
      ciRow(X0, W, y + 16, r[3][0], 80, C.green, r[3][1] + ' ' + r[3][0] + '/80');
      T(root, 880, y + 8, S.fmtP(S.fisher(r[3][0], 80, r[2][0], 80)), 'num', 'end');
    });
    T(root, 20, 410, '相鄰三步各自都沒到 p < 0.05。線段＝95% 信賴區間（簡化二項模型，本站計算）。', 'sm');
    T(root, 20, 428, '跨兩步就達顯著：只用視覺 36 → 不預訓練的聯合編碼器 57（' + shortP(S.fisher(57, 80, 36, 80)) + '）；串接 47 → 完整 66（' + shortP(S.fisher(66, 80, 47, 80)) + '）。', 'sm');
    T(root, 20, 446, '例外：擦白板上，直接串接 9/20 低於只用視覺 11/20（' + shortP(S.fisher(9, 20, 11, 20)) + '）；論文說它壓得太用力、觸發安全停止。', 'sm');
    T(root, 20, 464, '「w/o Cross-Attention」拿掉的不只一層：整個聯合編碼器換成 CNN → 512 維串接，也沒有視觸覺預訓練；', 'sm');
    T(root, 20, 482, '所以第 2 列同時換了融合方式和觸覺特徵的來源，不能只歸給 cross-attention。', 'sm');
  }

  /* Fig. 7 (read off the plot): [config, reorient w/o, reorient w/, insert w/o, insert w/] — counts of 20 */
  var DEMOS = [['30', 0, 18, 0, 6], ['60', 17, 17, 8, 12], ['100', 20, 20, 14, 17], ['197', 18, 20, 14, 16]];
  var EPOCHS = [['10', 2, 19, 1, 13], ['20', 16, 20, 10, 14], ['30', 18, 20, 11, 16], ['60', 20, 20, 14, 17]];
  function lowdata() {
    clear();
    T(root, 20, 30, '示範少、訓練短的時候（只測收試管；本站讀圖 7 的成功率，依每組 20 次換算）', 'hd');
    function panel(X, title, xlab, data) {
      var W = 360, Y1 = 92, Y2 = 262, step = W / 4;
      T(root, X + W / 2, 62, title, 'lab', 'middle');
      [0, 0.5, 1].forEach(function (p) { var y = Y2 - (Y2 - Y1) * p; DD.line(root, X, y, X + W, y, C.line, 1, '3 5'); T(root, X - 8, y + 4, pct(p), 'tk', 'end'); });
      function pt(i, k) { return [X + step * (i + 0.5), Y2 - (Y2 - Y1) * k / 20]; }
      /* four separate settings, unevenly spaced in the paper (30/60/100/197 demos; 10/20/30/60 epochs):
       * drawn as discrete categories — one pair of points per setting, no line across settings, so no slope is implied */
      data.forEach(function (r, i) {
        var a = pt(i, r[3]), b = pt(i, r[4]);
        DD.line(root, a[0], a[1], b[0], b[1], C.line, 2);
        s('circle', { cx: a[0], cy: a[1], r: 5, fill: C.mute }, root);
        s('circle', { cx: b[0], cy: b[1], r: 5, fill: C.green }, root);
        tint(T(root, a[0] + 10, a[1] + 4, r[3] + '/20', 'tk', 'start'), C.soft);
        tint(T(root, b[0] - 10, b[1] + 4, r[4] + '/20', 'tk', 'end'), C.green);
      });
      data.forEach(function (r, i) {
        var x = X + step * (i + 0.5);
        T(root, x, Y2 + 22, r[0] + ' ' + xlab, 'lab', 'middle');
        T(root, x, Y2 + 42, '扶正 ' + r[1] + '｜' + r[2], 'sm', 'middle');
      });
    }
    panel(70, '示範段數（都訓練 60 個 epoch）', '段', DEMOS);
    panel(500, '訓練 epoch 數（都用 197 段示範）', 'epoch', EPOCHS);
    tint(T(root, 70, 334, '● 不預訓練', 'sm'), C.soft); tint(T(root, 170, 334, '● 預訓練', 'sm'), C.green);
    T(root, 270, 334, '縱軸＝「插入」這一步的成功率；「扶正 a｜b」＝扶正試管成功次數（不預訓練｜預訓練）', 'sm');
    T(root, 20, 352, '每張小圖分別比較有無預訓練；設定的間距不等（例如 20、30、60 個 epoch），所以各畫一對點、不跨設定連線。', 'sm');
    T(root, 20, 372, '30 段示範：不預訓練的策略扶正 0/20，預訓練 18/20（' + shortP(S.fisher(18, 20, 0, 20)) + '）；插入 0 對 6（' + shortP(S.fisher(6, 20, 0, 20)) + '）。', 'sm');
    T(root, 20, 394, '10 個 epoch：扶正 2 對 19（' + shortP(S.fisher(19, 20, 2, 20)) + '），插入 1 對 13（' + shortP(S.fisher(13, 20, 1, 20)) + '）。其餘六張小圖（五種不同設定），插入相差 2–5 次，單看都不顯著。', 'sm');
    T(root, 20, 416, '這兩個條件的差距最大。圖 7 沒有另載試驗次數；次數與檢定都依「每組 20 次」這個假設。', 'sm');
    T(root, 20, 446, '注意：「197 段、60 epoch」在圖 7 出現兩次，數值不同（上排 14｜17、扶正 20｜20；下排 14｜16、扶正 18｜20）；', 'sm');
    T(root, 20, 468, '表 1 與上排一致。論文沒有說明這是重跑還是畫錯；這裡兩個都照圖畫。數值是讀圖得來，不是論文給的表。', 'sm');
  }

  function same() {
    clear();
    T(root, 20, 30, '兩張「結果差不多」的表，20 次能說到哪裡？', 'hd');
    var X0 = 420, W = 320, rows = [
      ['換一對全新的感測器（收試管）', '附錄表 2', [17, '原本'], [17, '新的']],
      ['預訓練時拿掉收試管的資料', '附錄表 3', [17, '完整'], [16, '拿掉']],
      ['預訓練時拿掉擦白板的資料', '附錄表 3', [14, '完整'], [15, '拿掉']]
    ];
    axis(X0, W, 50, 290);
    rows.forEach(function (r, i) {
      var y = 86 + i * 76;
      T(root, 20, y + 4, r[0], 'lab'); T(root, 20, y + 24, r[1], 'sm');
      ciRow(X0, W, y - 8, r[2][0], 20, C.mute, r[2][1] + ' ' + r[2][0] + '/20');
      ciRow(X0, W, y + 16, r[3][0], 20, C.teal, r[3][1] + ' ' + r[3][0] + '/20');
      T(root, 880, y + 8, S.fmtP(S.fisher(r[3][0], 20, r[2][0], 20)), 'num', 'end');
    });
    T(root, 20, 330, '三組都只差 0 或 1 次，沒測到差別。但 17/20 的 95% 區間是 62%～97%；就算真實成功率是 85% 對 70%，', 'sm');
    T(root, 20, 348, '20 對 20 次也只有約 12% 的機率測得出來（本站推算）。比較準確的說法是「沒有看到退步」，不是「證實一樣好」。', 'sm');
    T(root, 20, 366, '附錄表 2、3 沒有另載試驗次數；這裡的次數、區間與檢定都依每組 20 次換算。', 'sm');
    T(root, 20, 384, '拿掉任務資料後的預訓練集，論文寫約 2,500 段（原本約 2,700 段）。', 'sm');
    s('rect', { x: 20, y: 400, width: 860, height: 82, rx: 8, fill: '#10151c', stroke: C.line }, root);
    tint(T(root, 36, 424, '預訓練資料量（圖 8）', 'lab'), C.yellow);
    T(root, 36, 446, '只用 10%、30%、50%、100% 的預訓練資料，測試集重建誤差（MSE）約 0.020、0.006、0.0048、0.0037（讀圖值）。', 'sm');
    T(root, 36, 468, '這量的是「觸覺圖補得準不準」，不是任務成功率；資料量對下游策略的影響，論文沒有測。', 'sm');
  }

  function scope() {
    clear();
    T(root, 20, 30, '這些數字涵蓋的範圍', 'hd');
    var items = [
      ['每格 20 次，訓練幾次沒寫', '起始位置與環境做「適度隨機化」，範圍沒有給數字；策略重訓幾次、用幾個種子也沒寫。'],
      ['步驟欄不是累計', '例如插鉛筆「只用視覺」：扶正 0.50、插入 0.65，後一步反而高。要比就比「整個任務」那一欄。'],
      ['注意力圖是定性的', '圖 5 四個例子、圖 10 兩種策略各三個例子；論文沒有量化「注意力落在夾爪上的比例」。'],
      ['力道有沒有進到模型', '公開的機器人端讀取程式：接觸夠強時把整格除以該格峰值，再做時間平滑；讀值不能直接當成絕對力。'],
      ['一種機器人、一種夾爪', '只在 xArm 850＋平行夾爪（感測配置和手持端相同）上測；作者把多指靈巧手列為未來工作。'],
      ['要重現的門檻', '依 FlexiTac 說明文件：需要較舊的文字輸出韌體、UMI 式的 SLAM 流程；預訓練資料約 88 GB。']
    ];
    items.forEach(function (it, i) {
      var y = 52 + i * 70;
      s('rect', { x: 20, y: y, width: 860, height: 58, rx: 8, fill: '#10151c', stroke: C.line }, root);
      tint(T(root, 36, y + 24, it[0], 'lab'), C.yellow);
      T(root, 36, y + 45, it[1], 'sm');
    });
  }

  st.stepper([
    { say: '表 1：加了觸覺和預訓練的完整方法在四個任務都最高；和「只用視覺」比，有三個任務單獨就顯著。', enter: grid },
    { say: '拆開看：加觸覺、換聯合編碼器、加預訓練，相鄰兩步之間都沒到統計顯著；跨兩步的比較才顯著。', enter: pairs },
    { say: '收試管的消融裡，30 段示範或 10 個 epoch 時差距最大：30 段時，不預訓練的策略沒有成功扶正的紀錄。', enter: lowdata },
    { say: '換新感測器、預訓練時拿掉該任務的資料，成功次數只差 0–1 次：沒測到退步，但 20 次不足以說「一樣」。', enter: same },
    { say: '讀這些數字要記得：每格 20 次、步驟欄不是累計、注意力圖只是幾個例子，而且只測了一種機器人與夾爪。', enter: scope }
  ]);
});
