/* s_refine: VT-Refine's real -> sim -> real pipeline (arXiv 2510.14930 + released dppo / easysim-envs configs).
 * Numbers in yellow come from the paper or the released table-top (ALOHA) configuration files (see parts/s/FACTS.md);
 * the released semi-humanoid configuration differs (1 observation step, 512 tactile points, 4-step action chunk, 1000 iterations).
 * Point clouds, the 10 x 10 environment grid and the two insertion paths are 示意 drawings. */
DD.register('s_refine', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function box(x, y, w, h, col, fill) { return s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: fill || '#10151c', stroke: col || C.line, 'stroke-width': 1.5 }, root); }
  var seed = 7;
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

  /* the three-stage strip at the top; `on` = index of the highlighted stage, `link` = highlighted arrow (0 or 1) */
  function strip(on, link) {
    var names = ['① 真機：示範＋預訓練', '② 模擬：強化學習微調', '③ 真機：直接部署'], sub = ['每個零件 30 次示範', '稀疏獎勵、平行環境', '不再調整'];
    names.forEach(function (n, i) {
      var x = 20 + i * 295, act = i === on;
      box(x, 40, 270, 58, act ? C.blue : C.line, act ? '#12384a' : '#10151c');
      tint(T(root, x + 135, 64, n, 'hd', 'middle'), act ? '#ffffff' : C.mute);
      T(root, x + 135, 86, sub[i], 'sm', 'middle');
      if (i < 2) DD.arrow(svg, root, x + 272, 69, x + 293, 69, link === i ? C.yellow : C.mute, link === i ? 3 : 2);
    });
  }

  /* 示意 visuo-tactile point cloud: two gripper-shaped blobs of camera points, four patches of tactile points */
  function cloud(x0, y0) {
    seed = 7;
    var i, a, r, k;
    for (k = 0; k < 2; k++) for (i = 0; i < 70; i++) {
      a = rnd() * 6.283; r = Math.sqrt(rnd());
      s('circle', { cx: (x0 + 70 + k * 130 + Math.cos(a) * r * 62).toFixed(1), cy: (y0 + 80 + k * 30 + Math.sin(a) * r * 44).toFixed(1), r: 2.2, fill: '#9fd6ea', opacity: 0.75 }, root);
    }
    for (i = 0; i < 26; i++) s('circle', { cx: (x0 + 110 + rnd() * 60).toFixed(1), cy: (y0 + 150 + rnd() * 50).toFixed(1), r: 2.2, fill: '#9fd6ea', opacity: 0.75 }, root);
    [[40, 62, -14], [78, 96, -14], [168, 92, 12], [206, 126, 12]].forEach(function (p) {
      var g = s('g', { transform: 'translate(' + (x0 + p[0]) + ',' + (y0 + p[1]) + ') rotate(' + p[2] + ')' }, root), u, v;
      for (u = 0; u < 8; u++) for (v = 0; v < 3; v++) s('circle', { cx: u * 6, cy: v * 6, r: 2.3, fill: C.purple }, g);
    });
  }

  function stage1() {
    clear(); strip(0, -1);
    T(root, 20, 26, '第一階段：用真機示範訓練一個「看點雲出動作」的擴散策略', 'hd');
    box(20, 116, 300, 250);
    cloud(30, 116);
    T(root, 34, 136, '觀測（示意圖）', 'sm');
    s('circle', { cx: 40, cy: 388, r: 4, fill: '#9fd6ea' }, root); T(root, 52, 393, '相機點雲', 'lab'); T(root, 122, 393, '512 點', 'num'); T(root, 186, 393, '只有位置，沒有顏色', 'sm');
    s('circle', { cx: 40, cy: 414, r: 4, fill: C.purple }, root); T(root, 52, 419, '觸覺點', 'lab'); T(root, 108, 419, '4 × 384 = 1536 點', 'num'); T(root, 266, 419, '位置＋讀數', 'sm');
    DD.arrow(svg, root, 324, 210, 344, 210, C.mute, 2);
    box(350, 176, 140, 68); T(root, 420, 204, 'PointNet 編碼', 'lab', 'middle'); T(root, 420, 228, '每幀 64 維', 'num', 'middle');
    DD.line(root, 492, 210, 510, 210, C.mute, 2);
    /* concatenation node: the proprioceptive feature joins AFTER the PointNet, through its own MLP (paper Sec. 4, supp. D) */
    s('circle', { cx: 522, cy: 210, r: 11, fill: '#10151c', stroke: C.mute, 'stroke-width': 1.5 }, root);
    DD.line(root, 516, 210, 528, 210, C.mute, 1.5); DD.line(root, 522, 204, 522, 216, C.mute, 1.5);
    DD.arrow(svg, root, 534, 210, 552, 210, C.mute, 2);
    box(558, 176, 150, 68, C.blue); T(root, 633, 204, '擴散策略', 'lab', 'middle'); T(root, 633, 228, '去雜訊 100 步', 'num', 'middle');
    DD.arrow(svg, root, 711, 210, 734, 210, C.mute, 2);
    box(740, 176, 140, 68); T(root, 810, 204, '動作塊', 'lab', 'middle'); T(root, 810, 228, '16 步', 'num', 'middle');
    T(root, 740, 264, '每步 16 個關節目標', 'sm');
    s('rect', { x: 452, y: 276, width: 140, height: 44, rx: 8, fill: 'none', stroke: C.mute, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, root);
    T(root, 522, 303, '關節角 → MLP', 'sm', 'middle');
    DD.line(root, 522, 276, 522, 222, C.mute, 1.2, '5 4');
    T(root, 604, 296, '串接在 PointNet 特徵之後（論文）；公開', 'sm'); T(root, 604, 314, '的桌面設定檔沒接這一路（半人形有）。', 'sm');
    T(root, 350, 152, '看最近 2 步觀測', 'num'); T(root, 486, 152, '兩幀特徵合成 128 維 → 一次吐出未來 16 步動作', 'lab');
    T(root, 372, 366, '示範：人用遙操作，每個零件 30 次', 'lab');
    T(root, 372, 392, '零件每次隨機擺在約 3 cm 的範圍內（論文；公開的桌面設定是 ±1 cm）', 'sm');
    T(root, 372, 418, '觸覺點的位置由關節角換算（正向運動學），和相機點雲合成同一團點。', 'sm');
    T(root, 20, 448, '黃字是論文與公開桌面版（ALOHA）設定的數字。公開的半人形設定不同：只看 1 步觀測、觸覺 512 點、動作塊 4 步。', 'sm');
    T(root, 20, 470, '示意：點雲的形狀是本站畫的，只表示「淡藍＝相機點、紫＝四片感測墊的點」。', 'sm');
  }

  function stage2() {
    clear(); strip(1, 0);
    T(root, 20, 26, '把同一個策略原封不動搬進模擬：兩邊的觀測必須長得一樣', 'hd');
    T(root, 880, 111, '點數：公開桌面版（ALOHA）設定', 'sm', 'end');
    var rows = [['相機', 'RealSense 深度 → 點雲', '模擬深度圖 → 點雲', '裁切後依點列索引等距取 512 點'],
      ['觸覺', '四片感測墊 → 1536 點', 'SDF＋彈簧模型 → 1536 點', '論文稱兩邊共用同一條正規化'],
      ['動作', '關節位置目標', '關節位置目標', '模擬設定檔：每秒 10 個動作']];
    T(root, 150, 134, '真機', 'hd'); T(root, 400, 134, '模擬', 'hd'); T(root, 650, 134, '兩邊怎麼對齊', 'hd');
    rows.forEach(function (r, i) {
      var y = 148 + i * 58;
      box(20, y, 860, 48);
      tint(T(root, 36, y + 30, r[0], 'lab'), C.yellow);
      T(root, 150, y + 30, r[1], 'lab'); T(root, 400, y + 30, r[2], 'lab'); T(root, 650, y + 30, r[3], 'sm');
    });
    T(root, 20, 352, '不重新訓練，直接在模擬裡測（桌面雙臂，零件 00186，視覺＋觸覺；論文表 1、表 2）', 'lab');
    T(root, 20, 392, '真機 0.55', 'big'); DD.arrow(svg, root, 170, 384, 220, 384, C.yellow, 3); T(root, 236, 392, '模擬 0.48', 'big');
    T(root, 400, 380, '掉了 7 個百分點；桌面五個零件平均掉 7.6 個百分點（本站計算）。', 'sm');
    T(root, 400, 400, '論文的說法是「約 5–10%」。', 'sm');
    T(root, 20, 440, '為什麼需要觸覺模擬：桌面版策略的輸入裡有 1536 個觸覺點。模擬如果算不出它們的讀數，', 'lab');
    T(root, 20, 464, '策略在模擬裡看到的就不是它學過的輸入，也就沒辦法接著微調「視覺＋觸覺」的策略。', 'lab');
  }

  function stage3() {
    clear(); strip(1, -1);
    T(root, 20, 26, '怎麼對擴散策略做強化學習：把每一步去雜訊也當成一次決策（DPPO）', 'hd');
    T(root, 880, 111, '數字：公開桌面版（ALOHA）設定', 'sm', 'end');
    box(20, 130, 110, 64); T(root, 75, 158, '觀測', 'lab', 'middle'); T(root, 75, 180, '2048 點', 'num', 'middle');
    DD.arrow(svg, root, 134, 162, 160, 162, C.mute, 2);
    box(166, 116, 330, 92, C.blue);
    T(root, 180, 136, '去雜訊鏈（DDIM 5 步）', 'sm');
    var i, x;
    for (i = 0; i < 6; i++) {
      x = 196 + i * 54;
      s('circle', { cx: x, cy: 170, r: 15, fill: i === 5 ? '#12384a' : '#1c2330', stroke: i === 5 ? C.blue : C.purple, 'stroke-width': 2 }, root);
      T(root, x, 175, i === 0 ? '雜訊' : i === 5 ? '動作' : 'a' + (5 - i), 'sm', 'middle');
      if (i < 5) DD.arrow(svg, root, x + 17, 170, x + 35, 170, C.purple, 2);
    }
    DD.arrow(svg, root, 500, 162, 526, 162, C.mute, 2);
    box(532, 130, 136, 64); T(root, 600, 158, '動作塊 16 步', 'lab', 'middle'); T(root, 600, 180, '只執行前 8 步', 'num', 'middle');
    DD.arrow(svg, root, 672, 162, 698, 162, C.mute, 2);
    box(704, 130, 176, 64); T(root, 792, 158, '模擬環境', 'lab', 'middle'); T(root, 792, 180, '每個動作 6 個物理步', 'sm', 'middle');
    /* loop back */
    DD.line(root, 792, 196, 792, 232, C.mute, 2); DD.line(root, 792, 232, 75, 232, C.mute, 2); DD.arrow(svg, root, 75, 232, 75, 198, C.mute, 2);
    T(root, 434, 252, '新的觀測；裝好的那一刻獎勵 = 1，其餘都是 0', 'lab', 'middle');
    var L = [['每一個紫色箭頭都是一次「決策」', '去雜訊時加一點高斯雜訊，就能算出這一步的機率，PPO 才有東西可以更新。'],
      ['5 步全部微調', '設定檔 ft_denoising_steps: 5。論文只寫「最後 T_ft 步」，沒給數字，並不衝突。'],
      ['評論家（critic）可以偷看答案', '只在模擬訓練時用，直接讀最近兩幀、各 30 維的真實狀態：16 個關節＋兩個零件的位姿。'],
      ['「裝好」的判定（程式）', '各軸位置差 ≤ 1 cm，兩零件 z 軸夾角約 20° 以內（內積 ≥ 0.94，本站換算）。']];
    L.forEach(function (r, k) {
      var y = 284 + k * 50;
      tint(T(root, 20, y, r[0], 'lab'), C.yellow);
      T(root, 20, y + 20, r[1], 'sm');
    });
    T(root, 520, 284, '起點很重要', 'lab').style.fill = C.yellow;
    T(root, 520, 304, '不用預訓練、從零開始微調：10 格成功率全部 0.00', 'sm');
    T(root, 520, 322, '（論文表 2）。只有「裝好才給 1 分」時，', 'sm');
    T(root, 520, 340, '隨機亂動幾乎碰不到那 1 分。', 'sm');
  }

  function stage4() {
    clear(); strip(1, -1);
    T(root, 20, 26, '規模：一次 100 個環境一起試（公開桌面版設定檔的數字）', 'hd');
    var X0 = 30, Y0 = 122, CS = 30, cells = [], i, order = [];
    for (i = 0; i < 100; i++) {
      cells.push(s('rect', { x: X0 + (i % 10) * CS, y: Y0 + Math.floor(i / 10) * CS, width: CS - 5, height: CS - 5, rx: 4, fill: '#1c2330', stroke: C.line }, root));
      order.push(i);
    }
    seed = 11;
    for (i = 99; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    var cnt = T(root, 180, 448, '', 'big', 'middle'), cap = T(root, 180, 472, '', 'sm', 'middle');
    function paint(n) {
      for (var k = 0; k < 100; k++) cells[order[k]].setAttribute('fill', k < n ? C.green : '#1c2330');
      cnt.textContent = '成功率 ' + (n / 100).toFixed(2);
    }
    cap.textContent = '示意：綠格數照表 2（桌面，零件 00186）從 0.48 變到 0.94';
    paint(48);
    st.anim(2200, function (t) { paint(Math.round(DD.lerp(48, 94, t))); });
    var RX = 370, rows = [['平行環境', '100 個', '設定檔 n_envs'], ['一回合', '240 步 = 24 秒', '每秒 10 個動作'], ['一回合的決策次數', '30 次', '每次執行 8 步'],
      ['每一輪收集', '24,000 個環境步', '100 × 30 × 8（本站計算）'], ['每輪收集後的更新', '最多 10 個 PPO epoch', '論文寫 10；程式超過 KL 目標會提早停'],
      ['論文圖 6 的橫軸', '0–400「Epochs」', '沒定義是收集輪數還是別的，不能直接換算成步數'], ['設定檔的上限', '2000 輪', '半人形版 1000 輪；論文沒寫實際跑幾輪、花多久']];
    rows.forEach(function (r, k) {
      var y = 134 + k * 43;
      T(root, RX, y, r[0], 'lab'); T(root, RX + 170, y, r[1], 'num'); T(root, RX + 170, y + 19, r[2], 'sm');
      DD.line(root, RX, y + 28, 880, y + 28, C.line, 1);
    });
    T(root, RX, 442, '學習率：策略 1×10⁻⁵、評論家 1×10⁻³（論文、設定檔一致）', 'sm');
    T(root, RX, 462, '平行環境數是公開設定檔的值，論文沒有寫；論文只寫每個環境每輪 30 次決策。', 'sm');
  }

  function stage5() {
    clear(); strip(2, 1);
    T(root, 20, 26, '回到真機：微調得到的進步，大部分帶得回來（桌面雙臂，零件 00186）', 'hd');
    var X = [90, 210, 330, 450], lab = ['真機', '模擬', '模擬', '真機'], Y0 = 400, Y1 = 150;
    function py(v) { return Y0 - (Y0 - Y1) * v; }
    s('rect', { x: 40, y: 122, width: 230, height: 300, fill: 'rgba(185,163,255,0.07)' }, root);
    s('rect', { x: 270, y: 122, width: 230, height: 300, fill: 'rgba(88,196,221,0.07)' }, root);
    T(root, 155, 140, '預訓練', 'sm', 'middle'); T(root, 385, 140, '微調後', 'sm', 'middle');
    [0, 0.5, 1].forEach(function (v) { DD.line(root, 40, py(v), 500, py(v), C.line, 1, '3 5'); T(root, 34, py(v) + 4, v.toFixed(1), 'tk', 'end'); });
    lab.forEach(function (l, i) { T(root, X[i], Y0 + 40, l, 'lab', 'middle'); });
    [[[0.55, 0.48, 0.94, 0.90], C.blue, '視覺＋觸覺', -12], [[0.40, 0.32, 0.72, 0.65], C.orange, '只有視覺', 22]].forEach(function (sr) {
      var v = sr[0], k;
      for (k = 0; k < 3; k++) DD.line(root, X[k], py(v[k]), X[k + 1], py(v[k + 1]), sr[1], 2.5);
      for (k = 0; k < 4; k++) { s('circle', { cx: X[k], cy: py(v[k]), r: 5.5, fill: sr[1] }, root); T(root, X[k], py(v[k]) + sr[3], v[k].toFixed(2), 'num', 'middle'); }
    });
    DD.line(root, 60, 458, 84, 458, C.blue, 3); T(root, 90, 463, '視覺＋觸覺', 'sm'); DD.line(root, 190, 458, 214, 458, C.orange, 3); T(root, 220, 463, '只有視覺', 'sm');
    T(root, 300, 463, '數字：論文表 1、表 2（同圖 7）', 'sm');
    /* two insertion sketches */
    function scene(x, y, title, path, col, note1, note2) {
      box(x, y, 340, 150);
      tint(T(root, x + 14, y + 22, title, 'lab'), col);
      s('rect', { x: x + 30, y: y + 96, width: 26, height: 40, fill: '#2a2f38', stroke: C.mute }, root);
      s('rect', { x: x + 74, y: y + 96, width: 26, height: 40, fill: '#2a2f38', stroke: C.mute }, root);
      T(root, x + 65, y + 146, '插座', 'sm', 'middle');
      s('path', { d: path, fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, root);
      T(root, x + 130, y + 62, note1, 'sm'); T(root, x + 130, y + 82, note2, 'sm');
      T(root, x + 130, y + 132, '示意：插頭尖端的路徑', 'sm');
    }
    scene(530, 116, '只看相機的常見失敗', 'M 600 150 L 592 178 L 596 196 L 594 200 L 597 203 L 594 205', C.orange, '停在插座上方，最後約 2 mm', '下不去（論文的描述）');
    scene(530, 284, '觸覺＋微調後', 'M 600 318 L 590 346 L 598 360 L 588 366 L 598 372 L 592 378 L 595 384 L 595 412', C.blue, '碰到、微調、再碰，然後滑進去', '示範裡沒有、微調時自己長出來');
  }

  st.stepper([
    { say: '先在真機上，每個零件示範 30 次，訓練一個擴散策略。它的輸入是一團點：以桌面版為例，相機點雲 512 點，加上四片感測墊的 1536 個觸覺點。', enter: stage1 },
    { say: '把這個策略原封不動搬進模擬。相機和觸覺都要生出和真機同樣格式的點，所以才需要觸覺模擬。桌面雙臂的零件 00186，成功率從 0.55 變成 0.48。', enter: stage2 },
    { say: '在模擬裡用強化學習微調。DPPO 的做法：把去雜訊的每一步都當成一次決策，用 PPO 一起更新。獎勵很稀疏，裝好才給 1 分。', enter: stage3 },
    { say: '公開的桌面版設定檔一次開 100 個環境，每輪收集 24,000 個環境步（本站計算）。桌面雙臂的零件 00186 在模擬裡的成功率從 0.48 升到 0.94。', enter: stage4 },
    { say: '最後把微調過的策略直接放回真機，不再調整。桌面雙臂的零件 00186：模擬 0.94，真機 0.90；只有視覺的版本是 0.72 和 0.65。', enter: stage5 }
  ]);
});
