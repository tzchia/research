/* g_eco: the home page timeline (src/site/index.txt L391-744), one period per step, then counts from the
 * Awesome-FlexiTac list (index.html of commit 55c6133, 2026-12-11). Dates, venues and order are the home page's;
 * the one-line descriptions are this site's own neutral wording; the counts in the last step are this site's tally
 * of the list's own labels. No ranking: rows keep the home page's order. */
DD.register('g_eco', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function rich(p, x, y, parts, cls, anchor) {
    var t = s('text', { x: x, y: y, 'class': cls || 'lab' }, p);
    if (anchor) t.setAttribute('text-anchor', anchor);
    parts.forEach(function (q) {
      var sp = s('tspan', {}, t);
      if (typeof q === 'string') sp.textContent = q; else { sp.textContent = q[0]; sp.setAttribute('class', q[1]); }
    });
    return t;
  }
  function col(t, c) { t.style.fill = c; return t; }
  var GREY = '#6e7681';
  var KC = { q: GREY, own: C.blue, plat: C.green, com: C.orange };

  /* t = year + (month - 1) / 12; k: own = the project's own papers, plat = hardware / platform releases, com = community */
  var P = [
    { name: '2023–24', sub: '問題，和第一個證明', t0: 2023.58, t1: 2024.95, items: [
      { d: '2023.09', t: 2023.667, k: 'q', n: '開始做 3D-ViTac', v: '', q: '首頁寫的問題：便宜、可彎的壓阻式陣列，能不能讓機器人操作變好？' },
      { d: '2024.10', t: 2024.75, k: 'own', n: '3D-ViTac', v: 'CoRL 2024', q: '觸覺和視覺放進同一個 3D 表示，再交給擴散策略；用的是 V1（16×16、間距 3 mm）。' }] },
    { name: '2025', sub: '把觸覺資料變多', t0: 2025.0, t1: 2025.95, items: [
      { d: '2025', t: null, k: 'plat', n: 'FlexiTac V2', v: '硬體', q: '用軟性電路板取代導電紗線；32×12、間距 2 mm。首頁沒寫月份。' },
      { d: '2025.07', t: 2025.5, k: 'own', n: 'Touch in the Wild', v: 'NeurIPS 2025', q: '手持夾爪到實驗室外收觸覺示範；首頁強調不同感測器之間讀數一致。' },
      { d: '2025.10', t: 2025.75, k: 'own', n: 'VT-Refine', v: 'CoRL 2025', q: '先用少量真實示範訓練，再到觸覺模擬裡用強化學習微調，回真機做雙臂組裝。' }] },
    { name: '2026 上半', sub: '開源，接上常用平台', t0: 2026.1, t1: 2026.5, items: [
      { d: '2026.03', t: 2026.167, k: 'plat', n: '全面開源', v: '平台', q: '讀取韌體、軟體、製作指南放上 GitHub；技術報告 2026 年 4 月上 arXiv。' },
      { d: '2026.05', t: 2026.333, k: 'plat', n: 'LeFlexiTac', v: '平台', q: '把 FlexiTac 接進 LeRobot 的 SO10X 手臂：ACT、Diffusion Policy、Pi0.5、SmolVLA 都有觸覺路徑。' },
      { d: '2026.06', t: 2026.417, k: 'com', n: 'Policy Consensus', v: 'ICRA 2026', q: '每種感測各訓練一個擴散專家，再用學出來的 router 合併，避免視覺蓋過觸覺。' },
      { d: '2026.06', t: 2026.417, k: 'com', n: 'ViTaS', v: 'ICRA 2026', q: '視覺與觸覺的對比式融合；12 個模擬環境、3 個真實環境。清單註記：用的是 V1。' }] },
    { name: 'IROS 2026', sub: '2026.09，三篇', t0: 2026.6, t1: 2026.74, items: [
      { d: '2026.09', t: 2026.667, k: 'com', n: 'VTAP Gripper', v: 'IROS 2026', q: '指尖用 FlexiTac，再加一個視觸覺主動手掌，做手內操作。' },
      { d: '2026.09', t: 2026.667, k: 'com', n: 'Tactile Quadruped', v: 'IROS 2026', q: '四足機器人的移動操作：高層策略學自人類示範，全身控制在模擬裡訓練。' },
      { d: '2026.09', t: 2026.667, k: 'com', n: 'TacVLA', v: 'IROS 2026', q: '在 VLA 加一個接觸閘門：有接觸時才啟用觸覺 token。' }] },
    { name: 'CoRL 2026', sub: '2026.11', t0: 2026.77, t1: 2026.9, items: [
      { d: '2026.11', t: 2026.833, k: 'own', n: 'FlexiTac', v: 'CoRL 2026 Demo Track', q: '平台本身的技術報告：軟性感測墊加多通道讀取板。' },
      { d: '2026.11', t: 2026.833, k: 'plat', n: 'FlexiTac-Gen', v: '平台', q: '替自己的夾爪設計感測器的工具，也就是上面「夾爪不是長方形」那一節。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'TacCoRL', v: 'CoRL 2026', q: '模擬與真實資料一起訓練，再加模擬裡的強化學習，把觸覺放進 VLA。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'WT-UMI', v: 'CoRL 2026', q: '穿戴式全身觸覺介面，讓人形機器人學需要控制力道的操作。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'DexFLEX', v: 'CoRL 2026', q: 'LEAP 靈巧手，每個指尖一片 10×6 陣列；控制器挑選接觸穩定的動作片段。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'TAC-LOCO', v: 'CoRL 2026', q: '四足機器人的腿、手臂、夾爪用同一個強化學習控制器，輸入加上夾爪觸覺。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'ViTaForce', v: 'CoRL 2026', q: '觸覺、視覺、末端受力兩兩配對做預訓練，再給擴散策略做精密組裝。' },
      { d: '2026.11', t: 2026.833, k: 'com', n: 'TactX', v: 'CoRL 2026', q: '把壓阻式、磁式、視覺式三種觸覺感測器對齊到同一個表示，測跨感測器轉移。' }] }
  ];

  var AX0 = 60, AX1 = 850, AY = 112, TA = 2023.5, TB = 2027.0;
  function X(t) { return AX0 + (t - TA) / (TB - TA) * (AX1 - AX0); }

  /* ---------- fixed: title, legend, axis ---------- */
  var title = T(svg, 24, 30, '', 'hd');
  var sub = T(svg, 24, 52, '', 'sm');
  var lg = s('g', {}, svg);
  [['own', '本家論文'], ['plat', '硬體／平台釋出'], ['com', '社群論文']].forEach(function (a, i) {
    s('circle', { cx: 30 + i * 150, cy: 74, r: 5, fill: KC[a[0]] }, lg);
    T(lg, 42 + i * 150, 79, a[1], 'sm');
  });
  var band = s('rect', { x: 0, y: AY - 14, width: 0, height: 28, rx: 6, fill: 'rgba(88,196,221,0.10)', stroke: C.blue, 'stroke-width': 1, 'stroke-opacity': 0.5 }, svg);
  DD.line(svg, AX0, AY, AX1, AY, C.line, 1.5);
  [2024, 2025, 2026, 2027].forEach(function (y) {
    DD.line(svg, X(y), AY - 6, X(y), AY + 6, C.dim || GREY, 1.5);
    T(svg, X(y), AY + 24, String(y), 'tk', 'middle');
  });
  /* V2: the home page gives only the year, so it is a bar over 2025, not a dot */
  var dots = [];
  P.forEach(function (p, pi) {
    var stack = {};
    p.items.forEach(function (it) {
      var el;
      if (it.t === null) {
        el = s('rect', { x: X(2025), y: AY + 30, width: X(2026) - X(2025), height: 5, rx: 2.5, fill: KC[it.k] }, svg);
      } else {
        var key = it.t.toFixed(3), n = stack[key] || 0; stack[key] = n + 1;
        el = s('circle', { cx: X(it.t), cy: AY - n * 11, r: 4.5, fill: KC[it.k] }, svg);
      }
      dots.push({ el: el, pi: pi });
    });
  });
  var v2note = T(svg, (X(2025) + X(2026)) / 2, AY + 52, 'V2：首頁只寫 2025', 'sm', 'middle');

  /* ---------- per-period rows ---------- */
  var RY = 176, RG = [];
  P.forEach(function (p) {
    var g = s('g', { display: 'none' }, svg), h = p.items.length > 6 ? 43 : 52;
    p.items.forEach(function (it, i) {
      var y = RY + i * h;
      s('circle', { cx: 32, cy: y - 5, r: 4.5, fill: KC[it.k] }, g);
      T(g, 46, y, it.d, 'tk');
      rich(g, 112, y, [[it.n, 'hd'], it.v ? '　' + it.v : ''], 'sm');
      T(g, 112, y + 20, it.q, 'lab');
    });
    RG.push(g);
  });

  /* ---------- last step: counts from the Awesome list ---------- */
  var gc = s('g', { display: 'none' }, svg);
  function bars(x, y, head, rows, max, w, note) {
    T(gc, x, y, head, 'hd');
    rows.forEach(function (r, i) {
      var yy = y + 26 + i * 25;
      T(gc, x + 118, yy + 4, r[0], 'sm', 'end');
      s('rect', { x: x + 126, y: yy - 8, width: Math.max(2, r[1] / max * w), height: 14, rx: 3, fill: r[2] || C.blue, opacity: 0.85 }, gc);
      T(gc, x + 126 + r[1] / max * w + 8, yy + 5, String(r[1]), 'num');
    });
    if (note) T(gc, x, y + 26 + rows.length * 25 + 8, note, 'sm');
  }
  bars(24, 186, '卡片的層級（共 38 張）', [
    ['用 FlexiTac 做的', 28, C.orange], ['受它啟發', 8, C.purple], ['感測器本身', 1, C.blue], ['前身研究', 1, GREY]], 28, 110, '層級是清單自己標的');
  bars(318, 186, '主題標籤（一張可多個）', [
    ['硬體設計', 22], ['多模態學習', 18], ['模擬', 5], ['手套／手', 5], ['移動操作', 3], ['資料集', 2], ['產業部署', 2]], 22, 100, '7 個標籤合計 57 次');
  bars(612, 186, '「用它做的」28 張標示的發表處', [
    ['會議／期刊', 16, C.green], ['研討會 workshop', 3, C.teal], ['預印本／審查中', 6, GREY], ['沒有標', 3, GREY]], 16, 90, '依卡片上的標籤，本站沒有逐一核對');
  T(gc, 24, 420, '本站統計：Awesome-FlexiTac 清單 2026-12-11 的版本（commit 55c6133）。清單沒有「用在哪種機器人」這個欄位，本站不自行分類。', 'sm');
  T(gc, 24, 442, '首頁時間軸的 19 張卡裡，有 16 張也在這份清單；清單另外還有手套、三軸感測器、產業案例等，見下方連結。', 'sm');

  function enter(pi) {
    var p = P[pi];
    RG.forEach(function (g, k) { g.setAttribute('display', k === pi ? 'inline' : 'none'); });
    gc.setAttribute('display', 'none');
    title.textContent = p.name + '：' + p.sub;
    sub.textContent = '日期、發表處與順序照專案首頁的時間軸；每一行的說明是本站的白話改寫';
    DD.set(band, { x: X(p.t0) - 8, width: X(p.t1) - X(p.t0) + 16, opacity: 1 });
    dots.forEach(function (d) { d.el.setAttribute('opacity', d.pi === pi ? 1 : (d.pi < pi ? 0.45 : 0.12)); });
    v2note.setAttribute('opacity', pi === 1 ? 1 : 0.4);
  }

  st.stepper([
    { say: '一切從一個問題開始：便宜、可彎的壓阻式觸覺陣列，能不能讓機器人操作變好？2024 年的 3D-ViTac 是第一個回答。',
      enter: function () { enter(0); } },
    { say: '2025 年做了三件事：感測墊改成軟性電路板（V2）、帶出實驗室收資料、把觸覺搬進模擬。',
      enter: function () { enter(1); } },
    { say: '2026 年上半：韌體、軟體、製作指南開源，並接上 LeRobot。首頁時間軸也在 ICRA 2026 列出兩篇社群研究。',
      enter: function () { enter(2); } },
    { say: 'IROS 2026 的三篇把感測器帶到新的身體和模型上：有主動手掌的夾爪、四足機器人、VLA。',
      enter: function () { enter(3); } },
    { say: 'CoRL 2026 這一排有八張卡：技術報告、設計工具，加上六篇社群論文，從人形、靈巧手到跨感測器的表示。',
      enter: function () { enter(4); } },
    { say: '換成 Awesome-FlexiTac 清單來數：38 張卡片，28 張標為「用 FlexiTac 做的」。主題最多的是硬體設計和多模態學習。',
      enter: function () {
        RG.forEach(function (g) { g.setAttribute('display', 'none'); });
        gc.setAttribute('display', 'inline');
        title.textContent = '清單上有多少、各屬哪一類';
        sub.textContent = '下面三組長條數的是 Awesome-FlexiTac 清單；上面的時間軸仍是首頁的 19 張卡';
        band.setAttribute('opacity', 0);
        dots.forEach(function (d) { d.el.setAttribute('opacity', 0.9); });
        v2note.setAttribute('opacity', 0.4);
      } }
  ]);
});
