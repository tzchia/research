/* l_wild: Touch in the Wild (arXiv 2507.15062) — handheld gripper, dataset, masked tactile reconstruction, downstream policy.
 * Real numbers (yellow) come from the paper (Sec. 3–4, Tab. 4–5, Fig. 2, Fig. 4) and from the released code
 * (repos/touch_in_the_wild/pretrain_mae/pretrain_mae_model.py, config/*.yaml) — see parts/l/FACTS.md §W.
 * The gripper drawing, contact patterns, the "reconstruction", the robot scene and the trajectory are 示意. */
DD.register('l_wild', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function vir(v) {
    var a = DD.clamp(v, 0, 1), k = a < 0.5 ? a * 2 : (a - 0.5) * 2;
    var A = a < 0.5 ? [68, 1, 84] : [33, 144, 140], B = a < 0.5 ? [33, 144, 140] : [253, 231, 37];
    return 'rgb(' + Math.round(DD.lerp(A[0], B[0], k)) + ',' + Math.round(DD.lerp(A[1], B[1], k)) + ',' + Math.round(DD.lerp(A[2], B[2], k)) + ')';
  }
  function gray(v) { var g = Math.round(30 + 215 * DD.clamp(v, 0, 1)); return 'rgb(' + g + ',' + g + ',' + g + ')'; }
  function seed(n) { var x = n; return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
  /* 示意 tactile image, 24 rows × 32 cols: rows 0–11 left finger, 12–23 right finger; a slanted line of contact on both */
  var W_ = 32, H_ = 24;
  function tac(c, r) {
    var rr = r % 12, off = r < 12 ? 0 : 1.5, d = Math.abs((c - 15 - off) - 0.45 * (rr - 5.5)) / 1.1;
    return (rr < 1 || rr > 10) ? 0 : Math.exp(-d * d / 1.2) * (r < 12 ? 1 : 0.85);
  }
  function blur(c, r) { var a = 0, n = 0, i, j; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { if (c + i < 0 || c + i >= W_ || r + j < 0 || r + j >= H_ || (Math.floor((r + j) / 12) !== Math.floor(r / 12))) continue; a += tac(c + i, r + j); n++; } return a / n; }
  function image(x, y, cs, fn, colour, mask, grid) {
    var c, r, g = s('g', {}, root);
    for (r = 0; r < H_; r++) for (c = 0; c < W_; c++) {
      var m = mask && mask[Math.floor(r / 4) * 8 + Math.floor(c / 4)];
      s('rect', { x: x + c * cs, y: y + r * cs, width: cs - 0.6, height: cs - 0.6, fill: m ? '#59616d' : colour(fn(c, r)) }, g);
    }
    if (grid) {
      for (c = 0; c <= 8; c++) DD.line(g, x + c * 4 * cs, y, x + c * 4 * cs, y + H_ * cs, C.bg, 1.5);
      for (r = 0; r <= 6; r++) DD.line(g, x, y + r * 4 * cs, x + W_ * cs, y + r * 4 * cs, r === 3 ? C.orange : C.bg, r === 3 ? 1.5 : 1.5);
    }
    return g;
  }
  function box(x, y, w, h, label, sub, col) {
    s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: '#10151c', stroke: col || C.line, 'stroke-width': 1.5 }, root);
    tint(T(root, x + w / 2, y + (sub ? h / 2 - 3 : h / 2 + 5), label, 'lab', 'middle'), col || C.soft);
    if (sub) T(root, x + w / 2, y + h / 2 + 15, sub, 'sm', 'middle');
  }
  function flow(x1, y1, x2, y2, col) { return DD.arrow(svg, root, x1, y1, x2, y2, col || C.mute, 2); }
  function head(title, note) { T(root, 20, 30, title, 'hd'); T(root, 880, 30, note, 'sm', 'end'); }

  /* ---- step 1: device + dataset ---- */
  function device() {
    clear(); head('手持夾爪：把觸覺資料帶出實驗室', '夾爪外形為示意');
    /* gripper sketch */
    s('rect', { x: 150, y: 150, width: 170, height: 60, rx: 10, fill: '#232b38', stroke: C.mute }, root);            /* palm */
    s('rect', { x: 196, y: 92, width: 84, height: 54, rx: 8, fill: '#10151c', stroke: C.blue, 'stroke-width': 1.5 }, root);   /* camera */
    s('circle', { cx: 256, cy: 119, r: 15, fill: '#0d1117', stroke: C.blue, 'stroke-width': 2 }, root);
    s('polygon', { points: '170,210 214,210 196,330 176,330', fill: '#3a2a1c', stroke: C.orange }, root);             /* fingers */
    s('polygon', { points: '256,210 300,210 294,330 274,330', fill: '#3a2a1c', stroke: C.orange }, root);
    s('polygon', { points: '205,220 213,220 198,322 192,322', fill: C.teal, opacity: 0.85 }, root);                   /* pads (inner faces) */
    s('polygon', { points: '257,220 265,220 280,322 274,322', fill: C.teal, opacity: 0.85 }, root);
    s('rect', { x: 110, y: 160, width: 44, height: 90, rx: 10, fill: '#232b38', stroke: C.mute }, root);              /* handle */
    DD.line(root, 282, 110, 360, 96, C.blue, 1); tint(T(root, 366, 92, '魚眼相機（GoPro Hero 9）', 'sm'), C.blue); tint(T(root, 366, 112, '60 Hz', 'num'), C.yellow);
    DD.line(root, 274, 270, 360, 250, C.teal, 1); tint(T(root, 366, 240, '兩片感測墊，各 12 × 32 格', 'sm'), C.teal);
    tint(T(root, 366, 262, '每格 2 × 2 mm²，各 23 Hz', 'num'), C.yellow);
    T(root, 366, 282, '墊面約 2.5 cm × 6.4 cm', 'sm');
    DD.line(root, 300, 190, 360, 172, C.mute, 1); T(root, 366, 168, '掌下兩塊 Arduino 讀取板', 'sm');
    tint(T(root, 366, 190, '整支含電池約 962 g', 'num'), C.yellow);
    T(root, 20, 372, '對時：每段示範開始前，先讓相機拍一個顯示電腦時間的 QR code（每秒更新 30 次）；', 'sm');
    T(root, 20, 392, '事後從影片解出時間，和帶時間戳的觸覺資料對齊。不需要額外的同步硬體。', 'sm');
    /* dataset */
    var x = 610;
    T(root, x, 70, '收到的資料', 'lab');
    [['260 萬組以上', '影像–觸覺配對'], ['2,700 多段', '示範'], ['43 種', '任務'], ['12 個', '室內外環境']].forEach(function (r, i) {
      tint(T(root, x, 100 + i * 30, r[0], 'num'), C.yellow); T(root, x + 130, 100 + i * 30, r[1], 'sm');
    });
    var parts = [['四個主要任務（室內）', 38.2, C.blue], ['其他室內任務', 25.1, C.teal], ['戶外實地', 36.7, C.orange]], bx = x, bw = 250, acc = 0;
    T(root, x, 236, '三類的占比（論文圖 4）', 'sm');
    parts.forEach(function (p, i) {
      s('rect', { x: bx + bw * acc / 100, y: 246, width: bw * p[1] / 100 - 2, height: 22, rx: 4, fill: p[2], opacity: 0.8 }, root);
      acc += p[1];
      s('rect', { x: x, y: 284 + i * 22, width: 10, height: 10, rx: 2, fill: p[2] }, root);
      T(root, x + 18, 294 + i * 22, p[0], 'sm'); tint(T(root, x + 250, 294 + i * 22, p[1].toFixed(1) + '%', 'tk', 'end'), C.yellow);
    });
    T(root, 20, 430, '預訓練只用「影像＋觸覺」這一對，不需要動作標籤；公開的戶外資料也只含影像和觸覺，沒有動作軌跡。', 'sm');
    T(root, 20, 452, '圖 4 是預訓練示範在三類之間的分布。下游訓練策略用的示範另計：四個任務共 632 段（本站加總）。', 'sm');
    T(root, 20, 474, '黃色＝論文裡的數字。', 'sm');
  }

  /* ---- step 2: tactile image ---- */
  function build() {
    clear(); head('兩片墊 → 一張 24 × 32 的觸覺圖 → 48 個小塊', '接觸形狀為示意');
    var cs = 9;
    T(root, 40, 66, '左指 12 × 32', 'sm'); image(40, 76, cs, tac, gray);
    s('rect', { x: 39, y: 75 + 12 * cs, width: W_ * cs + 2, height: 3, fill: C.bg }, root);
    T(root, 40, 76 + 24 * cs + 20, '右指 12 × 32（上下疊在一起）', 'sm');
    tint(T(root, 40, 76 + 24 * cs + 46, 'T：1 × 24 × 32', 'num'), C.yellow);
    T(root, 190, 76 + 24 * cs + 46, '單通道，數值 0–1', 'sm');
    flow(342, 184, 396, 184, C.mute);
    T(root, 369, 170, '套色表', 'sm', 'middle'); T(root, 369, 206, '變 3 通道', 'sm', 'middle');
    image(410, 76, cs, tac, vir, null, true);
    T(root, 410, 66, '切成 4 × 4 格的小塊', 'sm');
    tint(T(root, 410, 76 + 24 * cs + 20, '6 × 8 = 48 塊', 'num'), C.yellow);
    T(root, 540, 76 + 24 * cs + 20, '（橘線＝左右指的分界）', 'sm');
    var x = 716;
    T(root, x, 96, '為什麼要上色？', 'lab');
    T(root, x, 120, '論文：用固定色表把', 'sm'); T(root, x, 140, '單通道變成 3 通道', 'sm'); T(root, x, 160, '的「RGB 觸覺圖」。', 'sm');
    T(root, x, 190, '程式用的色表是', 'sm'); tint(T(root, x, 212, 'viridis（256 階）', 'num'), C.yellow);
    T(root, x, 250, '程式裡的儲存形狀是', 'sm'); tint(T(root, x, 272, '12 × 64', 'num'), C.yellow);
    T(root, x, 292, '（左右並排），', 'sm'); T(root, x, 312, '進模型前才拆開疊成', 'sm'); T(root, x, 332, '24 × 32。', 'sm');
    T(root, 20, 474, '2 × 384 = 768 個讀值。這一步之後，觸覺就被當成一張小彩色圖來處理。', 'sm');
  }

  /* ---- step 3: masking ---- */
  var btn = st.button('再抽一次', function () { if (maskStep) maskStep(Math.random); });
  var maskStep = null;
  btn.style.display = 'none';
  /* one draw following the released code's rule (pretrain_mae_model.py mask_tactile_color_image):
   * with probability 0.05 nothing is masked; otherwise ratio ~ U(0.6, 0.8), n = int(48 * ratio), random patches.
   * Simplification (labelled on screen): the ratio is rounded to 3 decimals first so that the formula shown reproduces n exactly;
   * the code uses the unrounded ratio, so the two can occasionally differ by one patch (e.g. 0.6666 -> 31, 0.667 -> 32). */
  function sampleMask(rnd) {
    var u = rnd(), r = Math.round((0.6 + 0.2 * rnd()) * 1000) / 1000, none = u < 0.05, n = none ? 0 : Math.floor(48 * r + 1e-9), idx = [], i, j, t, mask = [];
    for (i = 0; i < 48; i++) idx.push(i);
    for (i = 47; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    for (i = 0; i < 48; i++) mask.push(false);
    for (i = 0; i < n; i++) mask[idx[i]] = true;
    return { mask: mask, r: r, n: n, none: none };
  }
  function drawMask(rnd) {
    clear(); head('預訓練的題目：遮掉大部分，要模型補回來', '接觸形狀為示意');
    var m = sampleMask(rnd), cs = 11;
    image(40, 70, cs, tac, vir, m.mask, true);
    T(root, 40, 70 + 24 * cs + 22, '灰色＝被遮住的小塊（換成同一個可學的 4 × 4 圖樣）', 'sm');
    var x = 430;
    T(root, x, 84, '這一次', 'lab');
    if (m.none) {
      tint(T(root, x, 112, '抽到「不遮」：0 / 48 塊', 'num'), C.yellow);
      T(root, x, 134, '有 5% 的機會整張原樣送進去', 'sm');
    } else {
      tint(T(root, x, 112, '比例 ' + m.r.toFixed(3) + ' → int(48 × ' + m.r.toFixed(3) + ') = ' + m.n + ' 塊', 'num'), C.yellow);
      T(root, x, 134, '實際遮掉 ' + m.n + ' / 48 = ' + (100 * m.n / 48).toFixed(1) + '%（為方便驗算，比例先取到小數三位）', 'sm');
    }
    T(root, x, 166, '規則', 'lab');
    T(root, x, 188, '· 比例從 0.6–0.8 之間均勻抽（論文寫 60%–80%）', 'sm');
    T(root, x, 208, '· 塊數＝int(48 × 比例)：28–38 塊，', 'sm');
    T(root, x + 14, 228, '實際占 58.3%–79.2%（依程式，本站推算）', 'sm');
    T(root, x, 248, '· 有 5% 的機會完全不遮（論文寫「95% 的樣本」會遮）', 'sm');
    T(root, x, 268, '· 相機影像不遮', 'sm');
    T(root, x, 300, '公開程式補充的實作細節', 'lab');
    T(root, x, 322, '· 「遮不遮」和比例是每個 batch 抽一次（機率不變），', 'sm');
    T(root, x + 14, 342, '同一個 batch 內每筆的塊數相同、位置各自隨機', 'sm');
    T(root, x, 362, '· mask token 是直接貼在彩色圖上的一小塊像素，', 'sm');
    T(root, x + 14, 382, '不是 transformer 裡的 token', 'sm');
    T(root, x, 402, '· 公開程式每段示範每 5 幀取 1 幀；論文沒寫取樣間隔', 'sm');
    T(root, 20, 452, '按「再抽一次」照同一套規則重抽（有 5% 的機會抽到完全不遮）。論文的用意是逼模型從相機影像推回接觸。', 'sm');
    T(root, 20, 474, '實際補得多準，見下方原圖（論文圖 5）；這裡的圖樣只是示意。', 'sm');
  }

  /* ---- step 4: encoder + reconstruction ---- */
  function encoder() {
    clear(); head('聯合編碼器：影像和（被遮的）觸覺一起補出整張觸覺圖', '重建結果與接觸形狀為示意');
    var mask = sampleMask(seed(5)).mask;   /* a fixed masked draw from the same rule (31 of 48) */
    /* inputs */
    s('circle', { cx: 70, cy: 110, r: 38, fill: '#1c2330', stroke: C.blue, 'stroke-width': 1.5 }, root);
    s('polygon', { points: '52,146 62,112 70,146', fill: C.orange, opacity: 0.7 }, root); s('polygon', { points: '72,146 80,112 90,146', fill: C.orange, opacity: 0.7 }, root);
    T(root, 70, 168, '魚眼影像 224 × 224', 'sm', 'middle');
    image(22, 236, 3, tac, vir, mask, false);
    T(root, 70, 328, '被遮的觸覺圖', 'sm', 'middle');
    flow(112, 110, 146, 110, C.blue); flow(122, 272, 146, 272, C.teal);
    box(150, 82, 150, 56, 'CLIP ViT-B/16', '取 [CLS] 向量', C.blue);
    box(150, 244, 150, 56, '3 層 CNN', '卷積 → 平均 → 全連接', C.teal);
    tint(T(root, 225, 160, 'z_img：768 維', 'num', 'middle'), C.yellow);
    tint(T(root, 225, 232, 'z_tac：768 維', 'num', 'middle'), C.yellow);
    /* cross attention */
    s('rect', { x: 336, y: 76, width: 196, height: 230, rx: 10, fill: '#10151c', stroke: C.green, 'stroke-width': 1.5 }, root);
    tint(T(root, 434, 100, '兩次 cross-attention', 'lab', 'middle'), C.green);
    T(root, 350, 130, '① 觸覺當 query，', 'sm'); T(root, 366, 150, '去讀影像 → 更新觸覺', 'sm');
    T(root, 350, 182, '② 影像當 query，', 'sm'); T(root, 366, 202, '去讀更新後的觸覺', 'sm');
    T(root, 350, 234, '各接 LayerNorm；8 個 head', 'sm');
    T(root, 350, 262, '程式預設 cls 模式：兩邊', 'sm'); T(root, 350, 282, '各只有一個向量可當 key', 'sm');
    flow(302, 110, 332, 140, C.blue); flow(302, 272, 332, 240, C.teal);
    flow(534, 190, 562, 190, C.green);
    box(566, 150, 110, 80, '串接', '2 × 768 = 1,536', C.green);
    flow(678, 190, 700, 190, C.mute);
    box(704, 150, 92, 80, '解碼器', '兩層 MLP', C.orange);
    T(root, 750, 250, '＋ sigmoid', 'sm', 'middle');
    flow(750, 262, 750, 290, C.orange);
    image(702, 296, 3, blur, vir, null, false);
    tint(T(root, 750, 388, 'T̂（示意）', 'sm', 'middle'), C.orange);
    image(580, 296, 3, tac, vir, null, false);
    tint(T(root, 628, 388, 'T（沒遮的原圖）', 'sm', 'middle'), C.soft);
    T(root, 688, 336, '⇄', 'lab', 'middle');
    tint(T(root, 838, 322, '損失', 'sm', 'middle'), C.soft);
    tint(T(root, 838, 346, '‖T − T̂‖²', 'num', 'middle'), C.yellow);
    T(root, 838, 368, '整張圖都算', 'sm', 'middle');
    T(root, 20, 420, '訓練設定（論文表 4，和程式設定檔一致）：5 個 epoch、batch 128、CNN 與 attention 的學習率 1e-4、CLIP 3e-5。', 'sm');
    T(root, 20, 438, 'EMA 衰減 0.9995 出自論文 4.2 節（不在表 4）。損失算在整張 24 × 32 上（含沒被遮的格子）；輸出是單通道。', 'sm');
    T(root, 20, 456, '本站查閱程式：預設 cls 模式下，兩次跨模態注意力各只有一個 key，dropout 前的 softmax 權重為 1；', 'sm');
    T(root, 20, 474, '推論時相當於把另一邊的向量投影後做殘差相加，再過 LayerNorm。程式另有多 key 的 patch 模式。', 'sm');
  }

  /* ---- step 5: downstream policy on the robot ---- */
  function policy() {
    clear(); head('接上策略：手持夾爪收的示範，交給 xArm 850 執行', '機器人場景與軌跡為示意');
    box(20, 62, 150, 50, '影像＋觸覺', '2 個時間點', C.blue);
    flow(172, 87, 196, 87, C.mute);
    box(200, 62, 176, 50, '預訓練好的編碼器', '不遮、拿掉解碼器', C.green);
    flow(378, 87, 402, 87, C.mute);
    box(406, 62, 150, 50, '各 1,536 維', '＋末端位姿、夾爪開度', C.soft);
    flow(558, 87, 582, 87, C.mute);
    box(586, 62, 150, 50, 'U-Net 擴散策略', 'DDIM', C.orange);
    flow(738, 87, 762, 87, C.orange);
    box(766, 62, 114, 50, '16 步動作', null, C.orange);
    tint(T(root, 661, 134, '訓練 50 步雜訊、推論去噪 16 步', 'sm', 'middle'), C.yellow);
    tint(T(root, 288, 134, '跟著策略一起微調，學習率 3e-5', 'sm', 'middle'), C.yellow);
    /* scene: gripper trajectory to a rack (示意) */
    var gx = 60, gy = 170;
    s('rect', { x: gx, y: gy, width: 440, height: 230, rx: 10, fill: '#10151c', stroke: C.line }, root);
    DD.line(root, gx + 20, gy + 196, gx + 420, gy + 196, C.mute, 2);
    s('rect', { x: gx + 310, y: gy + 150, width: 90, height: 46, rx: 4, fill: '#232b38', stroke: C.mute }, root);
    [0, 1, 2].forEach(function (k) { s('rect', { x: gx + 322 + k * 26, y: gy + 142, width: 14, height: 10, fill: '#0d1117', stroke: C.mute }, root); });
    T(root, gx + 355, gy + 216, '試管架', 'sm', 'middle');
    s('rect', { x: gx + 40, y: gy + 166, width: 80, height: 30, rx: 4, fill: '#232b38', stroke: C.mute }, root);
    T(root, gx + 80, gy + 216, '盒子', 'sm', 'middle');
    var pts = [], i, n = 16;
    for (i = 0; i <= n; i++) { var u = i / n; pts.push([gx + 84 + u * 264, gy + 150 - Math.sin(u * Math.PI) * 96 + u * u * -8]); }
    var path = s('path', { d: pts.map(function (p, k) { return (k ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(''), fill: 'none', stroke: C.orange, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, root);
    var dots = pts.slice(1).map(function (p) { return s('circle', { cx: p[0], cy: p[1], r: 3.2, fill: C.orange, opacity: 0.25 }, root); });
    var grip = s('g', {}, root);
    s('rect', { x: -14, y: -34, width: 28, height: 14, rx: 3, fill: '#232b38', stroke: C.soft }, grip);
    DD.line(grip, -9, -20, -5, 2, C.teal, 3); DD.line(grip, 9, -20, 5, 2, C.teal, 3);
    DD.line(grip, 0, -4, 0, 18, C.blue, 3);
    function place(u) {
      var f = u * n, k = Math.min(n - 1, Math.floor(f)), a = pts[k], b = pts[k + 1], w = f - k;
      grip.setAttribute('transform', 'translate(' + DD.lerp(a[0], b[0], w).toFixed(1) + ',' + DD.lerp(a[1], b[1], w).toFixed(1) + ')');
      dots.forEach(function (d, q) { d.setAttribute('opacity', q < f ? 1 : 0.25); });
    }
    place(0); st.anim(2600, place);
    T(root, gx + 220, gy + 24, '一次預測的 16 步（橘點），動作是相對於目前夾爪的位姿', 'sm', 'middle');
    var x = 530;
    T(root, x, 196, '兩邊共用的東西', 'lab');
    T(root, x, 220, '· 相同的感測配置：兩片 12 × 32 墊＋魚眼相機', 'sm');
    T(root, x, 242, '· 觀測與動作都用相對位姿', 'sm');
    T(root, x, 264, '· 機器人上是另一對感測器，不是收資料那對', 'sm');
    T(root, x, 300, '論文和程式預設值的差別', 'lab');
    T(root, x, 324, '· CLIP 的學習率：論文 3e-5，設定檔 2e-5', 'sm');
    T(root, x, 346, '· 訓練長度：論文 60 個 epoch，設定檔 200', 'sm');
    T(root, x, 368, '· 論文只寫一次預測 16 步；真機腳本預設每 6 個', 'sm');
    T(root, x + 14, 388, '控制週期重新推論，通常只送出時間戳還沒過期的動作', 'sm');
    T(root, 20, 430, '每一步動作是 10 個數：位置 3、旋轉 6、夾爪開合 1；觀測取 2 個時間點，設定檔另有取樣間隔（依程式設定檔）。', 'sm');
    T(root, 20, 452, '「跨載具」在這裡的意思是：手持 UMI 式夾爪 → xArm 850＋xArm Gripper，兩端感測配置相同。論文沒有測靈巧手。', 'sm');
    T(root, 20, 474, '黃色＝論文表 5 的數字。', 'sm');
  }

  st.stepper([
    { say: '先看資料從哪來：一支不到 1 公斤的手持夾爪，魚眼相機加兩片 12 × 32 的感測墊，拿到店裡、戶外都能收。', enter: function () { btn.style.display = 'none'; maskStep = null; device(); } },
    { say: '兩片墊的讀值上下疊成一張 24 × 32 的圖，套上色表，再切成 6 × 8 = 48 個 4 × 4 的小塊。', enter: function () { btn.style.display = 'none'; maskStep = null; build(); } },
    { say: '預訓練的題目：通常遮掉六到八成的小塊，也有 5% 的機會完全不遮；模型都要看著相機影像，補回整張觸覺圖。', enter: function () { btn.style.display = ''; maskStep = drawMask; drawMask(seed(21)); } },
    { say: '模型：CLIP 讀影像、小 CNN 讀被遮的觸覺圖，兩次 cross-attention 後串成 1,536 維，再解碼成整張觸覺圖。', enter: function () { btn.style.display = 'none'; maskStep = null; encoder(); } },
    { say: '預訓練完，拿掉解碼器，把編碼器接到擴散策略上一起微調；策略一次預測 16 步動作，在 xArm 850 上執行。', enter: function () { btn.style.display = 'none'; maskStep = null; policy(); } }
  ]);
});
