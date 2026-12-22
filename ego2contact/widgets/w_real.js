/* real: real-robot post-training (W9, paper Tab. VI, Sec. IV-D). Successes are the paper's (10 trials per task × condition).
 * Intervals / p-values / power are 本站重算 (tools/recompute.py asserts them; POWER is its table for n = 10..200 step 10,
 * true rates assumed 27.5 % vs 45 %, two-sided Fisher exact, α = 0.05). */
DD.register('real', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  /*DATA-BEGIN*/
  var DATA = { "tasks": [["取下瓶蓋", [5, 7, 7]], ["移放試管", [3, 5, 6]], ["擦白板", [2, 3, 4]], ["雙手傾倒（雙臂）", [1, 3, 5]]] };
  /*DATA-END*/
  /*POWER-BEGIN*/ var POWER = [0.0443, 0.136, 0.2046, 0.2877, 0.3679, 0.4364, 0.5118, 0.5779, 0.6405, 0.6819, 0.7305, 0.7754, 0.8041, 0.8406, 0.8618, 0.8873, 0.9041, 0.9223, 0.9335, 0.9466]; /*POWER-END*/
  var COND = [['Zero：全零', '#8b949e'], ['Pred：預測', C.blue], ['GT：手套實測', C.green]];
  var CI = [[0.146, 0.439], [0.293, 0.615], [0.385, 0.707]];   /* 95 % Clopper-Pearson, recompute.py */
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  var dyn = s('g', {}, svg);
  var tot = [0, 1, 2].map(function (i) { return DATA.tasks.reduce(function (a, t) { return a + t[1][i]; }, 0); });
  var cur = 0, nSel = 40;
  var sl = st.slider({ label: '每組試驗次數', min: 10, max: 200, step: 10, value: 40, fmt: function (v) { return v + ' 次'; },
    oninput: function (v) { nSel = v; if (cur === 3) powerView(); } });
  function showSl(on) { sl.el.parentNode.style.display = on ? '' : 'none'; }

  /* ---------- step 1 ---------- */
  function setupView() {
    dyn.textContent = '';
    function node(x, y, w, h, l1, l2, col) { rect(dyn, x, y, w, h, '#1c2330', col, 1.8, 8); T(dyn, x + w / 2, y + h / 2 - (l2 ? 2 : -5), l1, 'hd', 'middle'); if (l2) T(dyn, x + w / 2, y + h / 2 + 17, l2, 'sm', 'middle'); }
    node(30, 40, 190, 64, 'VR 遙控示範', '影像＋動作', C.soft);
    T(dyn, 40, 128, '每段示範配上一種觸覺圖：', 'lab');
    COND.forEach(function (c, i) {
      var y = 144 + i * 50;
      rect(dyn, 40, y, 190, 38, '#11161d', c[1], 1.6, 6);
      T(dyn, 52, y + 24, c[0], 'lab');
      DD.arrow(svg, dyn, 232, y + 19, 300, 196, c[1], 1.6);
    });
    T(dyn, 52, 314, '預測器用另外 5 個任務、約 12.3 萬張', 'sm');
    T(dyn, 52, 332, '配對畫面微調（和這 4 個任務不重疊）', 'sm');
    node(304, 160, 170, 72, '後訓練', 'N₀-VTLA 模型', C.purple);
    DD.arrow(svg, dyn, 476, 196, 540, 196, C.soft, 2);
    node(544, 160, 170, 72, '實際執行', '每組都讀真的手套', C.yellow);
    rect(dyn, 740, 40, 140, 300, '#11161d', C.line, 1, 8);
    T(dyn, 752, 64, '硬體', 'hd');
    ['雙 xArm6 手臂', 'BrainCo Revo 2 手', '手套 880 點／15 墊', '頭部 RGB-D 相機', '兩支手腕相機', '約 24.5 Hz', '單臂限時 60 秒', '雙臂限時 90 秒'].forEach(function (t, i) { T(dyn, 752, 92 + i * 26, t, 'sm'); });
    rect(dyn, 300, 270, 420, 74, '#11161d', C.line, 1, 8);
    T(dyn, 314, 294, '預測器在保留資料上的準確度', 'lab');
    tint(T(dyn, 314, 322, '接觸 IoU 0.27 · 體積 IoU 0.19 · 時間 0.97', 'num'), C.yellow);
    T(dyn, 30, 390, '三組的差別只在「後訓練時示範配的是哪一種觸覺圖」；其他輸入完全一樣。', 'lab');
    T(dyn, 30, 414, '示範有幾段，論文沒有寫。', 'sm');
  }

  /* ---------- step 2: dots ---------- */
  function dotsView() {
    dyn.textContent = '';
    var CX = [300, 480, 660];
    COND.forEach(function (c, i) { tint(T(dyn, CX[i] + 45, 40, c[0], 'hd', 'middle'), c[1]); });
    DATA.tasks.forEach(function (t, r) {
      var y = 70 + r * 74;
      T(dyn, 30, y + 30, t[0], 'lab');
      t[1].forEach(function (k, i) {
        for (var j = 0; j < 10; j++) {
          var x = CX[i] + (j % 5) * 20, yy = y + 14 + Math.floor(j / 5) * 20;
          s('circle', { cx: x, cy: yy, r: 7, fill: j < k ? COND[i][1] : 'none', stroke: COND[i][1], 'stroke-width': 1.5 }, dyn);
        }
        tint(T(dyn, CX[i] + 108, y + 30, k + '/10', 'num'), C.yellow);
      });
    });
    DD.line(dyn, 30, 368, 870, 368, C.line, 1);
    T(dyn, 30, 396, '合計', 'hd');
    tot.forEach(function (k, i) { tint(T(dyn, CX[i] + 45, 396, k + '/40 = ' + (k / 40 * 100).toFixed(1) + '%', 'num', 'middle'), C.yellow); });
    T(dyn, 30, 428, '實心圓＝成功。圓的順序不代表試驗順序，論文只給次數', 'sm');
  }

  /* ---------- step 3: intervals ---------- */
  function ciView() {
    dyn.textContent = '';
    var X0 = 220, SW = 600;
    function X(p) { return X0 + p * SW; }
    T(dyn, 30, 36, '合計成功率和 95% 信賴區間（本站算，Clopper–Pearson）', 'hd');
    T(dyn, 30, 58, '合併四個任務、當成每組 40 次獨立且成功機率相同的試驗：簡化模型下的估計', 'sm');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { DD.line(dyn, X(v), 70, X(v), 236, C.line, 1, v ? '3 5' : null); T(dyn, X(v), 254, Math.round(v * 100) + '%', 'tk', 'middle'); });
    COND.forEach(function (c, i) {
      var y = 102 + i * 50, p = tot[i] / 40;
      T(dyn, 30, y + 5, c[0], 'lab');
      DD.line(dyn, X(CI[i][0]), y, X(CI[i][1]), y, c[1], 4);
      DD.line(dyn, X(CI[i][0]), y - 9, X(CI[i][0]), y + 9, c[1], 2); DD.line(dyn, X(CI[i][1]), y - 9, X(CI[i][1]), y + 9, c[1], 2);
      s('circle', { cx: X(p), cy: y, r: 8, fill: c[1], stroke: '#0d1117', 'stroke-width': 2 }, dyn);
      tint(T(dyn, X(p), y - 16, tot[i] + '/40', 'num', 'middle'), C.yellow);
      T(dyn, X(CI[i][1]) + 10, y + 5, (CI[i][0] * 100).toFixed(1) + '～' + (CI[i][1] * 100).toFixed(1) + '%', 'sm');
    });
    rect(dyn, 30, 276, 840, 128, '#11161d', C.line, 1, 8);
    T(dyn, 48, 302, 'Pred 對 Zero 有沒有差？（本站探索性分析，同一個簡化模型）', 'lab');
    T(dyn, 48, 330, '合併 40 對 40 次，雙尾 Fisher 精確檢定：p = 0.16', 'sm');
    T(dyn, 48, 352, 'Pred 的區間和 Zero、GT 都大幅重疊；Zero 和 GT 只重疊約 5.4 個百分點', 'sm');
    tint(T(dyn, 48, 380, '未達 0.05 顯著水準，目前的次數不足以精確估計效果大小', 'sm'), C.yellow);
    T(dyn, 30, 428, '按任務分層的檢定、任務層級的符號檢定，見圖下文字', 'sm');
  }

  /* ---------- step 4: power ---------- */
  function powerView() {
    dyn.textContent = '';
    var X0 = 90, SW = 720, Y0 = 360, SH = 280;
    function X(n) { return X0 + (n - 10) / 190 * SW; }
    function Y(p) { return Y0 - p * SH; }
    T(dyn, 30, 40, '如果真實成功率就是 27.5% 和 45%，檢定測得出差異的機率（本站算）', 'hd');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) { DD.line(dyn, X0, Y(v), X0 + SW, Y(v), C.line, 1, v ? '3 5' : null); T(dyn, X0 - 10, Y(v) + 4, Math.round(v * 100) + '%', 'tk', 'end'); });
    [10, 50, 100, 150, 200].forEach(function (n) { T(dyn, X(n), Y0 + 18, String(n), 'tk', 'middle'); });
    T(dyn, X0 + SW, Y0 + 38, '每組試驗次數', 'sm', 'end');
    DD.line(dyn, X0, Y(0.8), X0 + SW, Y(0.8), C.green, 1.4, '6 4');
    tint(T(dyn, X0 + 6, Y(0.8) - 8, '80%：常用的設計目標', 'sm'), C.green);
    var d = '';
    POWER.forEach(function (p, i) { d += (i ? 'L' : 'M') + X(10 + 10 * i).toFixed(1) + ',' + Y(p).toFixed(1); });
    s('path', { d: d, fill: 'none', stroke: C.blue, 'stroke-width': 2.5 }, dyn);
    POWER.forEach(function (p, i) { s('circle', { cx: X(10 + 10 * i), cy: Y(p), r: 3, fill: C.blue }, dyn); });
    var p40 = POWER[3];
    s('circle', { cx: X(40), cy: Y(p40), r: 7, fill: 'none', stroke: C.yellow, 'stroke-width': 2 }, dyn);
    /* fixed note lives in a legend line, so the moving label never collides with it */
    s('circle', { cx: 36, cy: 60, r: 6, fill: 'none', stroke: C.yellow, 'stroke-width': 2 }, dyn);
    tint(T(dyn, 48, 64, '論文每組 40 次；本站假設情境下檢定力約 ' + Math.round(p40 * 100) + '%', 'sm'), C.yellow);
    var pn = POWER[(nSel - 10) / 10];
    DD.line(dyn, X(nSel), Y0, X(nSel), Y(pn), C.soft, 1.2, '3 3');
    s('circle', { cx: X(nSel), cy: Y(pn), r: 8, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 2 }, dyn);
    /* below-right of the point while the curve is still rising steeply (the curve is above-right there); once past 75 %
     * the label goes upper-left (the curve is lower to the left), clear of the 80 % line. An opaque box keeps any grid line off it. */
    var low = pn < 0.75, lt = T(dyn, X(nSel) + (low ? 14 : -14), Y(pn) + (low ? 28 : -16), '每組 ' + nSel + ' 次：' + Math.round(pn * 100) + '%', 'lab', low ? 'start' : 'end');
    var bb = lt.getBBox();
    dyn.insertBefore(s('rect', { x: bb.x - 4, y: bb.y - 2, width: bb.width + 8, height: bb.height + 4, rx: 4, fill: '#161b22' }), lt);
    T(dyn, 30, 426, '雙尾 Fisher 精確檢定、α = 0.05；把觀察到的比例當成真實值、不考慮任務間差異，只是一個假設情境', 'sm');
  }

  /* ---------- step 5 ---------- */
  function caveatView() {
    dyn.textContent = '';
    T(dyn, 30, 34, 'Zero 組：訓練和執行時看到的觸覺不一樣', 'hd');
    var rows = [['Zero', '全零的觸覺圖', '真的手套訊號', true], ['Pred', '預測的觸覺圖', '真的手套訊號', false], ['GT', '手套實測', '真的手套訊號', false]];
    T(dyn, 230, 62, '後訓練時看到', 'sm', 'middle'); T(dyn, 560, 62, '執行時看到', 'sm', 'middle');
    rows.forEach(function (r, i) {
      var y = 76 + i * 50, col = COND[i][1];
      tint(T(dyn, 30, y + 24, r[0], 'hd'), col);
      rect(dyn, 140, y, 180, 36, '#11161d', col, 1.4, 6); T(dyn, 230, y + 23, r[1], 'lab', 'middle');
      DD.arrow(svg, dyn, 324, y + 18, 466, y + 18, C.soft, 1.6);
      rect(dyn, 470, y, 180, 36, '#11161d', C.green, 1.4, 6); T(dyn, 560, y + 23, r[2], 'lab', 'middle');
      if (r[3]) tint(T(dyn, 664, y + 23, '← 本次後訓練沒看過', 'lab'), C.red);
    });
    var cards = [
      ['27.5% 不等於「完全不用觸覺」（本站觀察）', 'Zero 組這次後訓練只看過全零觸覺，執行時卻收到實測手套訊號；換成「訓練、執行都不用觸覺」的策略會怎樣，論文沒有測。'],
      ['執行時還是要手套', '預測觸覺只用在補示範資料；三組實際執行都讀真手套，所以沒有測「機器人不戴手套」的情況。']
    ];
    cards.forEach(function (c, i) {
      var y = 250 + i * 76;
      rect(dyn, 30, y, 840, 60, '#11161d', C.line, 1, 8);
      T(dyn, 46, y + 22, c[0], 'lab').style.fontWeight = '700';
      T(dyn, 46, y + 44, c[1], 'sm');
    });
  }

  st.stepper([
    { say: '真機器人實驗比的是「後訓練時，示範資料配上哪一種觸覺影像」：全零（Zero）、預測（Pred）、手套實測（GT）。其他輸入完全一樣；實際執行時，三種策略都讀真的手套。', enter: function () { cur = 0; showSl(false); setupView(); } },
    { say: '四個任務，每個條件各試 10 次。實心圓是成功。Pred 在四個任務都比 Zero 多 1～2 次成功，其中取下瓶蓋和 GT 一樣。', enter: function () { cur = 1; showSl(false); dotsView(); } },
    { say: '合起來是 11/40、18/40、22/40。把四個任務合併、當成 40 次獨立試驗，是本站的簡化估計：Pred 的區間和 Zero、GT 都大幅重疊，Pred 對 Zero 的雙尾 Fisher 檢定 p = 0.16，未達 0.05 顯著。方向一致，但目前的次數不足以精確估計效果大小。', enter: function () { cur = 2; showSl(false); ciView(); } },
    { say: '要多少次才夠？論文每組 40 次。本站假設真實成功率就是 27.5% 和 45%、不考慮任務間差異：每組 40 次時，檢定測得出差異的機率只有約 29%；要到約 130 次才有 80%。拖動滑桿看看。', enter: function () { cur = 3; showSl(true); sl.set(40); } },
    { say: '還有一點要注意（本站觀察）：Zero 組這次後訓練看到的觸覺永遠是零，執行時卻收到真的手套訊號，訓練和測試不一致。所以 27.5% 不一定代表「完全不用觸覺」的策略能做到多少；而且三組執行時都還需要手套。', enter: function () { cur = 4; showSl(false); caveatView(); } }
  ]);
});
