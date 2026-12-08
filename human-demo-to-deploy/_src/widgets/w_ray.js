/* ray: one camera measures direction well and distance badly; a second camera pins the distance.
 * Illustrative model (labelled 示意 in the picture): pinhole camera, f = 600 px, image noise 2 px, stereo baseline 10 cm.
 * Step 6 numbers are HumanEgo (arXiv 2605.24934), Serve Bread, 40 trials per tracker. */
DD.register('ray', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, set = DD.set, text = DD.text, line = DD.line, lerp = DD.lerp, clamp = DD.clamp;
  var F = 600, NOISE = 2, BASE = 0.10;            /* the illustrative model */
  var CX = 96, RY = 100, S = 780, XR = 884;       /* camera x, ray y, px per metre, right end of the ray */
  var EX = 3;                                     /* sideways exaggeration, stated in the picture */
  var RUY = RY + 132;                             /* ruler y */
  var BX = 128, KB = 2;                           /* panel bars: left edge, px per mm */
  var IX = 664, IY = 286, IW = 200, IH = 124, ICX = IX + IW / 2, ICY = IY + IH / 2 + 4;   /* camera-image inset */
  var z = 0.5, sc = 10, step = 0;
  var p = { cone: 0, ell: 0, st: 0, hand: 8, gph: 0, bars: 0 };
  var sScale = null;

  function show(el, on) { el.style.display = on ? '' : 'none'; }
  function X(d) { return CX + d * S; }
  function eLat(d) { return d * NOISE / F; }               /* metres */
  function eMono(d) { return d * sc / 100; }
  function eSt(d) { return d * d * NOISE / (F * BASE); }
  function mm(v) { var m = v * 1000; return (m < 9.95 ? m.toFixed(1) : String(Math.round(m))) + ' mm'; }
  function camIcon(parent, y, color) {
    var g = s('g', { transform: 'translate(' + CX + ',' + y + ')' }, parent);
    s('rect', { x: -36, y: -13, width: 24, height: 26, rx: 4, fill: color }, g);
    s('path', { d: 'M-12,-6 L0,-11 L0,11 L-12,6 Z', fill: color, opacity: 0.75 }, g);
    return g;
  }

  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  s('rect', { x: IX, y: IY, width: IW, height: IH, rx: 6 }, s('clipPath', { id: 'ray-inset-clip' }, defs));

  var gScene = s('g', {}, svg), gPanel = s('g', {}, svg), gChart = s('g', {}, svg), i;

  /* ---------- top view ---------- */
  text(gScene, 20, 24, '俯視圖（示意）', 'sm');
  var exNote = text(gScene, XR, 24, '橫向已放大 ' + EX + ' 倍', 'sm', 'end');
  line(gScene, CX, RUY, X(0.85), RUY, C.dim, 1.5);
  for (i = 0; i <= 8; i++) line(gScene, X(i / 10), RUY - (i % 5 === 0 ? 7 : 4), X(i / 10), RUY, C.dim, 1.5);
  text(gScene, CX, RUY + 20, '0', 'tk', 'middle');
  text(gScene, X(0.85) + 10, RUY + 4, '距離', 'sm');
  var drop = line(gScene, 0, RY + 12, 0, RUY, C.dim, 1, '3 4');
  var zLab = text(gScene, 0, RUY + 20, '', 'num', 'middle');

  var cone = s('polygon', { fill: C.blue, 'fill-opacity': 0.22, stroke: C.blue, 'stroke-width': 0.8, 'stroke-opacity': 0.7 }, gScene);
  var ray1b = line(gScene, 0, RY, XR, RY, C.blue, 1.5, '2 7');
  var ray1 = line(gScene, CX, RY, 0, RY, C.blue, 2.5);
  var coneLab = text(gScene, XR, RY - 14, '±2 像素', 'sm', 'end'); coneLab.style.fill = C.blue;
  var rayLab = text(gScene, 200, RY - 10, '視線', 'sm', 'middle'); rayLab.style.fill = C.blue;

  /* second camera */
  var gCam2 = s('g', {}, gScene), C2Y = RY + BASE * S;
  var ray2 = line(gCam2, CX, C2Y, 0, RY, C.green, 2.5);
  camIcon(gCam2, C2Y, C.green);
  var cam2Lab = text(gCam2, CX - 22, C2Y + 30, '第二台相機', 'sm', 'middle'); cam2Lab.style.fill = C.green;
  line(gCam2, CX - 46, RY, CX - 46, C2Y, C.mute, 1.2);
  line(gCam2, CX - 50, RY, CX - 42, RY, C.mute, 1.2); line(gCam2, CX - 50, C2Y, CX - 42, C2Y, C.mute, 1.2);
  text(gCam2, CX - 52, RY + BASE * S / 2 + 4, '10 cm', 'tk', 'end');

  /* error ellipses */
  var ellM = s('ellipse', { cy: RY, stroke: C.red, 'stroke-width': 2 }, gScene);
  var ellMLab = text(gScene, 0, RY - 38, '單眼的誤差範圍', 'sm', 'middle'); ellMLab.style.fill = C.red;
  var ellS = s('ellipse', { cx: 0, cy: 0, fill: C.green, 'fill-opacity': 0.5, stroke: C.green, 'stroke-width': 2 }, gScene);
  var ellSLab = text(gScene, 0, RY + 28, '雙眼的誤差範圍', 'sm'); ellSLab.style.fill = C.green;

  var mArr = DD.arrow(svg, gScene, 0, RY + 24, 0, RY + 24, C.red, 1.5);
  mArr.setAttribute('marker-start', mArr.getAttribute('marker-end'));
  var mArrLab = text(gScene, 0, RY + 46, '', 'num', 'middle');
  mArrLab.setAttribute('style', 'paint-order:stroke;stroke:' + C.bg + ';stroke-width:5px');

  /* ghost hands sliding along the ray (step 3) */
  var gGhost = s('g', {}, gScene);
  var ghA = s('circle', { cy: RY, r: 8, fill: 'none', stroke: C.orange, 'stroke-width': 1.5, 'stroke-dasharray': '3 3', opacity: 0.8 }, gGhost);
  var ghB = s('circle', { cy: RY, r: 8, fill: 'none', stroke: C.orange, 'stroke-width': 1.5, 'stroke-dasharray': '3 3', opacity: 0.8 }, gGhost);
  var ghM = s('circle', { cy: RY, r: 8, fill: C.orange, 'fill-opacity': 0.4, stroke: C.orange, 'stroke-width': 1.5 }, gGhost);
  var ghArr = DD.arrow(svg, gGhost, 0, RY + 26, 0, RY + 26, C.orange, 1.5);
  ghArr.setAttribute('marker-start', ghArr.getAttribute('marker-end'));

  var hand = s('circle', { cy: RY, r: 8, fill: C.orange, stroke: C.bg, 'stroke-width': 1 }, gScene);
  var handLab = text(gScene, 0, RY - 16, '手', 'lab', 'middle'); handLab.style.fill = C.orange;
  camIcon(gScene, RY, C.blue);
  var camLab = text(gScene, CX - 22, RY - 24, '相機', 'sm', 'middle'); camLab.style.fill = C.blue;

  /* ---------- what the camera sees ---------- */
  var HP = 'M-13.5,23 L-13.5,11 L-22.5,3 A3.2,3.2 0 0 1 -18,-1.6 L-13.5,2.4 L-13.5,-12 A3,3 0 0 1 -7.5,-12 L-7.5,-2 L-6.5,-2 L-6.5,-18 A3,3 0 0 1 -0.5,-18' +
    ' L-0.5,-2 L0.5,-2 L0.5,-16 A3,3 0 0 1 6.5,-16 L6.5,-2 L7.5,-2 L7.5,-9 A3,3 0 0 1 13.5,-9 L13.5,23 Z';
  s('rect', { x: IX, y: IY, width: IW, height: IH, rx: 6, fill: '#0d1117', stroke: C.line, 'stroke-width': 1.5 }, gScene);
  text(gScene, IX, IY - 8, '相機畫面', 'sm');
  var gIn = s('g', { 'clip-path': 'url(#ray-inset-clip)' }, gScene);
  function glyph(parent, attrs) { attrs.d = HP; attrs['vector-effect'] = 'non-scaling-stroke'; attrs['stroke-linejoin'] = 'round'; return s('path', attrs, parent); }
  var inHand = glyph(gIn, { fill: C.orange, stroke: C.orange, 'stroke-width': 1 });
  var gInGhost = s('g', {}, gIn);
  var inA = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  var inB = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  var inM = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.6 });
  var inCap = text(gScene, ICX, IY + IH + 18, '', 'sm', 'middle');
  function place(el, d) { el.setAttribute('transform', 'translate(' + ICX + ',' + ICY + ') scale(' + (0.65 / d).toFixed(4) + ')'); }

  /* ---------- panel: what the camera measures ---------- */
  text(gPanel, 20, 300, '相機量到什麼（誤差數字為示意）', 'hd');
  function row(y, label, color) {
    var r = { lab: text(gPanel, 20, y, label, 'lab'), bar: s('rect', { x: BX, y: y - 11, height: 12, rx: 2, fill: color }, gPanel),
      num: text(gPanel, BX, y, '', 'num'), word: text(gPanel, BX, y, '', 'lab') };
    return r;
  }
  var rowA = row(330, '方向', C.blue), rowB = row(358, '距離', C.red), rowC = row(386, '距離（雙眼）', C.green);
  rowA.word.textContent = '量得到';
  text(gPanel, 20, 428, '示意假設：針孔相機、焦距 600 px、影像雜訊 2 px、雙眼基線 10 cm', 'sm');
  function setRow(r, mmv, k, label) {
    var w = Math.max(0, mmv * KB * k);
    r.bar.setAttribute('width', w.toFixed(1));
    r.num.setAttribute('x', (BX + w + 10).toFixed(1));
    r.num.textContent = label;
  }

  /* ---------- step 6: the paper's measurement replaces the panel; the picture above stays ---------- */
  var BARS = [['雙眼（Aria-MPS）', 95, C.green], ['單眼（WiLoR）', 45, C.red], ['單眼（HaMeR）', 32.5, C.red], ['單眼（MediaPipe）', 0, C.red]];
  var CBX = 188, CBW = 2.6, cbars = [];
  text(gChart, 20, 300, 'HumanEgo 實測：Serve Bread 任務的真機成功率', 'hd');
  BARS.forEach(function (b, k) {
    var y = 328 + k * 24;
    text(gChart, CBX - 12, y, b[0], 'lab', 'end');
    cbars.push(s('rect', { x: CBX, y: y - 12, height: 15, rx: 2, fill: b[2] }, gChart));
    text(gChart, CBX + Math.max(b[1] * CBW, 3) + 9, y + 1, b[1] + '%', 'num');
  });
  text(gChart, 20, 428, 'arXiv 2605.24934，每種追蹤器 40 次。論文：單眼追蹤器有 5–11 cm 的系統性深度偏移', 'sm');

  /* ---------- drawing from state ---------- */
  function render() {
    var hx = X(z), lat = eLat(z), mono = eMono(z), ste = eSt(z), f = sc / 100;
    set(ray1, { x2: hx }); set(ray1b, { x1: hx });
    set(hand, { cx: hx, r: p.hand.toFixed(2) });
    set(handLab, { x: hx }); set(drop, { x1: hx, x2: hx }); set(zLab, { x: hx });
    zLab.textContent = z.toFixed(2) + ' m';
    /* cone of ±2 px, sideways exaggerated EX times */
    var hw = (XR - CX) * NOISE / F * EX * p.cone;
    cone.setAttribute('points', CX + ',' + RY + ' ' + XR + ',' + (RY - hw).toFixed(2) + ' ' + XR + ',' + (RY + hw).toFixed(2));
    /* ghosts */
    var xa = X(z * (1 - f)), xb = X(z * (1 + f)), zg = z * (1 + f * p.gph);
    set(ghA, { cx: xa }); set(ghB, { cx: xb }); set(ghM, { cx: X(zg) });
    set(ghArr, { x1: xa, x2: xb });
    place(inHand, z); place(inA, z * (1 - f)); place(inB, z * (1 + f)); place(inM, zg);
    inCap.textContent = '位置不變，大小只差約 ' + sc + '%';
    /* ellipses: long axis = depth error, short axis = sideways error × EX */
    var ry = lat * S * EX;
    set(ellM, { cx: hx, rx: lerp(ry, mono * S, p.ell).toFixed(2), ry: ry.toFixed(2) });
    set(ellMLab, { x: hx });
    set(mArr, { x1: lerp(hx, xa, p.ell).toFixed(1), x2: lerp(hx, xb, p.ell).toFixed(1) });
    set(mArrLab, { x: hx }); mArrLab.textContent = '±' + mm(mono);
    var kr = clamp(p.st * 2, 0, 1), ks = clamp(p.st * 2 - 1, 0, 1);
    set(ray2, { x2: lerp(CX, hx, kr).toFixed(1), y2: lerp(C2Y, RY, kr).toFixed(1) });
    var ang = Math.atan2(-(C2Y - RY) / 2, hx - CX) * 180 / Math.PI * ks;
    set(ellS, { rx: lerp(mono * S, ste * S, ks).toFixed(2), ry: ry.toFixed(2), transform: 'translate(' + hx + ',' + RY + ') rotate(' + ang.toFixed(2) + ')' });
    ellS.setAttribute('opacity', kr >= 1 ? 1 : 0);
    set(ellSLab, { x: hx + 14 });
    /* panel */
    setRow(rowA, lat * 1000, p.cone, '橫向誤差 ' + mm(lat));
    setRow(rowB, mono * 1000, p.ell, '前後誤差 ' + mm(mono));
    setRow(rowC, ste * 1000, ks, '前後誤差 ' + mm(ste));
    sayLive();
    /* chart */
    cbars.forEach(function (b, k) { b.setAttribute('width', Math.max(BARS[k][1] * CBW * p.bars, 3).toFixed(1)); });
  }

  /* narration follows the sliders so the sentence stays true for the picture; at the defaults it equals the step text */
  var lastSay = '';
  function n1(v) { return String(Math.round(v * 10) / 10); }
  function sayLive() {
    var cm = Math.round(z * 100), lat = eLat(z) * 1000, ste = eSt(z) * 1000, t = '';
    if (step === 1) t = '方向量得很準：差 2 個像素，在 ' + cm + ' 公分外' + (lat < 1.995 ? '不到 2 公釐' : '也只有 ' + n1(lat) + ' 公釐') + '。';
    else if (step === 3) t = '尺度猜錯 ' + sc + '%，在 ' + cm + ' 公分外就是 ' + n1(z * sc) + ' 公分：誤差是一條沿視線的細長橢圓。';
    else if (step === 4) t = '加第二台相機：兩條視線交叉，距離被釘住，' + cm + ' 公分外的誤差縮到' + (ste < 9.95 ? '不到 1 公分' : ' ' + n1(ste / 10) + ' 公分') + '。';
    if (t && t !== lastSay) st.say(t);
    lastSay = t;
  }

  function layout() {
    var k = Math.min(step, 4);                    /* step 6 keeps the step-5 picture */
    show(gPanel, step < 5); show(gChart, step === 5);
    show(exNote, k >= 1);
    show(cone, k >= 1 && k <= 3); show(coneLab, k >= 1 && k <= 3);
    show(gGhost, k === 2); show(gInGhost, k === 2); show(inCap, k === 2);
    show(ellM, k >= 3); show(ellMLab, k >= 3); show(mArr, k === 3); show(mArrLab, k === 3);
    if (k === 4) set(ellM, { fill: 'none', 'stroke-dasharray': '5 4', opacity: 0.75 });
    else { set(ellM, { fill: C.red, 'fill-opacity': 0.5, opacity: 1 }); ellM.removeAttribute('stroke-dasharray'); }
    show(gCam2, k === 4); show(ellS, k === 4); show(ellSLab, k === 4);
    show(rowA.word, k === 0); show(rowA.bar, k >= 1); show(rowA.num, k >= 1);
    rowB.lab.textContent = k === 4 ? '距離（單眼）' : '距離';
    rowB.word.textContent = k < 2 ? '？' : '只能猜';
    show(rowB.word, k < 3); show(rowB.bar, k >= 3); show(rowB.num, k >= 3);
    show(rowC.lab, k === 4); show(rowC.bar, k === 4); show(rowC.num, k === 4); show(rowC.word, false);
    if (sScale) sScale.el.disabled = k < 2;
  }

  function enter(k) {
    step = k; lastSay = '';
    var h0 = p.hand, h1 = k >= 3 ? 2.5 : 8;
    p.cone = k >= 1 ? 1 : 0; p.ell = k >= 3 ? 1 : 0; p.st = k >= 4 ? 1 : 0; p.bars = 1; p.gph = 0;
    layout();
    st.anim(k === 4 ? 1500 : 900, function (t) {
      p.hand = lerp(h0, h1, t);
      if (k === 1) p.cone = t;
      if (k === 3) p.ell = t;
      if (k === 4) p.st = t;
      if (k === 5) p.bars = t;
      render();
    });
    if (k === 2) st.loop(function (sec) { p.gph = Math.sin(sec * 2 * Math.PI / 3.6); render(); });
  }

  st.stepper([
    { say: '相機拍到手，其實只量到一件事：手在哪個方向。', enter: function () { enter(0); } },
    { say: '方向量得很準：差 2 個像素，在 50 公分外不到 2 公釐。', enter: function () { enter(1); } },
    { say: '但手沿著視線前後移動，畫面幾乎不變。單眼只能從「手看起來多大」猜距離。', enter: function () { enter(2); } },
    { say: '尺度猜錯 10%，在 50 公分外就是 5 公分：誤差是一條沿視線的細長橢圓。', enter: function () { enter(3); } },
    { say: '加第二台相機：兩條視線交叉，距離被釘住，50 公分外的誤差縮到不到 1 公分。', enter: function () { enter(4); } },
    { say: '論文量到的就是這件事：HumanEgo 把雙眼追蹤換成單眼，成功率從 95% 掉到最多 45%。', enter: function () { enter(5); } }
  ]);
  var sDist = st.slider({ label: '距離', min: 0.3, max: 0.8, step: 0.01, value: 0.5, fmt: function (v) { return v.toFixed(2) + ' m'; }, oninput: function (v) { z = v; render(); } });
  sScale = st.slider({ label: '尺度猜錯', min: 5, max: 20, step: 1, value: 10, fmt: function (v) { return v + '%'; }, oninput: function (v) { sc = v; render(); } });
  sDist.fire(); sScale.fire();
  layout();
});
