/* sim: RL on the simulated Shadow hand (W8, paper Tab. V, Sec. IV-A/C). Bars = paper numbers (4-seed averages, no spread
 * reported). "Share of the GT gain recovered" = (Pred − Base)/(GT − Base) is 本站推算 (tools/recompute.py). */
DD.register('sim', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  /*DATA-BEGIN*/
  var DATA = { "tasks": [["拔筆蓋", [0.0, 1.0, 95.0]], ["撥桿滑動", [84.0, 88.8, 98.2]], ["轉瓶蓋", [64.1, 71.0, 74.1]], ["遞交物體", [29.3, 33.1, 49.1]]] };
  /*DATA-END*/
  var COND = [['Base：沒有觸覺', '#8b949e'], ['Base+Pred：預測觸覺', C.blue], ['Base+GT：真實觸覺', C.green]];
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  var dyn = s('g', {}, svg);
  var tasks = DATA.tasks.slice();
  var avg = [0, 1, 2].map(function (i) { return tasks.reduce(function (a, t) { return a + t[1][i]; }, 0) / 4; });
  var ALL = tasks.concat([['四個任務平均', avg]]);

  /* ---------- step 1: loop diagram ---------- */
  function loopView() {
    dyn.textContent = '';
    function node(x, y, w, h, l1, l2, col) { rect(dyn, x, y, w, h, '#1c2330', col, 1.8, 8); T(dyn, x + w / 2, y + h / 2 - (l2 ? 2 : -5), l1, 'hd', 'middle'); if (l2) T(dyn, x + w / 2, y + h / 2 + 17, l2, 'sm', 'middle'); }
    node(30, 60, 170, 70, 'Isaac Gym 模擬', 'Shadow 手＋物體', C.soft);
    node(270, 60, 160, 70, '相機畫面', 'RGB', C.soft);
    node(500, 60, 170, 70, '預測器', '已用模擬資料微調', C.blue);
    node(500, 210, 170, 76, '觸覺觀測', '每隻手 17 ＋ 17 個數', C.yellow);
    node(270, 210, 160, 76, 'PPO 策略', '＋完整本體感覺狀態', C.purple);
    node(30, 210, 170, 76, '動作', '', C.soft);
    DD.arrow(svg, dyn, 202, 95, 266, 95, C.soft, 2);
    DD.arrow(svg, dyn, 432, 95, 496, 95, C.soft, 2);
    DD.arrow(svg, dyn, 585, 132, 585, 206, C.blue, 2);
    DD.arrow(svg, dyn, 498, 248, 434, 248, C.soft, 2);
    DD.arrow(svg, dyn, 268, 248, 204, 248, C.soft, 2);
    DD.arrow(svg, dyn, 115, 208, 115, 134, C.soft, 2);
    T(dyn, 124, 176, '每一步', 'sm');
    var x0 = 700;
    T(dyn, x0, 70, '三種條件只差觸覺這一欄', 'lab');
    COND.forEach(function (c, i) { rect(dyn, x0, 88 + i * 30, 14, 14, c[1], 'none', 0, 3); T(dyn, x0 + 22, 100 + i * 30, c[0], 'sm'); });
    T(dyn, x0, 200, 'GT：模擬器的接觸力', 'sm'); T(dyn, x0, 218, '算成同樣的 17＋17', 'sm');
    rect(dyn, 30, 320, 840, 110, '#11161d', C.line, 1, 8);
    T(dyn, 48, 346, '平行環境數', 'hd');
    tint(T(dyn, 48, 374, 'Base、Base+GT：200 個', 'lab'), C.ink);
    tint(T(dyn, 300, 374, 'Base+Pred：60 個', 'lab'), C.blue);
    T(dyn, 48, 400, '預測器每一步都要跑，所以這組環境少，用更多迭代補成相同的總步數；訓練 2,500～12,000 次迭代（依任務）', 'sm');
    T(dyn, 48, 420, '四個任務：拔筆蓋來自 Bi-DexHands，其餘三個改自 VTDexManip', 'sm');
  }

  /* ---------- step 2/5: bars ---------- */
  var BASE = 360, TOP = 80, PX = (BASE - TOP) / 100, GX0 = 70, GW = 164, BW = 44;
  function bars(faded) {
    dyn.textContent = '';
    [0, 25, 50, 75, 100].forEach(function (v) { var y = BASE - v * PX; DD.line(dyn, GX0 - 6, y, 880, y, C.line, 1, v ? '3 5' : null); T(dyn, GX0 - 12, y + 4, v + '%', 'tk', 'end'); });
    var lx = 70;
    COND.forEach(function (c) { rect(dyn, lx, 28, 14, 14, c[1], 'none', 0, 3); var t = T(dyn, lx + 20, 40, c[0], 'sm'); lx += 40 + t.getComputedTextLength(); });
    T(dyn, 880, 40, '論文表 V，4 個隨機種子平均', 'sm', 'end');
    ALL.forEach(function (t, g) {
      var x0 = GX0 + g * GW + 10;
      if (g === 4) rect(dyn, x0 - 8, TOP - 10, 3 * BW + 28, BASE - TOP + 52, 'rgba(244,211,69,0.05)', 'rgba(244,211,69,0.3)', 1, 8);
      t[1].forEach(function (v, i) {
        var h = Math.max(v * PX, 1.5), x = x0 + i * (BW + 6);
        var r = rect(dyn, x, BASE - h, BW, h, COND[i][1], 'none', 0, 3);
        if (faded) r.setAttribute('opacity', 0.35);
        var lab = g === 4 ? [44.4, 48.5, null][i] : v;
        var txt = lab === null ? (Math.round(v * 10) / 10).toFixed(1) : lab.toFixed(1);
        var tt = T(dyn, x + BW / 2, BASE - h - 8, txt, g === 4 && i === 2 ? 'sm' : 'num', 'middle');
        tint(tt, g === 4 && i === 2 ? C.mute : C.yellow);
        if (faded && g < 4) { DD.line(dyn, x + BW / 2, BASE - h - 30, x + BW / 2, BASE - h + 24, 'rgba(230,237,243,0.6)', 1.4, '3 3'); T(dyn, x + BW / 2 + 9, BASE - h - 22, '?', 'lab', 'start'); }
      });
      T(dyn, x0 + 1.5 * BW + 6, BASE + 22, t[0], g === 4 ? 'hd' : 'lab', 'middle');
    });
    T(dyn, GX0 + 4 * GW + 10 + 1.5 * BW + 6, BASE + 42, 'GT 平均 79.1 為本站算', 'sm', 'middle');
  }

  /* ---------- step 3: share recovered ---------- */
  function shareView() {
    dyn.textContent = '';
    T(dyn, 30, 40, '預測觸覺補回「真實觸覺帶來的進步」的幾成？（本站推算）', 'hd');
    T(dyn, 30, 64, '比例 ＝（Pred − Base）÷（GT − Base）', 'sm');
    var X0 = 200, SW = 480;
    [0, 25, 50, 75, 100].forEach(function (v) { var x = X0 + v / 100 * SW; DD.line(dyn, x, 84, x, 384, C.line, 1, v ? '3 5' : null); T(dyn, x, 402, v + '%', 'tk', 'middle'); });
    ALL.forEach(function (t, i) {
      var v = t[1], sh = (v[1] - v[0]) / (v[2] - v[0]), y = 96 + i * 58 + (i === 4 ? 10 : 0);
      if (i === 4) DD.line(dyn, 30, y - 12, 870, y - 12, C.soft, 1, '4 4');
      T(dyn, 30, y + 20, t[0], i === 4 ? 'hd' : 'lab');
      rect(dyn, X0, y + 4, SW, 24, '#1c2330', C.line, 1, 4);
      rect(dyn, X0, y + 4, Math.max(sh * SW, 2), 24, C.blue, 'none', 0, 4);
      T(dyn, X0 + Math.max(sh * SW, 2) + 10, y + 22, Math.round(sh * 100) + '%', 'lab');
      /* average row shows the exact gaps (4.125 / 34.75) so it matches the 4.125 ÷ 34.75 footnote */
      var gf = function (x) { return i === 4 ? String(Math.round(x * 1000) / 1000) : x.toFixed(1); };
      T(dyn, X0 + SW + 60, y + 22, '+' + gf(v[1] - v[0]) + ' / +' + gf(v[2] - v[0]), 'sm', 'start');
    });
    T(dyn, X0 + SW + 60, 84, '進步（百分點）', 'sm');
    T(dyn, 30, 430, '平均那列用四個任務的平均成功率算（4.125 ÷ 34.75 ≈ 11.9%）；拔筆蓋拉低很多，去掉它是 59.1% → 64.3%（本站算）', 'sm');
  }

  /* ---------- step 4: occlusion ---------- */
  function occView() {
    dyn.textContent = '';
    T(dyn, 30, 34, '拔筆蓋：接觸點被擋住（示意）', 'hd');
    function pen(g, x, y) { rect(g, x, y, 280, 22, '#c9d1d9', 'none', 0, 6); rect(g, x + 250, y - 4, 110, 30, C.red, 'none', 0, 8); }
    /* left: what the camera sees */
    var L = s('g', {}, dyn);
    rect(L, 30, 50, 410, 230, '#11161d', C.blue, 1.5, 8);
    tint(T(L, 46, 74, '相機看到的', 'lab'), C.blue);
    pen(L, 50, 160);
    rect(L, 300, 120, 110, 100, '#3a4350', '#9fb3c8', 1.5, 26);
    [318, 342, 366, 390].forEach(function (x) { DD.line(L, x, 128, x, 150, 'rgba(159,179,200,0.6)', 2); });
    T(L, 355, 244, '手背蓋住整個筆蓋', 'sm', 'middle');
    rect(L, 70, 120, 90, 80, '#3a4350', '#9fb3c8', 1.5, 26);
    T(L, 115, 222, '另一隻手握筆', 'sm', 'middle');
    /* right: the hidden side */
    var R = s('g', {}, dyn);
    rect(R, 460, 50, 410, 230, '#11161d', C.line, 1.5, 8);
    T(R, 476, 74, '另一側（相機看不到）', 'lab');
    rect(R, 560, 160, 130, 22, '#c9d1d9', 'none', 0, 6); rect(R, 660, 156, 110, 30, C.red, 'none', 0, 8);
    [[676, 136], [702, 134], [728, 136], [754, 140]].forEach(function (p, i) {
      rect(R, p[0] - 8, p[1] - 34, 16, 40, '#3a4350', '#9fb3c8', 1.5, 8);
      if (i < 2) s('circle', { cx: p[0], cy: p[1] + 12, r: 6, fill: C.yellow }, R);
    });
    rect(R, 680, 196, 70, 26, '#3a4350', '#9fb3c8', 1.5, 10);
    s('circle', { cx: 700, cy: 194, r: 6, fill: C.yellow }, R);
    tint(T(R, 665, 252, '黃點：真正出力的接觸點', 'sm', 'middle'), C.yellow);
    T(R, 665, 270, '哪根手指在出力，從相機那側看不出來', 'sm', 'middle');
    var x0 = 40, y0 = 316;
    rect(dyn, x0 - 10, y0 - 22, 840, 128, '#11161d', C.line, 1, 8);
    T(dyn, x0, y0, '拔筆蓋的成功率（表 V）', 'hd');
    [['沒有觸覺', 0.0, '#8b949e'], ['預測觸覺', 1.0, C.blue], ['真實觸覺', 95.0, C.green]].forEach(function (q, i) {
      var y = y0 + 18 + i * 26;
      T(dyn, x0, y + 12, q[0], 'lab');
      rect(dyn, x0 + 90, y, Math.max(q[1] / 100 * 600, 1.5), 15, q[2], 'none', 0, 3);
      tint(T(dyn, x0 + 100 + Math.max(q[1] / 100 * 600, 1.5), y + 13, q[1].toFixed(1) + '%', 'num'), C.yellow);
    });
  }

  /* ---------- step 5 ---------- */
  function caveats() {
    dyn.textContent = '';
    T(dyn, 30, 40, '讀表 V 時要記得的兩件事', 'hd');
    var CARDS = [
      ['只有平均', ['4 個隨機種子的平均成功率；沒有標準差、沒有各種子的值，每個種子評估幾回合也沒寫。']],
      ['差距不大', ['除拔筆蓋只增加 1 個百分點外，其餘三個任務增加 3.8～6.9 個百分點。強化學習換個種子，結果也可能變動不小；', '沒有變異資訊，就無法判斷這些差距是否超出種子之間的波動。']]
    ];
    CARDS.forEach(function (c, i) {
      var y = 70 + i * 110;
      rect(dyn, 30, y, 840, 84, '#11161d', C.line, 1, 8);
      tint(T(dyn, 50, y + 30, '?', 'big'), C.yellow);
      T(dyn, 90, y + 28, c[0], 'hd');
      c[1].forEach(function (l, j) { T(dyn, 90, y + 52 + j * 20, l, j ? 'sm' : 'lab'); });
    });
  }

  st.stepper([
    { say: '三種條件只差在觀測裡的觸覺那一欄：Base 沒有觸覺；Base+GT 加上模擬器算出的真實接觸；Base+Pred 加上預測器從畫面猜的接觸。預測器每一步都要跑，所以這組只開 60 個平行環境（其他 200 個），用更多迭代補成相同的總步數。', enter: loopView },
    { say: '四個任務、每個條件 4 個隨機種子的平均成功率。平均從 44.4% 提高到 48.5%；用真實觸覺的平均是 79.1%（本站算）。', enter: function () { bars(false); } },
    { say: '把「真實觸覺帶來的進步」當 100%，預測觸覺補回多少？轉瓶蓋約 69%，撥桿約 34%，遞交約 19%，拔筆蓋幾乎 0（本站推算）。', enter: shareView },
    { say: '拔筆蓋：真實觸覺可到 95%，預測觸覺只有 1%，幾乎等於沒有觸覺。論文的解釋是接觸點被完全擋住，畫面上看不出是哪根手指在出力。看不到，就猜不到。', enter: occView },
    { say: '怎麼讀這些數字：論文只給 4 個種子的平均，沒有標準差，也沒說每個種子評估幾回，所以無法判斷這些差距（拔筆蓋多 1 個百分點，其餘三個任務多 3.8～6.9 個百分點）是否超出種子間的波動。訓練設定和預測器微調資料的其他注意事項，列在圖下文字。', enter: caveats }
  ]);
});
