/* where: from a scan to "places a suction mount can go" (W4). Front elevation of a kitchen wall, all 示意.
 * Robot shoulder S = (65, 380), reach radius 800 px: the wall outside that circle (top-right corner) is the
 * unreachable high area. Mountable = wall + window glass, minus range hood (not flat), the narrow wall strip between
 * the upper cabinets (too small), the curtain (soft) and the unreachable corner. Step 4 candidates: seeded rejection
 * sampling on the mountable area, density 0.12 + exp(−d² / 2·110²) around the cutting board. */
DD.register('where', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var CEIL = 56, CT = 355, FL = 440, WL = 20, WR = 880, SX = 65, SY = 380, RR = 800;
  var WOOD = '#c79a5c';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function halo(t) { t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', C.bg); t.setAttribute('stroke-width', 4); t.setAttribute('stroke-linejoin', 'round'); return t; }
  function reachX(y) { var dy = SY - y; return SX + Math.sqrt(RR * RR - dy * dy); }

  /* ---------- shapes ---------- */
  var HOOD_D = 'M145,190 L145,180 Q150,130 192,112 L192,' + CEIL + ' L248,' + CEIL + ' L248,112 Q290,130 295,180 L295,190 Z';
  var CUR_D = 'M614,86 L662,86 L662,246 Q656,252 650,246 Q644,240 638,248 Q632,254 626,246 Q620,240 614,248 Z';
  var HIGH_PTS = (function () { var p = [], y; for (y = CEIL; y <= CT; y += 4) p.push(Math.min(WR, reachX(y)).toFixed(1) + ',' + y); p.push(WR + ',' + CT, WR + ',' + CEIL); return p.join(' '); })();
  var ARC_D = (function () { var d = '', y; for (y = CEIL; y <= FL; y += 4) d += (y > CEIL ? ' L' : 'M') + reachX(y).toFixed(1) + ',' + y; return d; })();

  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var hatch = s('pattern', { id: 'w4-hatch', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  s('rect', { width: 8, height: 8, fill: 'rgba(252,98,85,0.10)' }, hatch);
  s('line', { x1: 0, y1: 0, x2: 0, y2: 8, stroke: C.red, 'stroke-width': 2.2, opacity: 0.75 }, hatch);
  var mask = s('mask', { id: 'w4-ok', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 900, height: 470 }, defs);
  rect(mask, WL, CEIL, WR - WL, CT - CEIL, '#fff');
  s('path', { d: HOOD_D, fill: '#000' }, mask);
  rect(mask, 310, CEIL, 300, 128, '#000');
  rect(mask, 610, 80, 56, 176, '#000');
  s('polygon', { points: HIGH_PTS, fill: '#000' }, mask);
  var soft = s('filter', { id: 'w4-soft', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  s('feGaussianBlur', { stdDeviation: 2.2 }, soft);
  var lite = s('radialGradient', { id: 'w4-lite', cx: 728, cy: 140, r: 620, gradientUnits: 'userSpaceOnUse' }, defs);
  s('stop', { offset: 0, 'stop-color': '#fff4d6', 'stop-opacity': 0.30 }, lite);
  s('stop', { offset: 0.55, 'stop-color': '#fff4d6', 'stop-opacity': 0.06 }, lite);
  s('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': 0.35 }, lite);
  var MESH = s('clipPath', { id: 'w4-crop', clipPathUnits: 'userSpaceOnUse' }, defs);
  rect(MESH, WL, 46, WR - WL, 398);

  /* ---------- scene: mode 'real' (main), 'sem' (semantic map look), 'rad' (rendered look) ---------- */
  function drawScene(g, mode) {
    var sem = mode === 'sem', o = {};
    var P = sem ? {
      wall: 'rgba(139,148,158,0.38)', tile: 'rgba(139,148,158,0.38)', tileLine: 'none', glass: 'rgba(88,196,221,0.6)', frame: C.blue,
      cab: 'rgba(255,166,87,0.5)', cabS: C.orange, hood: 'rgba(110,118,129,0.55)', hoodS: C.mute, cur: 'rgba(185,163,255,0.65)', curS: C.purple,
      counter: 'rgba(110,118,129,0.45)', base: 'rgba(110,118,129,0.3)', obj: 'rgba(110,118,129,0.6)'
    } : {
      wall: '#1f2630', tile: '#27303c', tileLine: '#343f4e', glass: 'rgba(88,196,221,0.20)', frame: C.soft,
      cab: '#2c2924', cabS: 'rgba(255,166,87,0.75)', hood: '#2e353e', hoodS: C.soft, cur: 'rgba(185,163,255,0.32)', curS: C.purple,
      counter: '#565d67', base: '#222831', obj: null
    };
    rect(g, WL, CEIL, WR - WL, CT - CEIL, P.wall);
    DD.line(g, WL, CEIL, WR, CEIL, C.line, 2);
    /* tile backsplash */
    o.tile = rect(g, 140, 196, WR - 140, CT - 196, P.tile);
    if (!sem) {
      for (var ty = 196 + 26; ty < CT; ty += 26) DD.line(g, 140, ty, WR, ty, P.tileLine, 1);
      for (var r = 0, ty2 = 196; ty2 < CT; ty2 += 26, r++) for (var tx = 140 + (r % 2 ? 26 : 0); tx < WR; tx += 52) DD.line(g, tx, ty2, tx, Math.min(CT, ty2 + 26), P.tileLine, 1);
    }
    /* window */
    o.win = s('g', {}, g);
    rect(o.win, 668, 92, 120, 94, P.glass, P.frame, 3, 2);
    DD.line(o.win, 728, 92, 728, 186, P.frame, 2.5); DD.line(o.win, 668, 139, 788, 139, P.frame, 2.5);
    if (!sem) { DD.line(o.win, 680, 128, 698, 104, 'rgba(255,255,255,0.35)', 2); DD.line(o.win, 742, 176, 764, 150, 'rgba(255,255,255,0.25)', 2); }
    rect(o.win, 662, 186, 132, 6, sem ? P.obj : '#3a4350');
    /* upper cabinets + rail */
    o.cab = s('g', {}, g);
    [[310, 130], [466, 130]].forEach(function (c) {
      rect(o.cab, c[0], CEIL, c[1], 120, P.cab, P.cabS, 1.6, 2);
      if (!sem) { DD.line(o.cab, c[0] + c[1] / 2, CEIL + 6, c[0] + c[1] / 2, CEIL + 114, P.cabS, 1.2); DD.line(o.cab, c[0] + c[1] / 2 - 9, 160, c[0] + c[1] / 2 - 9, 168, C.soft, 2.5); DD.line(o.cab, c[0] + c[1] / 2 + 9, 160, c[0] + c[1] / 2 + 9, 168, C.soft, 2.5); }
    });
    rect(o.cab, 306, 176, 294, 8, sem ? P.cab : '#3a3630', P.cabS, 1.2, 2);
    /* hood */
    o.hood = s('g', {}, g);
    s('path', { d: HOOD_D, fill: P.hood, stroke: P.hoodS, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, o.hood);
    if (!sem) { s('path', { d: 'M160,176 Q166,138 198,124', fill: 'none', stroke: 'rgba(255,255,255,0.22)', 'stroke-width': 3, 'stroke-linecap': 'round' }, o.hood); DD.line(o.hood, 150, 186, 290, 186, C.mute, 1.2); }
    /* curtain */
    o.cur = s('g', {}, g);
    DD.line(o.cur, 606, 84, 800, 84, sem ? P.obj : C.mute, 3);
    s('path', { d: CUR_D, fill: P.cur, stroke: P.curS, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, o.cur);
    if (!sem) [626, 638, 650].forEach(function (x) { s('path', { d: 'M' + x + ',90 Q' + (x - 3) + ',170 ' + x + ',240', fill: 'none', stroke: C.purple, 'stroke-width': 1, opacity: 0.6 }, o.cur); });
    /* counter */
    rect(g, 140, CT + 8, WR - 140, FL - CT - 8, P.base, sem ? 'none' : C.line, 1.2);
    if (!sem) for (var dx = 140; dx < WR; dx += 123) { rect(g, dx + 6, CT + 16, 111, FL - CT - 22, 'none', C.line, 1.2, 3); DD.line(g, dx + 52, CT + 30, dx + 70, CT + 30, C.mute, 2.5); }
    rect(g, 136, CT, WR - 132, 8, P.counter, 'none', 0, 2);
    DD.line(g, 0, FL, 900, FL, C.line, 2);
    /* stove + pot, cutting board */
    o.fg = s('g', {}, g);
    rect(o.fg, 160, CT - 5, 120, 5, sem ? P.obj : '#15191f', 'none', 0, 1);
    rect(o.fg, 192, 318, 56, 32, sem ? P.obj : '#3b4552', sem ? 'none' : C.soft, 1.6, 4);
    if (!sem) { DD.line(o.fg, 180, 326, 192, 326, C.soft, 3); DD.line(o.fg, 248, 326, 260, 326, C.soft, 3); rect(o.fg, 188, 312, 64, 7, '#4a5563', C.soft, 1.4, 3); }
    o.board = s('g', {}, o.fg);
    s('polygon', { points: '426,' + CT + ' 534,' + CT + ' 524,341 436,341', fill: sem ? P.obj : WOOD, stroke: sem ? 'none' : '#e3b877', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, o.board);
    if (!sem) {
      rect(o.board, 452, 331, 34, 11, C.orange, 'none', 0, 5);
      s('circle', { cx: 494, cy: 338, r: 4, fill: C.orange }, o.board);
      s('circle', { cx: 504, cy: 339, r: 3.5, fill: C.orange }, o.board);
      s('path', { d: 'M508,341 L530,330 L533,333 L512,343 Z', fill: '#b8c3cf' }, o.board);
    }
    return o;
  }

  /* ---------- main scene ---------- */
  var gScene = s('g', {}, svg);
  var Z = drawScene(gScene, 'real');
  /* fail overlays (step 3), green mountable area (steps 3-4) */
  var gGreen = s('g', {}, svg);
  rect(gGreen, WL, CEIL, WR - WL, CT - CEIL, 'rgba(131,193,103,0.30)').setAttribute('mask', 'url(#w4-ok)');
  var fails = [
    s('path', { d: HOOD_D, fill: 'url(#w4-hatch)', stroke: C.red, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, svg),
    rect(svg, 440, CEIL, 26, 120, 'url(#w4-hatch)', C.red, 1.6),
    s('path', { d: CUR_D, fill: 'url(#w4-hatch)', stroke: C.red, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, svg),
    s('polygon', { points: HIGH_PTS, fill: 'url(#w4-hatch)', stroke: 'none' }, svg)
  ];
  fails[1].setAttribute('stroke-dasharray', '5 4');
  var gArc = s('g', {}, svg);
  s('path', { d: ARC_D, fill: 'none', stroke: C.soft, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, gArc);
  /* foreground: pot and board again above the overlays, then the robot */
  var gFg = s('g', {}, svg);
  gFg.appendChild(Z.fg);
  function tag(x, y, str, col, bg) {
    var g = s('g', {}, svg), w = str.length * 15 + 14;
    rect(g, x - w / 2, y - 16, w, 23, bg || 'rgba(22,27,34,0.92)', col, 1.3, 6);
    tint(T(g, x, y, str, 'lab', 'middle'), col);
    return g;
  }
  var failTags = [tag(220, 165, '不平', C.red), tag(453, 128, '太小', C.red), tag(638, 176, '軟的', C.red), tag(840, 82, '搆不到', C.red)];
  var okTags = [tag(330, 248, '可吸區', C.green), tag(728, 145, '可吸區', C.green)];
  var tBoard = T(svg, 480, 412, '砧板', 'sm', 'middle');

  /* robot (always on top of the scene) */
  var gBot = s('g', {}, svg), ARM = '#9fb3c8';
  rect(gBot, 18, 412, 94, 24, '#2b3442', ARM, 1.6, 8);
  s('circle', { cx: 38, cy: 438, r: 6, fill: '#161b22', stroke: ARM, 'stroke-width': 1.5 }, gBot);
  s('circle', { cx: 92, cy: 438, r: 6, fill: '#161b22', stroke: ARM, 'stroke-width': 1.5 }, gBot);
  rect(gBot, 54, SY, 22, 32, '#2b3442', ARM, 1.6, 3);
  function link(x1, y1, x2, y2, w) { DD.line(gBot, x1, y1, x2, y2, ARM, w); DD.line(gBot, x1, y1, x2, y2, '#2b3442', w - 5); }
  link(SX, SY, 112, 300, 17); link(112, 300, 150, 322, 14);
  s('circle', { cx: SX, cy: SY, r: 11, fill: '#2b3442', stroke: ARM, 'stroke-width': 2 }, gBot);
  s('circle', { cx: 112, cy: 300, r: 9, fill: '#2b3442', stroke: ARM, 'stroke-width': 2 }, gBot);
  DD.line(gBot, 152, 323, 166, 316, ARM, 3.5); DD.line(gBot, 152, 323, 164, 332, ARM, 3.5);
  rect(gBot, 138, 301, 15, 10, C.bg, C.blue, 1.6, 2);

  /* legend row */
  DD.line(svg, 20, 458, 48, 458, C.soft, 1.6, '7 5');
  T(svg, 54, 462, '手臂搆得到的範圍', 'sm', 'start');
  T(svg, 890, 462, '廚房牆面正視圖（示意）', 'sm', 'end');
  var tTitle = T(svg, 20, 34, '', 'hd', 'start');

  /* ---------- step 1: scan ---------- */
  var gScan = s('g', {}, svg);
  var CAMS = [[146, 306], [212, 240], [300, 190], [404, 158], [512, 148], [620, 160], [714, 198], [784, 252], [816, 318]];   /* [0] = wrist camera */
  function catmull(pts) {
    var d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0] + ',' + p2[1];
    }
    return d;
  }
  var gFoot = s('g', {}, gScan);
  var scanPath = s('path', { d: catmull(CAMS), fill: 'none', stroke: C.blue, 'stroke-width': 2, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round' }, gScan);
  var foots = CAMS.slice(1).map(function (c) { return rect(gFoot, c[0] - 80, c[1] - 52, 160, 104, 'rgba(88,196,221,0.07)', 'rgba(88,196,221,0.25)', 1, 6); });
  var cams = CAMS.slice(1).map(function (c) {
    var g = s('g', { transform: 'translate(' + c[0] + ',' + c[1] + ')' }, gScan);
    rect(g, -12, -8, 24, 16, '#0d1117', C.blue, 1.8, 3);
    rect(g, -5, -12, 10, 4, C.blue, 'none', 0, 1);
    s('circle', { cx: 0, cy: 0, r: 4.5, fill: 'none', stroke: C.blue, 'stroke-width': 1.8 }, g);
    return g;
  });
  var gFid = s('g', {}, gScan);
  (function () {
    var r = rng(7), x0 = 702, y0 = 315, k = 9;
    rect(gFid, x0 - 3, y0 - 3, 4 * k + 6, 4 * k + 6, '#e6edf3', 'none', 0, 2);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) if (i === 0 || j === 0 || i === 3 || j === 3 || r() < 0.5) rect(gFid, x0 + i * k, y0 + j * k, k, k, '#0d1117');
    T(gFid, 720, 412, '標記板', 'sm', 'middle');
  })();
  T(gScan, 170, 34, '藍色虛線：掃描時相機走過的路', 'sm', 'start');

  /* ---------- step 2: two maps ---------- */
  var gMaps = s('g', {}, svg);
  rect(gMaps, 0, 0, 900, 470, 'rgba(13,17,23,0.9)');
  var K = 390 / 860, MH = 395 * K;
  function panel(x, y, title, mode) {
    var g = s('g', {}, gMaps);
    rect(g, x, y, 410, 300, '#1c2330', mode === 'sem' ? C.teal : C.yellow, 1.5, 10);
    tint(T(g, x + 14, y + 28, title, 'hd', 'start'), mode === 'sem' ? C.teal : C.yellow);
    var m = s('g', { transform: 'translate(' + (x + 10) + ',' + (y + 42) + ') scale(' + K.toFixed(4) + ') translate(-20,-50)' }, g);
    var inner = s('g', { 'clip-path': 'url(#w4-crop)' }, m);
    if (mode === 'rad') {
      var blur = s('g', { filter: 'url(#w4-soft)' }, inner);
      drawScene(blur, 'real');
      rect(inner, WL, 46, WR - WL, 398, 'url(#w4-lite)');
    } else {
      drawScene(inner, 'sem');
      var mesh = s('g', { opacity: 0.45 }, inner), gx, gy;
      for (gy = 50; gy <= 446; gy += 36) DD.line(mesh, WL, gy, WR, gy, '#c9d1d9', 1.4);
      for (gx = WL; gx <= WR; gx += 36) DD.line(mesh, gx, 50, gx, 446, '#c9d1d9', 1.4);
      for (gx = WL - 396; gx <= WR; gx += 36) DD.line(mesh, gx, 446, gx + 396, 50, '#c9d1d9', 1.1);
    }
    rect(g, x + 10, y + 42, 390, MH, 'none', C.line, 1, 2);
    return g;
  }
  var pSem = panel(30, 72, 'Kimera：哪裡能吸', 'sem');
  var pRad = panel(460, 72, 'SVRaster：會看到什麼', 'rad');
  [['牆', 'rgba(139,148,158,0.6)'], ['玻璃', C.blue], ['窗簾', C.purple], ['櫃子', C.orange]].forEach(function (c, i) {
    var x = 46 + i * 92;
    rect(pSem, x, 340, 14, 14, c[1], 'none', 0, 3);
    T(pSem, x + 22, 352, c[0], 'lab', 'start');
  });
  T(pSem, 44, 314, '幾何＋語意標籤（3D 地圖）', 'sm', 'start');
  T(pRad, 474, 314, '從掃描照片學出來，', 'sm', 'start');
  T(pRad, 474, 334, '可從候選位置合成預覽畫面', 'sm', 'start');
  T(gMaps, 450, 410, '同一次掃描，做成兩張圖（本站示意）', 'lab', 'middle');

  /* ---------- step 3: filters ---------- */
  var gChips = s('g', {}, svg);
  var chipX = 170;
  var chips = ['平', '大', '硬、適合吸', '搆得到'].map(function (str, i) {
    var w = str.length * 15 + 26, x = chipX, g = s('g', {}, gChips);
    chipX += w + 8;
    var b = rect(g, x, 14, w, 28, '#1c2330', C.line, 1.4, 14);
    var t = T(g, x + w / 2, 33, str, 'lab', 'middle');
    return { b: b, t: t, g: g };
  });
  function chip(i, on) { var c = chips[i]; c.b.setAttribute('fill', on ? '#12384a' : '#1c2330'); c.b.setAttribute('stroke', on ? C.blue : C.line); tint(c.t, on ? C.ink : C.mute); }

  /* ---------- step 4: VLM + candidates ---------- */
  var gVlm = s('g', {}, svg);
  rect(gVlm, 500, 10, 250, 32, '#1c2330', C.yellow, 1.5, 10);
  s('path', { d: 'M560,42 L552,56 L576,42', fill: '#1c2330', stroke: C.yellow, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gVlm);
  DD.line(gVlm, 561, 41.5, 575, 41.5, '#1c2330', 3);
  T(gVlm, 625, 32, 'VLM：切菜 → 砧板', 'lab', 'middle');
  var gRingB = s('ellipse', { cx: 480, cy: 340, rx: 68, ry: 24, fill: 'none', stroke: C.yellow, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, svg);
  var gDots = s('g', {}, svg);
  var DOTS = (function () {
    var r = rng(42), out = [], n = 0;
    function ok(x, y) {
      if (x < WL + 6 || x > WR - 6 || y < CEIL + 6 || y > CT - 6) return false;
      if (x > reachX(y) - 6) return false;
      if (x > 139 && x < 301 && y < 196) return false;                 /* hood */
      if (x > 304 && x < 610 && y < 190) return false;                 /* cabinets, strip, rail */
      if (x > 606 && x < 670 && y < 256) return false;                 /* curtain */
      if (x < 175 && y > 285) return false;                            /* behind the robot arm */
      if (x > 172 && x < 268 && y > 300) return false;                 /* stove + pot */
      if (x > 414 && x < 546 && y > 318) return false;                 /* cutting board + vegetables */
      return true;
    }
    while (out.length < 72 && n < 20000) {
      n++;
      var x = WL + r() * (WR - WL), y = CEIL + r() * (CT - CEIL);
      if (!ok(x, y)) continue;
      var d2 = (x - 480) * (x - 480) + (y - 345) * (y - 345);
      if (r() > 0.12 + Math.exp(-d2 / (2 * 110 * 110))) continue;
      out.push([x, y]);
    }
    return out;
  })();
  var dotEls = DOTS.map(function (p) { return s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 4, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.2 }, gDots); });
  var tDots = T(svg, 170, 34, '黃點：候選位置（越靠近砧板越密）', 'sm', 'start');
  svg.appendChild(gBot);
  svg.appendChild(gMaps);

  /* ---------- steps ---------- */
  function base(k) {
    tTitle.textContent = ['① 掃描', '② 兩張圖', '③ 四道篩選', '④ 問 VLM'][k];
    show(gScan, k === 0); op(gScan, 1);
    cams.forEach(function (c) { op(c, 1); }); foots.forEach(function (f) { op(f, 1); });
    show(gMaps, k === 1); op(gMaps, 1);
    show(gChips, k === 2);
    show(tBoard, k !== 1);
    chips.forEach(function (c, i) { chip(i, k === 2); });
    fails.forEach(function (f) { show(f, k >= 2); op(f, k === 3 ? 0.55 : 1); });
    failTags.forEach(function (f) { show(f, k >= 2); op(f, k === 3 ? 0.55 : 1); });
    [Z.hood, Z.cur].forEach(function (e) { op(e, k >= 2 ? 0.45 : 1); });
    show(gGreen, k >= 2); op(gGreen, 1);
    okTags.forEach(function (f) { show(f, k === 2); op(f, 1); });
    show(gVlm, k === 3); op(gVlm, 1);
    show(gRingB, k === 3); op(gRingB, 1);
    show(gDots, k === 3); dotEls.forEach(function (e) { op(e, 1); });
    show(tDots, k === 3); op(tDots, 1);
  }
  st.stepper([
    { say: '第一步是掃描環境。可以讓機器人用手腕上的深度相機繞一圈，相機位置直接由手臂關節算出；也可以由人拿手機或感測器平台拍一圈，再用 COLMAP 離線重建，用標記板對齊到機器人座標。', enter: function () {
      base(0);
      cams.forEach(function (c) { op(c, 0); }); foots.forEach(function (f) { op(f, 0); });
      st.anim(3600, function (t) {
        cams.forEach(function (c, i) { var a = seg(t, i / 8 * 0.9, i / 8 * 0.9 + 0.1); op(c, a); op(foots[i], a); });
      });
    } },
    { say: '掃描結果做成兩張圖：一張 3D 語意地圖（Kimera），回答「哪裡可以吸」；一張輻射場（SVRaster），從候選位置合成預覽畫面，回答「從那裡看出去大概會看到什麼」。', enter: function () {
      base(1); op(gMaps, 0); op(pSem, 0); op(pRad, 0);
      st.anim(1800, function (t) { op(gMaps, seg(t, 0, 0.3)); op(pSem, seg(t, 0.15, 0.55)); op(pRad, seg(t, 0.5, 0.9)); });
    } },
    { say: '從地圖挑可以吸的地方，要同時過四關：夠平、面積夠大、判斷為堅硬不易變形且適合吸附的表面（牆和玻璃可以，窗簾不行），而且機器人搆得到。', enter: function () {
      base(2);
      fails.forEach(function (f) { op(f, 0); }); failTags.forEach(function (f) { op(f, 0); }); okTags.forEach(function (f) { op(f, 0); });
      [Z.hood, Z.cur].forEach(function (e) { op(e, 1); }); op(gGreen, 0);
      chips.forEach(function (c, i) { chip(i, false); });
      st.anim(6400, function (t) {
        for (var i = 0; i < 4; i++) {
          var a = seg(t, i * 0.2, i * 0.2 + 0.06), b = seg(t, i * 0.2 + 0.05, i * 0.2 + 0.16);
          chip(i, a > 0.5);
          op(fails[i], b); op(failTags[i], b);
          if (i === 0) op(Z.hood, 1 - 0.55 * b);
          if (i === 2) op(Z.cur, 1 - 0.55 * b);
        }
        var g = seg(t, 0.82, 0.97);
        op(gGreen, g); okTags.forEach(function (f) { op(f, g); });
      });
    } },
    { say: '再問視覺語言模型：這個任務要看哪些東西？例如切菜就是砧板。候選位置會多撒在砧板附近的可吸區上。', enter: function () {
      base(3);
      op(gVlm, 0); op(gRingB, 0); op(tDots, 0);
      dotEls.forEach(function (e) { op(e, 0); });
      st.anim(3600, function (t) {
        op(gVlm, seg(t, 0, 0.15)); op(gRingB, seg(t, 0.1, 0.25)); op(tDots, seg(t, 0.25, 0.35));
        dotEls.forEach(function (e, i) { op(e, seg(t, 0.25 + 0.65 * i / dotEls.length, 0.3 + 0.65 * i / dotEls.length)); });
      });
    } }
  ]);
});
