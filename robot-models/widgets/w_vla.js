/* vla: what a VLA is made of. Block diagram, left to right.
 * Steps 1-2: VLM, then VLA (one more input, output becomes actions).
 * Steps 3-4: the box opens up: a VLM inside, with two ways to connect the action output.
 * Step 5: how it is used (pretrain, fine-tune, deploy). */
DD.register('vla', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var BOX = '#1c2330', BLUE_F = 'rgba(88,196,221,0.12)', YEL_F = 'rgba(244,211,69,0.14)', GRN_F = 'rgba(131,193,103,0.18)';
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function box(parent, x, y, w, h, stroke, fill, rx) {
    return s('rect', { x: x, y: y, width: w, height: h, rx: rx == null ? 8 : rx, fill: fill, stroke: stroke, 'stroke-width': 1.6 }, parent);
  }

  /* ---------- the diagram (moves up a little in step 5 to make room for the stage bar) ---------- */
  var gD = s('g', {}, svg), i;

  /* the VLA outline, drawn first so everything else sits on top of it */
  var gVLA = s('g', {}, gD);
  s('rect', { x: 256, y: 14, width: 466, height: 264, rx: 16, fill: 'rgba(255,255,255,0.02)', stroke: C.mute, 'stroke-width': 1.6, 'stroke-dasharray': '7 6' }, gVLA);
  s('rect', { x: 276, y: 4, width: 48, height: 22, fill: C.bg }, gVLA);
  T(gVLA, 300, 20, 'VLA', 'hd', 'middle');

  /* inputs (blue) */
  var gIn12 = s('g', {}, gD);          /* the two VLM inputs; centred on the box while they are the only inputs */
  function input(y, h, parent) {
    var g = s('g', {}, parent || gD);
    box(g, 16, y, 210, h, C.blue, BLUE_F);
    DD.arrow(svg, g, 229, y + h / 2, 264, y + h / 2, C.blue, 2);
    return g;
  }
  var gImg = input(55, 68, gIn12);
  s('rect', { x: 30, y: 67, width: 64, height: 44, rx: 4, fill: '#0d1117', stroke: C.blue, 'stroke-width': 1.2 }, gImg);
  s('circle', { cx: 50, cy: 89, r: 11, fill: 'none', stroke: C.soft, 'stroke-width': 1.6 }, gImg);           /* the pot */
  DD.line(gImg, 39, 89, 32, 89, C.soft, 2.4);                                                                 /* its handle */
  s('circle', { cx: 78, cy: 89, r: 8, fill: 'none', stroke: C.soft, 'stroke-width': 1.6 }, gImg);            /* the plate */
  s('circle', { cx: 78, cy: 89, r: 4.5, fill: 'none', stroke: C.soft, 'stroke-width': 1 }, gImg);
  tint(T(gImg, 158, 94, '影像', 'lab', 'middle'), C.ink);
  var gTxt = input(139, 44, gIn12);
  tint(T(gTxt, 121, 166, '文字指令：把糖果舀到盤子上', 'lab', 'middle'), C.ink);
  var gState = input(199, 44);
  tint(T(gState, 121, 226, '機器人狀態（部分模型）', 'lab', 'middle'), C.ink);

  /* the model box */
  box(gD, 270, 44, 180, 210, C.soft, BOX, 12);
  var tName = T(gD, 360, 150, 'VLM', 'big', 'middle');
  var tSub = T(gD, 360, 177, '（視覺語言模型）', 'lab', 'middle');

  /* step 1 output: text */
  var gBub = s('g', {}, gD);
  DD.arrow(svg, gBub, 454, 149, 512, 149, C.soft, 2);
  box(gBub, 518, 124, 172, 50, C.soft, BOX, 20);
  tint(T(gBub, 604, 154, '盤子在鍋子右邊', 'lab', 'middle'), C.ink);
  T(gBub, 604, 110, '輸出：文字', 'sm', 'middle');

  /* a row of filled yellow cells = a chunk of actions */
  function chunk(parent, x, y, n, w, h) {
    var a = [], k;
    for (k = 0; k < n; k++) a.push(s('rect', { x: x + k * w, y: y, width: w - 2, height: h, rx: 3, fill: C.yellow }, parent));
    return a;
  }

  /* step 2 output: one chunk of actions */
  var gChunk = s('g', {}, gD);
  DD.arrow(svg, gChunk, 454, 149, 512, 149, C.yellow, 2);
  var cells2 = chunk(gChunk, 518, 135, 8, 21, 28);
  tint(T(gChunk, 601, 186, '動作（一步或一段）', 'lab', 'middle'), C.yellow);
  T(gChunk, 601, 121, '輸出：動作', 'sm', 'middle');

  /* route A: action tokens */
  var gA = s('g', {}, gD);
  T(gA, 490, 72, '接法一：動作 token', 'hd');
  var aIn = DD.arrow(svg, gA, 454, 100, 484, 100, C.yellow, 2);
  var tok = [];
  for (i = 0; i < 7; i++) tok.push(s('rect', { x: 490 + i * 29, y: 88, width: 24, height: 24, rx: 4, fill: YEL_F, stroke: C.yellow, 'stroke-width': 1.5 }, gA));
  T(gA, 490, 135, 'RT-2、OpenVLA', 'sm');
  var gAout = s('g', {}, gA);
  DD.arrow(svg, gAout, 698, 100, 750, 100, C.yellow, 2);
  s('rect', { x: 756, y: 88, width: 24, height: 24, rx: 3, fill: C.yellow }, gAout);
  tint(T(gAout, 768, 134, '動作', 'lab', 'middle'), C.yellow);

  /* route B: an action head beside the VLM */
  var gB = s('g', {}, gD);
  T(gB, 500, 172, '接法二：動作頭', 'hd');
  var gBin = s('g', {}, gB);
  DD.arrow(svg, gBin, 454, 210, 494, 210, C.soft, 2);
  T(gBin, 475, 200, '特徵', 'sm', 'middle');
  var gHead = s('g', {}, gB);
  box(gHead, 500, 184, 200, 52, C.yellow, BOX, 10);
  tint(T(gHead, 600, 215, '動作頭（flow matching）', 'lab', 'middle'), C.ink);
  T(gB, 500, 257, 'π0、SmolVLA、GR00T N1', 'sm');
  var gBout = s('g', {}, gB);
  DD.arrow(svg, gBout, 704, 210, 750, 210, C.yellow, 2);
  chunk(gBout, 756, 198, 8, 14, 24);
  tint(T(gBout, 811, 244, '一段動作', 'lab', 'middle'), C.yellow);

  /* ---------- step 5: how it is used ---------- */
  var g5 = s('g', {}, svg), SY = 356, SH = 42;
  var STAGES = [
    { x: 60, w: 420, label: '預訓練：大量跨機器人資料', stroke: C.mute, fill: BOX, ink: C.soft },
    { x: 524, w: 140, label: '微調：你的示範', stroke: C.green, fill: GRN_F, ink: C.green },
    { x: 708, w: 132, label: '部署', stroke: C.yellow, fill: YEL_F, ink: C.yellow }
  ];
  STAGES.forEach(function (b, k) {
    b.r = box(g5, b.x, SY, b.w, SH, b.stroke, b.fill, 8);
    b.t = tint(T(g5, b.x + b.w / 2, SY + SH / 2 + 5, b.label, 'lab', 'middle'), b.ink);
    if (k > 0) b.a = DD.arrow(svg, g5, STAGES[k - 1].x + STAGES[k - 1].w + 6, SY + SH / 2, b.x - 7, SY + SH / 2, C.soft, 2);
  });
  function drawStages(t) {
    STAGES.forEach(function (b, k) {
      var a = seg(t, k * 0.3, k * 0.3 + 0.34);
      b.r.setAttribute('width', (b.w * a).toFixed(1)); op(b.r, a > 0 ? 1 : 0);
      op(b.t, seg(t, k * 0.3 + 0.22, k * 0.3 + 0.4));
      if (b.a) op(b.a, seg(t, k * 0.3 - 0.1, k * 0.3 + 0.02));
    });
  }

  /* ---------- steps ---------- */
  var dy = 68, off = 30;
  function setDy(v) { dy = v; gD.setAttribute('transform', 'translate(0,' + v.toFixed(1) + ')'); }
  function setOff(v) { off = v; gIn12.setAttribute('transform', 'translate(0,' + v.toFixed(1) + ')'); }
  setDy(dy); setOff(off);
  /* everything that does not animate in step k (0-based); the animations below only fade things in */
  function base(k) {
    var open = k >= 2, target = k === 4 ? 26 : 68, from = dy, offTo = k === 0 ? 30 : 0, offFrom = off;
    show(gState, k >= 1); op(gState, 1);
    show(gBub, k === 0); op(gBub, 1);
    show(gChunk, k === 1); op(gChunk, 1); cells2.forEach(function (c) { op(c, 1); });
    show(gVLA, open); op(gVLA, 1);
    show(gA, open); op(gA, k === 3 ? 0.3 : 1); tok.forEach(function (c) { op(c, 1); }); op(aIn, 1); op(gAout, 1);
    show(gB, k >= 3); op(gB, 1); op(gBin, 1); op(gHead, 1); op(gBout, 1);
    show(g5, k === 4); drawStages(1);
    tName.textContent = k === 1 ? 'VLA' : 'VLM';
    tSub.textContent = k === 1 ? 'VLM ＋ 機器人資料訓練' : '（視覺語言模型）';
    if (from !== target) st.anim(700, function (t) { setDy(DD.lerp(from, target, t)); });
    if (offFrom !== offTo) st.anim(500, function (t) { setOff(DD.lerp(offFrom, offTo, t)); });
  }
  st.stepper([
    { say: 'VLM 讀過大量網路圖文：輸入影像和文字，輸出文字。它認得物體、看得懂指令，但不會動手。', enter: function () {
      base(0); st.anim(900, function (t) { op(gBub, seg(t, 0.25, 1)); });
    } },
    { say: 'VLA 是在 VLM 上再用機器人資料訓練，讓輸出變成動作。有些模型還會多輸入機器人自己的狀態。', enter: function () {
      base(1);
      st.anim(1500, function (t) {
        op(gState, seg(t, 0, 0.35));
        op(gChunk, seg(t, 0.3, 0.5));
        cells2.forEach(function (c, k) { op(c, seg(t, 0.45 + k * 0.06, 0.55 + k * 0.06)); });
      });
    } },
    { say: '輸出動作有兩種接法。第一種：把動作當成 token，像文字一樣寫出來。', enter: function () {
      base(2);
      st.anim(2400, function (t) {
        op(gVLA, seg(t, 0, 0.15));
        op(aIn, seg(t, 0.1, 0.2));
        tok.forEach(function (c, k) { op(c, seg(t, 0.2 + k * 0.085, 0.26 + k * 0.085)); });   /* one token at a time */
        op(gAout, seg(t, 0.84, 1));
      });
    } },
    { say: '第二種：在 VLM 旁邊接一個動作頭，用 flow matching 一次產生整段動作。', enter: function () {
      base(3);
      st.anim(1600, function (t) {
        op(gA, DD.lerp(1, 0.3, seg(t, 0, 0.25)));
        op(gBin, seg(t, 0.15, 0.4)); op(gHead, seg(t, 0.35, 0.6));
        op(gBout, seg(t, 0.7, 0.95));                                                           /* the whole chunk at once */
      });
    } },
    { say: '使用方式：拿別人預訓練好的 VLA，用自己機器人的少量示範微調，不必從零開始。', enter: function () {
      base(4); drawStages(0);
      st.anim(2000, function (t) { drawStages(seg(t, 0.2, 1)); });
    } }
  ]);
});
