/* hw: what is inside the sensor platform (paper's hardware section and platform table).
 * Left: exploded five-layer stack (drawn schematically, 示意). Right: one panel per step.
 * Paper numbers in yellow; the pitch centring (±15°), field-of-view width and the 5.3 W draw are this site's.
 * Roll (40°) is stated only as text: the paper does not say how the roll axis sits relative to the wall. */
DD.register('hw', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var CX = 150;

  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function g(p) { return s('g', {}, p || svg); }
  function rect(p, x, y, w, h, fill, o) {
    var a = { x: x, y: y, width: w, height: h, fill: fill }; for (var k in o || {}) a[k] = o[k];
    return s('rect', a, p);
  }
  function rad(a) { return a * Math.PI / 180; }
  function sector(x, y, dir, half, len) {
    var a = rad(dir - half), b = rad(dir + half);
    return 'M' + x.toFixed(1) + ',' + y.toFixed(1) +
      ' L' + (x + len * Math.cos(a)).toFixed(1) + ',' + (y + len * Math.sin(a)).toFixed(1) +
      ' A' + len + ' ' + len + ' 0 0 1 ' + (x + len * Math.cos(b)).toFixed(1) + ',' + (y + len * Math.sin(b)).toFixed(1) + ' Z';
  }

  /* ---------- left: the stack (local origin = bottom centre of each layer) ---------- */
  T(svg, 24, 34, '拆開看（示意）', 'sm');
  DD.line(svg, 452, 24, 452, 436, C.line, 1);
  var gGuide = g();
  [-70, 70].forEach(function (x) { DD.line(gGuide, CX + x, 104, CX + x, 420, C.dim, 1.2, '3 5'); });

  function drawBattery(p) {
    rect(p, -90, -36, 180, 36, '#2a2f37', { rx: 5, stroke: '#4a5260', 'stroke-width': 1.5 });
    rect(p, -62, -26, 124, 16, '#3b6fb6', { rx: 8 });
    rect(p, 58, -22, 6, 8, '#9aa3ad', { rx: 1.5 });
    [-12, -4, 4, 12].forEach(function (x) { s('circle', { cx: x, cy: -4, r: 2.2, fill: C.orange }, p); });
  }
  function drawPi(p) {
    rect(p, -90, -8, 180, 8, '#2f7d43', { rx: 1.5 });
    rect(p, -44, -17, 26, 9, '#9aa3ad', { rx: 1 });
    rect(p, -10, -14, 18, 6, '#1b1f24');
    rect(p, 14, -13, 10, 5, '#1b1f24');
    rect(p, 46, -22, 18, 14, '#c9d1d9', { rx: 1 });
    rect(p, 68, -22, 20, 14, '#c9d1d9', { rx: 1 });
  }
  function drawTop(p) {
    rect(p, -90, -8, 180, 8, '#8b949e', { rx: 1.5 });
    for (var x = -82; x <= -14; x += 9) rect(p, x, -28, 4, 20, '#6e7681');
    rect(p, 4, -28, 66, 20, '#2a2f37', { rx: 3, stroke: C.dim, 'stroke-width': 1.2 });
    s('circle', { cx: 37, cy: -18, r: 7, fill: 'none', stroke: C.mute, 'stroke-width': 1.5 }, p);
  }
  function drawGimbal(p) {
    rect(p, -54, -8, 108, 8, '#2a2f37', { rx: 2 });
    rect(p, -48, -30, 36, 22, '#33415c', { rx: 3 });
    rect(p, 12, -30, 36, 22, '#33415c', { rx: 3 });
    s('path', { d: 'M-30,-30 L-30,-40 L30,-40 L30,-30', fill: 'none', stroke: C.soft, 'stroke-width': 3, 'stroke-linejoin': 'round' }, p);
    [-30, 30].forEach(function (x) { s('circle', { cx: x, cy: -30, r: 3.5, fill: C.orange }, p); });
  }
  function drawCam(p) {
    rect(p, -85, -30, 170, 30, '#c9cdd3', { rx: 10 });
    rect(p, -74, -24, 148, 18, '#14181d', { rx: 6 });
    [[-52, 5], [-22, 4], [18, 4], [50, 6]].forEach(function (l) { s('circle', { cx: l[0], cy: -15, r: l[1], fill: '#2b3e5a', stroke: '#5a6a85', 'stroke-width': 1 }, p); });
  }
  var LAYERS = [
    { draw: drawBattery, h: 36, open: 420, shut: 420, name: '電池盒', sub: '18650 鋰電池 ×1' },
    { draw: drawPi, h: 22, open: 350, shut: 384, name: 'Raspberry Pi 4B', sub: '小電腦' },
    { draw: drawTop, h: 30, open: 280, shut: 362, name: '頂板', sub: '金屬散熱＋風扇' },
    { draw: drawGimbal, h: 40, open: 210, shut: 332, name: '兩軸雲台', sub: 'MG90S 伺服 ×2' },
    { draw: drawCam, h: 30, open: 134, shut: 292, name: '感測器', sub: 'RealSense D435i' }
  ];
  LAYERS.forEach(function (L) {
    L.g = g(); L.draw(L.g);
    L.lab = g();
    var cy = L.open - L.h / 2;
    DD.line(L.lab, 244, cy, 258, cy, C.dim, 1.2);
    T(L.lab, 266, cy - 2, L.name, 'lab');
    T(L.lab, 266, cy + 15, L.sub, 'sm');
  });
  function explode(t) {
    LAYERS.forEach(function (L) { L.g.setAttribute('transform', 'translate(' + CX + ',' + DD.lerp(L.shut, L.open, t).toFixed(1) + ')'); });
    op(gGuide, t);
  }
  function focus(idx) {
    LAYERS.forEach(function (L, i) { var on = !idx || idx.indexOf(i) >= 0; op(L.g, on ? 1 : 0.35); op(L.lab, on ? 1 : 0.4); });
  }

  /* ---------- right panels ---------- */
  var P = [g(), g(), g(), g(), g()];
  /* step 1: the footprint note */
  (function () {
    var x = 560, y = 170, w = 220, h = 150;
    rect(P[0], x, y, w, h, '#1c2330', { rx: 6, stroke: '#2f7d43', 'stroke-width': 2, 'stroke-dasharray': '7 5' });
    rect(P[0], x + 10, y + 10, w - 20, h - 20, 'rgba(131,193,103,0.10)', { rx: 4 });
    T(P[0], x + w / 2, y + h / 2 - 4, '從上面看', 'sm', 'middle');
    T(P[0], x + w / 2, y + h / 2 + 18, '雲台和散熱頂板都做在 Pi 的面積內', 'lab', 'middle');
    T(P[0], x + w / 2, y + h + 26, '外形尺寸', 'sm', 'middle');
    tint(T(P[0], x + w / 2, y + h + 48, '99 × 66 × 67 mm', 'num', 'middle'), C.yellow);
    op(P[0], 0);
  })();

  /* step 2: gimbal — side view (pitch); roll only as text */
  var defs = s('defs', {}, svg);
  function view(par, y0, y1, title, rangeTxt, id) {
    var cp = s('clipPath', { id: id }, defs); s('rect', { x: 466, y: y0, width: 380, height: y1 - y0 }, cp);
    T(par, 470, y0 - 10, title, 'lab');
    tint(T(par, 880, y0 - 10, rangeTxt, 'num', 'end'), C.yellow);
    var wy0 = y0 + 4, wy1 = y1;
    rect(par, 846, wy0, 16, wy1 - wy0, '#2a313c', { stroke: C.mute, 'stroke-width': 1.2 });
    for (var y = wy0 + 4; y < wy1 - 10; y += 14) DD.line(par, 848, y + 10, 860, y, C.dim, 1);
    var cy = (y0 + y1) / 2 - 6;
    var cone = s('path', { d: '', fill: C.yellow, opacity: 0.2, stroke: C.yellow, 'stroke-width': 1, 'stroke-opacity': 0.7 }, s('g', { 'clip-path': 'url(#' + id + ')' }, par));
    DD.line(par, 760, cy, 498, cy, C.mute, 1.4, '6 6');
    /* platform lying against the wall: stand, battery, Pi, plate, servo */
    rect(par, 828, cy - 22, 18, 44, '#3a3f47', { rx: 3 });
    rect(par, 806, cy - 18, 22, 36, '#2a2f37', { rx: 3, stroke: '#4a5260' });
    rect(par, 801, cy - 18, 5, 36, '#2f7d43');
    rect(par, 794, cy - 18, 7, 36, '#8b949e');
    rect(par, 784, cy - 10, 10, 20, '#33415c', { rx: 2 });
    var head = s('g', {}, par);
    rect(head, 760, cy - 14, 22, 28, '#c9cdd3', { rx: 5 });
    rect(head, 758, cy - 9, 5, 18, '#14181d', { rx: 2 });
    s('circle', { cx: 786, cy: cy, r: 3.5, fill: C.orange }, par);
    var o = { cone: cone, head: head, cy: cy, lens: [760, cy], dir: 180, half: 21, len: 330, set: function (deg) {
      head.setAttribute('transform', 'rotate(' + (-deg) + ' 786 ' + cy + ')');
      var a = rad(180 - deg), lx = 786 + 26 * Math.cos(a), ly = cy + 26 * Math.sin(a);
      o.lens = [lx, ly]; o.dir = 180 - deg;
      cone.setAttribute('d', sector(lx, ly, o.dir, o.half, o.len));
    } };
    return o;
  }
  var VS = view(P[1], 62, 256, '側面看：俯仰（上下擺）', '全程 30°', 'dd-hw-side');
  /* a pot on a table below the sensor */
  rect(P[1], 480, 236, 236, 6, '#3a3128', { rx: 2 });
  rect(P[1], 620, 214, 44, 22, '#2d333b', { rx: 3, stroke: C.soft, 'stroke-width': 2 });
  rect(P[1], 612, 216, 8, 4, C.soft); rect(P[1], 664, 216, 8, 4, C.soft);
  T(P[1], 506, VS.cy - 8, '垂直於牆面', 'sm');
  var potSee = T(P[1], 642, 204, '', 'sm', 'middle');
  rect(P[1], 470, 300, 410, 96, '#1c2330', { rx: 10, stroke: C.line, 'stroke-width': 1.5 });
  T(P[1], 490, 332, '滾轉：', 'lab');
  tint(T(P[1], 540, 332, '全程 40°', 'num'), C.yellow);
  T(P[1], 490, 360, '論文沒有說明滾轉軸和牆面的相對方向，', 'sm');
  T(P[1], 490, 380, '這裡不畫。', 'sm');
  T(P[1], 470, 440, '視野寬度為示意；俯仰角假設置中：±15°', 'sm');
  var pitch = 0;
  function drawGim() {
    VS.set(pitch);
    /* test sample points of the pot against the wedge exactly as drawn (same lens point, direction, half-angle) */
    function inCone(x, y) {
      var dx = x - VS.lens[0], dy = y - VS.lens[1], ang = Math.atan2(dy, dx) * 180 / Math.PI;
      var d = ((ang - VS.dir) % 360 + 540) % 360 - 180;
      return Math.abs(d) <= VS.half && Math.sqrt(dx * dx + dy * dy) <= VS.len;
    }
    var rimIn = 0, rimN = 0, bodyIn = 0, x, y;
    for (x = 620; x <= 664; x += 4) { rimN++; if (inCone(x, 214)) rimIn++; }
    for (x = 620; x <= 664; x += 4) for (y = 214; y <= 236; y += 4) if (inCone(x, y)) bodyIn++;
    var st2 = rimIn === rimN ? ['看清鍋緣', C.green] : (rimIn || bodyIn) ? ['看到部分鍋子', C.yellow] : ['看不到鍋子', C.mute];
    potSee.textContent = st2[0]; tint(potSee, st2[1]);
  }

  /* step 3: data flow */
  function box(par, x, y, w, h, a, b, col) {
    rect(par, x, y, w, h, '#1c2330', { rx: 8, stroke: col, 'stroke-width': 1.8 });
    T(par, x + w / 2, b ? y + h / 2 - 3 : y + h / 2 + 5, a, 'lab', 'middle');
    if (b) T(par, x + w / 2, y + h / 2 + 16, b, 'sm', 'middle');
  }
  box(P[2], 540, 50, 122, 44, '相機（D435i）', null, C.soft);
  box(P[2], 672, 50, 100, 44, '雲台伺服', null, C.purple);
  box(P[2], 540, 148, 200, 56, 'Raspberry Pi', 'GStreamer 編碼', C.green);
  box(P[2], 540, 330, 200, 56, '工作站', '接收 → 轉成 ROS topic', C.blue);
  DD.arrow(svg, P[2], 600, 96, 600, 144, C.yellow, 2.5);
  DD.arrow(svg, P[2], 600, 206, 600, 326, C.yellow, 2.5);
  var up1 = DD.arrow(svg, P[2], 690, 328, 690, 210, C.purple, 2.2); up1.setAttribute('stroke-dasharray', '6 5');
  var up2 = DD.arrow(svg, P[2], 718, 146, 718, 98, C.purple, 2.2); up2.setAttribute('stroke-dasharray', '6 5');
  T(P[2], 588, 125, '影像', 'sm', 'end');
  tint(T(P[2], 588, 262, 'Wi-Fi', 'lab', 'end'), C.yellow);
  tint(T(P[2], 588, 281, 'UDP', 'lab', 'end'), C.yellow);
  tint(T(P[2], 702, 262, '雲台指令', 'lab'), C.purple);
  tint(T(P[2], 702, 281, '（UDP）', 'lab'), C.purple);
  T(P[2], 728, 125, 'PWM', 'sm');
  T(P[2], 640, 414, 'ROS1、ROS2 都有提供', 'sm', 'middle');
  var dotsImg = [0, 1, 2].map(function () { return rect(P[2], 0, 0, 10, 8, C.yellow, { rx: 1.5 }); });
  var dotsCmd = [0, 1].map(function () { return s('circle', { r: 4, fill: C.purple }, P[2]); });
  function flow(sec) {
    dotsImg.forEach(function (d, k) {
      var u = (sec * 0.45 + k / 3) % 1, y = u < 0.25 ? DD.lerp(98, 144, u / 0.25) : DD.lerp(208, 324, (u - 0.25) / 0.75);
      DD.set(d, { x: 595, y: (y - 4).toFixed(1) });
    });
    dotsCmd.forEach(function (d, k) {
      var u = (sec * 0.4 + k / 2) % 1, y = u < 0.75 ? DD.lerp(326, 212, u / 0.75) : DD.lerp(144, 100, (u - 0.75) / 0.25);
      DD.set(d, { cx: u < 0.75 ? 690 : 718, cy: y.toFixed(1) });
    });
  }

  /* step 4: bill of materials */
  var BOM = [['Raspberry Pi 4B', 60, C.green], ['MG90S 伺服 ×2', 10, C.blue], ['鼓風扇', 4, C.teal], ['電路板', 5, C.purple],
    ['18650 電池', 6, C.orange], ['pogo 接頭', 4, C.red], ['雜項與列印線材', 5, C.mute]];
  T(P[3], 470, 62, '零件費（不含相機）', 'lab');
  tint(T(P[3], 880, 62, '≈ $94', 'num', 'end'), C.yellow);
  var K = 410 / 94, bx = 470, segs = [];
  BOM.forEach(function (b) {
    segs.push({ r: rect(P[3], bx, 78, 0, 36, b[2], { stroke: C.bg, 'stroke-width': 1.5 }), x: bx, w: b[1] * K });
    bx += b[1] * K;
  });
  var piIn = tint(T(P[3], 480, 101, 'Pi 4B 佔 $60', 'lab'), '#0d1117');
  BOM.forEach(function (b, i) {
    var col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4, x = col ? 690 : 470, y = 152 + row * 30;
    rect(P[3], x, y - 11, 12, 12, b[2], { rx: 2 });
    T(P[3], x + 20, y, b[0], 'lab');
    tint(T(P[3], col ? 880 : 662, y, '$' + b[1], 'num', 'end'), C.yellow);
  });
  function chip(par, x, y, w, a, b, bx2) {
    rect(par, x, y, w, 34, '#1c2330', { rx: 17, stroke: C.line, 'stroke-width': 1.5 });
    T(par, x + 16, y + 22, a, 'lab');
    tint(T(par, x + bx2, y + 22, b, 'num'), C.yellow);
  }
  chip(P[3], 470, 290, 196, '平台本體', '201.4 g', 86);
  chip(P[3], 676, 290, 204, '尺寸', '99×66×67 mm', 62);
  chip(P[3], 470, 340, 262, '加上 D435i 相機共', '298.7 g', 168);
  T(P[3], 470, 410, '大約一個手掌大', 'sm');
  function bom(t) {
    segs.forEach(function (sg, i) {
      var tt = DD.clamp(t * 1.6 - i * 0.09, 0, 1);
      sg.r.setAttribute('width', (sg.w * tt).toFixed(1));
    });
    op(piIn, DD.clamp((t - 0.5) / 0.3, 0, 1));
  }

  /* step 5: battery and temperature */
  T(P[4], 470, 52, '電池：一顆 18650，標稱約 3300 mAh', 'lab');
  var HX = 470, HK = 360 / 3.5, tbars = [];
  [['連續串流 D435i（續航）', 2.25, 0.17, C.green, 96], ['充飽電', 3.12, 0.21, C.orange, 156]].forEach(function (b) {
    T(P[4], HX, b[4] - 8, b[0], 'lab');
    tint(T(P[4], 880, b[4] - 8, b[1].toFixed(2) + ' ± ' + b[2].toFixed(2) + ' h', 'num', 'end'), C.yellow);
    var r = rect(P[4], HX, b[4], 0, 22, b[3], { rx: 3 });
    var wk = s('g', {}, P[4]);
    var x0 = HX + (b[1] - b[2]) * HK, x1 = HX + (b[1] + b[2]) * HK, cy = b[4] + 11;
    DD.line(wk, x0, cy, x1, cy, C.ink, 1.6); DD.line(wk, x0, cy - 6, x0, cy + 6, C.ink, 1.6); DD.line(wk, x1, cy - 6, x1, cy + 6, C.ink, 1.6);
    tbars.push({ r: r, w: b[1] * HK, wk: wk });
  });
  [0, 1, 2, 3].forEach(function (h) {
    var x = HX + h * HK;
    DD.line(P[4], x, 186, x, 192, C.dim, 1.2);
    T(P[4], x, 206, h + ' h', 'tk', 'middle');
  });
  DD.line(P[4], HX, 186, HX + 3.5 * HK, 186, C.dim, 1.2);
  rect(P[4], 470, 226, 410, 70, '#1c2330', { rx: 10, stroke: C.line, 'stroke-width': 1.5 });
  T(P[4], 486, 254, '≈ 12 Wh ÷ 2.25 h ≈ 5.3 W 平均耗電', 'lab');
  T(P[4], 486, 280, '本站估算，以 3.6–3.7 V 標稱電壓計', 'sm');
  T(P[4], 470, 334, '溫度（長時間串流）', 'lab');
  var TK = 410 / 100;
  rect(P[4], 470, 366, 410, 14, '#2a2f37', { rx: 7 });
  var tfill = rect(P[4], 470, 366, 0, 14, C.orange, { rx: 7 });
  DD.line(P[4], 470 + 85 * TK, 358, 470 + 85 * TK, 388, C.red, 2.5);
  tint(T(P[4], 470 + 63 * TK, 358, '63 °C', 'num', 'middle'), C.yellow);
  tint(T(P[4], 470 + 85 * TK + 8, 358, '85 °C', 'num'), C.red);
  T(P[4], 470, 410, '長時間串流穩定在約 63 °C，Pi 降頻門檻 85 °C', 'sm');
  function power(t) {
    tbars.forEach(function (b) { b.r.setAttribute('width', (b.w * t).toFixed(1)); op(b.wk, DD.clamp((t - 0.8) / 0.2, 0, 1)); });
    tfill.setAttribute('width', (63 * TK * t).toFixed(1));
  }

  /* ---------- steps ---------- */
  var sliders = [];
  function panel(i) {
    P.forEach(function (p, k) { show(p, k === i); });
    sliders.forEach(function (sl) { sl.el.parentNode.style.display = i === 1 ? '' : 'none'; });
  }
  var cur = 0;
  st.stepper([
    { say: '拆開來是五層：最下面是電池，中間是一片 Raspberry Pi 4B 小電腦，上面是金屬頂板和小風扇，再上面是兩軸雲台，最上面放感測器，論文用 RealSense D435i 相機。', enter: function () {
      cur = 0; panel(0); focus(null); explode(0);
      LAYERS.forEach(function (L) { op(L.lab, 0); });
      st.anim(1500, function (t) {
        explode(t);
        LAYERS.forEach(function (L) { op(L.lab, DD.clamp((t - 0.7) / 0.3, 0, 1)); });
        op(P[0], DD.clamp((t - 0.7) / 0.3, 0, 1));
      });
    } },
    { say: '雲台有兩個轉軸：俯仰 30°、滾轉 40°（論文給的是可調的全程角度）。本站示意：在這個例子裡，往下俯仰最關鍵——吸在牆上的感測器，鏡頭本來垂直於牆面；要往下看桌上的東西，就得靠雲台往下傾。', enter: function () {
      cur = 1; panel(1); explode(1); focus([3, 4]);
      pitch = 0;
      if (sliders.length) sliders[0].set(0);
      drawGim();
      st.anim(1600, function (t) {
        if (!sliders.length) return;
        sliders[0].set(Math.round(12 * Math.sin(Math.PI / 2 * t)));
      });
    } },
    { say: '畫面怎麼傳回去：Pi 用 GStreamer 把影像編碼，透過 Wi-Fi 用 UDP 送到工作站，工作站再轉成 ROS topic；雲台的指令也用 UDP 送回 Pi。', enter: function () {
      cur = 2; panel(2); explode(1); focus([1, 3, 4]);
      flow(0); st.loop(flow);
    } },
    { say: '平台本體 201.4 g，大約一個手掌大（99 × 66 × 67 mm）。零件費約 94 美元（不含相機），其中 Pi 就佔了 60。', enter: function () {
      cur = 3; panel(3); explode(1); focus([0, 1, 2, 3]);
      bom(0); st.anim(1400, bom);
    } },
    { say: '電力：一顆 18650 鋰電池，標稱約 3300 mAh。論文量到連續串流 D435i 可撐 2.25 小時，充飽要 3.12 小時。換算平均耗電約 5 瓦（本站估算）。', enter: function () {
      cur = 4; panel(4); explode(1); focus([0, 1, 2]);
      power(0); st.anim(1400, power);
    } }
  ]);
  sliders.push(st.slider({ label: '俯仰（正值往下看）', min: -15, max: 15, step: 1, value: 0, fmt: function (v) { return (v > 0 ? '+' : '') + v + '°'; },
    oninput: function (v) { pitch = v; drawGim(); } }));
  sliders.forEach(function (sl) { sl.fire(); });
  panel(cur);
});
