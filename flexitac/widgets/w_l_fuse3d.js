/* l_fuse3d: 3D-ViTac's unified visuo-tactile point cloud (arXiv 2410.24091, Sec. 4 + App. B.4).
 * Real numbers (yellow): 3 cameras, N_vis = 512, 16 × 16 = 256 taxels per finger, N_tac = 256 × N_finger (1,024 bimanual),
 * 1,536 points, PointNet++ layer sizes, 32.2 FPS / 30 Hz / 10 Hz. The scene (table, egg, finger shapes, camera
 * placement, point positions, contact blob, joint curves, tick phases) is 示意. */
DD.register('l_fuse3d', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function vir(v) {
    var a = DD.clamp(v, 0, 1), k = a < 0.5 ? a * 2 : (a - 0.5) * 2;
    var A = a < 0.5 ? [90, 60, 170] : [33, 144, 140], B = a < 0.5 ? [33, 144, 140] : [253, 231, 37];
    return 'rgb(' + Math.round(DD.lerp(A[0], B[0], k)) + ',' + Math.round(DD.lerp(A[1], B[1], k)) + ',' + Math.round(DD.lerp(A[2], B[2], k)) + ')';
  }
  function seed(n) { var x = n; return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }

  /* ---- 示意 scene: oblique view, units mm ---- */
  var S = 2.0, X0 = 56, Y0 = 392;
  function P(x, y, z) { return [X0 + S * (x + 0.8 * y), Y0 - S * (z + 0.35 * y)]; }
  var EGG = [85, 30, 28], ER = 22, G_OPEN = 96, G_CLOSED = 44, N = 16, PITCH = 3;
  function blob(i, j) { var dy = (i - 7.5) / 2.3, dz = (j - 6.8) / 2.6; return Math.exp(-(dy * dy + dz * dz)); }   /* 示意 contact */
  function visualPoints() {                             /* exactly 512 示意 points on table, egg and finger backs */
    var r = seed(11), pts = [], i, a, b;
    for (i = 0; i < 250; i++) pts.push(['t', r() * 170, r() * 60, 0]);
    for (i = 0; i < 110; i++) { a = r() * Math.PI * 2; b = Math.acos(1 - r() * 1.6); pts.push(['e', EGG[0] + ER * Math.sin(b) * Math.cos(a), EGG[1] - ER * 0.9 * Math.cos(b) * 0.5 - 4, EGG[2] + ER * 1.15 * Math.sin(b) * Math.sin(a)]); }
    for (i = 0; i < 152; i++) pts.push([i % 2 ? 'L' : 'R', 0, 4 + r() * 52, 4 + r() * 96]);
    return pts;
  }
  var VIS = visualPoints();
  function scene(g, o) {                                /* o: {gap, press 0..1, vis 0..1, tac bool, raw bool, labels bool} */
    var xl = EGG[0] - o.gap / 2, xr = EGG[0] + o.gap / 2, i, j, p, q;
    function quad(pts, attrs) { attrs.points = pts.map(function (a) { return a[0].toFixed(1) + ',' + a[1].toFixed(1); }).join(' '); return s('polygon', attrs, g); }
    quad([P(-6, -4, 0), P(176, -4, 0), P(176, 64, 0), P(-6, 64, 0)], { fill: '#1a212c', stroke: C.line });
    if (o.raw) {
      var r = seed(5);
      for (i = 0; i < 420; i++) { p = P(-60 + r() * 290, -30 + r() * 120, r() < 0.8 ? 0 : r() * 90); if (p[0] > 24 && p[0] < 556 && p[1] > 150 && p[1] < 446) s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 1.3, fill: C.dim, opacity: 0.55 }, g); }
      quad([P(-6, -4, 0), P(176, -4, 0), P(176, 64, 0), P(-6, 64, 0)], { fill: 'none', stroke: C.orange, 'stroke-dasharray': '5 4', 'stroke-width': 1.5 });
      quad([P(-6, -4, 104), P(176, -4, 104), P(176, 64, 104), P(-6, 64, 104)], { fill: 'none', stroke: C.orange, 'stroke-dasharray': '5 4', 'stroke-width': 1.5, opacity: 0.6 });
      [[-6, -4], [176, -4], [176, 64], [-6, 64]].forEach(function (c) { p = P(c[0], c[1], 0); q = P(c[0], c[1], 104); DD.line(g, p[0], p[1], q[0], q[1], C.orange, 1, '5 4').setAttribute('opacity', 0.6); });
    }
    function finger(x, front) {
      quad([P(x, 2, 2), P(x, 58, 2), P(x, 58, 104), P(x, 2, 104)], { fill: front ? 'rgba(40,48,62,0.55)' : 'rgba(40,48,62,0.85)', stroke: C.mute, 'stroke-width': 1.2 });
    }
    function visPts(kind, x) {
      VIS.forEach(function (v) {
        if (v[0] !== kind) return;
        p = P(kind === 'L' || kind === 'R' ? x : v[1], v[2], v[3]);
        s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 1.9, fill: C.blue, opacity: (0.85 * o.vis).toFixed(2) }, g);
      });
    }
    function tac(x, sign) {
      for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
        var v = o.press * blob(i, j) * (sign > 0 ? 1 : 0.8);
        p = P(x, 7.5 + i * PITCH, 7.5 + j * PITCH);
        s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: v > 0.12 ? 2.3 : 1.5, fill: v > 0.12 ? vir(v) : '#7a5fc0', opacity: v > 0.12 ? 1 : 0.75 }, g);
      }
    }
    if (o.vis > 0) visPts('t');
    finger(xl, false); if (o.vis > 0) visPts('L', xl - 1); if (o.tac) tac(xl, 1);
    p = P(EGG[0], EGG[1], EGG[2]);
    s('ellipse', { cx: p[0], cy: p[1], rx: ER * S * 0.82, ry: ER * S * 1.12, fill: 'rgba(255,166,87,0.10)', stroke: C.orange, 'stroke-width': 1.5 }, g);
    if (o.vis > 0) visPts('e');
    finger(xr, true); if (o.vis > 0) visPts('R', xr + 1); if (o.tac) tac(xr, -1);
    p = P(xl, 30, 104); q = P(xr, 30, 104);
    DD.line(g, p[0], p[1], q[0], q[1], C.mute, 5);
    DD.line(g, (p[0] + q[0]) / 2, p[1], (p[0] + q[0]) / 2, p[1] - 22, C.mute, 5);
    if (o.labels) {
      p = P(EGG[0], EGG[1], 0);
      tint(T(g, p[0] - 10, Y0 + 30, '被夾的物體', 'sm', 'middle'), C.orange);
    }
  }
  function head(title, note) {
    T(root, 20, 30, title, 'hd');
    T(root, 880, 30, note || '場景、點的位置、接觸形狀為示意', 'sm', 'end');
  }
  function cam(x, y, label, tx, ty) {
    s('rect', { x: x - 15, y: y - 9, width: 30, height: 18, rx: 4, fill: '#10151c', stroke: C.blue }, root);
    s('circle', { cx: x, cy: y, r: 4.5, fill: C.blue }, root);
    DD.line(root, x, y + 10, tx, ty, C.blue, 1, '3 5').setAttribute('opacity', 0.6);
    return label;
  }
  function rightCol(lines, y0) {
    lines.forEach(function (l, i) {
      var t = T(root, 580, (y0 || 92) + i * 24, l[0], l[1] || 'sm');
      if (l[2]) tint(t, l[2]);
    });
  }

  /* ---- step 1: visual points ---- */
  function visual() {
    clear(); head('第一半：相機看到的點');
    cam(110, 86, '', 180, 200); cam(300, 64, '', 300, 150); cam(500, 86, '', 440, 200);
    T(root, 300, 48, '上方相機', 'sm', 'middle');
    T(root, 110, 68, '近距離相機', 'sm', 'middle'); T(root, 500, 68, '近距離相機', 'sm', 'middle');
    var g = s('g', {}, root), o = { gap: G_OPEN, press: 0, vis: 0, tac: false, raw: true, labels: true };
    function draw() { while (g.firstChild) g.removeChild(g.firstChild); scene(g, o); }
    draw();
    st.anim(1500, function (t) { o.vis = t; draw(); });
    tint(T(root, 40, 470, '橘色虛線＝手動訂的工作區邊界框；灰點＝合併後、裁切前的原始點（只畫一部分）', 'sm'), C.soft);
    rightCol([['① 合併', 'lab', C.blue], ['三台深度相機的點雲合成一朵', 'sm'], ['② 裁切', 'lab', C.blue], ['只留工作區（邊界框是手動訂的）', 'sm'],
      ['③ 降取樣', 'lab', C.blue], ['用 farthest point sampling 取', 'sm'], ['N_vis = 512 點', 'num'], ['④ 轉座標', 'lab', C.blue], ['轉到機器人基座座標系', 'sm'],
      ['', 'sm'], ['每點寫成 (x, y, z, 空)：', 'sm'], ['第 4 格留空，只為了和觸覺點同形狀', 'sm']]);
  }

  /* ---- step 2: tactile points ---- */
  function tactile() {
    clear(); head('第二半：每個 taxel 也變成一個點');
    var g = s('g', {}, root), o = { gap: G_OPEN, press: 0, vis: 0.25, tac: true, raw: false, labels: true };
    function draw() { while (g.firstChild) g.removeChild(g.firstChild); scene(g, o); }
    var cells = [], fx = 760, fy = 306, cs = 6, i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) cells.push(s('rect', { x: fx + i * cs, y: fy + (N - 1 - j) * cs, width: cs - 1, height: cs - 1, fill: vir(0) }, root));
    T(root, 580, 330, '同一刻這片墊的', 'sm'); T(root, 580, 350, '壓力圖（2D）', 'sm');
    tint(T(root, 580, 376, '16 × 16', 'num'), C.yellow);
    function frame() { cells.forEach(function (el, k) { el.setAttribute('fill', vir(o.press * blob(k % N, Math.floor(k / N)))); }); }
    draw(); frame();
    st.anim(2200, function (t) {
      var a = DD.clamp(t / 0.6, 0, 1), b = DD.clamp((t - 0.6) / 0.4, 0, 1);
      o.gap = DD.lerp(G_OPEN, G_CLOSED, a); o.press = b; draw(); frame();
    });
    tint(T(root, 40, 470, '紫點＝沒受力的 taxel（讀值 0 也留著）；變黃＝讀值變大。夾爪合上的過程為示意。', 'sm'), C.soft);
    rightCol([['位置', 'lab', C.purple], ['由手臂關節角做 forward kinematics', 'sm'], ['算出夾爪在哪，再推到每一格', 'sm'],
      ['讀值', 'lab', C.purple], ['放在第 4 格：(x, y, z, 讀值)', 'sm'], ['數量', 'lab', C.purple], ['每指 16 × 16 = 256 點', 'num'], ['N_tac = 256 × 手指數', 'num'], ['單臂 2 指、雙臂 4 指 → 1,024', 'sm']]);
  }

  /* ---- step 3: merge ---- */
  function merge() {
    clear(); head('合成一朵點雲');
    var g = s('g', {}, root);
    scene(g, { gap: G_CLOSED, press: 1, vis: 1, tac: true, raw: false, labels: false });
    var tx = 580, ty = 78, cw = [40, 40, 40, 70, 90], hd = ['x', 'y', 'z', '第 4 格', 'one-hot 種類'], x = tx;
    hd.forEach(function (h, k) { T(root, x + cw[k] / 2, ty, h, 'sm', 'middle'); x += cw[k]; });
    [['·', '·', '·', '空', '視覺', C.blue], ['·', '·', '·', '空', '視覺', C.blue], ['·', '·', '·', '讀值', '觸覺', C.purple], ['·', '·', '·', '讀值', '觸覺', C.purple]].forEach(function (row, j) {
      var y = ty + 12 + j * 28; x = tx;
      s('rect', { x: tx - 4, y: y, width: 288, height: 23, rx: 4, fill: '#10151c', stroke: row[5], 'stroke-opacity': 0.6 }, root);
      for (var k = 0; k < 5; k++) { tint(T(root, x + cw[k] / 2, y + 16, row[k], 'sm', 'middle'), k >= 3 ? row[5] : C.soft); x += cw[k]; }
    });
    tint(T(root, 580, 232, '512', 'num'), C.blue); T(root, 622, 232, '個視覺點', 'sm');
    tint(T(root, 580, 258, '＋ 4 × 256 = 1,024', 'num'), C.purple); T(root, 770, 258, '個觸覺點', 'sm');
    DD.line(root, 580, 270, 868, 270, C.line, 1);
    tint(T(root, 580, 296, '＝ 1,536 點', 'num'), C.yellow); T(root, 690, 296, '（雙臂任務）', 'sm');
    T(root, 580, 334, '兩種點在同一個座標系：', 'sm');
    T(root, 580, 354, '「哪裡受力」和「物體在哪」', 'sm');
    T(root, 580, 374, '的相對位置直接寫在資料裡。', 'sm');
    tint(T(root, 40, 470, '藍＝視覺點、紫到黃＝觸覺點（顏色是讀值）。這裡只畫一隻手的兩指；論文的四個主要任務是雙臂四指。', 'sm'), C.soft);
  }

  /* ---- step 4: network ---- */
  function network() {
    clear(); head('點雲 → PointNet++ → Diffusion Policy → 關節狀態序列', '點雲縮圖與曲線形狀為示意');
    var g = s('g', { transform: 'translate(0,62) scale(0.36)' }, root);
    scene(g, { gap: G_CLOSED, press: 1, vis: 1, tac: true, raw: false, labels: false });
    T(root, 110, 262, '1,536 點', 'num', 'middle');
    function blk(x, y, w, h, t1, lines, col) {
      s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: '#10151c', stroke: col, 'stroke-width': 1.5 }, root);
      tint(T(root, x + w / 2, y + 22, t1, 'lab', 'middle'), col);
      lines.forEach(function (l, i) { T(root, x + w / 2, y + 44 + i * 19, l, 'sm', 'middle'); });
    }
    DD.arrow(svg, root, 190, 168, 210, 168, C.mute, 2);
    blk(216, 96, 132, 144, '第 1 層', ['取 64 個中心點', '半徑 0.04', '每群 16 點', 'MLP 64·64·128'], C.purple);
    blk(356, 96, 140, 144, '第 2 層', ['取 16 個中心點', '半徑 0.08', '每群 32 點', 'MLP 128·128·256'], C.purple);
    blk(504, 96, 150, 144, '第 3 層', ['整朵合成一個', '全域特徵', '', 'MLP 256·512·1024'], C.purple);
    blk(662, 96, 106, 144, '全連接', ['1024 → 512', '→ 256', '', '不用 BatchNorm'], C.purple);
    tint(T(root, 492, 80, 'PointNet++（set abstraction 三層；半徑的單位論文沒寫）', 'sm', 'middle'), C.purple);
    DD.arrow(svg, root, 770, 168, 782, 168, C.mute, 2);
    blk(786, 110, 96, 116, 'Diffusion', ['以這 256 個數', '為條件，把', '雜訊去成動作'], C.orange);
    DD.arrow(svg, root, 834, 228, 834, 280, C.orange, 2);
    /* action: joint-angle curves (示意) */
    var ax = 470, ay = 286, aw = 410, ah = 110, r = seed(3), k, i, d;
    s('rect', { x: ax, y: ay, width: aw, height: ah, rx: 8, fill: '#10151c', stroke: C.orange }, root);
    for (k = 0; k < 6; k++) {
      d = ''; var a0 = 0.2 + r() * 0.6, a1 = (r() - 0.5) * 0.5, ph = r() * 6;
      for (i = 0; i <= 40; i++) { var u = i / 40, v = a0 + a1 * u + 0.08 * Math.sin(ph + u * 5); d += (i ? 'L' : 'M') + (ax + 16 + u * (aw - 32)).toFixed(1) + ',' + (ay + ah - 12 - DD.clamp(v, 0.02, 0.98) * (ah - 24)).toFixed(1); }
      s('path', { d: d, fill: 'none', stroke: C.orange, 'stroke-width': 1.6, opacity: 0.45 + 0.09 * k }, root);
    }
    tint(T(root, ax, ay + ah + 22, '輸出：關節狀態序列（joint states）；曲線以旋轉關節的角度示意', 'sm'), C.soft);
    T(root, 20, 316, '論文沒有寫的：', 'lab');
    ['一次預測幾步、實際執行幾步', '去噪要跑幾步、控制頻率多少', '觀測用幾格歷史'].forEach(function (l, i) { T(root, 20, 342 + i * 22, '· ' + l, 'sm'); });
    tint(T(root, 20, 418, '訓練 2,000 個 epoch', 'num'), C.yellow);
    T(root, 20, 440, '（所有方法相同）', 'sm');
    T(root, 20, 470, '真機訓練程式沒有公開（依 FlexiTac 說明文件），所以這些空格無法從程式補上。', 'sm');
  }

  /* ---- step 5: rates + prerequisites ---- */
  function prereq() {
    clear(); head('三個時鐘，和這條路要先備妥的東西', '黃色＝論文或程式裡的數字');
    var X = 250, W = 600, rows = [['感測器讀取', '最高約 32.2 FPS', 32.2, C.purple], ['ROS 節點發布觸覺', '30 Hz', 30, C.teal], ['寫進資料集（含三台相機）', '10 Hz', 10, C.blue]];
    T(root, X, 62, '0 秒', 'tk', 'middle'); T(root, X + W, 62, '1 秒', 'tk', 'middle');
    rows.forEach(function (r, i) {
      var y = 92 + i * 40, n, k;
      T(root, 20, y + 2, r[0], 'lab'); tint(T(root, 20, y + 20, r[1], 'num'), C.yellow);
      DD.line(root, X, y + 6, X + W, y + 6, C.line, 1);
      n = Math.floor(r[2]);
      for (k = 0; k <= n; k++) DD.line(root, X + W * k / r[2], y - 6, X + W * k / r[2], y + 6, r[3], 2);
    });
    T(root, X + W, 204, '刻度相位為示意', 'sm', 'end');
    var items = [
      ['墊子在哪', '論文：用關節角做 forward kinematics。FlexiTac 技術報告補充：墊子相對夾爪的位置要先校正一次。'],
      ['相機', '三台深度相機都要對到機器人基座座標系；工作區邊界框是手動訂的。'],
      ['讀值的尺度', '論文只寫「normalization 之後」，沒有公式。公開的 V1 ROS 節點：接觸夠強時把整格除以該格峰值，弱訊號用固定尺度。'],
      ['頻率', '訓練資料是 10 Hz：論文說是為了處理三台相機的影像才取這個頻率；推論時的控制頻率論文沒寫。']
    ];
    items.forEach(function (it, i) {
      var y = 222 + i * 60;
      s('rect', { x: 20, y: y, width: 860, height: 50, rx: 8, fill: '#10151c', stroke: C.line }, root);
      tint(T(root, 36, y + 21, it[0], 'lab'), C.yellow);
      T(root, 36, y + 40, it[1], 'sm');
    });
  }

  st.stepper([
    { say: '先看視覺這一半：三台深度相機的點雲合併、裁到工作區、用 FPS 降到 512 點，再轉到機器人基座座標系。', enter: visual },
    { say: '再看觸覺：夾爪合上時，每指 16 × 16 = 256 個 taxel 各成一個 3D 點。位置靠關節角算，讀值放在第 4 個數。', enter: tactile },
    { say: '把兩種點併成一朵：每點再加一個「視覺或觸覺」的 one-hot 標記。雙臂四指時共 512 ＋ 1,024 ＝ 1,536 點。', enter: merge },
    { say: 'PointNet++ 把 1,536 點壓成 256 個數，Diffusion Policy 以它為條件，把雜訊去成關節狀態序列。', enter: network },
    { say: '這條路的代價是校正與同步：墊子位置、相機外參、讀值尺度都要對；整套資料最後是 10 Hz。', enter: prereq }
  ]);
});
