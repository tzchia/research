/* dd-lib — tiny helper for the animated explainers on this page (no dependencies).
 * A widget registers itself:  DD.register('name', function (st) { ... })
 * and the page mounts it into  <div class="dd" data-dd="name"></div>.
 * `st` is a stage: st.svg (viewBox 0 0 900 H), st.say(text), plus control helpers.
 * Dynamic text always goes through textContent, never innerHTML.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var C = { bg: '#161b22', ink: '#e6edf3', soft: '#c9d1d9', mute: '#8b949e', dim: '#6e7681', line: '#30363d',
    blue: '#58c4dd', yellow: '#f4d345', green: '#83c167', red: '#fc6255', purple: '#b9a3ff', teal: '#5cd0b3', orange: '#ffa657' };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function s(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag), k;
    for (k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function set(e, attrs) { for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]); return e; }
  function text(parent, x, y, str, cls, anchor) {
    var t = s('text', { x: x, y: y, 'class': cls || 'lab' }, parent);
    if (anchor) t.setAttribute('text-anchor', anchor);
    t.textContent = str;
    return t;
  }
  function line(parent, x1, y1, x2, y2, color, w, dash) {
    var a = { x1: x1, y1: y1, x2: x2, y2: y2, stroke: color || C.mute, 'stroke-width': w || 2, 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    return s('line', a, parent);
  }
  var arrowSeq = 0;
  function arrow(svg, parent, x1, y1, x2, y2, color, w) {
    var id = 'dd-ah-' + (++arrowSeq), defs = svg.querySelector('defs') || s('defs', {}, svg);
    var m = s('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
    s('path', { d: 'M0,0 L10,5 L0,10 z', fill: color || C.mute }, m);
    var l = line(parent, x1, y1, x2, y2, color, w || 2);
    l.setAttribute('marker-end', 'url(#' + id + ')');
    return l;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* tween: fn(t in 0..1, eased). Returns a cancel function. Reduced motion → jump to the end. */
  function anim(dur, fn, done) {
    if (reduce || dur <= 0) { fn(1); if (done) done(); return function () {}; }
    var t0 = null, raf = 0, dead = false;
    function tick(now) {
      if (dead) return;
      if (t0 === null) t0 = now;
      var t = clamp((now - t0) / dur, 0, 1);
      fn(ease(t));
      if (t < 1) raf = requestAnimationFrame(tick); else if (done) done();
    }
    raf = requestAnimationFrame(tick);
    return function () { dead = true; cancelAnimationFrame(raf); };
  }
  /* loop: fn(seconds since start). Returns a stop function. Reduced motion → single call at t=0. */
  function loop(fn) {
    if (reduce) { fn(0); return function () {}; }
    var t0 = null, raf = 0, dead = false;
    function tick(now) { if (dead) return; if (t0 === null) t0 = now; fn((now - t0) / 1000); raf = requestAnimationFrame(tick); }
    raf = requestAnimationFrame(tick);
    return function () { dead = true; cancelAnimationFrame(raf); };
  }

  function Stage(root, opt) {
    opt = opt || {};
    var H = opt.h || 420, me = this;
    root.textContent = '';
    this.root = root;
    this.H = H; this.W = 900;
    this.narr = h('p', 'dd-say', root, '');
    var wrap = h('div', 'svgwrap', root);
    this.svg = s('svg', { viewBox: '0 0 900 ' + H, role: 'img' }, wrap);
    s('title', {}, this.svg).textContent = opt.title || '';
    this.bar = h('div', 'dd-bar', root);
    this.cancels = [];
    this.say = function (str) { me.narr.textContent = str; };
  }
  /* run a tween owned by this stage; starting a new step cancels the old tweens */
  Stage.prototype.anim = function (dur, fn, done) { var c = anim(dur, fn, done); this.cancels.push(c); return c; };
  Stage.prototype.loop = function (fn) { var c = loop(fn); this.cancels.push(c); return c; };
  Stage.prototype.stopAll = function () { this.cancels.forEach(function (c) { c(); }); this.cancels = []; };

  /* stepper: steps = [{say: '…', enter: function (st, i) {…}}]. Renders ‹ 1 2 3 › buttons. */
  Stage.prototype.stepper = function (steps) {
    var st = this, box = h('div', 'dd-steps', this.bar), btns = [], cur = -1;
    var prev = h('button', 'dd-btn', box, '‹ 上一步'); prev.type = 'button';
    steps.forEach(function (_, i) {
      var b = h('button', 'dd-btn dd-num', box, String(i + 1)); b.type = 'button';
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 步');
      b.addEventListener('click', function () { go(i); });
      btns.push(b);
    });
    var next = h('button', 'dd-btn dd-next', box, '下一步 ›'); next.type = 'button';
    function go(i) {
      i = clamp(i, 0, steps.length - 1);
      st.stopAll();
      cur = i;
      btns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      st.say(steps[i].say);
      steps[i].enter(st, i);
    }
    prev.addEventListener('click', function () { go(cur - 1); });
    next.addEventListener('click', function () { go(cur + 1); });
    go(0);
    return { go: go, current: function () { return cur; } };
  };
  Stage.prototype.slider = function (o) {
    var box = h('label', 'dd-slider', this.bar), cap = h('span', 'dd-cap', box, o.label);
    var inp = h('input', '', box); inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1; inp.value = o.value;
    var val = h('span', 'dd-val', box, '');
    function fire() { var v = parseFloat(inp.value); val.textContent = o.fmt ? o.fmt(v) : String(v); o.oninput(v); }
    inp.addEventListener('input', fire);
    cap.title = o.label;
    return { el: inp, set: function (v) { inp.value = v; fire(); }, get: function () { return parseFloat(inp.value); }, fire: fire };
  };
  /* exclusive choice buttons: items = [{label, value}] */
  Stage.prototype.choice = function (o) {
    var box = h('div', 'dd-choice', this.bar), btns = [];
    if (o.label) h('span', 'dd-cap', box, o.label);
    function pick(i, silent) { btns.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); if (!silent) o.onpick(o.items[i].value, i); }
    o.items.forEach(function (it, i) { var b = h('button', 'dd-btn', box, it.label); b.type = 'button'; b.addEventListener('click', function () { pick(i); }); btns.push(b); });
    pick(o.initial || 0, true);
    return { pick: pick };
  };
  Stage.prototype.button = function (label, onclick) { var b = h('button', 'dd-btn', this.bar, label); b.type = 'button'; b.addEventListener('click', onclick); return b; };
  /* make an SVG node draggable; onmove(x, y) in viewBox coordinates */
  Stage.prototype.drag = function (node, onmove) {
    var svg = this.svg, active = false;
    function pt(ev) { var r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 900, (ev.clientY - r.top) / r.height * (svg.viewBox.baseVal.height)]; }
    node.style.cursor = 'grab'; node.style.touchAction = 'none';
    node.addEventListener('pointerdown', function (ev) { active = true; node.setPointerCapture(ev.pointerId); ev.preventDefault(); });
    node.addEventListener('pointermove', function (ev) { if (!active) return; var p = pt(ev); onmove(p[0], p[1]); });
    function up() { active = false; }
    node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  };

  var reg = {};
  var DD = { C: C, s: s, h: h, set: set, text: text, line: line, arrow: arrow, lerp: lerp, ease: ease, clamp: clamp, reduce: reduce,
    register: function (name, fn) { reg[name] = fn; },
    mountAll: function () {
      Array.prototype.forEach.call(document.querySelectorAll('.dd[data-dd]'), function (root) {
        var name = root.getAttribute('data-dd');
        if (!reg[name] || root.getAttribute('data-mounted')) return;
        root.setAttribute('data-mounted', '1');
        try { reg[name](new Stage(root, { h: parseInt(root.getAttribute('data-h') || '420', 10), title: root.getAttribute('data-title') || '' })); }
        catch (e) { root.textContent = '（動畫載入失敗，請看下方文字說明）'; if (window.console) console.error('dd widget ' + name, e); }
      });
    } };
  window.DD = DD;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', DD.mountAll); else setTimeout(DD.mountAll, 0);
})();

/* ray: one camera measures direction well and distance badly; a second camera pins the distance.
 * Illustrative model (labelled 示意 in the picture): pinhole camera, f = 600 px, image noise 2 px, stereo baseline 10 cm.
 * Step 6 numbers are HumanEgo (arXiv 2605.24934), Serve Bread, 40 trials per tracker. */
DD.register('ray', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, set = DD.set, text = DD.text, line = DD.line, lerp = DD.lerp, clamp = DD.clamp;
  var F = 600, NOISE = 2, BASE = 0.10;            /* the illustrative model */
  var CX = 96, RY = 100, S = 780, XR = 884;       /* camera x, ray y, px per metre, right end of the ray */
  var EX = 3;                                     /* sideways exaggeration, stated in the picture */
  var RUY = RY + 132;                             /* ruler y */
  var BX = 128, KB = 2;                           /* panel bars: left edge, px per mm */
  var IX = 664, IY = 286, IW = 200, IH = 124, ICX = IX + IW / 2, ICY = IY + IH / 2 + 4;   /* camera-image inset */
  var z = 0.5, sc = 10, step = 0;
  var p = { cone: 0, ell: 0, st: 0, hand: 8, gph: 0, bars: 0 };
  var sScale = null;

  function show(el, on) { el.style.display = on ? '' : 'none'; }
  function X(d) { return CX + d * S; }
  function eLat(d) { return d * NOISE / F; }               /* metres */
  function eMono(d) { return d * sc / 100; }
  function eSt(d) { return d * d * NOISE / (F * BASE); }
  function mm(v) { var m = v * 1000; return (m < 9.95 ? m.toFixed(1) : String(Math.round(m))) + ' mm'; }
  function camIcon(parent, y, color) {
    var g = s('g', { transform: 'translate(' + CX + ',' + y + ')' }, parent);
    s('rect', { x: -36, y: -13, width: 24, height: 26, rx: 4, fill: color }, g);
    s('path', { d: 'M-12,-6 L0,-11 L0,11 L-12,6 Z', fill: color, opacity: 0.75 }, g);
    return g;
  }

  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  s('rect', { x: IX, y: IY, width: IW, height: IH, rx: 6 }, s('clipPath', { id: 'ray-inset-clip' }, defs));

  var gScene = s('g', {}, svg), gPanel = s('g', {}, svg), gChart = s('g', {}, svg), i;

  /* ---------- top view ---------- */
  text(gScene, 20, 24, '俯視圖（示意）', 'sm');
  var exNote = text(gScene, XR, 24, '橫向已放大 ' + EX + ' 倍', 'sm', 'end');
  line(gScene, CX, RUY, X(0.85), RUY, C.dim, 1.5);
  for (i = 0; i <= 8; i++) line(gScene, X(i / 10), RUY - (i % 5 === 0 ? 7 : 4), X(i / 10), RUY, C.dim, 1.5);
  text(gScene, CX, RUY + 20, '0', 'tk', 'middle');
  text(gScene, X(0.85) + 10, RUY + 4, '距離', 'sm');
  var drop = line(gScene, 0, RY + 12, 0, RUY, C.dim, 1, '3 4');
  var zLab = text(gScene, 0, RUY + 20, '', 'num', 'middle');

  var cone = s('polygon', { fill: C.blue, 'fill-opacity': 0.22, stroke: C.blue, 'stroke-width': 0.8, 'stroke-opacity': 0.7 }, gScene);
  var ray1b = line(gScene, 0, RY, XR, RY, C.blue, 1.5, '2 7');
  var ray1 = line(gScene, CX, RY, 0, RY, C.blue, 2.5);
  var coneLab = text(gScene, XR, RY - 14, '±2 像素', 'sm', 'end'); coneLab.style.fill = C.blue;
  var rayLab = text(gScene, 200, RY - 10, '視線', 'sm', 'middle'); rayLab.style.fill = C.blue;

  /* second camera */
  var gCam2 = s('g', {}, gScene), C2Y = RY + BASE * S;
  var ray2 = line(gCam2, CX, C2Y, 0, RY, C.green, 2.5);
  camIcon(gCam2, C2Y, C.green);
  var cam2Lab = text(gCam2, CX - 22, C2Y + 30, '第二台相機', 'sm', 'middle'); cam2Lab.style.fill = C.green;
  line(gCam2, CX - 46, RY, CX - 46, C2Y, C.mute, 1.2);
  line(gCam2, CX - 50, RY, CX - 42, RY, C.mute, 1.2); line(gCam2, CX - 50, C2Y, CX - 42, C2Y, C.mute, 1.2);
  text(gCam2, CX - 52, RY + BASE * S / 2 + 4, '10 cm', 'tk', 'end');

  /* error ellipses */
  var ellM = s('ellipse', { cy: RY, stroke: C.red, 'stroke-width': 2 }, gScene);
  var ellMLab = text(gScene, 0, RY - 38, '單眼的誤差範圍', 'sm', 'middle'); ellMLab.style.fill = C.red;
  var ellS = s('ellipse', { cx: 0, cy: 0, fill: C.green, 'fill-opacity': 0.5, stroke: C.green, 'stroke-width': 2 }, gScene);
  var ellSLab = text(gScene, 0, RY + 28, '雙眼的誤差範圍', 'sm'); ellSLab.style.fill = C.green;

  var mArr = DD.arrow(svg, gScene, 0, RY + 24, 0, RY + 24, C.red, 1.5);
  mArr.setAttribute('marker-start', mArr.getAttribute('marker-end'));
  var mArrLab = text(gScene, 0, RY + 46, '', 'num', 'middle');
  mArrLab.setAttribute('style', 'paint-order:stroke;stroke:' + C.bg + ';stroke-width:5px');

  /* ghost hands sliding along the ray (step 3) */
  var gGhost = s('g', {}, gScene);
  var ghA = s('circle', { cy: RY, r: 8, fill: 'none', stroke: C.orange, 'stroke-width': 1.5, 'stroke-dasharray': '3 3', opacity: 0.8 }, gGhost);
  var ghB = s('circle', { cy: RY, r: 8, fill: 'none', stroke: C.orange, 'stroke-width': 1.5, 'stroke-dasharray': '3 3', opacity: 0.8 }, gGhost);
  var ghM = s('circle', { cy: RY, r: 8, fill: C.orange, 'fill-opacity': 0.4, stroke: C.orange, 'stroke-width': 1.5 }, gGhost);
  var ghArr = DD.arrow(svg, gGhost, 0, RY + 26, 0, RY + 26, C.orange, 1.5);
  ghArr.setAttribute('marker-start', ghArr.getAttribute('marker-end'));

  var hand = s('circle', { cy: RY, r: 8, fill: C.orange, stroke: C.bg, 'stroke-width': 1 }, gScene);
  var handLab = text(gScene, 0, RY - 16, '手', 'lab', 'middle'); handLab.style.fill = C.orange;
  camIcon(gScene, RY, C.blue);
  var camLab = text(gScene, CX - 22, RY - 24, '相機', 'sm', 'middle'); camLab.style.fill = C.blue;

  /* ---------- what the camera sees ---------- */
  var HP = 'M-13.5,23 L-13.5,11 L-22.5,3 A3.2,3.2 0 0 1 -18,-1.6 L-13.5,2.4 L-13.5,-12 A3,3 0 0 1 -7.5,-12 L-7.5,-2 L-6.5,-2 L-6.5,-18 A3,3 0 0 1 -0.5,-18' +
    ' L-0.5,-2 L0.5,-2 L0.5,-16 A3,3 0 0 1 6.5,-16 L6.5,-2 L7.5,-2 L7.5,-9 A3,3 0 0 1 13.5,-9 L13.5,23 Z';
  s('rect', { x: IX, y: IY, width: IW, height: IH, rx: 6, fill: '#0d1117', stroke: C.line, 'stroke-width': 1.5 }, gScene);
  text(gScene, IX, IY - 8, '相機畫面', 'sm');
  var gIn = s('g', { 'clip-path': 'url(#ray-inset-clip)' }, gScene);
  function glyph(parent, attrs) { attrs.d = HP; attrs['vector-effect'] = 'non-scaling-stroke'; attrs['stroke-linejoin'] = 'round'; return s('path', attrs, parent); }
  var inHand = glyph(gIn, { fill: C.orange, stroke: C.orange, 'stroke-width': 1 });
  var gInGhost = s('g', {}, gIn);
  var inA = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  var inB = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  var inM = glyph(gInGhost, { fill: 'none', stroke: C.ink, 'stroke-width': 1.6 });
  var inCap = text(gScene, ICX, IY + IH + 18, '', 'sm', 'middle');
  function place(el, d) { el.setAttribute('transform', 'translate(' + ICX + ',' + ICY + ') scale(' + (0.65 / d).toFixed(4) + ')'); }

  /* ---------- panel: what the camera measures ---------- */
  text(gPanel, 20, 300, '相機量到什麼（誤差數字為示意）', 'hd');
  function row(y, label, color) {
    var r = { lab: text(gPanel, 20, y, label, 'lab'), bar: s('rect', { x: BX, y: y - 11, height: 12, rx: 2, fill: color }, gPanel),
      num: text(gPanel, BX, y, '', 'num'), word: text(gPanel, BX, y, '', 'lab') };
    return r;
  }
  var rowA = row(330, '方向', C.blue), rowB = row(358, '距離', C.red), rowC = row(386, '距離（雙眼）', C.green);
  rowA.word.textContent = '量得到';
  text(gPanel, 20, 428, '示意假設：針孔相機、焦距 600 px、影像雜訊 2 px、雙眼基線 10 cm', 'sm');
  function setRow(r, mmv, k, label) {
    var w = Math.max(0, mmv * KB * k);
    r.bar.setAttribute('width', w.toFixed(1));
    r.num.setAttribute('x', (BX + w + 10).toFixed(1));
    r.num.textContent = label;
  }

  /* ---------- step 6: the paper's measurement replaces the panel; the picture above stays ---------- */
  var BARS = [['雙眼（Aria-MPS）', 95, C.green], ['單眼（WiLoR）', 45, C.red], ['單眼（HaMeR）', 32.5, C.red], ['單眼（MediaPipe）', 0, C.red]];
  var CBX = 188, CBW = 2.6, cbars = [];
  text(gChart, 20, 300, 'HumanEgo 實測：Serve Bread 任務的真機成功率', 'hd');
  BARS.forEach(function (b, k) {
    var y = 328 + k * 24;
    text(gChart, CBX - 12, y, b[0], 'lab', 'end');
    cbars.push(s('rect', { x: CBX, y: y - 12, height: 15, rx: 2, fill: b[2] }, gChart));
    text(gChart, CBX + Math.max(b[1] * CBW, 3) + 9, y + 1, b[1] + '%', 'num');
  });
  text(gChart, 20, 428, 'arXiv 2605.24934，每種追蹤器 40 次。論文：單眼追蹤器有 5–11 cm 的系統性深度偏移', 'sm');

  /* ---------- drawing from state ---------- */
  function render() {
    var hx = X(z), lat = eLat(z), mono = eMono(z), ste = eSt(z), f = sc / 100;
    set(ray1, { x2: hx }); set(ray1b, { x1: hx });
    set(hand, { cx: hx, r: p.hand.toFixed(2) });
    set(handLab, { x: hx }); set(drop, { x1: hx, x2: hx }); set(zLab, { x: hx });
    zLab.textContent = z.toFixed(2) + ' m';
    /* cone of ±2 px, sideways exaggerated EX times */
    var hw = (XR - CX) * NOISE / F * EX * p.cone;
    cone.setAttribute('points', CX + ',' + RY + ' ' + XR + ',' + (RY - hw).toFixed(2) + ' ' + XR + ',' + (RY + hw).toFixed(2));
    /* ghosts */
    var xa = X(z * (1 - f)), xb = X(z * (1 + f)), zg = z * (1 + f * p.gph);
    set(ghA, { cx: xa }); set(ghB, { cx: xb }); set(ghM, { cx: X(zg) });
    set(ghArr, { x1: xa, x2: xb });
    place(inHand, z); place(inA, z * (1 - f)); place(inB, z * (1 + f)); place(inM, zg);
    inCap.textContent = '位置不變，大小只差約 ' + sc + '%';
    /* ellipses: long axis = depth error, short axis = sideways error × EX */
    var ry = lat * S * EX;
    set(ellM, { cx: hx, rx: lerp(ry, mono * S, p.ell).toFixed(2), ry: ry.toFixed(2) });
    set(ellMLab, { x: hx });
    set(mArr, { x1: lerp(hx, xa, p.ell).toFixed(1), x2: lerp(hx, xb, p.ell).toFixed(1) });
    set(mArrLab, { x: hx }); mArrLab.textContent = '±' + mm(mono);
    var kr = clamp(p.st * 2, 0, 1), ks = clamp(p.st * 2 - 1, 0, 1);
    set(ray2, { x2: lerp(CX, hx, kr).toFixed(1), y2: lerp(C2Y, RY, kr).toFixed(1) });
    var ang = Math.atan2(-(C2Y - RY) / 2, hx - CX) * 180 / Math.PI * ks;
    set(ellS, { rx: lerp(mono * S, ste * S, ks).toFixed(2), ry: ry.toFixed(2), transform: 'translate(' + hx + ',' + RY + ') rotate(' + ang.toFixed(2) + ')' });
    ellS.setAttribute('opacity', kr >= 1 ? 1 : 0);
    set(ellSLab, { x: hx + 14 });
    /* panel */
    setRow(rowA, lat * 1000, p.cone, '橫向誤差 ' + mm(lat));
    setRow(rowB, mono * 1000, p.ell, '前後誤差 ' + mm(mono));
    setRow(rowC, ste * 1000, ks, '前後誤差 ' + mm(ste));
    sayLive();
    /* chart */
    cbars.forEach(function (b, k) { b.setAttribute('width', Math.max(BARS[k][1] * CBW * p.bars, 3).toFixed(1)); });
  }

  /* narration follows the sliders so the sentence stays true for the picture; at the defaults it equals the step text */
  var lastSay = '';
  function n1(v) { return String(Math.round(v * 10) / 10); }
  function sayLive() {
    var cm = Math.round(z * 100), lat = eLat(z) * 1000, ste = eSt(z) * 1000, t = '';
    if (step === 1) t = '方向量得很準：差 2 個像素，在 ' + cm + ' 公分外' + (lat < 1.995 ? '不到 2 公釐' : '也只有 ' + n1(lat) + ' 公釐') + '。';
    else if (step === 3) t = '尺度猜錯 ' + sc + '%，在 ' + cm + ' 公分外就是 ' + n1(z * sc) + ' 公分：誤差是一條沿視線的細長橢圓。';
    else if (step === 4) t = '加第二台相機：兩條視線交叉，距離被釘住，' + cm + ' 公分外的誤差縮到' + (ste < 9.95 ? '不到 1 公分' : ' ' + n1(ste / 10) + ' 公分') + '。';
    if (t && t !== lastSay) st.say(t);
    lastSay = t;
  }

  function layout() {
    var k = Math.min(step, 4);                    /* step 6 keeps the step-5 picture */
    show(gPanel, step < 5); show(gChart, step === 5);
    show(exNote, k >= 1);
    show(cone, k >= 1 && k <= 3); show(coneLab, k >= 1 && k <= 3);
    show(gGhost, k === 2); show(gInGhost, k === 2); show(inCap, k === 2);
    show(ellM, k >= 3); show(ellMLab, k >= 3); show(mArr, k === 3); show(mArrLab, k === 3);
    if (k === 4) set(ellM, { fill: 'none', 'stroke-dasharray': '5 4', opacity: 0.75 });
    else { set(ellM, { fill: C.red, 'fill-opacity': 0.5, opacity: 1 }); ellM.removeAttribute('stroke-dasharray'); }
    show(gCam2, k === 4); show(ellS, k === 4); show(ellSLab, k === 4);
    show(rowA.word, k === 0); show(rowA.bar, k >= 1); show(rowA.num, k >= 1);
    rowB.lab.textContent = k === 4 ? '距離（單眼）' : '距離';
    rowB.word.textContent = k < 2 ? '？' : '只能猜';
    show(rowB.word, k < 3); show(rowB.bar, k >= 3); show(rowB.num, k >= 3);
    show(rowC.lab, k === 4); show(rowC.bar, k === 4); show(rowC.num, k === 4); show(rowC.word, false);
    if (sScale) sScale.el.disabled = k < 2;
  }

  function enter(k) {
    step = k; lastSay = '';
    var h0 = p.hand, h1 = k >= 3 ? 2.5 : 8;
    p.cone = k >= 1 ? 1 : 0; p.ell = k >= 3 ? 1 : 0; p.st = k >= 4 ? 1 : 0; p.bars = 1; p.gph = 0;
    layout();
    st.anim(k === 4 ? 1500 : 900, function (t) {
      p.hand = lerp(h0, h1, t);
      if (k === 1) p.cone = t;
      if (k === 3) p.ell = t;
      if (k === 4) p.st = t;
      if (k === 5) p.bars = t;
      render();
    });
    if (k === 2) st.loop(function (sec) { p.gph = Math.sin(sec * 2 * Math.PI / 3.6); render(); });
  }

  st.stepper([
    { say: '相機拍到手，其實只量到一件事：手在哪個方向。', enter: function () { enter(0); } },
    { say: '方向量得很準：差 2 個像素，在 50 公分外不到 2 公釐。', enter: function () { enter(1); } },
    { say: '但手沿著視線前後移動，畫面幾乎不變。單眼只能從「手看起來多大」猜距離。', enter: function () { enter(2); } },
    { say: '尺度猜錯 10%，在 50 公分外就是 5 公分：誤差是一條沿視線的細長橢圓。', enter: function () { enter(3); } },
    { say: '加第二台相機：兩條視線交叉，距離被釘住，50 公分外的誤差縮到不到 1 公分。', enter: function () { enter(4); } },
    { say: '論文量到的就是這件事：HumanEgo 把雙眼追蹤換成單眼，成功率從 95% 掉到最多 45%。', enter: function () { enter(5); } }
  ]);
  var sDist = st.slider({ label: '距離', min: 0.3, max: 0.8, step: 0.01, value: 0.5, fmt: function (v) { return v.toFixed(2) + ' m'; }, oninput: function (v) { z = v; render(); } });
  sScale = st.slider({ label: '尺度猜錯', min: 5, max: 20, step: 1, value: 10, fmt: function (v) { return v + '%'; }, oninput: function (v) { sc = v; render(); } });
  sDist.fire(); sScale.fire();
  layout();
});

/* views: making the training picture match the deployment picture is not enough; explicit 3D hand-object relations are what move the number.
 * Steps 1–5: HumanEgo (arXiv 2605.24934), Water Flowers ablation, 30 min of human video, real-robot success.
 * Step 6: RoboPocket (arXiv 2603.05504), camera on the tool. */
DD.register('views', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, text = DD.text, line = DD.line, lerp = DD.lerp, clamp = DD.clamp;
  var SKIN = '#e3b08f', G1 = '#59626d', G2 = '#8b949e', G3 = '#c9d1d9', WALL = '#0f141b', TABLE = '#242d3a';
  var PW = 360, PH = 224, PY = 44, LX = 30, RX = 510;
  var HO = [172, 130], OO = [262, 124];            /* hand origin, object origin (panel coordinates) */
  var WR = [150, 142], ROT = -28;                  /* robot wrist and gripper direction */
  var defs = svg.querySelector('defs') || s('defs', {}, svg);

  function panel(x, id, title) {
    s('rect', { x: 0, y: 0, width: PW, height: PH, rx: 10 }, s('clipPath', { id: id }, defs));
    var g = s('g', { transform: 'translate(' + x + ',' + PY + ')' }, svg);
    var inner = s('g', { 'clip-path': 'url(#' + id + ')' }, g);
    s('rect', { x: 0, y: 0, width: PW, height: PH, fill: WALL }, inner);
    var o = { g3: s('g', {}, inner), gW: s('g', {}, inner) };
    s('rect', { x: 0, y: 0, width: PW, height: PH, rx: 10, fill: 'none', stroke: C.line, 'stroke-width': 2 }, g);
    text(svg, x + PW / 2, 30, title, 'hd', 'middle');
    return o;
  }
  function cup(parent, cx, ty, w, h) {
    var x0 = cx + w / 2 - 3, y0 = ty + h * 0.22;
    s('ellipse', { cx: cx, cy: ty + h + 2, rx: w * 0.62, ry: w * 0.13, fill: '#000', opacity: 0.35 }, parent);
    s('path', { d: 'M' + x0 + ',' + y0 + ' C' + (x0 + w * 0.6) + ',' + (y0 - 2) + ' ' + (x0 + w * 0.55) + ',' + (y0 + h * 0.6) + ' ' + (x0 - w * 0.06) + ',' + (y0 + h * 0.5),
      fill: 'none', stroke: C.blue, 'stroke-width': w * 0.12, 'stroke-linecap': 'round' }, parent);
    s('path', { d: 'M' + (cx - w / 2) + ',' + ty + ' L' + (cx + w / 2) + ',' + ty + ' L' + (cx + w * 0.37) + ',' + (ty + h) +
      ' Q' + cx + ',' + (ty + h + w * 0.16) + ' ' + (cx - w * 0.37) + ',' + (ty + h) + ' Z', fill: C.blue }, parent);
    s('ellipse', { cx: cx, cy: ty, rx: w / 2, ry: w * 0.14, fill: '#2b7f96', stroke: C.blue, 'stroke-width': 2 }, parent);
  }
  function table3(parent) {
    s('rect', { x: 0, y: 80, width: PW, height: PH - 80, fill: TABLE }, parent);
    line(parent, 0, 80, PW, 80, '#3a4658', 2);
    cup(parent, OO[0], 92, 44, 58);
  }
  function human(parent) {
    var g = s('g', {}, parent);
    line(g, -24, 240, 142, 147, SKIN, 38);
    s('ellipse', { cx: 166, cy: 133, rx: 27, ry: 21, fill: SKIN, transform: 'rotate(-28 166 133)' }, g);
    line(g, 160, 120, 178, 97, SKIN, 12);                       /* thumb */
    line(g, 182, 119, 216, 105, SKIN, 11); line(g, 187, 130, 224, 120, SKIN, 11);
    line(g, 187, 141, 221, 135, SKIN, 11); line(g, 181, 150, 208, 149, SKIN, 10);
    return g;
  }
  function robot(parent) {
    var g = s('g', {}, parent);
    line(g, -24, 246, 64, 192, G1, 32);
    line(g, 64, 192, WR[0], WR[1], G2, 22);
    s('circle', { cx: 64, cy: 192, r: 19, fill: G2, stroke: WALL, 'stroke-width': 3 }, g);
    s('circle', { cx: 64, cy: 192, r: 6, fill: G1 }, g);
    var gr = s('g', { transform: 'translate(' + WR[0] + ',' + WR[1] + ') rotate(' + ROT + ')' }, g);
    s('rect', { x: 24, y: -20, width: 42, height: 9, rx: 3, fill: G3 }, gr);
    s('rect', { x: 24, y: 11, width: 42, height: 9, rx: 3, fill: G3 }, gr);
    s('rect', { x: 8, y: -21, width: 18, height: 42, rx: 4, fill: G3 }, gr);
    s('rect', { x: 46, y: -11, width: 20, height: 3, fill: G1 }, gr); s('rect', { x: 46, y: 8, width: 20, height: 3, fill: G1 }, gr);
    s('circle', { cx: WR[0], cy: WR[1], r: 13, fill: G2, stroke: WALL, 'stroke-width': 3 }, g);
    return g;
  }
  function keypts(parent) {
    var g = s('g', {}, parent), gr = s('g', { transform: 'translate(' + WR[0] + ',' + WR[1] + ') rotate(' + ROT + ')' }, g);
    var P = [[0, 0], [17, 0], [26, -15.5], [64, -15.5], [26, 15.5], [64, 15.5]];
    [[0, 1], [2, 4], [2, 3], [4, 5]].forEach(function (e) { line(gr, P[e[0]][0], P[e[0]][1], P[e[1]][0], P[e[1]][1], C.purple, 3); });
    P.forEach(function (q) { s('circle', { cx: q[0], cy: q[1], r: 5, fill: C.purple, stroke: WALL, 'stroke-width': 1.5 }, gr); });
    text(g, 150, 184, '夾爪關鍵點', 'sm', 'middle').style.fill = C.purple;
    return g;
  }
  function frame(parent, o, k, w) {
    DD.arrow(svg, parent, o[0], o[1], o[0], o[1] - 54 * k, C.yellow, w);
    DD.arrow(svg, parent, o[0], o[1], o[0] + 46 * k, o[1] - 13 * k, C.yellow, w);
    DD.arrow(svg, parent, o[0], o[1], o[0] - 25 * k, o[1] + 22 * k, C.yellow, w);
    s('circle', { cx: o[0], cy: o[1], r: w + 1, fill: C.yellow }, parent);
  }
  function ict(parent) {
    var g = s('g', {}, parent);
    line(g, HO[0], HO[1], OO[0], OO[1], C.yellow, 2, '5 5');
    frame(g, OO, 1, 2.5); frame(g, HO, 0.55, 1.6);
    text(g, (HO[0] + OO[0]) / 2 - 6, 62, '相對位姿', 'lab', 'middle').style.fill = C.yellow;
    line(g, (HO[0] + OO[0]) / 2 - 6, 68, (HO[0] + OO[0]) / 2, (HO[1] + OO[1]) / 2 - 4, C.yellow, 1);
    return g;
  }
  function wrist(parent, label) {
    s('rect', { x: 0, y: 62, width: PW, height: PH - 62, fill: TABLE }, parent);
    line(parent, 0, 62, PW, 62, '#3a4658', 2);
    cup(parent, 180, 64, 62, 78);
    [[-1, 0], [1, 0]].forEach(function (m) {
      var k = m[0], cx = 180;
      s('path', { d: 'M' + (cx + k * 112) + ',' + (PH + 4) + ' L' + (cx + k * 66) + ',' + (PH + 4) + ' L' + (cx + k * 48) + ',150 Q' + (cx + k * 60) + ',138 ' + (cx + k * 76) + ',150 Z',
        fill: G3, stroke: G1, 'stroke-width': 2, 'stroke-linejoin': 'round' }, parent);
      s('path', { d: 'M' + (cx + k * 66) + ',' + (PH + 4) + ' L' + (cx + k * 49) + ',153 L' + (cx + k * 57) + ',156 L' + (cx + k * 76) + ',' + (PH + 4) + ' Z', fill: G1 }, parent);
    });
    text(parent, 14, 26, label, 'sm');
  }

  /* ---------- build ---------- */
  var L = panel(LX, 'views-clip-l', '訓練時看到的'), R = panel(RX, 'views-clip-r', '上場時看到的');
  table3(L.g3); table3(R.g3);
  var F = {};
  function reg(name, el, v) { F[name] = { el: el, v: v }; apply(F[name]); }
  function apply(o) { o.el.setAttribute('opacity', o.v.toFixed(3)); o.el.style.display = o.v < 0.02 ? 'none' : ''; }
  reg('L3', L.g3, 1); reg('R3', R.g3, 1);
  reg('LH', human(L.g3), 1); reg('LR', robot(L.g3), 0); reg('LK', keypts(L.g3), 0);
  robot(R.g3);
  reg('LI', ict(L.g3), 0); reg('RI', ict(R.g3), 0);
  wrist(L.gW, '人拿著蒐集'); wrist(R.gW, '機器人拿著執行');
  reg('LW', L.gW, 0); reg('RW', R.gW, 0);

  /* between the panels */
  var sign = text(svg, 450, 132, '≠', 'big', 'middle'); sign.style.fontSize = '40px';
  var big = text(svg, 450, 192, '', 'big', 'middle'); big.style.fontSize = '30px';
  var bigCap = text(svg, 450, 214, '成功率', 'sm', 'middle');

  /* bottom: one bar per step, cumulative */
  var ROWS = [['人的原始畫面', 7.5, G2], ['擦掉手臂、畫上關鍵點', 20, G2], ['換成機器人畫面', 32.5, G2], ['人的原始畫面＋ICT', 85, C.yellow], ['完整系統', 95, C.yellow]];
  var BX = 262, BK = 4.6, gBars = s('g', {}, svg), rows = [];
  ROWS.forEach(function (r, k) {
    var y = 304 + k * 22, g = s('g', {}, gBars);
    text(g, BX - 12, y, r[0], 'lab', 'end');
    var bar = s('rect', { x: BX, y: y - 11, height: 13, rx: 2, fill: r[2] }, g);
    text(g, BX + r[1] * BK + 9, y + 1, r[1] + '%', 'num');
    rows.push({ g: g, bar: bar });
  });
  var gPocket = s('g', {}, svg);
  text(gPocket, 450, 332, 'RoboPocket：追蹤 2.8 mm', 'big', 'middle');
  text(gPocket, 450, 366, '手持夾爪仿 Robotiq 2F-85，上面裝一支 iPhone；固定在機器人末端量到的追蹤誤差是 2.8 mm、0.4°', 'lab', 'middle');
  var src = text(svg, 20, 428, '', 'sm');

  var TG = [
    { LH: 1 },
    { LK: 1 },
    { LR: 1 },
    { LH: 1, LI: 1, RI: 1 },
    { LK: 1, LI: 1, RI: 1 },
    { LW: 1, RW: 1 }
  ];
  function enter(k) {
    var tg = TG[k], from = {}, n, wristView = k === 5;
    for (n in F) from[n] = F[n].v;
    sign.textContent = (k === 2 || wristView) ? '=' : '≠';
    sign.style.fill = (k === 2 || wristView) ? C.green : C.red;
    big.style.display = bigCap.style.display = gBars.style.display = wristView ? 'none' : '';
    gPocket.style.display = wristView ? '' : 'none';
    src.textContent = wristView ? 'RoboPocket（arXiv 2603.05504）' : 'HumanEgo（arXiv 2605.24934），Water Flowers 任務，30 分鐘人類影片，真機成功率';
    if (!wristView) {
      big.textContent = ROWS[k][1] + '%';
      big.style.fill = k >= 3 ? C.yellow : C.ink;
      rows.forEach(function (r, j) { r.g.style.display = j <= k ? '' : 'none'; r.g.setAttribute('opacity', (j === k || k === 4) ? 1 : 0.5); r.bar.setAttribute('width', ROWS[j][1] * BK); });
    }
    st.anim(900, function (t) {
      for (var n in F) {
        var a = from[n], b = (n === 'L3' || n === 'R3') ? (wristView ? 0 : 1) : (tg[n] || 0);
        F[n].v = lerp(a, b, b < a ? clamp(t * 2, 0, 1) : clamp(t * 2 - 1, 0, 1));
        apply(F[n]);
      }
      if (!wristView) rows[k].bar.setAttribute('width', (ROWS[k][1] * BK * t).toFixed(1));
    });
  }

  st.stepper([
    { say: '訓練看的是人的手臂，上場看到的是機器人手臂。直接訓練：成功率 7.5%。', enter: function () { enter(0); } },
    { say: '擦掉人的手臂，在原位畫上夾爪的關鍵點：20%。', enter: function () { enter(1); } },
    { say: '乾脆讓訓練畫面也是真的機器人，兩邊完全一樣：也只有 32.5%。', enter: function () { enter(2); } },
    { say: '改加一樣東西：手和每個物體之間的相對位置與姿態（ICT）。畫面仍是人的手臂，卻到 85%。', enter: function () { enter(3); } },
    { say: '論文的完整系統是 95%。作者的結論：關鍵是明確的 3D 關係，不只是畫面像不像。', enter: function () { enter(4); } },
    { say: '另一條路：把相機裝在工具上。人拿著蒐集、機器人拿著執行，兩邊畫面天生接近（本站推論）。', enter: function () { enter(5); } }
  ]);
});

/* corr: a simulator's success rates can be far off and still rank policies correctly.
 * Scatter (real vs sim success) + live Pearson r + MMRV (SimFoundry appendix Eq. 2) + two rank lists. */
DD.register('corr', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, lerp = DD.lerp, clamp = DD.clamp;
  var PX = 64, PY = 404, PS = 360;                       // plot: data (0,0) at (PX,PY), 100 % = PS px
  var LET = ['A', 'B', 'C', 'D'], N = 4;
  var DIAG = [[20, 20], [45, 45], [70, 70], [90, 90]];   // illustrative
  var SF = [[100, 34], [100, 64], [40, 0]];              // SimFoundry, Stack Dishware: real / sim success (%)
  var REV = [[90, 20], [60, 50], [30, 70]];              // illustrative
  var SETS = [DIAG, SF, REV];
  var CAP_SF = 'SimFoundry，Stack Dishware', CAP_ILL = '示意，不是論文數據';
  var LABPOS = [[-18, 22, 'end'], [-18, 5, 'end'], [-18, -5, 'end']];   // side labels for the SF points
  function sx(v) { return PX + v / 100 * PS; }
  function sy(v) { return PY - v / 100 * PS; }
  function rowY(slot) { return 136 + 36 * slot; }
  function fmt(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d); }

  /* ── statistics over the active points (x = real, y = sim, both as fractions) ── */
  function stats(px, py, act) {
    var id = [], i, j, n, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0, o = { r: null, fit: null, cost: [], viol: [], mmrv: 0, anyViol: false };
    for (i = 0; i < N; i++) if (act[i]) id.push(i);
    n = id.length;
    for (i = 0; i < n; i++) { mx += px[id[i]] / n; my += py[id[i]] / n; }
    for (i = 0; i < n; i++) { var dx = px[id[i]] - mx, dy = py[id[i]] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    if (sxx > 1e-9 && syy > 1e-9) o.r = sxy / Math.sqrt(sxx * syy);
    if (sxx > 1e-9) o.fit = { b: sxy / sxx, a: my - sxy / sxx * mx };
    for (i = 0; i < N; i++) { o.cost[i] = 0; o.viol[i] = false; }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var a = id[i], b = id[j];
      if (a === b) continue;
      if ((py[a] < py[b]) !== (px[a] < px[b])) {          // order of the pair differs between sim and real
        o.cost[a] = Math.max(o.cost[a], Math.abs(px[a] - px[b]) / 100);
        o.viol[a] = true; o.viol[b] = true; o.anyViol = true;
      }
    }
    for (i = 0; i < n; i++) o.mmrv += o.cost[id[i]] / n;
    return o;
  }
  function rank(v, act, i) { var k = 1, j; for (j = 0; j < N; j++) if (act[j] && v[j] > v[i]) k++; return k; }
  function slots(v, act, sorted) {                        // row slot of each policy; hidden ones go last
    var id = [], out = [], i;
    for (i = 0; i < N; i++) if (act[i]) id.push(i);
    if (sorted) id.sort(function (a, b) { return v[b] - v[a] || a - b; });
    for (i = 0; i < N; i++) if (!act[i]) id.push(i);
    for (i = 0; i < N; i++) out[id[i]] = i;
    return out;
  }

  /* ── static picture ── */
  DD.s('rect', { x: PX, y: PY - PS, width: PS, height: PS, fill: '#0d1117', stroke: C.line }, svg);
  DD.line(svg, sx(50), PY, sx(50), PY - PS, C.line, 1);
  DD.line(svg, PX, sy(50), PX + PS, sy(50), C.line, 1);
  [0, 50, 100].forEach(function (v) {
    DD.text(svg, sx(v), PY + 20, String(v), 'tk', 'middle');
    DD.text(svg, PX - 8, sy(v) + 4, String(v), 'tk', 'end');
  });
  DD.text(svg, PX + PS / 2, PY + 44, '實機成功率（%）', 'lab', 'middle');
  DD.text(svg, 16, 28, '模擬成功率（%）', 'lab');
  var capT = DD.text(svg, PX + PS, 28, CAP_ILL, 'sm', 'end');
  DD.line(svg, PX, PY, PX + PS, PY - PS, C.mute, 1.5, '6 6');
  var dl = DD.text(svg, sx(32.5) - 11, sy(32.5) - 11, '模擬 = 實機', 'sm', 'middle');
  dl.setAttribute('transform', 'rotate(-45 ' + (sx(32.5) - 11) + ' ' + (sy(32.5) - 11) + ')');
  var clip = DD.s('clipPath', { id: 'dd-corr-clip' }, svg.querySelector('defs') || DD.s('defs', {}, svg));
  DD.s('rect', { x: PX, y: PY - PS, width: PS, height: PS }, clip);
  var fitL = DD.s('line', { stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round', 'clip-path': 'url(#dd-corr-clip)' }, svg);

  /* right panel */
  var X1 = 470, X2 = 694;
  var introH = DD.text(svg, X1, 46, '一個點 = 一個策略', 'hd');
  var introS = DD.text(svg, X1, 68, '右邊列出它在實機和模擬裡的成功率', 'sm');
  var rT = DD.text(svg, X1, 46, '', 'big'); rT.style.fill = C.yellow;
  var rS = DD.text(svg, X1, 68, '相關係數（由圖上的點算出）', 'sm');
  var mT = DD.text(svg, 668, 46, '', 'big'); mT.style.fill = C.red;
  var mS = DD.text(svg, 668, 68, '依 SimFoundry 附錄式 2 算出', 'sm');
  var hL = DD.text(svg, X1, 106, '', 'hd'), hR = DD.text(svg, X2, 106, '', 'hd');
  var costS = DD.text(svg, X1, 292, '每個策略排錯的代價（那一對在實機差多少，0–1）', 'sm');
  var costT = DD.text(svg, X1, 316, '', 'num'); costT.style.fill = C.red;
  var costR = DD.text(svg, X1, 340, '', 'sm');
  var note1 = DD.text(svg, X1, 396, 'SimFoundry 的 7 個任務平均：Pearson 0.911，MMRV 0.018', 'sm');
  var note2 = DD.text(svg, X1, 416, '每個任務 25 次 rollout；每個任務的 r 只用 3 或 5 個策略', 'sm');

  function chip(parent, letter) {
    var g = DD.s('g', {}, parent);
    DD.s('circle', { r: 12, fill: C.blue, stroke: '#0d1117', 'stroke-width': 2 }, g);
    var t = DD.text(g, 0, 5, letter, 'hd', 'middle'); t.style.fill = '#0d1117'; t.style.pointerEvents = 'none';
    return g;
  }
  var conn = [], rowsL = [], rowsR = [], pts = [], labs = [], gaps = [], halo = [];
  LET.forEach(function (_, i) { gaps[i] = DD.line(svg, 0, 0, 0, 0, C.orange, 2, '2 5'); });   // how far sim falls below real
  LET.forEach(function (_, i) { conn[i] = DD.line(svg, 578, 0, 686, 0, C.mute, 2); });
  function mkRow(x, letter) {
    var g = DD.s('g', {}, svg), o = { g: g };
    o.rk = DD.text(g, x + 8, 5, '', 'lab', 'middle');
    chip(g, letter).setAttribute('transform', 'translate(' + (x + 40) + ' 0)');
    o.val = DD.text(g, x + 60, 5, '', 'lab');
    return o;
  }
  LET.forEach(function (l, i) { rowsL[i] = mkRow(X1, l); rowsR[i] = mkRow(X2, l); });
  LET.forEach(function (l, i) { labs[i] = DD.text(svg, 0, 0, '策略 ' + l, 'sm'); });
  var gapT = DD.text(svg, 0, 0, '差距', 'sm', 'end'); gapT.style.fill = C.orange;
  LET.forEach(function (l, i) {
    pts[i] = chip(svg, l);
    halo[i] = DD.s('circle', { r: 17, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '3 4', opacity: 0.8 }, pts[i]);   // "draggable" ring
  });

  /* ── display state D, tweened towards a target T ── */
  var KEYS = ['fitG', 'rA', 'mA', 'sA', 'introA', 'labA', 'noteA'], ARR = ['px', 'py', 'pa', 'rowL', 'rowR'];
  var D = { px: [20, 45, 70, 90], py: [20, 45, 70, 90], pa: [1, 1, 1, 1], rowL: [0, 1, 2, 3], rowR: [0, 1, 2, 3], fitG: 0, rA: 0, mA: 0, sA: 0, introA: 1, labA: 0, noteA: 0 };
  var T = null, act = [true, true, true, true], sorted = false, free = false, presets = null, pending = -1;

  function vis(el, a) { if (a < 0.05) el.style.display = 'none'; else { el.style.display = ''; el.setAttribute('opacity', a); } }
  function render() {
    var s = stats(D.px, D.py, act), i;
    for (i = 0; i < N; i++) {
      pts[i].setAttribute('transform', 'translate(' + sx(D.px[i]) + ' ' + sy(D.py[i]) + ')');
      vis(pts[i], D.pa[i]);
      var lp = LABPOS[i];
      if (lp) { DD.set(labs[i], { x: sx(D.px[i]) + lp[0], y: sy(D.py[i]) + lp[1], 'text-anchor': lp[2] }); vis(labs[i], D.labA * D.pa[i]); } else vis(labs[i], 0);
      DD.set(gaps[i], { x1: sx(D.px[i]), y1: sy(D.px[i]), x2: sx(D.px[i]), y2: sy(D.py[i]) }); vis(gaps[i], D.labA * D.pa[i]);
      rowsL[i].g.setAttribute('transform', 'translate(0 ' + rowY(D.rowL[i]) + ')');
      rowsR[i].g.setAttribute('transform', 'translate(0 ' + rowY(D.rowR[i]) + ')');
      vis(rowsL[i].g, D.pa[i]); vis(rowsR[i].g, D.pa[i]);
      rowsL[i].val.textContent = Math.round(D.px[i]) + '%';
      rowsR[i].val.textContent = Math.round(D.py[i]) + '%';
      rowsL[i].rk.textContent = String(rank(D.px, act, i)); rowsR[i].rk.textContent = String(rank(D.py, act, i));
      vis(rowsL[i].rk, D.sA); vis(rowsR[i].rk, D.sA);
      var bad = sorted && s.viol[i];
      DD.set(conn[i], { y1: rowY(D.rowL[i]), y2: rowY(D.rowR[i]), stroke: bad ? C.red : C.mute, 'stroke-width': bad ? 3 : 2 });
      vis(conn[i], D.pa[i]);
    }
    DD.set(gapT, { x: sx(D.px[2]) - 8, y: (sy(D.px[2]) + sy(D.py[2])) / 2 + 4 }); vis(gapT, D.labA);
    /* least-squares line, clipped to the plot, drawn from left to right as fitG grows */
    if (s.fit && D.fitG > 0.01) {
      DD.set(fitL, { x1: sx(-5), y1: sy(s.fit.a - 5 * s.fit.b), x2: sx(lerp(-5, 105, D.fitG)), y2: sy(s.fit.a + lerp(-5, 105, D.fitG) * s.fit.b) });
      fitL.style.display = '';
    } else fitL.style.display = 'none';
    rT.textContent = 'r = ' + (s.r === null ? '—' : fmt(s.r, 3));
    mT.textContent = 'MMRV = ' + s.mmrv.toFixed(3);
    vis(rT, D.rA); vis(rS, D.rA); vis(mT, D.mA); vis(mS, D.mA);
    vis(introH, D.introA); vis(introS, D.introA);
    var parts = [];
    for (i = 0; i < N; i++) if (act[i]) parts.push(LET[i] + ' ' + s.cost[i].toFixed(2));
    costT.textContent = parts.join('　') + '　→ 平均 = MMRV';
    costR.textContent = !s.anyViol ? '兩邊名次一致，沒有排錯。' : s.mmrv === 0 ? '名次不同的那幾個策略在實機同分，所以代價是 0。' : '紅線：模擬和實機對這個策略的先後，說法不同。';
    vis(costS, D.mA); vis(costT, D.mA); vis(costR, D.mA);
    vis(note1, D.noteA); vis(note2, D.noteA);
  }
  function setRows() { var a = slots(D.px, act, sorted), b = slots(D.py, act, sorted), i; for (i = 0; i < N; i++) { D.rowL[i] = a[i]; D.rowR[i] = b[i]; } }
  function copyT() { KEYS.forEach(function (k) { D[k] = T[k]; }); ARR.forEach(function (k) { D[k] = T[k].slice(); }); }

  /* go to a full state: data set + which parts are visible. Works from any previous state. */
  function show(set, o, dur) {
    var i, t = { px: [], py: [], pa: [], fitG: o.fit ? 1 : 0, rA: o.r ? 1 : 0, mA: o.mmrv ? 1 : 0, sA: o.sorted ? 1 : 0, introA: o.intro ? 1 : 0, labA: o.labels ? 1 : 0, noteA: o.note ? 1 : 0 };
    for (i = 0; i < N; i++) { act[i] = i < set.length; t.px[i] = act[i] ? set[i][0] : D.px[i]; t.py[i] = act[i] ? set[i][1] : D.py[i]; t.pa[i] = act[i] ? 1 : 0; }
    sorted = !!o.sorted; free = !!o.free;
    t.rowL = slots(t.px, act, sorted); t.rowR = slots(t.py, act, sorted);
    T = t;
    capT.textContent = set === SF ? CAP_SF : CAP_ILL;
    hL.textContent = sorted ? '實機排名' : '實機成功率'; hR.textContent = sorted ? '模擬排名' : '模擬成功率';
    pts.forEach(function (p, j) { p.style.cursor = free ? 'grab' : 'default'; p.style.touchAction = free ? 'none' : 'auto'; halo[j].style.display = free ? '' : 'none'; });
    var S0 = {};
    KEYS.forEach(function (k) { S0[k] = D[k]; }); ARR.forEach(function (k) { S0[k] = D[k].slice(); });
    st.anim(dur, function (u) {
      if (u >= 1) copyT();
      else {
        KEYS.forEach(function (k) { D[k] = lerp(S0[k], t[k], u); });
        D.labA = t.labA > S0.labA ? lerp(S0.labA, t.labA, clamp((u - 0.7) / 0.3, 0, 1)) : lerp(S0.labA, t.labA, clamp(u / 0.3, 0, 1));   // side labels: leave early, arrive late
        ARR.forEach(function (k) { for (var j = 0; j < N; j++) D[k][j] = lerp(S0[k][j], t[k][j], u); });
      }
      render();
    });
  }
  function pick(i) { if (presets) presets.pick(i, true); }

  var steps = st.stepper([
    { say: '理想的模擬：每個策略在模擬和實機的成功率一樣，點都在對角線上。',
      enter: function () { pick(0); show(DIAG, { intro: 1 }, 700); } },
    { say: '實際上常常差很多。SimFoundry 的一個任務：三個策略實機 100／100／40%，模擬只有 34／64／0%。',
      enter: function () { pick(1); show(SF, { intro: 1, labels: 1 }, 1100); } },
    { say: '可是相關係數 r = 0.883。它不問數字準不準，只問：實機好的，模擬裡也比較好嗎？',
      enter: function () { pick(1); show(SF, { labels: 1, fit: 1, r: 1 }, 900); } },
    { say: '所以模擬拿來排名次。MMRV 量的是：名次排錯時，那兩個策略在實機上差多少。',
      enter: function () { pick(1); show(SF, { labels: 1, fit: 1, r: 1, mmrv: 1, sorted: 1 }, 900); } },
    { say: '換一組：實機最好的策略，在模擬裡排最後。r 變成負的，MMRV 跳高，這種模擬不能用來挑模型。',
      enter: function () { pick(2); show(REV, { fit: 1, r: 1, mmrv: 1, sorted: 1 }, 1100); } },
    { say: '自己拖拖看。只有 3 個點時，動一個點 r 就大變，所以論文的每個 r 要看它用了幾個策略。',
      enter: function () { var p = pending < 0 ? 1 : pending; pending = -1; pick(p); show(SETS[p], { fit: 1, r: 1, mmrv: 1, sorted: 1, note: 1, free: 1 }, 800); } }
  ]);
  presets = st.choice({ label: '換一組點', items: [{ label: '對角線', value: 0 }, { label: 'SimFoundry 一例', value: 1 }, { label: '名次顛倒', value: 2 }],
    onpick: function (v) { pending = v; steps.go(5); } });

  pts.forEach(function (p, i) {
    st.drag(p, function (x, y) {
      if (!free || !act[i]) return;
      st.stopAll(); copyT();                              // finish any running tween first
      D.px[i] = T.px[i] = clamp(Math.round((x - PX) / PS * 100), 0, 100);
      D.py[i] = T.py[i] = clamp(Math.round((PY - y) / PS * 100), 0, 100);
      setRows(); T.rowL = D.rowL.slice(); T.rowR = D.rowR.slice();
      capT.textContent = CAP_ILL; pick(-1);
      render();
    });
    p.style.cursor = free ? 'grab' : 'default'; p.style.touchAction = free ? 'none' : 'auto';
  });
});

/* elbow: a hand path that is easy for a person can demand impossible joint speeds from the arm.
 * Planar 2-link arm (illustration), analytic IK with warm start, fixed 60 Hz simulation steps,
 * strip chart of joint rate / limit. All numbers on the chart are illustrative. */
DD.register('elbow', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, clamp = DD.clamp;
  var BX = 150, BY = 222, L = 92;                 // base (px), link length (px). Arm space: unit = one link, y up
  var TILT = 12 * Math.PI / 180, CT = Math.cos(TILT), ST = Math.sin(TILT);
  var EA = 0.45, EB = 0.14;                       // hand path: ellipse, long axis pointing away from the base
  var PER = 216;                                  // frames per lap (60 Hz)
  var NH = 240, HOLD = 18, CAP = 0.88;            // chart window (4 s), colour peak-hold (0.3 s), guided ratio
  var CX0 = 440, CX1 = 790, CY0 = 250, UNIT = 95, YMAX = 2;   // chart: ratio 0 at CY0, 1 unit = 95 px

  /* ── hand paths (constant speed along the curve) ── */
  function mkPath(cx, cy) {
    var n = 720, pts = [], len = [0], i, u, x, y;
    for (i = 0; i <= n; i++) {
      u = Math.PI + 2 * Math.PI * i / n; x = cx + EA * Math.cos(u); y = cy + EB * Math.sin(u);
      pts.push([x * CT - y * ST, x * ST + y * CT]);
      if (i) len.push(len[i - 1] + Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)));
    }
    return { cx: cx, cy: cy, total: len[n], at: function (s) {
      s = ((s % len[n]) + len[n]) % len[n];
      var lo = 0, hi = n, m, t;
      while (hi - lo > 1) { m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
      t = (s - len[lo]) / (len[hi] - len[lo]);
      return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t];
    } };
  }
  var MID = mkPath(1.15, 0), EDGE = mkPath(2 - 0.002 - EA, 0), NEAR = mkPath(0.47, 0.09);
  var V = MID.total / PER;                        // hand speed, links per frame (same in every step)
  var LIM = 3.6 * V;                              // joint-rate limit, rad per frame (illustrative)
  var HOME = [1.3 * CT, 1.3 * ST];
  var F1 = Math.round(PER * 0.3), F2 = Math.round(PER * 0.72);   // frames where the per-frame solver jumps branch

  /* ── kinematics ── */
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function solve(x, y, sgn, phiPrev) {
    var r = Math.sqrt(x * x + y * y), rr = Math.min(r, 2);
    return { phi: r < 1e-6 ? phiPrev : Math.atan2(y, x), q2: sgn * Math.acos(clamp(rr * rr / 2 - 1, -1, 1)), reach: r <= 2 + 1e-9 };
  }
  var S = { x: 0, y: 0, phi: 0, q2: 0, sgn: -1, reach: true, ratio: 0, hist: [], s: 0, k: 0, mode: 'still', sub: '', path: null, gx: 0, gy: 0, after: null };
  function rate(sol) { var d2 = sol.q2 - S.q2, d1 = wrap(sol.phi - S.phi) - d2 / 2; return Math.max(Math.abs(d1), Math.abs(d2)) / LIM; }
  function moveTo(x, y) {
    var sol = solve(x, y, S.sgn, S.phi);
    S.ratio = rate(sol); S.x = x; S.y = y; S.phi = sol.phi; S.q2 = sol.q2; S.reach = sol.reach;
    S.hist.push(S.ratio); S.hist.shift();
  }
  function place(p) {                             // put the arm somewhere with no history
    var i, sol;
    S.sgn = -1; sol = solve(p[0], p[1], S.sgn, 0);
    S.x = S.gx = p[0]; S.y = S.gy = p[1]; S.phi = sol.phi; S.q2 = sol.q2; S.reach = sol.reach; S.ratio = 0; S.s = 0; S.k = 0; S.after = null;
    for (i = 0; i < NH; i++) S.hist[i] = 0;
  }
  function tick() {
    var p, ds, i, sol, dx, dy, d;
    if (S.after && --S.after.life <= 0) S.after = null;
    if (S.mode === 'loop' || (S.mode === 'free' && S.sub === 'loop')) {
      S.s += V; p = S.path.at(S.s); moveTo(p[0], p[1]);
    } else if (S.mode === 'flip') {               // each frame solved on its own: the solution may jump branch
      if (S.k % PER === F1 || S.k % PER === F2) { S.after = { phi: S.phi, q2: S.q2, x: S.x, y: S.y, life: 48 }; S.sgn = -S.sgn; }
      S.s += V; p = S.path.at(S.s); moveTo(p[0], p[1]);
    } else if (S.mode === 'guide') {              // the demonstrator slows down as soon as the warning comes on
      ds = V;
      for (i = 0; i < 6; i++) { p = S.path.at(S.s + ds); sol = solve(p[0], p[1], S.sgn, S.phi); if (rate(sol) <= CAP) break; ds *= CAP / rate(sol) * 0.98; }
      S.s += ds; moveTo(p[0], p[1]);
    } else if (S.mode === 'free') {               // hand moves towards the goal at the fixed hand speed
      dx = S.gx - S.x; dy = S.gy - S.y; d = Math.sqrt(dx * dx + dy * dy);
      if (d <= V) { moveTo(S.gx, S.gy); if (S.sub === 'goto') { S.sub = 'loop'; S.s = 0; } }
      else moveTo(S.x + dx / d * V, S.y + dy / d * V);
    } else moveTo(S.x, S.y);
    S.k++;
  }

  /* ── arm scene ── */
  function px(x) { return BX + L * x; }
  function py(y) { return BY - L * y; }
  DD.s('circle', { cx: BX, cy: BY, r: 2 * L, fill: 'rgba(88,196,221,0.05)', stroke: C.line, 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }, svg);
  DD.text(svg, 14, 24, '兩節手臂，示意（FeasibleCap 實際用 7 個關節的手臂）', 'sm');
  DD.text(svg, BX, BY + 2 * L - 12, '伸得到的範圍', 'sm', 'middle');
  var prevEl = DD.s('ellipse', { cx: BX + L * 1.15, cy: BY, rx: L * EA, ry: L * EB, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '2 6', opacity: 0.35, transform: 'rotate(-12 ' + BX + ' ' + BY + ')' }, svg);
  var pathEl = DD.s('ellipse', { rx: L * EA, ry: L * EB, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '5 5', opacity: 0.7, transform: 'rotate(-12 ' + BX + ' ' + BY + ')' }, svg);
  function limb(color, w, dash) {
    var g = DD.s('g', {}, svg), o = { g: g };
    o.a = DD.line(g, 0, 0, 0, 0, color, w, dash); o.b = DD.line(g, 0, 0, 0, 0, color, w, dash);
    o.e = DD.s('circle', { r: w * 0.62, fill: color }, g);
    return o;
  }
  function pose(o, phi, q2, hx, hy) {            // draw a limb for joint angles (phi - q2/2, q2); out of reach → straight
    var t1 = phi - q2 / 2, ex = Math.cos(t1), ey = Math.sin(t1), tx = ex + Math.cos(t1 + q2), ty = ey + Math.sin(t1 + q2);
    DD.set(o.a, { x1: BX, y1: BY, x2: px(ex), y2: py(ey) }); DD.set(o.b, { x1: px(ex), y1: py(ey), x2: px(tx), y2: py(ty) });
    DD.set(o.e, { cx: px(ex), cy: py(ey) });
    return [px(ex), py(ey)];
  }
  var ghost = limb(C.dim, 4, '6 6'), after = limb(C.red, 8), arm = limb(C.green, 11);
  DD.s('rect', { x: BX - 13, y: BY - 13, width: 26, height: 26, rx: 5, fill: '#30363d', stroke: C.mute, 'stroke-width': 1.5 }, svg);
  DD.s('circle', { cx: BX, cy: BY, r: 4, fill: C.mute }, svg);
  DD.text(svg, BX - 20, BY + 5, '基座', 'sm', 'end');
  var goalLine = DD.line(svg, 0, 0, 0, 0, C.blue, 1.5, '3 4');
  var vib = DD.s('g', {}, svg);
  ['M13,-7 Q18,0 13,7', 'M18,-10 Q26,0 18,10', 'M-13,-7 Q-18,0 -13,7', 'M-18,-10 Q-26,0 -18,10'].forEach(function (d) {
    DD.s('path', { d: d, fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, vib);
  });
  var hand = DD.s('circle', { r: 8, fill: C.blue, stroke: '#0d1117', 'stroke-width': 2 }, svg);
  var handT = DD.text(svg, 0, 0, '手', 'lab'); handT.style.fill = C.blue;
  var upT = DD.text(svg, 0, 0, '手肘朝上', 'lab', 'middle'), dnT = DD.text(svg, 0, 0, '手肘朝下（另一種擺法）', 'sm', 'middle');
  var handle = DD.s('g', {}, svg);
  DD.s('circle', { r: 24, fill: 'rgba(0,0,0,0)' }, handle);
  DD.s('circle', { r: 14, fill: 'none', stroke: C.blue, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, handle);

  /* ── strip chart ── */
  function cy(r) { return CY0 - r * UNIT; }
  var gChart = DD.s('g', {}, svg);
  DD.text(gChart, CX0, 42, '關節速度 ÷ 上限（示意）', 'hd');
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: YMAX * UNIT, fill: '#0d1117', stroke: C.line }, gChart);
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: (YMAX - 1) * UNIT, fill: C.red, opacity: 0.07 }, gChart);
  DD.s('rect', { x: CX0, y: cy(1), width: CX1 - CX0, height: 0.2 * UNIT, fill: C.yellow, opacity: 0.08 }, gChart);
  DD.line(gChart, CX0, cy(1), CX1, cy(1), C.red, 2);
  DD.line(gChart, CX0, cy(0.8), CX1, cy(0.8), C.yellow, 2);
  DD.text(gChart, CX1 + 8, cy(1) + 3, '1.0 上限', 'sm').style.fill = C.red;
  DD.text(gChart, CX1 + 8, cy(0.8) + 6, '0.8 提示', 'sm').style.fill = C.yellow;
  [0, 1, 2].forEach(function (v) { DD.text(gChart, CX0 - 8, cy(v) + 4, String(v), 'tk', 'end'); });
  DD.text(gChart, CX0, CY0 + 18, '4 秒前', 'tk'); DD.text(gChart, CX1, CY0 + 18, '現在', 'tk', 'end');
  var clip = DD.s('clipPath', { id: 'dd-elbow-clip' }, svg.querySelector('defs') || DD.s('defs', {}, svg));
  DD.s('rect', { x: CX0, y: cy(YMAX), width: CX1 - CX0, height: YMAX * UNIT }, clip);
  var trace = DD.s('polyline', { fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-linejoin': 'round', 'clip-path': 'url(#dd-elbow-clip)' }, gChart);
  var marks = [0, 1, 2, 3].map(function () { return DD.s('path', { d: 'M-6,0 L6,0 L0,-9 z', fill: C.red }, gChart); });   // spike leaves the chart
  var lamp = DD.s('circle', { cx: CX0 + 12, cy: 298, r: 11 }, gChart);
  var statT = DD.text(gChart, CX0 + 34, 303, '', 'hd');
  var numT = DD.text(gChart, CX0, 338, '', 'num');
  var fact1 = DD.text(gChart, CX0, 384, '', 'sm'), fact2 = DD.text(gChart, CX0, 406, '', 'sm');

  /* ── results (step 6): numbers from the FeasibleCap paper ── */
  var gRes = DD.s('g', {}, svg), bars = [];
  DD.text(gRes, 410, 56, 'FeasibleCap：把錄到的示範拿到手臂上重播', 'hd');
  [['兩項合計', 16, 20, 10, 20], ['夾取放置', 10, 10, 8, 10], ['拋擲', 6, 10, 2, 10]].forEach(function (r, i) {
    var y = 86 + 64 * i;
    DD.text(gRes, 410, y + 13, r[0], 'lab');
    [[r[1], r[2], '有提示', C.teal], [r[3], r[4], '沒有提示', C.dim]].forEach(function (b, j) {
      var yy = y + 26 * j, w = 240 * b[0] / b[1];
      DD.text(gRes, 486, yy + 13, b[2], 'sm');
      DD.s('rect', { x: 548, y: yy, width: 240, height: 16, rx: 3, fill: '#0d1117', stroke: C.line }, gRes);
      bars.push({ el: DD.s('rect', { x: 548, y: yy, width: w, height: 16, rx: 3, fill: b[3] }, gRes), w: w });
      DD.text(gRes, 548 + 240 + 10, yy + 14, b[0] + '/' + b[1], 'num').style.fill = j ? C.soft : C.teal;
    });
  });
  DD.text(gRes, 410, 300, '拋擲還是會失敗：作者說關節速度的尖峰太短，示範者來不及反應。', 'sm');
  DD.text(gRes, 410, 330, '夾取放置裡，違反可行性條件的格數占比（不等於失敗率）：', 'sm');
  DD.text(gRes, 410, 356, '沒有提示 83.1 %　→　有提示 14.1 %', 'num');

  /* ── render ── */
  var showElbowLabels = false, presets = null, pending = -1;
  function render() {
    var i, hold = 0, mx = 0, col, txt, e, eg, pts = [], nm = 0, x, w = S.mode === 'guide';
    for (i = 0; i < NH; i++) { if (S.hist[i] > mx) mx = S.hist[i]; if (i >= NH - HOLD && S.hist[i] > hold) hold = S.hist[i]; }
    if (!S.reach) { col = C.red; txt = '伸不到'; }
    else if (hold > 1) { col = C.red; txt = S.after ? '解跳到另一種擺法：遠超過上限' : '超過上限'; }
    else if (hold >= 0.8) { col = C.yellow; txt = w ? 'FeasibleCap：黃燈＋震動，手放慢' : '接近上限'; }
    else { col = C.green; txt = '跟得上'; }
    eg = pose(ghost, S.phi, -S.q2);
    if (S.after) { pose(after, S.after.phi, S.after.q2); after.g.style.display = ''; after.g.setAttribute('opacity', 0.55 * S.after.life / 48); } else after.g.style.display = 'none';
    e = pose(arm, S.phi, S.q2);
    [arm.a, arm.b].forEach(function (l) { l.setAttribute('stroke', col); }); arm.e.setAttribute('fill', col);
    DD.set(hand, { cx: px(S.x), cy: py(S.y) });
    DD.set(handT, { x: px(S.x) + 14, y: py(S.y) - 12 });
    vib.setAttribute('transform', 'translate(' + px(S.x) + ' ' + py(S.y) + ')');
    vib.style.display = w && hold >= 0.8 ? '' : 'none';
    if (showElbowLabels) { DD.set(upT, { x: e[0], y: e[1] - 18 }); DD.set(dnT, { x: eg[0] + 26, y: eg[1] + 30 }); }
    upT.style.display = dnT.style.display = showElbowLabels ? '' : 'none';
    if (S.mode === 'free') {
      var chase = S.sub === 'chase', gx = chase ? S.gx : S.x, gy = chase ? S.gy : S.y;
      handle.style.display = ''; handle.setAttribute('transform', 'translate(' + px(gx) + ' ' + py(gy) + ')');
      DD.set(goalLine, { x1: px(S.x), y1: py(S.y), x2: px(gx), y2: py(gy) }); goalLine.style.display = chase ? '' : 'none';
      pathEl.style.display = chase ? 'none' : '';
    } else { handle.style.display = 'none'; goalLine.style.display = 'none'; }
    for (i = 0; i < NH; i++) {
      x = CX0 + (CX1 - CX0) * i / (NH - 1);
      pts.push(x.toFixed(1) + ',' + cy(Math.min(S.hist[i], YMAX + 0.3)).toFixed(1));
      if (S.hist[i] > YMAX && nm < marks.length) { marks[nm].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + (cy(YMAX) - 3) + ')'); marks[nm].style.display = ''; nm++; }
    }
    for (i = nm; i < marks.length; i++) marks[i].style.display = 'none';
    trace.setAttribute('points', pts.join(' '));
    lamp.setAttribute('fill', col); statT.textContent = txt; statT.style.fill = col;
    numT.textContent = '現在 ' + num(S.ratio) + '　最近 4 秒最高 ' + num(mx);
  }
  function num(v) { return v >= 10 ? v.toFixed(0) : v.toFixed(2); }
  function setPath(p) { S.path = p; DD.set(pathEl, { cx: px(p.cx), cy: py(p.cy) }); }
  function settlePeak(frames) {                   // no animation: show the frame with the highest ratio of the first lap
    var best = -1, bi = 0, i;
    for (i = 0; i < frames; i++) { tick(); if (S.ratio > best + 1e-9) { best = S.ratio; bi = i; } }
    place(S.path.at(0));
    for (i = 0; i <= bi; i++) tick();
  }
  function start(o) {
    S.mode = o.mode; S.sub = o.sub || '';
    if (o.path) setPath(o.path);
    pathEl.style.display = o.path ? '' : 'none'; prevEl.style.display = o.prev ? '' : 'none';
    place(o.path ? o.path.at(0) : HOME);
    showElbowLabels = !!o.elbows;
    gChart.style.display = o.results ? 'none' : ''; gRes.style.display = o.results ? '' : 'none';
    fact1.textContent = o.f1 || ''; fact2.textContent = o.f2 || '';
    if (o.results) bars.forEach(function (b) { b.el.setAttribute('width', 0); });
    if (o.results) st.anim(900, function (t) { bars.forEach(function (b) { b.el.setAttribute('width', b.w * t); }); });
    if (o.mode === 'still') { render(); return; }
    if (DD.reduce) { settlePeak(o.mode === 'guide' ? PER * 2 : PER); render(); return; }
    var done = 0;
    st.loop(function (sec) {
      var want = Math.floor(sec * 60), n = Math.min(want - done, 8);
      done = want;
      while (n-- > 0) tick();
      render();
    });
  }
  function pick(i) { if (presets) presets.pick(i, true); }
  var PRE = [MID, EDGE, NEAR];

  var steps = st.stepper([
    { say: '同一個手的位置，手臂有兩種擺法：手肘朝上或朝下。',
      enter: function () { pick(-1); start({ mode: 'still', elbows: 1 }); } },
    { say: '人拿著夾爪畫一條順順的路徑，手臂在中間範圍跟得很輕鬆。',
      enter: function () { pick(-1); start({ mode: 'loop', path: MID }); } },
    { say: '同樣的路徑搬到手臂伸直的極限旁邊：手多伸一點點，關節就得轉很多，速度衝過上限。',
      enter: function () { pick(-1); start({ mode: 'loop', path: EDGE, prev: 1 }); } },
    { say: '如果每一格各自求解，解還可能突然跳到另一種擺法，手臂瞬間甩半圈。',
      enter: function () { pick(-1); start({ mode: 'flip', path: MID }); } },
    { say: 'FeasibleCap 在錄的當下每一格都檢查（60 Hz）：到上限的 0.8 就亮黃燈並震動，示範者當場修正（這裡是放慢）。',
      enter: function () { pick(-1); start({ mode: 'guide', path: EDGE, f1: 'FeasibleCap 每一格檢查四件事：', f2: '伸不伸得到、關節速度、自我碰撞、可操作度（manipulability）' }); } },
    { say: '結果：重播成功 16/20，沒有提示時是 10/20。但拋擲只有 6/10，速度尖峰太短，人來不及反應。',
      enter: function () { pick(-1); start({ mode: 'still', results: 1 }); } },
    { say: '自己拖手的位置試試看（手會用固定的速度跟過去），哪裡會變黃、變紅？',
      enter: function () { var p = pending < 0 ? 0 : pending; pending = -1; pick(p); start({ mode: 'free', sub: 'loop', path: PRE[p], f1: '拖藍色的手：手會用和前面一樣的速度，走向虛線圈的位置。', f2: '或按下面的按鈕，讓同一條路徑在三個地方各畫一次。' }); } }
  ]);
  presets = st.choice({ label: '同一條路徑放在', items: [{ label: '中間範圍', value: 0 }, { label: '伸直邊緣', value: 1 }, { label: '靠近基座', value: 2 }],
    onpick: function (v) {
      if (steps.current() !== 6 || DD.reduce) { pending = v; steps.go(6); return; }
      setPath(PRE[v]); S.sub = 'goto'; var p = PRE[v].at(0); S.gx = p[0]; S.gy = p[1];   // walk to the start of the path, then loop
    } });
  pick(-1);

  st.drag(handle, function (x, y) {
    if (S.mode !== 'free') return;
    S.gx = (clamp(x, 12, 388) - BX) / L; S.gy = (BY - clamp(y, 40, 408)) / L; S.sub = 'chase';
    pick(-1);
    if (DD.reduce) { for (var i = 0; i < 3000 && (S.x !== S.gx || S.y !== S.gy); i++) tick(); render(); }
  });
});

/* snowball: 模仿學習的誤差會滾雪球；人為介入（HG-DAgger）和強化學習（EXPO-FT）兩種修法。
 * 第 1–5 步的地圖是示意（簡化的誤差模型，固定種子）；第 6 步才是 EXPO-FT 論文的數字。 */
DD.register('snowball', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*MODEL-BEGIN  pure functions, no DOM (the seed list below was vetted by evaluating this block in node) */
  var M = (function () {
    var N = 40, X0 = 90, X1 = 810, YC = 204, TOP = 14, BOT = 384, GOALR = 18, NR = 10, HC = 4;
    function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function bump(s) { return Math.max(0, Math.sin(Math.PI * s)); }
    function cy(s) { return YC + 16 * Math.sin(2 * Math.PI * s); }           /* centre line of the demonstrations */
    function hw(s) { return 16 + 24 * Math.pow(bump(s), 0.5); }              /* half-width of the demo band */
    function hwW(s) { return hw(s) + 42 * Math.pow(bump(s), 0.35); }         /* after adding the human corrections */
    /* one policy step k → k+1. d = offset from the centre line (px), n = unit normal noise.
     * inside the demo band: small error, partly corrected. inside the correction fringe (wide only): weaker correction.
     * anywhere else the policy has no data: the error grows. */
    function step(d, k, n, wide) {
      var s0 = k / N, a = Math.abs(d), h = hw(s0);
      if (a <= h) return (0.86 * d / h + 0.26 * n) * hw((k + 1) / N);
      if (wide && a <= hwW(s0)) { var u = d / h, sg = u < 0 ? -1 : 1; return (u - 0.3 * (Math.abs(u) - 0.5) * sg + 0.5 * n) * hw((k + 1) / N); }
      return 1.13 * d + 3 * n;
    }
    function rollout(seed, idx, wide) {
      var r = rng(seed * 9973 + idx * 131 + 7), d = 0, k, s1, a1, y, ro = { d: [0], out: [false], end: N, ok: false, take: -1 };
      for (k = 0; k < N; k++) {
        d = step(d, k, gauss(r), wide);
        s1 = (k + 1) / N; a1 = Math.abs(d);
        ro.d.push(d);
        ro.out.push(a1 > (wide ? hwW(s1) : hw(s1)) && !(k + 1 === N && a1 <= GOALR));
        if (ro.take < 0 && a1 > hw(s1) + 0.5 * (hwW(s1) - hw(s1))) ro.take = k + 1;   /* where a human would take over */
        y = cy(s1) + d;
        if (y < TOP || y > BOT) { ro.end = k + 1; break; }                              /* left the map */
      }
      ro.ok = ro.end === N && Math.abs(d) <= GOALR;
      return ro;
    }
    /* the human steers back into the band: list of [k, d] */
    function correction(ro) {
      var k = ro.take, d = ro.d[k], pts = [[k, d]];
      while (k < N && Math.abs(d) > 0.45 * hw(k / N)) { k++; d *= 0.72; pts.push([k, d]); }
      return pts;
    }
    /* RL: from the first clearly drifted state of a failed rollout, at every decision draw 8 chunks from the base
     * policy and 8 edited ones (pulled toward the centre), and execute the chunk the scorer likes best.
     * Toy scorer: Q = −|offset at the end of the chunk|. */
    function rl(seed, base) {
      var k0 = -1, k, i, j;
      for (k = 1; k <= base.end; k++) if (Math.abs(base.d[k]) > hwW(k / N) + 12) { k0 = k; break; }
      if (k0 < 0) return null;
      var r = rng(seed * 9973 + 4242), d = base.d[k0], kk = k0, first = null, path = [d];
      while (kk < N) {
        var L = Math.min(HC, N - kk), cands = [], best = 0;
        for (i = 0; i < 16; i++) {
          var dd = d, pts = [d], bias = 5 * gauss(r), pull = 0.1 + 0.22 * r();
          for (j = 0; j < L; j++) {
            dd = step(dd, kk + j, 0, true) + bias;
            if (i >= 8) dd -= pull * dd;
            pts.push(dd);
          }
          cands.push(pts);
          if (Math.abs(pts[L]) < Math.abs(cands[best][L])) best = i;
        }
        if (!first) first = { k: kk, L: L, cands: cands, best: best };
        for (j = 1; j <= L; j++) path.push(cands[best][j]);
        d = cands[best][L]; kk += L;
      }
      return { k0: k0, first: first, path: path, ok: Math.abs(d) <= GOALR };
    }
    return { N: N, X0: X0, X1: X1, TOP: TOP, BOT: BOT, GOALR: GOALR, NR: NR, cy: cy, hw: hw, hwW: hwW, rollout: rollout, correction: correction, rl: rl };
  })();
  /*MODEL-END*/

  /* seeds vetted offline: step 2 has 4–6 of 10 successes, step 4 has 8–9, every step-2 failure has a takeover point
   * inside the widened band, and the first step-4 failure drifts mid-map and is rescued by the RL rule. */
  var SEEDS = [380, 372, 438, 337, 406, 474, 528, 577];
  var N = M.N, seedIdx = 0, narrow = [], wide = [], failIdx = 0, R = null;
  function compute() {
    var seed = SEEDS[seedIdx], i;
    narrow = []; wide = []; failIdx = -1;
    for (i = 0; i < M.NR; i++) { narrow.push(M.rollout(seed, i, false)); wide.push(M.rollout(seed, i, true)); if (failIdx < 0 && !wide[i].ok) failIdx = i; }
    R = failIdx < 0 ? null : M.rl(seed, wide[failIdx]);
  }
  function X(k) { return M.X0 + (M.X1 - M.X0) * k / N; }
  function Y(k, d) { return DD.clamp(M.cy(k / N) + d, M.TOP, M.BOT); }
  function P(k, d) { return X(k).toFixed(1) + ',' + Y(k, d).toFixed(1); }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }

  /* ---------- the map ---------- */
  var gMap = s('g', {}, svg);
  s('rect', { x: 24, y: M.TOP, width: 852, height: M.BOT - M.TOP, rx: 8, fill: '#10151c', stroke: C.line }, gMap);
  function bandD(f) {
    var a = [], b = [], i, n = 60, ss, x, c, w;
    for (i = 0; i <= n; i++) { ss = i / n; x = (M.X0 + (M.X1 - M.X0) * ss).toFixed(1); c = M.cy(ss); w = f(ss); a.push(x + ',' + (c - w).toFixed(1)); b.unshift(x + ',' + (c + w).toFixed(1)); }
    return 'M' + a.join(' L') + ' L' + b.join(' L') + ' Z';
  }
  var fringe = s('path', { fill: C.yellow, 'fill-opacity': 0.13, stroke: C.yellow, 'stroke-opacity': 0.75, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, gMap);
  function setFringe(t) { fringe.setAttribute('d', bandD(function (ss) { return DD.lerp(M.hw(ss), M.hwW(ss), t); })); show(fringe, t > 0.001); }
  var band = s('path', { d: bandD(M.hw), fill: C.blue, 'fill-opacity': 0.2, stroke: C.blue, 'stroke-opacity': 0.55, 'stroke-width': 1 }, gMap);
  var DEMO_U = [-0.78, -0.47, -0.16, 0.14, 0.45, 0.76], demos = [];
  DEMO_U.forEach(function (u, j) {
    var pts = [], i, ss;
    for (i = 0; i <= 60; i++) { ss = i / 60; pts.push(P(ss * N, M.hw(ss) * (u + 0.13 * Math.sin(2 * Math.PI * (1.4 * ss + j * 0.37))))); }
    demos.push({ el: s('path', { fill: 'none', stroke: C.blue, 'stroke-width': 1.4, 'stroke-opacity': 0.8 }, gMap), pts: pts });
  });
  function setDemos(t) { demos.forEach(function (d) { d.el.setAttribute('d', 'M' + d.pts.slice(0, Math.max(2, Math.round(t * 60) + 1)).join(' L')); }); }
  s('circle', { cx: M.X1, cy: M.cy(1), r: M.GOALR, fill: C.green, 'fill-opacity': 0.16, stroke: C.green, 'stroke-width': 2.5 }, gMap);
  s('circle', { cx: M.X0, cy: M.cy(0), r: 7, fill: C.ink }, gMap);
  T(gMap, M.X0, M.cy(0) + 42, '起點', 'lab', 'middle');
  tint(T(gMap, M.X1, M.cy(1) + 44, '目標', 'lab', 'middle'), C.green);
  T(gMap, 38, 36, '示意（簡化的誤差模型，不是論文資料）', 'sm');
  tint(T(gMap, 112, 104, '示範走過的地方（藍色帶）', 'lab'), C.blue);
  DD.line(gMap, 190, 112, 214, 176, C.blue, 1.2);
  T(gMap, 60, 364, '帶子以外：沒看過的狀態', 'lab');
  var gFr = s('g', {}, gMap);
  tint(T(gFr, 60, 330, '黃色：人為介入補上的資料', 'lab'), C.yellow);
  DD.line(gFr, 150, 314, 226, 282, C.yellow, 1.2);

  /* rollouts */
  var rolls = [], i;
  for (i = 0; i < M.NR; i++) {
    var g = s('g', {}, gMap);
    rolls.push({ g: g, pin: s('path', { fill: 'none', stroke: C.ink, 'stroke-width': 1.7, 'stroke-opacity': 0.9, 'stroke-linejoin': 'round' }, g),
      pout: s('path', { fill: 'none', stroke: C.red, 'stroke-width': 2.3, 'stroke-linecap': 'round' }, g),
      mark: s('path', { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g) });
  }
  function setMark(el, x, y, ok) {
    if (ok === null) { show(el, false); return; }
    show(el, true);
    el.setAttribute('stroke', ok ? C.green : C.red);
    el.setAttribute('d', ok ? 'M' + (x - 7) + ',' + y + ' L' + (x - 2) + ',' + (y + 6) + ' L' + (x + 8) + ',' + (y - 7)
      : 'M' + (x - 6) + ',' + (y - 6) + ' L' + (x + 6) + ',' + (y + 6) + ' M' + (x - 6) + ',' + (y + 6) + ' L' + (x + 6) + ',' + (y - 6));
  }
  /* draw rollout ro into slot i up to the (fractional) step index "last"; returns the tip [x, y] */
  function drawRoll(i, ro, last) {
    var e = rolls[i];
    if (!ro) { show(e.g, false); return null; }
    show(e.g, true);
    var kf = Math.floor(last), f = last - kf, k, kk, dd, a = P(0, ro.d[0]), b, din = 'M' + a, dout = '';
    for (k = 1; k <= kf + (f > 0 ? 1 : 0); k++) {
      if (k <= kf) { kk = k; dd = ro.d[k]; } else { kk = kf + f; dd = DD.lerp(ro.d[kf], ro.d[k], f); }
      b = P(kk, dd);
      din += ' L' + b;
      if (ro.out[k]) dout += 'M' + a + ' L' + b + ' ';
      a = b;
    }
    e.pin.setAttribute('d', din); e.pout.setAttribute('d', dout || 'M0,0');
    return a.split(',').map(Number);
  }
  /* all rollouts of a set at progress p (0..1). trunc: stop at the human takeover point. returns [successes, finished] */
  function drawSet(set, p, trunc) {
    var ok = 0, done = 0;
    set.forEach(function (ro, i) {
      var taken = trunc && ro.take > 0, lim = taken ? ro.take : ro.end, tip = drawRoll(i, ro, Math.min(p * N, lim));
      if (p * N >= lim && !taken) { setMark(rolls[i].mark, tip[0], DD.clamp(tip[1], M.TOP + 9, M.BOT - 9), ro.ok); done++; if (ro.ok) ok++; } else setMark(rolls[i].mark, 0, 0, null);
    });
    return [ok, done];
  }
  function hideRolls() { rolls.forEach(function (e) { show(e.g, false); }); }

  /* human corrections (yellow arrows) */
  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var mkY = s('marker', { id: 'dd-snowball-ah', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto' }, defs);
  s('path', { d: 'M0,0 L10,5 L0,10 z', fill: C.yellow }, mkY);
  var gYel = s('g', {}, gMap), yel = [];
  for (i = 0; i < M.NR; i++) {
    yel.push({ line: s('path', { fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'marker-end': 'url(#dd-snowball-ah)' }, gYel),
      dot: s('circle', { r: 4.5, fill: C.yellow }, gYel) });
  }
  function drawYel(t) {
    narrow.forEach(function (ro, i) {
      var e = yel[i];
      if (ro.take < 0 || t <= 0) { show(e.line, false); show(e.dot, false); return; }
      var pts = M.correction(ro), last = t * (pts.length - 1), kf = Math.floor(last), f = last - kf, d = 'M' + P(pts[0][0], pts[0][1]), k;
      for (k = 1; k <= kf; k++) d += ' L' + P(pts[k][0], pts[k][1]);
      if (f > 0) d += ' L' + P(pts[kf][0] + f, DD.lerp(pts[kf][1], pts[kf + 1][1], f));
      show(e.line, last > 0.2); show(e.dot, true);
      e.line.setAttribute('d', d);
      DD.set(e.dot, { cx: X(pts[0][0]), cy: Y(pts[0][0], pts[0][1]) });
    });
  }

  /* RL fan */
  var gRL = s('g', {}, gMap), cand = [];
  for (i = 0; i < 16; i++) cand.push(s('path', { fill: 'none', stroke: i < 8 ? C.blue : C.purple, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL));
  var cont = s('path', { fill: 'none', stroke: C.ink, 'stroke-width': 1.7, 'stroke-opacity': 0.9, 'stroke-linejoin': 'round' }, gRL);
  var chosen = s('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL);
  var ring = s('circle', { r: 8, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, gRL);
  var rlMark = s('path', { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL);
  var labBase = tint(T(gRL, 0, 0, '基礎策略 8 個', 'lab'), C.blue), labEdit = tint(T(gRL, 0, 0, '修正後 8 個', 'lab'), C.purple);
  function chunkD(k0, pts, t) {
    var last = t * (pts.length - 1), kf = Math.floor(last), f = last - kf, d = 'M' + P(k0, pts[0]), k;
    for (k = 1; k <= kf; k++) d += ' L' + P(k0 + k, pts[k]);
    if (f > 0) d += ' L' + P(k0 + kf + f, DD.lerp(pts[kf], pts[kf + 1], f));
    return d;
  }
  function drawRL(t) {
    var F = R.first, a = seg(t, 0, 0.22), b = seg(t, 0.24, 0.5), c = seg(t, 0.52, 0.64), e = seg(t, 0.66, 1), k, yb = 0, ye = 0, xe = X(F.k + F.L) + 18;
    hideRolls();
    drawRoll(0, wide[failIdx], a * R.k0); setMark(rolls[0].mark, 0, 0, null);
    show(gRL, a >= 1);
    DD.set(ring, { cx: X(R.k0), cy: Y(R.k0, R.path[0]) });
    for (k = 0; k < 16; k++) {
      cand[k].setAttribute('d', chunkD(F.k, F.cands[k], Math.max(b, 0.001)));
      op(cand[k], k === F.best ? 1 : DD.lerp(1, 0.7, c));
      if (k < 8) yb += Y(F.k + F.L, F.cands[k][F.L]) / 8; else ye += Y(F.k + F.L, F.cands[k][F.L]) / 8;
    }
    if (Math.abs(yb - ye) < 22) { k = (yb + ye) / 2; if (yb < ye) { yb = k - 11; ye = k + 11; } else { yb = k + 11; ye = k - 11; } }
    DD.set(labBase, { x: xe, y: DD.clamp(yb + 5, M.TOP + 22, M.BOT - 10) }); op(labBase, b);
    DD.set(labEdit, { x: xe, y: DD.clamp(ye + 5, M.TOP + 22, M.BOT - 10) }); op(labEdit, b);
    chosen.setAttribute('d', chunkD(F.k, F.cands[F.best], 1)); op(chosen, c);
    show(cont, e > 0);
    if (e > 0) cont.setAttribute('d', chunkD(R.k0 + F.L, R.path.slice(F.L), Math.max(e, 0.001)));
    setMark(rlMark, X(N), Y(N, R.path[R.path.length - 1]), e >= 1 ? R.ok : null);
  }

  /* status strip under the map */
  var cntLab = T(gMap, 30, 424, '成功', 'lab'), cntNum = T(gMap, 72, 427, '', 'big'), cntNote = T(gMap, 190, 424, '', 'sm');
  function counter(okDone, note) {
    show(cntLab, !!okDone); show(cntNum, !!okDone);
    if (okDone) cntNum.textContent = okDone[0] + ' / ' + M.NR;
    cntNote.textContent = note || ''; cntNote.setAttribute('x', okDone ? 190 : 30);
    cntNote.setAttribute('class', okDone ? 'sm' : 'lab');
  }
  function okCount(set) { return set.filter(function (r) { return r.ok; }).length; }

  /* ---------- step 6: the paper's numbers ---------- */
  var gBar = s('g', {}, svg), BX = 196, BW = 17;
  T(gBar, 30, 36, '論文數字 · EXPO-FT（arXiv 2605.25477）', 'hd');
  T(gBar, 30, 60, '舀糖果（Candy Scoop）任務：30 次試驗裡成功幾次。每個圓點是一次試驗。', 'sm');
  var ROWS = [{ name: '只模仿', sub: '監督式微調', v: 22, avg: '20.5', col: C.blue }, { name: '加人為介入', sub: 'HG-DAgger', v: 28, avg: '22.1', col: C.yellow }, { name: '再加強化學習', sub: 'EXPO-FT', v: 30, avg: '30', col: C.purple }];
  ROWS.forEach(function (r, j) {
    var y = 100 + j * 52, k;
    tint(T(gBar, 30, y + 1, r.name, 'lab'), r.col); T(gBar, 30, y + 19, r.sub, 'sm');
    r.dots = [];
    for (k = 0; k < 30; k++) r.dots.push(s('circle', { cx: BX + 8 + k * BW, cy: y + 2, r: 6, fill: r.col, stroke: C.dim, 'stroke-width': 1.2 }, gBar));
    T(gBar, 730, y + 11, r.v + ' / 30', 'big');
  });
  DD.line(gBar, 30, 250, 870, 250, C.line, 1);
  T(gBar, 30, 276, '8 個任務平均（每個任務 30 次）', 'sm');
  ROWS.forEach(function (r, j) {
    var y = 300 + j * 28;
    T(gBar, 30, y + 5, r.name, 'sm');
    s('rect', { x: BX, y: y - 5, width: 30 * BW, height: 10, rx: 3, fill: 'none', stroke: C.line }, gBar);
    r.bar = s('rect', { x: BX, y: y - 5, width: 0, height: 10, rx: 3, fill: r.col }, gBar);
    tint(T(gBar, 730, y + 5, r.avg + ' / 30', 'num'), C.ink);
  });
  T(gBar, 30, 404, '線上機器人資料：舀糖果 20 分鐘；8 個任務平均 19.1 分鐘。', 'sm');
  T(gBar, 30, 424, '起點是預訓練的 π0.5，先用 10–40 筆遙操作示範微調。', 'sm');
  function drawBars(t) {
    ROWS.forEach(function (r) {
      r.dots.forEach(function (d, k) { d.setAttribute('fill-opacity', k < Math.round(t * r.v) ? 1 : 0); d.setAttribute('stroke', k < Math.round(t * r.v) ? r.col : C.dim); });
      r.bar.setAttribute('width', (t * parseFloat(r.avg) * BW).toFixed(1));
    });
  }

  /* ---------- steps ---------- */
  var btn = null;
  function base(o) {     /* everything that is not animated in the step */
    show(gMap, !o.bars); show(gBar, !!o.bars);
    show(gFr, !!o.fringe); show(gYel, !!o.yel); show(gRL, false);
    if (!o.bars) setDemos(1);
    if (btn) btn.disabled = !o.rerun;
  }
  compute();
  var stp = st.stepper([
    { say: '模仿學習只看過示範走過的地方：這條藍色帶。', enter: function () {
      base({}); setFringe(0); hideRolls(); counter(null, '');
      st.anim(900, function (t) { setDemos(t); });
    } },
    { say: '上場時每一步都有一點誤差。走出藍色帶，就是沒看過的狀態，誤差越滾越大。', enter: function () {
      base({ rerun: true }); setFringe(0);
      st.anim(2400, function (t) { counter(drawSet(narrow, t, false), '10 次嘗試。紅色＝走到藍色帶以外的那幾段'); });
    } },
    { say: '辦法一，人為介入：快失敗時人接手拉回來，這段「偏掉時該怎麼做」的資料加回訓練。', enter: function () {
      base({ rerun: true, yel: true, fringe: true }); counter(null, '黃色箭頭：人接手後怎麼拉回來。這些片段變成新的訓練資料');
      drawSet(narrow, 1, true);
      st.anim(2200, function (t) { drawYel(seg(t, 0, 0.5)); setFringe(seg(t, 0.5, 1)); op(gFr, seg(t, 0.6, 1)); });
    } },
    { say: '用更寬的資料再訓練：偏掉也拉得回來，成功的變多。', enter: function () {
      base({ rerun: true, fringe: true }); setFringe(1); op(gFr, 1);
      st.anim(2400, function (t) { counter(drawSet(wide, t, false), '只用示範時是 ' + okCount(narrow) + ' / ' + M.NR + '（同一批誤差）'); });
    } },
    { say: '辦法二，強化學習：每一步先想 16 個候選動作，讓學出來的評分器挑分數最高的那個。', enter: function () {
      base({ rerun: true }); setFringe(1);
      counter(null, '粗白線：評分最高的候選，機器人照它走，下一步再重選');
      st.anim(3200, function (t) { drawRL(t); });
    } },
    { say: '論文數字：EXPO-FT 的舀糖果任務，30 次裡成功 22（只模仿）→ 28（加人為介入）→ 30（再加強化學習）。', enter: function () {
      base({ bars: true });
      st.anim(1400, function (t) { drawBars(t); });
    } }
  ]);
  btn = st.button('再跑一次', function () { seedIdx = (seedIdx + 1) % SEEDS.length; compute(); stp.go(stp.current()); });
  btn.disabled = true;
});

/* cotrain: 粗糙的模擬（形狀對、幅度偏高）加一點實機資料。
 * 第 1–5 步的圖是玩具模型（示意，固定種子）；第 6 步才是 Gotta Scoop 'Em All 論文的數字。 */
DD.register('cotrain', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*MODEL-BEGIN  pure functions, no DOM */
  var M = (function () {
    function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function clamp(v) { return Math.max(0, Math.min(100, v)); }
    function fTrue(x) { return 80 * (1 - Math.exp(-3.4 * x)); }          /* the hidden real response, in % */
    function fSim(x) { return Math.min(100, 1.3 * fTrue(x)); }           /* cheap simulation: right shape, 1.3× too big */
    var r = rng(20261208), sim = [], real = [], i, x, NMAX = 50;
    for (i = 0; i < 200; i++) { x = (i + r()) / 200; sim.push([x, clamp(fSim(x) + 1.8 * gauss(r))]); }
    /* real samples: the first 12 all sit in one stretch of the x range; later ones spread out a little more */
    for (i = 0; i < NMAX; i++) { x = (i < 12 || r() < 0.4) ? 0.27 + 0.36 * r() : 0.03 + 0.94 * r(); real.push([x, clamp(fTrue(x) + 5 * gauss(r))]); }
    function solve(A, b) {
      var n = b.length, i, j, k, p, t;
      for (i = 0; i < n; i++) {
        p = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
        t = A[i]; A[i] = A[p]; A[p] = t; t = b[i]; b[i] = b[p]; b[p] = t;
        for (j = i + 1; j < n; j++) { t = A[j][i] / A[i][i]; for (k = i; k < n; k++) A[j][k] -= t * A[i][k]; b[j] -= t * b[i]; }
      }
      for (i = n - 1; i >= 0; i--) { for (j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; }
      return b;
    }
    /* real only: polynomial of degree min(5, n − 1) in t = 2x − 1, least squares on the first n real samples */
    function fitOnly(n) {
      if (n < 1) return null;
      var p = Math.min(5, n - 1) + 1, A = [], b = [], i, j, k, t, pw;
      for (i = 0; i < p; i++) { A.push([]); b.push(0); for (j = 0; j < p; j++) A[i].push(i === j ? 1e-9 : 0); }
      for (k = 0; k < n; k++) {
        t = 2 * real[k][0] - 1; pw = [1]; for (i = 1; i < p; i++) pw.push(pw[i - 1] * t);
        for (i = 0; i < p; i++) { b[i] += pw[i] * real[k][1]; for (j = 0; j < p; j++) A[i][j] += pw[i] * pw[j]; }
      }
      return solve(A, b);
    }
    function predOnly(c, x) { var t = 2 * x - 1, v = 0, i; for (i = c.length - 1; i >= 0; i--) v = v * t + c[i]; return clamp(v); }
    /* together: y = a·fSim(x) + b, least squares on the first n real samples, with a weak pull toward a = 1, b = 0
     * (the simulated samples are still in the training set). n = 0 gives exactly the sim-only line. */
    function fitCo(n) {
      var sff = 100, sf = 0, s1 = 4, sfy = 100, sy = 0, k, f, y, det;
      for (k = 0; k < n; k++) { f = fSim(real[k][0]); y = real[k][1]; sff += f * f; sf += f; s1 += 1; sfy += f * y; sy += y; }
      det = sff * s1 - sf * sf;
      return [(sfy * s1 - sf * sy) / det, (sff * sy - sf * sfy) / det];
    }
    function predCo(ab, x) { return clamp(ab[0] * fSim(x) + ab[1]); }
    function rmse(fn) { var e = 0, i, d; for (i = 0; i <= 100; i++) { d = fn(i / 100) - fTrue(i / 100); e += d * d; } return Math.sqrt(e / 101); }
    var fits = [], n;
    for (n = 0; n <= NMAX; n++) (function (n) {
      var c = fitOnly(n), ab = fitCo(n);
      fits.push({ c: c, ab: ab, eOnly: c ? rmse(function (x) { return predOnly(c, x); }) : null, eCo: rmse(function (x) { return predCo(ab, x); }) });
    })(n);
    return { NMAX: NMAX, fTrue: fTrue, fSim: fSim, sim: sim, real: real, fits: fits, predOnly: predOnly, predCo: predCo, eSim: rmse(fSim) };
  })();
  /*MODEL-END*/

  var PX0 = 78, PX1 = 596, PY0 = 372, PY1 = 40, DEF_N = 12;
  function xp(x) { return PX0 + (PX1 - PX0) * x; }
  function yp(v) { return PY0 - (PY0 - PY1) * v / 100; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function lineD(fn, x0, x1) {
    var d = '', i, x;
    for (i = 0; i <= 120; i++) { x = x0 + (x1 - x0) * i / 120; d += (i ? ' L' : 'M') + xp(x).toFixed(1) + ',' + yp(fn(x)).toFixed(1); }
    return d;
  }
  function f1(v) { return v.toFixed(1); }

  /* ---------- plot ---------- */
  var gPlot = s('g', {}, svg), i;
  T(gPlot, PX0, 26, '示意，不是論文數據', 'sm');
  [0, 50, 100].forEach(function (v) {
    DD.line(gPlot, PX0, yp(v), PX1, yp(v), C.line, 1, v ? '3 5' : null);
    T(gPlot, PX0 - 8, yp(v) + 4, v + ' %', 'tk', 'end');
  });
  DD.line(gPlot, PX0, PY0, PX0, PY1, C.line, 1);
  T(gPlot, PX0, PY0 + 20, '小', 'sm', 'middle'); T(gPlot, PX1, PY0 + 20, '大', 'sm', 'middle');
  T(gPlot, (PX0 + PX1) / 2, PY0 + 46, '動作幅度（例如湯匙掃多遠）', 'lab', 'middle');
  s('text', { x: 0, y: 0, 'class': 'lab', 'text-anchor': 'middle', transform: 'translate(24,' + ((PY0 + PY1) / 2) + ') rotate(-90)' }, gPlot).textContent = '效果：被推走的顆粒比例';
  var simDots = M.sim.map(function (p) { return s('circle', { cx: xp(p[0]).toFixed(1), cy: yp(p[1]).toFixed(1), r: 1.9, fill: C.blue, 'fill-opacity': 0.75 }, gPlot); });
  var lTruth = s('path', { d: lineD(M.fTrue, 0, 1), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-dasharray': '7 6' }, gPlot);
  var lSim = s('path', { fill: 'none', stroke: C.blue, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, gPlot);
  var lOnly = s('path', { fill: 'none', stroke: C.orange, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, gPlot);
  var lCo = s('path', { fill: 'none', stroke: C.green, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, gPlot);
  var realDots = M.real.map(function (p) { return s('circle', { cx: xp(p[0]).toFixed(1), cy: yp(p[1]).toFixed(1), r: 5, fill: C.orange, stroke: '#10151c', 'stroke-width': 1.5 }, gPlot); });
  /* data labels, in the empty corner under the curves */
  var LX = xp(0.5);
  s('rect', { x: LX - 12, y: yp(22) - 20, width: 268, height: 34, rx: 5, fill: C.bg }, gPlot);
  s('circle', { cx: LX, cy: yp(22) - 5, r: 3, fill: C.blue }, gPlot);
  tint(T(gPlot, LX + 12, yp(22), '模擬資料：200 點代表 2,500 筆', 'lab'), C.blue);
  var gRealLab = s('g', {}, gPlot);
  s('rect', { x: LX - 12, y: yp(12) - 20, width: 268, height: 34, rx: 5, fill: C.bg }, gRealLab);
  s('circle', { cx: LX, cy: yp(12) - 5, r: 5, fill: C.orange }, gRealLab);
  var realLab = tint(T(gRealLab, LX + 12, yp(12), '', 'lab'), C.orange);

  /* ---------- right panel: the three fitted lines, their error, and error vs n ---------- */
  var RX = 628, RR = 886, gPan = s('g', {}, svg);
  var gErrHd = s('g', {}, gPan);
  T(gErrHd, RX, 44, '誤差', 'hd'); T(gErrHd, RX + 38, 44, '跟真實曲線平均差幾個百分點', 'sm');
  function row(y, col, name, dash) {
    var g = s('g', {}, gPan), l = DD.line(g, RX, y - 5, RX + 30, y - 5, col, 3, dash);
    return { g: g, l: l, name: tint(T(g, RX + 40, y, name, 'lab'), col), num: T(g, RR, y, '', 'num', 'end') };
  }
  var rSim = row(78, C.blue, '只用模擬'), rOnly = row(110, C.orange, '只用實機'), rCo = row(142, C.green, '一起訓練'), rTruth = row(196, '#ffffff', '真實（平常看不到）', '6 5');
  var coSub = T(rCo.g, RX + 40, 162, '', 'sm');
  var gIn = s('g', {}, gPan), IX0 = 664, IX1 = 880, IY0 = 342, IY1 = 246, EMAX = 60;
  function ix(n) { return IX0 + (IX1 - IX0) * n / M.NMAX; }
  function iy(e) { return IY0 - (IY0 - IY1) * Math.min(e, EMAX) / EMAX; }
  T(gIn, RX, 232, '誤差隨實機資料筆數的變化', 'sm');
  DD.line(gIn, IX0, IY0, IX1, IY0, C.line, 1); DD.line(gIn, IX0, IY0, IX0, IY1, C.line, 1);
  T(gIn, IX0 - 6, IY0 + 4, '0', 'tk', 'end'); T(gIn, IX0 - 6, IY1 + 4, String(EMAX), 'tk', 'end');
  T(gIn, IX0, IY0 + 18, '0', 'tk', 'middle'); T(gIn, IX1, IY0 + 18, '50 筆', 'tk', 'end');
  DD.line(gIn, IX0, iy(M.eSim), IX1, iy(M.eSim), C.blue, 2);
  (function () {
    var dO = '', dC = '', n;
    for (n = 0; n <= M.NMAX; n++) {
      dC += (n ? ' L' : 'M') + ix(n).toFixed(1) + ',' + iy(M.fits[n].eCo).toFixed(1);
      if (n >= 1) dO += (n > 1 ? ' L' : 'M') + ix(n).toFixed(1) + ',' + iy(M.fits[n].eOnly).toFixed(1);
    }
    s('path', { d: dO, fill: 'none', stroke: C.orange, 'stroke-width': 2, 'stroke-linejoin': 'round' }, gIn);
    s('path', { d: dC, fill: 'none', stroke: C.green, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, gIn);
  })();
  var inMark = DD.line(gIn, 0, IY0, 0, IY1, C.yellow, 1.5, '3 3');
  var inDotO = s('circle', { r: 4, fill: C.orange }, gIn), inDotC = s('circle', { r: 4, fill: C.green }, gIn);

  /* ---------- state → picture ---------- */
  var n = DEF_N, vis = {}, A = { sim: 1, real: 1, only: 1, co: 1, fade: 1 };
  function render() {
    var F = M.fits[n], k, ab = [DD.lerp(1, F.ab[0], A.co), DD.lerp(0, F.ab[1], A.co)];
    simDots.forEach(function (d, j) { op(d, M.sim[j][0] <= A.sim ? 1 : 0); });
    lSim.setAttribute('d', lineD(M.fSim, 0, Math.max(A.sim, 0.001)));
    for (k = 0; k < M.NMAX; k++) { show(realDots[k], vis.real && k < n); realDots[k].setAttribute('r', (5 * DD.clamp(A.real * Math.max(n, 1) - k, 0, 1)).toFixed(2)); }
    show(gRealLab, !!vis.real); realLab.textContent = '實機資料：' + n + ' 筆';
    show(lOnly, vis.only && n >= 1);
    if (vis.only && n >= 1) lOnly.setAttribute('d', lineD(function (x) { return M.predOnly(F.c, x); }, 0.45 - 0.45 * A.only, 0.45 + 0.55 * A.only));
    show(lCo, !!vis.co);
    if (vis.co) lCo.setAttribute('d', lineD(function (x) { return M.predCo(ab, x); }, 0, 1));
    show(lTruth, !!vis.truth); op(lTruth, A.fade);
    show(rSim.g, true); show(rOnly.g, !!vis.only); show(rCo.g, !!vis.co); show(rTruth.g, !!vis.truth); op(rTruth.g, A.fade);
    show(gErrHd, !!vis.err); op(gErrHd, A.fade);
    [rSim, rOnly, rCo].forEach(function (r) { show(r.num, !!vis.err); op(r.num, A.fade); });
    rSim.num.textContent = f1(M.eSim); rOnly.num.textContent = n >= 1 ? f1(F.eOnly) : '沒有資料'; rCo.num.textContent = f1(F.eCo);
    coSub.textContent = '＝ 模擬曲線 × ' + F.ab[0].toFixed(2) + (F.ab[1] < 0 ? ' − ' : ' + ') + f1(Math.abs(F.ab[1]));
    show(gIn, !!vis.inset); op(gIn, vis.inset ? A.fade2 : 1);
    DD.set(inMark, { x1: ix(n), x2: ix(n) }); DD.set(inDotC, { cx: ix(n), cy: iy(F.eCo) });
    show(inDotO, n >= 1); if (n >= 1) DD.set(inDotO, { cx: ix(n), cy: iy(F.eOnly) });
  }

  /* ---------- step 6: the paper's numbers ---------- */
  var gBar = s('g', {}, svg), BX = 196, BS = 14;
  T(gBar, 40, 38, "論文數字 · Gotta Scoop 'Em All", 'hd');
  T(gBar, 40, 62, '機器人用湯匙把堅果舀出容器。2,500 筆模擬加 50 筆實機一起訓練，動作預算 18 步。', 'sm');
  tint(T(gBar, 40, 108, '一起訓練，舀出的杏仁', 'lab'), C.green);
  T(gBar, 240, 112, '100 %', 'big');
  T(gBar, 40, 152, '最後舀出的量，比其他做法多幾個百分點（深色：杏仁，淺色：開心果）', 'lab');
  var BARS = [{ name: '比啟發式', a: '29.7', p: '25.3' }, { name: '比只用實機', a: '26.5', p: '18.9' }, { name: '比只用模擬', a: '13.8', p: '7.5' }];
  BARS.forEach(function (b, j) {
    var y = 180 + j * 58;
    T(gBar, 40, y + 15, b.name, 'lab');
    b.ra = s('rect', { x: BX, y: y, width: 0, height: 20, rx: 3, fill: C.green }, gBar);
    b.rp = s('rect', { x: BX, y: y + 26, width: 0, height: 12, rx: 3, fill: C.green, 'fill-opacity': 0.45 }, gBar);
    T(gBar, BX + parseFloat(b.a) * BS + 10, y + 16, '+' + b.a, 'num');
    T(gBar, BX + parseFloat(b.p) * BS + 10, y + 37, '開心果 +' + b.p, 'sm');
  });
  DD.line(gBar, BX, 172, BX, 356, C.line, 1);
  T(gBar, 40, 388, '論文也寫到：只用模擬的模型一直高估動作的效果。', 'sm');
  T(gBar, 40, 410, '沒有測米粒這麼小的顆粒。', 'sm');
  function drawBars(t) { BARS.forEach(function (b) { b.ra.setAttribute('width', (t * parseFloat(b.a) * BS).toFixed(1)); b.rp.setAttribute('width', (t * parseFloat(b.p) * BS).toFixed(1)); }); }

  /* ---------- steps ---------- */
  var sl = null;
  function base(o) {     /* everything that is not animated in the step; n always returns to the default */
    show(gPlot, !o.bars); show(gPan, !o.bars); show(gBar, !!o.bars);
    vis = o; A = { sim: 1, real: 1, only: 1, co: 1, fade: 1, fade2: 1 };
    if (sl) { sl.el.disabled = !o.real || !!o.bars; sl.set(DEF_N); } else { n = DEF_N; render(); }
  }
  st.stepper([
    { say: '模擬很便宜，要幾千筆都有。但顆粒被簡化成一顆顆硬球，結果形狀對、幅度偏高。', enter: function () {
      base({}); st.anim(1000, function (t) { A.sim = t; render(); });
    } },
    { say: '實機資料才準，可是很貴，筆數很少，還集中在某一段。', enter: function () {
      base({ real: true }); st.anim(1200, function (t) { A.real = t; render(); });
    } },
    { say: '只用實機資料訓練：有資料的地方還行，沒資料的地方亂飄。', enter: function () {
      base({ real: true, only: true }); st.anim(1400, function (t) { A.only = t; render(); });
    } },
    { say: '兩種一起訓練：模擬給形狀，實機資料把高度拉回來。', enter: function () {
      base({ real: true, only: true, co: true, truth: true, err: true });
      st.anim(2200, function (t) { A.co = seg(t, 0.1, 0.7); A.fade = seg(t, 0.7, 1); render(); });
    } },
    { say: '拉滑桿改變實機資料筆數：綠線很快就貼近真實；橘線要很多資料才追得上。', enter: function () {
      base({ real: true, only: true, co: true, truth: true, err: true, inset: true });
      st.anim(700, function (t) { A.fade2 = t; render(); });
    } },
    { say: "論文數字：Gotta Scoop 'Em All，2,500 筆模擬加 50 筆實機，18 步內把杏仁舀完，舀出的量比只用模擬多 13.8 個百分點。", enter: function () {
      base({ bars: true }); st.anim(1200, function (t) { drawBars(t); });
    } }
  ]);
  sl = st.slider({ label: '實機資料筆數', min: 0, max: M.NMAX, step: 1, value: DEF_N, fmt: function (v) { return v + ' 筆'; }, oninput: function (v) { n = v; render(); } });
  sl.fire(); sl.el.disabled = true;
});
