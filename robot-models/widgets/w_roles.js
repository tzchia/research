/* roles: 一台機器人裡的幾個 model 各做什麼。Policy 是其中一個職位。 */
DD.register('roles', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text, FILL = '#10151c';
  var defs = svg.querySelector('defs') || s('defs', {}, svg), mk = 0;

  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function op(el, v) { if (v < 0.03) el.setAttribute('display', 'none'); else { el.removeAttribute('display'); el.setAttribute('opacity', v.toFixed(3)); } }
  function tint(el, col) { el.style.fill = col; return el; }
  function rgb(hex) { return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; }
  function hx(v) { return ('0' + Math.round(v).toString(16)).slice(-2); }
  function mix(a, b, t) { var p = rgb(a), q = rgb(b); return '#' + hx(DD.lerp(p[0], q[0], t)) + hx(DD.lerp(p[1], q[1], t)) + hx(DD.lerp(p[2], q[2], t)); }
  function head(color) {
    var id = 'roles-ah-' + (++mk), m = s('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    s('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }, m);
    return 'url(#' + id + ')';
  }
  /* polyline through pts, drawn up to fraction t of its length */
  function polyD(pts, t) {
    var L = [], tot = 0, i, dx, dy, rem, k, d = 'M' + pts[0][0] + ',' + pts[0][1];
    for (i = 1; i < pts.length; i++) { dx = pts[i][0] - pts[i - 1][0]; dy = pts[i][1] - pts[i - 1][1]; L.push(Math.sqrt(dx * dx + dy * dy)); tot += L[i - 1]; }
    rem = tot * t;
    for (i = 1; i < pts.length; i++) {
      if (rem >= L[i - 1] - 0.01) { d += ' L' + pts[i][0] + ',' + pts[i][1]; rem -= L[i - 1]; }
      else { k = rem / L[i - 1]; d += ' L' + DD.lerp(pts[i - 1][0], pts[i][0], k).toFixed(1) + ',' + DD.lerp(pts[i - 1][1], pts[i][1], k).toFixed(1); break; }
    }
    return d;
  }
  function flow(parent, pts, color, w, dash) {
    var a = { d: polyD(pts, 1), fill: 'none', stroke: color, 'stroke-width': w || 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'marker-end': head(color) };
    if (dash) a['stroke-dasharray'] = dash;
    var p = s('path', a, parent);
    return { el: p, grow: function (t) { if (t < 0.03) p.setAttribute('display', 'none'); else { p.removeAttribute('display'); p.setAttribute('d', polyD(pts, t)); } } };
  }
  function box(parent, x0, y0, x1, y1, stroke, fill, rx, dash) {
    var a = { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: rx == null ? 10 : rx, fill: fill || FILL, stroke: stroke, 'stroke-width': 2 };
    if (dash) a['stroke-dasharray'] = dash;
    return s('rect', a, parent);
  }

  /* ---------- geometry ---------- */
  var LX = 96, RX = 664, TY = 94, BY = 398;
  var gLoop = s('g', {}, svg), gDot = s('g', {}, svg), gBox = s('g', {}, svg);

  /* the loop itself */
  flow(gLoop, [[255, BY], [LX, BY], [LX, 276]], C.mute);                 /* world → sensor */
  flow(gLoop, [[LX, 236], [LX, 120]], C.blue);                           /* sensor → observation */
  flow(gLoop, [[152, TY], [398, TY]], C.blue);                           /* observation → decision (runs under the perception box) */
  flow(gLoop, [[552, TY], [604, TY]], C.yellow);                         /* decision → action */
  flow(gLoop, [[RX, 116], [RX, BY], [509, BY]], C.yellow);               /* action → world */
  var dot = s('circle', { r: 6.5, fill: C.blue, stroke: '#0d1117', 'stroke-width': 1.5 }, gDot);

  box(gBox, 255, 372, 505, 424, C.soft);
  T(gBox, 380, 403, '世界（鍋、食材、手臂）', 'hd', 'middle');
  box(gBox, 50, 236, 142, 272, C.mute, FILL, 8);
  T(gBox, LX, 259, '感測器', 'lab', 'middle');
  box(gBox, 40, 72, 152, 116, C.blue, mix(FILL, C.blue, 0.14), 22);
  tint(T(gBox, LX, 99, '觀測 o', 'hd', 'middle'), C.blue);
  box(gBox, 608, 72, 720, 116, C.yellow, mix(FILL, C.yellow, 0.14), 22);
  tint(T(gBox, RX, 99, '動作 a', 'hd', 'middle'), C.yellow);

  /* decision box: neutral 「？」 in step 1, yellow Policy from step 2 */
  var dec = box(gBox, 402, 62, 552, 126, C.mute);
  var qm = T(gBox, 477, 103, '？', 'big', 'middle');
  var gPol = s('g', {}, gBox);
  tint(T(gPol, 477, 90, 'Policy', 'hd', 'middle'), C.yellow);
  (function () {
    var t = s('text', { x: 477, y: 112, 'class': 'lab', 'text-anchor': 'middle' }, gPol);
    s('tspan', {}, t).textContent = 'o'; t.lastChild.style.fill = C.blue;
    s('tspan', {}, t).textContent = ' → '; t.lastChild.style.fill = C.mute;
    s('tspan', {}, t).textContent = 'a'; t.lastChild.style.fill = C.yellow;
  })();

  /* step 3: perception, on the path between observation and policy */
  var gPerc = s('g', {}, gBox);
  box(gPerc, 207, 62, 347, 126, C.blue, mix(FILL, C.blue, 0.14));
  flow(gPerc, [[190, TY], [203, TY]], C.blue);                           /* arrowhead only: the line under it is the long observation arrow */
  tint(T(gPerc, 277, 90, '感知模型', 'hd', 'middle'), C.blue);
  T(gPerc, 277, 112, '偵測・分割・位姿', 'sm', 'middle');

  /* step 4: world model inside the loop */
  var gWm = s('g', {}, svg);
  var wmO = flow(gWm, [[128, 119], [282, 221]], C.blue, 1.8);
  var wmA = flow(gWm, [[632, 119], [478, 221]], C.yellow, 1.8);
  var wmOl = tint(T(gWm, 218, 166, 'o', 'lab', 'middle'), C.blue);
  var wmAl = tint(T(gWm, 542, 166, 'a', 'lab', 'middle'), C.yellow);
  var gWmBox = s('g', {}, gWm);
  box(gWmBox, 285, 204, 475, 260, C.purple, mix(FILL, C.purple, 0.12), 10, '7 5');
  tint(T(gWmBox, 380, 237, 'World model', 'hd', 'middle'), C.purple);
  var wmOut = flow(gWm, [[380, 262], [380, 300]], C.purple, 1.8);
  var gWmPred = s('g', {}, gWm);
  box(gWmPred, 286, 304, 474, 340, C.purple, mix(FILL, C.purple, 0.10), 18, '5 4');
  tint(T(gWmPred, 380, 327, '預測的下一個觀測 o′', 'lab', 'middle'), C.purple);

  /* step 5: scoring model on the right, fed by the observation */
  var gSc = s('g', {}, svg);
  var scFeed = flow(gSc, [[LX, 72], [LX, 18], [800, 18], [800, 199]], C.blue, 1.8);
  var gScBox = s('g', {}, gSc);
  box(gScBox, 725, 202, 875, 262, C.teal, mix(FILL, C.teal, 0.14));
  tint(T(gScBox, 800, 228, '評分模型', 'hd', 'middle'), C.teal);
  T(gScBox, 800, 250, 'value・成功判定', 'sm', 'middle');

  /* step 6: one network, two jobs */
  var gVla = s('g', {}, svg);
  s('rect', { x: 195, y: 50, width: 369, height: 88, rx: 16, fill: 'none', stroke: C.ink, 'stroke-width': 2.2 }, gVla);
  T(gVla, 203, 42, 'VLA', 'hd');

  /* ---------- the travelling dot ---------- */
  var PER = [[277, TY], [RX, TY], [RX, BY], [LX, BY], [LX, TY], [277, TY]], PLEN = 2 * (RX - LX) + 2 * (BY - TY);
  function dotAt(u) {     /* u in 0..1 round the loop, starting on the observation arrow */
    var rem = u * PLEN, i, dx, dy, L, k, x, y;
    for (i = 1; i < PER.length; i++) {
      dx = PER[i][0] - PER[i - 1][0]; dy = PER[i][1] - PER[i - 1][1]; L = Math.abs(dx) + Math.abs(dy);
      if (rem <= L || i === PER.length - 1) { k = Math.min(1, rem / L); x = PER[i - 1][0] + dx * k; y = PER[i - 1][1] + dy * k; break; }
      rem -= L;
    }
    DD.set(dot, { cx: x.toFixed(1), cy: y.toFixed(1) });
    /* blue while it is an observation, yellow while it is an action, grey while it is the world changing */
    var col = C.mute;
    if (x <= LX + 1 && y < 254) col = C.blue;
    else if (y <= TY + 1 && x < 477) col = C.blue;
    else if (y <= TY + 1 || (x >= RX - 1) || (y >= BY - 1 && x > 505)) col = C.yellow;
    dot.setAttribute('fill', col);
  }

  /* ---------- state → picture ---------- */
  function render(a) {
    dec.setAttribute('stroke', mix(C.mute, C.yellow, a.pol));
    dec.setAttribute('fill', mix(FILL, mix(FILL, C.yellow, 0.14), a.pol));
    op(qm, 1 - seg(a.pol, 0, 0.5)); op(gPol, seg(a.pol, 0.4, 1));
    op(gPerc, a.perc);
    op(gWm, a.wm > 0 ? 1 : 0);
    op(gWmBox, seg(a.wm, 0, 0.25));
    wmO.grow(seg(a.wm, 0.2, 0.6)); wmA.grow(seg(a.wm, 0.2, 0.6));
    op(wmOl, seg(a.wm, 0.35, 0.6)); op(wmAl, seg(a.wm, 0.35, 0.6));
    wmOut.grow(seg(a.wm, 0.62, 0.82)); op(gWmPred, seg(a.wm, 0.78, 1));
    op(gSc, a.sc > 0 ? 1 : 0);
    op(gScBox, seg(a.sc, 0, 0.3)); scFeed.grow(seg(a.sc, 0.2, 1));
    op(gVla, a.vla);
  }
  var KEYS = ['pol', 'perc', 'wm', 'sc', 'vla'], DUR = [700, 700, 1800, 1600, 800];
  function enter(i) {       /* i = 0..5; element k (0-based in KEYS) belongs to step k + 1 */
    var a = {}, k;
    for (k = 0; k < KEYS.length; k++) a[KEYS[k]] = k + 1 < i ? 1 : 0;
    op(gDot, i === 0 ? 1 : 0);
    if (i === 0) { render(a); st.loop(function (sec) { dotAt((sec / 7.5) % 1); }); return; }
    st.anim(DUR[i - 1], function (t) { a[KEYS[i - 1]] = t; render(a); });
  }

  st.stepper([
    { say: '機器人每一刻都在繞這個圈：看到觀測，決定動作，世界改變，再看一次。', enter: function () { enter(0); } },
    { say: 'Policy 就是圈裡做決定的那一格：輸入觀測，輸出動作。它是職位名稱，不是某一種網路。', enter: function () { enter(1); } },
    { say: '感知模型站在 policy 前面，把影像整理成物體位置、食材狀態這類資訊。', enter: function () { enter(2); } },
    { say: 'World model 回答另一個問題：如果做這個動作，下一刻會看到什麼？', enter: function () { enter(3); } },
    { say: '評分模型判斷好壞：現在離成功多遠，這一次做成功了沒有。', enter: function () { enter(4); } },
    { say: '這些格子都叫 model。一個大網路也能身兼數職：VLA 同時做了感知和 policy。', enter: function () { enter(5); } }
  ]);
});
