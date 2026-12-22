/* gap: why the wrist camera and a fixed corner camera both miss the pot, and what a perched sensor adds.
 * Floor plan is illustrative (示意): counter + stove + pot on the top wall, a wall cabinet between it and the
 * top-right corner camera, laundry table bottom right. The cabinet shadow is computed from the corner camera
 * position and the cabinet's lower-left corner, so it really is the region that camera cannot see. */
DD.register('gap', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var X0 = 30, Y0 = 20, X1 = 870, Y1 = 372;
  var POT = [247, 57], STOVE = { x: 247, y: 196, h: -90 }, TABLE = { x: 715, y: 192, h: 90 };
  var CAM = [864, 26], CAB = { x: 470, y: Y0, w: 70, h: 25 }, PERCH = [318, 27];

  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function halo(el) { DD.set(el, { stroke: '#161b22', 'stroke-width': 5, 'stroke-linejoin': 'round' }); el.style.paintOrder = 'stroke'; return el; }
  function rad(a) { return a * Math.PI / 180; }
  function alerp(a, b, t) { var d = ((b - a) % 360 + 540) % 360 - 180; return a + d * t; }
  function smooth(t) { t = DD.clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function sector(x, y, dir, half, len) {
    var a = rad(dir - half), b = rad(dir + half);
    return 'M' + x.toFixed(1) + ',' + y.toFixed(1) +
      ' L' + (x + len * Math.cos(a)).toFixed(1) + ',' + (y + len * Math.sin(a)).toFixed(1) +
      ' A' + len + ' ' + len + ' 0 0 1 ' + (x + len * Math.cos(b)).toFixed(1) + ',' + (y + len * Math.sin(b)).toFixed(1) + ' Z';
  }
  /* time sequence: fn(seconds); reduced motion jumps to the end */
  function seq(total, fn) {
    if (DD.reduce) { fn(total); return; }
    var stop = st.loop(function (sec) { fn(Math.min(sec, total)); if (sec >= total) stop(); });
  }

  /* ---------- room ---------- */
  var defs = s('defs', {}, svg);
  var cp = s('clipPath', { id: 'dd-gap-room' }, defs);
  s('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0 }, cp);
  s('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: '#1c2330' }, svg);

  /* counter + stove + pot */
  s('rect', { x: 60, y: Y0, width: 280, height: 80, fill: '#262d38', stroke: C.line, 'stroke-width': 1.5 }, svg);
  T(svg, 105, 90, '流理台', 'sm', 'middle');
  s('rect', { x: 150, y: 26, width: 140, height: 68, rx: 5, fill: '#0d1117', stroke: C.dim, 'stroke-width': 1.5 }, svg);
  s('circle', { cx: 184, cy: 55, r: 17, fill: 'none', stroke: C.dim, 'stroke-width': 2 }, svg);
  s('circle', { cx: 184, cy: 55, r: 9, fill: 'none', stroke: C.dim, 'stroke-width': 1.5 }, svg);
  [176, 192].forEach(function (x) { s('circle', { cx: x, cy: 85, r: 3.5, fill: C.dim }, svg); });
  var gPot = s('g', { transform: 'translate(' + POT[0] + ',' + POT[1] + ')' }, svg);
  s('rect', { x: -33, y: -3.5, width: 66, height: 7, rx: 3, fill: C.soft }, gPot);
  var potRim = s('circle', { r: 23, fill: '#2d333b', stroke: C.soft, 'stroke-width': 3 }, gPot);
  var water = s('circle', { r: 17, fill: C.blue, opacity: 0.4 }, gPot);
  var bubbles = [[-7, -5], [6, -8], [8, 5], [-5, 8], [0, 0], [-10, 3]].map(function (b) {
    return s('circle', { cx: b[0], cy: b[1], r: 3, fill: 'none', stroke: '#fff', 'stroke-width': 1.5, opacity: 0 }, gPot);
  });
  var potRing = s('circle', { cx: POT[0], cy: POT[1], r: 30, fill: 'none', stroke: C.red, 'stroke-width': 2.5, opacity: 0 }, svg);
  T(svg, POT[0], 120, '鍋子', 'lab', 'middle');

  /* wall cabinet */
  s('rect', { x: CAB.x, y: CAB.y, width: CAB.w, height: CAB.h, fill: '#2f3742', stroke: C.soft, 'stroke-width': 1.5 }, svg);
  DD.line(svg, CAB.x + CAB.w / 2, CAB.y + 2, CAB.x + CAB.w / 2, CAB.y + CAB.h - 2, C.dim, 1.2);
  T(svg, CAB.x + CAB.w / 2, 64, '吊櫃', 'sm', 'middle');

  /* laundry table with folded clothes */
  s('rect', { x: 610, y: 262, width: 210, height: 84, rx: 4, fill: '#3a3128', stroke: '#7a6650', 'stroke-width': 1.5 }, svg);
  [[634, 280, 50, 40, '#5cd0b3'], [698, 278, 52, 44, '#b9a3ff'], [764, 282, 40, 36, '#ffa657']].forEach(function (c) {
    s('rect', { x: c[0], y: c[1], width: c[2], height: c[3], rx: 3, fill: c[4], opacity: 0.55 }, svg);
    DD.line(svg, c[0] + 4, c[1] + c[3] / 2, c[0] + c[2] - 4, c[1] + c[3] / 2, '#1c2330', 1.5);
  });
  T(svg, 715, 362, '摺衣服的桌子', 'sm', 'middle');

  /* ---------- cones of view (clipped to the room) ---------- */
  var gCones = s('g', { 'clip-path': 'url(#dd-gap-room)' }, svg);
  var gFixed = s('g', {}, gCones);
  s('path', { d: sector(CAM[0], CAM[1], 135, 45, 1100), fill: C.purple, opacity: 0.13 }, gFixed);
  /* cabinet shadow as seen from the top-right corner camera: the ray through the cabinet's lower-right corner is the edge */
  (function () {
    var cx = CAB.x + CAB.w, cy = CAB.y + CAB.h, k = (cx - X0) / (CAM[0] - cx), fy = cy + (cy - CAM[1]) * k;
    s('path', { d: 'M' + cx + ',' + cy + ' L' + X0 + ',' + fy.toFixed(1) + ' L' + X0 + ',' + Y0 + ' L' + CAB.x + ',' + Y0 + ' L' + CAB.x + ',' + cy + ' Z',
      fill: '#06080b', opacity: 0.72 }, gFixed);
    DD.line(gFixed, cx, cy, X0, fy, C.mute, 1, '4 4');
    tint(T(gFixed, 40, 42, '死角', 'sm'), C.soft);
  })();
  var perchCone = s('path', { d: sector(PERCH[0], PERCH[1], 157, 17, 118), fill: C.yellow, opacity: 0.22, stroke: C.yellow, 'stroke-width': 1, 'stroke-opacity': 0.6 }, gCones);
  var wristCone = s('path', { d: '', fill: C.blue, opacity: 0.17, stroke: C.blue, 'stroke-width': 1, 'stroke-opacity': 0.6 }, gCones);

  /* fixed camera in the top-right corner */
  var gCam = s('g', {}, svg);
  s('rect', { x: CAM[0] - 16, y: CAM[1] - 4, width: 16, height: 11, rx: 2, fill: C.purple }, gCam);
  tint(T(gCam, 852, 58, '固定相機', 'lab', 'end'), C.purple);

  /* walls */
  s('rect', { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, fill: 'none', stroke: C.mute, 'stroke-width': 5 }, svg);

  /* signal line, perched sensor */
  var signal = DD.line(svg, PERCH[0], PERCH[1], TABLE.x, TABLE.y, C.yellow, 2.5, '7 7');
  var gSensor = s('g', {}, svg);
  s('rect', { x: -9, y: -6, width: 18, height: 12, rx: 2, fill: C.yellow }, gSensor);
  s('circle', { cx: -2, cy: 2, r: 3, fill: '#161b22' }, gSensor);
  var perchLab = tint(T(svg, 334, 50, 'SensorPerch', 'lab'), C.yellow);

  /* robot: base + arm + gripper; the wrist camera sits at the arm tip */
  var gRob = s('g', {}, svg), gRot = s('g', {}, gRob);
  s('circle', { r: 24, fill: '#12384a', stroke: C.blue, 'stroke-width': 2.5 }, gRot);
  s('line', { x1: 0, y1: 0, x2: 40, y2: 0, stroke: C.soft, 'stroke-width': 6, 'stroke-linecap': 'round' }, gRot);
  s('path', { d: 'M48,-8 L40,-8 L40,8 L48,8', fill: 'none', stroke: C.soft, 'stroke-width': 3, 'stroke-linecap': 'round' }, gRot);
  s('rect', { x: 30, y: -11, width: 8, height: 6, rx: 1, fill: C.blue }, gRot);
  T(gRob, -28, 36, '機器人', 'sm', 'end');
  var robot = { x: STOVE.x, y: STOVE.y, h: STOVE.h };
  function place(x, y, h) {
    robot.x = x; robot.y = y; robot.h = h;
    gRob.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')');
    gRot.setAttribute('transform', 'rotate(' + h.toFixed(1) + ')');
    var a = rad(h), tx = x + 40 * Math.cos(a), ty = y + 40 * Math.sin(a);
    wristCone.setAttribute('d', sector(tx, ty, h, 30, 150));
  }
  function tip() { var a = rad(robot.h); return [robot.x + 40 * Math.cos(a), robot.y + 40 * Math.sin(a)]; }
  /* walk: turn to travel direction, drive, turn to the goal heading */
  function walk(A, B, t) {
    var dir = Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI;
    var h;
    if (t < 0.2) h = alerp(A.h, dir, smooth(t / 0.2));
    else if (t < 0.8) h = dir;
    else h = alerp(dir, B.h, smooth((t - 0.8) / 0.2));
    var u = smooth((t - 0.2) / 0.6);
    place(DD.lerp(A.x, B.x, u), DD.lerp(A.y, B.y, u), h);
  }

  /* tag under the pot label */
  var tag = halo(T(svg, POT[0], 141, '', 'lab', 'middle'));
  function setTag(str, col) { tag.textContent = str; tint(tag, col); show(tag, !!str); }

  /* legend */
  [[44, C.blue, '手腕相機'], [184, C.purple, '固定相機'], [324, C.yellow, 'SensorPerch']].forEach(function (l) {
    s('path', { d: 'M' + l[0] + ',' + 412 + ' l22,-8 l0,16 z', fill: l[1], opacity: 0.55 }, svg);
    T(svg, l[0] + 30, 417, l[2], 'lab');
  });
  T(svg, 880, 417, '平面圖為示意', 'sm', 'end');

  /* ---------- state ---------- */
  function base(o) {
    show(gFixed, !!o.fixed); show(gCam, !!o.fixed); op(gFixed, 1); op(gCam, 1);
    show(gSensor, !!o.perch); show(perchLab, !!o.perch); show(perchCone, !!o.perch); op(perchCone, 0.22);
    gSensor.setAttribute('transform', 'translate(' + PERCH[0] + ',' + PERCH[1] + ')');
    show(signal, false);
    potCalm();
    setTag('', C.ink);
    var p = o.at || STOVE; place(p.x, p.y, p.h);
  }
  function potCalm() {
    water.setAttribute('fill', C.blue); op(water, 0.4); potRim.setAttribute('stroke', C.soft); op(potRing, 0);
    bubbles.forEach(function (b) { op(b, 0); });
  }
  function boil(sec) {
    var p = 0.5 + 0.5 * Math.sin(sec * 7);
    water.setAttribute('fill', C.red); op(water, 0.45 + 0.25 * p);
    potRim.setAttribute('stroke', C.red);
    op(potRing, 0.3 + 0.6 * p); potRing.setAttribute('r', (28 + 5 * p).toFixed(1));
    bubbles.forEach(function (b, i) {
      var ph = (sec * 1.6 + i * 0.37) % 1;
      b.setAttribute('r', (1.5 + 4 * ph).toFixed(1)); op(b, (1 - ph) * 0.9);
    });
  }

  st.stepper([
    { say: '機器人在爐子前煮水。手腕上的相機看得到鍋子。', enter: function () {
      base({ at: STOVE });
      st.anim(600, function (t) { op(wristCone, 0.17 * t); });
    } },
    { say: '水還沒滾，它走去另一張桌子摺衣服。手腕相機跟著走，鍋子離開了視野。', enter: function () {
      base({ at: STOVE }); op(wristCone, 0.17);
      seq(3.0, function (sec) {
        walk(STOVE, TABLE, DD.clamp(sec / 2.6, 0, 1));
        if (sec >= 2.6) { setTag('看不到', C.red); op(potRing, 0.8); potRing.setAttribute('r', 30); }
      });
    } },
    { say: '如果在牆角裝一台固定相機呢？它看得到整個房間，但鍋子被吊櫃擋住一部分，又離得太遠，看不清鍋緣。', enter: function () {
      base({ at: TABLE, fixed: true }); op(wristCone, 0.17);
      setTag('被擋、太遠（示意）', C.purple);
      st.anim(900, function (t) { op(gFixed, t); op(gCam, t); });
    } },
    { say: 'SensorPerch 的做法：離開前，把一台小感測器吸在鍋子旁邊的牆上，往下看著鍋緣。機器人走了，它還在看。', enter: function () {
      base({ at: STOVE, perch: true }); op(wristCone, 0.17);
      var from = tip();
      seq(4.6, function (sec) {
        var f = smooth(sec / 1.1);
        var x = DD.lerp(from[0], PERCH[0], f), y = DD.lerp(from[1], PERCH[1], f) - 50 * Math.sin(Math.PI * f);
        gSensor.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')');
        op(perchLab, smooth((sec - 1.0) / 0.4));
        op(perchCone, 0.22 * smooth((sec - 1.1) / 0.5));
        walk(STOVE, TABLE, DD.clamp((sec - 1.8) / 2.6, 0, 1));
        if (sec >= 4.4) setTag('還看得到', C.yellow);
      });
    } },
    { say: '鍋子快溢出時，牆上的感測器看到了，機器人就回去關火。論文的多感測器示範就是這樣：偵測到水滾，暫停切菜去關爐子，再回來繼續切。（畫面沿用開場的摺衣服例子；論文實際示範時，機器人是在切菜。）', enter: function () {
      base({ at: TABLE, perch: true }); op(wristCone, 0.17);
      seq(5.2, function (sec) {
        if (sec < 4.4) { boil(sec); setTag('快溢出！', C.red); }
        else { potCalm(); setTag('已關火', C.green); }
        var sig = sec >= 0.8 && sec < 4.4;
        show(signal, sig);
        walk(TABLE, STOVE, DD.clamp((sec - 1.6) / 2.6, 0, 1));
        if (sig) DD.set(signal, { x2: robot.x.toFixed(1), y2: robot.y.toFixed(1), 'stroke-dashoffset': (-sec * 40).toFixed(1) });
      });
    } }
  ]);
});
