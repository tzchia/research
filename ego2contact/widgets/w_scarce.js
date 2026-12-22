/* scarce: why robot touch data is scarce (W1). Three data sources as columns (robot tactile / human egocentric video /
 * human wearing a tactile glove); amounts are 示意 bars. Step 4 adds the "predict touch from video" idea, step 5 the two gaps. */
DD.register('scarce', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SKIN = '#e0b49a', GLOVE = '#2b2f36', METAL = '#9fb3c8';

  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }

  /* a simple upright hand: palm + 4 fingers + thumb, origin = palm centre */
  function hand(p, x, y, sc, fill, stroke) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ') scale(' + sc + ')' }, p);
    rect(g, -30, -20, 60, 56, fill, stroke, 2, 12);
    [-22, -7, 8, 23].forEach(function (fx, i) { rect(g, fx - 6.5, -20 - [44, 52, 48, 38][i], 13, [48, 56, 52, 42][i], fill, stroke, 2, 6.5); });
    s('path', { d: 'M-28,10 L-52,-12 Q-60,-20 -52,-26 L-30,-6', fill: fill, stroke: stroke, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
    return g;
  }
  function tips(p, x, y, sc, col, r) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ') scale(' + sc + ')' }, p);
    [[-22, -58], [-7, -66], [8, -62], [23, -52], [-52, -20]].forEach(function (q) { s('circle', { cx: q[0], cy: q[1], r: r, fill: col }, g); });
    return g;
  }

  var COLX = [150, 450, 750];
  var cols = [];
  /* ---- column 0: robot ---- */
  (function () {
    var g = s('g', {}, svg), x = COLX[0];
    T(g, x, 34, '機器人的觸覺資料', 'hd', 'middle');
    hand(g, x, 140, 1.15, '#3a4350', METAL);
    var dots = s('g', { transform: 'translate(' + x + ',140) scale(1.15)' }, g);
    [[-22, -58], [-7, -66], [8, -62], [23, -52], [-52, -20], [-22, -38], [-7, -42], [8, -40], [23, -32]].forEach(function (q) {
      s('circle', { cx: q[0], cy: q[1], r: 3.2, fill: C.yellow }, dots);
    });
    rect(g, x - 34, 186, 68, 18, '#2a313b', METAL, 1.5, 3);
    T(g, x, 228, '要特殊硬體，示範昂貴', 'lab', 'middle');
    T(g, x, 250, '綁在這隻手的排法，跨手轉移受限', 'sm', 'middle');
    cols.push({ g: g, frac: 0.14 });
  })();
  /* ---- column 1: egocentric video ---- */
  var vidHeat;
  (function () {
    var g = s('g', {}, svg), x = COLX[1];
    T(g, x, 34, '人的第一人稱影片', 'hd', 'middle');
    for (var k = 3; k >= 0; k--) {
      var fx = x - 80 + k * 9, fy = 64 + k * 8;
      rect(g, fx, fy, 140, 100, k ? '#1c2330' : '#222b36', k ? C.line : C.soft, 1.5, 5);
    }
    var f = s('g', {}, g);
    rect(f, x - 80, 64, 140, 100, 'none');
    rect(f, x - 70, 130, 120, 6, '#5a4632');                       /* table edge */
    rect(f, x - 2, 102, 22, 28, '#58c4dd', 'none', 0, 3);           /* cup */
    hand(f, x - 26, 118, 0.42, SKIN, '#b98a70');
    vidHeat = tips(g, x - 26, 118, 0.42, C.red, 6);
    T(g, x, 196, '（頭戴相機，示意）', 'sm', 'middle');
    T(g, x, 228, '量大，動作多樣', 'lab', 'middle');
    tint(T(g, x, 250, '多半沒有同步觸覺紀錄', 'sm', 'middle'), C.red);
    cols.push({ g: g, frac: 0.9 });
  })();
  /* ---- column 2: tactile glove ---- */
  (function () {
    var g = s('g', {}, svg), x = COLX[2];
    T(g, x, 34, '戴觸覺手套的人', 'hd', 'middle');
    hand(g, x, 140, 1.15, GLOVE, '#6e7681');
    var dots = s('g', { transform: 'translate(' + x + ',140) scale(1.15)' }, g), i, j;
    for (i = 0; i < 6; i++) for (j = 0; j < 5; j++) s('circle', { cx: -24 + j * 12, cy: -12 + i * 8, r: 1.6, fill: C.teal }, dots);
    [-22, -7, 8, 23].forEach(function (fx, f) { for (i = 0; i < 6; i++) s('circle', { cx: fx, cy: -26 - i * 7 - (f === 1 ? 4 : 0), r: 1.6, fill: C.teal }, dots); });
    T(g, x, 228, '影片＋整隻手的壓力', 'lab', 'middle');
    T(g, x, 250, '每次互動都得戴手套', 'sm', 'middle');
    cols.push({ g: g, frac: 0.32 });
  })();
  /* bars */
  cols.forEach(function (c, i) {
    var x = COLX[i];
    rect(c.g, x - 100, 268, 200, 12, '#1c2330', C.line, 1, 3);
    c.bar = rect(c.g, x - 100, 268, 1, 12, i === 0 ? C.orange : i === 1 ? C.blue : C.teal, 'none', 0, 3);
    T(c.g, x, 298, '資料量（示意）', 'sm', 'middle');
  });

  /* ---- step 4: predictor ---- */
  var gIdea = s('g', {}, svg);
  rect(gIdea, 330, 340, 240, 46, '#12384a', C.blue, 2, 10);
  T(gIdea, 450, 368, '看影片猜觸覺的預測器', 'hd', 'middle');
  DD.arrow(svg, gIdea, 750, 306, 580, 356, C.teal, 2.2);
  tint(T(gIdea, 690, 352, '拿來訓練', 'sm', 'start'), C.teal);
  DD.arrow(svg, gIdea, 450, 338, 450, 308, C.blue, 2.2);
  DD.arrow(svg, gIdea, 328, 362, 160, 308, C.blue, 2.2);
  tint(T(gIdea, 252, 328, '補上觸覺', 'sm', 'start'), C.blue);
  tint(T(gIdea, 460, 328, '補上觸覺', 'sm', 'start'), C.blue);

  /* ---- step 5: two gaps ---- */
  var gGap = s('g', {}, svg);
  function gate(x, y, w, txt) {
    var g = s('g', {}, gGap);
    rect(g, x, y, w, 26, 'rgba(252,98,85,0.14)', C.red, 1.5, 6);
    tint(T(g, x + w / 2, y + 18, txt, 'lab', 'middle'), C.red);
    return g;
  }
  gate(340, 394, 260, '① 只靠影像難可靠判斷接觸與力');
  gate(20, 394, 300, '② 機器人的手、感測器排法都不同');

  var barW = [0, 0, 0];
  function scene(k) {
    var on = [true, k >= 1, k >= 2];
    cols.forEach(function (c, i) { show(c.g, on[i]); c.g.setAttribute('opacity', 1); });
    show(gIdea, k >= 3); show(gGap, k >= 4);
    show(vidHeat, k >= 3);
    var from = barW.slice();
    st.anim(600, function (t) { cols.forEach(function (c, i) { var tg = on[i] ? c.frac * 200 : 0; c.bar.setAttribute('width', Math.max(DD.lerp(from[i], tg, t), 0.5).toFixed(1)); }); },
      function () { cols.forEach(function (c, i) { barW[i] = on[i] ? c.frac * 200 : 0; }); });
    if (k >= 3) {
      gIdea.setAttribute('opacity', k === 3 ? 0 : 1);
      if (k === 3) st.anim(500, function (t) { gIdea.setAttribute('opacity', t); });
    }
  }

  st.stepper([
    { say: '機器人要做需要接觸的精細動作，最好能「摸得到」。但機器人的觸覺資料很難收：觸覺皮膚和光學觸覺感測器要特殊硬體，示範動作昂貴，收到的資料還綁在那一隻手的形狀和感測器排法上，很難轉到別的手。', enter: function () { scene(0); } },
    { say: '人戴著頭戴相機拍的第一人稱影片就容易多了：量大，涵蓋各種日常動作。可惜這些影片多半沒有同步的觸覺紀錄。', enter: function () { scene(1); } },
    { say: '近年有資料集讓人戴觸覺手套，同時錄下影片和整隻手的壓力。這種配對資料很有用，但每一次互動都得戴手套，規模一樣有限。', enter: function () { scene(2); } },
    { say: '論文的想法：用手套資料訓練一個「看影片猜觸覺」的預測器，再用它替沒有觸覺的影片補上觸覺，包括沒裝觸覺感測器的機器人示範。', enter: function () { scene(3); } },
    { say: '這條路有兩道坎：一是只靠影像很難可靠判斷接觸與力（第 2 節）；二是機器人的手長得和人手不一樣，觸覺感測器的排法也各不相同（第 5、6 節）。', enter: function () { scene(4); } }
  ]);
});
