/* s_sim: how one simulated tactile frame is computed (VT-Refine, arXiv 2510.14930, and the two released code bases).
 * 2D side view: one row of 12 taxels at 2 mm pitch (paper/code numbers) and a round object (radius 6 mm, 示意) that the
 * reader drags. Steps 3-5 evaluate three formulas exactly as written in their source:
 *   release code  tactile_sensor.py: depth = clamp(-sdf, 0); fn_norm = K_N * depth (K_N = 1.0); reported = (fn + ft) projected on the pad normal;
 *                 ft (tangential, K_T = 0.1, MU = 2.0) is 0 here because the toy object does not slide
 *   paper eq. (supp B.2):            f_n = -(k_n d + k_d d_dot), k_n = 1.0, k_d = 3e-3. Step 4 shows the scalar q = k_n d + k_d d_dot only
 *                 (no force arrows: the paper's sign convention is not consistent, see FACTS B)
 *   Isaac Lab port:                  fn = clamp(stiffness * penetration, 0, max_force) / max_force, 5000 and 10
 * The object's position is kinematic here (示意); in the simulators the physics engine decides how deep it goes. */
DD.register('s_sim', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var PX = 28, XC = 450, YS = 290, R = 6, NT = 12, PITCH = 2;      /* px per mm; taxel-plane y; object radius mm */
  var BARMAX = 100, SC = 45;                                      /* bars: 45 px per 1e-3 (or per mm of depth) */
  var S = { mode: 0, cx: 0, pen: 1, kn: 1, kd: 0.003, v: 10 }, busy = false;

  var defs = s('defs', {}, svg);
  var clip = s('clipPath', { id: 'ssim-clip' }, defs);
  s('rect', { x: 0, y: 84, width: 900, height: 436 }, clip);
  /* the object is a persistent node (it must survive re-renders while it is being dragged); everything else is redrawn */
  var gobj = s('g', { 'clip-path': 'url(#ssim-clip)' }, svg);
  var obj = s('circle', { r: 6 * 28, fill: 'rgba(131,193,103,0.16)', stroke: C.green, 'stroke-width': 2 }, gobj);
  var objLab = T(gobj, 0, 0, '物體（可拖）', 'sm', 'middle'); objLab.style.fill = C.green; objLab.style.pointerEvents = 'none';
  var root = s('g', {}, svg);
  root.style.pointerEvents = 'none';
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }
  function tx(i) { return XC + ((i - (NT - 1) / 2) * PITCH) * PX; }
  function f2(v) { return v.toFixed(2); }
  /* one line of text whose pieces have their own colours: arr = [[string, colour or null], …] */
  function parts(x, y, cls, arr) {
    var t = s('text', { x: x, y: y, 'class': cls }, root);
    arr.forEach(function (a) { var ts = s('tspan', {}, t); ts.textContent = a[0]; if (a[1]) ts.style.fill = a[1]; });
    return t;
  }

  /*FMT-BEGIN*/
  /* Pure geometry and the "line 3" strings. tools/check_s.py runs this block in node for every slider step and checks that
   * every equation printed here is true for the numbers AS DISPLAYED (each line computes its result from the rounded
   * operands it prints, never from hidden unrounded values). */
  function ddSimFmt() {
    var R = 6, NT = 12, PITCH = 2;
    /* geometry of the row; all lengths in mm. (nx, ny): object's outward normal, ny > 0 points into the pad */
    function row(cx, pen) {
      var out = [], i, x, dx, dy, dist;
      for (i = 0; i < NT; i++) {
        x = (i - (NT - 1) / 2) * PITCH;
        dx = x - cx; dy = R - pen;                   /* taxel relative to the object's centre; the centre is dy above the taxel line */
        dist = Math.sqrt(dx * dx + dy * dy);
        out.push({ x: x, sdf: dist - R, depth: Math.max(R - dist, 0), nx: dx / dist, ny: dy / dist });
      }
      return out;
    }
    /* the taxel with the smallest signed distance: the deepest one, or the nearest one when nothing touches */
    function pick(rw) { var k = 0, i; for (i = 1; i < rw.length; i++) if (rw[i].sdf < rw[k].sdf) k = i; return k; }
    function sg(v, n) { var r = Math.abs(v).toFixed(n); return (Number(r) === 0 ? '' : v < 0 ? '−' : '+') + r; }
    function dm(p) { return (p.depth / 1000).toFixed(6); }                    /* depth in metres, as displayed */
    function sdfLine(p) {
      var r = Number(p.sdf.toFixed(3)), d = Math.max(-r, 0);
      return (r < 0 ? '最深的點' : '最近的點（還沒碰到）') + '：signed_distance = ' + sg(r, 3) + ' mm → depth = ' + d.toFixed(3) + ' mm' + (r < 0 ? '；在外面的點 depth = 0' : '');
    }
    function springLine(p, kn) {
      var tag = '目前 K_N = ' + kn.toFixed(1) + (Math.abs(kn - 1) < 1e-9 ? '（程式值）' : '（示意值）') + '　';
      if (p.depth <= 0) return tag + '全部未接觸：depth = 0，讀值 0';
      var D = dm(p), prod = (Math.round(kn * 10) * Math.round(Number(D) * 1e6) / 1e7).toFixed(7), c = p.ny.toFixed(3);
      return tag + '最深的點：fn_norm = ' + kn.toFixed(1) + ' × ' + D + ' = ' + prod + '；讀值 ≈ fn_norm × 投影係數 ' + c + ' ≈ ' + (Number(prod) * Number(c)).toFixed(6);
    }
    /* paper formula terms at one taxel, in units of 1e-3, k_n = 1.0 (paper value); v in mm/s, pressing in positive */
    function damper(p, kd, v) {
      if (p.depth <= 0) return null;
      var sp = p.depth.toFixed(3), d = kd * v * p.ny, da = sg(d, 3), dn = Number(da.replace('−', '-'));
      return { sp: sp, da: da, neg: dn < 0, pct: Number(sp) > 0 ? String(Math.round(100 * dn / Number(sp))).replace('-', '−') + '%' : null };
    }
    /* q (in units of 1e-3) as printed under one taxel: 2 decimals; 3 when that would print as zero; never a signed zero.
     * s is the sign of the PRINTED number (it picks the colour). */
    function qText(q) {
      var a = Math.abs(q), r = a.toFixed(2);
      if (Number(r) === 0) r = a.toFixed(3);
      if (Number(r) === 0) return { t: '0.00', s: 0 };
      return { t: (q < 0 ? '−' : '') + r, s: q < 0 ? -1 : 1 };
    }
    function portVal(p) { return Math.min(5000 * Number(dm(p)), 10) / 10; }
    function portLine(p) {
      var head = 'stiffness = 5000、max_force = 10：穿過取樣面 2 mm 就飽和。';
      if (p.depth <= 0) return head + '全部未接觸：讀值 0';
      return head + '最深的點：min(5000 × ' + dm(p) + ', 10) ÷ 10 = ' + portVal(p).toFixed(4);
    }
    return { row: row, pick: pick, sg: sg, sdfLine: sdfLine, springLine: springLine, damper: damper, qText: qText, portVal: portVal, portLine: portLine };
  }
  /*FMT-END*/
  var F = ddSimFmt();

  var TITLES = ['① 感測墊 = 一排排的取樣點', '② 每個點查一次物體的符號距離（SDF）', '③ 公開程式（VT-Refine，Isaac Gym）：法向力只有彈簧',
    '④ 論文公式：彈簧並聯阻尼（Kelvin–Voigt）', '⑤ Isaac Lab 移植版：另一條公式'];
  var SRC = ['論文 Sec. 3、aloha.py', 'tactile_sensor.py', 'tactile_sensor.py', '論文 Sec. 3、補充 B.2', 'warp_sdf_tactile_sensor.py、aloha_tactile_cfg.py'];
  var FORM = ['12 × 32 點、間距 2 mm', 'depth = (−1.0 × signed_distance).clamp(min=0.0)', 'fn_norm = K_N × depth　　fn = fn_norm × normal　　程式值 K_N = 1.0',
    'f_n = −(k_n·d + k_d·ḋ)·n　　論文值 k_n = 1.0，k_d = 3×10⁻³', 'fn = clamp(stiffness × penetration, 0, max_force) ÷ max_force'];

  function render() {
    clear();
    var m = S.mode, rw = F.row(S.cx, S.pen), t, deep = F.pick(rw), face = m === 4 ? YS + 1.4 * PX : YS, BAR0 = m === 4 ? 366 : 340;

    T(root, 20, 26, TITLES[m], 'hd');
    T(root, 880, 26, '來源：' + SRC[m], 'sm', 'end');
    T(root, 20, 52, FORM[m], 'num');

    /* object (clipped at the top so it never covers the header) */
    var ocx = XC + S.cx * PX, ocy = YS - (R - S.pen) * PX;
    DD.set(obj, { cx: ocx.toFixed(1), cy: ocy.toFixed(1) });
    DD.set(objLab, { x: ocx.toFixed(1), y: Math.max(ocy - 40, 108).toFixed(1) });

    /* pad body (only the part near its face is drawn) */
    s('rect', { x: 104, y: face, width: 692, height: 22, fill: '#2a2f38', stroke: C.orange, 'stroke-width': 1.2 }, root);
    tint(T(root, 100, face + 16, '墊子', 'sm', 'end'), C.orange);
    if (m === 4) {
      DD.line(root, 104, YS, 796, YS, C.blue, 1, '4 5');
      DD.line(root, 826, YS, 826, face, C.mute, 1.5);
      DD.line(root, 820, YS, 832, YS, C.mute, 1.5); DD.line(root, 820, face, 832, face, C.mute, 1.5);
      T(root, 838, YS + 16, '1.4', 'num'); T(root, 838, YS + 33, 'mm', 'sm');
      tint(T(root, 100, YS + 4, '取樣面', 'sm', 'end'), C.blue);
    }

    /* SDF lines (step 2) */
    if (m === 1) rw.forEach(function (p, k) {
      var x = tx(k), sx = x - p.nx * p.sdf * PX, sy = YS + p.ny * p.sdf * PX - 0, inside = p.sdf < 0;
      /* nearest surface point = taxel moved by -sdf along the outward normal (nx, ny); screen y grows downward and ny > 0 means "down" */
      DD.line(root, x, YS, sx, YS - p.ny * p.sdf * PX, inside ? C.blue : C.dim, inside ? 2.5 : 1);
      s('circle', { cx: sx.toFixed(1), cy: (YS - p.ny * p.sdf * PX).toFixed(1), r: 2.5, fill: inside ? C.blue : C.dim }, root);
    });

    /* spring force arrows along the object's outward normal (step 3 only; step 4 shows the scalar q, no direction) */
    if (m === 2) rw.forEach(function (p, k) {
      if (p.depth <= 0) return;
      var L = Math.min(34 * S.kn * p.depth, 38);
      if (L > 5) DD.arrow(svg, root, tx(k), YS, tx(k) + p.nx * L, YS + p.ny * L, C.blue, 2);
    });

    /* taxels */
    rw.forEach(function (p, k) {
      s('circle', { cx: tx(k), cy: YS, r: 5, fill: p.depth > 0 && m > 0 ? '#ffffff' : C.blue, stroke: C.blue, 'stroke-width': 2 }, root);
    });

    /* step 1: pitch dimension + top-view inset */
    if (m === 0) {
      DD.line(root, tx(8), YS - 20, tx(9), YS - 20, C.mute, 1.5);
      DD.line(root, tx(8), YS - 26, tx(8), YS - 14, C.mute, 1.5); DD.line(root, tx(9), YS - 26, tx(9), YS - 14, C.mute, 1.5);
      T(root, (tx(8) + tx(9)) / 2, YS - 30, '2 mm', 'num', 'middle');
      T(root, XC, YS + 50, '這一排 12 點（側面）', 'lab', 'middle');
      var IX = 640, IY = 112, a, b;
      s('rect', { x: IX - 14, y: IY - 30, width: 250, height: 150, rx: 8, fill: '#10151c', stroke: C.line }, root);
      T(root, IX, IY - 10, '從正上方看一片感測墊', 'sm');
      for (a = 0; a < 32; a++) for (b = 0; b < 12; b++)
        s('circle', { cx: IX + 4 + a * 7, cy: IY + 8 + b * 7, r: a === 15 ? 2.6 : 1.7, fill: a === 15 ? '#ffffff' : C.blue }, root);
      T(root, IX, IY + 110, '12 × 32 = 384 點', 'num');
      T(root, IX + 150, IY + 110, '四片 1536', 'num');
      T(root, 20, 394, '兩隻手臂、四根手指各一片，一共 1536 個點。每個點記自己的 3D 位置，加上下面要算的讀數。', 'lab');
      T(root, 20, 418, '白色那一排，就是左邊側面圖的 12 點。', 'sm');
    }

    /* bars + value row */
    var lab = '', vals = [], second = '';
    if (m === 1) {
      lab = 'SDF（mm）';
      rw.forEach(function (p, k) {
        if (p.depth > 0) s('rect', { x: tx(k) - 14, y: BAR0, width: 28, height: Math.max(Math.min(p.depth * SC, BARMAX), 1.5).toFixed(1), fill: C.blue }, root);
        vals.push({ t: F.sg(p.sdf, 2), c: p.sdf < 0 ? C.blue : C.mute });
      });
      T(root, 96, BAR0 + 14, 'depth', 'sm', 'end');
      second = F.sdfLine(rw[deep]);
    } else if (m === 2) {
      lab = '讀值 ×10⁻³';
      rw.forEach(function (p, k) {
        var v = S.kn * p.depth * p.ny, h = Math.min(v * SC, BARMAX);
        if (h > 0) s('rect', { x: tx(k) - 14, y: BAR0, width: 28, height: Math.max(h, 1.5).toFixed(1), fill: C.blue }, root);
        vals.push({ t: f2(v), c: v > 0 ? C.ink : C.dim });
      });
      second = F.springLine(rw[deep], S.kn);
    } else if (m === 3) {
      lab = 'q ×10⁻³';
      rw.forEach(function (p, k) {
        var sp = S.kn * p.depth, da = p.depth > 0 ? S.kd * S.v * p.ny : 0, tot = sp + da, hs = Math.min(sp * SC, BARMAX), hd = Math.min(Math.abs(da) * SC, BARMAX);
        if (hs > 0) s('rect', { x: tx(k) - 16, y: BAR0, width: 15, height: Math.max(hs, 1.5).toFixed(1), fill: C.blue }, root);
        if (hd > 0.3) s('rect', { x: tx(k) + 1, y: BAR0, width: 15, height: Math.max(hd, 1.5).toFixed(1), fill: da > 0 ? C.orange : C.red }, root);
        var qt = F.qText(tot);
        vals.push({ t: qt.t, c: qt.s < 0 ? C.red : p.depth > 0 ? C.ink : C.dim });
      });
      var dmp = F.damper(rw[deep], S.kd, S.v);
      var kdTag = '目前 k_d = ' + S.kd.toFixed(3) + (Math.abs(S.kd - 0.003) < 1e-9 ? '（論文值）' : '（示意值）');
      if (dmp) parts(20, 74, 'lab', [[kdTag + '　最深的點：', null], ['彈簧項 ' + dmp.sp, C.blue], ['　', null],
        ['阻尼項 ' + dmp.da + (dmp.neg ? '（扣掉）' : ''), dmp.neg ? C.red : C.orange],
        ['　（×10⁻³）' + (dmp.pct ? '　阻尼 ÷ 彈簧 ≈ ' + dmp.pct : ''), null]]);
      else parts(20, 74, 'lab', [[kdTag + '　全部未接觸：d = 0，兩項都是 0', null]]);
      /* velocity arrow on the object */
      if (S.v !== 0) {
        var ay = DD.clamp(ocy + 30, 120, 230), L2 = DD.clamp(Math.abs(S.v) * 0.5, 14, 50) * (S.v > 0 ? 1 : -1);
        DD.arrow(svg, root, ocx, ay - L2 / 2, ocx, ay + L2 / 2, C.orange, 3);
        tint(T(root, ocx + 12, ay + 5, (S.v > 0 ? '壓入 ' : '退開 ') + Math.abs(S.v) + ' mm/s', 'lab'), C.orange);
      }
    } else if (m === 4) {
      lab = '讀值 0–1';
      DD.line(root, 104, BAR0 + BARMAX, 796, BAR0 + BARMAX, C.mute, 1, '3 5');
      T(root, 804, BAR0 + BARMAX + 4, '1.0 飽和', 'sm');
      rw.forEach(function (p, k) {
        var v = F.portVal(p), h = v * BARMAX;
        if (h > 0) s('rect', { x: tx(k) - 14, y: BAR0, width: 28, height: Math.max(h, 1.5).toFixed(1), fill: v >= 1 ? C.red : C.teal }, root);
        vals.push({ t: f2(v), c: v >= 1 ? C.red : v > 0 ? C.ink : C.dim });
      });
      second = F.portLine(rw[deep]);
    }
    if (second) T(root, 20, 74, second, 'lab');
    if (lab) {
      T(root, 96, 484, lab, 'sm', 'end');
      vals.forEach(function (v, k) { tint(T(root, tx(k), 484, v.t, 'tk', 'middle'), v.c); });
    }

    /* what is illustrative */
    T(root, 20, 500, m === 3 ? '示意：物體是本站設定的圓。穿入速度採正文說的「沿接觸法線的相對速度」：把物體速度投影到接觸法線，壓入為正（本站假設）。'
      : '示意：物體是本站設定的圓（半徑 6 mm），位置用手拖。真正的模擬裡，壓多深由物理引擎決定。', 'sm');
    t = ['公開的半人形版程式不同：每片 8 × 16 點、間距 3 mm，四片共 512 點。本圖和以下各步都畫桌面版的 12 點一排。', '符號距離是負的，代表點已經在物體表面以內；程式把它反號、小於 0 的截成 0，就是穿入深度。',
      '程式另算切向力 min(K_T·|v_t|, μ·fn_norm)（K_T = 0.1、μ = 2.0），和法向力相加後才投影到墊面法線；本圖物體不滑動，這一項是 0。',
      '本圖數字是純量 q（公式括號內：彈簧項＋阻尼項；d 取穿入深度，壓入為正），不畫力的方向。論文正負號前後不一致；q 為負時怎麼處理，沒寫。',
      '取樣面在墊面前方 1.4 mm。墊子只畫出表面附近；文件註明這個讀數沒有對真實感測器校正。'][m];
    if (t) T(root, 20, 516, t, 'sm');
  }

  /* ---------- controls ---------- */
  var fresh = false, off = [0, 0];
  obj.addEventListener('pointerdown', function () { fresh = true; });
  st.drag(obj, function (x, y) {
    if (fresh) { off = [x - (XC + S.cx * PX), y - (YS - (R - S.pen) * PX)]; fresh = false; }
    S.cx = DD.clamp(Math.round((x - off[0] - XC) / PX * 10) / 10, -8, S.mode === 0 ? -1 : 8);
    S.pen = DD.clamp(Math.round(((y - off[1] - YS) / PX + R) * 10) / 10, -1, S.mode === 4 ? 2.2 : 1.5);
    busy = true; slPen.set(S.pen); busy = false;
    render();
  });
  var slPen = st.slider({ label: '壓入深度', min: -1, max: 1.5, step: 0.1, value: 1, fmt: function (v) { return v.toFixed(1) + ' mm'; },
    oninput: function (v) { S.pen = v; if (!busy) render(); } });
  var slKn = st.slider({ label: 'K_N', min: 0.5, max: 1.5, step: 0.1, value: 1, fmt: function (v) { return v.toFixed(1); },
    oninput: function (v) { S.kn = v; if (!busy) render(); } });
  var slKd = st.slider({ label: 'k_d', min: 0, max: 0.01, step: 0.001, value: 0.003, fmt: function (v) { return v.toFixed(3); },
    oninput: function (v) { S.kd = v; if (!busy) render(); } });
  var slV = st.slider({ label: '速度', min: -100, max: 100, step: 10, value: 10, fmt: function (v) { return v + ' mm/s'; },
    oninput: function (v) { S.v = v; if (!busy) render(); } });
  var boxes = [slPen, slKn, slKd, slV].map(function (x) { return x.el.parentNode; });

  function enter(mode, cx, pen, show) {
    S.mode = mode; S.cx = cx; S.pen = pen; S.kn = 1; S.kd = 0.003; S.v = 10;
    slPen.el.max = mode === 4 ? 2.2 : 1.5;
    busy = true; slPen.set(pen); slKn.set(1); slKd.set(0.003); slV.set(10); busy = false;
    boxes.forEach(function (b, i) { b.style.display = show.indexOf(i) >= 0 ? '' : 'none'; });
    render();
  }

  st.stepper([
    { say: '模擬器不模擬那張薄膜。它把感測墊換成一排排的點：論文和公開的桌面版程式都是 12 × 32、間距 2 mm。這裡看其中一排 12 點的側面。',
      enter: function () { enter(0, -4, -1, [0]); } },
    { say: '每個點都去問物體的符號距離場（SDF）：我離你的表面多遠？負的，就是點已經在物體裡面。論文寫每個物理步問一次，公開程式是每個動作問一次。拖拖看物體。',
      enter: function () { enter(1, 0, 1, [0]); } },
    { say: '公開程式的法向力：大小是穿入深度乘上 K_N（1.0），方向沿物體表面的法線，沒有阻尼項。墊子只讀垂直墊面的分量；預設位置最深點的投影係數約 0.98，讀值比彈簧力略小。',
      enter: function () { enter(2, 0, 1, [0, 1]); } },
    { say: '論文的公式多一個阻尼項：k_d × 穿入速度。照論文常數、每秒壓入 10 mm，預設位置深約 0.9 mm 的最深點只多約 3%，較淺的點比例更高。公開程式的法向力沒有這一項。',
      enter: function () { enter(3, 0, 1, [0, 2, 3]); } },
    { say: 'Isaac Lab 移植版是另一條公式：5000 × 深度，上限 10，再除以 10。取樣點浮在墊面前方 1.4 mm；預設位置物體才貼到墊面，正下方的點就讀到 0.70。',
      enter: function () { enter(4, 1, 1.4, [0]); } }
  ]);
  boxes.forEach(function (b) { st.bar.appendChild(b); });
});
