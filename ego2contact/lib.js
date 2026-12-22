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
  /* one arrow-head marker per colour per svg, reused: redraw-heavy widgets would otherwise pile up <marker>s */
  function arrow(svg, parent, x1, y1, x2, y2, color, w) {
    var col = color || C.mute, cache = svg.__ddMarkers || (svg.__ddMarkers = {}), id = cache[col];
    if (!id) {
      var defs = svg.querySelector('defs') || s('defs', {}, svg);
      id = cache[col] = 'dd-ah-' + (++arrowSeq);
      var m = s('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      s('path', { d: 'M0,0 L10,5 L0,10 z', fill: col }, m);
    }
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
