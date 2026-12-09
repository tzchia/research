/* results: the paper's own numbers (Fig. 6, 7, 9). Nothing here is illustrative, so nothing carries 示意.
 * A choice above the picture picks the view; the stepper does the same and keeps the narration in step. */
DD.register('results', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FAIL = C.dim;
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function g() { return s('g', {}, svg); }

  /* horizontal grouped bars: rows = methods, columns = the three metrics */
  function hbars(parent, o) {
    var bars = [];
    o.cols.forEach(function (c, ci) {
      var x0 = o.px[ci];
      tint(T(parent, x0, o.top - 18, c.title, 'hd'), c.col);
      DD.line(parent, x0, o.top - 6, x0, o.top + o.rows.length * o.rh - (o.rh - o.bh) + 6, C.line, 1.5);
      o.rows.forEach(function (r, ri) {
        var y = o.top + ri * o.rh, v = r.v[ci];
        var rect = s('rect', { x: x0, y: y, width: 0, height: o.bh, rx: 3, fill: r.col }, parent);
        var lab = tint(T(parent, x0 + 6, y + o.bh / 2 + 5, v + '%', 'lab'), r.col === C.mute ? C.soft : r.col);
        bars.push(function (t) {
          var w = o.scale * v * t;
          rect.setAttribute('width', w.toFixed(1));
          lab.setAttribute('x', (x0 + w + 6).toFixed(1));
          op(lab, DD.clamp((t - 0.6) / 0.4, 0, 1));
        });
      });
    });
    o.rows.forEach(function (r, ri) {
      var t = T(parent, o.nameX, o.top + ri * o.rh + o.bh / 2 + 5, r.name, r.col === C.yellow ? 'hd' : 'lab', 'end');
      tint(t, r.col === C.mute ? C.soft : r.col);
    });
    return function (t) { bars.forEach(function (f) { f(t); }); };
  }
  var METRICS = [{ title: '成功率 ↑', col: C.ink }, { title: '灑出率 ↓', col: C.red }, { title: '舀空率 ↓', col: C.soft }];

  /* ---------- view 1: overall (Fig. 6) ---------- */
  var gA = g();
  T(gA, 20, 26, '論文圖 6：10 種沒看過的食物 × 2 種份量 × 5 次 = 每個方法 100 次', 'sm');
  var M = ['Rule-based', 'BC', 'SCONE', 'DP', 'DP (Post.)', 'GRITS'];
  var SUC = [29, 46, 52, 48, 45, 82], SPL = [50, 43, 17, 45, 17, 4], FAI = [37, 11, 31, 10, 40, 14];
  var drawA = hbars(gA, {
    cols: METRICS, px: [170, 412, 654], top: 86, rh: 52, bh: 28, scale: 1.9, nameX: 154,
    rows: M.map(function (n, i) { return { name: n, v: [SUC[i], SPL[i], FAI[i]], col: n === 'GRITS' ? C.yellow : n === 'DP' ? C.soft : C.mute }; })
  });
  T(gA, 20, 440, '三個指標分開算，可能重疊，加起來不一定是 100%', 'sm');

  /* ---------- view 2: per food (Fig. 7) ---------- */
  var gB = g();
  var FOOD = [['西米', 'SA'], ['紅豆', 'RB'], ['曼陀珠', 'MT'], ['棉花糖', 'MM'], ['軟糖', 'FD'], ['筆管麵', 'PE'], ['李子乾', 'PR'], ['點心麵', 'RS'], ['堅果', 'NU'], ['奶茶', 'MK']];
  var DP = [[5, 5, 0], [10, 0, 0], [9, 1, 0], [6, 4, 0], [2, 8, 0], [6, 4, 0], [2, 5, 3], [4, 4, 2], [7, 2, 1], [5, 5, 0]];
  var GR = [[10, 0, 0], [10, 0, 0], [9, 1, 0], [5, 0, 5], [7, 1, 2], [9, 0, 1], [6, 0, 4], [10, 0, 0], [8, 0, 2], [8, 2, 0]];
  var BX0 = 92, BW = 80, BASE = 372, PER = 26, BWID = 28;
  /* highlights for the narration (drawn first, under the bars) */
  var gHi = s('g', {}, gB);
  function hi(i0, i1, label) {
    s('rect', { x: BX0 + i0 * BW + 2, y: 92, width: (i1 - i0 + 1) * BW - 4, height: BASE - 92 + 68, rx: 8, fill: 'rgba(230,237,243,0.05)', stroke: C.line, 'stroke-width': 1.2 }, gHi);
    T(gHi, BX0 + (i0 + i1 + 1) * BW / 2, 84, label, 'sm', 'middle');
  }
  hi(0, 1, 'GRITS 幾乎全對');
  hi(3, 3, 'GRITS 仍難，多為舀空');
  hi(6, 6, 'GRITS 仍難，多為舀空');
  /* legend */
  [['GRITS 成功', C.yellow, 20], ['DP 成功', C.soft, 130], ['灑出', C.red, 222], ['舀空', FAIL, 288]].forEach(function (l) {
    s('rect', { x: l[2], y: 15, width: 14, height: 14, rx: 3, fill: l[1] }, gB);
    T(gB, l[2] + 20, 27, l[0], 'sm');
  });
  T(gB, 880, 27, '論文圖 7：每種食物每個方法 10 次（從圖讀出）', 'sm', 'end');
  /* axis */
  [0, 5, 10].forEach(function (v) {
    var y = BASE - v * PER;
    DD.line(gB, BX0 - 6, y, 890, y, C.line, 1, v ? '3 5' : null);
    T(gB, BX0 - 10, y + 4, String(v), 'tk', 'end');
  });
  T(gB, BX0 - 10, BASE - 10 * PER - 14, '次', 'tk', 'end');
  var segsB = [];
  FOOD.forEach(function (f, i) {
    var cx = BX0 + i * BW + BW / 2;
    [[DP[i], cx - 4 - BWID, C.soft, 'DP'], [GR[i], cx + 4, C.yellow, 'GRITS']].forEach(function (b) {
      var y = BASE;
      [b[2], C.red, FAIL].forEach(function (col, k) {
        var n = b[0][k]; if (!n) return;
        var h = n * PER, y0 = y - h;
        var r = s('rect', { x: b[1], y: y0, width: BWID, height: h, fill: col, stroke: C.bg, 'stroke-width': 1 }, gB);
        var t = T(gB, b[1] + BWID / 2, y0 + h / 2 + 4, String(n), 'tk', 'middle');
        tint(t, k === 0 ? '#0d1117' : '#ffffff');
        segsB.push({ r: r, t: t, y0: y0, h: h, base: BASE, y: y });
        y = y0;
      });
      tint(T(gB, b[1] + BWID / 2, BASE + 16, b[3], 'tk', 'middle'), b[2] === C.yellow ? C.yellow : C.soft);
    });
    T(gB, cx, BASE + 40, f[0], 'lab', 'middle');
    T(gB, cx, BASE + 58, f[1], 'tk', 'middle');
  });
  function drawB(t) {
    /* the stacks grow from the axis: every segment scales towards the base line */
    segsB.forEach(function (sg) {
      var y0 = sg.base - (sg.base - sg.y0) * t, h = sg.h * t;
      sg.r.setAttribute('y', y0.toFixed(1)); sg.r.setAttribute('height', h.toFixed(1));
      op(sg.t, DD.clamp((t - 0.7) / 0.3, 0, 1));
    });
    op(gHi, DD.clamp((t - 0.5) / 0.5, 0, 1));
  }

  /* ---------- view 3: predictor ablation (Fig. 9) ---------- */
  var gC = g();
  T(gC, 20, 26, '論文圖 9：灑出預測器的消融', 'sm');
  var drawC = hbars(gC, {
    cols: METRICS, px: [262, 476, 690], top: 104, rh: 96, bh: 40, scale: 1.7, nameX: 246,
    rows: [
      { name: '原始點雲', v: [61, 23, 19], col: C.mute },
      { name: '換成 PointNet++', v: [70, 17, 13], col: C.mute },
      { name: 'GRITS（合成點雲＋DP3）', v: [82, 4, 14], col: C.yellow }
    ]
  });

  /* ---------- views, choice, stepper ---------- */
  var VIEWS = [{ g: gA, draw: drawA }, { g: gB, draw: drawB }, { g: gC, draw: drawC }];
  var stepper = null, busy = false;
  var choice = st.choice({ items: [{ label: '整體比較', value: 0 }, { label: '逐種食物', value: 1 }, { label: '預測器消融', value: 2 }],
    onpick: function (v) { if (!busy && stepper) stepper.go(v); } });
  var chEl = st.bar.querySelector('.dd-choice');
  chEl.style.margin = '0 4px 10px';
  st.root.insertBefore(chEl, st.svg.parentNode);   /* the choice sits above the picture */
  function view(i) {
    busy = true; choice.pick(i); busy = false;
    VIEWS.forEach(function (v, k) { show(v.g, k === i); });
    VIEWS[i].draw(0);
    st.anim(900, function (t) { VIEWS[i].draw(t); });
  }
  stepper = st.stepper([
    { say: '在 10 種沒看過的食物上，每個方法跑 100 次。GRITS 成功率最高、灑出率最低；舀空率比原本的 DP 略高，這是推離危險的代價。', enter: function () { view(0); } },
    { say: '逐種食物看：球狀的西米、紅豆幾乎全對；軟的棉花糖和黏的李子乾仍難，失敗多半是舀空而不是灑出。', enter: function () { view(1); } },
    { say: '把預測器的輸入換成原始點雲，或把編碼器換成 PointNet++，成功率都下降、灑出率都上升。論文觀察到，較弱的預測器常常太晚發出警告。', enter: function () { view(2); } }
  ]);
});
