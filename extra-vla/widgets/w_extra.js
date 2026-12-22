/* extra: the ExTra pipeline (paper Fig. 2, Sec. 3). Numbers are the paper's (50-step plan, 31 torque frames,
 * 1.02 M parameters, 100 Hz estimator, 15 Hz, first 10 steps executed, 20 steps corrected per App. D,
 * 3000 steps / ~4 min on one A100). The mini plan sketch and the slowed-down tick animation are illustrative. */
DD.register('extra', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  function box(g, x, y, w, h, col, title, sub, sub2) {
    var b = s('g', {}, g);
    s('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: '#10151c', stroke: col, 'stroke-width': 1.6 }, b);
    tint(T(b, x + w / 2, y + 24, title, 'hd', 'middle'), col);
    if (sub) T(b, x + w / 2, y + 44, sub, 'sm', 'middle');
    if (sub2) T(b, x + w / 2, y + 62, sub2, 'sm', 'middle');
    return b;
  }
  function chip(g, x, y, w, label, col) {
    var b = s('g', {}, g);
    s('rect', { x: x, y: y, width: w, height: 26, rx: 13, fill: 'rgba(255,255,255,0.04)', stroke: col || C.line }, b);
    T(b, x + w / 2, y + 18, label, 'sm', 'middle').style.fill = C.soft;
    return b;
  }
  var PLAN = [];
  (function () { for (var i = 0; i < 9; i++) { var t = i / 8; var u = Math.min(i / 2, 1); PLAN.push({ x: 408 + 120 * t, y: 90 + 58 * u * u }); } })();

  function diagram(focus, withOffset) {
    clear();
    var G = {}, dimOp = 0.28;
    G.inV = s('g', {}, root);
    chip(G.inV, 20, 44, 128, '相機畫面'); chip(G.inV, 20, 80, 128, '語言指令');
    G.inS = chip(root, 20, 116, 128, '機器人狀態');
    G.vla = box(root, 186, 46, 158, 96, C.blue, 'VLA（凍結）', '用到達位置微調', '只負責「往哪走」');
    G.plan = s('g', {}, root);
    s('rect', { x: 386, y: 36, width: 184, height: 138, rx: 10, fill: '#10151c', stroke: C.blue, 'stroke-width': 1.6 }, G.plan);
    tint(T(G.plan, 478, 58, '動作計畫：50 步', 'lab', 'middle'), C.blue);
    DD.line(G.plan, 400, 150, 556, 150, C.mute, 2);
    T(G.plan, 556, 166, '表面（示意）', 'sm', 'end');
    tint(T(G.plan, 478, 78, '橘圈：殘差修正的前 20 步', 'sm', 'middle'), C.orange);
    PLAN.forEach(function (p, i) { s('circle', { cx: p.x, cy: p.y, r: 3.4, fill: C.blue, stroke: i < 4 ? C.orange : 'none', 'stroke-width': 1.6 }, G.plan); });
    if (withOffset) {
      [2, 3].forEach(function (k) { var e = PLAN[k]; DD.line(G.plan, e.x, e.y, e.x, e.y + 13, C.orange, 3, '4 3'); s('circle', { cx: e.x, cy: e.y + 13, r: 3.2, fill: C.orange }, G.plan); });
      tint(T(G.plan, PLAN[2].x - 8, 166, '＋偏移', 'sm', 'end'), C.orange);
    }
    G.inR = s('g', {}, root);
    chip(G.inR, 20, 246, 128, '關節位置'); chip(G.inR, 20, 282, 128, '馬達出力');
    G.est = box(root, 186, 236, 158, 96, C.teal, '外力矩估計器', '動力學模型＋觀測器', '每秒 100 次');
    G.hist = s('g', {}, root);
    s('rect', { x: 386, y: 250, width: 184, height: 70, rx: 10, fill: '#10151c', stroke: C.teal, 'stroke-width': 1.2 }, G.hist);
    T(G.hist, 478, 270, '最近 31 步外力矩', 'sm', 'middle').style.fill = C.soft;
    var d = 'M398 306', k; for (k = 0; k <= 30; k++) { var v = k < 18 ? 0 : (1 - Math.exp(-(k - 18) / 3)) * 26; d += ' L' + (398 + k * 5.2).toFixed(1) + ' ' + (306 - v).toFixed(1); }
    s('path', { d: d, fill: 'none', stroke: C.teal, 'stroke-width': 2 }, G.hist);
    T(G.hist, 562, 312, '示意', 'sm', 'end');
    G.res = box(root, 606, 150, 166, 110, C.orange, '接觸殘差 ρ', '小型 MLP，不看影像', 'iiwa 單臂約 102 萬參數');
    G.sum = s('g', {}, root);
    s('circle', { cx: 830, cy: 104, r: 18, fill: '#10151c', stroke: C.ink, 'stroke-width': 1.6 }, G.sum);
    T(G.sum, 830, 111, '＋', 'hd', 'middle');
    G.ctl = box(root, 770, 286, 120, 78, C.purple, '柔順控制器', 'K = 1000 Nm/rad', '');
    /* arrows */
    G.a1 = s('g', {}, root);
    [57, 93, 129].forEach(function (yy) { DD.line(G.a1, 148, yy, 158, yy, C.blue, 2); });
    DD.line(G.a1, 158, 57, 158, 129, C.blue, 2);
    DD.arrow(svg, G.a1, 158, 93, 184, 93, C.blue, 2); DD.arrow(svg, G.a1, 344, 94, 384, 94, C.blue, 2);
    G.a2 = s('g', {}, root);
    DD.arrow(svg, G.a2, 150, 276, 184, 276, C.teal, 2); DD.arrow(svg, G.a2, 344, 284, 384, 284, C.teal, 2);
    G.a3 = s('g', {}, root);
    DD.arrow(svg, G.a3, 570, 285, 640, 262, C.teal, 2);
    DD.arrow(svg, G.a3, 570, 150, 618, 168, C.blue, 2);
    DD.line(G.a3, 148, 133, 166, 133, C.soft, 1.6); DD.line(G.a3, 166, 133, 166, 214, C.soft, 1.6);
    DD.arrow(svg, G.a3, 166, 214, 604, 214, C.soft, 1.6);
    tint(T(G.a3, 576, 140, '前 20 步（依附錄 D）', 'sm'), C.orange);
    T(G.a3, 380, 208, '狀態', 'sm');
    G.a4 = s('g', {}, root);
    DD.arrow(svg, G.a4, 570, 104, 810, 104, C.blue, 2);
    DD.arrow(svg, G.a4, 772, 175, 816, 118, C.orange, 2);
    DD.arrow(svg, G.a4, 830, 122, 830, 284, C.ink, 2);
    tint(T(G.a4, 838, 205, '指令', 'sm'), C.orange);
    T(G.a4, 700, 96, '計畫', 'sm', 'middle');
    tint(T(G.a4, 806, 148, '偏移', 'sm', 'end'), C.orange);
    G.fb = s('g', {}, root);
    DD.line(G.fb, 830, 364, 830, 380, C.dim, 1.5, '4 4'); DD.line(G.fb, 830, 380, 84, 380, C.dim, 1.5, '4 4');
    DD.arrow(svg, G.fb, 84, 380, 84, 310, C.dim, 1.5);
    T(G.fb, 450, 374, '控制器本來就會回報的訊號（不讀專用力感測器）', 'sm', 'middle');
    var groups = { vla: [G.inV, G.inS, G.vla, G.plan, G.a1], est: [G.inR, G.est, G.hist, G.a2, G.fb], res: [G.res, G.a3, G.inS, G.hist, G.plan], sum: [G.sum, G.ctl, G.a4, G.plan, G.res] };
    var all = [G.inV, G.inS, G.vla, G.plan, G.a1, G.inR, G.est, G.hist, G.a2, G.fb, G.res, G.a3, G.sum, G.ctl, G.a4];
    all.forEach(function (g) { g.setAttribute('opacity', dimOp); });
    var on = [];
    focus.forEach(function (f) { on = on.concat(groups[f]); });
    on.forEach(function (g) { g.setAttribute('opacity', 1); });
    return G;
  }

  function strip(animate) {
    var y = 412, x0 = 120, dx = 14.6, g = s('g', {}, root), ticks = [], i;
    T(g, 20, y + 6, '計畫 50 步', 'sm');
    for (i = 0; i < 50; i++) ticks.push(s('rect', { x: x0 + i * dx, y: y - 8, width: dx - 3, height: 16, rx: 2, fill: i < 10 ? C.green : (i < 20 ? '#7a5a2e' : '#2a3140') }, g));
    DD.line(g, x0, y + 16, x0 + 20 * dx - 3, y + 16, C.orange, 1.5);
    tint(T(g, x0 + 10 * dx, y + 32, '殘差修正前 20 步（附錄 D）', 'sm', 'middle'), C.orange);
    tint(T(g, x0, y - 16, '執行前 10 步（每秒 15 步）→ 重新規劃', 'sm'), C.green);
    T(g, x0 + 50 * dx, y - 16, '其餘丟掉', 'sm', 'end');
    var cur = s('rect', { x: x0, y: y - 12, width: 4, height: 24, fill: C.ink }, g);
    var note = T(g, x0 + 50 * dx, y + 32, '', 'sm', 'end');
    if (animate) {
      st.loop(function (sec) {
        var per = 2.4, ph = (sec % per) / per, k = Math.min(Math.floor(ph / 0.8 * 10), 10);
        cur.setAttribute('x', (x0 + Math.min(ph / 0.8, 1) * 10 * dx - 2).toFixed(1));
        ticks.forEach(function (t, i) { t.setAttribute('opacity', i < k ? 0.45 : 1); });
        note.textContent = ph > 0.8 ? '重新規劃！（動畫放慢約 3.6 倍）' : '每 10 步 ≈ 0.67 秒（本站推算）';
      });
    } else note.textContent = '每 10 步 ≈ 0.67 秒（本站推算）';
  }

  st.stepper([
    { say: '第一部分是 VLA：看相機畫面、讀語言指令和機器人狀態，輸出接下來 50 步的「到達位置」，也就是動作計畫。它用到達位置微調，訓練完就凍結。',
      enter: function () { diagram(['vla'], false); } },
    { say: '第二部分是外力矩估計器：只讀手臂本來就會回報的關節位置和馬達出力（iiwa 是控制器下的力矩指令，UR5e 是馬達電流），每秒 100 次估出環境推回來的外力矩。',
      enter: function () { diagram(['est'], false); } },
    { say: '第三部分是接觸殘差 ρ：一個小型多層感知器（iiwa 單臂、單任務約 102 萬參數）。它讀三樣東西：機器人狀態、最近 31 步的估計外力矩、動作計畫的前 20 步，為這 20 步各輸出一個要多給的關節偏移（依附錄 D；正文寫整個 50 步，見第 10 節）。它不看影像。',
      enter: function () { diagram(['res'], false); } },
    { say: '計畫加上偏移，就是送給柔順控制器的指令。依附錄 D 的流程：VLA 規劃 50 步 → 殘差修正前 20 步 → 以每秒 15 步執行前 10 步 → 用新的畫面和力矩重新規劃；夾爪開合直接用 VLA 的輸出。',
      enter: function () { diagram(['sum'], true); strip(true); } },
    { say: '怎麼訓練殘差：先把凍結的 VLA 在訓練資料上跑一遍、存下它的預測。殘差的目標＝示範指令 − VLA 預測，主要就是接觸偏移，外加一點 VLA 自己的預測誤差。單任務設定下，每個任務、每個 VLA 各訓練一個，3000 步，一張 A100 約 4 分鐘；另有四個任務共用一個殘差的版本（第 7 節）。',
      enter: function () {
        diagram(['res'], true);
        var g = s('g', {}, root), y = 398;
        s('rect', { x: 20, y: y - 6, width: 860, height: 66, rx: 10, fill: '#10151c', stroke: C.orange, 'stroke-width': 1.2 }, g);
        T(g, 36, y + 18, '殘差的訓練目標', 'lab');
        var eq = T(g, 160, y + 19, 'δ* ＝ 示範指令 qᶜ − VLA 預測 q̂', 'num');
        T(g, 160 + eq.getComputedTextLength() + 14, y + 19, '＝ 接觸偏移 Δ ＋ VLA 的小誤差', 'lab').style.fill = C.orange;
        T(g, 36, y + 46, '式 (8)；VLA 全程凍結；3000 步、批次 256，一張 A100 約 4 分鐘；單任務設定：每個任務 × 每個 VLA 各一個殘差', 'sm');
      } }
  ]);
});
