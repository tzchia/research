/* grid: the shared 21×21 hand grid (W5). Paper facts: 21×21 per hand, 217 valid cells, 16 anatomical regions
 * (3 segments per finger + palm), Shadow hand 17 links, real glove 15 pads / 880 taxels, validity mask.
 * The cell ARRANGEMENT drawn here is 本站示意 (built to have exactly 217 valid cells and 16 regions); the paper's actual
 * layout comes from TouchAnything and is not reproduced. Shadow link list (15 phalanges + palm + little-finger metacarpal)
 * is ONE possible split, 本站推算 from "17 links", the metacarpal example and Fig. 4(a) colours; the paper gives no table. Glove pad layout and mask are 示意. */
DD.register('grid', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var N = 21, CS = 15, GX = 34, GY = 64;
  var FING = [{ n: '拇指', col: '#e3bd4f' }, { n: '食指', col: C.blue }, { n: '中指', col: C.green }, { n: '無名指', col: C.purple }, { n: '小指', col: '#f2a0c8' }];
  var SEG = ['指尖', '中節', '近節'], PALM = 15, PALMCOL = C.orange;
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function rng(seed) { var x = seed >>> 0; return function () { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

  /* region of cell (r, c): 0-14 = finger f*3 + segment, 15 = palm, -1 = not a sensing cell (示意 layout) */
  function region(r, c) {
    if (c >= 1 && c <= 3 && r >= 9 && r <= 17) return 0 * 3 + Math.floor((r - 9) / 3);
    var fc = [5, 9, 13, 17];
    for (var f = 0; f < 4; f++) if (c >= fc[f] && c <= fc[f] + 2 && r >= 2 && r <= 10) return (f + 1) * 3 + Math.floor((r - 2) / 3);
    if (r >= 12 && r <= 17 && c >= 5 && c <= 18 && !(r === 17 && (c === 5 || c === 18))) return PALM;
    return -1;
  }
  function regCol(g) { return g === PALM ? PALMCOL : FING[Math.floor(g / 3)].col; }
  function regOp(g) { return g === PALM ? 0.8 : [1, 0.68, 0.42][g % 3]; }
  function regName(g) { return g === PALM ? '手掌' : FING[Math.floor(g / 3)].n + SEG[g % 3]; }
  var cells = [], nValid = 0, r, c;
  var gGrid = s('g', {}, svg);
  for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
    var g = region(r, c); if (g >= 0) nValid++;
    cells.push({ r: r, c: c, g: g, el: rect(gGrid, GX + c * CS, GY + r * CS, CS - 1.5, CS - 1.5, '#161b22', g >= 0 ? 'none' : 'rgba(110,118,129,0.25)', 0.8, 2) });
  }
  var hatch = s('g', {}, svg);
  T(svg, GX, 40, '一隻手的格子：21 × 21', 'hd');
  var cap = T(svg, GX, GY + N * CS + 22, '', 'sm');
  var cap2 = T(svg, GX, GY + N * CS + 42, '格子排法為本站示意，不是論文的實際排列', 'sm');
  var segLab = s('g', {}, svg);
  SEG.forEach(function (n, i) { T(segLab, GX + 20 * CS + 6, GY + (3 + 3 * i) * CS + 6, n, 'sm'); });
  T(segLab, GX + 20 * CS + 6, GY + 15 * CS + 6, '手掌', 'sm');
  T(segLab, GX + 2 * CS + 7, GY + 8.5 * CS - 6, '拇指', 'sm', 'middle');
  [6, 10, 14, 18].forEach(function (cc, i) { T(segLab, GX + cc * CS + 7, GY + 2 * CS - 8, FING[i + 1].n, 'sm', 'middle'); });

  var panel = s('g', {}, svg);
  var PX = 420;
  function paint(fn) { cells.forEach(function (k) { if (k.g < 0) return; var v = fn(k); k.el.setAttribute('fill', v.fill); k.el.setAttribute('opacity', v.op == null ? 1 : v.op); }); }
  function heatCol(v) { v = DD.clamp(v, 0, 1); return 'rgb(' + Math.round(20 + 235 * v) + ',' + Math.round(30 + 190 * Math.pow(v, 0.8)) + ',' + Math.round(120 * (1 - v) + 40) + ')'; }
  function field(k) {   /* 示意 pressure: index tip + thumb tip + a bit of palm */
    var hot = [[3, 6, 1], [10, 2, 0.85], [3, 10, 0.45], [13, 8, 0.3]], v = 0;
    hot.forEach(function (h) { v += h[2] * Math.exp(-((k.r - h[0]) * (k.r - h[0]) + (k.c - h[1]) * (k.c - h[1])) / 3.2); });
    return v;
  }
  function lines(arr, y0) { arr.forEach(function (a, i) { var t = T(panel, PX, y0 + i * 26, a[0], a[1] || 'lab'); if (a[2]) tint(t, a[2]); }); }

  /* ---------- Shadow hand (step 4) ---------- */
  var LINKS = [];   /* {g: region, shape} */
  function shadowHand(sel, onpick) {
    var hx = 560, base = 250, g = s('g', {}, panel), i;
    function link(x, y, w, h, reg, label, rot) {
      var el = rect(g, x, y, w, h, '#3a4350', '#9fb3c8', 1.5, 5);
      if (rot) el.setAttribute('transform', 'rotate(' + rot[0] + ',' + rot[1] + ',' + rot[2] + ')');
      el.style.cursor = 'pointer';
      var on = sel === label;
      if (on) { el.setAttribute('fill', regCol(reg)); el.setAttribute('stroke', C.yellow); el.setAttribute('stroke-width', 2.5); }
      el.addEventListener('click', function () { onpick(label); });
      LINKS.push({ label: label, reg: reg });
      return el;
    }
    LINKS = [];
    link(hx, base, 130, 110, PALM, '手掌');
    [0, 1, 2, 3].forEach(function (f) {
      var x = hx + 6 + f * 31, hs = [[42, 30, 26], [46, 32, 28], [44, 31, 27], [36, 26, 22]][f], y = base - 4;
      for (i = 2; i >= 0; i--) { y -= hs[i] + 3; link(x, y, 24, hs[i], (f + 1) * 3 + i, FING[f + 1].n + SEG[i]); }
    });
    link(hx + 100, base + 8, 24, 66, PALM, '小指掌骨');
    var tb = [[hx - 30, base + 50, 26, 34], [hx - 56, base + 22, 24, 30], [hx - 78, base - 6, 22, 26]];
    tb.forEach(function (q, i) { link(q[0], q[1], q[2], q[3], 2 - i, FING[0].n + SEG[2 - i], [-40, q[0] + q[2] / 2, q[1] + q[3] / 2]); });
    T(g, hx + 112, base + 96, '小指掌骨', 'sm', 'middle');
    DD.line(g, hx + 112, base + 84, hx + 112, base + 76, C.mute, 1);
    return g;
  }

  /* ---------- glove (step 5) ---------- */
  var PADS = [];
  function glove() {
    var hx = 560, base = 250, g = s('g', {}, panel), r2 = rng(4);
    rect(g, hx - 6, base - 160, 142, 278, 'none');
    s('path', { d: 'M' + (hx) + ',' + base + ' h130 v110 h-130 z', fill: '#2b2f36', stroke: '#8b949e', 'stroke-width': 1.5 }, g);
    [0, 1, 2, 3].forEach(function (f) { rect(g, hx + 6 + f * 31, base - [132, 142, 136, 112][f], 24, [130, 140, 134, 110][f], '#2b2f36', '#8b949e', 1.5, 10); });
    var th = s('g', { transform: 'rotate(-40,' + (hx - 40) + ',' + (base + 30) + ')' }, g);
    rect(th, hx - 54, base - 30, 28, 100, '#2b2f36', '#8b949e', 1.5, 12);
    PADS = [];
    function pad(p, x, y, w, h) { var q = rect(p, x, y, w, h, 'rgba(92,208,179,0.18)', C.teal, 1.2, 3); var i; for (i = 0; i < Math.round(w * h / 30); i++) s('circle', { cx: x + 2 + r2() * (w - 4), cy: y + 2 + r2() * (h - 4), r: 0.9, fill: C.teal }, p); PADS.push(q); }
    [0, 1, 2, 3].forEach(function (f) { var x = hx + 8 + f * 31, top = base - [132, 142, 136, 112][f]; pad(g, x, top + 4, 20, 30); pad(g, x, top + [92, 100, 96, 76][f], 20, 30); });
    pad(th, hx - 51, base - 26, 22, 28); pad(th, hx - 51, base + 26, 22, 30);
    [[6, 8], [48, 8], [90, 8], [6, 58], [68, 58]].forEach(function (q) { pad(g, hx + q[0], base + q[1], q[0] === 68 ? 56 : 36, 40); });
    return g;
  }
  function masked(k) { return (k.g !== PALM && k.g % 3 === 1) || (k.g === PALM && k.r === 17); }

  var selLink = '食指指尖';
  function step(i) {
    panel.textContent = ''; hatch.textContent = '';
    cap.textContent = '有效格：' + nValid + ' 格（本圖排成和論文一樣的 217 格）';
    segLab.setAttribute('display', i >= 1 ? '' : 'none');
    if (i === 0) {
      paint(function () { return { fill: '#4a5563' }; });
      lines([['21 × 21 = 441 格', 'hd'], ['其中有效的 217 格（論文數字）', 'lab', C.yellow], ['約占 49%（本站算）', 'sm'], ['其餘是手指之間、手掌外的空格', 'sm']], 80);
      lines([['這個格式來自 TouchAnything（EgoTouch 資料集）', 'sm'], ['論文沿用它當所有手的共同輸出', 'sm']], 230);
    } else if (i === 1) {
      paint(function (k) { return { fill: regCol(k.g), op: regOp(k.g) }; });
      lines([['16 個解剖區', 'hd'], ['5 根手指 × 3 節 ＋ 手掌 ＝ 16', 'lab', C.yellow], ['顏色深淺：指尖 → 中節 → 近節', 'sm']], 80);
      FING.forEach(function (f, j) { rect(panel, PX, 176 + j * 26, 14, 14, f.col, 'none', 0, 3); T(panel, PX + 22, 188 + j * 26, f.n + '：3 區', 'lab'); });
      rect(panel, PX, 176 + 5 * 26, 14, 14, PALMCOL, 'none', 0, 3); T(panel, PX + 22, 188 + 5 * 26, '手掌：1 區', 'lab');
      lines([['這 16 區是人手和機器人手的共同語言', 'lab', C.teal]], 360);
    } else if (i === 2) {
      paint(function (k) { return { fill: heatCol(field(k)) }; });
      lines([['人手：觸覺手套', 'hd'], ['論文把每隻手的觸覺表示成', 'lab'], ['217 個有效格的正規化壓力', 'lab'], ['顏色＝壓力（示意）；目標值在每段影片內各自正規化', 'sm'], ['EgoTactile 只錄右手，沒用到的手整張填零', 'sm']], 80);
      var cb = s('g', {}, panel), j;
      for (j = 0; j < 40; j++) rect(cb, PX + j * 6, 210, 6, 12, heatCol(j / 39));
      T(panel, PX, 240, '0', 'tk'); T(panel, PX + 240, 240, '1', 'tk', 'end'); T(panel, PX + 120, 240, '正規化壓力', 'sm', 'middle');
    } else if (i === 3) {
      var selReg = -1;
      LINKS.forEach(function (l) { if (l.label === selLink) selReg = l.reg; });
      shadowHand(selLink, function (lab) { selLink = lab; step(3); });
      LINKS.forEach(function (l) { if (l.label === selLink) selReg = l.reg; });
      paint(function (k) { return { fill: regCol(k.g), op: k.g === selReg ? 1 : 0.13 }; });
      T(panel, PX, 52, 'Shadow 模擬手：17 個連桿（點一個）', 'hd');
      T(panel, 720, 150, '選到的連桿', 'sm');
      tint(T(panel, 720, 176, selLink, 'hd'), C.yellow);
      T(panel, 720, 204, '→ 格子上的區：', 'sm');
      tint(T(panel, 720, 228, regName(selReg), 'hd'), regCol(selReg));
      if (selLink === '小指掌骨') { T(panel, 720, 256, '沒有自己的區，', 'sm'); T(panel, 720, 274, '共用所屬部位的區', 'sm'); T(panel, 720, 292, '（圖 4(a) 配色暗示手掌；', 'sm'); T(panel, 720, 310, '論文沒列對應表）', 'sm'); }
      T(panel, PX, 400, '一種可能的 17 連桿拆法：15 節指骨＋手掌＋小指掌骨（本站推算）', 'sm');
      T(panel, PX, 420, '每個連桿只回報一個力；怎麼攤到格子上見下一節', 'sm');
    } else {
      glove();
      paint(function (k) { return masked(k) ? { fill: '#161b22' } : { fill: heatCol(0.55 * field(k)) }; });
      cells.forEach(function (k) {
        if (k.g >= 0 && masked(k)) { var x = GX + k.c * CS, y = GY + k.r * CS; DD.line(hatch, x + 1, y + CS - 3, x + CS - 3, y + 1, 'rgba(252,98,85,0.7)', 1.2); }
      });
      T(panel, PX, 52, '真機器人：觸覺手套', 'hd');
      tint(T(panel, 720, 110, '15 塊感測墊', 'hd'), C.yellow);
      tint(T(panel, 720, 136, '880 個感測點', 'hd'), C.yellow);
      T(panel, 720, 166, '每格 ＝ 落在格內的', 'sm'); T(panel, 720, 184, '感測點取平均', 'sm');
      tint(T(panel, 720, 220, '紅斜線：沒有感測器', 'sm'), C.red); tint(T(panel, 720, 238, '覆蓋 → 遮罩排除', 'sm'), C.red);
      T(panel, PX, 400, '墊片位置、點數和遮罩範圍都是示意；論文只給了 15 塊、880 點', 'sm');
      T(panel, PX, 420, '兩邊的目標值都除以遮罩內的最大值，再截到 0～1', 'sm');
    }
  }
  st.stepper([
    { say: '論文沿用 TouchAnything 的格式：每隻手一張 21×21 的格子，共 441 格，其中 217 格有效。有效格大致照手的形狀排：上面四根手指、左邊拇指、下面手掌（本圖排法是示意）。', enter: function () { step(0); } },
    { say: '有效格再分成 16 個解剖區：五根手指各 3 節，加上手掌。這 16 區是人手和機器人手之間的共同語言。', enter: function () { step(1); } },
    { say: '人手這邊：論文把觸覺手套的資料表示成每隻手 217 個有效格的正規化壓力。只錄單手的資料（例如 EgoTactile 只有右手），沒用到的那隻手整張填零。', enter: function () { step(2); } },
    { say: '模擬的 Shadow 手只有 17 個「連桿」各回報一個力。每個連桿對應到它蓋住的那一區；沒有自己一區的部位（論文舉的例子是小指的掌骨）就共用所屬部位的區。點右邊的連桿看看。', enter: function () { selLink = '食指指尖'; step(3); } },
    { say: '真機器人戴的觸覺手套有 15 塊感測墊、880 個感測點。每一格取落在格內的感測點平均；沒有感測器蓋到的格子用遮罩排除，不拿來訓練。', enter: function () { step(4); } }
  ]);
  void cap2;
});
