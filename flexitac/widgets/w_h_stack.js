/* h_stack: from hand-laid conductive thread (V1, 3D-ViTac) to two flexible printed circuits (V2).
 * Real: V1 = 16 threads per side on 3M 468MP tape, 5 cm x 5 cm Velostat, 16 x 16 = 256, < 30 min (V1 guide + paper appendix).
 *       V2 = top FPC 12 electrodes, bottom FPC 32 electrodes, pitch 2 mm, pad 24 mm x 64 mm (paper Fig. 2/3); electrode width
 *       0.6 mm and slot width 1 mm from the official geometry.json; five layers and the four assembly steps follow the
 *       fabrication guide (laminate each FPC, Velostat in the middle, seal with polyimide tape, connect).
 * Illustrative: tails, connector blocks and the board in step 4 are schematic; the oblique view in step 3 is not to scale. */
DD.register('h_stack', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var PI = '#df8401', PIE = '#6b2a03', CU = '#e6c36a', LAM = 'rgba(160,210,255,0.22)', LAME = '#7fb3d9', VEL = '#0b0d10';
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }

  /* ---------- step 1: V1 by hand ---------- */
  function stepV1() {
    clear();
    var X = 70, Y = 96, P = 15, S = 240, k;
    T(root, 20, 30, '第一代：3D-ViTac 的手工感測墊（2024）', 'hd');
    T(root, 20, 52, '從上方看；導電線的粗細為示意', 'sm');
    s('rect', { x: X - 14, y: Y - 14, width: S + 28, height: S + 28, rx: 4, fill: PI, opacity: 0.55, stroke: PIE }, root);
    s('rect', { x: X - 12, y: Y - 34, width: S + 24, height: 14, rx: 2, fill: '#2f6f3a', stroke: '#1d4a25' }, root);
    s('rect', { x: X + S + 20, y: Y - 12, width: 14, height: S + 24, rx: 2, fill: '#2f6f3a', stroke: '#1d4a25' }, root);
    var vth = [], hth = [];
    for (k = 0; k < 16; k++) vth.push(DD.line(root, X + P * (k + 0.5), Y - 28, X + P * (k + 0.5), Y + S + 6, '#d0d4da', 2));
    var velo = s('rect', { x: X - 5, y: Y - 5, width: 250, height: 250, fill: VEL, stroke: '#6e7681', opacity: 0 }, root);
    for (k = 0; k < 16; k++) hth.push(DD.line(root, X - 6, Y + P * (k + 0.5), X + S + 28, Y + P * (k + 0.5), '#d0d4da', 2));
    var LX = 400;
    var items = [
      T(root, LX, 100, '① 聚醯亞胺膠帶貼上 3M 468MP 雙面膠', 'lab'),
      T(root, LX, 130, '② 在膠面上一條一條對齊 16 條導電線', 'lab'),
      T(root, LX, 160, '③ 蓋上 5 cm × 5 cm 的 Velostat 薄膜', 'lab'),
      T(root, LX, 190, '④ 另一面轉 90° 再做一次，也是 16 條', 'lab')
    ];
    DD.line(root, LX, 214, 880, 214, C.line, 1);
    tint(T(root, LX, 250, '16 × 16 = 256 個觸覺點', 'num'), C.yellow);
    tint(T(root, LX, 280, '間距 3 mm', 'num'), C.yellow);
    tint(T(root, LX, 310, '不到 30 分鐘', 'num'), C.yellow); T(root, LX + 124, 310, '官方製作指南的說法，不是計時實驗', 'sm');
    T(root, LX, 346, '每條線都靠手對齊到接頭的焊墊，線歪了、氣泡沒壓掉，', 'sm');
    T(root, LX, 366, '都會影響感測墊。指南特別提醒要把氣泡壓出來。', 'sm');
    function draw(u) {                                   /* u in 0..1 over the whole build */
      var a = DD.clamp(u / 0.38, 0, 1), b = DD.clamp((u - 0.42) / 0.14, 0, 1), c = DD.clamp((u - 0.6) / 0.38, 0, 1);
      vth.forEach(function (l, i) { l.setAttribute('opacity', a * 16 > i ? 1 : 0); });
      velo.setAttribute('opacity', (0.74 * b).toFixed(2));
      hth.forEach(function (l, i) { l.setAttribute('opacity', c * 16 > i ? 1 : 0); });
      var stage = u < 0.02 ? 0 : u < 0.4 ? 1 : u < 0.58 ? 2 : 3;
      items.forEach(function (t, i) { tint(t, i === stage ? C.ink : i < stage ? C.soft : C.dim); });
    }
    if (DD.reduce) { draw(1); return; }                  /* static finished pad; loop() would redraw t = 0 */
    draw(0);
    st.loop(function (t) { var ph = (t % 9) / 9; draw(ph < 0.78 ? ph / 0.78 : 1); });
  }

  /* ---------- step 2: the two FPCs ---------- */
  function stepFPC() {
    clear();
    var K = 4.4, W = 24 * K, H = 64 * K, Y = 84, XS = [70, 230, 390];
    T(root, 20, 30, '第二代：電極直接印在軟性電路板上', 'hd');
    T(root, 20, 52, '電極區按比例畫（24 mm × 64 mm）；通往金手指的尾巴省略', 'sm');
    function plate(x, withSlots) {
      s('rect', { x: x - 3, y: Y - 3, width: W + 6, height: H + 6, rx: 3, fill: PI, stroke: PIE }, root);
      return x;
    }
    function topE(x, g) {
      var i;
      for (i = 0; i < 11; i++) {                         /* 22 slots: 11 gaps, split by the supporting beam */
        s('rect', { x: x + (2 * i + 1.5) * K, y: Y + 0.5 * K, width: K, height: 31 * K, fill: C.bg }, g);
        s('rect', { x: x + (2 * i + 1.5) * K, y: Y + 32.4 * K, width: K, height: 31 * K, fill: C.bg }, g);
      }
      for (i = 0; i < 12; i++) s('rect', { x: x + (2 * i + 0.7) * K, y: Y + 0.5 * K, width: 0.6 * K, height: 63 * K, fill: CU }, g);
    }
    function botE(x, g) {
      var i;
      for (i = 0; i < 31; i++) s('rect', { x: x + 0.5 * K, y: Y + (2 * i + 1.5) * K, width: 23 * K, height: K, fill: C.bg }, g);
      for (i = 0; i < 32; i++) s('rect', { x: x + 0.5 * K, y: Y + (2 * i + 0.7) * K, width: 23 * K, height: 0.6 * K, fill: CU }, g);
    }
    plate(XS[0]); topE(XS[0], root);
    plate(XS[1]); botE(XS[1], root);
    var ov = s('g', {}, root);
    s('rect', { x: XS[2] - 3, y: Y - 3, width: W + 6, height: H + 6, rx: 3, fill: VEL, stroke: '#6e7681' }, ov);
    var i, j;
    for (i = 0; i < 12; i++) s('rect', { x: XS[2] + (2 * i + 0.7) * K, y: Y + 0.5 * K, width: 0.6 * K, height: 63 * K, fill: C.blue, opacity: 0.8 }, ov);
    for (i = 0; i < 32; i++) s('rect', { x: XS[2] + 0.5 * K, y: Y + (2 * i + 0.7) * K, width: 23 * K, height: 0.6 * K, fill: C.orange, opacity: 0.8 }, ov);
    for (i = 0; i < 32; i++) for (j = 0; j < 12; j++) s('circle', { cx: XS[2] + (2 * j + 1) * K, cy: Y + (2 * i + 1) * K, r: 1.9, fill: C.yellow }, ov);
    var names = [['上層軟板', '12 條電極', C.blue], ['下層軟板', '32 條電極', C.orange], ['疊起來', '384 個交叉點', C.yellow]];
    names.forEach(function (n, q) { tint(T(root, XS[q] + W / 2, Y + H + 26, n[0], 'lab', 'middle'), n[2]); tint(T(root, XS[q] + W / 2, Y + H + 46, n[1], 'num', 'middle'), C.yellow); });
    DD.line(root, XS[0] - 16, Y, XS[0] - 16, Y + H, C.mute, 1); T(root, XS[0] - 22, Y + H / 2 + 4, '64 mm', 'tk', 'end');
    T(root, XS[0] + W / 2, Y - 10, '24 mm', 'tk', 'middle');
    /* zoom inset: three electrodes of the top FPC, 30 px per mm */
    var ZX = 570, ZY = 96, ZW = 290, ZH = 120, Z = 44;
    T(root, ZX, ZY - 14, '放大看上層軟板的三條電極', 'lab');
    s('rect', { x: ZX, y: ZY, width: ZW, height: ZH, fill: PI, stroke: PIE }, root);
    var ex = [ZX + 30, ZX + 30 + 2 * Z, ZX + 30 + 4 * Z];
    [0, 1].forEach(function (q) { s('rect', { x: ex[q] + 0.8 * Z, y: ZY + 8, width: Z, height: ZH - 16, fill: C.bg }, root); });
    ex.forEach(function (x0) { s('rect', { x: x0, y: ZY + 4, width: 0.6 * Z, height: ZH - 8, fill: CU }, root); });
    function dim(x0, x1, y, label, col) {
      DD.line(root, x0, y, x1, y, col, 1.5); DD.line(root, x0, y - 5, x0, y + 5, col, 1.5); DD.line(root, x1, y - 5, x1, y + 5, col, 1.5);
      tint(T(root, (x0 + x1) / 2, y + 20, label, 'num', 'middle'), C.yellow);
    }
    dim(ex[0] + 0.3 * Z, ex[1] + 0.3 * Z, ZY + ZH + 14, '間距 2 mm', C.soft);
    dim(ex[1] + 0.8 * Z, ex[1] + 1.8 * Z, ZY + ZH + 14, '槽 1 mm', C.soft);
    T(root, ZX, ZY + ZH + 72, '金色：露出的銅電極，寬 0.6 mm（官方幾何檔）', 'sm');
    T(root, ZX, ZY + ZH + 94, '深色：挖空的槽。論文說槽讓感測墊更軟，', 'sm');
    T(root, ZX, ZY + ZH + 114, '也讓變形集中在交叉點，提高靈敏度。', 'sm');
    T(root, ZX, ZY + ZH + 146, '上層中間留一道橫樑；金手指底下另有補強片（官方文件）。', 'sm');
    T(root, ZX, ZY + ZH + 178, '金手指：上層 12 腳、下層 32 腳', 'lab');
    ov.setAttribute('opacity', 0);
    st.anim(1200, function (t) { ov.setAttribute('opacity', t.toFixed(2)); });
  }

  /* ---------- step 3: five layers, guide steps 1 and 2 ---------- */
  function stepLayers() {
    clear();
    var LW = 250, SK = 84, DP = 46, X0 = 60, k;
    T(root, 20, 30, '五層，照官方指南的第 1、2 步疊起來', 'hd');
    T(root, 20, 52, '斜看的示意圖，厚度和間隔都放大了', 'sm');
    function quad(y) { return [[X0, y], [X0 + LW, y], [X0 + LW + SK, y - DP], [X0 + SK, y - DP]]; }
    function pt(q, u, v) { return [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * v, q[0][1] + (q[3][1] - q[0][1]) * v]; }
    var defs = [
      { name: '護貝膜', sub: '從背面托住上層軟板', fill: LAM, stroke: LAME },
      { name: '上層軟板', sub: '12 條電極，銅面朝下', fill: PI, stroke: PIE, lines: 'long' },
      { name: 'Velostat 壓阻薄膜', sub: '裁成蓋住電極區的大小', fill: VEL, stroke: '#6e7681' },
      { name: '下層軟板', sub: '32 條電極，銅面朝上', fill: PI, stroke: PIE, lines: 'short' },
      { name: '護貝膜', sub: '從背面托住下層軟板', fill: LAM, stroke: LAME }
    ];
    var order = [4, 3, 2, 1, 0], els = [];
    order.forEach(function (idx) {
      var d = defs[idx], g = s('g', {}, root), e = { g: g, idx: idx };
      e.poly = s('path', { d: '', fill: d.fill, stroke: d.stroke, 'stroke-width': 1.2 }, g);
      e.lines = [];
      if (d.lines === 'long') for (k = 0; k < 12; k++) e.lines.push(DD.line(g, 0, 0, 0, 0, CU, 1.6));
      if (d.lines === 'short') for (k = 0; k < 32; k++) e.lines.push(DD.line(g, 0, 0, 0, 0, CU, 1.6));
      els[idx] = e;
    });
    var LX = 500, labY = [108, 162, 216, 270, 324], leads = [];
    defs.forEach(function (d, i) {
      s('circle', { cx: LX + 10, cy: labY[i] - 5, r: 11, fill: '#10151c', stroke: C.mute }, root);
      T(root, LX + 10, labY[i], String(i + 1), 'sm', 'middle');
      T(root, LX + 30, labY[i], d.name, 'lab'); T(root, LX + 30, labY[i] + 19, d.sub, 'sm');
      leads.push(DD.line(root, 0, 0, 0, 0, C.dim, 1));
    });
    var cap1 = T(root, 20, 420, '第 1 步：兩片軟板各自貼上一張裁好的護貝膜，邊角對齊。', 'lab');
    var cap2 = T(root, 20, 446, '第 2 步：把 Velostat 放在中間，合起來。到這裡感測墊已經能用。', 'lab');
    function place(a, b) {                               /* a: pairs merged 0..1, b: stack closed 0..1 */
      var G = 58, g2 = 7, ys = [];
      var open = [110, 110 + G, 110 + 2 * G, 110 + 3 * G, 110 + 4 * G];
      var paired = [110 + G - g2, 110 + G, 110 + 2 * G, 110 + 3 * G, 110 + 3 * G + g2];
      var closed = [226 - 2 * g2, 226 - g2, 226, 226 + g2, 226 + 2 * g2];
      for (k = 0; k < 5; k++) ys.push(DD.lerp(DD.lerp(open[k], paired[k], a), closed[k], b));
      els.forEach(function (e) {
        var q = quad(ys[e.idx]);
        e.poly.setAttribute('d', 'M' + q.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' Z');
        e.lines.forEach(function (l, i) {
          var p0, p1;
          if (e.lines.length === 12) { p0 = pt(q, 0.03, (i + 0.5) / 12); p1 = pt(q, 0.97, (i + 0.5) / 12); }
          else { p0 = pt(q, (i + 0.5) / 32, 0.06); p1 = pt(q, (i + 0.5) / 32, 0.94); }
          DD.set(l, { x1: p0[0].toFixed(1), y1: p0[1].toFixed(1), x2: p1[0].toFixed(1), y2: p1[1].toFixed(1) });
        });
        DD.set(leads[e.idx], { x1: X0 + LW + SK * 0.55 + 6, y1: ys[e.idx] - DP * 0.55, x2: LX - 6, y2: labY[e.idx] - 5 });
      });
      tint(cap1, b > 0 ? C.dim : C.ink); tint(cap2, a >= 1 ? C.ink : C.dim);
    }
    if (DD.reduce) { place(1, 1); return; }              /* static closed stack; loop() would redraw t = 0 */
    place(0, 0);
    st.loop(function (t) {
      var ph = t % 9;
      place(ph < 1.5 ? 0 : ph < 3 ? DD.ease((ph - 1.5) / 1.5) : 1, ph < 4 ? 0 : ph < 5.5 ? DD.ease((ph - 4) / 1.5) : 1);
    });
  }

  /* ---------- step 4: seal and connect ---------- */
  function stepConnect() {
    clear();
    T(root, 20, 30, '第 3、4 步：封邊，接上讀取板', 'hd');
    T(root, 20, 52, '方塊大小與位置為示意，靠哪一側也是示意；腳數、接法和「兩端靠同一側」依官方文件', 'sm');
    var PX = 50, PY = 110, PW = 84, PH = 224;
    var tape = s('rect', { x: PX - 9, y: PY - 9, width: PW + 18, height: PH + 18, rx: 5, fill: 'none', stroke: '#c9a227', 'stroke-width': 9, opacity: 0 }, root);
    s('rect', { x: PX, y: PY, width: PW, height: PH, rx: 3, fill: PI, stroke: PIE }, root);
    var i;
    for (i = 0; i < 12; i++) DD.line(root, PX + 7 * (i + 0.5), PY + 4, PX + 7 * (i + 0.5), PY + PH - 4, CU, 1.4);
    for (i = 0; i < 32; i++) DD.line(root, PX + 3, PY + 7 * (i + 0.5), PX + PW - 3, PY + 7 * (i + 0.5), CU, 1);
    T(root, PX + PW / 2, PY + PH + 34, '封好的感測墊', 'lab', 'middle');
    var tl = tint(T(root, PX + PW / 2, PY - 24, '聚醯亞胺膠帶封四邊', 'sm', 'middle'), '#c9a227');
    /* fingers / pins / wires: how many gold fingers, extender positions and cable wires (12/20/16 and 32/40/32).
       Official troubleshooting page: the extender is wider than BOTH the gold fingers and the flat cable, and both go
       against the SAME side of it. Drawn here: both flush with the top side (which side is illustrative). */
    function chain(y, col, fing, ext, cab, con, fingers, pins, wires) {
      var EH = 46, IN = EH - 4, ty = y - EH / 2 + 2, th = Math.round(IN * fingers / pins), tc = Math.round(IN * wires / pins), q;
      var EX = 250, EW = 104, CX0 = EX + EW - 9;
      s('path', { d: 'M' + (PX + PW) + ' ' + y + ' H216', fill: 'none', stroke: PI, 'stroke-width': 12 }, root);
      s('path', { d: 'M' + (CX0 + 40) + ' ' + y + ' H560', fill: 'none', stroke: '#e6edf3', 'stroke-width': 10, opacity: 0.85 }, root);
      s('rect', { x: EX, y: y - EH / 2, width: EW, height: EH, rx: 5, fill: '#10151c', stroke: col }, root);
      s('rect', { x: EX, y: ty, width: 9, height: IN, fill: '#05070a', stroke: C.mute, 'stroke-width': 0.8, 'data-k': 'slot-in' }, root);
      s('rect', { x: CX0, y: ty, width: 9, height: IN, fill: '#05070a', stroke: C.mute, 'stroke-width': 0.8, 'data-k': 'slot-out' }, root);
      s('rect', { x: 214, y: ty, width: 43, height: th, fill: PI, stroke: PIE, 'data-k': 'tail' }, root);
      for (q = 0; q < 6; q++) DD.line(root, 236, ty + th * (q + 0.5) / 6, 256, ty + th * (q + 0.5) / 6, CU, 1.4);
      s('rect', { x: CX0 + 2, y: ty, width: 43, height: tc, fill: '#e6edf3', stroke: '#8b949e', opacity: 0.92, 'data-k': 'cable' }, root);
      for (q = 0; q < 6; q++) DD.line(root, CX0 + 3, ty + tc * (q + 0.5) / 6, CX0 + 22, ty + tc * (q + 0.5) / 6, '#8b949e', 1.2);
      DD.line(root, 206, y - EH / 2, CX0 + 52, y - EH / 2, C.green, 2.5);
      T(root, 205, y - EH / 2 - 9, fing, 'sm', 'middle');
      tint(T(root, EX + EW / 2 + 16, y - EH / 2 - 9, '兩端都靠這一側', 'sm', 'middle'), C.green);
      T(root, EX + EW / 2, y + 5, ext, 'sm', 'middle');
      tint(T(root, 478, y - 14, cab, 'lab', 'middle'), col);
      s('rect', { x: 560, y: y - 16, width: 58, height: 32, rx: 3, fill: '#d8dde3', stroke: '#6e7681' }, root);
      tint(T(root, 589, y + 5, con, 'sm', 'middle'), '#161b22');
    }
    s('rect', { x: 552, y: 120, width: 300, height: 210, rx: 8, fill: '#1f6a3a', stroke: '#12421f' }, root);
    chain(170, C.blue, '12 條金手指', '20 腳轉接座', '16 腳排線', 'FPC1', 12, 20, 16);
    chain(280, C.orange, '32 條金手指', '40 腳轉接座', '32 腳排線', 'FPC2', 32, 40, 32);
    s('rect', { x: 760, y: 134, width: 76, height: 182, rx: 5, fill: '#0f3c55', stroke: '#0a2a3c' }, root);
    tint(T(root, 798, 222, 'Nano', 'lab', 'middle'), C.ink);
    tint(T(root, 690, 216, '讀取板', 'lab', 'middle'), C.ink); tint(T(root, 690, 236, '32×16', 'sm', 'middle'), '#cfe8d6');
    DD.arrow(svg, root, 798, 318, 798, 372, C.soft, 2);
    T(root, 798, 392, 'USB → 電腦', 'lab', 'middle');
    T(root, 160, 392, '上層軟板的 12 條接 FPC1（16 腳），下層的 32 條接 FPC2（32 腳）。', 'lab');
    T(root, 20, 418, '轉接座比金手指和排線都寬：兩端要靠同一側（綠線）、接點朝向正確，再平直插到底；插歪或錯一格會讓線短路、對調或沒接上（官方文件）。', 'sm');
    T(root, 20, 440, '接點朝向依插座彈片：轉接座兩端接點朝上（官方文件）；讀取板插座的彈片在下，排線在這一端接點朝下（官方互動教材）。圖中沒有畫出翻面。', 'sm');
    T(root, 20, 462, '封邊不改變感測原理，只是固定各層，讓感測墊撐得住長時間實驗。', 'sm');
    st.anim(1200, function (t) { tape.setAttribute('opacity', (0.9 * t).toFixed(2)); tl.setAttribute('opacity', t.toFixed(2)); });
  }

  /* ---------- step 5: V1 vs V2 ---------- */
  function stepCompare() {
    clear();
    var X = [20, 190, 520], Y0 = 64, RH = 46;
    T(root, X[1], 36, '第一代（3D-ViTac，2024）', 'hd'); T(root, X[2], 36, '第二代（FlexiTac V2，2025；技術報告 2026）', 'hd');
    var rows = [
      ['電極', '手工對齊的導電線', '16 + 16 條', '軟性電路板上的銅電極', '12 + 32 條'],
      ['觸覺點', '', '16 × 16 = 256', '', '12 × 32 = 384'],
      ['間距', '', '3 mm', '', '2 mm'],
      ['製作時間', '官方指南', '不到 30 分鐘', '指南：不到 3 分鐘；論文：約 5 分鐘', ''],
      ['每片材料費', '專案網站的說法', '約 5 美元', '專案網站的說法', '約 2.5 美元'],
      ['更新率', '論文（CoRL 2024）', '約 32 Hz', '技術報告', '100 Hz'],
      ['讀取板晶片', '', '移位暫存器 2 顆＋多工器 1 顆', '', '移位暫存器 4 顆＋多工器 1 顆']
    ];
    rows.forEach(function (r, i) {
      var y = Y0 + i * RH;
      DD.line(root, 20, y, 880, y, C.line, 1);
      T(root, X[0], y + 28, r[0], 'lab');
      [[r[1], r[2], X[1]], [r[3], r[4], X[2]]].forEach(function (c) {
        var x = c[2];
        if (c[1]) { var n = tint(T(root, x, y + 28, c[1], 'num'), C.yellow); x += n.getComputedTextLength() + 10; }
        if (c[0]) T(root, x, y + 28, c[0], 'sm');
      });
    });
    DD.line(root, 20, Y0 + 7 * RH, 880, Y0 + 7 * RH, C.line, 1);
    T(root, 20, Y0 + 7 * RH + 28, '時間和價格都是作者自己的說法，沒有計時或報價實驗；兩個「分鐘」數字互相不一致，見文末核對。', 'sm');
    T(root, 20, Y0 + 7 * RH + 50, '力對讀數的曲線：第一代論文有刊出；第二代量過（VT-Refine，用來校正模擬），但沒有刊出曲線。', 'sm');
  }

  var fns = [stepV1, stepFPC, stepLayers, stepConnect, stepCompare];
  var says = [
    '第一代（3D-ViTac，2024）用手工：在雙面膠上一條一條對齊 16 條導電線，蓋上 Velostat，另一面再做一次。官方指南說不到 30 分鐘。',
    '第二代把導電線換成軟性電路板上印好的銅電極：上層 12 條、下層 32 條，方向互相垂直，間距 2 mm，疊起來就是 384 個交叉點。',
    '組裝照官方指南：兩片軟板各自貼上一張護貝膜、對齊邊角，再把裁好的 Velostat 夾在中間。到這一步，感測墊已經能用了。',
    '接著用聚醯亞胺膠帶把四邊封起來。金手指和排線都比轉接座窄：兩端要靠同一側對齊、接點朝向正確，再平直插到底，最後接到讀取板。',
    '兩代放在一起看：點數從 256 增加到 384，間距從 3 mm 縮到 2 mm；作者說的製作時間，從不到 30 分鐘降到幾分鐘。'
  ];
  st.stepper(says.map(function (say, i) { return { say: say, enter: function () { fns[i](); } }; }));
});
