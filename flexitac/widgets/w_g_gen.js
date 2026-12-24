/* g_gen: what FlexiTac-Gen does between "an STL of my gripper" and "two Gerber ZIPs", stage by stage, following the
 * real modules of FlexiTac/flexitac-gen (surface/*.py, engine/*.py, exporters/*.py at SOURCE_COMMIT 9fb6a1e).
 * Yellow numbers are the code's / profile's / docs' values. Step 3's counter is this site's simplification
 * (a rectangular border, no rotation, no mask): floor((L - 2*0.5 - e)/p) + 1 per side, capped; tools/check_g.py
 * asserts that it reproduces the four UMI fin-ray sensors in the Library. All drawings are schematic (示意).
 * Yellow = values read from code / profile / page controls; step 3's computed readout is deliberately not yellow. */
DD.register('g_gen', function (st) {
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
  var GREY = '#6e7681', GREY2 = '#8b949e', N = 'num';

  /* ---------- pipeline strip (always visible) ---------- */
  var PILL = [['① 讀檔、選面', 'mesh・select'], ['② 攤平', 'chart・solve・bend'], ['③ 擺格點', 'fit・fieldfit'],
              ['④ 佈線', 'diagonal・layout'], ['⑤ 檢查', 'drc'], ['⑥ 輸出', 'direct_gerber 等']], pills = [];
  T(svg, 24, 24, 'surface/（從 3D 模型到格點）', 'sm');
  T(svg, 456, 24, 'engine/（兩片電路板）', 'sm');
  T(svg, 744, 24, 'exporters/', 'sm');
  DD.line(svg, 24, 30, 448, 30, GREY, 1); DD.line(svg, 456, 30, 736, 30, GREY, 1); DD.line(svg, 744, 30, 880, 30, GREY, 1);
  PILL.forEach(function (a, i) {
    var x = 24 + i * 144;
    var r = s('rect', { x: x, y: 38, width: 136, height: 46, rx: 8, fill: 'none', stroke: C.line, 'stroke-width': 1.5 }, svg);
    pills.push({ r: r, a: T(svg, x + 68, 58, a[0], 'lab', 'middle'), b: T(svg, x + 68, 76, a[1], 'sm', 'middle') });
  });
  function light(set) {
    pills.forEach(function (p, i) {
      var on = set.indexOf(i) >= 0;
      DD.set(p.r, { stroke: on ? C.blue : C.line, fill: on ? 'rgba(88,196,221,0.08)' : 'none', 'stroke-width': on ? 2.2 : 1.5 });
      p.a.style.fill = on ? C.blue : GREY2; p.b.style.fill = on ? '#c9d1d9' : GREY;
    });
  }
  var G = [];
  function grp() { var g = s('g', { display: 'none' }, svg); G.push(g); return g; }
  function show(i) { G.forEach(function (g, k) { g.setAttribute('display', k === i ? 'inline' : 'none'); }); }

  /* ---------- step 1: inputs ---------- */
  /* UMI default (docs/CAD_MODE.md, static/vendor/umi/default-fit.json): the grid border is the 65 mm of the contact
   * face nearest the tip, the face is 25.8 mm wide, both tails are 70.46 mm long and end 20 mm past the part's own
   * edge at the mount end.  The face length drawn here (about 120 mm = area 3088.6 mm2 / 25.8 mm) is this site's
   * estimate, so the drawing is marked as a sketch. */
  var g1 = grp();
  T(g1, 24, 116, '輸入：一個 STL，點兩下', 'hd');
  (function () {
    var K = 3.1, TIPX = 482, Y0 = 150, H = 25.8 * K, MX = TIPX - 119.7 * K, BX = TIPX - 65 * K, EX = MX - 20 * K;
    s('rect', { x: MX, y: Y0, width: TIPX - MX, height: H, fill: 'rgba(255,146,72,0.24)', stroke: C.orange, 'stroke-width': 1.5 }, g1);
    s('rect', { x: EX, y: Y0 + H / 2 - 13, width: BX - EX, height: 26, fill: 'rgba(88,196,221,0.16)', stroke: C.blue, 'stroke-width': 1 }, g1);
    s('rect', { x: BX, y: Y0, width: TIPX - BX, height: H, fill: 'rgba(255,255,255,0.05)', stroke: '#e6edf3', 'stroke-width': 1.2, 'stroke-dasharray': '6 4' }, g1);
    DD.line(g1, MX, Y0, MX, Y0 + H, C.red, 4);
    T(g1, TIPX, Y0 - 8, '指尖', 'sm', 'end');
    col(T(g1, MX + 8, Y0 + 18, '點選的面（橘色）', 'sm'), C.orange);
    T(g1, (BX + TIPX) / 2, Y0 + 18, '白色虛線＝格點邊框', 'sm', 'middle');
    col(T(g1, (EX + BX) / 2 + 20, Y0 + H / 2 + 5, '兩條尾巴（疊在一起）', 'sm', 'middle'), C.blue);
    col(T(g1, MX + 8, Y0 + H + 18, '底邊（紅色）：零件靠安裝端的邊，尾巴往這一邊出去', 'sm'), C.red);
    var yd = Y0 + H + 38;
    DD.line(g1, BX, yd, TIPX, yd, GREY2, 1); DD.line(g1, BX, yd - 5, BX, yd + 5, GREY2, 1); DD.line(g1, TIPX, yd - 5, TIPX, yd + 5, GREY2, 1);
    rich(g1, (BX + TIPX) / 2, yd + 18, ['邊框：從指尖算起 ', ['65', N], ' mm'], 'sm', 'middle');
    DD.line(g1, EX, yd, MX, yd, GREY2, 1); DD.line(g1, EX, yd - 5, EX, yd + 5, GREY2, 1); DD.line(g1, MX, yd - 5, MX, yd + 5, GREY2, 1);
    rich(g1, EX - 4, yd + 18, ['超出零件邊緣 ', ['20', N], ' mm'], 'sm');
    DD.line(g1, TIPX + 12, Y0, TIPX + 12, Y0 + H, GREY2, 1); DD.line(g1, TIPX + 7, Y0, TIPX + 17, Y0, GREY2, 1); DD.line(g1, TIPX + 7, Y0 + H, TIPX + 17, Y0 + H, GREY2, 1);
    rich(g1, TIPX + 6, Y0 + H + 18, [['25.8', N], ' mm'], 'sm');
  })();
  T(g1, 24, 312, '示意：頁面一打開載入的 UMI fin-ray 手指。65、25.8、20 mm 來自原始碼；', 'sm');
  T(g1, 24, 330, '整個面的長度是本站由面積估的，輪廓未照實畫。這個範例兩條尾巴各長 70.46 mm。', 'sm');
  rich(g1, 560, 150, ['檔案：', ['STL', N], '，約 ', ['63.75', N], ' MiB 以下、']);
  rich(g1, 560, 172, ['最多 ', ['1,000,000', N], ' 個三角形']);
  T(g1, 560, 194, '在瀏覽器裡載入、計算，模型不會上傳', 'sm');
  rich(g1, 560, 226, ['選面：從點到的三角形往外長，']);
  rich(g1, 560, 248, ['遇到超過 ', ['30°', N], ' 的稜線就停，']);
  rich(g1, 560, 270, ['並避開彎曲半徑 < ', ['4', N], ' mm 的圓角']);
  rich(g1, 560, 302, ['間距 ', ['2.0', N], ' mm（可設 ', ['0.6–10', N], '）']);
  rich(g1, 560, 324, ['電極寬＝間距 × ', ['0.5', N]]);
  rich(g1, 560, 346, ['最多 ', ['32', N], ' 列 × ', ['32', N], ' 欄（可調到 ', ['64', N], '）']);
  T(g1, 560, 368, '以上是頁面的預設值', 'sm');
  T(g1, 24, 404, '文件列的三條路：Library（現成的）、Gen by Surface（這張圖）、Advanced Customization（自己設間距、列欄數、尾巴）。', 'lab');
  T(g1, 24, 428, '接觸面是平的長方形時，另有 Rectangular 模式：直接填列數、欄數、間距，預設 12 × 32、間距 2 mm。', 'lab');
  T(g1, 24, 462, '程式只用 Python 標準函式庫；README 寫明執行時沒有 LLM 或 agent，同樣輸入得到同樣的檔案。', 'sm');

  /* ---------- step 2: flatten ---------- */
  var g2 = grp();
  T(g2, 24, 116, '這個面攤得平嗎？程式分三種情況', 'hd');
  function card(x, ttl, c) { s('rect', { x: x, y: 130, width: 272, height: 218, rx: 8, fill: 'none', stroke: c, 'stroke-width': 1.5 }, g2); col(T(g2, x + 14, 154, ttl, 'hd'), c); }
  card(24, '平面', C.green); card(314, '摺面、圓柱、圓錐', C.green); card(604, '雙向彎曲的面（圓頂、鞍面）', C.orange);
  s('path', { d: 'M60,218 L230,218 L262,188 L92,188 Z', fill: 'rgba(131,193,103,0.16)', stroke: C.green }, g2);
  s('path', { d: 'M350,222 Q450,170 550,222 L550,200 Q450,148 350,200 Z', fill: 'rgba(131,193,103,0.16)', stroke: C.green }, g2);
  s('path', { d: 'M650,222 Q740,142 830,222 Z', fill: 'rgba(255,146,72,0.16)', stroke: C.orange }, g2);
  s('path', { d: 'M695,222 Q740,162 785,222 M650,222 Q740,198 830,222', fill: 'none', stroke: C.orange, 'stroke-opacity': 0.6 }, g2);
  T(g2, 282, 154, '示意', 'sm', 'end'); T(g2, 572, 154, '示意', 'sm', 'end'); T(g2, 862, 154, '示意', 'sm', 'end');
  rich(g2, 38, 256, ['每個頂點離平面 ≤ ', ['0.05', N], ' mm']);
  T(g2, 38, 280, '→ 直接投影成 2D', 'lab');
  T(g2, 328, 256, '沿著摺線像紙盒一樣攤開；', 'lab');
  rich(g2, 328, 280, ['每條邊長變化約 ≤ ', ['0.01%', N], '、']);
  rich(g2, 328, 304, ['頂點對不上的量 ≤ ', ['0.01', N], ' mm']);
  T(g2, 328, 328, '→ 當成近似等長的展開', 'lab');
  T(g2, 618, 256, '面內變形在上限內 → 可選整面；', 'lab');
  T(g2, 618, 280, '超過 → 縮成上限內的一塊，或拒絕', 'lab');
  rich(g2, 618, 304, ['上限：預設 ', ['0.3%', N], '；判定為雙向彎曲']);
  rich(g2, 618, 328, ['的面，網頁改送 ', ['1%', N], ' 並提醒先試貼']);
  rich(g2, 24, 374, ['能攤平的面還要檢查彎曲半徑：裝上去彎一次的靜態彎曲，半徑 ≥ ', ['10', N], ' × 厚度。']);
  rich(g2, 24, 396, ['感測區那一疊厚 ', ['0.65', N], ' mm → ≥ ', ['6.5', N], ' mm；單片板 ', ['0.2', N], ' mm → ≥ ', ['2', N], ' mm。比這更緊的彎折，程式當成格點不能跨過的障礙。']);
  T(g2, 24, 418, '這條規則不管反覆彎折的壽命。0.65 mm 是程式裡的估計（兩片 0.2 mm 板＋0.1 mm 薄膜＋兩層 0.075 mm 護貝膜），護貝那部分文件註明沒量過。', 'sm');
  T(g2, 24, 446, '做不到的：整顆指尖要包起來，得把板子剪成梳子狀（slit board）。README：這個功能「沒有做」。', 'lab');
  T(g2, 24, 468, '文件的分類把 Library 的 Unitree Dex3-1 指尖列為緩彎圓頂；它在 2 mm 間距時是 13 × 8 的格子，沿輪廓保留 82 個有效感測點。', 'sm');

  /* ---------- step 3: how many taxels fit (interactive) ---------- */
  var g3 = grp(), FX = 24, FY = 118, SC = 8, FL = 65, FW = 25.8;
  s('rect', { x: FX, y: FY, width: FL * SC, height: FW * SC, fill: 'rgba(255,146,72,0.10)', stroke: '#e6edf3', 'stroke-dasharray': '6 4' }, g3);
  var tax = s('path', { fill: C.blue, 'fill-opacity': 0.85 }, g3);
  var fbox = s('rect', { fill: 'none', stroke: C.blue, 'stroke-width': 1, 'stroke-opacity': 0.6 }, g3);
  T(g3, FX + FL * SC, FY - 6, '指尖 →', 'sm', 'end');
  T(g3, FX + 4, FY - 6, '← 尾巴往這邊（零件的底邊還在更左邊）', 'sm');
  T(g3, FX, FY + FW * SC + 18, '65 × 25.8 mm 的格點邊框照比例畫；藍點＝一列電極和一欄電極的交叉處；上下置中為示意', 'sm');
  T(g3, 570, 122, '本站用簡化公式算出（非原始碼輸出）', 'sm');
  var R3 = { p: T(g3, 570, 146, '', 'lab'), e: T(g3, 570, 168, '', 'lab'), n: T(g3, 570, 208, '', 'big'), t: T(g3, 570, 232, '', 'lab'),
             a: T(g3, 570, 254, '', 'lab'), b1: T(g3, 570, 288, '', 'hd'), b2: T(g3, 570, 310, '', 'sm'), lib: T(g3, 570, 340, '', 'sm') };
  T(g3, 24, 372, '預設規則（fieldfit.py）：只有格點必須留在面上，走線和尾巴可以伸出去；格點外圍留 0.5 mm。', 'lab');
  T(g3, 24, 396, '預設「指尖優先」：不轉向的候選依出口、間距、對稱類別分組；達組內最多格點數 97% 的，靠近指尖的優先。', 'lab');
  T(g3, 24, 430, '本站簡化：這裡把邊框當長方形，每邊算 ⌊(邊長 − 2×0.5 − 電極寬) ÷ 間距⌋ ＋ 1，再套上限。', 'sm');
  T(g3, 24, 450, '真正的程式會沿著不規則輪廓搜尋，還能遮掉放不下的角落；本站沒有執行它。', 'sm');
  var LIB = { '1.0': [32, 25], '1.5': [32, 17], '2.0': [32, 12], '3.0': [21, 8] };
  var p3 = 2.0, cap3 = 32;
  function fitN(L, p) { return Math.max(0, Math.floor((L - 1.0 - p / 2) / p + 1e-9) + 1); }
  function draw3() {
    var p = p3, e = p / 2, rows = Math.min(cap3, fitN(FL, p)), cols = Math.min(cap3, fitN(FW, p));
    var fl = (rows - 1) * p + e, fw = (cols - 1) * p + e;
    var x0 = FX + (FL - 0.5 - fl) * SC, y0 = FY + (FW - fw) / 2 * SC, d = '', r, c, w = Math.max(1.2, e * SC);
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) d += 'M' + (x0 + r * p * SC).toFixed(1) + ',' + (y0 + c * p * SC).toFixed(1) + 'h' + w.toFixed(1) + 'v' + w.toFixed(1) + 'h-' + w.toFixed(1) + 'z';
    tax.setAttribute('d', d);
    DD.set(fbox, { x: x0 - 0.5 * SC, y: y0 - 0.5 * SC, width: (fl + 1) * SC, height: (fw + 1) * SC });
    R3.p.textContent = '間距 ' + p.toFixed(1) + ' mm';
    R3.e.textContent = '電極寬 ' + e.toFixed(2) + ' mm';
    R3.n.textContent = rows + ' × ' + cols;
    R3.t.textContent = '＝ ' + (rows * cols) + ' 個點（列 × 欄）';
    R3.a.textContent = '感測區 ' + fl.toFixed(2) + ' × ' + fw.toFixed(2) + ' mm';
    var big = Math.max(rows, cols), small = Math.min(rows, cols), b1, b2, c1;
    if (big <= 32 && small <= 16) { b1 = '讀取板：32×16'; b2 = '較大邊 ≤ 32、較小邊 ≤ 16；文件標為推薦'; c1 = C.green; }
    else if (big <= 32) { b1 = '讀取板：只剩 32×32'; b2 = '開發中：只有設計檔，文件沒有韌體'; c1 = C.orange; }
    else { b1 = '讀取板：沒有'; b2 = '有一邊超過 32 條線，目前無板可配'; c1 = C.red; }
    R3.b1.textContent = b1; col(R3.b1, c1); R3.b2.textContent = b2;
    var k = LIB[p.toFixed(1)];
    R3.lib.textContent = (k && cap3 === 32) ? 'Library 這個間距的實際結果：' + k[0] + ' × ' + k[1] + (k[0] === rows && k[1] === cols ? '（相同）' : '（不同）') : '';
  }

  /* ---------- step 4: routing, two boards ---------- */
  /* README "Down to the tails' roots both boards have one outline ... below it each is its own tail": the two sketches
   * share one body outline; only the tails differ (width = (contacts + 1) x contact pitch, same pitch on both). */
  var g4 = grp();
  T(g4, 24, 116, '同一片格點，拆成兩片各只有一層銅的軟性電路板', 'hd');
  T(g4, 876, 116, '示意：8 列 × 12 欄，角度與比例未照實畫', 'sm', 'end');
  (function () {
    var fy = 134, fw = 200, fh = 128, CP = 6.4, k, y, x;
    function board(dx, pins, fill) {
      var c = 230 + dx, hw = (pins + 1) * CP / 2;
      s('path', { d: 'M' + (122 + dx) + ',126 L' + (338 + dx) + ',126 L' + (376 + dx) + ',270 L' + (272 + dx) + ',318 L' + (c + hw) + ',318 L' + (c + hw) + ',372 L' + (c - hw) + ',372 L' + (c - hw) + ',318 L' + (188 + dx) + ',318 L' + (84 + dx) + ',270 Z', fill: fill, stroke: GREY2, 'stroke-width': 1.2 }, g4);
    }
    /* Row board */
    var fx = 130;
    board(0, 8, 'rgba(88,196,221,0.05)');
    var cx0 = 230 - 3.5 * CP;
    for (k = 1; k <= 8; k++) {
      y = fy + (k - 0.5) * (fh / 8);
      s('rect', { x: fx, y: y - 4, width: fw, height: 8, rx: 1.5, fill: C.blue, opacity: 0.85 }, g4);
      var left = k % 2 === 1, m = left ? (7 - k) / 2 : (8 - k) / 2, off = 10 + m * 8;
      var xs = left ? fx : fx + fw, xb = left ? fx - off : fx + fw + off;
      var pos = left ? (k - 1) / 2 : 7 - (k - 2) / 2, xc = cx0 + pos * CP;
      s('path', { d: 'M' + xs + ',' + y + ' L' + xb + ',' + (fy + fh + 6) + ' L' + xb + ',' + (fy + fh + 12) + ' L' + xc + ',318 L' + xc + ',368', fill: 'none', stroke: C.blue, 'stroke-width': 1.3 }, g4);
      s('rect', { x: xc - 2, y: 340, width: 4, height: 28, fill: C.yellow, opacity: 0.9 }, g4);
    }
    T(g4, 230, 392, 'Row FPC：每一列一條橫向電極', 'lab', 'middle');
    T(g4, 230, 410, '接點由左到右：1, 3, 5, 7, 8, 6, 4, 2', 'sm', 'middle');
    col(T(g4, 76, 180, '奇數列', 'sm', 'end'), C.blue); col(T(g4, 384, 180, '偶數列', 'sm'), C.blue);
    /* Column board: the same body outline, its own tail */
    fx = 570;
    board(440, 12, 'rgba(255,146,72,0.05)');
    for (k = 0; k < 12; k++) {
      x = fx + (k + 0.5) * (fw / 12);
      s('rect', { x: x - 4, y: fy, width: 8, height: fh, rx: 1.5, fill: C.orange, opacity: 0.85 }, g4);
      var xk = 670 + (k - 5.5) * CP;
      s('path', { d: 'M' + x + ',' + (fy + fh) + ' L' + x + ',' + (fy + fh + 8) + ' L' + xk + ',318 L' + xk + ',368', fill: 'none', stroke: C.orange, 'stroke-width': 1.3 }, g4);
      s('rect', { x: xk - 2, y: 340, width: 4, height: 28, fill: C.yellow, opacity: 0.9 }, g4);
    }
    T(g4, 670, 392, 'Column FPC：每一欄一條直向電極', 'lab', 'middle');
    T(g4, 670, 410, '走線在下方收成 V 字，進到尾巴', 'sm', 'middle');
    T(g4, 826, 214, '兩側留空白', 'sm'); T(g4, 826, 232, '（另一片', 'sm'); T(g4, 826, 250, '的走線）', 'sm');
    ['兩片銅面相對，', '中間夾壓阻薄膜', '（Velostat），', '交叉處＝一個點'].forEach(function (str, n) { T(g4, 452, 222 + n * 18, str, 'sm', 'middle'); });
  })();
  T(g4, 450, 427, '尾巴根部以上，兩片是同一個外框，疊起來邊緣對齊；根部以下各走各的尾巴。', 'sm', 'middle');
  rich(g4, 24, 446, ['走線寬／間隙：扇出段預設自動選，先試 ', ['0.127', N], '／', ['0.127', N], ' mm（也可用 ', ['0.1016', N], '／', ['0.1016', N], '）；尾巴段 ', ['0.254', N], '／', ['0.246', N], ' mm。']);
  rich(g4, 24, 465, ['金手指間距 ', ['0.5', N], ' mm，每個接點 ', ['0.3 × 4.0', N], ' mm；補強片長 ', ['6.0', N], ' mm。']);
  rich(g4, 24, 484, ['尾巴寬＝（接點數＋1）× 0.5 mm：參考設計 12 點 ', ['6.5', N], '、32 點 ', ['16.5', N], ' mm；16 點依同一公式是 8.5 mm（本站推算）。']);
  T(g4, 24, 502, '預設「兩側走線」（Library 也是）時接點順序對摺，要照 ORDER_NOTES.txt 或 pinout.csv 重排；改成單側走線則照順序。', 'sm');

  /* ---------- step 5: DRC ---------- */
  var g5 = grp();
  rich(g5, 24, 116, ['畫完再量一次：每片板 ', ['30', N], ' 項，加上兩片之間的對位'], 'hd');
  T(g5, 560, 116, '下列 9 項：預設設計的門檻', 'sm', 'end');
  var RULES = [
    ['不同線路的走線間隙', '≥ 0.127 mm', '可選 0.1016；尾巴段 0.246'],
    ['接點與接點、與別條線路的走線', '≥ 0.2 mm', ''],
    ['電極與電極', '≥ 0.25 mm', ''],
    ['銅到板邊、到切槽', '≥ 0.3 mm', ''],
    ['感測區到板邊', '≥ 0.5 mm', ''],
    ['覆蓋膜兩個開窗之間', '≥ 0.5 mm', '開窗到走線 ≥ 0.15（見下）'],
    ['尾巴寬度的誤差', '≤ 0.07 mm', '依連接器圖面'],
    ['內凹轉角的有效圓角半徑', '≥ 0.498 mm', '標稱 0.5 × cos 5°'],
    ['整片外框', '≤ 234 × 490 mm', '板廠能做的最大尺寸']
  ];
  RULES.forEach(function (r, i) {
    var y = 146 + i * 26;
    col(T(g5, 30, y, '✓', 'lab'), C.green);
    T(g5, 52, y, r[0], 'lab'); T(g5, 270, y, r[1], N); if (r[2]) T(g5, 400, y, r[2], 'sm');
    DD.line(g5, 24, y + 9, 560, y + 9, C.line, 0.6);
  });
  s('rect', { x: 584, y: 130, width: 292, height: 236, rx: 8, fill: 'rgba(88,196,221,0.05)', stroke: C.line }, g5);
  T(g5, 598, 154, '兩片對位（另外一項）', 'hd');
  ['・兩片的電極互相垂直', '・格點位置、間距一致', '・接入區外的走線不得壓到另一片', '　的電極或感測區開窗', '・兩條尾巴在同一邊', '・尾巴根部以上，兩片外框重合'].forEach(function (str, i) { T(g5, 598, 180 + i * 23, str, 'lab'); });
  T(g5, 598, 330, '只報告、不擋：兩片走線在', 'sm'); T(g5, 598, 348, '感測區外互相交叉、重疊的情形', 'sm');
  rich(g5, 24, 396, ['程式比較數值時的容差是 ', ['0.000001', N], ' mm（不是製造公差）。規則值來自 profiles/ 裡的 JLCPCB 製程檔。']);
  rich(g5, 24, 420, [['ok', 'tk'], ' 只有在全部通過時才是 true；沒過，下載就被擋住（程式碼與網頁都這樣寫）。']);
  T(g5, 24, 448, '覆蓋膜開窗到走線 ≥ 0.15 mm：只有走線接入自身電極或接點的那一小段除外。', 'sm');
  T(g5, 24, 472, '注意這些都是幾何檢查。中間的感測薄膜、黏貼方式、電氣特性，文件明講不在這個程式的範圍。', 'sm');

  /* ---------- step 6: outputs and what is not verified ---------- */
  var g6 = grp();
  T(g6, 24, 116, '拿到什麼', 'hd');
  ['兩包 Gerber ZIP（上、下兩片各一包）：', '　銅層、覆蓋膜開窗、外框、補強片、', '　網表 netlist.ipc、下單說明 ORDER_NOTES.txt', '一包檢查用的 ZIP：設計、驗證結果、pinout.csv', 'EasyEDA Pro 專案（.epro2）', '點位對照表（每個點在零件上的位置）', '1:1 的包覆紙樣（SVG）、模擬用設定檔'].forEach(function (str, i) { T(g6, 24, 142 + i * 23, str, 'lab'); });
  rich(g6, 24, 312, ['下單：', ['2', N], ' 層、', ['0.2', N], ' mm、', ['1', N], ' oz 銅、ENIG（只用一層銅），']);
  rich(g6, 24, 334, ['金手指處 ', ['0.1', N], ' mm PI 補強（合計 ', ['0.3', N], ' mm），']);
  rich(g6, 24, 356, ['外框公差要特別指定 ', ['±0.05', N], ' mm；細節看 ORDER_NOTES.txt']);
  s('rect', { x: 452, y: 100, width: 424, height: 252, rx: 8, fill: 'rgba(252,98,85,0.06)', stroke: C.red, 'stroke-width': 1.5 }, g6);
  col(T(g6, 468, 126, '原始碼自己寫明還沒驗證的事', 'hd'), C.red);
  ['・沒有任何一包檔案上傳過 JLCPCB、插進過', '　連接器、或做過導通測試（README）', '・Gerber 製造包、審查包標 production_ready: false', '　（送審候選）；其他輸出也沒有量產核可', '・EasyEDA 專案沒有在 EasyEDA Pro 裡開過', '・兩個連接器都在讀取板同一面，所以有一條', '　尾巴要翻面；需要多長「尚未決定」', '・兩片板上沒有對位孔或基準點：', '　目前只能靠外框邊緣對齊'].forEach(function (str, i) { T(g6, 468, 152 + i * 23, str, 'lab'); });
  T(g6, 24, 386, 'Library 的 102 個現成感測器，各要哪一塊讀取板（本站依網頁的 boards.js 規則統計）', 'hd');
  var bw = 852, w1 = bw * 73 / 102;
  s('rect', { x: 24, y: 400, width: w1 - 2, height: 30, rx: 4, fill: C.green, opacity: 0.95 }, g6);
  s('rect', { x: 24 + w1, y: 400, width: bw - w1, height: 30, rx: 4, fill: C.orange, opacity: 0.8 }, g6);
  col(T(g6, 24 + w1 / 2, 420, '73 個：32×16 板（推薦，有韌體）', 'lab', 'middle'), '#0d1117');
  col(T(g6, 24 + w1 + (bw - w1) / 2, 420, '29 個：32×32 板（開發中）', 'lab', 'middle'), '#0d1117');
  T(g6, 24, 456, '32×32 板在網頁和文件裡都標著：只有設計檔，韌體還不在文件裡。超過 32 條線的設計畫得出來，但沒有讀取板。', 'sm');
  T(g6, 24, 476, 'Library 的感測器頁面本身沒有「要先送審」的提醒；那句話只出現在產生器頁面。', 'sm');
  T(g6, 24, 496, '接點數預設一條線一個。Reader 選 32×16 板時，UMI 的 32 × 12 做成 32 和 16 個接點（16 個裡 4 個空接）；韌體掃幾列、偏移多少要配合接線。', 'sm');

  /* ---------- controls ---------- */
  var sl = st.slider({ label: '間距', min: 0.6, max: 6, step: 0.1, value: 2.0, fmt: function (v) { return v.toFixed(1) + ' mm'; }, oninput: function (v) { p3 = v; draw3(); } });
  var boxS = sl.el.parentNode;
  var ch = st.choice({ label: '每邊最多', items: [{ label: '32 條（預設）', value: 32 }, { label: '64 條', value: 64 }], initial: 0, onpick: function (v) { cap3 = v; draw3(); } });
  var boxC = st.bar.lastChild;
  function ctl(on) { boxS.style.display = boxC.style.display = on ? '' : 'none'; }

  st.stepper([
    { say: '夾爪的接觸面不是長方形也沒關係：給它一個 STL，點一下要貼的面，再點尾巴要從哪一邊出去，其餘交給程式。',
      enter: function () { show(0); ctl(false); light([0]); } },
    { say: '第一關是幾何：軟板容許的面內變形有限。圓頂、鞍面這類雙向彎曲的面，變形在上限內可以整面選，超過才縮小或拒絕；攤得平的面還要檢查彎曲半徑。',
      enter: function () { show(1); ctl(false); light([1]); } },
    { say: '接著在攤平的面上擺格點。拉間距看看：2 mm 時是 32 × 12。越細點越多，但兩邊都超過 16 條就只剩開發中的板，超過 32 條沒有板可讀。',
      enter: function () { show(2); ctl(true); light([2]); cap3 = 32; ch.pick(0, true); sl.set(2.0); } },
    { say: '格點定了，engine 把它拆成兩片外框相同的板：一片只有列電極，一片只有欄電極。列的走線預設從兩側繞下來，兩條尾巴從同一邊出去。',
      enter: function () { show(3); ctl(false); light([3]); } },
    { say: '畫完之後，程式自己再把每片板量一遍：30 項幾何規則全部通過，才允許下載。',
      enter: function () { show(4); ctl(false); light([4]); } },
    { say: '最後得到兩包可以送板廠的 Gerber。但原始碼自己寫得很清楚：這些檔案是「送審候選」，還沒有任何一包真的做出來測過。',
      enter: function () { show(5); ctl(false); light([5]); } }
  ]);
});
