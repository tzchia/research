/* map: forward and inverse mappings (W6, paper Sec. III-C, Fig. 4, Tab. IV).
 * Steps 1-3: one link's force spread over its 3×3 region (region size 示意) with Gaussian weights, σ = 1 cell, normalised
 * to sum 1 (paper); or uniform (ablation). Step 4: RL policy input: q = max over region, flag = q > 0.1, z = [2q, 3·flag]
 * (paper numbers; the region's values are 示意). Step 5: VTLA chain (ridge decoder → 880 taxels → quantile map → 224×224).
 * Step 6: Tab. IV numbers. */
DD.register('map', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var RX = 56, RY = 74, CW = 84;
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function heatCol(v) { v = DD.clamp(v, 0, 1); return 'rgb(' + Math.round(20 + 235 * v) + ',' + Math.round(30 + 190 * Math.pow(v, 0.8)) + ',' + Math.round(120 * (1 - v) + 40) + ')'; }
  function halo(t) { t.style.paintOrder = 'stroke'; t.style.stroke = '#0d1117'; t.style.strokeWidth = '3.5px'; t.style.strokeLinejoin = 'round'; }
  function rng(seed) { var x = seed >>> 0; return function () { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

  var dyn = s('g', {}, svg);
  /* the contact point lives outside dyn so a redraw during a drag keeps its pointer capture */
  var dot = s('circle', { cx: 0, cy: 0, r: 11, fill: C.red, stroke: '#fff', 'stroke-width': 2 }, svg);
  st.drag(dot, function (x, y) { if (cur > 2) return; cp = [DD.clamp((x - RX) / CW, 0.05, 2.95), DD.clamp((y - RY) / CW, 0.05, 2.95)]; region(); });
  /* Tab. IV, link-force metrics [C.IoU, V.IoU]; checked by tools/recompute.py */
  /*DATA-BEGIN*/ var DATA = {"6": [0.2037, 0.1911], "12": [0.4504, 0.3905], "16u": [0.5355, 0.4583], "16g": [0.5554, 0.4842], "17": [0.5504, 0.4777]}; /*DATA-END*/
  var cur = 0, uniform = false, cp = [0.8, 0.95], mval = 0.35;   /* contact point in cell units (0..3) */

  var ch = st.choice({ items: [{ label: '以接觸點為中心的高斯', value: 0 }, { label: '整區平均分', value: 1 }], initial: 0,
    onpick: function (v) { uniform = !!v; if (cur <= 2) region(); } });
  var chEl = st.bar.querySelector('.dd-choice');
  var sl = st.slider({ label: '這區的預測壓力（示意）', min: 0, max: 0.6, step: 0.01, value: 0.35, fmt: function (v) { return 'q = ' + v.toFixed(2); },
    oninput: function (v) { mval = v; if (cur === 3) rlView(); } });
  function controls(c1, c2) { chEl.style.display = c1 ? '' : 'none'; sl.el.parentNode.style.display = c2 ? '' : 'none'; }

  /* ---------- steps 1-3 ---------- */
  function weights() {
    var w = [], sum = 0, r, c;
    for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) {
      var d2 = Math.pow(c + 0.5 - cp[0], 2) + Math.pow(r + 0.5 - cp[1], 2), v = uniform ? 1 : Math.exp(-d2 / 2);
      w.push(v); sum += v;
    }
    return w.map(function (v) { return v / sum; });
  }
  function region() {
    dyn.textContent = '';
    var w = weights(), mx = Math.max.apply(null, w), r, c;
    T(dyn, RX, 26, '一個連桿對應的區（這裡畫成 3 × 3 格，示意）', 'lab');
    rect(dyn, RX - 14, RY - 14, 3 * CW + 28, 3 * CW + 28, 'none', '#9fb3c8', 2, 22).setAttribute('stroke-dasharray', '6 5');
    for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) {
      var v = w[r * 3 + c];
      rect(dyn, RX + c * CW, RY + r * CW, CW - 4, CW - 4, heatCol(v / 0.4), 'none', 0, 6);
      var t = T(dyn, RX + c * CW + CW / 2 - 2, RY + r * CW + CW / 2 + 5, (v * 100).toFixed(1) + '%', 'num', 'middle');
      t.style.fill = C.yellow; halo(t);
    }
    if (!uniform) {
      var clip = s('clipPath', { id: 'map-sigclip', clipPathUnits: 'userSpaceOnUse' }, dyn); rect(clip, RX - 14, RY - 14, 3 * CW + 28, 3 * CW + 28, '#fff', 'none', 0, 22);
      s('circle', { cx: RX + cp[0] * CW, cy: RY + cp[1] * CW, r: CW, fill: 'none', stroke: 'rgba(230,237,243,0.5)', 'stroke-width': 1.2, 'stroke-dasharray': '4 4', 'clip-path': 'url(#map-sigclip)' }, dyn);
    }
    DD.set(dot, { cx: RX + cp[0] * CW, cy: RY + cp[1] * CW }); dot.removeAttribute('display');
    T(dyn, RX, RY + 3 * CW + 34, uniform ? '平均分：接觸點在哪都一樣' : '紅點：模擬器給的接觸點（可拖動）　虛線圈：σ = 1 格', 'sm');
    var X1 = 400;
    T(dyn, X1, 60, uniform ? '整區平均分（消融對照組）' : '以接觸點為中心的高斯分配', 'hd');
    var L = uniform ? [['每格權重 ＝ 1/9 ≈ 11.1%', 'lab'], ['連桿總力還在，但分不出這一節裡哪裡在接觸', 'lab', C.red]]
      : [['權重 ∝ exp(−距離² ／ 2σ²)，σ = 1 格', 'lab'], ['越靠近接觸點的格子分得越多', 'lab']];
    L.forEach(function (a, i) { var t = T(dyn, X1, 96 + i * 28, a[0], a[1]); if (a[2]) tint(t, a[2]); });
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    T(dyn, X1, 186, '九格權重加總', 'lab'); tint(T(dyn, X1 + 120, 186, (sum * 100).toFixed(1) + '%', 'num'), C.yellow);
    T(dyn, X1, 214, '→ 整個連桿的力不變', 'sm');
    T(dyn, X1, 248, '最大的一格', 'lab'); tint(T(dyn, X1 + 120, 248, (mx * 100).toFixed(1) + '%', 'num'), C.yellow);
    T(dyn, X1, 282, '每格的壓力 ＝ 權重 × 連桿力 ÷ 每格面積', 'lab');
    T(dyn, X1, 308, '再除以遮罩內的最大值、截到 0～1，當訓練目標', 'sm');
    if (cur === 2) {
      rect(dyn, X1 - 10, 338, 480, 96, '#11161d', C.line, 1, 8);
      T(dyn, X1, 362, '論文的消融（表 IV，連桿力指標）', 'lab');
      T(dyn, X1, 390, 'C.IoU：高斯 0.5554 → 平均 0.5355（少 0.02）', 'sm');
      T(dyn, X1, 412, 'V.IoU：高斯 0.4842 → 平均 0.4583（少 0.03）', 'sm');
    }
  }

  /* ---------- step 4: RL inputs ---------- */
  var BASE = [0.14, 0.34, 0.17, 0.29, 1, 0.4, 0.09, 0.23, 0.11];
  function rlView() {
    dyn.textContent = '';
    var v = BASE.map(function (b) { return b * mval; }), r, c, q = mval, flag = q > 0.1 ? 1 : 0;
    T(dyn, RX, 40, '預測出來的一區（數值為示意）', 'lab');
    for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) {
      var x = v[r * 3 + c], isMax = r === 1 && c === 1;
      rect(dyn, RX + c * CW, RY + r * CW, CW - 4, CW - 4, heatCol(x / 0.6), isMax ? C.yellow : 'none', 3, 6);
      var t = T(dyn, RX + c * CW + CW / 2 - 2, RY + r * CW + CW / 2 + 5, x.toFixed(2), 'lab', 'middle');
      t.style.fill = C.ink; halo(t);
    }
    var X1 = 380;
    T(dyn, X1, 70, '① 取這區的最大值', 'lab'); tint(T(dyn, X1 + 200, 70, 'q = ' + q.toFixed(2), 'num'), C.ink);
    T(dyn, X1, 108, '② q 有沒有超過 0.1？', 'lab');
    tint(T(dyn, X1 + 200, 108, flag ? '有 → 開關 = 1' : '沒有 → 開關 = 0', 'lab'), flag ? C.green : C.red);
    T(dyn, X1, 146, '③ 乘上權重（2 和 3 是論文數字）', 'lab');
    tint(T(dyn, X1 + 20, 178, 'z = [ 2 × ' + q.toFixed(2) + ' ,  3 × ' + flag + ' ] = [ ' + (2 * q).toFixed(2) + ' , ' + 3 * flag + ' ]', 'num'), C.yellow);
    /* 17-link strip */
    var r2 = rng(17), y0 = 250, k;
    T(dyn, X1, y0 - 12, '一隻手 17 個連桿 → 17 個連續值 ＋ 17 個開關（示意）', 'sm');
    for (k = 0; k < 17; k++) {
      var qq = k === 4 ? q : Math.max(0, r2() * 0.7 - 0.25), ff = qq > 0.1 ? 1 : 0, x0 = X1 + k * 28;
      rect(dyn, x0, y0, 22, 60, '#1c2330', k === 4 ? C.yellow : C.line, k === 4 ? 2 : 1, 3);
      rect(dyn, x0 + 2, y0 + 58 - 56 * Math.min(qq / 0.6, 1), 18, 56 * Math.min(qq / 0.6, 1), C.blue, 'none', 0, 2);
      rect(dyn, x0, y0 + 68, 22, 14, ff ? C.green : '#2a313b', 'none', 0, 3);
    }
    T(dyn, X1, y0 + 104, '藍條：w_c·q　綠格：開關（有接觸＝綠）', 'sm');
    T(dyn, X1, y0 + 128, '接到策略原本的觀測後面；預測器每一步都要跑一次', 'sm');
    T(dyn, RX, RY + 3 * CW + 34, '取最大值是為了保住局部的接觸尖峰', 'sm');
  }

  /* ---------- step 5: VTLA chain ---------- */
  function vtlaView() {
    dyn.textContent = '';
    var r = rng(8), a, b, k, nCell = 0;
    /* small grid */
    /* same 217-cell 示意 layout as w_grid.js region(): thumb 27 + four fingers 108 + palm 82 (two corners removed) */
    for (a = 0; a < 21; a++) for (b = 0; b < 21; b++) {
      var on = (a >= 2 && a <= 10 && [5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 18, 19].indexOf(b) >= 0) || (a >= 12 && a <= 17 && b >= 5 && b <= 18 && !(a === 17 && (b === 5 || b === 18))) || (a >= 9 && a <= 17 && b >= 1 && b <= 3);
      if (!on) continue;
      nCell++;
      var v = Math.exp(-((a - 3) * (a - 3) + (b - 6) * (b - 6)) / 4) + 0.4 * Math.exp(-((a - 10) * (a - 10) + (b - 2) * (b - 2)) / 3);
      rect(dyn, 30 + b * 5.4, 90 + a * 5.4, 4.8, 4.8, heatCol(v));
    }
    T(dyn, 87, 70, '預測：' + nCell + ' 格', 'lab', 'middle');
    DD.arrow(svg, dyn, 150, 150, 176, 150, C.soft, 2);
    rect(dyn, 180, 116, 120, 68, '#1c2330', C.blue, 1.6, 8);
    T(dyn, 240, 142, '嶺迴歸', 'hd', 'middle'); T(dyn, 240, 162, '解碼器', 'hd', 'middle');
    T(dyn, 240, 206, '用配對資料擬合；', 'sm', 'middle'); T(dyn, 240, 224, '每格內平均要等於', 'sm', 'middle'); T(dyn, 240, 242, '預測的格值', 'sm', 'middle');
    DD.arrow(svg, dyn, 302, 150, 328, 150, C.soft, 2);
    /* taxels */
    var gx = 336;
    rect(dyn, gx, 90, 130, 130, '#11161d', C.line, 1, 6);
    for (k = 0; k < 220; k++) s('circle', { cx: gx + 8 + r() * 114, cy: 98 + r() * 114, r: 1.4, fill: heatCol(Math.pow(r(), 3)) }, dyn);
    T(dyn, gx + 65, 70, '880 個感測點', 'lab', 'middle');
    T(dyn, gx + 65, 240, '（圖上點數為示意）', 'sm', 'middle');
    DD.arrow(svg, dyn, 470, 150, 496, 150, C.soft, 2);
    /* quantile mapping */
    rect(dyn, 500, 108, 150, 84, '#1c2330', C.purple, 1.6, 8);
    T(dyn, 575, 132, '分位數對應', 'hd', 'middle');
    T(dyn, 575, 152, '每個任務各自做', 'sm', 'middle');
    var hb = [3, 7, 12, 9, 5, 3, 2, 1], hm = [8, 11, 8, 5, 3, 2, 1, 1];
    hb.forEach(function (h, i) { rect(dyn, 516 + i * 7, 186 - h * 2, 5, h * 2, 'rgba(88,196,221,0.7)'); });
    hm.forEach(function (h, i) { rect(dyn, 580 + i * 7, 186 - h * 2, 5, h * 2, 'rgba(185,163,255,0.8)'); });
    T(dyn, 575, 214, '把解碼後的分布對齊', 'sm', 'middle'); T(dyn, 575, 232, '真手套量到的分布', 'sm', 'middle');
    T(dyn, 575, 250, '（兩個分布形狀為示意）', 'sm', 'middle');
    DD.arrow(svg, dyn, 652, 150, 678, 150, C.soft, 2);
    /* image */
    rect(dyn, 684, 86, 140, 140, '#000', C.soft, 1.2, 2);
    [[700, 98, 18, 40, 0.8], [724, 94, 18, 46, 0.35], [748, 96, 18, 44, 0.25], [772, 104, 18, 36, 0.15], [700, 160, 110, 50, 0.3]].forEach(function (p) {
      rect(dyn, p[0], p[1], p[2], p[3], 'rgba(230,230,230,' + p[4] + ')', 'none', 0, 3);
    });
    T(dyn, 754, 70, '224 × 224 灰階圖', 'lab', 'middle');
    T(dyn, 754, 246, '照手套的排法畫（示意）', 'sm', 'middle');
    rect(dyn, 30, 290, 840, 130, '#11161d', C.line, 1, 8);
    T(dyn, 48, 318, '這些圖拿來做什麼', 'hd');
    T(dyn, 48, 346, '預測器替每一段機器人示範影片補上觸覺圖，存在原本的影像和動作旁邊，用來後訓練 N₀-VTLA。', 'lab');
    T(dyn, 48, 372, 'N₀-VTLA 看的是「目前的觸覺圖 − 這一段第一張觸覺圖」，再送進凍結的 DINOv2。', 'lab');
    T(dyn, 48, 398, '手套實測的資料也畫成同樣格式，所以後訓練時「實測」和「預測」只差在觸覺圖的來源。', 'lab');
  }

  /* ---------- step 6: Tab. IV ---------- */
  function ablView() {
    dyn.textContent = '';
    var ROWS = [['6 區（每根手指一區）'].concat(DATA['6']), ['12 區（指尖／其餘）'].concat(DATA['12']), ['16 區，平均分'].concat(DATA['16u']),
      ['16 區，高斯（論文做法）'].concat(DATA['16g']), ['不用格子：直接輸出 17 個連桿'].concat(DATA['17'])];
    var X0 = 260, SC = 900 - X0 - 80, MAXV = 0.6;
    T(dyn, 30, 40, '表 IV：連桿力的 C.IoU（藍）和 V.IoU（紫），越高越好', 'hd');
    [0, 0.2, 0.4, 0.6].forEach(function (v) { var x = X0 + v / MAXV * SC; DD.line(dyn, x, 60, x, 372, C.line, 1, v ? '3 5' : null); T(dyn, x, 390, v.toFixed(1), 'tk', 'middle'); });
    ROWS.forEach(function (rw, i) {
      var y = 74 + i * 60 + (i === 4 ? 14 : 0);
      if (i === 4) DD.line(dyn, 30, y - 14, 870, y - 14, C.soft, 1, '4 4');
      var t = T(dyn, 30, y + 22, rw[0], i === 3 ? 'hd' : 'lab'); if (i === 3) tint(t, C.blue);
      rect(dyn, X0, y + 4, rw[1] / MAXV * SC, 20, C.blue, 'none', 0, 3);
      rect(dyn, X0, y + 28, rw[2] / MAXV * SC, 12, C.purple, 'none', 0, 3);
      tint(T(dyn, X0 + rw[1] / MAXV * SC + 8, y + 20, rw[1].toFixed(4), 'num'), C.yellow);
      tint(T(dyn, X0 + rw[2] / MAXV * SC + 8, y + 40, rw[2].toFixed(4), 'sm'), C.yellow);
    });
    T(dyn, 30, 420, '※ 本站核對：五指都合併會是 11 區；論文寫 12 區（例如拇指另留一段就會是 12），完整區域清單沒有列出', 'sm');
    T(dyn, 30, 442, '這裡用「每個連桿的總力」比較，因為不同分區定義的格子目標不同，格子層級的指標不能直接比', 'sm');
  }

  function enter(i) {
    cur = i; dot.setAttribute('display', 'none');
    if (i <= 2) { controls(i === 2, false); uniform = i === 2; ch.pick(uniform ? 1 : 0, true); cp = [0.8, 0.95]; region(); }
    else if (i === 3) { controls(false, true); sl.set(0.35); }
    else if (i === 4) { controls(false, false); vtlaView(); }
    else { controls(false, false); ablView(); }
  }
  st.stepper([
    { say: '模擬裡，Shadow 手每個連桿只回報一個力和接觸點。為了變成格子上的壓力圖，論文以接觸點為中心，用標準差一格的高斯，把這個力分給那一區的格子。', enter: function () { enter(0); } },
    { say: '分配的權重加起來是 1，再除以每格面積換成壓力。所以接觸位置留在格子上，連桿的總力也不變。拖動紅色接觸點試試。', enter: function () { enter(1); } },
    { say: '如果改成整區平均分（不看接觸點），每格的值都一樣：連桿的總力還在，但分不出這一節裡哪裡在接觸。論文的消融實驗裡，這樣做讓連桿力的 C.IoU 低 0.02、V.IoU 低 0.03。用下方的選項在兩種分法之間切換比較。', enter: function () { enter(2); } },
    { say: '反方向：預測出來的格子要變回策略的輸入。強化學習這邊，每個連桿取它那一區的最大值 q，q 超過 0.1 就算「有接觸」。兩個數各乘權重 2 和 3；17 個連桿，每隻手就是 17 個連續值加 17 個開關。拖動滑桿看開關什麼時候打開。', enter: function () { enter(3); } },
    { say: '真機器人這邊，策略要的是手套的觸覺影像。論文用嶺迴歸解碼器把 217 格還原成 880 個感測點，再用分位數對應讓數值分布像真的手套，最後畫成 224×224 的灰階圖。', enter: function () { enter(4); } },
    { say: '分區粗細的影響：一根手指只分一區（6 區），連桿力的 C.IoU 從 0.5554 掉到 0.2037；指尖／其餘（12 區）是 0.4504。16 區加高斯分配，和不用格子、直接輸出 17 個連桿力的 0.5504 差不多。', enter: function () { enter(5); } }
  ]);
});
