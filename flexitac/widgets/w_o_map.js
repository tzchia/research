/* o_map: one-screen map of the FlexiTac project — pad → taxel → readout → frames → policy → three research lines.
 * Real numbers (yellow): V2 pad 12 × 32 taxels, 2 mm pitch, < 1 mm thick (tech report Sec. 2.1–2.2), 10-bit ADC sent as 8-bit
 * (firmware 32_16_fast.ino L68–72), 100 Hz (tech report Sec. 2.3). The contact blob, layout and frame contents are 示意. */
DD.register('o_map', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  var COLS = 12, ROWS = 32, CELL = 6, PX = 40, PY = 110;          /* pad drawn 72 × 192 px */
  function press(c, r, k) {                                      /* 示意 contact blob, 0..1 */
    var dx = (c - 5.5) / 3.2, dy = (r - 10) / 4.2;
    return k * Math.exp(-(dx * dx + dy * dy));
  }
  function heat(v) {                                             /* dark → teal → yellow */
    var a = DD.clamp(v, 0, 1);
    var r = Math.round(DD.lerp(28, 244, a)), g = Math.round(DD.lerp(35, 211, a)), b = Math.round(DD.lerp(48, 69, a * a));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function pad(k, parent, x, y, cell) {
    var cells = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      cells.push(s('rect', { x: x + c * cell, y: y + r * cell, width: cell - 1, height: cell - 1, fill: heat(press(c, r, k)) }, parent));
    }
    return cells;
  }
  function box(x, y, w, h, label, sub, col) {
    s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: '#10151c', stroke: col || C.line, 'stroke-width': 1.5 }, root);
    tint(T(root, x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 5), label, 'lab', 'middle'), col || C.soft);
    if (sub) T(root, x + w / 2, y + h / 2 + 16, sub, 'sm', 'middle');
  }

  function scene(step) {
    clear();
    T(root, 20, 30, '從一片薄墊到機器人學習：這一頁的路線', 'hd');
    T(root, 880, 30, '接觸形狀、版面、畫面內容為示意', 'sm', 'end');

    /* 1 — the pad on a finger */
    T(root, PX - 14, 62, '夾爪指面上的感測墊', 'sm');
    tint(T(root, PX - 14, 84, '第二代：12 × 32 = 384 點', 'num'), C.yellow);
    s('rect', { x: PX - 14, y: PY - 12, width: COLS * CELL + 28, height: ROWS * CELL + 24, rx: 10, fill: '#1c2330', stroke: C.line }, root);
    var cells = pad(0, root, PX, PY, CELL);
    var ox0 = PX + COLS * CELL + 62, ox1 = PX + 6 * CELL, oy = PY + 10.5 * CELL;      /* ends centred on the hot spot (face-on view) */
    var obj = s('circle', { cx: ox0, cy: oy, r: 22, fill: 'none', stroke: C.orange, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, root);
    tint(T(root, PX + COLS * CELL + 22, oy + 44, '被夾的物體', 'sm'), C.orange);
    T(root, PX + COLS * CELL + 22, oy + 62, '（正面看）', 'sm');
    T(root, PX - 14, PY + ROWS * CELL + 36, '間距 2 mm', 'sm');
    T(root, PX - 14, PY + ROWS * CELL + 54, '厚度不到 1 mm', 'sm');
    function pressAnim(t) {      /* first half: the object moves onto the pad; second half: readings rise (no heat before contact) */
      var move = Math.min(1, t / 0.5), load = Math.max(0, (t - 0.5) / 0.5);
      cells.forEach(function (el, i) { el.setAttribute('fill', heat(press(i % COLS, Math.floor(i / COLS), load))); });
      obj.setAttribute('cx', DD.lerp(ox0, ox1, move).toFixed(1));
    }
    if (step === 0) { pressAnim(0); st.anim(1800, pressAnim); return; }
    pressAnim(1);

    /* 2 — one taxel: pressure → resistance → voltage → number */
    var zx = 252, zy = 62;
    DD.line(root, PX + 6 * CELL, PY + 10 * CELL, zx, zy + 70, C.dim, 1.2, '3 4');
    s('rect', { x: zx, y: zy, width: 188, height: 176, rx: 8, fill: '#10151c', stroke: C.line }, root);
    T(root, zx + 94, zy + 24, '放大其中一點', 'sm', 'middle');
    var chain = [['壓力', C.orange], ['薄膜電阻變小', C.blue], ['電壓變大', C.teal], ['ADC 讀成數字', C.yellow]];
    chain.forEach(function (it, i) {
      var y = zy + 56 + i * 36;
      tint(T(root, zx + 94, y, it[0], 'lab', 'middle'), it[1]);
      if (i < chain.length - 1) DD.arrow(svg, root, zx + 94, y + 9, zx + 94, y + 21, C.dim, 1.5);
    });
    tint(T(root, zx + 94, zy + 198, '10 位元讀取，傳 8 位元（0–255）', 'sm', 'middle'), C.soft);
    if (step === 1) return;

    /* 3 — readout board + stream */
    var bx = 230, by = 356;
    DD.arrow(svg, root, PX + COLS * CELL + 16, PY + ROWS * CELL - 6, bx - 6, by + 30, C.mute, 2);
    T(root, 196, by - 8, '排線', 'sm', 'middle');
    box(bx, by, 200, 62, '讀取板＋Arduino Nano', '輪流掃過所有交叉點', C.blue);
    DD.arrow(svg, root, bx + 200, by + 31, 488, by + 31, C.mute, 2);
    T(root, bx + 200, by + 82, '經 USB 序列埠送出', 'sm', 'end');
    var fx = 496, fy = 318;
    for (var k = 3; k >= 0; k--) {
      var g = s('g', { transform: 'translate(' + (fx + k * 9) + ',' + (fy - k * 9) + ')', opacity: k === 0 ? 1 : 0.55 }, root);
      s('rect', { x: -3, y: -3, width: COLS * 3 + 6, height: ROWS * 3 + 6, rx: 3, fill: '#0d1117', stroke: C.line }, g);
      pad(k === 0 ? 1 : 0.6 - k * 0.15, g, 0, 0, 3);
    }
    tint(T(root, fx + 30, fy + ROWS * 3 + 28, '一張接一張的壓力圖', 'num', 'middle'), C.yellow);
    T(root, fx + 30, fy + ROWS * 3 + 46, '技術報告寫的規格：100 Hz', 'sm', 'middle');
    if (step === 2) return;

    /* 4 — policy with vision */
    var px = 596, py = 176;
    DD.arrow(svg, root, fx + 66, fy - 8, px + 40, py + 66, C.mute, 2);
    box(px, py - 106, 124, 44, '相機畫面', null, C.purple);
    DD.arrow(svg, root, px + 62, py - 62, px + 62, py - 6, C.mute, 2);
    box(px, py, 124, 60, '策略模型', '看＋摸 → 動作', C.green);
    if (step === 3) return;

    /* 5 — three research lines + the design tool */
    var lx = 748, lines = [['3D-ViTac', '第一代｜3D 點雲', 70], ['Touch in the Wild', '第二代｜手持收資料', 150], ['VT-Refine', '第二代｜模擬微調', 230]];
    lines.forEach(function (ln) {
      DD.arrow(svg, root, px + 124, py + 30, lx - 4, ln[2] + 26, C.dim, 1.5);
      box(lx, ln[2], 140, 52, ln[0], ln[1], C.green);
    });
    box(lx, 340, 140, 52, 'FlexiTac-Gen', '自訂外形的設計工具', C.orange);
    T(root, lx + 70, 412, '夾爪不是長方形時用', 'sm', 'middle');
  }

  st.stepper([
    { say: '先看硬體：一片貼在夾爪指面上的薄墊。第二代的標準版排了 12 × 32 個觸覺點，物體壓上來，被壓到的點就有讀數。', enter: function () { scene(0); } },
    { say: '每個點的原理一樣：壓力讓夾在中間的薄膜電阻變小，電路把它變成電壓，再讀成一個數字。', enter: function () { scene(1); } },
    { say: '讀取板輪流掃過每個交叉點，把整張壓力圖經 USB 傳給電腦。技術報告寫的規格是每秒 100 張。', enter: function () { scene(2); } },
    { say: '壓力圖和相機畫面一起交給策略模型。相機被夾爪擋住時，觸覺還知道有沒有夾到、夾在哪裡。', enter: function () { scene(3); } },
    { say: '同一系列的感測墊支撐了三條研究線：3D-ViTac 用第一代，另兩篇用第二代，讀取規格要分開看。外加一個改外形的設計工具。', enter: function () { scene(4); } }
  ]);
});
