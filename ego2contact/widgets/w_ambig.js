/* ambig: visual ambiguity (W2). A 示意 side-view grasp: a hand approaches a cup (frames 0-10), closes (10-13),
 * squeezes (13-16, no visible change), lifts (16-30), puts down (30-36), releases (36-40).
 * Force curve F(t) is invented (示意). The paper's clip = T = 8 frames, sampling interval Δ = 2 → first-to-last 14 frames. */
DD.register('ambig', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SKIN = '#e0b49a', SKIN_D = '#b98a70', SLEEVE = '#3d4a5c', CUP = '#58c4dd', WOOD = '#6b4f36';
  var W0 = 400, H0 = 260, TABLE = 200, clipSeq = 0;

  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function e(t) { return DD.ease(DD.clamp(t, 0, 1)); }

  /* kinematics (示意) */
  function handX(t) { return t < 10 ? -130 + 130 * e(t / 10) : 0; }
  function aper(t) { return t < 10 ? 1 : t < 13 ? 1 - (t - 10) / 3 : t < 36 ? 0 : (t - 36) / 4; }
  function lift(t) { return t < 16 ? 0 : t < 22 ? 50 * e((t - 16) / 6) : t < 30 ? 50 : t < 36 ? 50 * (1 - e((t - 30) / 6)) : 0; }
  function force(t) {
    if (t < 13) return 0;
    if (t < 16) return 0.15 + 0.85 * (t - 13) / 3;
    if (t < 30) return 1 - 0.1 * DD.clamp((t - 16) / 6, 0, 1);
    if (t < 34) return 0.9 - 0.55 * (t - 30) / 4;
    if (t < 36) return 0.35 * (1 - (t - 34) / 2);
    return 0;
  }
  var FINGER_Y = [134, 148, 162, 176];

  /* draw the scene at frame t into parent, local 400×260 coords, clipped */
  function scene(parent, t) {
    var id = 'amb-clip-' + (++clipSeq);
    var cp = s('clipPath', { id: id, clipPathUnits: 'userSpaceOnUse' }, parent); rect(cp, 0, 0, W0, H0, '#fff', 'none', 0, 8);
    var g = s('g', { 'clip-path': 'url(#' + id + ')' }, parent);
    rect(g, 0, 0, W0, H0, '#1f2630');
    rect(g, 300, 24, 70, 48, '#262f3a', '#3a4452', 1.2, 3);               /* window in the back */
    rect(g, 0, TABLE, W0, H0 - TABLE, WOOD);
    rect(g, 0, TABLE, W0, 4, '#8a6a4b');
    var L = lift(t), hx = handX(t), ap = aper(t);
    s('ellipse', { cx: 250, cy: TABLE + 2, rx: 34 - L * 0.2, ry: 4, fill: 'rgba(0,0,0,0.35)' }, g);
    var cup = s('g', { transform: 'translate(0,' + (-L) + ')' }, g);
    s('path', { d: 'M220,120 L280,120 L276,200 L224,200 Z', fill: CUP, stroke: '#a8ecff', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, cup);
    s('path', { d: 'M280,138 Q300,140 298,160 Q296,178 277,178', fill: 'none', stroke: '#a8ecff', 'stroke-width': 5 }, cup);
    var hand = s('g', { transform: 'translate(' + hx + ',' + (-L) + ')' }, g);
    s('path', { d: 'M-10,146 L192,136 L192,186 L-10,200 Z', fill: SLEEVE }, hand);
    rect(hand, 186, 126, 36, 66, SKIN, SKIN_D, 1.5, 12);
    FINGER_Y.forEach(function (y, i) {
      var f = s('g', { transform: 'rotate(' + (-38 * ap - i * 2 * ap) + ',218,' + (y + 6) + ')' }, hand);
      rect(f, 212, y, 56, 12, SKIN, SKIN_D, 1.4, 6);
    });
    var th = s('g', { transform: 'rotate(' + (-30 * ap) + ',204,128)' }, hand);
    s('path', { d: 'M198,132 L222,106 Q228,100 234,106 L214,136 Z', fill: SKIN, stroke: SKIN_D, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, th);
    return { g: g, L: L };
  }
  function frame(parent, x, y, sc, t) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ') scale(' + sc + ')' }, parent);
    var r = scene(g, t);
    rect(g, 0, 0, W0, H0, 'none', C.soft, 1.5 / sc, 8);
    return { g: g, L: r.L };
  }

  var dyn = s('g', {}, svg);
  function clear() { dyn.textContent = ''; clipSeq = 0; }
  var slider = st.slider({ label: '時間（第幾張）', min: 14, max: 40, step: 1, value: 24, fmt: function (v) { return '第 ' + v + ' 張'; },
    oninput: function (v) { if (cur === 2) step3(v); } });
  var cur = 0;
  function showSlider(on) { slider.el.parentNode.style.display = on ? '' : 'none'; }

  /* ---------- step 1 ---------- */
  function step1() {
    clear(); showSlider(false);
    frame(dyn, 30, 40, 1, 13);
    var hi = s('g', {}, dyn);
    FINGER_Y.forEach(function (y) { s('circle', { cx: 30 + 266, cy: 40 + y + 6, r: 6, fill: 'none', stroke: C.yellow, 'stroke-width': 2 }, hi); });
    s('ellipse', { cx: 296, cy: 201, rx: 22, ry: 40, fill: 'none', stroke: C.yellow, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, hi);
    T(dyn, 30, 324, '第 13 張：手指剛碰到杯子（示意）', 'sm');
    var x0 = 480;
    T(dyn, x0, 70, '真正接觸的地方', 'hd');
    T(dyn, x0, 96, '黃圈：四個指尖碰到杯子的地方', 'lab');
    T(dyn, x0, 132, '整個畫面 400 × 260', 'sm');
    rect(dyn, x0, 142, 200, 130, '#1c2330', C.line, 1, 4);
    var frac = 4 * Math.PI * 36 / (W0 * H0);
    var side = Math.sqrt(frac * 200 * 130);
    rect(dyn, x0 + 100 - side / 2, 207 - side / 2, side, side, C.yellow);
    T(dyn, x0 + 210, 212, '← 黃色方塊：接觸區的總面積', 'sm');
    T(dyn, x0, 300, '本示意圖裡約 ' + (frac * 100).toFixed(1) + '%', 'lab');
    T(dyn, x0, 324, '（論文只說「只占很小一塊」，沒有給比例）', 'sm');
  }
  /* ---------- step 2 ---------- */
  function meter(x, y, f, label) {
    T(dyn, x, y, label, 'lab');
    rect(dyn, x, y + 12, 240, 14, '#1c2330', C.line, 1, 4);
    rect(dyn, x, y + 12, Math.max(240 * f, 1), 14, C.red, 'none', 0, 4);
    tint(T(dyn, x + 250, y + 24, f.toFixed(2), 'num'), C.yellow);
    T(dyn, x + 300, y + 24, '（示意）', 'sm');
  }
  function step2() {
    clear(); showSlider(false);
    frame(dyn, 30, 40, 0.95, 13);
    frame(dyn, 490, 40, 0.95, 16);
    T(dyn, 450, 170, '≈', 'big', 'middle');
    T(dyn, 30, 312, '第 13 張：剛碰到', 'hd');
    T(dyn, 490, 312, '第 16 張：用力捏緊、正要抬起', 'hd');
    meter(30, 340, force(13), '指尖的力');
    meter(490, 340, force(16), '指尖的力');
    tint(T(dyn, 450, 410, '兩張畫面一模一樣（這張示意圖裡完全相同），但力差了好幾倍', 'lab', 'middle'), C.yellow);
    T(dyn, 450, 432, '單看一張畫面，模型無從分辨', 'sm', 'middle');
  }
  /* ---------- step 3 ---------- */
  var TX0 = 60, TPX = 20, CY0 = 330, CH = 130;
  function tx(t) { return TX0 + t * TPX; }
  function cy(f) { return CY0 - f * CH; }
  function step3(t) {
    clear(); showSlider(true);
    var j, ts = [];
    for (j = 0; j < 8; j++) ts.push(t - 14 + 2 * j);
    /* thumbnails */
    ts.forEach(function (fr, j) {
      var x = 56 + j * 100;
      frame(dyn, x, 30, 0.22, fr);
      T(dyn, x + 44, 104, '#' + fr, 'tk', 'middle');
      DD.line(dyn, x + 44, 110, tx(fr), CY0 - CH - 8, 'rgba(88,196,221,0.55)', 1.2);
    });
    /* window */
    rect(dyn, tx(t - 14), CY0 - CH - 6, 14 * TPX, CH + 6, 'rgba(88,196,221,0.12)', C.blue, 1.2, 3);
    /* axis + curve */
    DD.line(dyn, TX0, CY0, tx(40), CY0, C.line, 1.5);
    for (j = 0; j <= 40; j += 10) T(dyn, tx(j), CY0 + 16, String(j), 'tk', 'middle');
    var d = '', k;
    for (k = 0; k <= 400; k++) { var tt = k / 10; d += (k ? 'L' : 'M') + tx(tt).toFixed(1) + ',' + cy(force(tt)).toFixed(1); }
    s('path', { d: d, fill: 'none', stroke: C.red, 'stroke-width': 2.5 }, dyn);
    ts.forEach(function (fr) { s('circle', { cx: tx(fr), cy: cy(force(fr)), r: 4.5, fill: C.blue, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn); });
    tint(T(dyn, TX0 - 6, CY0 - CH - 14, '指尖的力（示意）', 'sm', 'start'), C.red);
    [[0, 10, '靠近'], [10, 16, '碰到、捏緊'], [16, 30, '抬起、拿著'], [30, 40, '放下、鬆手']].forEach(function (p) {
      T(dyn, (tx(p[0]) + tx(p[1])) / 2, CY0 + 38, p[2], 'sm', 'middle');
      DD.line(dyn, tx(p[1]), CY0 + 24, tx(p[1]), CY0 + 42, C.line, 1);
    });
    T(dyn, 60, 400, '一次看 8 張：第 ' + (t - 14) + '、' + (t - 12) + '、…、' + t + ' 張（每隔 2 張取一張）', 'lab');
    T(dyn, 60, 424, '第一張到最後一張相隔 14 張（本站由 T = 8、Δ = 2 推算）；論文沒寫影格速率，換不成秒數', 'sm');
  }
  /* ---------- step 4 ---------- */
  function step4() {
    clear(); showSlider(false);
    frame(dyn, 30, 40, 1, 16);
    var cx0 = 30 + 178, cy0 = 40 + 92, cw = 110, ch = 112;
    rect(dyn, cx0, cy0, cw, ch, 'none', C.yellow, 2.5, 4).setAttribute('stroke-dasharray', '6 4');
    var ix = 500, iy = 40, z = 2.6;
    var id = 'amb-zoom';
    var cp = s('clipPath', { id: id, clipPathUnits: 'userSpaceOnUse' }, dyn); rect(cp, ix, iy, cw * z, ch * z, '#fff', 'none', 0, 8);
    var zg = s('g', { 'clip-path': 'url(#' + id + ')' }, dyn);
    var inner = s('g', { transform: 'translate(' + (ix - (cx0 - 30) * z) + ',' + (iy - (cy0 - 40) * z) + ') scale(' + z + ')' }, zg);
    scene(inner, 16);
    rect(dyn, ix, iy, cw * z, ch * z, 'none', C.yellow, 2.5, 8);
    DD.line(dyn, cx0 + cw, cy0, ix, iy, 'rgba(244,211,69,0.5)', 1.2, '4 4');
    DD.line(dyn, cx0 + cw, cy0 + ch, ix, iy + ch * z, 'rgba(244,211,69,0.5)', 1.2, '4 4');
    T(dyn, 30, 330, '整個畫面 → 場景脈絡', 'hd');
    T(dyn, 30, 352, '現在在做什麼？杯子離開桌面了嗎？', 'sm');
    T(dyn, 500, 352, '手部裁切放大 → 局部細節', 'hd');
    T(dyn, 500, 374, '哪幾根手指、哪一節在接觸？', 'sm');
    T(dyn, 500, 396, '（論文每隻手各裁一張；這裡以一隻手示範）', 'sm');
    T(dyn, 30, 420, '論文用不同的模型處理這兩種輸入，下一節細看（畫面為示意）', 'sm');
  }

  st.stepper([
    { say: '在一張畫面裡，手指和杯子真正接觸的地方只占很小一塊。', enter: function () { cur = 0; step1(); } },
    { say: '更麻煩的是：同一個手勢，力可以差很多。手指剛碰到杯子，和用力捏緊、正要把杯子抬起來，兩張畫面幾乎一樣。', enter: function () { cur = 1; step2(); } },
    { say: '差別在前後發生了什麼：手是剛靠過來，還是已經抓了一陣子？所以論文一次看 8 張畫面，每隔 2 張取一張，第一張到最後一張相隔 14 張。拖動滑桿看看這個時間窗。', enter: function () { cur = 2; slider.set(24); } },
    { say: '同時，把每隻手各自裁下來放大，看清手指的細節（這裡以一隻手示範裁切）。場景脈絡回答「現在在做什麼」，手部特寫回答「哪裡在接觸」。', enter: function () { cur = 3; step4(); } }
  ]);
});
