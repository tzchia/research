/* avg: 示範有兩種走法時，直接回歸會學到兩者的平均，撞上障礙物。 */
DD.register('avg', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var S = [120, 230], G = [780, 230], OB = [450, 230], R = 70, UP = [450, 40], LO = [450, 420];

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function op(el, v) { if (v < 0.03) el.setAttribute('display', 'none'); else { el.removeAttribute('display'); el.setAttribute('opacity', v.toFixed(3)); } }
  function tint(el, col) { el.style.fill = col; return el; }
  /* the part 0..t of the quadratic Bézier S → control c → G (de Casteljau split) */
  function quadD(c, t) {
    var ax = DD.lerp(S[0], c[0], t), ay = DD.lerp(S[1], c[1], t), bx = DD.lerp(c[0], G[0], t), by = DD.lerp(c[1], G[1], t);
    return 'M' + S[0] + ',' + S[1] + ' Q' + ax.toFixed(1) + ',' + ay.toFixed(1) + ' ' + DD.lerp(ax, bx, t).toFixed(1) + ',' + DD.lerp(ay, by, t).toFixed(1);
  }
  function route(parent, col, w) { return s('path', { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }, parent); }
  function draw(el, c, t) { if (t < 0.01) el.setAttribute('display', 'none'); else { el.removeAttribute('display'); el.setAttribute('d', quadD(c, t)); } }

  /* ---------- scene ---------- */
  var gOb = s('g', {}, svg);
  var ob = s('circle', { cx: OB[0], cy: OB[1], r: R, fill: '#0d1117', stroke: C.line, 'stroke-width': 2.5 }, gOb);
  T(gOb, OB[0], 201, '障礙物', 'lab', 'middle');

  /* six demonstrations: upper and lower alternate, small seeded changes of the control point */
  var r = rng(20261208), demos = [], gDemo = s('g', {}, svg), i;
  for (i = 0; i < 6; i++) (function (i) {
    var up = i % 2 === 0, k = Math.floor(i / 2) - 1;          /* k = −1, 0, 1 */
    var c = [450 + (r() * 90 - 45), (up ? UP[1] : LO[1]) + k * 22 + (r() * 8 - 4)];
    demos.push({ c: c, el: route(gDemo, C.green, 2.4) });
  })(i);
  var demoLab = tint(T(svg, 236, 140, '示範', 'hd', 'end'), C.green);

  var gY = s('g', {}, svg);
  var yB = route(gY, C.yellow, 4), yA = route(gY, C.yellow, 4);
  var gX = s('g', {}, svg), XX = OB[0] - R, XS = 11;
  DD.line(gX, XX - XS, 230 - XS, XX + XS, 230 + XS, C.red, 4.5);
  DD.line(gX, XX - XS, 230 + XS, XX + XS, 230 - XS, C.red, 4.5);
  var regLab = tint(T(svg, 262, 256, '回歸的輸出（示意）', 'lab', 'middle'), C.yellow);
  var cntLab = tint(T(svg, 64, 46, '', 'hd'), C.yellow);

  s('circle', { cx: S[0], cy: S[1], r: 7, fill: C.soft, stroke: '#0d1117', 'stroke-width': 2 }, svg);
  T(svg, S[0] - 14, S[1] + 5, '起點', 'lab', 'end');
  s('circle', { cx: G[0], cy: G[1], r: 11, fill: 'none', stroke: C.green, 'stroke-width': 2 }, svg);
  s('circle', { cx: G[0], cy: G[1], r: 5.5, fill: C.green }, svg);
  tint(T(svg, G[0] + 18, G[1] + 5, '目標', 'lab'), C.green);

  /* ---------- step 3: which route each press of the button gives ---------- */
  var SEQ = (function () {
    var seed = 7, q, a, k;
    for (;;) {                                                  /* first seed whose first two presses visit both routes, lower first */
      q = rng(seed); a = [];
      for (k = 0; k < 400; k++) a.push(q() < 0.5 ? 'up' : 'lo');
      if (a[0] === 'lo' && a[1] === 'up') return a;             /* the picture starts on the upper route, so the first press should change it */
      seed++;
    }
  })();
  var nUp = 0, nLo = 0, press = 0, cancelDraw = null, btn = null;
  function counter() { cntLab.textContent = '上繞 ' + nUp + ' 次　下繞 ' + nLo + ' 次'; }
  function sample(which) {
    if (which === 'up') nUp++; else nLo++;
    counter();
    if (cancelDraw) cancelDraw();
    var c = which === 'up' ? UP : LO;
    yA.setAttribute('opacity', 1);
    cancelDraw = st.anim(550, function (t) { draw(yA, c, Math.max(t, 0.011)); });
  }

  /* ---------- steps ---------- */
  function base(o) {
    if (cancelDraw) { cancelDraw(); cancelDraw = null; }
    demos.forEach(function (d) { draw(d.el, d.c, 1); d.el.setAttribute('opacity', o.dim ? 0.3 : 0.95); });
    demoLab.setAttribute('opacity', o.dim ? 0.55 : 1);
    ob.setAttribute('stroke', C.line);
    op(gX, 0); op(regLab, 0); op(cntLab, o.count ? 1 : 0); op(yB, 0); op(yA, 0);
    if (btn) btn.style.display = o.count ? '' : 'none';
  }
  st.stepper([
    { say: '示範裡，有人從障礙物上面繞，有人從下面繞。兩種都對。', enter: function () {
      base({});
      st.anim(2400, function (t) { demos.forEach(function (d, k) { draw(d.el, d.c, seg(t, k / 6, (k + 1) / 6)); }); });
    } },
    { say: '同樣的觀測有兩種示範時，用平方誤差訓練的回歸會學到它們的平均。上繞和下繞的平均，是正中間那條直線。', enter: function () {
      base({ dim: true });
      st.anim(2800, function (t) {
        var cy = DD.lerp(UP[1], 230, seg(t, 0.3, 0.82)), hit = seg(cy, 90, 135);
        op(yA, 1); draw(yA, [450, cy], Math.max(seg(t, 0, 0.25), 0.011));
        ob.setAttribute('stroke', hit > 0.5 ? C.red : C.line);
        op(gX, seg(t, 0.82, 0.92)); op(regLab, seg(t, 0.88, 1));
      });
    } },
    { say: '要避開這個坑，policy 不能把不同做法混成一個。最直接的辦法是讓輸出帶隨機性，每次只挑其中一種。', enter: function () {
      base({ dim: true, count: true });
      nUp = 0; nLo = 0; press = 0;
      sample('up');
    } },
    { say: 'Diffusion 和 flow matching 靠取樣挑一種。ACT 走另一條路：訓練時用隱變數分開不同做法，執行時只給一個固定答案。', enter: function () {
      base({ dim: true });
      draw(yA, UP, 1); draw(yB, LO, 1); op(yA, 0); op(yB, 0);
      st.anim(700, function (t) { op(yA, 0.7 * t); op(yB, 0.7 * t); });
    } }
  ]);
  btn = st.button('再抽一次', function () { sample(SEQ[press++ % SEQ.length]); });
  btn.style.display = 'none';
});
