/* labels: reached-position labels vs command labels, and the residual on each base.
 * Bars = paper Table 2 (到達, 指令; torque inputs measured) and Table 3 (指令＋殘差, 到達＋殘差; estimated torque),
 * successes summed over Plug + USB + Button (3 × 20 = 60 trials per bar). Step 3 ruler is illustrative (示意). */
DD.register('labels', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var VLAS = ['π0.5', 'TA-VLA', 'FACT (Joint)', 'FACT (Wrench)'];
  var SUB = ['不讀力矩', '讀力矩', '讀力矩', '讀力矩'];
  var SERIES = [
    { name: '到達位置當標籤', col: C.blue, k: [4, 0, 2, 3] },
    { name: '指令位置當標籤', col: C.orange, k: [26, 36, 32, 29] },
    { name: '指令標籤＋殘差', col: C.purple, k: [27, 36, 35, 34] },
    { name: '到達標籤＋殘差（ExTra）', col: C.green, k: [50, 48, 49, 48] }
  ];
  var TOT = SERIES.map(function (x) { return x.k.reduce(function (a, b) { return a + b; }, 0); });   /* 9, 123, 132, 195 */
  var X0 = 90, X1 = 880, Y0 = 330, Y1 = 92, GW = (X1 - X0) / 4, BW = 34, GAP = 8;
  function yv(p) { return Y0 - (Y0 - Y1) * p / 100; }
  function bx(g, j) { return X0 + GW * (g + 0.5) + (j - 1.5) * (BW + GAP); }
  function tint(el, c) { el.style.fill = c; return el; }

  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  function chart(nSeries, animFrom) {
    clear();
    var lx = 20;
    SERIES.forEach(function (se, j) {
      var on = j < nSeries;
      s('rect', { x: lx, y: 20, width: 14, height: 14, rx: 3, fill: se.col, opacity: on ? 1 : 0.25 }, root);
      var t = T(root, lx + 20, 32, se.name, 'sm'); if (on) t.style.fill = C.soft;
      lx += 20 + t.getComputedTextLength() + 26;
    });
    [0, 25, 50, 75, 100].forEach(function (v) {
      DD.line(root, X0 - 6, yv(v), X1, yv(v), C.line, 1, v ? '3 5' : null);
      T(root, X0 - 12, yv(v) + 4, v + '%', 'tk', 'end');
    });
    T(root, X0 - 12, Y1 - 18, '成功率', 'sm', 'end');
    VLAS.forEach(function (v, g) {
      T(root, X0 + GW * (g + 0.5), Y0 + 22, v, 'lab', 'middle');
      T(root, X0 + GW * (g + 0.5), Y0 + 40, SUB[g], 'sm', 'middle');
    });
    var bars = [];
    SERIES.forEach(function (se, j) {
      if (j >= nSeries) return;
      se.k.forEach(function (k, g) {
        var x = bx(g, j), p = 100 * k / 60;
        var r = s('rect', { x: x - BW / 2, y: Y0, width: BW, height: 0, rx: 3, fill: se.col }, root);
        var lab = T(root, x, Y0 - 6, k + '/60', 'tk', 'middle'); lab.style.fill = C.yellow;
        bars.push({ r: r, lab: lab, p: p, anim: j >= animFrom });
      });
    });
    function draw(t) {
      bars.forEach(function (b) {
        var h = Math.max((Y0 - yv(b.p)) * (b.anim ? t : 1), 1.5);
        DD.set(b.r, { y: (Y0 - h).toFixed(1), height: h.toFixed(1) });
        b.lab.setAttribute('y', (Y0 - h - 6).toFixed(1));
      });
    }
    draw(0);
    st.anim(800, draw);
    /* totals */
    var tx = 20, parts = ['本站合計（240 次）：'];
    var SH = ['到達', '指令', '指令＋殘差', 'ExTra'];
    SERIES.forEach(function (se, j) { if (j < nSeries) parts.push(SH[j] + ' ' + TOT[j] + ' 次（' + (100 * TOT[j] / 240).toFixed(1) + '%）'); });
    var tt = T(root, tx, 398, parts.join('　'), 'sm'); tt.style.fill = C.soft;
    T(root, 20, 420, nSeries > 2 ? '前兩組：論文表 2，力矩輸入為感測器量測；後兩組：表 3，力矩輸入都用估計值。每根＝插頭＋USB＋按鈕各 20 次，跨格合計由本站加總。'
                                 : '論文表 2；TA-VLA、FACT 讀感測器量到的力矩。每根＝插頭＋USB＋按鈕各 20 次，跨格合計由本站加總。', 'sm');
  }

  function ruler() {
    clear();
    T(root, 20, 32, '尺度差多少？', 'hd');
    var x0 = 110, PX = 22, y = 150;   /* 22 px per cm */
    s('rect', { x: x0, y: y - 12, width: 30 * PX, height: 24, rx: 3, fill: '#1c2330', stroke: C.mute }, root);
    for (var c = 0; c <= 30; c++) DD.line(root, x0 + c * PX, y - 12, x0 + c * PX, y - (c % 5 ? 4 : 0), C.mute, 1);
    [0, 10, 20, 30].forEach(function (c) { T(root, x0 + c * PX, y + 30, c + ' cm', 'tk', 'middle'); });
    T(root, x0, y - 26, '物體隨機擺放的範圍：30 × 20 cm（論文）', 'lab');
    /* motion arrow */
    var ay = 230;
    var mv = DD.arrow(svg, root, x0, ay, x0, ay, C.blue, 4);
    tint(T(root, x0, ay + 30, '一段動作：手臂移動好幾公分到幾十公分', 'lab'), C.blue);
    /* offset */
    var ox = x0 + 22 * PX;
    var off = s('rect', { x: ox, y: ay - 7, width: 0, height: 14, fill: C.red }, root);
    /* magnifier of the offset */
    var mx = 700, my = 300;
    var call = s('g', { opacity: 0 }, root);
    DD.line(call, ox + 3, ay + 8, mx - 70, my - 22, C.dim, 1.2, '3 4');
    s('rect', { x: mx - 70, y: my - 30, width: 220, height: 66, rx: 8, fill: '#10151c', stroke: C.line }, call);
    s('rect', { x: mx - 52, y: my - 14, width: 3 * PX / 10 * 10, height: 16, fill: C.red }, call);
    T(call, mx + 24, my, '← 放大 10 倍', 'sm');
    tint(T(call, mx - 52, my + 24, '接觸偏移：幾毫米（以 3 mm 示意）', 'sm'), C.red);
    T(root, 20, 382, '示意：移動只要偏一點點，差距就比整個接觸偏移還大。', 'lab');
    T(root, 20, 404, '作者在引言提出的解釋：大尺度的移動容易主導學習，偏移只學回一部分。本站用尺規示意這個直覺。', 'sm');
    T(root, 880, 32, '動作與偏移長度為示意', 'sm', 'end');
    st.anim(1600, function (t) {
      var a = Math.min(t / 0.7, 1);
      DD.set(mv, { x2: x0 + 22 * PX * a });
      var b = DD.clamp((t - 0.7) / 0.3, 0, 1);
      off.setAttribute('width', (3 * PX / 10 * b).toFixed(1));
      call.setAttribute('opacity', b.toFixed(2));
    });
  }

  st.stepper([
    { say: '先把三種 VLA 的四種配置（π0.5、TA-VLA、FACT 的 Joint 與 Wrench 兩種輸入）都改用「到達位置」當標籤訓練：三個單臂任務加起來 240 次，只成功 9 次。其中三種配置本來就會讀力矩（TA-VLA、FACT），180 次只成功 5 次——看得到力，卻不知道該多壓多少。',
      enter: function () { chart(1, 0); } },
    { say: '改用「指令位置」當標籤，偏移留在標籤裡：240 次成功 123 次（51.3%）。好很多，但每種配置也只有 43～60%。',
      enter: function () { chart(2, 1); } },
    { say: '為什麼指令標籤也不夠？一段動作裡，手臂要移動好幾公分；接觸偏移卻只有幾毫米。作者在引言提出的解釋是：單一模型同時學這兩件事，大尺度的移動容易主導學習，偏移只學回一部分。下圖用尺規示意這個直覺（第 8 節會看到它在新資料上的表現）。',
      enter: function () { ruler(); } },
    { say: 'ExTra 把兩件事拆給兩個模型。相同的殘差架構和訓練方式，分別搭配兩種基底訓練：搭配「到達位置」訓練的 VLA，240 次成功 195 次（81.3%）；搭配「指令位置」訓練的 VLA，只有 132 次（55.0%）。基底只管移動，殘差才有一件乾淨的事可學。',
      enter: function () { chart(4, 2); } }
  ]);
});
