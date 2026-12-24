/* h_readout: what leaves the board and what the host script does with it.
 * Real: frame = 0xAA 0x55 + rows x cols bytes, row-major, 2,000,000 baud 8N1, no checksum (firmware + docs protocol table);
 *       host script fast_32_16.py: baseline = per-taxel median of 30 frames; contact = raw - baseline - 15, clipped to 0..100;
 *       if max(contact) < 15 divide by 60, else divide by the frame's own max; EMA (new frame 0.2) before drawing.
 *       Step 4 computes the branch, both heat maps, the text and the plot from ONE matrix (contact()).
 *       Sizes: paper Fig. 2 (24 x 64 mm, 32 x 32 mm, 16 mm, 160 x 160 mm) and Fig. 4 (56.8 x 39.9 mm).
 * Site's own arithmetic (step 2): 386 bytes x 10 bits / 2 Mbaud = 1.93 ms; 384 x 13 us = 4.99 ms (13 ADC clocks at 1 MHz,
 *       ATmega328P datasheet); 384 x 104 us = 39.9 ms with the Arduino default prescaler; 3860 bits / 115200 = 33.5 ms.
 * Illustrative: every heat-map value (resting levels, noise, the pressed blob). */
DD.register('h_readout', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var NR = 12, NC = 32, TH = 15, NS = 60;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  var VIR = [[68, 1, 84], [71, 44, 122], [59, 81, 139], [44, 113, 142], [33, 144, 141], [39, 173, 129], [92, 200, 99], [170, 220, 50], [253, 231, 37]];
  function vir(v) {
    var x = DD.clamp(v, 0, 1) * 8, i = Math.min(Math.floor(x), 7), f = x - i, a = VIR[i], b = VIR[i + 1];
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')';
  }
  function rnd(seed) { var x = seed; return function () { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
  function heat(g, x, y, cell) {
    var cells = [], i, j;
    s('rect', { x: x - 1, y: y - 1, width: NC * cell + 2, height: NR * cell + 2, fill: 'none', stroke: C.line }, g);
    for (i = 0; i < NR; i++) for (j = 0; j < NC; j++) cells.push(s('rect', { x: x + j * cell, y: y + i * cell, width: cell, height: cell, fill: vir(0) }, g));
    return function (fn) { for (var k = 0; k < cells.length; k++) cells[k].setAttribute('fill', vir(fn(Math.floor(k / NC), k % NC))); };
  }
  /* illustrative data: resting level of every taxel and a pressed blob */
  var r0 = rnd(7), BASE = [], i, j;
  for (i = 0; i < NR; i++) { BASE.push([]); for (j = 0; j < NC; j++) BASE[i].push(18 + 26 * r0() + (j > 24 ? 8 : 0)); }
  /* pressed shape: Gaussian centred ON a taxel (row CI, column CJ), so its largest grid value is exactly 1 */
  var CI = 5, CJ = 13, SG = 2.3, SHAPE = [];
  for (i = 0; i < NR; i++) for (j = 0; j < NC; j++) SHAPE.push(Math.exp(-((i - CI) * (i - CI) + (j - CJ) * (j - CJ)) / (2 * SG * SG)));
  /* what fast_32_16.py does to one frame whose strongest taxel is pk above its baseline */
  function contact(pk) {
    var m = [], mx = 0, k, v;
    for (k = 0; k < SHAPE.length; k++) { v = DD.clamp(pk * SHAPE[k] - TH, 0, 100); m.push(v); if (v > mx) mx = v; }
    return { m: m, max: mx, touch: mx >= TH, div: mx >= TH ? mx : NS };
  }

  var live = null;
  var sl = st.slider({ label: '按壓力道：最強那一點比基準值高', min: 0, max: 140, step: 1, value: 60,
    fmt: function (v) { return String(v); }, oninput: function (v) { if (live) live(v); } });
  var slEl = sl.el.parentNode; slEl.style.display = 'none'; sl.fire();

  /* ---------- step 1: one frame ---------- */
  function stepFrame() {
    clear();
    var HX = 30, GX = 130, GY = 96, CW = 14, CH = 15, k;
    T(root, 20, 30, '一幀資料長什麼樣子（標準 12 × 32 感測墊）', 'hd');
    T(root, HX, GY - 14, '起始標記', 'sm'); T(root, GX, GY - 14, '384 個讀數，每個 1 位元組；一列 ＝ 一條感測線上的 32 個點', 'sm');
    ['AA', '55'].forEach(function (b, q) {
      s('rect', { x: HX + q * 40, y: GY, width: 36, height: 26, rx: 4, fill: '#3a2a12', stroke: C.orange }, root);
      tint(T(root, HX + q * 40 + 18, GY + 18, b, 'num', 'middle'), C.orange);
    });
    var cells = [];
    for (k = 0; k < NR * NC; k++) cells.push(s('rect', { x: GX + (k % NC) * CW + 1, y: GY + Math.floor(k / NC) * CH + 1, width: CW - 2, height: CH - 2, rx: 2, fill: '#1c2330' }, root));
    T(root, GX + NC * CW + 10, GY + 12, '← 感測線 0', 'sm'); T(root, GX + NC * CW + 10, GY + 11 * CH + 12, '← 感測線 11', 'sm');
    var cnt = tint(T(root, HX, GY + 64, '', 'num'), C.yellow); T(root, HX, GY + 84, '／386', 'sm');
    var FY = 316;
    tint(T(root, 30, FY, '2 + 12 × 32 = 386 位元組', 'num'), C.yellow); T(root, 262, FY, '每一幀的長度（本站計算）', 'sm');
    tint(T(root, 30, FY + 30, '2,000,000 baud、8N1', 'num'), C.yellow); T(root, 232, FY + 30, '每個位元組在線上佔 10 個位元', 'sm');
    tint(T(root, 30, FY + 62, '沒有檢查碼、沒有幀編號、沒有長度欄位', 'lab'), C.red);
    T(root, 30, FY + 86, '掉了位元組，接收端無法察覺；它還可能把資料裡碰巧出現的 AA 55 當成新的一幀。', 'sm');
    T(root, 30, FY + 110, '官方文件：編號和時間戳要在主機端自己加。PyFlexiTac 的時間戳是主機解析完這一幀的時刻，不是取樣的時刻。', 'sm');
    T(root, 30, FY + 142, '官方硬體程式庫附的韌體掃 16 × 32，一幀是 2 + 512 = 514 位元組；韌體和讀取程式的列數不一致，畫面就會錯位。', 'sm');
    function show(n) {
      for (var q = 0; q < cells.length; q++) cells[q].setAttribute('fill', q < n - 2 ? C.teal : '#1c2330');
      cnt.textContent = String(Math.min(n, 386));
    }
    if (DD.reduce) { show(386); return; }                /* static full frame; loop() would redraw t = 0 */
    show(0);
    st.loop(function (t) { var ph = t % 8; show(ph < 6.4 ? Math.floor(ph / 6.4 * 386) : 386); });
  }

  /* ---------- step 2: does 100 Hz fit ---------- */
  function stepBudget() {
    clear();
    var AX = 330, PXMS = 11.2, Y0 = 92, RH = 54;
    function xs(ms) { return AX + ms * PXMS; }
    T(root, 20, 30, '每幀 10 毫秒，放得進去嗎？（本站推算）', 'hd');
    T(root, 20, 52, '長條是各自需要的時間，不是加總；序列傳輸在背景進行，和類比轉換重疊。', 'sm');
    var rows = [
      { n: '100 Hz 的一幀', sub: '論文給的更新率', ms: 10, col: C.yellow, v: '10 ms' },
      { n: '類比轉換 384 次 × 13 µs', sub: '韌體把 ADC 預除頻設成 16', ms: 4.992, col: C.green, v: '4.99 ms' },
      { n: '序列傳輸 386 × 10 位元', sub: '2,000,000 baud', ms: 1.93, col: C.green, v: '1.93 ms' },
      { n: '若用 Arduino 預設的 ADC', sub: '預除頻 128：384 次 × 104 µs', ms: 39.936, col: C.red, v: '39.9 ms' },
      { n: '若用常見的 115,200 baud', sub: '3,860 位元 ÷ 115,200', ms: 33.507, col: C.red, v: '33.5 ms' }
    ];
    var bars = rows.map(function (r, k) {
      var y = Y0 + k * RH;
      T(root, 20, y + 4, r.n, 'lab'); T(root, 20, y + 23, r.sub, 'sm');
      var b = s('rect', { x: AX, y: y - 8, width: 0, height: 18, rx: 3, fill: r.col }, root);
      var v = tint(T(root, AX + 8, y + 6, r.v, 'num'), C.yellow);
      return { b: b, v: v, ms: r.ms };
    });
    var AY = Y0 + 5 * RH - 14;
    DD.line(root, AX, AY, xs(40), AY, C.mute, 1.2);
    [0, 10, 20, 30, 40].forEach(function (m) { DD.line(root, xs(m), AY, xs(m), AY + 5, C.mute, 1); T(root, xs(m), AY + 19, m + ' ms', 'tk', 'middle'); });
    DD.line(root, xs(10), Y0 - 22, xs(10), AY, C.yellow, 1.2, '5 4');
    T(root, 20, AY + 48, '13 µs ＝ ATmega328P 規格書的 13 個 ADC 時脈（16 MHz ÷ 16 ＝ 1 MHz）。迴圈裡其他指令的時間沒有算進去，', 'sm');
    T(root, 20, AY + 68, '專案也沒有公布實測的時序。官方文件寫「約 100 幀／秒，視電腦而定」，同一頁的範例輸出印的是 85–87。', 'sm');
    st.anim(1100, function (t) {
      bars.forEach(function (e) { var w = e.ms * PXMS * t; e.b.setAttribute('width', w.toFixed(1)); e.v.setAttribute('x', (e.ms < 10 ? xs(10) + 10 : AX + w + 8).toFixed(1)); });
    });
  }

  /* ---------- step 3: baseline ---------- */
  function stepBaseline() {
    clear();
    var CELL = 8, XS = [30, 322, 614], Y = 118, W = NC * CELL;
    T(root, 20, 30, '基準值：先記住每個點「沒被碰」的讀數', 'hd');
    T(root, 20, 52, '熱圖的數值和顏色為示意；做法（30 幀、取中位數）依官方主機程式', 'sm');
    var hA = heat(root, XS[0], Y, CELL), hB = heat(root, XS[1], Y, CELL), hC = heat(root, XS[2], Y, CELL);
    var tA = T(root, XS[0], Y - 12, '', 'lab'); T(root, XS[1], Y - 12, '② 每個點取中位數 ＝ 基準值', 'lab'); T(root, XS[2], Y - 12, '③ 之後：原始讀數 − 基準值', 'lab');
    T(root, XS[0] + W + 10, Y + 54, '→', 'lab', 'middle'); T(root, XS[1] + W + 18, Y + 54, '→', 'lab', 'middle');
    T(root, XS[0], Y + NR * CELL + 22, '沒被碰時，各點的讀數不一樣', 'sm');
    T(root, XS[1], Y + NR * CELL + 22, '每個點各有一個基準值', 'sm');
    T(root, XS[2], Y + NR * CELL + 22, '按下去：只剩被壓的地方亮起來', 'sm');
    var pb = s('rect', { x: XS[0], y: Y + NR * CELL + 34, width: 0, height: 6, rx: 3, fill: C.blue }, root);
    s('rect', { x: XS[0], y: Y + NR * CELL + 34, width: W, height: 6, rx: 3, fill: 'none', stroke: C.line }, root);
    var NY = 300;
    tint(T(root, 30, NY, '30 幀', 'num'), C.yellow); T(root, 92, NY, '主機程式第一次讀取時才開始收，不是通電時。官方文件：這第一秒不要碰感測墊。', 'lab');
    T(root, 30, NY + 30, '那時壓著的力會被記成「零」。裝上夾爪後受力改變，也要重新記一次。', 'lab');
    T(root, 30, NY + 62, '官方文件：每個點都有自己的靜止讀數，所以在設門檻或正規化之前，要先扣掉基準值。', 'sm');
    T(root, 30, NY + 84, '基準值只是把起點對齊，不是把讀數換算成牛頓。', 'sm');
    var nr = rnd(99), noise = [];
    for (i = 0; i < NR * NC; i++) noise.push(nr());
    function draw(f) {                                   /* f = frame counter */
      var k = f % 30;
      hA(function (a, b) { return (BASE[a][b] + 6 * (noise[(a * NC + b + f * 37) % (NR * NC)] - 0.5)) / 120; });
      tA.textContent = '① 第一次讀取先收 30 幀：第 ' + (k + 1) + ' 幀';
      pb.setAttribute('width', (W * (k + 1) / 30).toFixed(1));
    }
    hB(function (a, b) { return BASE[a][b] / 120; });
    hC(function (a, b) { return (70 * SHAPE[a * NC + b] + 3 * (noise[a * NC + b] - 0.5)) / 120; });
    if (DD.reduce) { draw(29); return; }                 /* static: 30th frame; loop() would redraw t = 0 */
    draw(0);
    st.loop(function (t) { draw(Math.floor(t * 8)); });
  }

  /* ---------- step 4: normalisation (slider) ---------- */
  function stepNorm() {
    clear();
    var CELL = 10, XL = 40, XR = 520, Y = 110, W = NC * CELL;
    T(root, 20, 30, '正規化：判定有接觸時，平滑前的峰值約為 1', 'hd');
    T(root, 20, 52, '算式依官方主機程式（門檻 15、雜訊除數 60）；按壓的形狀與數值為示意', 'sm');
    T(root, XL, Y - 12, '扣掉基準值和門檻後（0–100）', 'lab'); T(root, XR, Y - 12, '正規化後拿去畫圖的值（0–1）', 'lab');
    var hL = heat(root, XL, Y, CELL), hR = heat(root, XR, Y, CELL);
    T(root, XL + W + 70, Y + 66, '→', 'big', 'middle');
    var aL = T(root, XL, Y + NR * CELL + 18, '', 'sm'), aR = T(root, XR, Y + NR * CELL + 18, '', 'sm');
    var NY = 276, PX = 560, PW = 280, PY = 286, PH = 110;
    var l1 = T(root, 40, NY, '', 'lab'), l2 = T(root, 40, NY + 28, '', 'lab'), l3 = T(root, 40, NY + 56, '', 'lab');
    var l4 = T(root, 40, NY + 84, '', 'lab'), l5 = T(root, 40, NY + 118, '', 'num');
    T(root, 40, NY + 146, '判定有接觸後壓得更用力：左圖變亮；右圖的峰值仍約為 1，其他格的亮度和亮區大小仍可能改變。', 'sm');
    T(root, 40, NY + 167, '這套程式畫圖前還做時間平滑（新的一幀佔 0.2）：持續壓在同一位置時，畫面上的峰值才會逐幀靠近 1。', 'sm');
    T(root, 40, NY + 188, '另一套官方讀取程式 PyFlexiTac 的預設是門檻 25、除數 30，沒有時間平滑。要保留力道，就要記錄原始讀數和基準值。', 'sm');
    /* small plot: brightest output vs press strength */
    s('rect', { x: PX, y: PY, width: PW, height: PH, fill: '#10151c', stroke: C.line }, root);
    T(root, PX, PY - 8, '右圖最亮的點（平滑前）', 'sm'); T(root, PX + PW, PY + PH + 18, '最強的點比基準值高多少 →', 'sm', 'end');
    T(root, PX - 8, PY + 6, '1', 'tk', 'end'); T(root, PX - 8, PY + PH + 2, '0', 'tk', 'end');
    function outOf(p) { var f = contact(p); return f.max / (f.div + 1e-6); }
    var d = '', p;
    for (p = 0; p <= 140; p++) d += (p ? ' L' : 'M') + (PX + PW * p / 140).toFixed(1) + ' ' + (PY + PH * (1 - outOf(p))).toFixed(1);
    s('path', { d: d, fill: 'none', stroke: C.blue, 'stroke-width': 2 }, root);
    DD.line(root, PX + PW * 30 / 140, PY, PX + PW * 30 / 140, PY + PH, C.mute, 1, '3 4');
    T(root, PX + PW * 30 / 140 + 6, PY + PH - 8, '30：判定有接觸', 'sm');
    var dot = s('circle', { r: 6, fill: C.yellow, stroke: '#161b22', 'stroke-width': 2 }, root);
    live = function (pk) {
      var f = contact(pk), c = f.max, touch = f.touch, div = f.div, nz = 0, half = 0, k2;
      for (k2 = 0; k2 < f.m.length; k2++) { if (f.m[k2] > 0) nz++; if (f.m[k2] / (div + 1e-6) >= 0.5) half++; }
      aL.textContent = '大於 0 的格數：' + nz;
      aR.textContent = '大於 0 的格數：' + nz + '；達到 0.5 的格數：' + half;
      hL(function (a, b) { return f.m[a * NC + b] / 100; });
      hR(function (a, b) { return f.m[a * NC + b] / (div + 1e-6); });
      l1.textContent = '最強的點：原始讀數 − 基準值 ＝ ' + pk;
      l2.textContent = '再扣門檻 15，夾在 0–100 之間 ＝ ' + c;
      l3.textContent = touch ? '這一幀的最大值 ≥ 15 → 判定「有接觸」' : '這一幀的最大值 < 15 → 判定「沒有接觸」';
      l4.textContent = touch ? '整幀除以當幀最大值 ' + c : '整幀除以固定的 60';
      l5.textContent = '右圖最亮的點（平滑前）＝ ' + (c / (div + 1e-6)).toFixed(2);
      tint(l3, touch ? C.green : C.soft); tint(l5, C.yellow);
      DD.set(dot, { cx: PX + PW * pk / 140, cy: PY + PH * (1 - outOf(pk)) });
    };
    live(sl.get());
  }

  /* ---------- step 5: sizes ---------- */
  function stepSizes() {
    clear();
    var K = 1.62, Y = 96;
    T(root, 20, 30, '同一種讀取電路，不同大小的感測墊', 'hd');
    T(root, 20, 52, '感測墊和 32×16 讀取板按同一比例畫（尺寸來自論文圖 2、圖 4）', 'sm');
    function pad(x, y, wmm, hmm, name, pts, size, dashed) {
      s('rect', { x: x, y: y, width: wmm * K, height: hmm * K, rx: 2, fill: dashed ? 'none' : '#df8401', stroke: dashed ? C.mute : '#6b2a03', 'stroke-width': 1.2, 'stroke-dasharray': dashed ? '5 4' : 'none' }, root);
      var cx = x + wmm * K / 2, by = y + hmm * K;
      T(root, cx, by + 20, name, 'lab', 'middle'); tint(T(root, cx, by + 40, pts, 'num', 'middle'), C.yellow); T(root, cx, by + 58, size, 'sm', 'middle');
    }
    pad(40, Y + 52, 16, 32, '8×16', '128 點', '寬 16 mm');
    pad(140, Y + 52, 32, 32, '16×16', '256 點', '32 × 32 mm');
    pad(262, Y, 24, 64, '32×12', '384 點', '24 × 64 mm');
    /* 32x16 board to scale */
    var BX = 370, BY = Y + 20;
    s('rect', { x: BX, y: BY, width: 56.8 * K, height: 39.9 * K, rx: 4, fill: '#1f6a3a', stroke: '#12421f' }, root);
    tint(T(root, BX + 56.8 * K / 2, BY + 30, '32×16', 'lab', 'middle'), C.ink); tint(T(root, BX + 56.8 * K / 2, BY + 50, '讀取板', 'sm', 'middle'), '#cfe8d6');
    tint(T(root, BX + 56.8 * K / 2, BY + 39.9 * K + 20, '56.8 × 39.9 mm', 'num', 'middle'), C.yellow);
    T(root, BX + 56.8 * K / 2, BY + 39.9 * K + 40, '多工器 1 顆', 'sm', 'middle');
    s('path', { d: 'M40 ' + (Y + 190) + ' V' + (Y + 200) + ' H462 V' + (Y + 190), fill: 'none', stroke: C.green, 'stroke-width': 1.5 }, root);
    tint(T(root, 251, Y + 222, '這三種都在 32×16 讀取板的範圍內', 'lab', 'middle'), C.green);
    T(root, 251, Y + 244, '它最多能讀 16 條感測線 × 32 條驅動線 ＝ 512 點；論文：較小的墊只用部分通道', 'sm', 'middle');
    /* 32x32 mat */
    var MX = 560, MS = 160 * K;
    s('rect', { x: MX, y: Y - 8, width: MS, height: MS, rx: 3, fill: '#df8401', stroke: '#6b2a03', 'stroke-width': 1.2 }, root);
    tint(T(root, MX + MS / 2, Y + MS / 2 - 14, '32×32', 'hd', 'middle'), '#161b22');
    tint(T(root, MX + MS / 2, Y + MS / 2 + 10, '1024 點', 'num', 'middle'), '#161b22');
    tint(T(root, MX + MS / 2, Y + MS / 2 + 32, '160 × 160 mm', 'sm', 'middle'), '#161b22');
    tint(T(root, MX + MS / 2, Y + MS + 16, '要換 32×32 讀取板：多工器 2 顆', 'lab', 'middle'), C.orange);
    T(root, MX + MS / 2, Y + MS + 38, '移位暫存器同樣是 4 顆（官方電路圖）', 'sm', 'middle');
    T(root, 20, 432, '沿用 32×16 讀取板的條件（官方文件）：腳數與接線相容；韌體的列數、行數、多工器起始通道，和主機端的矩陣大小要一起設對。', 'sm');
    T(root, 20, 454, '用官方產生器 FlexiTac-Gen 做的感測墊，預設有一個方向的接腳交錯排列，資料要在程式裡重排回來。', 'sm');
    T(root, 20, 476, '8×16 論文只標了寬度，高度是本站按 2 mm 間距推算；32×32 讀取板的韌體，官方文件目前沒有收錄。', 'sm');
  }

  var fns = [stepFrame, stepBudget, stepBaseline, stepNorm, stepSizes];
  var says = [
    '韌體每一輪先送兩個起始位元組 AA 55，再邊掃描邊送：每讀完一個點就送出 1 個位元組，共 384 個，一列接一列。沒有檢查碼，也沒有編號。',
    '100 Hz 等於每幀 10 毫秒。照韌體設定估算，類比轉換約 5 毫秒、序列傳輸約 2 毫秒，兩項各自小於 10 毫秒；但這還不能證實整機達到 100 Hz。',
    '每個點沒被碰的時候，各有自己的靜止讀數，不一定是 0。主機程式第一次讀取時先收 30 幀，取每個點的中位數當基準值，之後每幀都先扣掉它。',
    '拖滑桿改變按壓力道。沒判定接觸時整幀除以固定的 60；判定有接觸後改除以當幀最大值，平滑前的峰值約為 1，不再反映力道；其他格的亮度和亮區大小仍可能改變。',
    '同一塊 32×16 讀取板可以讀不超過 16×32 的感測墊，但韌體尺寸、多工器起始通道、主機端矩陣大小要一起設對；32×32 大墊要換 32×32 讀取板。'
  ];
  st.stepper(says.map(function (say, k) {
    return { say: say, enter: function () { live = null; slEl.style.display = k === 3 ? '' : 'none'; fns[k](); } };
  }));
});
