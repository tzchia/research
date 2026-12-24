/* h_matrix: reading 384 crossings with 44 lines and 8 Arduino pins.
 * Real: 12 sense lines (top FPC) x 32 drive lines (bottom FPC); 4 x 74HC595 drive the 32 lines from D2 (data) and D3 (clock);
 *       one CD74HC4067 picks a sense line (D4-D7 select, D8 enable) onto A0, R1 = 10 kOhm from A0 to GND
 *       (official 32x16 schematic + firmware pin defines). Scan order = the firmware loop: for each sense line i (mux channel
 *       i + 4 in the default V2 firmware), a single 1 walks along the 32 drive lines, one analogRead + one byte per position.
 * Site's own: wire and pin counts, and the step-5 divider with pressed neighbours (resistances illustrative).
 * The pad is drawn lying on its side (12 lines horizontal, 32 vertical), animation slowed down. */
DD.register('h_matrix', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var NR = 12, NC = 32, CELL = 15, GX = 70, GY = 118, GW = NC * CELL, GH = NR * CELL;
  var MX = 600, NX = 775, AY = 208, RX = 705;
  function cx(j) { return GX + CELL * (j + 0.5); }
  function cy(i) { return GY + CELL * (i + 0.5); }
  function tint(el, c) { el.style.fill = c; return el; }

  /* ---------- static drawing ---------- */
  var gBoard = s('g', {}, svg), gGrid = s('g', {}, svg), gDyn = s('g', {}, svg), gPanel = s('g', {}, svg);
  var title = T(svg, GX, 56, '', 'sm');
  tint(T(svg, 62, cy(5) + 2, '12 條', 'lab', 'end'), C.blue); tint(T(svg, 62, cy(5) + 22, '感測線', 'sm', 'end'), C.blue);

  /* shift-register strip */
  s('rect', { x: GX, y: 66, width: GW, height: 24, rx: 4, fill: '#10151c', stroke: C.line }, gBoard);
  var src = [], dl = [], slr = [], i, j;
  for (j = 0; j < NC; j++) src.push(s('rect', { x: GX + j * CELL + 2, y: 70, width: CELL - 4, height: 16, rx: 2, fill: '#1c2330' }, gBoard));
  for (j = 1; j < 4; j++) DD.line(gBoard, GX + j * 8 * CELL, 62, GX + j * 8 * CELL, 94, C.mute, 1.2);
  /* mux, R1, Nano */
  s('rect', { x: MX, y: 112, width: 60, height: 192, rx: 8, fill: '#10151c', stroke: C.line }, gBoard);
  ['多', '工', '器'].forEach(function (ch, k) { T(gBoard, MX + 30, 190 + k * 22, ch, 'lab', 'middle'); });
  T(gBoard, MX + 30, 324, '16 選 1：CD74HC4067', 'sm', 'middle');
  var wA = DD.line(gBoard, MX + 60, AY, NX, AY, C.blue, 2);
  s('circle', { cx: RX, cy: AY, r: 4, fill: C.blue }, gBoard);
  (function () {
    var d = 'M' + RX + ' ' + AY + ' L' + RX + ' ' + (AY + 10), n = 5, h = 44 / n, k;
    for (k = 0; k < n; k++) d += ' L' + (RX - 7) + ' ' + (AY + 10 + h * (k + 0.25)).toFixed(1) + ' L' + (RX + 7) + ' ' + (AY + 10 + h * (k + 0.75)).toFixed(1);
    d += ' L' + RX + ' ' + (AY + 54) + ' L' + RX + ' ' + (AY + 62);
    s('path', { d: d, fill: 'none', stroke: C.soft, 'stroke-width': 2, 'stroke-linejoin': 'round' }, gBoard);
    DD.line(gBoard, RX - 12, AY + 62, RX + 12, AY + 62, C.soft, 2); DD.line(gBoard, RX - 7, AY + 67, RX + 7, AY + 67, C.soft, 1.6); DD.line(gBoard, RX - 3, AY + 72, RX + 3, AY + 72, C.soft, 1.2);
  })();
  T(gBoard, RX + 14, AY + 30, 'R1', 'sm'); tint(T(gBoard, RX + 14, AY + 48, '10 kΩ', 'sm'), C.yellow);
  s('rect', { x: NX, y: 38, width: 112, height: 266, rx: 10, fill: '#10151c', stroke: C.line }, gBoard);
  T(gBoard, NX + 56, 58, 'Arduino Nano', 'sm', 'middle');
  var pins = [['D2 資料', 78], ['D3 時脈', 98], ['D4–D7 選通道', 154], ['D8 啟用', 176], ['A0 類比輸入', AY + 4]];
  var pinT = pins.map(function (p) { return T(gBoard, NX + 8, p[1] + 4, p[0], 'sm'); });
  var wD2 = DD.line(gBoard, NX, 78, GX + GW, 78, C.orange, 2);
  var wD3 = s('path', { d: 'M' + NX + ' 98 H730 V84 H' + (GX + GW), fill: 'none', stroke: C.orange, 'stroke-width': 2 }, gBoard);
  var wSel = DD.line(gBoard, NX, 154, MX + 60, 154, C.purple, 4);
  var wEn = DD.line(gBoard, NX, 176, MX + 60, 176, C.purple, 2);

  /* grid lines and crossing dots */
  for (j = 0; j < NC; j++) dl.push(DD.line(gGrid, cx(j), 90, cx(j), GY + GH, C.orange, 1));
  for (i = 0; i < NR; i++) slr.push(DD.line(gGrid, GX, cy(i), MX, cy(i), C.blue, 1));
  var dots = [];
  for (i = 0; i < NR; i++) { dots.push([]); for (j = 0; j < NC; j++) dots[i].push(s('circle', { cx: cx(j), cy: cy(i), r: 3, fill: C.dim }, gGrid)); }
  var hit = s('rect', { x: GX, y: GY, width: GW, height: GH, fill: 'transparent' }, svg);

  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function base(boardOp) {
    clear(gDyn); clear(gPanel);
    gBoard.setAttribute('opacity', boardOp);
    dl.forEach(function (l) { DD.set(l, { stroke: C.orange, 'stroke-width': 1, opacity: 0.45, y1: boardOp < 0.5 ? GY - 8 : 90 }); });
    slr.forEach(function (l) { DD.set(l, { stroke: C.blue, 'stroke-width': 1, opacity: 0.45, x2: boardOp < 0.5 ? GX + GW + 8 : MX }); });
    src.forEach(function (r) { r.setAttribute('fill', '#1c2330'); });
    dots.forEach(function (row) { row.forEach(function (d) { DD.set(d, { r: 3, fill: C.dim, opacity: 1 }); }); });
    [wD2, wD3, wSel, wEn, wA].forEach(function (w) { w.setAttribute('opacity', 0.9); });
    pinT.forEach(function (t) { tint(t, '#8b949e'); });
    hit.style.cursor = 'default';
    title.textContent = boardOp < 0.5 ? '32 條驅動線（下層軟板）；感測墊在這裡橫著畫' : '4 顆移位暫存器 74HC595，共 32 個輸出，各接一條驅動線';
  }
  function select(i0, j0) {
    dl.forEach(function (l, k) { DD.set(l, k === j0 ? { 'stroke-width': 3, opacity: 1 } : { 'stroke-width': 1, opacity: 0.22 }); });
    slr.forEach(function (l, k) { DD.set(l, k === i0 ? { 'stroke-width': 3, opacity: 1 } : { 'stroke-width': 1, opacity: 0.22 }); });
    src.forEach(function (r, k) { r.setAttribute('fill', k === j0 ? C.yellow : '#1c2330'); });
  }

  var sel = { i: 5, j: 20 }, cur = 0, nb = 1;

  /* ---------- step 1 ---------- */
  function stepCount() {
    base(0.12);
    var L = 20, BX = 190;
    T(gPanel, L, 372, '一個點拉一條線', 'lab');
    var b1 = s('rect', { x: BX, y: 358, width: 0, height: 18, rx: 3, fill: C.red }, gPanel);
    var t1 = tint(T(gPanel, BX + 8, 373, '384 條，另加共用線', 'num'), C.yellow);
    T(gPanel, L, 412, '橫線和直線交叉', 'lab');
    var b2 = s('rect', { x: BX, y: 398, width: 0, height: 18, rx: 3, fill: C.green }, gPanel);
    var t2 = tint(T(gPanel, BX + 8, 413, '12 + 32 = 44 條', 'num'), C.yellow);
    T(gPanel, L, 452, '每個交叉點就是一個觸覺點：12 × 32 = 384 個。上層軟板出 12 條感測線，下層軟板出 32 條驅動線。', 'sm');
    T(gPanel, L, 474, '線數為本站計算；長條的長度按線數比例畫。', 'sm');
    st.anim(1100, function (t) {
      var w1 = 480 * t, w2 = 480 * 44 / 384 * t;
      b1.setAttribute('width', w1.toFixed(1)); b2.setAttribute('width', w2.toFixed(1));
      t1.setAttribute('x', (BX + w1 + 10).toFixed(1)); t2.setAttribute('x', (BX + w2 + 10).toFixed(1));
    });
  }

  /* ---------- step 2 ---------- */
  function flowPath(i0, j0) { return [[cx(j0), 90], [cx(j0), cy(i0)], [MX, cy(i0)]]; }
  function stepOne() {
    base(1);
    hit.style.cursor = 'pointer';
    var i0 = sel.i, j0 = sel.j;
    select(i0, j0);
    DD.set(dots[i0][j0], { r: 6, fill: C.yellow });
    tint(T(gDyn, cx(j0) + 7, 108, '5 V', 'sm'), C.yellow);
    T(gPanel, 20, 366, '一次只讀一個交叉點', 'hd');
    var a = T(gPanel, 20, 394, '第 ' + j0 + ' 條驅動線輸出', 'lab'); var a2 = tint(T(gPanel, 20 + a.getComputedTextLength() + 8, 394, '5 V', 'num'), C.yellow);
    T(gPanel, 20 + a.getComputedTextLength() + 8 + a2.getComputedTextLength() + 8, 394, '，其餘 31 條維持 0 V', 'lab');
    T(gPanel, 20, 420, '多工器只把第 ' + i0 + ' 條感測線接到 A0', 'lab');
    T(gPanel, 20, 446, 'A0 量到這條感測線的分壓；主要由交叉點（' + i0 + '，' + j0 + '）的薄膜電阻決定', 'lab');
    T(gPanel, 20, 474, '點一下格子可以換一個交叉點。編號從 0 開始：感測線 0–11，驅動線 0–31。', 'sm');
    var p = flowPath(i0, j0), L1 = cy(i0) - 90, L2 = MX - cx(j0), fd = [];
    for (var k = 0; k < 4; k++) fd.push(s('circle', { r: 4, fill: C.yellow }, gDyn));
    st.loop(function (t) {
      fd.forEach(function (d, k) {
        var u = ((t * 0.45 + k / 4) % 1) * (L1 + L2);
        if (u < L1) DD.set(d, { cx: p[0][0], cy: 90 + u }); else DD.set(d, { cx: cx(j0) + (u - L1), cy: cy(i0) });
      });
    });
  }

  /* ---------- step 3 ---------- */
  function stepScan() {
    base(1);
    T(gPanel, 20, 366, '韌體掃一幀的順序', 'hd');
    function pair(x, y, label, col) { var l = T(gPanel, x, y, label, 'lab'); return tint(T(gPanel, x + l.getComputedTextLength() + 8, y, '', 'num'), col); }
    var vi = pair(20, 394, '感測線 i =', C.blue), vm = pair(150, 394, '多工器通道 = i + 4 =', C.purple);
    var vj = pair(20, 420, '驅動線 j =', C.orange), vn = pair(150, 420, '讀數編號 = i × 32 + j =', C.yellow);
    T(gPanel, 20, 448, '每換一條感測線，先打 2 個時脈把「1」送上第 0 條驅動線；之後每讀一次再打 1 個。', 'sm');
    T(gPanel, 20, 470, '動畫放慢很多：論文說的 100 Hz，是每 10 毫秒掃完這 384 個點。', 'sm');
    var CX0 = 600;
    ['for i = 0 … 11：多工器選感測線 i', '  for j = 0 … 31：', '    讀 A0，送出 1 個位元組', '    「1」往下一條驅動線移一格'].forEach(function (ln, k) {
      var t = T(gPanel, CX0 + (ln.charAt(0) === ' ' ? (ln.charAt(2) === ' ' ? 28 : 14) : 0), 366 + k * 22, ln.replace(/^ +/, ''), 'sm'); tint(t, C.soft);
    });
    var mark = s('circle', { r: 6, fill: C.yellow }, gDyn), last = -1;
    function show(n) {
      var i0 = Math.floor(n / NC), j0 = n % NC, a, b;
      /* colour every crossing already read: from the PREVIOUS cursor position (it was never coloured while the cursor sat
         on it) up to n - 1, whatever the jump between two animation frames; a new frame starts again from 0 */
      if (n < last) { dots.forEach(function (row) { row.forEach(function (d) { d.setAttribute('fill', C.dim); }); }); last = 0; }
      for (a = Math.max(0, last); a < n; a++) dots[Math.floor(a / NC)][a % NC].setAttribute('fill', C.teal);
      last = n;
      select(i0, j0);
      DD.set(mark, { cx: cx(j0), cy: cy(i0) });
      vi.textContent = String(i0); vm.textContent = String(i0 + 4); vj.textContent = String(j0); vn.textContent = String(n);
    }
    if (DD.reduce) { show(180); return; }                /* static mid-scan picture; loop() would redraw t = 0 */
    show(0);
    st.loop(function (t) { show(Math.min(NR * NC - 1, Math.floor((t % 13.5) * 30))); });
  }

  /* ---------- step 4 ---------- */
  function stepPins() {
    base(1);
    pinT.forEach(function (t) { tint(t, C.ink); });
    [wD2, wD3].forEach(function (w) { w.setAttribute('stroke-width', 3); });
    T(gPanel, 20, 364, '32×16 讀取板的掃描電路，用到 Arduino 的 8 支訊號腳', 'hd');
    var rows = [[C.orange, 'D2 資料、D3 時脈', '2 支腳 → 4 顆移位暫存器 → 32 條驅動線'],
      [C.purple, 'D4–D7 選通道、D8 啟用', '5 支腳 → 多工器 → 12 條感測線（最多 16 條）'],
      [C.blue, 'A0', '1 支腳 ← 被選到的那條感測線的電壓']];
    rows.forEach(function (r, k) {
      s('rect', { x: 20, y: 378 + k * 22, width: 12, height: 12, rx: 2, fill: r[0] }, gPanel);
      T(gPanel, 40, 389 + k * 22, r[1], 'lab'); T(gPanel, 250, 389 + k * 22, r[2], 'lab');
    });
    tint(T(gPanel, 20, 460, '2 + 5 + 1 = 8', 'num'), C.yellow);
    T(gPanel, 150, 460, '本站依官方電路圖計數，不含電源和地。同一塊板最多可讀 16 × 32 = 512 個點。', 'sm');
    T(gPanel, 20, 482, '韌體另外把 D9 設成輸出：那是留給 32×32 讀取板第二顆多工器的控制腳，這塊板上沒有接。', 'sm');
    st.loop(function (t) { var k = Math.floor(t * 6) % NC; src.forEach(function (r, q) { r.setAttribute('fill', q === k ? C.yellow : '#1c2330'); }); });
  }

  /* ---------- step 5 ---------- */
  /* candidate neighbour columns: at least 3 remain after dropping any within 2 columns of the selected drive line
     (so the "3 個" choice always shows 3, and the 0 V / 5 V labels never sit on each other) */
  var NBJ = [8, 14, 27, 20, 2];
  function par(a, b) { return a * b / (a + b); }
  function stepNeighbour() {
    base(1);
    hit.style.cursor = 'pointer';
    var i0 = sel.i, j0 = sel.j, R = 10000, R1 = 10000, k;
    select(i0, j0);
    DD.set(dots[i0][j0], { r: 6, fill: C.yellow });
    var others = NBJ.filter(function (q) { return Math.abs(q - j0) > 2; }).slice(0, nb);
    others.forEach(function (q) {
      DD.set(dots[i0][q], { r: 6, fill: C.red });
      DD.set(dl[q], { stroke: C.red, 'stroke-width': 2, opacity: 0.9 });
      tint(T(gDyn, cx(q) + 7, 108, '0 V', 'sm'), C.red);
    });
    tint(T(gDyn, cx(j0) + 7, 108, '5 V', 'sm'), C.yellow);
    var low = R1; for (k = 0; k < others.length; k++) low = par(low, R);
    var v = 5 * low / (R + low), cnt = Math.min(1023, Math.floor(1024 * low / (R + low))), b = cnt >> 2;
    T(gPanel, 20, 366, others.length ? '同一條感測線上，還有別的點被壓著' : '同一條感測線上，目前只有黃點被壓', 'hd');
    T(gPanel, 20, 392, others.length ? '紅點的驅動線是 0 V，等於在 R1 旁邊多接了幾條通往地的路，A0 的電壓被拉低。' : '沒有額外分流，兩邊讀數相同。選 1 個或 3 個，看其他被壓的點怎麼把 A0 的電壓拉低。', 'lab');
    T(gPanel, 20, 422, '黃點單獨被壓', 'lab'); tint(T(gPanel, 150, 422, '2.50 V → 位元組 128', 'num'), C.yellow);
    T(gPanel, 400, 422, '加上 ' + others.length + ' 個被壓的紅點', 'lab');
    tint(T(gPanel, 580, 422, v.toFixed(2) + ' V → 位元組 ' + b, 'num'), others.length ? C.red : C.yellow);
    T(gPanel, 20, 450, '每個被壓的點都當成 10 kΩ（示意）；算式為本站依電路圖推算：A0 = 5 V × (R1 ∥ 鄰居) ÷ (R + R1 ∥ 鄰居)。', 'sm');
    T(gPanel, 20, 472, '官方教材提到這個現象，兩篇論文都沒有量化它。', 'sm');
    var fd = [];
    others.forEach(function () { fd.push(s('circle', { r: 3.5, fill: C.red }, gDyn)); });
    st.loop(function (t) {
      fd.forEach(function (d, q) {
        var jq = others[q], L1 = Math.abs(cx(jq) - cx(j0)), L2 = cy(i0) - 96, u = ((t * 0.5 + q * 0.3) % 1) * (L1 + L2), dir = jq < j0 ? -1 : 1;
        if (u < L1) DD.set(d, { cx: cx(j0) + dir * u, cy: cy(i0) }); else DD.set(d, { cx: cx(jq), cy: cy(i0) - (u - L1) });
      });
    });
  }

  var ch = st.choice({ label: '同一條線上其他被壓的點', items: [{ label: '0 個', value: 0 }, { label: '1 個', value: 1 }, { label: '3 個', value: 3 }], initial: 1,
    onpick: function (v) { nb = v; if (cur === 4) { st.stopAll(); stepNeighbour(); } } });
  var chEl = st.bar.querySelector('.dd-choice'); chEl.style.display = 'none';

  hit.addEventListener('click', function (ev) {
    if (cur !== 1 && cur !== 4) return;
    var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 900, y = (ev.clientY - r.top) / r.height * st.H;
    sel.j = DD.clamp(Math.floor((x - GX) / CELL), 0, NC - 1); sel.i = DD.clamp(Math.floor((y - GY) / CELL), 0, NR - 1);
    st.stopAll(); (cur === 1 ? stepOne : stepNeighbour)();
  });

  var fns = [stepCount, stepOne, stepScan, stepPins, stepNeighbour];
  var says = [
    '384 個觸覺點如果一點拉一條線，要 384 條。改成 12 條橫線和 32 條直線交叉，每個交叉點是一個觸覺點，只要 44 條。',
    '一次只讀一個點：多工器接通一條感測線，同一時間只有一條驅動線輸出 5 V、其餘 0 V。A0 量到的是這條感測線的分壓，主要由那個交叉點決定。',
    '韌體的真實順序：外圈用多工器選一條感測線，內圈讓一個「1」沿 32 條驅動線一格一格移過去，每移一步讀一次 A0、送出一個位元組。',
    '32 條驅動線由 4 顆串在一起的移位暫存器推動，佔 2 支腳；多工器佔 5 支；加上 A0，32×16 讀取板的掃描電路用到 Arduino 的 8 支訊號腳。',
    '副作用：沒被選到的驅動線都是 0 V，同一條感測線上其他被壓的點會把電壓往下拉。讀數不只取決於被選的那一點。'
  ];
  st.stepper(says.map(function (say, k) {
    return { say: say, enter: function () { cur = k; chEl.style.display = k === 4 ? '' : 'none'; [wD2, wD3].forEach(function (w) { w.setAttribute('stroke-width', 2); }); fns[k](); } };
  }));
});
