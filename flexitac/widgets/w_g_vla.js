/* g_vla: how the docs page "VLA with touch" (doc/_src/pages/robot-learning/vla.md) feeds a 12 x 32 tactile map
 * to Pi0.5 and SmolVLA. Token counts, what is trained / frozen, pass counts and the success counts are the docs'
 * (which redraw LeFlexiTac's figure and quote its project page); the p-values are recomputed here with a two-sided
 * Fisher exact test. The contact blob, the noise curves and the motion curves are illustrations (marked 示意). */
DD.register('g_vla', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /* one <text> made of runs: 'plain' or ['text', 'cls'] */
  function rich(p, x, y, parts, cls, anchor) {
    var t = s('text', { x: x, y: y, 'class': cls || 'lab' }, p);
    if (anchor) t.setAttribute('text-anchor', anchor);
    parts.forEach(function (q) {
      var sp = s('tspan', {}, t);
      if (typeof q === 'string') sp.textContent = q; else { sp.textContent = q[0]; sp.setAttribute('class', q[1]); }
    });
    return t;
  }
  /* two-sided Fisher exact test (sum of tables no more likely than the observed one) */
  var LF = [0];
  function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
  function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
  function fisher(a, n1, b, n2) {
    var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
    var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
    for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
    return Math.min(1, p);
  }

  var G = [];
  function grp() { var g = s('g', { display: 'none' }, svg); G.push(g); return g; }
  function show(i) { G.forEach(function (g, k) { g.setAttribute('display', k === i ? 'inline' : 'none'); }); }
  function box(p, x, y, w, h, stroke, fill, dash) {
    var a = { x: x, y: y, width: w, height: h, rx: 7, fill: fill || 'none', stroke: stroke || C.line, 'stroke-width': 1.5 };
    if (dash) a['stroke-dasharray'] = dash;
    return s('rect', a, p);
  }
  function col(t, c) { t.style.fill = c; return t; }
  var GREY = '#6e7681', GREY2 = '#8b949e';

  /* ---------- step 1: one tactile map -> a few tokens ---------- */
  var g1 = grp();
  T(g1, 24, 30, '一張觸覺圖怎麼進模型', 'hd');
  var HX = 40, HY = 62, CELL = 9, cells = [];
  (function () {
    var r, c, d;
    for (r = 0; r < 12; r++) for (c = 0; c < 32; c++) {
      d = Math.pow((c - 21) / 3.2, 2) + Math.pow((r - 6) / 2.6, 2);
      cells.push({ el: s('rect', { x: HX + c * CELL, y: HY + r * CELL, width: CELL - 1, height: CELL - 1, fill: '#1c2330' }, g1), v: Math.exp(-d) });
    }
  })();
  rich(g1, HX, HY + 12 * CELL + 22, [['12 × 32', 'num'], ' 個讀數，亮＝壓得重']);
  T(g1, HX, HY + 12 * CELL + 42, '接觸位置為示意', 'sm');
  DD.arrow(svg, g1, 340, 116, 392, 116, C.blue, 2);
  s('path', { d: 'M400,76 L520,76 L506,156 L414,156 Z', fill: 'rgba(88,196,221,0.12)', stroke: C.blue, 'stroke-width': 1.5 }, g1);
  col(T(g1, 460, 112, '觸覺 CNN', 'hd', 'middle'), C.blue);
  col(T(g1, 460, 134, '新增、要訓練', 'sm', 'middle'), C.blue);
  DD.arrow(svg, g1, 528, 102, 578, 82, C.blue, 2);
  DD.arrow(svg, g1, 528, 132, 578, 168, C.blue, 2);
  var tokA = [], tokB = [], i;
  for (i = 0; i < 32; i++) tokA.push(s('rect', { x: 590 + (i % 16) * 17, y: 56 + Math.floor(i / 16) * 17, width: 13, height: 13, rx: 2, fill: C.blue, opacity: 0 }, g1));
  for (i = 0; i < 4; i++) tokB.push(s('rect', { x: 590 + i * 17, y: 160, width: 13, height: 13, rx: 2, fill: C.blue, opacity: 0 }, g1));
  rich(g1, 590, 112, ['Pi0.5：', ['32', 'num'], ' 個 token']);
  rich(g1, 590, 196, ['SmolVLA：', ['4', 'num'], ' 個 token']);
  DD.line(g1, 24, 240, 876, 240, C.line, 1);
  T(g1, 24, 272, 'token ＝ 一小串數字，代表輸入的一小塊（影像的一個 patch、一個字的一部分）。', 'lab');
  T(g1, 24, 302, '觸覺不走影像編碼器：它自己經過一個小型 CNN（文件說和 ACT 那一頁用的是同一個），直接變成 token。', 'lab');
  rich(g1, 24, 332, ['加上觸覺多出的參數：Pi0.5 約 ', ['300', 'num'], ' 萬（全部 ', ['36', 'num'], ' 億）；SmolVLA 約 ', ['100', 'num'], ' 萬（全部 ', ['4.5', 'num'], ' 億）。']);
  T(g1, 24, 368, '數字來源：FlexiTac 文件「VLA with touch」。文件自述：兩張架構圖依 LeFlexiTac 的程式碼重畫。', 'sm');

  /* ---------- steps 2 and 3: the token sequences ---------- */
  function seq(g, title, segs, total, foot, line2, share, frozenVLM) {
    T(g, 24, 30, title, 'hd');
    var X0 = 40, W = 820, x = X0, y = 196, k;
    box(g, 24, 176, 852, 78, frozenVLM ? GREY : C.line, frozenVLM ? 'rgba(110,118,129,0.10)' : 'rgba(88,196,221,0.04)', frozenVLM ? '6 4' : null);
    segs.forEach(function (sg) {
      var w = sg.n / total * W, cx = x + w / 2, lx = sg.lx;
      s('rect', { x: x, y: y, width: Math.max(w - 2, 3), height: 24, rx: 3, fill: sg.c, opacity: 0.92 }, g);
      box(g, lx - sg.bw / 2, 52, sg.bw, 68, sg.touch ? C.blue : C.line, sg.touch ? 'rgba(88,196,221,0.10)' : 'none');
      k = T(g, lx, 73, sg.name, 'lab', 'middle'); if (sg.touch) col(k, C.blue);
      T(g, lx, 92, sg.enc, 'sm', 'middle');
      k = T(g, lx, 110, sg.state, 'sm', 'middle'); col(k, sg.state.indexOf('訓練') >= 0 ? C.green : GREY2);
      DD.line(g, lx, 120, lx, 150, sg.touch ? C.blue : GREY2, 1.5);
      DD.line(g, lx, 150, cx, 192, sg.touch ? C.blue : GREY2, 1.5);
      rich(g, lx + 8, 142, sg.cnt, 'lab');
      x += w;
    });
    T(g, 40, 242, foot, 'sm');
    T(g, 24, 290, line2, 'lab');
    rich(g, 24, 320, share);
    T(g, 24, 356, '色塊寬度依 token 數等比例畫（文字以上限計）。', 'sm');
  }
  var g2 = grp();
  seq(g2, 'Pi0.5：三種輸入排成一串，全部一起訓練',
    [{ n: 256, c: GREY, name: '相機影像', enc: '影像編碼器', state: '訓練', cnt: [['256', 'num'], ' 個'], bw: 150, lx: 255 },
     { n: 32, c: C.blue, name: '觸覺圖', enc: '觸覺 CNN', state: '訓練（新增）', cnt: [['32', 'num'], ' 個'], bw: 130, lx: 497, touch: true },
     { n: 200, c: GREY2, name: '指令＋6 個關節角', enc: '寫成同一段文字，再切成 token', state: '關節角各寫成 0–255 的數字', cnt: ['最多 ', ['200', 'num'], ' 個'], bw: 230, lx: 730 }],
    488, 'PaliGemma 視覺語言模型把整串當成一個序列讀；注意力讓影像、觸覺、文字互相參考',
    '文件：Pi0.5 這條路「沒有任何一塊凍結」，視覺語言模型也跟著一起訓練。',
    ['觸覺佔整串：32 ÷ (256 + 32 + 200) ≈ ', ['6.6%', 'num'], '（本站推算）'], false);
  var g3 = grp();
  seq(g3, 'SmolVLA：視覺語言模型凍結，觸覺只有 4 個 token',
    [{ n: 64, c: GREY, name: '相機影像', enc: '影像編碼器', state: '凍結', cnt: [['64', 'num'], ' 個'], bw: 150, lx: 150 },
     { n: 48, c: GREY2, name: '指令', enc: '切成 token', state: '（不含關節角）', cnt: ['最多 ', ['48', 'num'], ' 個'], bw: 150, lx: 400 },
     { n: 4, c: C.blue, name: '觸覺圖', enc: '觸覺 CNN', state: '訓練（新增）', cnt: [['4', 'num'], ' 個'], bw: 130, lx: 610, touch: true },
     { n: 1, c: C.green, name: '6 個關節角', enc: '線性層', state: '訓練', cnt: [['1', 'num'], ' 個'], bw: 120, lx: 790 }],
    117, 'SmolVLM2 凍結不動（灰色虛線框）；注意力一樣讓各種 token 互相參考',
    '文件：模型凍結，所以觸覺 CNN 得學會輸出「模型本來就看得懂」的 token。',
    ['觸覺佔整串：4 ÷ (64 + 48 + 4 + 1) ≈ ', ['3.4%', 'num'], '（本站推算）'], true);

  /* ---------- step 4: action expert ---------- */
  var g4 = grp();
  T(g4, 24, 30, '動作怎麼產生：從雜訊修成 50 個動作', 'hd');
  box(g4, 40, 56, 230, 170, C.line);
  box(g4, 630, 56, 230, 170, C.line);
  box(g4, 340, 92, 220, 84, C.green, 'rgba(131,193,103,0.08)');
  col(T(g4, 450, 128, 'action expert', 'hd', 'middle'), C.green);
  T(g4, 450, 150, '每一輪都讀視覺語言模型的特徵', 'sm', 'middle');
  DD.arrow(svg, g4, 274, 124, 334, 124, GREY2, 2);
  DD.arrow(svg, g4, 564, 124, 624, 124, GREY2, 2);
  s('path', { d: 'M624,160 L596,160 L596,204 L304,204 L304,160', fill: 'none', stroke: GREY2, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, g4);
  DD.arrow(svg, g4, 304, 160, 334, 160, GREY2, 1.5);
  var passT = col(T(g4, 450, 196, '', 'hd', 'middle'), C.yellow);
  T(g4, 155, 246, '隨機雜訊（形狀同 50 個動作）', 'lab', 'middle');
  T(g4, 745, 246, '50 個動作', 'lab', 'middle');
  T(g4, 450, 246, '兩側曲線為示意', 'sm', 'middle');
  var curves = [];
  (function () {
    var j, k, seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; }
    for (j = 0; j < 6; j++) {
      var noise = [], tgt = [], ph = j * 1.3, a = 6 + (j % 3) * 2;
      for (k = 0; k <= 40; k++) { noise.push(rnd() * 20); tgt.push(a * Math.sin(k / 40 * Math.PI * (1 + (j % 2)) + ph) * 0.9); }
      curves.push({ y: 76 + j * 26, noise: noise, tgt: tgt,
        left: s('path', { fill: 'none', stroke: GREY2, 'stroke-width': 1.3 }, g4),
        right: s('path', { fill: 'none', stroke: C.yellow, 'stroke-width': 1.6 }, g4) });
    }
  })();
  function drawCurves(mix) {
    curves.forEach(function (cv) {
      var dl = '', dr = '', k, x;
      for (k = 0; k <= 40; k++) {
        x = k / 40 * 206;
        dl += (k ? 'L' : 'M') + (52 + x).toFixed(1) + ',' + (cv.y + cv.noise[k] * 0.55).toFixed(1);
        dr += (k ? 'L' : 'M') + (642 + x).toFixed(1) + ',' + (cv.y + (cv.noise[k] * 0.55 * (1 - mix) + cv.tgt[k] * mix)).toFixed(1);
      }
      cv.left.setAttribute('d', dl); cv.right.setAttribute('d', dr);
    });
  }
  DD.line(g4, 24, 268, 876, 268, C.line, 1);
  rich(g4, 24, 298, ['一個動作＝每個關節的目標位置。機器人每秒執行 ', ['10', 'num'], ' 個，所以 ', ['50', 'num'], ' 個動作＝接下來 ', ['5', 'num'], ' 秒。']);
  T(g4, 24, 328, '訓練方式是 flow matching：把示範動作混進雜訊，讓模型學怎麼把雜訊去掉。', 'lab');
  T(g4, 24, 358, '預設 50 個動作全部做完，才再看一次、摸一次。想更快對接觸反應，文件在 Pi0.5 的部署教學給的做法是：', 'lab');
  rich(g4, 24, 386, [['--policy.n_action_steps=10', 'tk'], '（每 1 秒重新預測一次）。模型預測時機器人停著等，所以這樣做要夠快的 GPU。']);

  /* ---------- step 5: reported success counts ---------- */
  var g5 = grp();
  T(g5, 24, 30, '文件轉述的成功次數（每格 30 次）', 'hd');
  T(g5, 876, 30, '來源：LeFlexiTac 專案頁，不是經同行評審的論文', 'sm', 'end');
  var DATA = [
    { task: '試管插進架子', model: 'Pi0.5', a: 27, b: 20 },
    { task: '試管插進架子', model: 'SmolVLA', a: 28, b: 20 },
    { task: '插銷入孔', model: 'Pi0.5', a: 21, b: 16 },
    { task: '插銷入孔', model: 'SmolVLA', a: 25, b: 14 },
    { task: '從袋子取筆', model: 'SmolVLA', a: 28, b: 18 }
  ];
  var BASE = 288, PX = 7, bars = [];
  [0, 10, 20, 30].forEach(function (v) {
    var y = BASE - v * PX;
    DD.line(g5, 70, y, 876, y, C.line, 1);
    T(g5, 62, y + 4, String(v), 'tk', 'end');
  });
  DATA.forEach(function (d, k) {
    var cx = 150 + k * 160, p = fisher(d.a, 30, d.b, 30), sig = p < 0.05;
    var ra = s('rect', { x: cx - 48, y: BASE, width: 44, height: 0, rx: 3, fill: C.blue }, g5);
    var rb = s('rect', { x: cx + 4, y: BASE, width: 44, height: 0, rx: 3, fill: GREY }, g5);
    T(g5, cx - 26, BASE - d.a * PX - 7, d.a + '/30', 'num', 'middle');
    T(g5, cx + 26, BASE - d.b * PX - 7, d.b + '/30', 'num', 'middle');
    T(g5, cx, BASE + 22, d.task, 'lab', 'middle');
    T(g5, cx, BASE + 41, d.model, 'sm', 'middle');
    var pt = T(g5, cx, BASE + 64, 'p = ' + p.toFixed(4), 'lab', 'middle'), bon = p * 5 < 0.05;
    col(pt, bon ? C.green : sig ? C.yellow : GREY2);
    col(T(g5, cx, BASE + 82, bon ? '校正後仍達顯著' : sig ? '只在未校正時達顯著' : '未達顯著', 'sm', 'middle'), bon ? C.green : sig ? C.yellow : GREY2);
    bars.push({ ra: ra, rb: rb, d: d });
  });
  s('rect', { x: 24, y: 392, width: 14, height: 14, rx: 2, fill: C.blue }, g5); T(g5, 44, 404, '有觸覺', 'lab');
  s('rect', { x: 110, y: 392, width: 14, height: 14, rx: 2, fill: GREY }, g5); T(g5, 130, 404, '沒有觸覺', 'lab');
  T(g5, 876, 404, '本站重算：假設兩組試驗獨立，雙尾 Fisher 精確檢定，α = 0.05；校正＝Bonferroni（五次比較）', 'sm', 'end');
  T(g5, 24, 432, 'Pi0.5 沒有回報「從袋子取筆」。同樣三個任務，ACT 加觸覺是 26、23、23 次（文件）；ACT 不讀文字指令。', 'sm');
  function drawBars(t) {
    bars.forEach(function (b) {
      var ha = b.d.a * PX * t, hb = b.d.b * PX * t;
      DD.set(b.ra, { y: (BASE - ha).toFixed(1), height: ha.toFixed(1) });
      DD.set(b.rb, { y: (BASE - hb).toFixed(1), height: hb.toFixed(1) });
    });
  }

  st.stepper([
    { say: '觸覺圖不是當成照片丟給影像編碼器。它先經過一個小型 CNN 變成幾個 token：Pi0.5 用 32 個，SmolVLA 用 4 個。',
      enter: function () {
        show(0);
        st.anim(1400, function (t) {
          cells.forEach(function (c) { var v = c.v * t; c.el.setAttribute('fill', 'rgb(' + Math.round(28 + v * 216) + ',' + Math.round(35 + v * 176) + ',' + Math.round(48 + v * 21) + ')'); });
          tokA.forEach(function (e, k) { e.setAttribute('opacity', t * 34 > k + 2 ? 1 : 0); });
          tokB.forEach(function (e, k) { e.setAttribute('opacity', t * 34 > k * 8 + 4 ? 1 : 0); });
        });
      } },
    { say: 'Pi0.5：影像 256 個 token、觸覺 32 個、文字與關節位置最多 200 個，依序接成一串給視覺語言模型讀。這條路每一塊都跟著訓練。',
      enter: function () { show(1); } },
    { say: 'SmolVLA：視覺語言模型凍結。要訓練的只有 action expert、觸覺 CNN，和把 6 個關節角變成 1 個 token 的線性層。',
      enter: function () { show(2); } },
    { say: '兩個模型產生動作的方式相同：action expert 從一團雜訊出發，分 10 輪把雜訊去掉，得到 50 個動作，也就是接下來 5 秒。',
      enter: function () {
        show(3); drawCurves(0); passT.textContent = '第 0／10 輪';
        st.anim(3200, function (t) { var k = Math.round(t * 10); drawCurves(k / 10); passT.textContent = '第 ' + k + '／10 輪'; });
      } },
    { say: '成績是 LeFlexiTac 專案頁公布的次數，每格 30 次。本站重算：未校正時五組有三組達顯著，Bonferroni 校正後剩兩組；Pi0.5 的兩組都沒有。',
      enter: function () { show(4); drawBars(0); st.anim(900, function (t) { drawBars(t); }); } }
  ]);
});
