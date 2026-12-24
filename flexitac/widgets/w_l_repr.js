/* l_repr: one pressure frame, four ways to hand it to a policy (the four routes of the FlexiTac docs'
 * imitation-learning page). Numbers in yellow come from the docs / papers / code (see parts/l/FACTS.md §R).
 * The contact pattern, the little scene, point positions and box layout are 示意. */
DD.register('l_repr', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function vir(v) {                                   /* dark purple → teal → yellow */
    var a = DD.clamp(v, 0, 1), k = a < 0.5 ? a * 2 : (a - 0.5) * 2;
    var A = a < 0.5 ? [52, 28, 84] : [33, 144, 140], B = a < 0.5 ? [33, 144, 140] : [253, 231, 37];
    return 'rgb(' + Math.round(DD.lerp(A[0], B[0], k)) + ',' + Math.round(DD.lerp(A[1], B[1], k)) + ',' + Math.round(DD.lerp(A[2], B[2], k)) + ')';
  }
  var COLS = 12, ROWS = 32, PX = 44, PY = 92, CELL = 6;
  function press(c, r) {                              /* 示意: a slanted line of contact */
    if (r < 3 || r > 28) return 0;
    var d = Math.abs((c - 5.5) - 0.3 * (r - 15.5)) / 1.044;
    return Math.exp(-d * d / 1.1);
  }
  function box(x, y, w, h, label, sub, col) {
    s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: '#10151c', stroke: col || C.line, 'stroke-width': 1.5 }, root);
    tint(T(root, x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 5), label, 'lab', 'middle'), col || C.soft);
    if (sub) T(root, x + w / 2, y + h / 2 + 15, sub, 'sm', 'middle');
  }
  function vec(x, y, n, col, w) {                     /* a feature vector drawn as a row of cells */
    for (var i = 0; i < n; i++) s('rect', { x: x + i * (w || 9), y: y, width: (w || 9) - 2, height: 14, rx: 2, fill: col, opacity: 0.35 + 0.6 * ((i * 7) % 5) / 4 }, root);
  }
  function notes(lines) {
    DD.line(root, 20, 352, 880, 352, C.line, 1);
    lines.forEach(function (l, i) {
      var t = T(root, 20, 378 + i * 22, l[0], 'sm'); tint(t, C.yellow);
      T(root, 142, 378 + i * 22, l[1], 'sm').style.fill = C.soft;
    });
  }
  function left(mask) {
    T(root, 20, 30, '同一個接觸，四種交給策略的方式', 'hd');
    T(root, 880, 30, '接觸形狀、場景、點的位置為示意', 'sm', 'end');
    T(root, 20, 62, '一格壓力圖', 'lab');
    tint(T(root, 20, 82, '12 × 32 = 384', 'num'), C.yellow);
    s('rect', { x: PX - 10, y: PY - 6, width: COLS * CELL + 20, height: ROWS * CELL + 12, rx: 8, fill: '#1c2330', stroke: C.line }, root);
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var m = mask && mask(c, r);
      s('rect', { x: PX + c * CELL, y: PY + r * CELL, width: CELL - 1, height: CELL - 1, fill: m ? '#5a6472' : vir(press(c, r)) }, root);
    }
    T(root, 20, 306, '歪著被夾住的', 'sm');
    T(root, 20, 324, '細棒（示意）', 'sm');
  }
  function flow(x1, y1, x2, y2, col) { return DD.arrow(svg, root, x1, y1, x2, y2, col || C.mute, 2); }

  /* ---- step 1: two basic forms ---- */
  function forms() {
    clear(); left();
    box(210, 60, 320, 250, '', null, C.line);
    tint(T(root, 226, 86, '① 留在 2D：一張小圖', 'lab'), C.teal);
    for (var r = 0; r < ROWS; r += 1) for (var c = 0; c < COLS; c++) s('rect', { x: 236 + c * 4, y: 104 + r * 4, width: 3.2, height: 3.2, fill: vir(press(c, r)) }, root);
    T(root, 300, 122, '知道「哪幾格」受力，', 'sm');
    T(root, 300, 142, '和接觸的形狀。', 'sm');
    T(root, 300, 174, '圖裡沒有這片墊此刻在空間', 'sm');
    T(root, 300, 194, '的哪裡、朝哪邊；要推估，還得', 'sm');
    T(root, 300, 214, '結合關節角或末端位姿等資訊。', 'sm');
    T(root, 226, 268, '用 MLP（攤平成 384 個數）', 'sm');
    T(root, 226, 288, '或小型 CNN（當單通道影像）讀', 'sm');

    box(552, 60, 328, 250, '', null, C.line);
    tint(T(root, 568, 86, '② 抬到 3D：每格一個點', 'lab'), C.purple);
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var v = press(c, r);
      s('circle', { cx: 578 + r * 3.1 + c * 1.6, cy: 190 - r * 1.5 + c * 3.4, r: v > 0.15 ? 2 : 1.3, fill: v > 0.15 ? vir(v) : '#7a5fc0' }, root);
    }
    T(root, 706, 122, '每格變成', 'sm');
    tint(T(root, 706, 144, '(x, y, z, 讀值)', 'num'), C.yellow);
    T(root, 706, 174, '位置由關節角做', 'sm');
    T(root, 706, 194, 'forward kinematics', 'sm');
    T(root, 706, 214, '算出來，直接寫進資料。', 'sm');
    T(root, 568, 268, '和相機點雲放在同一個座標系，', 'sm');
    T(root, 568, 288, '用點雲編碼器（PointNet 類）讀', 'sm');
    flow(132, 180, 206, 180, C.mute);
    notes([['說明文件的提醒', '「哪一種比較好，要在你的任務上測」；它只把兩種形式和各自的前提列出來。'],
      ['正規化', '說明文件：現行讀取程式有接觸後把整格除以自己的峰值，留得住形狀、留不住壓得多重。'],
      ['接下來四步', '分開編碼、同一個 3D 空間、預訓練特徵、各自成策略再合議：每一步都是同一格圖。']]);
  }

  /* ---- step 2: separate encoder ---- */
  function separate() {
    clear(); left();
    box(210, 62, 110, 44, '相機影像', null, C.blue);
    flow(322, 84, 356, 84, C.blue);
    box(360, 62, 150, 44, '影像編碼器', 'ResNet-18', C.blue);
    flow(132, 180, 346, 180, C.teal);
    T(root, 240, 172, '整張圖', 'sm', 'middle');
    box(350, 148, 190, 64, '小型 CNN', '3 層 3×3 卷積＋2 層全連接', C.teal);
    box(210, 250, 110, 44, '關節角', null, C.soft);
    flow(512, 84, 640, 130, C.blue);
    flow(542, 180, 640, 180, C.teal);
    flow(322, 272, 640, 232, C.mute);
    vec(556, 190, 8, C.teal);
    tint(T(root, 590, 222, '一個向量', 'sm', 'middle'), C.teal);
    box(644, 100, 120, 160, '策略', 'ACT／Diffusion', C.orange);
    T(root, 704, 222, '特徵在這裡', 'sm', 'middle');
    T(root, 704, 240, '才碰在一起', 'sm', 'middle');
    flow(766, 180, 800, 180, C.orange);
    tint(T(root, 842, 176, '一串', 'lab', 'middle'), C.orange);
    tint(T(root, 842, 196, '動作', 'lab', 'middle'), C.orange);
    T(root, 445, 232, '卷積通道 32／64／128', 'sm', 'middle');
    notes([['分開編碼', '最省事：不必把墊子和相機校正到同一個座標系。LeFlexiTac 的 ACT 把 512 個數展成 4 個 token，'],
      ['', 'Diffusion Policy 則取 64 個數；兩者都和影像特徵一起進策略（依 FlexiTac 說明文件）。'],
      ['前提', '圖上的形狀本身就夠用。Touch in the Wild 的「去掉 cross-attention」對照組也是這種接法（CNN → 512 維）。']]);
  }

  /* ---- step 3: one 3D space ---- */
  function seed(n) { var x = n; return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
  function space3d() {
    clear(); left();
    var rnd = seed(7), i, r, c;
    T(root, 230, 62, '機器人基座座標系', 'sm');
    for (i = 0; i < 130; i++) {                       /* camera points: table + a rod (示意) */
      var u = rnd(), w = rnd();
      s('circle', { cx: 232 + u * 250 + w * 40, cy: 270 - w * 60 + u * 10, r: 2, fill: C.blue, opacity: 0.55 }, root);
    }
    for (i = 0; i < 40; i++) { u = rnd(); s('circle', { cx: 250 + u * 230 + (rnd() - 0.5) * 6, cy: 196 - u * 82 + (rnd() - 0.5) * 6, r: 2, fill: C.blue, opacity: 0.9 }, root); }
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var v = press(c, r);
      s('circle', { cx: 300 + r * 4.4 + c * 2.0, cy: 190 - r * 2.3 + c * 4.6, r: v > 0.15 ? 2.4 : 1.4, fill: v > 0.15 ? vir(v) : '#7a5fc0', opacity: v > 0.15 ? 1 : 0.8 }, root);
    }
    flow(132, 180, 290, 196, C.purple);
    T(root, 206, 168, '每格一個點', 'sm', 'middle');
    tint(T(root, 232, 322, '● 相機點', 'sm'), C.blue);
    tint(T(root, 320, 322, '● 觸覺點（顏色＝讀值）', 'sm'), C.purple);
    /* point table */
    var tx = 540, ty = 70, cw = [44, 44, 44, 66, 64], hd = ['x', 'y', 'z', '讀值', '種類'], x = tx;
    hd.forEach(function (h, k) { T(root, x + cw[k] / 2, ty, h, 'sm', 'middle'); x += cw[k]; });
    [['·', '·', '·', '空', '相機', C.blue], ['·', '·', '·', '空', '相機', C.blue], ['·', '·', '·', '0.83', '觸覺', C.purple], ['·', '·', '·', '0', '觸覺', C.purple]].forEach(function (row, j) {
      var y = ty + 12 + j * 26; x = tx;
      s('rect', { x: tx - 4, y: y, width: 270, height: 22, rx: 4, fill: '#10151c', stroke: row[5], 'stroke-opacity': 0.6 }, root);
      for (var k = 0; k < 5; k++) { tint(T(root, x + cw[k] / 2, y + 16, row[k], k === 3 && j === 2 ? 'tk' : 'sm', 'middle'), k === 4 ? row[5] : C.soft); x += cw[k]; }
    });
    T(root, tx + 270, ty + 132, '0.83 為示意', 'sm', 'end');
    flow(500, 200, 536, 232, C.mute);
    box(540, 214, 156, 54, '點雲編碼器', 'PointNet／PointNet++', C.purple);
    flow(698, 241, 716, 241, C.mute);
    box(720, 214, 90, 54, '策略', 'Diffusion', C.orange);
    flow(812, 241, 834, 241, C.orange);
    tint(T(root, 860, 246, '動作', 'lab', 'middle'), C.orange);
    tint(T(root, 540, 300, '512 ＋ 4 × 256 ＝ 1,536 點', 'num'), C.yellow);
    T(root, 540, 322, '3D-ViTac（16 × 16 的墊，雙臂 4 指）', 'sm');
    notes([['同一個 3D 空間', '接觸「在場景的哪裡」直接寫進資料；一個編碼器同時看相機點和觸覺點。'],
      ['前提', '關節角、墊子在夾爪上的位置、相機外參都要準，兩種點才會落在同一個座標系。'],
      ['另一組數字', 'VT-Refine 用 12 × 32 的墊：512 ＋ 4 × 384 ＝ 2,048 點（依說明文件）。下一節細看 3D-ViTac。']]);
  }

  /* ---- step 4: pretrained features ---- */
  function pretrained() {
    clear();
    left(function (c, r) { return ((Math.floor(c / 4) * 5 + Math.floor(r / 4) * 3) % 7) < 4; });
    T(root, 142, 306, '灰＝預訓練時', 'sm');
    T(root, 142, 324, '被遮住的小塊', 'sm');
    box(210, 62, 110, 44, '相機影像', null, C.blue);
    flow(322, 84, 386, 130, C.blue);
    flow(132, 180, 386, 180, C.teal);
    box(390, 100, 190, 160, '', null, C.green);
    tint(T(root, 485, 124, '視覺＋觸覺聯合編碼器', 'lab', 'middle'), C.green);
    T(root, 485, 146, 'CLIP ViT-B/16 ＋ 3 層 CNN', 'sm', 'middle');
    T(root, 485, 164, '＋ cross-attention', 'sm', 'middle');
    tint(T(root, 485, 200, '第一階段：預訓練資料集', 'sm', 'middle'), C.green);
    tint(T(root, 485, 220, '逾 260 萬組影像–觸覺配對', 'sm', 'middle'), C.yellow);
    T(root, 485, 240, '學「把遮掉的觸覺補回來」', 'sm', 'middle');
    flow(582, 180, 640, 180, C.green);
    vec(594, 190, 4, C.green);
    box(644, 100, 120, 160, '策略', 'Diffusion Policy', C.orange);
    T(root, 704, 222, '第二階段：', 'sm', 'middle');
    T(root, 704, 240, '編碼器一起微調', 'sm', 'middle');
    flow(766, 180, 800, 180, C.orange);
    tint(T(root, 842, 176, '一串', 'lab', 'middle'), C.orange);
    tint(T(root, 842, 196, '動作', 'lab', 'middle'), C.orange);
    box(210, 250, 150, 44, '末端位姿＋夾爪開度', null, C.soft);
    flow(362, 272, 640, 244, C.mute);
    notes([['預訓練特徵', 'Touch in the Wild 的做法：先在大量沒有動作標籤的影像–觸覺配對上訓練編碼器，再接上策略。'],
      ['前提', '要先有又多又雜的配對資料（它用手持夾爪收了 2,700 多段示範），而且機器人上的感測配置要和收資料時一致。'],
      ['仍是 2D', '觸覺還是當一張圖讀；墊子在空間的位置沒有寫進輸入。後面兩節細看這條路。']]);
  }

  /* ---- step 5: policy consensus ---- */
  function consensus() {
    clear(); left();
    box(210, 62, 110, 44, '相機影像', null, C.blue);
    flow(322, 84, 386, 84, C.blue);
    box(390, 56, 170, 56, '視覺的擴散策略', '2 個', C.blue);
    flow(132, 180, 386, 216, C.teal);
    box(390, 188, 170, 56, '觸覺的擴散策略', '2 個', C.teal);
    flow(562, 84, 640, 130, C.blue);
    flow(562, 216, 640, 176, C.teal);
    T(root, 600, 76, '雜訊預測', 'sm', 'middle');
    T(root, 600, 240, '雜訊預測', 'sm', 'middle');
    box(644, 110, 130, 86, '加權相加', '每個去噪步驟', C.orange);
    box(644, 240, 130, 44, 'router 小網路', null, C.soft);
    flow(709, 238, 709, 200, C.mute);
    T(root, 790, 266, '給權重', 'sm');
    flow(776, 153, 806, 153, C.orange);
    tint(T(root, 846, 158, '動作', 'lab', 'middle'), C.orange);
    T(root, 210, 316, '兩種感覺各自先成策略，最後才合；用意是不讓觸覺被影像特徵蓋過去。', 'sm');
    notes([['各自成策略再合議', 'Policy Consensus 的主張：觸覺只在抓取那一瞬間重要時，接在一起的網路容易把它當雜訊。'],
      ['它自己的數字', '不透明袋取筆：只用視覺 35%、特徵串接 5%、合議 65%；說明文件註明論文沒有寫試驗次數。'],
      ['範圍', '本站這一條只依 FlexiTac 說明文件的轉述，沒有另外重算；說明文件稱它是四條裡最進階的一條。']]);
  }

  st.stepper([
    { say: '感測器每一刻給你一格 12 × 32 的壓力圖。交給策略之前要先決定：留在 2D 當一張小圖，還是把每一格抬到 3D 變成點。', enter: forms },
    { say: '路線一「分開編碼」：觸覺圖走自己的小 CNN，變成一個向量，在策略裡才和影像特徵碰面。最容易上手。', enter: separate },
    { say: '路線二「同一個 3D 空間」：每一格變成帶讀值的 3D 點，和相機點雲合成一朵，交給點雲編碼器。3D-ViTac 走這條。', enter: space3d },
    { say: '路線三「預訓練特徵」：先用大量影像–觸覺配對訓練一個聯合編碼器，再接上策略微調。Touch in the Wild 走這條。', enter: pretrained },
    { say: '路線四「各自成策略再合議」：視覺和觸覺各有自己的擴散策略，由一個小網路決定每一步聽誰多一點。', enter: consensus }
  ]);
});
