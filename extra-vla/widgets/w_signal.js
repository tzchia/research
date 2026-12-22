/* signal: is the sensorless torque estimate good enough? All numbers from the paper:
 * Table A.1 (estimators), Table 4 (residual torque input, success), App. C / Table C.2 (no-torque residual).
 * p-values marked 本站 are recomputed (two-sided Fisher) in tools/check_numbers.py. */
DD.register('signal', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  var EST = {
    iiwa: { title: 'KUKA iiwa：參考＝關節力矩感測器', max: 1.0, ticks: [0, 0.5, 1.0],
      rows: [['NEXT（學習式）', 0.95, '9.7%', '0.968', C.mute], ['LETS（學習式）', 0.55, '0.5%', '0.962', C.mute],
             ['觀測器（論文）', 0.26, '0%', '0.995', C.green], ['感測器參考本身', 0.40, '0%', '1', C.blue]] },
    ur5e: { title: 'UR5e：參考＝腕上力感測器換算', max: 8, ticks: [0, 4, 8],
      rows: [['NEXT（學習式）', 4.30, '87.4%', '0.637', C.mute], ['LETS（學習式）', 7.43, '98.6%', '0.413', C.mute],
             ['觀測器（論文）', 1.86, '39.8%', '0.838', C.green], ['感測器參考本身', 0.50, '0.04%', '1', C.blue]] }
  };
  function estPanel(key) {
    clear();
    var d = EST[key], X0 = 230, W = 300, y0 = 96;
    T(root, 20, 30, d.title, 'hd');
    T(root, 20, 50, '附錄表 A.1；近端關節（iiwa A1–A4、UR5e J1–J3）；在未用於動力學辨識的示範上評估（UR5e 的 Nm 比例另以評估示範的參考值校準）', 'sm');
    T(root, X0, y0 - 18, '空中（沒接觸）時的雜訊 RMS，Nm（越小越好）', 'sm');
    T(root, 600, y0 - 18, '誤判接觸', 'sm', 'middle');
    T(root, 740, y0 - 18, '接觸時相關係數', 'sm', 'middle');
    d.ticks.forEach(function (v) { var x = X0 + W * v / d.max; DD.line(root, x, y0 - 6, x, y0 + 4 * 56 - 14, C.line, 1, '3 5'); T(root, x, y0 + 4 * 56 + 4, String(v), 'tk', 'middle'); });
    d.rows.forEach(function (r, i) {
      var y = y0 + i * 56;
      tint(T(root, 20, y + 20, r[0], 'lab'), i === 2 ? C.green : C.soft);
      var b = s('rect', { x: X0, y: y + 6, width: 0, height: 20, rx: 3, fill: r[4] }, root);
      var v = T(root, X0 + 6, y + 21, r[1].toFixed(2), 'num');
      st.anim(700, function (t) { var w = W * Math.min(r[1], d.max) / d.max * t; b.setAttribute('width', w.toFixed(1)); v.setAttribute('x', (X0 + w + 8).toFixed(1)); });
      T(root, 600, y + 21, r[2], 'num', 'middle');
      T(root, 740, y + 21, r[3], 'num', 'middle');
    });
    T(root, 20, 344, '誤判接觸＝無接觸樣本中，近端關節估計力矩向量的範數超過 3 Nm 的比例；', 'sm');
    T(root, 20, 364, '這是估計器的離線評估指標，不是策略實際的誤觸發率。相關係數只在接觸時計算。', 'sm');
    if (key === 'iiwa') {
      T(root, 20, 384, '本站推測：觀測器輸出帶平滑，可能是它比感測器參考還安靜的原因之一；不代表比感測器準。', 'sm');
      T(root, 20, 404, '動力學用 12.5 分鐘的空中動作辨識；三種估計器用同一份資料。', 'sm');
    } else {
      T(root, 20, 384, '動力學用 10.3 分鐘的獨立空中資料辨識；為了換成 Nm，各估計器另用這些評估示範的接觸參考值（J1–J3）校準一個共同比例。', 'sm');
      T(root, 20, 404, '部署時殘差會把力矩輸入標準化，這個共同比例會被消掉。', 'sm');
    }
  }

  function bars(rows, opt) {
    clear();
    T(root, 20, 30, opt.title, 'hd');
    T(root, 20, 50, opt.sub, 'sm');
    var X0 = 300, W = 440, y0 = 92;
    [0, 25, 50, 75, 100].forEach(function (v) { var x = X0 + W * v / 100; DD.line(root, x, y0 - 10, x, y0 + rows.length * 58 - 16, C.line, 1, '3 5'); T(root, x, y0 + rows.length * 58 + 2, v + '%', 'tk', 'middle'); });
    rows.forEach(function (r, i) {
      var y = y0 + i * 58, p = 100 * r.k / r.n;
      tint(T(root, 20, y + 18, r.name, 'lab'), r.col === C.green ? C.green : C.soft);
      if (r.sub) T(root, 20, y + 36, r.sub, 'sm');
      var b = s('rect', { x: X0, y: y + 4, width: 0, height: 22, rx: 3, fill: r.col }, root);
      var v = T(root, X0, y + 20, r.k + '/' + r.n, 'num');
      st.anim(700, function (t) { var w = Math.max(W * p / 100 * t, 1.5); b.setAttribute('width', w.toFixed(1)); v.setAttribute('x', (X0 + w + 8).toFixed(1)); });
    });
    (opt.notes || []).forEach(function (n, k) { var t = T(root, 20, 340 + k * 24, n[0], 'sm'); if (n[1]) t.style.fill = n[1]; });
  }

  st.stepper([
    { say: '先看估得準不準。論文以 iiwa 自帶的關節力矩感測器為參考答案，在未用於動力學辨識的示範上比三種估計器：論文的觀測器在空中最安靜（0.26 Nm；兩種學習式估計器是 0.95 和 0.55），沒有誤判接觸，接觸時和參考的相關係數 0.995。',
      enter: function () { estPanel('iiwa'); } },
    { say: 'UR5e 難得多：它沒有關節力矩感測器，只能讀馬達電流，參考答案是腕上力感測器換算的值。觀測器仍是三者最好，但符合無接觸篩選條件的樣本中（離任何接觸時段和錄製開頭都超過 1 秒），仍有 39.8% 超過 3 Nm 的門檻、被判成「接觸」。ExTra 在 UR5e 上的成功率仍然提高（第 7 節），不過這種雜訊對殘差有多大影響，論文沒有單獨分析。',
      enter: function () { estPanel('ur5e'); } },
    { say: '殘差要的是「外」力矩，不是感測器。同一個到達版 π0.5 基底，三個單臂任務各 20 次：讀原始關節力矩（重力、慣性都在裡面）35/60；讀感測器算好的外力矩 47/60；讀論文的估計值 50/60。後兩者差異不顯著（p = 0.64），也就是沒測到差別。',
      enter: function () {
        bars([
          { name: '原始關節力矩', sub: '感測器；含重力、慣性、摩擦', k: 35, n: 60, col: C.mute },
          { name: '外力矩（感測器）', sub: 'KUKA 控制器用感測器算出', k: 47, n: 60, col: C.blue },
          { name: '外力矩（論文估計）', sub: '不用力矩感測器', k: 50, n: 60, col: C.green }
        ], { title: '殘差讀哪一種力矩？', sub: '論文表 4：同一個到達版 π0.5 基底；插頭＋USB＋按鈕各 20 次',
          notes: [['各任務：原始 12/13/10；感測器外力矩 15/17/15；估計 15/20/15', null],
                  ['估計 vs 感測器外力矩：p = 0.64（論文附錄；本站重算相同）→ 沒測到差別，不等於證明一樣好', C.yellow],
                  ['估計 vs 原始關節力矩：p = 0.0045（本站重算，雙尾 Fisher）', null]] });
      } },
    { say: '完全不給殘差力矩呢？插頭任務實機各 20 次：沒有殘差 2 次、殘差不讀力矩 8 次、殘差讀力矩 15 次（15 對 8 只有這一個任務，本站重算 p = 0.054）。離線（驗證集）看比較清楚：不讀力矩時，插頭的 CFR（第 8 節介紹）從 0.94 掉到 0.84；三個單臂任務的範圍是 0.88～0.94 掉到 0.72～0.84。狀態和計畫本身就帶了一部分線索，力矩補上其餘的。',
      enter: function () {
        bars([
          { name: '只有到達版 VLA', sub: '沒有殘差', k: 2, n: 20, col: C.blue },
          { name: '殘差，不讀力矩', sub: '只看狀態＋計畫', k: 8, n: 20, col: C.purple },
          { name: '殘差，讀估計力矩', sub: '＝ ExTra', k: 15, n: 20, col: C.green }
        ], { title: '殘差不讀力矩會怎樣？', sub: '附錄 C：插頭任務，實機各 20 次',
          notes: [['離線（驗證集、三個殘差種子平均，附錄表 C.2）：插頭 CFR 0.94 → 不讀力矩 0.84；三任務範圍 0.88～0.94 → 0.72～0.84', null],
                  ['15/20 vs 8/20：p = 0.054（本站重算）；只有一個任務、各 20 次，實機證據偏弱', C.yellow]] });
      } }
  ]);
});
