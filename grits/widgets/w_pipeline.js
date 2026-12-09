/* pipeline: the whole GRITS system on one diagram (boxes and arrows, no bowl scene).
 * Step 1: the three stages alone (centred, so the still image is complete), then they drop to the bottom row.
 * Steps 2-5 build the 「舀」 part above them: cameras → diffusion policy (denoising strip) → robot,
 * the predictor branch, the guidance gradient into the late ticks, and where each model's training data comes from. */
DD.register('pipeline', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var BOX = '#1c2330', BLUE_F = 'rgba(88,196,221,0.12)', TEAL_F = 'rgba(92,208,179,0.12)', YEL_F = 'rgba(244,211,69,0.10)', GRN_F = 'rgba(131,193,103,0.16)';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function box(parent, x, y, w, h, stroke, fill, dash) {
    var a = { x: x, y: y, width: w, height: h, rx: 9, fill: fill, stroke: stroke, 'stroke-width': 1.8 };
    if (dash) a['stroke-dasharray'] = dash;
    return s('rect', a, parent);
  }
  /* a curved arrow: SVG path + its own marker */
  var mk = 0;
  function curve(parent, d, color, w, dash) {
    var id = 'pl-ah-' + (++mk), defs = svg.querySelector('defs') || s('defs', {}, svg);
    var m = s('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    s('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }, m);
    var a = { d: d, fill: 'none', stroke: color, 'stroke-width': w || 2, 'stroke-linecap': 'round', 'marker-end': 'url(#' + id + ')' };
    if (dash) a['stroke-dasharray'] = dash;
    return s('path', a, parent);
  }
  function g() { return s('g', {}, svg); }

  /* ---------- the 「舀」 frame (steps 2-5) ---------- */
  var gFrame = g();
  box(gFrame, 6, 8, 888, 366, C.yellow, 'none', '6 6').setAttribute('stroke-opacity', 0.35);
  DD.line(gFrame, 141, 374, 141, 390, C.yellow, 1.6, '4 4').setAttribute('stroke-opacity', 0.5);
  tint(T(gFrame, 22, 34, '「舀」這一段的內部', 'sm'), C.yellow);

  /* ---------- cameras ---------- */
  var gCam = g();
  box(gCam, 16, 58, 150, 92, C.blue, BLUE_F);
  [52, 112].forEach(function (cx) {
    s('rect', { x: cx - 20, y: 72, width: 40, height: 24, rx: 4, fill: '#0d1117', stroke: C.blue, 'stroke-width': 1.4 }, gCam);
    s('circle', { cx: cx, cy: 84, r: 7, fill: 'none', stroke: C.blue, 'stroke-width': 1.6 }, gCam);
  });
  tint(T(gCam, 91, 130, '兩台 RGB-D 相機', 'lab', 'middle'), C.blue);
  var aCam = DD.arrow(svg, gCam, 170, 104, 198, 104, C.blue, 2);

  /* ---------- policy box with the denoising strip ---------- */
  var gPol = g();
  box(gPol, 204, 22, 420, 192, C.soft, BOX);
  T(gPol, 414, 47, 'Diffusion policy（去雜訊 16 步）', 'hd', 'middle');
  var NS = 5, SX0 = 226, SDX = 78, SW = 64, TX0 = 232, TX1 = 596;
  var noise = (function () { var r = rng(29), a = [], j; for (j = 0; j < 10; j++) a.push(j === 0 || j === 9 ? 0.3 * gauss(r) : gauss(r)); return a; })();
  function trajPts(x0, sig) {
    var p = [], j;
    for (j = 0; j < 10; j++) p.push([x0 + SW * j / 9 + sig * 4 * noise[(j + 3) % 10], 72 + 46 * Math.sin(Math.PI * j / 9) + sig * 17 * noise[j]]);
    return p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
  }
  var snaps = [], i;
  for (i = 0; i < NS; i++) {
    var sig = 1 - i / (NS - 1), col = mix(C.orange, C.yellow, i / (NS - 1));
    snaps.push(s('polyline', { points: trajPts(SX0 + i * SDX, sig), fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gPol));
  }
  var mover = s('polyline', { fill: 'none', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gPol);
  var ticks = [];
  for (i = 0; i < 16; i++) { var tx = TX0 + i * (TX1 - TX0) / 15; ticks.push(DD.line(gPol, tx, 136, tx, 147, C.mute, 2)); }
  var labK = T(gPol, 414, 168, 'k = 100 → 0', 'tk', 'middle');
  /* step 4: early / late split of the ticks */
  var gSplit = s('g', {}, gPol);
  var xE1 = TX0 + 9 * (TX1 - TX0) / 15, xL0 = TX0 + 10 * (TX1 - TX0) / 15;
  DD.line(gSplit, TX0, 180, xE1, 180, C.mute, 2);
  DD.line(gSplit, xL0, 180, TX1, 180, C.red, 2.4);
  T(gSplit, (TX0 + xE1) / 2, 201, '前段：不推', 'sm', 'middle');
  tint(T(gSplit, (xL0 + TX1) / 2 - 8, 201, '後段：k ≤ 30 才推', 'sm', 'middle'), C.red);

  /* ---------- robot ---------- */
  var gBot = g();
  var aBot = DD.arrow(svg, gBot, 628, 104, 684, 104, C.yellow, 2.4);
  box(gBot, 690, 62, 194, 84, C.yellow, YEL_F);
  T(gBot, 787, 95, '機器人', 'hd', 'middle');
  T(gBot, 787, 125, '位置控制 10 Hz，舀', 'lab', 'middle');

  /* ---------- predictor branch ---------- */
  var gBr = g();
  DD.arrow(svg, gBr, 91, 154, 91, 256, C.blue, 2);
  box(gBr, 16, 262, 232, 52, C.blue, BLUE_F);
  tint(T(gBr, 132, 293, 'SAM2 分割 → 合成點雲', 'lab', 'middle'), C.blue);
  DD.arrow(svg, gBr, 252, 288, 386, 288, C.blue, 2);
  box(gBr, 392, 262, 180, 52, C.teal, TEAL_F);
  tint(T(gBr, 482, 294, '灑出預測器', 'hd', 'middle'), C.teal);
  var aCand = DD.arrow(svg, gBr, 540, 218, 540, 256, C.yellow, 2);
  aCand.setAttribute('stroke-dasharray', '5 4');
  tint(T(gBr, 550, 244, '候選軌跡', 'sm'), C.yellow);
  DD.arrow(svg, gBr, 576, 288, 612, 288, C.teal, 2);
  tint(T(gBr, 618, 293, 'P(灑出)', 'lab'), C.teal);

  /* ---------- guidance gradient ---------- */
  var gGrad = g();
  var pGrad = curve(gGrad, 'M650,274 C652,196 642,160 604,150', C.red, 2.6, '7 5');
  tint(T(gGrad, 666, 226, '梯度：往不灑的方向推', 'lab'), C.red);
  var labLive = T(gGrad, 666, 250, '只在執行時接上', 'sm');

  /* ---------- training tags ---------- */
  var gTag = g();
  box(gTag, 258, 224, 156, 26, C.green, GRN_F);
  tint(T(gTag, 336, 242, '訓練：80 筆真實示範', 'sm', 'middle'), C.green);
  box(gTag, 392, 324, 246, 26, C.green, GRN_F);
  tint(T(gTag, 515, 342, '訓練：4,000 筆模擬（Isaac Lab）', 'sm', 'middle'), C.green);

  /* ---------- the three stages ---------- */
  var gStage = g(), gStIn = s('g', {}, gStage);
  var STG = [
    { x: 16, w: 250, name: '舀', how: 'diffusion policy', col: C.yellow, fill: YEL_F },
    { x: 306, w: 276, name: '移到目標碗', how: '偵測碗位置＋運動規劃', col: C.mute, fill: BOX },
    { x: 622, w: 262, name: '倒出', how: '固定軌跡', col: C.mute, fill: BOX }
  ];
  var SY = 392;
  STG.forEach(function (b, k) {
    box(gStIn, b.x, SY, b.w, 60, b.col, b.fill);
    tint(T(gStIn, b.x + b.w / 2, SY + 25, b.name, 'hd', 'middle'), k === 0 ? C.yellow : C.soft);
    T(gStIn, b.x + b.w / 2, SY + 47, b.how, k === 0 ? 'lab' : 'sm', 'middle');
    if (k > 0) DD.arrow(svg, gStIn, STG[k - 1].x + STG[k - 1].w + 5, SY + 30, b.x - 6, SY + 30, C.mute, 2);
  });
  var labLearn = tint(T(gStage, 141, SY - 12, '只有這段是學出來的', 'sm', 'middle'), C.yellow);
  var dyStage = -180;
  function setStage(v) { dyStage = v; gStage.setAttribute('transform', 'translate(0,' + v.toFixed(1) + ')'); }
  setStage(dyStage);

  /* ---------- strip animation (step 2) ---------- */
  function strip(p) {
    snaps.forEach(function (e, k) { op(e, p >= k / (NS - 1) - 1e-6 ? 1 : 0); });
    show(mover, p < 1);
    mover.setAttribute('points', trajPts(SX0 + p * (NS - 1) * SDX, 1 - p));
    mover.setAttribute('stroke', mix(C.orange, C.yellow, p));
    var cur = Math.min(15, Math.floor(p * 16));
    ticks.forEach(function (t, k) { t.setAttribute('stroke', p < 1 && k === cur ? C.yellow : C.mute); t.setAttribute('stroke-width', p < 1 && k === cur ? 3 : 2); });
  }
  function tickSplit(on) {
    ticks.forEach(function (t, k) { t.setAttribute('stroke', on && k >= 10 ? C.red : C.mute); t.setAttribute('stroke-width', on && k >= 10 ? 3 : 2); });
  }

  /* everything static for step k; the per-step animations only fade new things in */
  function base(k) {
    [gFrame, gCam, gPol, gBot].forEach(function (e) { show(e, k >= 1); op(e, 1); });
    show(gBr, k >= 2); op(gBr, 1);
    show(gGrad, k >= 3); op(gGrad, 1); pGrad.setAttribute('stroke-dashoffset', 0);
    show(gSplit, k >= 3); op(gSplit, 1);
    show(labK, k < 3);
    show(gTag, k >= 4); op(gTag, 1);
    show(labLive, k >= 4);
    show(labLearn, k === 0); op(gStIn, 1); op(labLearn, 1);
    strip(1); tickSplit(k >= 3);
    var to = k === 0 ? -180 : 0, from = dyStage;
    if (from !== to) st.anim(700, function (t) { setStage(DD.lerp(from, to, t)); });
  }
  function run(dur, fn) {
    if (DD.reduce) { fn(1); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) stop(); });
  }
  st.stepper([
    { say: 'GRITS 把舀食物拆成三段：舀、移到目標碗、倒出。只有「舀」是學出來的。', enter: function () {
      base(0);
      st.anim(1200, function (t) { op(labLearn, seg(t, 0.5, 1)); });
    } },
    { say: '舀的部分是一個 diffusion policy：看相機畫面，從雜訊開始去雜訊 16 步，得到接下來一段湯匙軌跡。', enter: function () {
      base(1);
      op(gFrame, 0); op(gCam, 0); op(gPol, 0); op(gBot, 0); op(aBot, 0); strip(0);
      st.anim(700, function (t) { op(gFrame, t); op(gCam, t); op(gPol, t); op(gBot, t); }, function () {
        run(2600, function (t) { strip(t); op(aBot, seg(t, 0.92, 1)); });
      });
    } },
    { say: '旁邊多了一個灑出預測器。它看分割過的點雲和候選軌跡，回答「照這樣舀，灑出的機率多少」。', enter: function () {
      base(2); op(gBr, 0);
      st.anim(900, function (t) { op(gBr, t); });
    } },
    { say: '在去雜訊的後段，預測器的梯度回頭推軌跡，讓它往不灑的方向走。前段不推，先讓大致形狀成形。', enter: function () {
      base(3); op(gGrad, 0); op(gSplit, 0); tickSplit(false);
      st.anim(1400, function (t) {
        op(gGrad, seg(t, 0, 0.3)); pGrad.setAttribute('stroke-dashoffset', (60 * (1 - t)).toFixed(1));
        op(gSplit, seg(t, 0.45, 0.8)); tickSplit(t > 0.45);
      });
    } },
    { say: '兩個模型分開訓練：policy 用 80 筆真實示範，預測器用 4,000 筆模擬資料。執行時才接在一起，不需要重新訓練 policy。', enter: function () {
      base(4); op(gTag, 0); op(labLive, 0);
      st.anim(1000, function (t) { op(gTag, seg(t, 0, 0.6)); op(labLive, seg(t, 0.5, 1)); });
    } }
  ]);
});
