/* s_calib: how simulated tactile readings are matched to the real pad (VT-Refine supp. C.1 + released aloha.py).
 * Step 1: the paper's three-step procedure. The plotted force-response curve is 示意: the paper publishes no curve or data points.
 * Step 2: the shared normalisation exactly as in aloha.py (clamp at 0; frame max < 0.0002 -> / 0.0008, else / frame max); the contact profile is 示意.
 * Step 3: this site's simplified algebra on the released formulas (tangential term ignored, contact geometry fixed): once the frame max
 *         reaches the threshold the common factor K_N cancels; K_N only moves the threshold depth 0.0002 / (K_N c), c = normal projection.
 * Step 4: what evidence the paper shows (Fig. 4, Fig. 10) and what it does not; bar heights were measured from the figure PDF by this site. */
DD.register('s_calib', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  var TAU = 0.0002, SFIX = 0.0008;

  /*FMT-BEGIN*/
  /* Strings with numbers that depend on a slider. tools/check_s.py runs this block in node for every slider step and checks
   * each printed relation with exact arithmetic ("=" only when exact at the printed precision, otherwise "≈"). */
  function ddCalibFmt() {
    /* table-top aloha.py: frame max < 0.0002 -> / 0.0008, else / frame max. peak is a multiple of 0.00002 (slider step) */
    function below(peak) { return peak < 0.0002 - 1e-9; }          /* strict <, the epsilon only absorbs slider rounding */
    function normLine(peak) {
      return below(peak) ? '這一幀最大值 ' + peak.toFixed(5) + ' < 0.0002 → 全部 ÷ 0.0008，最大只到 ' + (Math.round(peak * 1e5) / 80).toFixed(3)
        : '這一幀最大值 ' + peak.toFixed(5) + ' ≥ 0.0002 → 全部 ÷ 最大值，最大的點是 1.00';
    }
    /* threshold depth in mm for a contact whose projection factor is c: K_N d c >= 0.0002  <=>  d >= (0.2 / c) / K_N mm; 0.2 / 0.8 = 0.25 */
    function thr(kn, c) {
      var v = 0.2 / (kn * c), sv = v.toFixed(4), exact = Math.abs(v - Number(sv)) < 1e-12;
      return { mm: v, eq: exact ? '=' : '≈', txt: sv,
        line: 'c = ' + c + '：d ≥ ' + (c === 1 ? '0.2' : c === 0.8 ? '0.25' : '(0.2 ÷ ' + c + ')') + ' ÷ ' + kn.toFixed(1) + ' ' + (exact ? '=' : '≈') + ' ' + sv + ' mm' };
    }
    return { below: below, normLine: normLine, thr: thr };
  }
  /*FMT-END*/
  var F = ddCalibFmt();
  var live = null;

  /* ---------- step 1: fit ---------- */
  var REAL = [[0.5, 0.06], [1, 0.09], [2, 0.2], [3, 0.27], [4, 0.4], [5, 0.46], [6, 0.58], [7, 0.66], [8, 0.77], [9, 0.84], [10, 0.96]];   /* 示意 */
  function fit(kn) {
    clear();
    T(root, 20, 26, '① 論文的校正程序（補充 C.1）：只調 k_n 和 k_d', 'hd');
    T(root, 880, 26, '曲線為示意', 'sm', 'end');
    var L = ['(i)　真機和模擬，各選同一個取樣點', '(ii)　真機：依序加一串力，量出', '　　「力 → 讀數」曲線', '(iii)　模擬：重放同樣的力，調 k_n、k_d，',
      '　　讓兩條曲線的均方誤差最小', '最後：把這組參數套到所有取樣點'];
    L.forEach(function (t, i) { T(root, 20, 78 + i * 26, t, 'lab'); });
    T(root, 20, 262, '論文寫的結果', 'sm');
    T(root, 20, 286, 'k_n = 1.0　k_d = 3×10⁻³', 'num');
    T(root, 20, 322, '量測儀器（正文）：DMA 850', 'sm');
    T(root, 20, 342, '感測器量測範圍：', 'sm'); T(root, 124, 342, '0.2–10 N', 'num');
    var X0 = 440, X1 = 850, Y0 = 370, Y1 = 80;
    function px(f) { return X0 + (X1 - X0) * f / 10; }
    function py(v) { return Y0 - (Y0 - Y1) * v / 1.6; }   /* 1.6 >= largest simulated value 1.6 × 0.96 = 1.536 */
    DD.line(root, X0, Y0, X1, Y0, C.mute, 1.5); DD.line(root, X0, Y0, X0, Y1, C.mute, 1.5);
    [0, 2, 4, 6, 8, 10].forEach(function (f) { T(root, px(f), Y0 + 18, String(f), 'tk', 'middle'); DD.line(root, px(f), Y0, px(f), Y0 + 4, C.mute, 1); });
    T(root, (X0 + X1) / 2, Y0 + 38, '施加的力（N）', 'sm', 'middle');
    T(root, X0 - 10, Y1 - 12, '讀數（示意刻度）', 'sm', 'end');
    var mse = 0;
    REAL.forEach(function (p) {
      var sv = kn * 0.096 * p[0];
      mse += (sv - p[1]) * (sv - p[1]);
      DD.line(root, px(p[0]), py(p[1]), px(p[0]), py(sv), C.red, 1.5);
    });
    mse /= REAL.length;
    DD.line(root, px(0), py(0), px(10), py(kn * 0.96), C.blue, 3);
    REAL.forEach(function (p) { s('circle', { cx: px(p[0]), cy: py(p[1]), r: 5, fill: '#ffffff' }, root); });
    s('circle', { cx: 470, cy: 96, r: 5, fill: '#ffffff' }, root); T(root, 482, 101, '真機量到的點（示意）', 'sm');
    DD.line(root, 462, 118, 478, 118, C.blue, 3); T(root, 482, 123, '模擬的曲線', 'sm');
    DD.line(root, 470, 133, 470, 147, C.red, 1.5); T(root, 482, 145, '兩者的差', 'sm');
    T(root, 20, 400, '滑桿 k_n = ' + kn.toFixed(2) + ' → 均方誤差（示意）', 'lab');
    T(root, 20, 426, mse.toFixed(4), 'big');
    T(root, 20, 462, '示意：論文沒有刊出這條曲線、資料點或擬合誤差；點的位置（近似直線）是本站假設，只為了畫出「調斜率去貼合」這件事。', 'sm');
  }

  /* ---------- step 2: normalisation ---------- */
  var PROF = [0, 0, 0.05, 0.3, 0.7, 1, 0.85, 0.45, 0.12, 0, 0, 0];   /* 示意 contact shape */
  function norm(peak) {
    clear();
    T(root, 20, 26, '② 兩邊共用的正規化：論文的寫法和公開程式', 'hd');
    s('rect', { x: 20, y: 40, width: 400, height: 74, rx: 8, fill: '#10151c', stroke: C.line }, root);
    T(root, 34, 60, '論文（補充 C.1）', 'sm');
    T(root, 34, 82, 's < τ：s ÷ s_max（固定）', 'num');
    T(root, 34, 104, 's ≥ τ：s ÷ s_max（這一幀）', 'num');
    s('rect', { x: 440, y: 40, width: 440, height: 74, rx: 8, fill: '#10151c', stroke: C.line }, root);
    T(root, 454, 60, '公開程式（aloha.py）：先把負值截成 0，再看', 'sm');
    T(root, 454, 82, '這一幀最大值 < 0.0002：÷ 0.0008', 'num');
    T(root, 454, 104, '否則（含剛好 0.0002）：÷ 這一幀最大值', 'num');
    T(root, 20, 136, '論文沒給 τ 和固定值，且是「每個點」和 τ 比；程式拿「整片這一幀的最大值」比。半人形版沒有門檻：最大值大於 0 才除以最大值。', 'sm');
    var X0 = 150, PIT = 56, BW = 30, below = F.below(peak);
    function bx(i) { return X0 + i * PIT; }
    /* raw row */
    var RY = 268, RS = 100 / 0.0006;
    T(root, 20, RY - 40, '原始值', 'lab'); T(root, 20, RY - 20, '（×10⁻³）', 'sm');
    DD.line(root, X0 - 24, RY, bx(11) + 40, RY, C.mute, 1);
    DD.line(root, X0 - 24, RY - TAU * RS, bx(11) + 40, RY - TAU * RS, C.yellow, 1, '4 5');
    T(root, bx(11) + 46, RY - TAU * RS + 4, '門檻 0.2', 'sm');
    /* normalised row */
    var NY = 408, NS = 92;
    T(root, 20, NY - 40, '正規化後', 'lab'); T(root, 20, NY - 20, '（0–1）', 'sm');
    DD.line(root, X0 - 24, NY, bx(11) + 40, NY, C.mute, 1);
    DD.line(root, X0 - 24, NY - NS, bx(11) + 40, NY - NS, C.line, 1, '3 5'); T(root, bx(11) + 46, NY - NS + 4, '1.0', 'sm');
    DD.line(root, X0 - 24, NY - 0.25 * NS, bx(11) + 40, NY - 0.25 * NS, C.line, 1, '3 5'); T(root, bx(11) + 46, NY - 0.25 * NS + 4, '0.25', 'sm');
    PROF.forEach(function (p, i) {
      var raw = p * peak, nv = below ? raw / SFIX : raw / peak, h1 = raw * RS, h2 = nv * NS;
      if (peak <= 0) nv = 0;
      if (h1 > 0.5) s('rect', { x: bx(i) - BW / 2, y: (RY - h1).toFixed(1), width: BW, height: h1.toFixed(1), fill: C.blue }, root);
      if (h2 > 0.5) s('rect', { x: bx(i) - BW / 2, y: (NY - h2).toFixed(1), width: BW, height: h2.toFixed(1), fill: below ? C.orange : C.green }, root);
      tint(T(root, bx(i), RY + 16, (raw * 1000).toFixed(2), 'tk', 'middle'), raw > 0 ? C.ink : C.dim);
      tint(T(root, bx(i), NY + 16, nv.toFixed(2), 'tk', 'middle'), nv > 0 ? C.ink : C.dim);
    });
    tint(T(root, 20, 448, F.normLine(peak), 'lab'), below ? C.orange : C.green);
    T(root, 20, 468, '示意：12 個點的接觸形狀是本站設定的；門檻 0.0002、固定值 0.0008 是公開程式裡的數字。', 'sm');
  }

  /* ---------- step 3: what K_N does ---------- */
  function kcancel(kn) {
    clear();
    T(root, 20, 26, '③ 本站簡化推導：達門檻後，共同的 K_N 因子可以約掉', 'hd');
    T(root, 880, 26, '依公開桌面版程式的式子推算（本站）', 'sm', 'end');
    var X0 = 80, X1 = 500, Y0 = 380, Y1 = 90, DM = 0.6;
    function px(d) { return X0 + (X1 - X0) * d / DM; }
    function py(v) { return Y0 - (Y0 - Y1) * v; }
    DD.line(root, X0, Y0, X1, Y0, C.mute, 1.5); DD.line(root, X0, Y0, X0, Y1 - 10, C.mute, 1.5);
    [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach(function (d) { T(root, px(d), Y0 + 18, d.toFixed(1), 'tk', 'middle'); });
    [0, 0.25, 0.5, 1].forEach(function (v) { T(root, X0 - 8, py(v) + 4, v.toFixed(2), 'tk', 'end'); DD.line(root, X0, py(v), X1, py(v), C.line, 1, '3 5'); });
    T(root, (X0 + X1) / 2, Y0 + 40, '這一幀最深的點的穿入深度（mm；法線對齊，c = 1）', 'sm', 'middle');
    T(root, X0 - 44, Y1 - 38, '正規化後的讀數', 'sm');
    var th1 = F.thr(kn, 1), th8 = F.thr(kn, 0.8), dth = th1.mm;                       /* threshold depth in mm for aligned normals */
    function seg(frac, col) {
      /* a taxel whose depth is frac × the deepest one */
      var yb = py(Math.min(kn * dth / 1000 / SFIX, 1) * frac);
      DD.line(root, px(0), py(0), px(Math.min(dth, DM)), dth <= DM ? yb : py(kn * DM / 1000 / SFIX * frac), col, 3);
      if (dth < DM) {
        DD.line(root, px(dth), yb, px(dth), py(frac), col, 1.5, '3 4');
        DD.line(root, px(dth), py(frac), px(DM), py(frac), col, 3);
      }
    }
    seg(1, C.blue); seg(0.5, C.teal);
    if (dth < DM) {
      DD.line(root, px(dth), Y0, px(dth), Y1 - 6, C.yellow, 1, '4 5');
      T(root, DD.clamp(px(dth), X0 + 80, X1 - 80), Y1 - 12, '門檻深度 ' + th1.eq + ' ' + th1.txt + ' mm', 'num', 'middle');
    }
    tint(T(root, X1 - 4, py(1) + 20, '最深的點', 'sm', 'end'), C.blue);
    tint(T(root, X1 - 4, py(0.5) + 20, '深度只有一半的鄰點', 'sm', 'end'), C.teal);
    var RX = 530;
    T(root, RX, 66, '假設：只算法向彈簧、接觸幾何固定', 'sm');
    T(root, RX, 90, '每個點的原始讀值', 'lab');
    T(root, RX, 116, 'rᵢ = max(K_N·dᵢ·cᵢ, 0)', 'num');
    T(root, RX, 138, 'c：物體法線在墊面法線上的投影係數', 'sm');
    T(root, RX, 164, '最大的 r 達門檻時，正規化讀數', 'lab');
    T(root, RX, 190, 'rᵢ ÷ max(r)', 'num');
    T(root, RX, 212, '→ 上下共同的 K_N 約掉，剩下接觸的形狀。', 'lab');
    T(root, RX, 246, 'K_N 還管得到的：門檻 max(r) ≥ 0.0002', 'lab');
    T(root, RX, 272, th1.line, 'num');
    T(root, RX, 298, th8.line, 'num');
    T(root, RX, 326, '（目前 K_N = ' + kn.toFixed(1) + (Math.abs(kn - 1) < 1e-9 ? '，程式值）' : '，示意值）'), 'sm');
    T(root, RX, 348, '門檻以下：讀數 = rᵢ ÷ 0.0008，最大不到 0.25；', 'sm');
    T(root, RX, 366, '一達門檻，r 最大的點跳到 1.0。', 'sm');
    T(root, 20, 444, '前提：忽略切向力、接觸幾何固定。切向項在滑動慢時是 K_T·|v_t|，不隨 K_N 縮放；論文的阻尼項若存在，k_d ÷ k_n 也有影響。', 'sm');
    T(root, 20, 464, '也就是說：在這個簡化下，「把 k_n 調準」能改變的主要是多淺的接觸會被當成雜訊底。', 'sm');
  }

  /* ---------- step 4: evidence ---------- */
  function evidence() {
    clear();
    T(root, 20, 26, '④ 「校正有效」的證據有哪些？', 'hd');
    T(root, 880, 26, '圖上的數值為本站量測／目測', 'sm', 'end');
    var items = [
      ['論文圖 4：真機和模擬讀數的直方圖', '真機以多種姿態抓取物體並記錄，模擬重放對應的軌跡，比較兩邊讀數的分布（20 格）。',
        '本站量圖（不計被截掉的第一格）：其餘 19 格的交集占真機 91%、模擬 93%，差最多的一格約 333 對 214。沒有重疊指標和樣本數。'],
      ['論文圖 10：有／無校正的微調曲線', '同一個預訓練策略，各一條曲線。未校正的一開始掉到約 0.3，校正過的沒有這個下掉。',
        '之後未校正的追上，中段（橫軸約 130–210）有幾處反而較高，結尾兩條接近。每種條件只畫一條；沒寫零件、重複次數，也沒有統計分析。'],
      ['「未校正的策略，回到真機落差比較大」', '補充材料的一句話。', '沒有任何數字或表格。'],
      ['力 → 讀數曲線本身', '正文說用 DMA 850 量、再擬合 Kelvin–Voigt 模型。', '沒有刊出曲線、資料點、擬合誤差，也沒有校正前的參數值。']
    ];
    items.forEach(function (it, i) {
      var y = 44 + i * 100;
      s('rect', { x: 20, y: y, width: 860, height: 88, rx: 8, fill: '#10151c', stroke: C.line }, root);
      tint(T(root, 36, y + 24, it[0], 'lab'), C.yellow);
      T(root, 36, y + 48, '給了：' + it[1], 'sm');
      tint(T(root, 36, y + 70, '要注意：' + it[2], 'sm'), C.soft);
    });
    T(root, 20, 462, '所以比較穩妥的說法是：這一對曲線裡，未校正的那條開頭先往下掉；校正對最終成功率和真機表現的影響，論文沒有量化。', 'sm');
  }

  var slKn = st.slider({ label: 'k_n', min: 0.4, max: 1.6, step: 0.05, value: 0.6, fmt: function (v) { return v.toFixed(2); }, oninput: function (v) { if (live === 'fit') fit(v); } });
  var slPk = st.slider({ label: '這一幀的最大原始值', min: 0, max: 0.0006, step: 0.00002, value: 0.00016, fmt: function (v) { return v.toFixed(5); }, oninput: function (v) { if (live === 'norm') norm(v); } });
  var slK2 = st.slider({ label: 'K_N', min: 0.5, max: 2, step: 0.1, value: 1, fmt: function (v) { return v.toFixed(1); }, oninput: function (v) { if (live === 'k') kcancel(v); } });
  var boxes = [slKn, slPk, slK2].map(function (x) { return x.el.parentNode; });
  function show(i) { boxes.forEach(function (b, k) { b.style.display = k === i ? '' : 'none'; }); }

  st.stepper([
    { say: '論文的校正只調兩個數：k_n 和 k_d。真機量一條「力對讀數」的曲線，模擬重放同樣的力，調到誤差最小。拉 k_n 試試（曲線是示意）。',
      enter: function () { show(0); live = 'fit'; slKn.set(0.6); } },
    { say: '再來是兩邊共用的正規化。公開的桌面版程式先把負值截成 0；這一幀最大值不到 0.0002，就除以固定的 0.0008；達到了，就除以這一幀自己的最大值。把滑桿拉過門檻。',
      enter: function () { show(1); live = 'norm'; slPk.set(0.00016); } },
    { say: '把公開桌面版程式的兩段式子相除（本站簡化：不計切向力、接觸幾何固定）：達門檻後，共同的 K_N 會約掉，剩下接觸的形狀。K_N 決定的是門檻落在多深。',
      enter: function () { show(2); live = 'k'; slK2.set(1); } },
    { say: '證據有多強？論文給了一張直方圖和一對訓練曲線。本站從圖上量：直方圖扣掉第一格後重疊約九成；未校正的曲線開頭先掉，之後追上，結尾兩條接近。',
      enter: function () { show(-1); live = null; evidence(); } }
  ]);
  boxes.forEach(function (b) { st.bar.appendChild(b); });
});
