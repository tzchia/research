/* h_taxel: how one tactile point turns pressure into a byte.
 * Real: the divider (drive line 5 V -> film -> sense line -> mux -> A0, R1 = 10 kOhm from A0 to GND) follows the official
 *       32x16 reading-board schematic; byte = analogRead >> 2 follows the firmware (32_16_fast.ino L68-72).
 * Real: step 4 landmarks (0-12 N, 10 units, ~24 points each, linear vs log-force 1-9 N, saturation > 9 N) are the V1
 *       measurements of 3D-ViTac (appendix, Fig. 10). V2: VT-Refine measured a force-reading curve with a DMA 850 to
 *       calibrate its simulation (sec. 5.1, app. C.1) but prints no such curve; its appendix A states 0.2-10 N.
 * Illustrative (marked on screen): the deformation in step 1, the resistance range of the slider (100 Ohm - 1 MOhm),
 *       the curve shape in step 4. */
DD.register('h_taxel', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var R1 = 10000, VCC = 5;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function zigH(x0, x1, y) {                       /* horizontal resistor symbol */
    var n = 6, w = (x1 - x0) / n, d = 'M' + x0 + ' ' + y, k;
    for (k = 0; k < n; k++) d += ' L' + (x0 + w * (k + 0.25)).toFixed(1) + ' ' + (y - 9) + ' L' + (x0 + w * (k + 0.75)).toFixed(1) + ' ' + (y + 9);
    return d + ' L' + x1 + ' ' + y;
  }
  function zigV(x, y0, y1) {
    var n = 6, h = (y1 - y0) / n, d = 'M' + x + ' ' + y0, k;
    for (k = 0; k < n; k++) d += ' L' + (x - 9) + ' ' + (y0 + h * (k + 0.25)).toFixed(1) + ' L' + (x + 9) + ' ' + (y0 + h * (k + 0.75)).toFixed(1);
    return d + ' L' + x + ' ' + y1;
  }
  function fmtR(r) { return r >= 1e6 ? (r / 1e6).toFixed(2) + ' MΩ' : r >= 1000 ? (r / 1000).toFixed(r >= 1e5 ? 0 : r >= 1e4 ? 1 : 2) + ' kΩ' : Math.round(r) + ' Ω'; }
  function volt(r) { return VCC * R1 / (R1 + r); }
  function adc(r) { return Math.min(1023, Math.floor(1024 * R1 / (R1 + r))); }

  /* slider lives in the control bar, shown on step 3 only */
  var live = null;
  var sl = st.slider({ label: '薄膜電阻 R', min: 2, max: 6, step: 0.02, value: 4,
    fmt: function (v) { return fmtR(Math.pow(10, v)); }, oninput: function (v) { if (live) live(Math.pow(10, v)); } });
  var slEl = sl.el.parentNode; slEl.style.display = 'none'; sl.fire();

  /* ---------- step 1: cross-section ---------- */
  function stepStack() {
    clear();
    var X0 = 110, X1 = 550, CX = 330, N = 44, GAP = 14;   /* GAP: finger bottom (118) to film top (132) at rest */
    T(root, 20, 30, '一個觸覺點的剖面（側面看）', 'hd');
    T(root, 20, 52, '圖未按比例，變形量為示意', 'sm');
    var finger = s('rect', { x: CX - 62, y: 40, width: 124, height: 78, rx: 34, fill: '#c9a48a', opacity: 0.95 }, root);
    var fl = T(root, CX, 84, '手指', 'lab', 'middle'); tint(fl, '#1b1b1b');
    var layers = [
      { y: 132, h: 8, fill: 'rgba(160,210,255,0.28)', stroke: '#7fb3d9', follow: 1 },
      { y: 140, h: 14, fill: '#df8401', stroke: '#6b2a03', follow: 1 },
      { y: 154, h: 8, fill: '#e6c36a', stroke: '#8a7436', follow: 1 }
    ];
    var polys = layers.map(function (L) { return s('path', { d: '', fill: L.fill, stroke: L.stroke, 'stroke-width': 1 }, root); });
    var velo = s('path', { d: '', fill: '#0b0d10', stroke: '#6e7681', 'stroke-width': 1 }, root);
    /* bottom electrodes run into the page: short copper cross-sections */
    var k;
    for (k = 0; k < 7; k++) s('rect', { x: CX - 9 + (k - 3) * 64, y: 188, width: 18, height: 8, fill: '#e6c36a', stroke: '#8a7436', 'stroke-width': 1 }, root);
    s('rect', { x: X0, y: 196, width: X1 - X0, height: 14, fill: '#df8401', stroke: '#6b2a03', 'stroke-width': 1 }, root);
    s('rect', { x: X0, y: 210, width: X1 - X0, height: 8, fill: 'rgba(160,210,255,0.28)', stroke: '#7fb3d9', 'stroke-width': 1 }, root);
    var path = DD.line(root, CX, 164, CX, 186, C.yellow, 3);
    function dip(x, d) { return d * Math.exp(-Math.pow((x - CX) / 78, 2)); }
    function band(y, h, d) {
      var i, x, top = [], bot = [];
      for (i = 0; i <= N; i++) { x = X0 + (X1 - X0) * i / N; top.push(x.toFixed(1) + ' ' + (y + dip(x, d)).toFixed(1)); bot.unshift(x.toFixed(1) + ' ' + (y + h + dip(x, d)).toFixed(1)); }
      return 'M' + top.join(' L') + ' L' + bot.join(' L') + ' Z';
    }
    function veloPath(d) {
      var i, x, top = [];
      for (i = 0; i <= N; i++) { x = X0 + (X1 - X0) * i / N; top.push(x.toFixed(1) + ' ' + (162 + dip(x, d)).toFixed(1)); }
      return 'M' + top.join(' L') + ' L' + X1 + ' 188 L' + X0 + ' 188 Z';
    }
    var labs = [['護貝膜', 122, 136], ['上層軟板（銅電極朝下）', 146, 152], ['Velostat 壓阻薄膜', 178, 175], ['下層軟板（銅電極朝上）', 206, 198], ['護貝膜', 230, 214]];
    labs.forEach(function (L) { DD.line(root, X1 + 2, L[2], X1 + 22, L[1] - 4, C.dim, 1); T(root, X1 + 28, L[1], L[0], 'lab'); });

    T(root, 110, 290, '手指壓下去 → 薄膜被擠壓 → 上下電極之間的電阻變小', 'hd');
    T(root, 110, 326, '這個點的電阻', 'lab');
    s('rect', { x: 230, y: 312, width: 420, height: 18, rx: 4, fill: '#1c2330', stroke: C.line }, root);
    var bar = s('rect', { x: 230, y: 312, width: 420, height: 18, rx: 4, fill: C.blue }, root);
    var bl = T(root, 662, 326, '大', 'lab');
    T(root, 730, 326, '（長度為示意）', 'sm');
    tint(T(root, 110, 374, '整片厚度 < 1 mm', 'num'), C.yellow);
    T(root, 262, 374, '論文給的數字', 'sm');
    T(root, 110, 400, '下層電極垂直於畫面，所以只看到一小段一小段的銅截面；上下電極交叉的地方就是一個觸覺點。', 'sm');
    function draw(p) {                                   /* p 0..1: first 40 % the finger comes down to the film, then both sink together */
      var a = DD.clamp(p / 0.4, 0, 1), q = DD.clamp((p - 0.4) / 0.6, 0, 1), d = 9 * q;
      DD.set(finger, { y: 40 + GAP * a + d }); fl.setAttribute('y', 84 + GAP * a + d);
      polys.forEach(function (el, i) { el.setAttribute('d', band(layers[i].y, layers[i].h, d)); });
      velo.setAttribute('d', veloPath(d));
      DD.set(path, { y1: 164 + d, opacity: 0.25 + 0.75 * q, 'stroke-width': 2 + 3 * q });
      bar.setAttribute('width', (420 - 290 * q).toFixed(1));
      bl.textContent = q > 0.6 ? '小' : q < 0.25 ? '大' : '變小中';
    }
    if (DD.reduce) { draw(1); return; }
    draw(0);
    st.loop(function (t) { var ph = (t % 4.4) / 4.4; draw(ph < 0.15 ? 0 : ph < 0.55 ? DD.ease((ph - 0.15) / 0.4) : ph < 0.82 ? 1 : 1 - DD.ease((ph - 0.82) / 0.18)); });
  }

  /* ---------- circuit used by steps 2 and 3 ---------- */
  function circuit(g, oy, compact) {
    var y = oy, e = {};
    function box(x, w, l1, l2) {
      s('rect', { x: x, y: y - 30, width: w, height: 60, rx: 8, fill: '#10151c', stroke: C.line }, g);
      T(g, x + w / 2, y - 6, l1, 'lab', 'middle'); T(g, x + w / 2, y + 14, l2, 'sm', 'middle');
    }
    box(30, 160, '驅動線', '被選到時輸出 5 V');
    DD.line(g, 190, y, 232, y, C.orange, 2.5);
    s('path', { d: zigH(232, 352, y), fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    tint(T(g, 292, y - 22, '薄膜電阻 R', 'lab', 'middle'), C.yellow);
    T(g, 292, y + 34, '這個觸覺點', 'sm', 'middle');
    DD.line(g, 352, y, 400, y, C.blue, 2.5);
    box(400, 120, '多工器', '選這條感測線');
    DD.line(g, 520, y, 660, y, C.blue, 2.5);
    s('circle', { cx: 590, cy: y, r: 5, fill: C.blue }, g);
    box(660, 210, 'Arduino Nano 的 A0', '量這一點的電壓');
    s('path', { d: zigV(590, y + 18, y + 98), fill: 'none', stroke: C.soft, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    DD.line(g, 590, y, 590, y + 18, C.soft, 2.5);
    DD.line(g, 590, y + 98, 590, y + 114, C.soft, 2.5);
    DD.line(g, 574, y + 114, 606, y + 114, C.soft, 2.5); DD.line(g, 580, y + 120, 600, y + 120, C.soft, 2); DD.line(g, 586, y + 126, 594, y + 126, C.soft, 1.5);
    T(g, 610, y + 54, 'R1', 'lab'); tint(T(g, 610, y + 74, '10 kΩ', 'num'), C.yellow);
    T(g, 610, y + 124, '地（0 V）', 'sm');
    e.dots = [];
    for (var k = 0; k < 5; k++) e.dots.push(s('circle', { r: 4, fill: C.yellow, opacity: 0.9 }, g));
    e.pos = function (u) {                       /* u in 0..1 along 190 -> 590 -> down to ground */
      var L1 = 400, L2 = 114, d = u * (L1 + L2);
      return d < L1 ? [190 + d, y] : [590, y + (d - L1)];
    };
    return e;
  }

  function stepDivider() {
    clear();
    T(root, 20, 30, '讀取板上真實的接法：分壓', 'hd');
    T(root, 20, 52, 'R 越小 → 分到 R1 上的電壓越高 → 讀數越大', 'sm');
    var e = circuit(root, 150, false);
    tint(T(root, 30, 330, 'A0 電壓 = 5 V × R1 ÷ ( R1 + R )', 'big'), C.ink);
    T(root, 30, 362, '本站依官方電路圖推算；未計多工器本身的導通電阻，也未計同一條線上其他被壓的點（見下一節）。', 'sm');
    T(root, 30, 392, '驅動線來自移位暫存器的輸出腳；沒被選到的驅動線維持 0 V。', 'sm');
    function place(t) { e.dots.forEach(function (d, i) { var p = e.pos((t * 0.35 + i / 5) % 1); DD.set(d, { cx: p[0], cy: p[1], opacity: p[0] > 396 && p[0] < 524 ? 0 : 0.9 }); }); }
    place(0);
    st.loop(place);
  }

  /* ---------- step 3: slider ---------- */
  function stepSlider() {
    clear();
    var PX = 500, PW = 350, PY = 70, PH = 250;
    function xr(r) { return PX + PW * (Math.log(r) / Math.LN10 - 2) / 4; }
    function yv(v) { return PY + PH * (1 - v / 5); }
    T(root, 30, 34, '從電阻到一個位元組', 'hd');
    T(root, 30, 76, '薄膜電阻 R', 'lab');
    var vR = T(root, 30, 108, '', 'big'); tint(vR, C.yellow);
    T(root, 30, 146, 'A0 電壓 = 5 V × R1 ÷ ( R1 + R )', 'lab');
    var vV = T(root, 30, 178, '', 'big');
    T(root, 30, 216, 'ADC（10 位元）= 電壓 ÷ 5 V × 1024，取整數', 'lab');
    var vA = T(root, 30, 248, '', 'big');
    T(root, 30, 286, '韌體送出的位元組 = ADC >> 2（右移 2 位元）', 'lab');
    var vB = T(root, 30, 318, '', 'big'); tint(vB, C.green);
    s('rect', { x: 30, y: 334, width: 400, height: 14, rx: 4, fill: '#1c2330', stroke: C.line }, root);
    var bar = s('rect', { x: 30, y: 334, width: 0, height: 14, rx: 4, fill: C.green }, root);
    T(root, 30, 366, '0', 'tk'); T(root, 430, 366, '255', 'tk', 'end');
    T(root, 30, 400, 'R1 = 10 kΩ。算式為本站依電路圖與韌體推算。', 'sm');
    T(root, 30, 422, '滑桿範圍 100 Ω 至 1 MΩ 是本站的示意範圍，沒有第二代感測墊的實測依據。', 'sm');
    /* plot */
    s('rect', { x: PX, y: PY, width: PW, height: PH, fill: '#10151c', stroke: C.line }, root);
    [['100 Ω', 100], ['1 kΩ', 1e3], ['10 kΩ', 1e4], ['100 kΩ', 1e5], ['1 MΩ', 1e6]].forEach(function (a) {
      DD.line(root, xr(a[1]), PY, xr(a[1]), PY + PH, C.line, 1, '2 5'); T(root, xr(a[1]), PY + PH + 18, a[0], 'tk', 'middle');
    });
    [0, 1, 2, 3, 4, 5].forEach(function (v) { DD.line(root, PX, yv(v), PX - 5, yv(v), C.mute, 1); T(root, PX - 9, yv(v) + 4, v + ' V', 'tk', 'end'); });
    T(root, PX, PY - 12, 'A0 電壓', 'sm'); T(root, PX + PW, PY + PH + 40, '薄膜電阻 R（對數刻度）', 'sm', 'end');
    var d = '', i, r;
    for (i = 0; i <= 80; i++) { r = Math.pow(10, 2 + 4 * i / 80); d += (i ? ' L' : 'M') + xr(r).toFixed(1) + ' ' + yv(volt(r)).toFixed(1); }
    s('path', { d: d, fill: 'none', stroke: C.blue, 'stroke-width': 2.5 }, root);
    DD.line(root, xr(R1), PY, xr(R1), PY + PH, C.yellow, 1.2, '5 4');
    T(root, xr(R1) + 8, PY + 18, 'R = R1 時剛好一半', 'sm');
    var hx = DD.line(root, 0, 0, 0, 0, C.mute, 1, '3 4'), hy = DD.line(root, 0, 0, 0, 0, C.mute, 1, '3 4');
    var dot = s('circle', { r: 7, fill: C.yellow, stroke: '#161b22', 'stroke-width': 2 }, root);
    live = function (rr) {
      var v = volt(rr), a = adc(rr), b = a >> 2;
      vR.textContent = fmtR(rr); vV.textContent = v.toFixed(2) + ' V'; vA.textContent = a + ' / 1023'; vB.textContent = b + ' / 255';
      bar.setAttribute('width', (400 * b / 255).toFixed(1));
      DD.set(dot, { cx: xr(rr), cy: yv(v) });
      DD.set(hx, { x1: xr(rr), y1: yv(v), x2: xr(rr), y2: PY + PH }); DD.set(hy, { x1: PX, y1: yv(v), x2: xr(rr), y2: yv(v) });
    };
    live(Math.pow(10, sl.get()));
  }

  /* ---------- step 4: what was measured (V1) ---------- */
  function stepMeasured() {
    clear();
    var PX = 80, PW = 470, PY = 96, PH = 234, LO = Math.log(0.1), HI = Math.log(12);
    function xf(f) { return PX + PW * (Math.log(f) - LO) / (HI - LO); }
    T(root, 20, 30, '力 → 讀數：公開的曲線只有第一代（手工導電線版）', 'hd');
    T(root, 20, 52, '3D-ViTac 附錄，用測力計一點一點壓。下圖只畫形狀（示意），實測點請看下方論文原圖。', 'sm');
    s('rect', { x: PX, y: PY, width: PW, height: PH, fill: '#10151c', stroke: C.line }, root);
    s('rect', { x: xf(1), y: PY, width: xf(9) - xf(1), height: PH, fill: 'rgba(88,196,221,0.10)' }, root);
    s('rect', { x: xf(9), y: PY, width: xf(12) - xf(9), height: PH, fill: 'rgba(252,98,85,0.13)' }, root);
    [0.1, 1, 9, 12].forEach(function (f) { DD.line(root, xf(f), PY + PH, xf(f), PY + PH + 5, C.mute, 1); });
    T(root, xf(0.1), PY + PH + 20, '0.1 N', 'tk', 'middle'); T(root, xf(1), PY + PH + 20, '1 N', 'tk', 'middle');
    T(root, xf(9) - 6, PY + PH + 20, '9 N', 'tk', 'middle'); T(root, xf(12) + 8, PY + PH + 20, '12 N', 'tk', 'middle');
    T(root, PX + PW / 2, PY + PH + 42, '法向力（N，對數刻度）', 'sm', 'middle');
    T(root, PX, PY - 10, '讀數（沒有刻度：示意）', 'sm');
    /* schematic shape: slow start, straight in log-force between 1 and 9 N, flattening above 9 N */
    var pts = [[0.1, 0.30], [0.3, 0.36], [0.6, 0.44], [1, 0.52], [3, 0.70], [9, 0.88], [10.5, 0.895], [12, 0.90]], d = '';
    pts.forEach(function (p, i) { d += (i ? ' L' : 'M') + xf(p[0]).toFixed(1) + ' ' + (PY + PH * (1 - p[1])).toFixed(1); });
    var curve = s('path', { d: d, fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, root);
    tint(T(root, (xf(1) + xf(9)) / 2, PY + 28, '1–9 N：近似直線', 'lab', 'middle'), C.blue);
    T(root, (xf(1) + xf(9)) / 2, PY + 48, '（對「力的對數」）', 'sm', 'middle');
    tint(T(root, PX + PW + 14, PY + 60, '超過 9 N', 'lab'), C.red);
    tint(T(root, PX + PW + 14, PY + 80, '開始飽和', 'lab'), C.red);
    DD.line(root, PX + PW + 10, PY + 56, xf(10.4), PY + 40, C.red, 1);
    var FX = 660;
    T(root, FX, 150, '怎麼量的（論文）', 'hd');
    [['10 個點', '從 256 個裡隨機選'], ['0–12 N', '法向力（垂直於表面）'], ['約 24 筆', '每個點的資料數']].forEach(function (a, i) {
      tint(T(root, FX, 184 + i * 48, a[0], 'num'), C.yellow); T(root, FX, 203 + i * 48, a[1], 'sm');
    });
    T(root, 20, 404, '第二代（軟板版）：VT-Refine 用 DMA 850 量過力與讀數的曲線來校正模擬，但論文沒有刊出這條曲線。', 'lab');
    var w2 = T(root, 20, 430, '它只寫工作範圍約', 'sm'), w3 = tint(T(root, 20 + w2.getComputedTextLength() + 6, 430, '0.2–10 N', 'num'), C.yellow);
    T(root, 20 + w2.getComputedTextLength() + 6 + w3.getComputedTextLength() + 6, 430, '。所以上一步的滑桿只能從電阻開始算，不能從牛頓開始算。', 'sm');
    var len = curve.getTotalLength();
    curve.setAttribute('stroke-dasharray', len + ' ' + len);
    st.anim(1400, function (t) { curve.setAttribute('stroke-dashoffset', (len * (1 - t)).toFixed(1)); });
  }

  /* ---------- step 5: what it does not measure ---------- */
  function stepLimits() {
    clear();
    T(root, 20, 30, '量得到什麼、量不到什麼', 'hd');
    function pad(cx) {
      s('rect', { x: cx - 100, y: 190, width: 200, height: 10, fill: '#df8401', stroke: '#6b2a03' }, root);
      s('rect', { x: cx - 100, y: 200, width: 200, height: 14, fill: '#0b0d10', stroke: '#6e7681' }, root);
      s('rect', { x: cx - 100, y: 214, width: 200, height: 10, fill: '#df8401', stroke: '#6b2a03' }, root);
    }
    var cols = [150, 450, 750];
    pad(cols[0]); pad(cols[1]);
    var a1 = DD.arrow(svg, root, cols[0], 96, cols[0], 180, C.green, 5);
    var a2 = DD.arrow(svg, root, cols[1] - 70, 172, cols[1] + 70, 172, C.red, 5);
    a2.setAttribute('stroke-dasharray', '10 7');
    tint(T(root, cols[0], 262, '法向力（垂直於表面）', 'hd', 'middle'), C.green);
    T(root, cols[0], 286, '量得到：壓越重，讀數越大', 'lab', 'middle');
    T(root, cols[0], 308, '前提：其他接觸不變、還沒飽和', 'sm', 'middle');
    tint(T(root, cols[1], 262, '側向剪力', 'hd', 'middle'), C.red);
    T(root, cols[1], 286, '沒有獨立的讀數', 'lab', 'middle');
    T(root, cols[1], 308, '論文：訊號主要沿垂直方向', 'sm', 'middle');
    s('rect', { x: cols[2] - 80, y: 110, width: 160, height: 100, rx: 12, fill: '#10151c', stroke: C.line }, root);
    tint(T(root, cols[2], 172, '? N', 'big', 'middle'), C.red);
    tint(T(root, cols[2], 262, '幾牛頓', 'hd', 'middle'), C.red);
    T(root, cols[2], 286, '沒有校正成牛頓', 'lab', 'middle');
    T(root, cols[2], 308, '官方文件：把讀數當相對值', 'sm', 'middle');
    DD.line(root, 20, 346, 880, 346, C.line, 1);
    T(root, 20, 378, '還有一點：每個觸覺點沒被碰時的讀數各不相同，所以使用前要先記下「基準值」再扣掉（見「讀取板」那一節）。', 'lab');
    T(root, 20, 404, '想要牛頓，得自己拿測力計校正；官方回覆指向 3D-ViTac 附錄的做法。', 'sm');
    st.anim(900, function (t) { DD.set(a1, { y2: 130 + 50 * t }); });
  }

  var fns = [stepStack, stepDivider, stepSlider, stepMeasured, stepLimits];
  var says = [
    '一個觸覺點，就是上下兩條銅電極夾著一片 Velostat 壓阻薄膜。壓得越用力，薄膜上下之間的電阻越小。',
    '讀取板把它接成分壓電路：驅動線送出 5 V，電流穿過薄膜，再經過 10 kΩ 的 R1 流到地。Arduino 量的是 R1 上的電壓。',
    '拖滑桿改變薄膜電阻。電阻越小，電壓越高；ADC 把 0–5 V 切成 1024 格（0–1023），韌體再右移 2 位元，只送出 0–255 的一個位元組。',
    '公開的力對讀數曲線只有第一代（手工版）：把力取對數來畫，1–9 N 之間近似一條直線，超過 9 N 開始飽和。第二代量過，但沒有刊出曲線。',
    '它量到的主要是垂直於表面的法向力。側向的剪力沒有獨立讀數，讀數也沒有換算成牛頓，只能當相對大小來用。'
  ];
  st.stepper(says.map(function (say, i) {
    return { say: say, enter: function () { live = null; slEl.style.display = i === 2 ? '' : 'none'; fns[i](); } };
  }));
});
