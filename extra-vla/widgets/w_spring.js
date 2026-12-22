/* spring: a compliant joint behaves like a spring around its commanded position.
 * Real: K = 1000 Nm/rad (paper, both robots), so torque [Nm] = K * offset [rad] = offset [mrad].
 * Real: Table B.1 R^2(Delta). Illustrative: the one-joint scene and the x7 angle exaggeration (示意). */
DD.register('spring', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var K = 1000, VIS = 10, J = { x: 90, y: 110 }, L = 380, FING = 50, YS = 222;
  var TH_S = Math.asin((YS - FING - J.y) / L);          /* link angle at which the fingertip touches the table */
  function tipOf(th) { var t = { x: J.x + L * Math.cos(th), y: J.y + L * Math.sin(th) }; return { tip: t, f: { x: t.x, y: t.y + FING } }; }
  function tint(el, c) { el.style.fill = c; return el; }

  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  /* slider (step 3 only) */
  var cur = { dm: 0 };   /* command beyond the surface, in mrad (negative = above) */
  var sl = st.slider({ label: '指令超過桌面', min: -10, max: 25, step: 0.5, value: 12, fmt: function (v) { return v.toFixed(1) + ' mrad'; },
    oninput: function (v) { cur.dm = v; if (live) live(v); } });
  var slEl = sl.el.parentNode; slEl.style.display = 'none';
  var live = null;

  function scene(withPanel) {
    clear();
    var g = {};
    s('rect', { x: 250, y: YS, width: 320, height: 92, fill: '#1c2330', stroke: C.mute, 'stroke-width': 1.2 }, root);
    T(root, 244, YS + 64, '桌面：指令可以', 'sm', 'end'); T(root, 244, YS + 82, '穿進去，手臂不行', 'sm', 'end');
    s('rect', { x: J.x - 30, y: J.y - 22, width: 26, height: 230, rx: 4, fill: '#2a3140', stroke: C.line }, root);
    T(root, 20, 434, '單一關節示意；角度放大 10 倍顯示', 'sm');
    g.spring = s('path', { d: '', fill: 'none', stroke: C.yellow, 'stroke-width': 2.2 }, root);
    g.rl = DD.line(root, 0, 0, 0, 0, '#6e7681', 14); g.rf = DD.line(root, 0, 0, 0, 0, '#c9d1d9', 9);
    g.gl = DD.line(root, 0, 0, 0, 0, C.orange, 3, '8 6'); g.gf = DD.line(root, 0, 0, 0, 0, C.orange, 3, '8 6');
    g.gh = s('circle', { r: 9, fill: C.orange, opacity: 0.9 }, root);
    g.j = s('circle', { cx: J.x, cy: J.y, r: 12, fill: '#c9d1d9' }, root);
    g.rd = s('circle', { r: 5, fill: C.blue, 'pointer-events': 'none' }, root);
    [g.spring, g.rl, g.rf, g.j].forEach(function (el) { el.setAttribute('pointer-events', 'none'); });
    tint(T(root, 20, 30, '橘色虛線＝指令', 'lab'), C.orange);
    tint(T(root, 150, 30, '灰色手臂＋藍點＝實際到達', 'lab'), C.blue);
    g.tag = T(root, 590, 200, '', 'sm');
    if (withPanel) {
      var px = 616;
      s('rect', { x: px - 20, y: 52, width: 290, height: 300, rx: 10, fill: '#10151c', stroke: C.line }, root);
      T(root, px, 80, '|Δ|：指令與到達的差', 'lab');
      g.dv = T(root, px, 116, '', 'big'); g.dv.style.fill = C.yellow;
      g.deg = T(root, px, 138, '', 'sm');
      T(root, px, 178, '外力矩大小 ≈ K × |Δ|', 'lab');
      g.tv = T(root, px, 214, '', 'big'); g.tv.style.fill = C.yellow;
      s('rect', { x: px, y: 232, width: 260, height: 16, rx: 4, fill: '#1c2330', stroke: C.line }, root);
      g.bar = s('rect', { x: px, y: 232, width: 0, height: 16, rx: 4, fill: C.red }, root);
      [0, 10, 20].forEach(function (v) { T(root, px + v / 25 * 260, 266, v + ' Nm', 'tk', 'middle'); });
      T(root, px, 300, 'K = 1000 Nm/rad（論文兩台手臂）', 'num').style.fontSize = '13px';
      T(root, px, 322, '所以 1 mrad 的差 ≈ 1 Nm（本站換算）', 'sm');
    }
    return g;
  }
  function zig(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 3) return '';
    var ux = dx / len, uy = dy / len, nx = -uy, ny = ux, n = 8, d = 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1), k;
    for (k = 1; k < n; k++) { var w = (k % 2 ? 7 : -7), t = k / n; d += ' L' + (a.x + dx * t + nx * w).toFixed(1) + ' ' + (a.y + dy * t + ny * w).toFixed(1); }
    return d + ' L' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
  }
  /* thc, th: visual link angles of command and reached; dmrad: real offset shown in the panel */
  function pose(g, thc, th, dmrad) {
    var c = tipOf(thc), r = tipOf(th);
    DD.set(g.gl, { x1: J.x, y1: J.y, x2: c.tip.x, y2: c.tip.y }); DD.set(g.gf, { x1: c.tip.x, y1: c.tip.y, x2: c.f.x, y2: c.f.y });
    DD.set(g.gh, { cx: c.f.x, cy: c.f.y });
    DD.set(g.rl, { x1: J.x, y1: J.y, x2: r.tip.x, y2: r.tip.y }); DD.set(g.rf, { x1: r.tip.x, y1: r.tip.y, x2: r.f.x, y2: r.f.y });
    DD.set(g.rd, { cx: r.f.x, cy: r.f.y });
    g.spring.setAttribute('d', dmrad > 0.05 ? zig(r.f, c.f) : '');
    if (g.dv) {
      var d = Math.max(dmrad, 0);
      g.dv.textContent = d.toFixed(1) + ' mrad';
      g.deg.textContent = '≈ ' + (d * 0.0573).toFixed(2) + '°（實際角度很小）';
      g.tv.textContent = '≈ ' + (K * d / 1000).toFixed(1) + ' Nm';
      g.bar.setAttribute('width', (Math.min(d, 25) / 25 * 260).toFixed(1));
    }
    g.tag.textContent = dmrad > 0.05 ? '← 彈簧被拉長' : '';
    DD.set(g.tag, { x: Math.max(c.f.x, r.f.x) + 16, y: (c.f.y + r.f.y) / 2 + 4 });
  }
  function fromMrad(dm) { var thc = TH_S + VIS * dm / 1000; return { thc: thc, th: Math.min(thc, TH_S), d: Math.max(dm, 0) }; }

  var steps = [
    { say: '柔順控制的手臂，像被一根彈簧拉向「指令位置」。在空中沒有東西擋，手臂很快就跟上：指令（橘色虛線）和到達（灰色手臂與藍點）幾乎重合。',
      enter: function () {
        slEl.style.display = 'none'; live = null;
        var g = scene(true);
        st.anim(1800, function (t) { var th = DD.lerp(-0.12, TH_S - 0.06, t); pose(g, th, th, 0); });
      } },
    { say: '碰到桌面後，手臂停住了，但指令還可以繼續往下給。指令和到達之間多出來的那一段，就是彈簧被拉長的量。',
      enter: function () {
        slEl.style.display = 'none'; live = null;
        var g = scene(true);
        st.anim(2000, function (t) { var dm = DD.lerp(-8, 12, t), p = fromMrad(dm); pose(g, p.thc, p.th, p.d); });
      } },
    { say: '彈簧拉多長，就壓多大力：外力矩的大小 ≈ 剛度 K × 差距的大小 |Δ|。論文兩台手臂的關節剛度都設成 K = 1000 Nm/rad，換算下來每差 1 mrad（約 0.06°）就多約 1 Nm。拖拉滑桿或圖上的橘點試試：指令沒超過桌面時，差距是 0，也就沒有力。',
      enter: function () {
        slEl.style.display = '';
        var g = scene(true);
        live = function (v) { var p = fromMrad(v); pose(g, p.thc, p.th, p.d); };
        st.drag(g.gh, function (x, y) {
          var sn = DD.clamp((y - FING - J.y) / L, -0.99, 0.99), thc = Math.asin(sn);
          var dm = DD.clamp((thc - TH_S) / VIS * 1000, -10, 25);
          sl.set(Math.round(dm * 2) / 2);
        });
        sl.set(12);
      } },
    { say: '反過來讀：只要同時記下指令和到達，兩者的差就記錄了力。論文寫成 Δ ≈ −K⁻¹τ_ext：負號表示外力矩（環境推手臂的力矩）方向和偏移相反，外力把手臂往回推。也就是說，示範資料裡早就藏著操作員壓了多大力。',
      enter: function () {
        slEl.style.display = 'none'; live = null;
        var g = scene(true), p = fromMrad(12);
        pose(g, p.thc, p.th, p.d);
        var bx = 40, by = 330;
        s('rect', { x: bx - 16, y: by - 4, width: 540, height: 88, rx: 10, fill: '#10151c', stroke: C.yellow, 'stroke-width': 1.2 }, root);
        T(root, bx, by + 24, '論文式 (4)：', 'lab');
        T(root, bx + 100, by + 26, 'Δ ≈ −K⁻¹ · τ_ext', 'num').style.fontSize = '20px';
        T(root, bx, by + 52, '偏移大小 ≈ 外力矩大小 ÷ 剛度，方向相反', 'lab');
        T(root, bx, by + 74, '條件：接觸時手臂幾乎不動（準靜態），控制器像線性彈簧', 'sm');
      } },
    { say: '這只是理想模型嗎？論文直接拿示範資料檢查：只用 K 換算、不另外擬合，在 iiwa 上可以解釋插頭 93%、USB 90% 的差距；按鈕只有 70%，因為按壓時指令本身還在動。UR5e 用的是導納控制，力跟位置之間有延遲，約 74～78%。',
      enter: function () {
        slEl.style.display = 'none'; live = null;
        var g = scene(false), p = fromMrad(12);
        pose(g, p.thc, p.th, p.d);
        var px = 596, py = 52;
        s('rect', { x: px, y: py, width: 290, height: 330, rx: 10, fill: '#10151c', stroke: C.line }, root);
        T(root, px + 14, py + 26, '用 K 換算能解釋多少差距', 'hd');
        T(root, px + 14, py + 46, '附錄表 B.1：近端關節、接觸影格', 'sm');
        T(root, px + 14, py + 64, '未中心化 R²(Δ)，直接用設定的 K、不擬合', 'sm');
        var rows = [['iiwa 插頭', 0.93], ['iiwa USB', 0.90], ['iiwa 按鈕', 0.70], ['UR5e 插頭', 0.74], ['UR5e 按鈕', 0.78]];
        var x0 = px + 92, W = 150;
        rows.forEach(function (r, i) {
          var y = py + 90 + i * 42;
          T(root, px + 14, y + 13, r[0], 'lab');
          s('rect', { x: x0, y: y, width: W, height: 18, rx: 3, fill: '#1c2330' }, root);
          var b = s('rect', { x: x0, y: y, width: 0, height: 18, rx: 3, fill: i < 3 ? C.blue : C.purple }, root);
          T(root, x0 + W + 8, y + 14, r[1].toFixed(2), 'num');
          st.anim(700, function (t) { b.setAttribute('width', (W * r[1] * t).toFixed(1)); });
        });
        T(root, px + 14, py + 312, '1 ＝ 完全吻合；iiwa 阻抗控制、UR5e 導納控制', 'sm');
      } }
  ];
  st.stepper(steps);
  st.bar.appendChild(slEl);
});
