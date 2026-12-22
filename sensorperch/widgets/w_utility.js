/* utility: how one viewpoint gets a score (W6). Steps 1-2 object-coupled (ask a VLM, scores 0.8/0.2/0.6/0.2 示意),
 * steps 3-5 policy-coupled: U = max over training embeddings of cos(e_o, e). Embeddings drawn as 2-D unit arrows
 * (示意; real DINOv2 vectors are high-dimensional): training angles 29/35/43/51° and 142/147/153/158°, candidate
 * starts at 105°. The yellow tip is draggable (pointer events → mouse and touch); it is kept on the circle. */
DD.register('utility', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FBG = '#0f141b', WOOD = '#c79a5c', BRIGHT = '#a8ecff';
  var CX = 300, CY = 250, RC = 150;
  var TRAIN = [29, 35, 43, 51, 142, 147, 153, 158], ang = 105;

  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function rad(d) { return d * Math.PI / 180; }
  function tip(d, r) { return [CX + r * Math.cos(rad(d)), CY - r * Math.sin(rad(d))]; }

  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var clipA = s('clipPath', { id: 'w6-clipA', clipPathUnits: 'userSpaceOnUse' }, defs); rect(clipA, 0, 0, 190, 150, '#fff', 'none', 0, 6);
  var clipB = s('clipPath', { id: 'w6-clipB', clipPathUnits: 'userSpaceOnUse' }, defs); rect(clipB, 0, 0, 130, 98, '#fff', 'none', 0, 5);
  var clipC = s('clipPath', { id: 'w6-clipC', clipPathUnits: 'userSpaceOnUse' }, defs); rect(clipC, 0, 0, 200, 150, '#fff', 'none', 0, 6);

  /* =========== object-coupled (steps 1-2) =========== */
  var gObj = s('g', {}, svg), gO = s('g', { transform: 'translate(0,34)' }, gObj);
  T(gO, 40, 44, '任務：鍋子會不會溢出？', 'hd', 'start');
  var gAsk = s('g', {}, gO);
  rect(gAsk, 390, 18, 330, 38, '#1c2330', C.teal, 1.5, 12);
  s('path', { d: 'M440,56 L432,72 L458,56', fill: '#1c2330', stroke: C.teal, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gAsk);
  DD.line(gAsk, 441, 55.5, 457, 55.5, '#1c2330', 3);
  T(gAsk, 555, 43, '哪一張最能看出鍋子的狀態？', 'lab', 'middle');
  tint(T(gAsk, 732, 43, '問視覺語言模型', 'sm', 'start'), C.teal);

  function frameA(i) {
    var x = 40 + i * 215, y = 86, g = s('g', { transform: 'translate(' + x + ',' + y + ')' }, gO);
    var inner = s('g', { 'clip-path': 'url(#w6-clipA)' }, g);
    rect(inner, 0, 0, 190, 150, FBG);
    if (i === 0) {          /* from above: rim and water surface clearly visible */
      rect(inner, 0, 0, 190, 150, '#262d36');
      rect(inner, 26, 69, 22, 12, '#4a5563', C.soft, 1.4, 3); rect(inner, 142, 69, 22, 12, '#4a5563', C.soft, 1.4, 3);
      s('circle', { cx: 95, cy: 75, r: 54, fill: '#3b4552', stroke: C.soft, 'stroke-width': 4 }, inner);
      s('circle', { cx: 95, cy: 75, r: 45, fill: 'rgba(88,196,221,0.45)' }, inner);
      [[60, 52, 5], [72, 40, 4], [128, 60, 5], [118, 108, 4], [70, 104, 5], [133, 88, 3.5], [56, 82, 4], [96, 33, 4], [104, 117, 3.5]].forEach(function (b) {
        s('circle', { cx: b[0], cy: b[1], r: b[2], fill: 'none', stroke: '#e6edf3', 'stroke-width': 1.5, opacity: 0.85 }, inner);
      });
    } else if (i === 1) {   /* from the side: only the body */
      rect(inner, 0, 0, 190, 112, '#1f2630');
      rect(inner, 0, 112, 190, 38, '#3a414b');
      rect(inner, 58, 104, 74, 8, '#15191f');
      rect(inner, 50, 50, 90, 56, '#3b4552', C.soft, 2, 5);
      DD.line(inner, 46, 50, 144, 50, C.soft, 3);
      rect(inner, 32, 60, 18, 7, '#4a5563', C.soft, 1.3, 3); rect(inner, 140, 60, 18, 7, '#4a5563', C.soft, 1.3, 3);
    } else if (i === 2) {   /* far away: whole kitchen, tiny pot */
      rect(inner, 0, 0, 190, 150, '#1f2630');
      rect(inner, 14, 14, 48, 34, '#2c2924', 'rgba(255,166,87,0.7)', 1.2, 2); rect(inner, 66, 14, 48, 34, '#2c2924', 'rgba(255,166,87,0.7)', 1.2, 2);
      rect(inner, 132, 20, 40, 30, 'rgba(88,196,221,0.2)', C.soft, 1.2, 1);
      rect(inner, 0, 92, 190, 5, '#565d67'); rect(inner, 0, 97, 190, 53, '#222831');
      rect(inner, 0, 130, 190, 20, '#181d24');
      rect(inner, 92, 82, 16, 10, '#3b4552', C.soft, 1.2, 2);
    } else {                /* oblique, half hidden behind a cabinet */
      rect(inner, 0, 0, 190, 150, '#262d36');
      s('path', { d: 'M48,66 L48,118 Q100,136 152,118 L152,66', fill: '#3b4552', stroke: C.soft, 'stroke-width': 2 }, inner);
      s('ellipse', { cx: 100, cy: 66, rx: 52, ry: 17, fill: 'rgba(88,196,221,0.45)', stroke: C.soft, 'stroke-width': 3.5 }, inner);
      rect(inner, -4, -4, 102, 158, '#2c2924', 'rgba(255,166,87,0.8)', 1.6, 2);
      DD.line(inner, 84, 70, 84, 86, C.soft, 2.5);
    }
    var frame = rect(g, 0, 0, 190, 150, 'none', C.line, 1.5, 6);
    var caps = [['從正上方', '鍋緣清楚'], ['從側面', '只看到鍋身'], ['離太遠', '鍋子很小'], ['被吊櫃擋住', '只看到一半']][i];
    T(g, 95, 176, caps[0], 'lab', 'middle');
    T(g, 95, 196, caps[1], 'sm', 'middle');
    var sc = tint(T(g, 95, 240, ['0.8', '0.2', '0.6', '0.2'][i], 'big', 'middle'), i === 0 ? C.green : C.ink);
    return { g: g, frame: frame, sc: sc };
  }
  var FA = [0, 1, 2, 3].map(frameA);
  var gWin = s('g', {}, gO);
  tint(T(gWin, 135, 362, '最高分', 'hd', 'middle'), C.green);
  var tScoreNote = T(gObj, 450, 426, '模型評估每張畫面：最能看清鍋緣的分數最高', 'sm', 'middle');
  var tScoreFake = T(gObj, 860, 426, '分數為示意', 'sm', 'end');
  T(gObj, 860, 446, '畫面為示意', 'sm', 'end');

  /* =========== policy-coupled (step 3) =========== */
  var gPol = s('g', {}, svg);
  T(gPol, 30, 40, '訓練畫面：策略學會動作時看到的', 'hd', 'start');
  function station(parent, p) {
    var g = s('g', { transform: 'translate(' + p[0] + ',' + p[1] + ') rotate(' + p[2] + ') scale(' + p[3] + ')' }, parent);
    rect(g, -120, 4, 240, 120, '#2a313b');
    s('polygon', { points: '-46,30 46,30 36,-4 -36,-4', fill: WOOD, stroke: '#e3b877', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, g);
    rect(g, -22, 4, 34, 12, C.orange, 'none', 0, 6);
    s('circle', { cx: 20, cy: 12, r: 5, fill: C.orange }, g);
    DD.line(g, 40, -60, 18, -14, '#9fb3c8', 9);
    DD.line(g, 18, -14, 8, -4, '#9fb3c8', 3); DD.line(g, 18, -14, 26, -2, '#9fb3c8', 3);
    return g;
  }
  var TRP = [[65, 54, -3, 0.82], [62, 50, 2, 0.86], [69, 56, 0, 0.8], [60, 52, -6, 0.84], [66, 49, 4, 0.88], [63, 57, -1, 0.78]];
  var FB = TRP.map(function (p, i) {
    var g = s('g', { transform: 'translate(' + (30 + i * 142) + ',56)' }, gPol), inner = s('g', { 'clip-path': 'url(#w6-clipB)' }, g);
    rect(inner, 0, 0, 130, 98, FBG);
    station(inner, p);
    rect(g, 0, 0, 130, 98, 'none', C.blue, 1.5, 5);
    return g;
  });
  var gCand = s('g', {}, gPol);
  (function () {
    var g = s('g', { transform: 'translate(560,218)' }, gCand), inner = s('g', { 'clip-path': 'url(#w6-clipC)' }, g);
    rect(inner, 0, 0, 200, 150, FBG);
    station(inner, [128, 98, 24, 1.15]);
    rect(g, 0, 0, 200, 150, 'none', C.yellow, 2, 6);
    tint(T(gCand, 660, 394, '候選畫面', 'hd', 'middle'), C.yellow);
    T(gCand, 660, 414, '（換了一個角度）', 'sm', 'middle');
  })();
  var gQ = s('g', {}, gPol);
  DD.arrow(svg, gQ, 660, 160, 660, 210, C.soft, 2);
  T(gQ, 672, 192, '像不像？', 'lab', 'start');
  var gCrit = s('g', {}, gPol);
  function crossIcon(x, y) { DD.line(gCrit, x - 7, y - 7, x + 7, y + 7, C.red, 3); DD.line(gCrit, x + 7, y - 7, x - 7, y + 7, C.red, 3); }
  function checkIcon(x, y) { s('path', { d: 'M' + (x - 8) + ',' + y + ' l6,7 l11,-14', fill: 'none', stroke: C.green, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gCrit); }
  crossIcon(60, 252); T(gCrit, 80, 258, '不是找「看得最清楚」', 'lab', 'start');
  checkIcon(60, 300); T(gCrit, 80, 306, '而是找「最像訓練時看到的畫面」', 'lab', 'start');
  T(gCrit, 80, 334, '換個角度，策略就可能失靈', 'sm', 'start');
  T(gPol, 30, 446, '畫面為示意', 'sm', 'start');

  /* =========== embeddings (steps 4-5) =========== */
  var gEmb = s('g', {}, svg);
  DD.line(gEmb, 30, 30, 58, 30, C.yellow, 3); T(gEmb, 66, 35, '候選畫面（拖動黃色箭頭的尖端）', 'sm', 'start');
  DD.line(gEmb, 30, 52, 58, 52, C.blue, 3); T(gEmb, 66, 57, '訓練畫面', 'sm', 'start');
  T(gEmb, 30, 80, '以下用 8 個假設向量示意，一張畫面對應一支箭頭', 'sm', 'start');
  s('circle', { cx: CX, cy: CY, r: RC, fill: 'none', stroke: C.line, 'stroke-width': 1.5 }, gEmb);
  DD.line(gEmb, CX - RC - 12, CY, CX + RC + 12, CY, C.line, 1);
  DD.line(gEmb, CX, CY - RC - 12, CX, CY + RC + 12, C.line, 1);
  var gArc = s('g', {}, gEmb);
  var arcPath = s('path', { d: '', fill: 'rgba(230,237,243,0.10)', stroke: C.ink, 'stroke-width': 1.5 }, gArc);
  var arcLab = T(gArc, 0, 0, '夾角', 'sm', 'middle');
  var trainEls = TRAIN.map(function (d, i) {
    var p = tip(d, RC), q = tip(d, RC + 22);
    var l = DD.arrow(svg, gEmb, CX, CY, p[0], p[1], C.blue, 2.2);
    var t = tint(T(gEmb, q[0], q[1] + 4.5, String(i + 1), 'tk', 'middle'), C.blue);
    return { l: l, t: t };
  });
  var yl = DD.arrow(svg, gEmb, CX, CY, CX, CY - RC, C.yellow, 3.2);
  var handle = s('g', {}, gEmb);
  s('circle', { cx: 0, cy: 0, r: 24, fill: 'rgba(244,211,69,0.001)' }, handle);
  s('circle', { cx: 0, cy: 0, r: 13, fill: 'rgba(244,211,69,0.15)', stroke: C.yellow, 'stroke-width': 2 }, handle);
  s('circle', { cx: CX, cy: CY, r: 4, fill: C.ink }, gEmb);
  T(gEmb, 30, 446, '真實向量維度很高；這裡用假設的 2 維向量示意', 'sm', 'start');

  /* right panel: cos to each training arrow */
  var BX0 = 720, BW = 108, RY = 108;
  var tPanel = T(gEmb, 530, 70, '和每張訓練畫面的 cos', 'hd', 'start');
  void tPanel;
  DD.line(gEmb, BX0, RY - 18, BX0, RY + 8 * 32 - 10, C.mute, 1.2);
  T(gEmb, BX0 - BW, RY + 8 * 32 + 8, '−1', 'tk', 'middle'); T(gEmb, BX0, RY + 8 * 32 + 8, '0', 'tk', 'middle'); T(gEmb, BX0 + BW, RY + 8 * 32 + 8, '1', 'tk', 'middle');
  var rows = TRAIN.map(function (d, i) {
    var y = RY + i * 32, g = s('g', {}, gEmb);
    var hi = rect(g, 524, y - 15, 368, 28, '#12384a', 'none', 0, 6);
    var lab = T(g, 534, y + 5, '訓練 ' + (i + 1), 'lab', 'start');
    var bar = rect(g, BX0, y - 7, 1, 14, C.blue, 'none', 0, 2);
    var num = T(g, 888, y + 5, '', 'num', 'end');
    return { hi: hi, lab: lab, bar: bar, num: num };
  });
  var gForm = s('g', {}, gEmb);
  (function () {
    var t = T(gForm, 530, 410, 'U = max', 'lab', 'start');
    var sub = s('tspan', { dy: 6, 'font-size': 11 }, t); sub.textContent = 'e∈該任務訓練畫面';
    var rest = s('tspan', { dy: -6 }, t); rest.textContent = ' cos(e';
    var sub2 = s('tspan', { dy: 6, 'font-size': 11 }, t); sub2.textContent = '候選';
    var rest2 = s('tspan', { dy: -6 }, t); rest2.textContent = ', e)';
  })();
  var tU = tint(T(gForm, 530, 448, '', 'big', 'start'), C.yellow);
  T(gForm, 676, 446, '取最大值，不是平均', 'sm', 'start');

  var mode5 = false;
  function cosOf(d) { return Math.cos(rad(ang - d)); }
  function render() {
    var p = tip(ang, RC), best = 0, cs = TRAIN.map(cosOf);
    cs.forEach(function (c, i) { if (c > cs[best]) best = i; });
    yl.setAttribute('x2', p[0].toFixed(1)); yl.setAttribute('y2', p[1].toFixed(1));
    handle.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')');
    rows.forEach(function (r, i) {
      var c = cs[i], w = Math.abs(c) * BW;
      r.bar.setAttribute('x', (c >= 0 ? BX0 : BX0 - w).toFixed(1)); r.bar.setAttribute('width', Math.max(1, w).toFixed(1));
      r.bar.setAttribute('fill', i === best ? BRIGHT : (c >= 0 ? C.blue : C.dim));
      r.num.textContent = (c < 0 ? '−' : '') + Math.abs(c).toFixed(2);
      show(r.hi, i === best);
      tint(r.lab, i === best ? C.ink : C.mute);
    });
    trainEls.forEach(function (e, i) {
      var on = mode5 && i === best;
      e.l.setAttribute('stroke', on ? BRIGHT : C.blue); e.l.setAttribute('stroke-width', on ? 4 : 2.2);
      tint(e.t, on ? BRIGHT : C.blue);
    });
    tU.textContent = 'U = ' + cs[best].toFixed(2);
    /* angle arc between the yellow arrow and the closest training arrow */
    var a0 = ang, a1 = TRAIN[best], dlt = ((a1 - a0 + 540) % 360) - 180, ar = 56;
    var s0 = tip(a0, ar), s1 = tip(a0 + dlt, ar);
    arcPath.setAttribute('d', 'M' + CX + ',' + CY + ' L' + s0[0].toFixed(1) + ',' + s0[1].toFixed(1) + ' A' + ar + ',' + ar + ' 0 0 ' + (dlt > 0 ? 0 : 1) + ' ' + s1[0].toFixed(1) + ',' + s1[1].toFixed(1) + ' Z');
    var m = tip(a0 + dlt / 2, ar + 22);
    arcLab.setAttribute('x', m[0].toFixed(1)); arcLab.setAttribute('y', (m[1] + 4).toFixed(1));
    show(arcLab, Math.abs(dlt) > 14);
  }
  st.drag(handle, function (x, y) {
    ang = Math.atan2(CY - y, x - CX) * 180 / Math.PI;
    render();
  });

  /* =========== steps =========== */
  var choice = st.choice({ items: [{ label: '看物體狀態', value: 0 }, { label: '配合策略', value: 2 }], onpick: function (v) { stepper.go(v); } });
  var stepper = null;
  function base(k) {
    choice.pick(k < 2 ? 0 : 1, true);
    show(gObj, k < 2); op(gObj, 1);
    FA.forEach(function (f) { op(f.g, 1); show(f.sc, k === 1); op(f.sc, 1); f.frame.setAttribute('stroke', k === 1 && f === FA[0] ? C.green : C.line); f.frame.setAttribute('stroke-width', k === 1 && f === FA[0] ? 3.5 : 1.5); });
    show(gWin, k === 1); op(gWin, 1); show(tScoreNote, k === 1); show(tScoreFake, k === 1); op(tScoreNote, 1); op(tScoreFake, 1);
    op(gAsk, 1);
    show(gPol, k === 2); op(gPol, 1);
    FB.forEach(function (f) { op(f, 1); }); [gCand, gQ, gCrit].forEach(function (g) { op(g, 1); });
    show(gEmb, k >= 3); op(gEmb, 1);
    show(gForm, k === 4); op(gForm, 1);
    show(gArc, k === 4); op(gArc, 1);
    mode5 = k === 4;
    render();
  }
  stepper = st.stepper([
    { say: '第一種任務是「盯著某個東西」，例如鍋子會不會溢出。這時把候選畫面拿去給視覺語言模型評估：哪一張最能看出鍋子的狀態？', enter: function () {
      base(0);
      FA.forEach(function (f) { op(f.g, 0); }); op(gAsk, 0);
      st.anim(1800, function (t) { FA.forEach(function (f, i) { op(f.g, seg(t, i * 0.15, i * 0.15 + 0.3)); }); op(gAsk, seg(t, 0.6, 0.9)); });
    } },
    { say: '論文用視覺語言模型評估哪張候選畫面最能看出物體狀態，作法參考 Ning 等人（2025）。四張圖和分數是本站示意；每次比幾張、怎麼換成分數，論文沒有交代。', enter: function () {
      base(1);
      FA.forEach(function (f) { op(f.sc, 0); }); op(gWin, 0); op(tScoreNote, 0); op(tScoreFake, 0);
      st.anim(1800, function (t) { FA.forEach(function (f, i) { op(f.sc, seg(t, i * 0.12, i * 0.12 + 0.25)); }); op(tScoreNote, seg(t, 0.3, 0.6)); op(tScoreFake, seg(t, 0.3, 0.6)); op(gWin, seg(t, 0.65, 0.95)); });
    } },
    { say: '第二種任務是「給訓練好的策略用」。策略是在某些相機角度下學會的，換個角度就可能失靈。所以要找的不是「看得最清楚」，而是「最像訓練時看到的畫面」。', enter: function () {
      base(2);
      FB.forEach(function (f) { op(f, 0); }); [gCand, gQ, gCrit].forEach(function (g) { op(g, 0); });
      st.anim(2600, function (t) {
        FB.forEach(function (f, i) { op(f, seg(t, i * 0.06, i * 0.06 + 0.2)); });
        op(gQ, seg(t, 0.4, 0.55)); op(gCand, seg(t, 0.45, 0.65)); op(gCrit, seg(t, 0.7, 0.95));
      });
    } },
    { say: '怎麼算「像」？把每張畫面丟進 DINOv2，變成一個很長的向量。向量之間的夾角越小越像，用 cos 夾角衡量。這裡把向量畫成平面上的箭頭；你可以拖動黃色箭頭（候選畫面）。', enter: function () {
      base(3);
      op(gEmb, 0);
      st.anim(900, function (t) { op(gEmb, t); });
    } },
    { say: '分數是「和這個任務的所有訓練（微調）畫面比，最像的那一張」的 cos 值，取最大值，不是平均。所以只要跟其中一張訓練畫面很像就夠了。三輪抽樣後，分數最高的位置就是要吸感測器的地方。', enter: function () {
      base(4);
      op(gForm, 0); op(gArc, 0);
      st.anim(1200, function (t) { op(gArc, seg(t, 0, 0.5)); op(gForm, seg(t, 0.3, 1)); });
    } }
  ]);
});
