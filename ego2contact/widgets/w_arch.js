/* arch: the predictor (W3, paper Fig. 2 / Sec. III-B). Steps 1, 2, 5 = the whole pipeline with one part highlighted;
 * step 3 = cross-attention panel (attention weights are 示意); step 4 = generator panel (21×21 grid → 3×3 patches → 49 tokens).
 * All sizes in yellow come from the paper (FACTS.md). */
DD.register('arch', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SKIN = '#e0b49a', GLOVE = '#2b2f36';

  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function rng(seed) { var x = seed >>> 0; return function () { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  function lock(p, x, y, col) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ')' }, p);
    s('path', { d: 'M-5,0 L-5,-5 Q-5,-10 0,-10 Q5,-10 5,-5 L5,0', fill: 'none', stroke: col, 'stroke-width': 1.8 }, g);
    rect(g, -7, 0, 14, 10, col, 'none', 0, 2);
    return g;
  }
  function box(p, x, y, w, h, l1, l2, col) {
    var g = s('g', {}, p);
    var r = rect(g, x, y, w, h, '#1c2330', col, 1.8, 8);
    T(g, x + w / 2, y + h / 2 - (l2 ? 3 : -5), l1, 'hd', 'middle');
    if (l2) T(g, x + w / 2, y + h / 2 + 17, l2, 'sm', 'middle');
    return { g: g, r: r };
  }

  var dyn = s('g', {}, svg);
  function clear() { dyn.textContent = ''; }

  /* ================= pipeline view ================= */
  function pipeline(focus) {
    clear();
    var gS = s('g', {}, dyn), gH = s('g', {}, dyn), gF = s('g', {}, dyn), gG = s('g', {}, dyn);
    var dimS = focus === 'hand' ? 0.3 : 1, dimH = focus === 'scene' ? 0.3 : 1, dimF = (focus === 'scene' || focus === 'hand') ? 0.3 : 1;
    gS.setAttribute('opacity', dimS); gH.setAttribute('opacity', dimH); gF.setAttribute('opacity', dimF); gG.setAttribute('opacity', dimF);
    var k, j;
    /* scene path (y 70-150) */
    for (k = 7; k >= 0; k--) rect(gS, 20 + k * 3, 66 + k * 3, 76, 52, '#222b36', k ? C.line : C.soft, 1.2, 4);
    T(gS, 70, 152, '8 張畫面', 'lab', 'middle');
    var bD = box(gS, 140, 76, 120, 58, 'DINOv2', 'ViT-B/14', C.blue);
    DD.arrow(svg, gS, 124, 105, 136, 105, C.soft, 1.8);
    DD.arrow(svg, gS, 262, 105, 288, 105, C.soft, 1.8);
    var tg = s('g', {}, gS);
    for (k = 0; k < 8; k++) for (j = 0; j < 6; j++) rect(tg, 292 + k * 12, 74 + j * 11, 9, 8, 'rgba(88,196,221,' + (0.35 + 0.1 * (j % 3)) + ')', 'none', 0, 1.5);
    tint(T(gS, 340, 156, '每張 256 個 token', 'sm', 'middle'), C.yellow);
    tint(T(gS, 340, 174, '每個 768 維', 'sm', 'middle'), C.yellow);
    T(gS, 340, 192, '（token 圖示與排列為示意）', 'sm', 'middle');
    DD.arrow(svg, gS, 392, 105, 420, 105, C.soft, 1.8);
    box(gS, 424, 76, 120, 58, '時間模組', 'Transformer，3 層', C.purple);
    /* hand path (y 250-330) */
    var hc = s('g', {}, gH);
    [[20, '左手'], [72, '右手']].forEach(function (q, i) {
      rect(hc, q[0], 252, 46, 46, '#222b36', C.soft, 1.2, 4);
      var hg = s('g', { transform: 'translate(' + (q[0] + 23) + ',280) scale(' + (i ? 0.32 : -0.32) + ',0.32)' }, hc);
      rect(hg, -26, -16, 52, 46, GLOVE, '#8b949e', 3, 10);
      [-18, -6, 6, 18].forEach(function (fx) { rect(hg, fx - 5, -56, 10, 42, GLOVE, '#8b949e', 3, 5); });
      s('path', { d: 'M-24,10 L-46,-12 L-40,-20 L-22,-6', fill: GLOVE, stroke: '#8b949e', 'stroke-width': 3 }, hg);
      T(hc, q[0] + 23, 314, q[1], 'sm', 'middle');
    });
    T(gH, 70, 336, '左手先鏡像成右手', 'sm', 'middle');
    DD.arrow(svg, gH, 124, 276, 136, 276, C.soft, 1.8);
    box(gH, 140, 247, 120, 58, 'WiLoR', 'ViT-H 骨幹', C.orange);
    DD.arrow(svg, gH, 262, 276, 288, 276, C.soft, 1.8);
    for (k = 0; k < 16; k++) for (j = 0; j < 2; j++) rect(gH, 292 + k * 6, 262 + j * 18, 4.5, 12, 'rgba(255,166,87,0.8)', 'none', 0, 1);
    T(gH, 340, 254, '空間池化', 'sm', 'middle');
    tint(T(gH, 340, 318, '每隻手 16 個 token', 'sm', 'middle'), C.yellow);
    tint(T(gH, 340, 336, '1280 維', 'sm', 'middle'), C.yellow);
    DD.arrow(svg, gH, 392, 276, 420, 276, C.soft, 1.8);
    box(gH, 424, 247, 120, 58, '投影', '1280 → 768 維', C.orange);
    /* fusion */
    var bX = rect(gF, 574, 70, 86, 236, '#1c2330', C.teal, 1.8, 8);
    T(gF, 617, 180, '交叉', 'hd', 'middle'); T(gF, 617, 200, '注意力', 'hd', 'middle'); T(gF, 617, 222, '2 層', 'sm', 'middle');
    DD.arrow(svg, gF, 546, 105, 570, 105, C.soft, 1.8);
    DD.arrow(svg, gF, 546, 276, 570, 276, C.soft, 1.8);
    T(gF, 582, 92, 'K、V', 'tk', 'start');
    T(gF, 582, 266, 'Q', 'tk', 'start');
    DD.arrow(svg, gF, 662, 188, 690, 188, C.soft, 1.8);
    s('circle', { cx: 708, cy: 188, r: 16, fill: '#12384a', stroke: C.teal, 'stroke-width': 1.8 }, gF);
    T(gF, 708, 193, 'c', 'hd', 'middle');
    T(gF, 708, 222, '條件', 'sm', 'middle');
    /* generator */
    DD.arrow(svg, gG, 726, 188, 744, 188, C.soft, 1.8);
    box(gG, 748, 150, 132, 76, 'DiT 生成器', '6 個區塊', C.green);
    function mini(x, y, noisy, seed) {
      var r = rng(seed), g = s('g', {}, gG), a, b;
      for (a = 0; a < 21; a++) for (b = 0; b < 21; b++) {
        var v = noisy ? r() : 0.5 + 0.5 * Math.sin(a * 0.5) * Math.cos(b * 0.4);
        rect(g, x + b * 2.8, y + a * 2.8, 2.6, 2.6, 'rgba(' + Math.round(60 + 160 * v) + ',' + Math.round(80 + 100 * v) + ',' + Math.round(140 + 80 * (1 - v)) + ',1)');
      }
      return g;
    }
    mini(752, 262, true, 7); mini(822, 262, false, 9);
    T(gG, 781, 340, '雜訊格子', 'sm', 'middle'); T(gG, 851, 340, '速度格子', 'sm', 'middle');
    DD.arrow(svg, gG, 781, 258, 781, 232, C.soft, 1.6);
    DD.arrow(svg, gG, 851, 230, 851, 256, C.soft, 1.6);
    T(gG, 814, 362, '21×21，每隻手一張', 'sm', 'middle');
    return { bD: bD };
  }

  /* ================= step 5 extras: frozen vs trained + augmentation ================= */
  function trainView() {
    pipeline('all');
    [[200, 70], [200, 241]].forEach(function (p) { lock(dyn, p[0], p[1] - 6, C.blue); });
    tint(T(dyn, 214, 68, '凍結', 'sm', 'start'), C.blue);
    tint(T(dyn, 214, 239, '凍結', 'sm', 'start'), C.blue);
    [[484, 70], [484, 241], [617, 64], [814, 144]].forEach(function (p) {
      tint(T(dyn, p[0], p[1], '訓練', 'sm', 'middle'), C.green);
    });
    /* augmentation strip */
    var y0 = 386;
    rect(dyn, 20, y0 - 14, 860, 92, '#11161d', C.line, 1, 8);
    T(dyn, 34, y0 + 6, '訓練時的資料增強', 'hd');
    var cols = ['#f2b8c0', '#83c167', '#f4d345', '#58c4dd'], k;
    var sw = s('g', {}, dyn);
    function glove(x, y, col, rot) {
      var g = s('g', { transform: 'translate(' + x + ',' + y + ') rotate(' + rot + ') scale(0.3)' }, sw);
      rect(g, -26, -16, 52, 46, col, '#0d1117', 3, 10);
      [-18, -6, 6, 18].forEach(function (fx) { rect(g, fx - 5, -56, 10, 42, col, '#0d1117', 3, 5); });
      return g;
    }
    glove(60, y0 + 50, GLOVE, 0);
    T(dyn, 84, y0 + 56, '→', 'lab', 'middle');
    var gl = [];
    for (k = 0; k < 4; k++) gl.push(glove(112 + k * 30, y0 + 50, cols[k], 0));
    T(dyn, 34, y0 + 72, '黑手套換成鮮豔顏色', 'sm');
    glove(300, y0 + 50, cols[3], -20); glove(340, y0 + 50, cols[3], 20);
    T(dyn, 320, y0 + 72, '裁切旋轉 ≤ 20°', 'sm', 'middle');
    rect(dyn, 420, y0 + 26, 60, 26, 'hsl(200,60%,45%)', 'none', 0, 4);
    rect(dyn, 484, y0 + 26, 60, 26, 'hsl(40,60%,45%)', 'none', 0, 4);
    T(dyn, 482, y0 + 72, '手、背景各自偏移色相', 'sm', 'middle');
    rect(dyn, 600, y0 + 26, 70, 26, '#1c2330', C.orange, 1.5, 4).setAttribute('stroke-dasharray', '4 3');
    T(dyn, 635, y0 + 44, 'WiLoR', 'sm', 'middle');
    DD.line(dyn, 602, y0 + 50, 668, y0 + 28, C.red, 2);
    T(dyn, 760, y0 + 44, '20% 機率拿掉手部特徵', 'sm', 'middle');
    tint(T(dyn, 760, y0 + 72, '（0.2 是論文數字）', 'sm', 'middle'), C.yellow);
    var stop = st.loop(function (sec) {
      var i = Math.floor(sec * 1.5) % 4;
      gl.forEach(function (g, k2) { g.setAttribute('opacity', k2 === i ? 1 : 0.35); });
    });
    void stop;
  }

  /* ================= step 3: cross-attention panel ================= */
  var FOCI = [
    { name: '手部 token A', at: [0.66, 0.6], w: 0.09 },
    { name: '手部 token B', at: [0.62, 0.42], w: 0.12 },
    { name: '手部 token C', at: [0.38, 0.62], w: 0.14 },
    { name: '手部 token D', at: [0.5, 0.85], w: 0.2 }
  ];
  var pick = 0;
  function attnView() {
    clear();
    var X0 = 40, Y0 = 40, S = 320, N = 16, cs = S / N, k, i, j;
    T(dyn, X0, 28, '場景特徵：每張畫面 256 個區塊（排成 16 × 16 是本站示意）', 'lab');
    rect(dyn, X0, Y0, S, S, '#1f2630');
    /* simple scene inside the 16×16 patch grid (示意) */
    rect(dyn, X0, Y0 + S * 0.72, S, S * 0.28, '#6b4f36');
    s('path', { d: 'M' + (X0 + S * 0.55) + ',' + (Y0 + S * 0.36) + ' l' + S * 0.15 + ',0 l' + (-S * 0.01) + ',' + S * 0.36 + ' l' + (-S * 0.13) + ',0 z', fill: '#58c4dd' }, dyn);
    s('path', { d: 'M' + X0 + ',' + (Y0 + S * 0.55) + ' L' + (X0 + S * 0.48) + ',' + (Y0 + S * 0.5) + ' L' + (X0 + S * 0.48) + ',' + (Y0 + S * 0.68) + ' L' + X0 + ',' + (Y0 + S * 0.72) + ' Z', fill: '#3d4a5c' }, dyn);
    rect(dyn, X0 + S * 0.46, Y0 + S * 0.46, S * 0.1, S * 0.26, SKIN, '#b98a70', 1.2, 6);
    for (k = 0; k < 4; k++) rect(dyn, X0 + S * 0.54, Y0 + S * (0.49 + k * 0.055), S * 0.14, S * 0.045, SKIN, '#b98a70', 1, 4);
    var f = FOCI[pick], heat = s('g', {}, dyn), tot = 0, W = [];
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      var u = (j + 0.5) / N, v = (i + 0.5) / N, d2 = Math.pow(u - f.at[0], 2) + Math.pow(v - f.at[1], 2);
      var w = Math.exp(-d2 / (2 * f.w * f.w)); W.push(w); tot += w;
    }
    var mx = Math.max.apply(null, W);
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      var a = W[i * N + j] / mx;
      if (a > 0.04) rect(heat, X0 + j * cs, Y0 + i * cs, cs, cs, 'rgba(244,211,69,' + (0.75 * a).toFixed(3) + ')');
    }
    for (k = 0; k <= N; k++) { DD.line(dyn, X0 + k * cs, Y0, X0 + k * cs, Y0 + S, 'rgba(230,237,243,0.12)', 1); DD.line(dyn, X0, Y0 + k * cs, X0 + S, Y0 + k * cs, 'rgba(230,237,243,0.12)', 1); }
    rect(dyn, X0, Y0, S, S, 'none', C.soft, 1.5);
    T(dyn, X0, Y0 + S + 22, '黃色越亮 = 這個手部 token 越注意那一塊（示意）', 'sm');
    void tot;
    /* hand tokens (clickable) */
    var x1 = 430;
    T(dyn, x1, 66, '右手的 16 個 token（點一個）', 'lab');
    for (k = 0; k < 16; k++) {
      var tx = x1 + (k % 8) * 40, ty = 84 + Math.floor(k / 8) * 40, idx = [0, 5, 10, 13].indexOf(k);
      var r = rect(dyn, tx, ty, 30, 30, idx >= 0 ? 'rgba(255,166,87,0.85)' : 'rgba(255,166,87,0.25)', idx === pick ? C.yellow : 'none', 3, 4);
      if (idx >= 0) {
        T(dyn, tx + 15, ty + 20, 'ABCD'.charAt(idx), 'lab', 'middle').style.pointerEvents = 'none';
        r.style.cursor = 'pointer';
        (function (n) { r.addEventListener('click', function () { pick = n; attnView(); }); })(idx);
      }
    }
    T(dyn, x1, 190, '這裡只開放 A～D 四個可以點；每個 token', 'sm');
    T(dyn, x1, 210, '實際注意哪裡，論文沒有畫出來', 'sm');
    var y2 = 250;
    T(dyn, x1, y2, '交叉注意力在做什麼', 'hd');
    T(dyn, x1, y2 + 26, 'Q（提問）＝ 手部 token', 'lab');
    T(dyn, x1, y2 + 50, 'K、V（被查的資料）＝ 經過時間 Transformer 的場景特徵', 'lab');
    T(dyn, x1, y2 + 74, '每個手部 token 拿回一份「加權後的場景資訊」', 'lab');
    tint(T(dyn, x1, y2 + 106, '疊 2 層 → 條件 c，交給生成器', 'lab'), C.teal);
  }

  /* ================= step 4: generator panel ================= */
  function genView() {
    clear();
    var r = rng(3), X0 = 30, Y0 = 70, cs = 9, a, b;
    T(dyn, X0, 50, '一隻手的雜訊格子 21 × 21', 'lab');
    for (a = 0; a < 21; a++) for (b = 0; b < 21; b++) { var v = r(); rect(dyn, X0 + b * cs, Y0 + a * cs, cs - 1, cs - 1, 'rgba(' + Math.round(50 + 170 * v) + ',' + Math.round(70 + 120 * v) + ',' + Math.round(130 + 90 * (1 - v)) + ',1)'); }
    var gp = s('g', {}, dyn);
    for (a = 0; a <= 7; a++) { DD.line(gp, X0 + a * 3 * cs - 0.5, Y0 - 0.5, X0 + a * 3 * cs - 0.5, Y0 + 21 * cs - 0.5, C.yellow, 1.6); DD.line(gp, X0 - 0.5, Y0 + a * 3 * cs - 0.5, X0 + 21 * cs - 0.5, Y0 + a * 3 * cs - 0.5, C.yellow, 1.6); }
    tint(T(dyn, X0, Y0 + 21 * cs + 22, '每 3 × 3 格切成一塊 → 7 × 7 = 49 塊', 'sm'), C.yellow);
    DD.arrow(svg, dyn, 236, 165, 270, 165, C.soft, 2);
    /* 49 tokens */
    var tok = s('g', {}, dyn);
    for (a = 0; a < 49; a++) rect(tok, 280 + (a % 7) * 15, 112 + Math.floor(a / 7) * 15, 12, 12, 'rgba(131,193,103,0.75)', 'none', 0, 2);
    T(dyn, 332, 236, '49 個 token', 'sm', 'middle');
    DD.arrow(svg, dyn, 392, 165, 424, 165, C.soft, 2);
    /* 6 blocks */
    var bx = 430, k;
    for (k = 0; k < 6; k++) {
      var y = 74 + k * 32;
      rect(dyn, bx, y, 230, 26, '#1c2330', C.green, 1.4, 5);
      T(dyn, bx + 10, y + 18, '區塊 ' + (k + 1), 'sm');
      T(dyn, bx + 70, y + 18, '格子互看', 'sm');
      tint(T(dyn, bx + 140, y + 18, '→ 看條件 c', 'sm'), C.teal);
    }
    s('circle', { cx: 545, cy: 42, r: 15, fill: '#12384a', stroke: C.teal, 'stroke-width': 1.8 }, dyn);
    T(dyn, 545, 47, 'c', 'hd', 'middle');
    DD.arrow(svg, dyn, 545, 58, 545, 72, C.teal, 1.6);
    T(dyn, 568, 46, '條件', 'sm');
    T(dyn, 430, 290, '流動時間 s 和條件 token 的平均值，經過', 'sm');
    T(dyn, 430, 308, '自適應 LayerNorm（零初始化）調整每個區塊', 'sm');
    DD.arrow(svg, dyn, 664, 165, 694, 165, C.soft, 2);
    var r2 = rng(11);
    for (a = 0; a < 21; a++) for (b = 0; b < 21; b++) { var w = 0.5 + 0.4 * Math.sin(a * 0.45 + 1) * Math.cos(b * 0.35) + 0.1 * r2(); rect(dyn, 700 + b * 8.4, 76 + a * 8.4, 7.6, 7.6, 'rgba(' + Math.round(60 + 160 * w) + ',' + Math.round(90 + 90 * w) + ',' + Math.round(140 + 60 * (1 - w)) + ',1)'); }
    T(dyn, 788, 270, '輸出：速度格子 21 × 21', 'lab', 'middle');
    T(dyn, 788, 290, '共用同一個輸出頭，兩隻手各一張', 'sm', 'middle');
    T(dyn, 30, 380, '「速度」是什麼、雜訊怎麼一步步變成觸覺圖，下一節用玩具示範。', 'lab');
    T(dyn, 30, 404, '格子裡的顏色都是隨機示意，不是真的輸出。', 'sm');
  }

  st.stepper([
    { say: '場景這條路：8 張畫面各自送進凍結的 DINOv2，每張變成 256 個 768 維的小向量（token）；再用 3 層的時間 Transformer 把 8 張畫面的資訊串起來。', enter: function () { pipeline('scene'); } },
    { say: '手這條路：從畫面裁出左右手，左手先鏡像翻成右手的樣子，再送進凍結的 WiLoR（一個手部 3D 重建模型）的骨幹。經過空間池化，每隻手留 16 個 token，從 1280 維投影到 768 維，和場景對齊。', enter: function () { pipeline('hand'); } },
    { say: '兩條路在交叉注意力相遇：手的 token 當「提問」，去場景特徵裡找相關的部分。疊 2 層之後得到條件 c。點一下右邊的手部 token，看它注意哪裡（權重為示意）。', enter: function () { pick = 0; attnView(); } },
    { say: '生成器是 6 個區塊的 DiT。每隻手的 21×21 格子切成 3×3 的小塊，共 49 個 token；每個區塊先讓格子之間互相看，再去看條件 c。輸出是一張「速度」格子，下一節解釋。', enter: function () { genView(); } },
    { say: '訓練時兩個大骨幹都凍結，只訓練時間模組、融合模組和生成器。為了不讓模型靠「黑手套」這個線索，訓練時把手套換成鮮豔顏色、隨機偏移色相、把手部裁切旋轉最多 20°，並以 0.2 的機率拿掉手部特徵。', enter: function () { trainView(); } }
  ]);
});
