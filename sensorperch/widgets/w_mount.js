/* mount: how the platform docks, perches and comes off (paper's mounting section + platform table).
 * Side view, wall on the right. Drawings are schematic; forces and times are the paper's (yellow),
 * the "× 12.4 / × 4.3" multiples and the "why is the magnet weaker" reading are this site's. */
DD.register('mount', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var A = 220, WALL = 720, S = 1.45, MOUNT = WALL - 40 * S, PARK = 470;

  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function halo(el) { DD.set(el, { stroke: '#161b22', 'stroke-width': 5, 'stroke-linejoin': 'round' }); el.style.paintOrder = 'stroke'; return el; }
  function g(p) { return s('g', {}, p || svg); }
  function rect(p, x, y, w, h, fill, o) {
    var a = { x: x, y: y, width: w, height: h, fill: fill }; for (var k in o || {}) a[k] = o[k];
    return s('rect', a, p);
  }
  function tr(el, x, y) { el.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')'); }
  function trs(el, x, y) { el.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + S + ')'); }
  function smooth(t) { t = DD.clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function ph(sec, a, b) { return smooth((sec - a) / (b - a)); }
  function seq(total, fn) {
    if (DD.reduce) { fn(total); return; }
    var stop = st.loop(function (sec) { fn(Math.min(sec, total)); if (sec >= total) stop(); });
  }
  var defs = s('defs', {}, svg);
  function marker(id, col) {
    var m = s('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    s('path', { d: 'M0,0 L10,5 L0,10 z', fill: col }, m);
  }
  marker('dd-mt-rot', C.orange);

  /* ---------- parts ---------- */
  /* platform lying on its side, origin = centre of its magnet face, body extends to -x, camera looks left */
  function platformSide(p) {
    rect(p, -30, -32, 30, 64, '#2a2f37', { rx: 3, stroke: '#4a5260', 'stroke-width': 1.2 });
    rect(p, -35, -32, 5, 64, '#2f7d43');
    rect(p, -45, -32, 10, 64, '#8b949e', { rx: 1 });
    rect(p, -60, -14, 15, 28, '#33415c', { rx: 2 });
    rect(p, -82, -24, 22, 48, '#c9cdd3', { rx: 6 });
    rect(p, -86, -18, 6, 36, '#14181d', { rx: 2 });
  }
  /* platform standing up (as in the dock), origin = bottom centre */
  function platformUp(p) {
    rect(p, -31, -26, 62, 26, '#2a2f37', { rx: 3, stroke: '#4a5260', 'stroke-width': 1.2 });
    rect(p, -31, -30, 62, 4, '#2f7d43');
    rect(p, -31, -40, 62, 10, '#8b949e', { rx: 1 });
    rect(p, -14, -54, 28, 14, '#33415c', { rx: 2 });
    rect(p, -36, -74, 72, 20, '#c9cdd3', { rx: 6 });
    rect(p, -30, -70, 60, 12, '#14181d', { rx: 4 });
  }

  /* ---------- inset: storage dock on the mobile base ---------- */
  var gInset = g();
  rect(gInset, 16, 30, 236, 324, '#1a2029', { rx: 10, stroke: C.line, 'stroke-width': 1.5 });
  T(gInset, 134, 56, '收納座（在機器人底座上）', 'lab', 'middle');
  rect(gInset, 46, 280, 176, 32, '#2a313c', { rx: 8, stroke: C.mute, 'stroke-width': 1.5 });
  [76, 192].forEach(function (x) { s('circle', { cx: x, cy: 318, r: 11, fill: '#0d1117', stroke: C.mute, 'stroke-width': 2 }, gInset); });
  T(gInset, 134, 345, '機器人底座', 'sm', 'middle');
  var dockPlat = g(gInset); platformUp(dockPlat);
  s('path', { d: 'M96,196 L104,196 L104,272 L162,272 L162,196 L170,196 L170,280 L96,280 Z', fill: '#3a3f47', stroke: C.soft, 'stroke-width': 1.2 }, gInset);
  [121, 131, 141].forEach(function (x) { rect(gInset, x, 266, 4, 6, C.orange, { rx: 1 }); });
  T(gInset, 178, 272, 'pogo 接點', 'sm');
  var bolt = g(gInset);
  s('path', { d: 'M212,196 L200,216 L208,216 L202,234 L218,210 L210,210 L216,196 Z', fill: C.yellow }, bolt);
  tint(T(bolt, 210, 252, '充電', 'sm', 'middle'), C.yellow);

  /* ---------- main scene ---------- */
  var gScene = g();
  rect(gScene, WALL, 24, 28, 380, '#2a313c', { stroke: C.mute, 'stroke-width': 1.5 });
  for (var hy = 34; hy < 396; hy += 16) DD.line(gScene, WALL + 3, hy + 12, WALL + 25, hy, C.dim, 1);
  T(gScene, 756, 398, '牆', 'lab');
  T(gScene, 888, 18, '機構與動作為示意', 'sm', 'end');
  var wallHint = T(gScene, 560, A + 5, '之後要吸在這面牆上', 'sm', 'middle');

  /* stand: origin = centre of the face that touches the wall */
  var gStand = g(gScene);
  s('path', { d: 'M0,-52 L0,52 L-10,40 L-10,-40 Z', fill: '#3a3f47', stroke: '#5a626d', 'stroke-width': 1 }, gStand);
  var cavity = s('path', { d: 'M0,-40 Q-14,0 0,40 Z', fill: C.mute, opacity: 0.45 }, gStand);
  var air = [[-3, -22], [-5, -6], [-4, 10], [-2, 26]].map(function (p) { return s('circle', { cx: p[0], cy: p[1], r: 1.8, fill: C.ink }, gStand); });
  rect(gStand, -34, -40, 24, 80, '#2a2f37', { rx: 4, stroke: C.soft, 'stroke-width': 1.5 });
  var marks = [0, 1, 2].map(function () { return s('line', { x1: -31, x2: -13, stroke: C.mute, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, gStand); });
  rect(gStand, -40, -30, 6, 30, C.red);
  rect(gStand, -40, 0, 6, 30, C.blue);
  function spin(u) {
    marks.forEach(function (m, k) {
      var y = ((k * 80 / 3 + u * 80) % 80 + 80) % 80 - 40;
      DD.set(m, { y1: y.toFixed(1), y2: y.toFixed(1) });
      op(m, Math.abs(y) > 36 ? 0 : 1);
    });
  }
  function seal(v) {   /* v: 0 = air, 1 = vacuum */
    cavity.setAttribute('fill', v > 0.5 ? C.blue : C.mute); op(cavity, 0.45 + 0.25 * v);
    air.forEach(function (a) { op(a, 1 - v); });
  }
  var standLab = T(gScene, 650, 324, '吸盤座', 'sm', 'middle');
  var vacLab = tint(T(gScene, 712, 324, '真空', 'lab', 'middle'), C.blue);
  var rotLab = halo(tint(T(gScene, WALL - 22 * S, 124, '', 'lab', 'middle'), C.orange));

  /* platform on the side */
  var gPlat = g(gScene); platformSide(gPlat);
  var platLab = T(gScene, 0, 0, '感測器平台', 'sm', 'middle');
  var magLab = halo(tint(T(gScene, MOUNT, 128, '磁吸', 'lab', 'middle'), C.red));
  var magFlash = s('circle', { cx: 0, cy: A, r: 10, fill: 'none', stroke: C.red, 'stroke-width': 2.5, opacity: 0 }, gScene);

  /* gripper: origin = palm face, centred on the held part; fingers reach +x */
  var gGrip = g(gScene);
  s('path', { d: 'M-40,0 L-120,0 L-165,120 L-170,330', fill: 'none', stroke: '#4a5260', 'stroke-width': 13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gGrip);
  [[-120, 0], [-165, 120]].forEach(function (j) { s('circle', { cx: j[0], cy: j[1], r: 9, fill: '#59636e' }, gGrip); });
  rect(gGrip, -42, -13, 28, 26, '#12384a', { rx: 3, stroke: C.blue, 'stroke-width': 2 });
  var palm = rect(gGrip, -14, 0, 14, 0, '#12384a', { rx: 2, stroke: C.blue, 'stroke-width': 2 });
  var fTop = rect(gGrip, 0, 0, 46, 9, '#12384a', { rx: 2, stroke: C.blue, 'stroke-width': 2 });
  var fBot = rect(gGrip, 0, 0, 46, 9, '#12384a', { rx: 2, stroke: C.blue, 'stroke-width': 2 });
  var gripLab = T(gScene, 0, 0, '機器人夾爪', 'sm', 'end');
  function grip(x, gap) {
    trs(gGrip, x, A); DD.set(gripLab, { x: (x - 70).toFixed(1), y: A + 44 });
    DD.set(palm, { y: (-gap / 2 - 14).toFixed(1), height: (gap + 28).toFixed(1) });
    fTop.setAttribute('y', (-gap / 2 - 9).toFixed(1)); fBot.setAttribute('y', (gap / 2).toFixed(1));
  }
  /* rotation arrow drawn above the gripper so the fingers never hide it */
  var gRotArc = g(gScene);
  var rotArc = s('path', { d: 'M-22,-56 A12 56 0 0 1 -22,56', fill: 'none', stroke: C.orange, 'stroke-width': 2.4, 'marker-end': 'url(#dd-mt-rot)' }, gRotArc);
  rotArc.style.filter = 'drop-shadow(0 0 2px #161b22)';
  var GAP_STAND = 80, GAP_PLAT = 64, GAP_OPEN = 104;

  /* positions */
  var standX = WALL, platX = MOUNT;
  function placeStand(x) { standX = x; trs(gStand, x, A); trs(gRotArc, x, A); standLab.setAttribute('x', (x - 70).toFixed(1)); vacLab.setAttribute('x', (x - 8).toFixed(1)); }
  function placePlat(x) { platX = x; trs(gPlat, x, A); DD.set(platLab, { x: (x - 43 * S).toFixed(1), y: (A - 32 * S - 20).toFixed(1) }); }
  function holdStandAt(x) { return x - 56 * S; }
  function holdPlatAt(x) { return x - 90 * S; }

  /* step-4 time label */
  var gTime = g(gScene);
  T(gTime, 290, 60, '一次拔下再裝上：', 'lab');
  tint(T(gTime, 418, 60, '12.53 ± 3.40 s', 'num'), C.yellow);
  T(gTime, 290, 84, '論文實測，平均 ± 標準差', 'sm');
  T(gTime, 290, 106, '本步只畫拔下；12.53 秒是拔下再裝上的完整流程', 'sm');

  /* step-6 overlay */
  var g6 = g(gScene);
  rect(g6, 760, 28, 110, 30, 'rgba(255,166,87,0.15)', { rx: 15, stroke: C.orange, 'stroke-width': 1.5 });
  tint(T(g6, 815, 48, '本站解讀', 'lab', 'middle'), C.orange);
  var pullArrow = DD.arrow(svg, g6, 560, 112, 450, 112, C.red, 3.5);
  tint(T(g6, 505, 98, '用力拉開', 'lab', 'middle'), C.red);
  var g6b = g(g6);
  halo(tint(T(g6b, MOUNT - 40, 156, '磁鐵先鬆開', 'lab', 'middle'), C.red));
  rect(g6, 280, 366, 290, 34, '#1c2330', { rx: 17, stroke: C.line, 'stroke-width': 1.5 });
  T(g6, 296, 388, '放置準確度', 'lab');
  tint(T(g6, 392, 388, '0.42 ± 0.18 cm', 'num'), C.yellow);
  T(g6, 280, 428, '拉開力：磁吸', 'lab');
  tint(T(g6, 374, 428, '12.64 N', 'num'), C.yellow);
  T(g6, 448, 428, '＜ 真空', 'lab');
  tint(T(g6, 504, 428, '98.95 N', 'num'), C.yellow);

  /* ---------- step 5: force chart ---------- */
  var gChart = g();
  T(gChart, 24, 36, '最大受力（論文圖 5a，各 20 次平均 ± 標準差）', 'lab');
  var AX = 250, K = 510 / 110, ROWS = [
    { name: '平台＋相機重量（298.7 g 換算）', v: 2.92, sd: 0, y: 92, col: C.soft, key: 'w' },
    { name: '磁吸・側向', v: 36.34, sd: 3.73, y: 148, col: C.red, key: 'shear', mag: true },
    { name: '磁吸・拉開', v: 12.64, sd: 1.48, y: 198, col: C.red, key: 'pull', mag: true },
    { name: '真空・側向', v: 74.97, sd: 8.78, y: 262, col: C.blue, key: 'shear' },
    { name: '真空・拉開', v: 98.95, sd: 9.44, y: 312, col: C.blue, key: 'pull' }
  ];
  [0, 20, 40, 60, 80, 100].forEach(function (v) {
    var x = AX + v * K;
    DD.line(gChart, x, 66, x, 340, C.line, 1, v ? '3 5' : null);
    T(gChart, x, 360, String(v), 'tk', 'middle');
  });
  T(gChart, AX + 110 * K, 360, 'N', 'tk', 'middle');
  ROWS.forEach(function (r) {
    r.g = g(gChart);
    T(r.g, AX - 14, r.y + 5, r.name, 'lab', 'end');
    r.bar = rect(r.g, AX, r.y - 15, 0, 30, r.col, { rx: 3, opacity: 0.85 });
    r.ticks = g(r.g);
    r.wk = g(r.g);
    if (r.sd) {
      var x0 = AX + (r.v - r.sd) * K, x1 = AX + (r.v + r.sd) * K;
      DD.line(r.wk, x0, r.y, x1, r.y, C.ink, 1.6); DD.line(r.wk, x0, r.y - 7, x0, r.y + 7, C.ink, 1.6); DD.line(r.wk, x1, r.y - 7, x1, r.y + 7, C.ink, 1.6);
    }
    r.val = tint(T(r.g, AX + (r.v + r.sd) * K + 10, r.y + 5, r.v.toFixed(2) + (r.sd ? ' ± ' + r.sd.toFixed(2) : '') + ' N', 'num'), C.yellow);
    r.mult = T(r.g, AX + (r.v + r.sd) * K + 10 + (r.sd ? 128 : 58), r.y + 5, '', 'lab');
  });
  /* direction icon */
  var gIcon = g(gChart);
  rect(gIcon, 866, 74, 10, 70, '#2a313c', { stroke: C.mute });
  rect(gIcon, 836, 96, 30, 26, C.soft, { rx: 3 });
  var icoShear = DD.arrow(svg, gIcon, 851, 128, 851, 160, C.yellow, 3);
  var icoPull = DD.arrow(svg, gIcon, 830, 109, 796, 109, C.yellow, 3);
  T(gChart, 24, 404, '論文說的 12 倍、4 倍，是用磁吸介面的數字算的（本站計算）。', 'sm');
  T(gChart, 24, 426, '倍數 = 磁吸力 ÷ 2.92 N（本站計算）；磁吸長條裡每一小格 = 2.92 N（一個平台重量）', 'sm');
  var dirSel = 'shear';
  function chart(t) {
    ROWS.forEach(function (r) {
      var on = r.key === 'w' || r.key === dirSel;
      op(r.g, on ? 1 : 0.28);
      r.bar.setAttribute('width', (r.v * K * t).toFixed(1));
      op(r.wk, DD.clamp((t - 0.8) / 0.2, 0, 1)); op(r.val, DD.clamp((t - 0.8) / 0.2, 0, 1));
      while (r.ticks.firstChild) r.ticks.removeChild(r.ticks.firstChild);
      r.mult.textContent = '';
      if (r.mag && on) {
        var n = Math.floor(r.v / 2.92);
        for (var i = 1; i <= n; i++) if (i * 2.92 * K <= r.v * K * t) DD.line(r.ticks, AX + i * 2.92 * K, r.y - 15, AX + i * 2.92 * K, r.y + 15, '#161b22', 1.5);
        r.mult.textContent = t > 0.95 ? '＝ 重量 × ' + (r.v / 2.92).toFixed(1) : '';
      }
    });
    show(icoShear, dirSel === 'shear'); show(icoPull, dirSel === 'pull');
  }

  /* ---------- state ---------- */
  function scene(o) {
    show(gInset, !o.chart); show(gScene, !o.chart); show(gChart, !!o.chart);
    show(dockPlat, !!o.dock); op(dockPlat, 1); tr(dockPlat, 133, 266); show(bolt, !!o.dock); op(bolt, 1);
    show(wallHint, !!o.hint);
    show(gStand, !!o.stand); show(standLab, !!o.stand); placeStand(WALL); seal(o.sealed ? 1 : 0); spin(0);
    show(vacLab, !!o.sealed); op(vacLab, 1); show(rotArc, false); rotLab.textContent = '';
    show(gPlat, !!o.plat); show(platLab, !!o.plat); placePlat(MOUNT); op(gPlat, 1); op(platLab, 1);
    show(magLab, false); op(magFlash, 0);
    show(gGrip, !!o.grip); show(gripLab, !!o.grip); grip(PARK, GAP_OPEN);
    show(gTime, !!o.time); show(g6, !!o.six);
  }
  function rotArcDir(dir) { rotArc.setAttribute('d', dir > 0 ? 'M-22,-56 A12 56 0 0 1 -22,56' : 'M-22,56 A12 56 0 0 0 -22,-56'); }

  var choiceBox = null, cur = 0;
  st.stepper([
    { say: '平時，感測器插在機器人底座上的直立充電座。座上的 pogo 彈簧針對準平台底部的接點，一插上就開始充電。', enter: function () {
      cur = 0; ctl();
      scene({ dock: true, hint: true });
      op(bolt, 0);
      seq(2.6, function (sec) {
        tr(dockPlat, 133, DD.lerp(150, 266, ph(sec, 0.1, 1.3)));
        op(bolt, sec < 1.4 ? 0 : 0.55 + 0.45 * Math.cos((sec - 1.4) * 5));
        if (sec >= 2.6) op(bolt, 1);
      });
    } },
    { say: '要部署時，機器人先拿吸盤座壓到牆上，再轉動底座：往一個方向轉，就形成真空吸住牆面。', enter: function () {
      cur = 1; ctl();
      scene({ dock: true, stand: true, grip: true });
      show(vacLab, true); op(vacLab, 0);
      rotArcDir(1);
      seq(4.6, function (sec) {
        var gap = 10 * (1 - ph(sec, 1.4, 3.2));
        var x = DD.lerp(580, WALL - 10, ph(sec, 0, 1.3));
        if (sec >= 1.3) x = WALL - gap;
        placeStand(x);
        var open = ph(sec, 3.5, 3.8);
        grip(DD.lerp(holdStandAt(x), PARK, ph(sec, 3.8, 4.6)), DD.lerp(GAP_STAND, GAP_OPEN, open));
        show(rotArc, sec >= 1.4 && sec < 3.5);
        spin(ph(sec, 1.4, 3.2) * 2);
        seal(ph(sec, 1.6, 3.2));
        rotLab.textContent = sec >= 1.4 ? '旋轉 → 吸住' : '';
        op(vacLab, ph(sec, 2.8, 3.3));
      });
    } },
    { say: '接著把感測器平台靠上去。吸盤座和平台之間是磁鐵，一靠近就自己對位吸好。', enter: function () {
      cur = 2; ctl();
      scene({ stand: true, sealed: true, plat: true, grip: true });
      seq(3.4, function (sec) {
        var x = DD.lerp(600, MOUNT - 12, ph(sec, 0, 1.3));
        if (sec > 1.3) {   /* magnetic snap with a small overshoot */
          var u = DD.clamp((sec - 1.3) / 0.35, 0, 1);
          x = MOUNT - 12 + 12 * (1 - Math.pow(1 - u, 3)) + 3 * Math.sin(Math.PI * u) ;
          if (u >= 1) x = MOUNT;
        }
        placePlat(x);
        var open = ph(sec, 2.0, 2.3);
        grip(DD.lerp(holdPlatAt(x), PARK, ph(sec, 2.3, 3.2)), DD.lerp(GAP_PLAT, GAP_OPEN, open));
        show(magLab, sec >= 1.4);
        var f = sec >= 1.4 ? DD.clamp((sec - 1.4) / 0.6, 0, 1) : 0;
        DD.set(magFlash, { cx: MOUNT, r: (10 + 30 * f).toFixed(1), opacity: (sec >= 1.4 ? 1 - f : 0).toFixed(2) });
      });
    } },
    { say: '拿下來時倒過來：夾住平台、用力拉開磁鐵；吸盤座反方向轉，就放開牆面。論文量的「拔下再裝上」完整流程平均約 12.5 秒。', enter: function () {
      cur = 3; ctl();
      scene({ stand: true, sealed: true, plat: true, grip: true, time: true });
      show(vacLab, true);
      rotArcDir(-1);
      seq(7.2, function (sec) {
        /* 0–2.6: grab and pull the platform off, it goes back to the dock */
        var px = DD.lerp(MOUNT, 600, ph(sec, 1.2, 2.4));
        if (sec < 3.0) {
          placePlat(px);
          var close = ph(sec, 0.8, 1.1);
          grip(sec < 0.8 ? DD.lerp(PARK, holdPlatAt(MOUNT), ph(sec, 0, 0.8)) : holdPlatAt(px), DD.lerp(GAP_OPEN, GAP_PLAT, close));
          op(gPlat, 1 - ph(sec, 2.5, 2.9)); op(platLab, 1 - ph(sec, 2.5, 2.9));
          show(dockPlat, sec >= 2.6); op(dockPlat, ph(sec, 2.6, 3.0));
        } else {
          show(gPlat, false); show(platLab, false); show(dockPlat, true); op(dockPlat, 1);
          /* 3.0–7.2: release the stand */
          var gap = 10 * ph(sec, 4.2, 5.6);
          var sx = sec < 5.8 ? WALL - gap : DD.lerp(WALL - 10, 580, ph(sec, 5.8, 7.0));
          placeStand(sx);
          var c2 = ph(sec, 3.7, 3.95);
          grip(sec < 3.7 ? DD.lerp(holdPlatAt(600), holdStandAt(WALL), ph(sec, 3.0, 3.7)) : holdStandAt(sx), DD.lerp(GAP_OPEN, GAP_STAND, c2));
          show(rotArc, sec >= 4.0 && sec < 5.7);
          spin(-ph(sec, 4.0, 5.6) * 2);
          seal(1 - ph(sec, 4.2, 5.6));
          op(vacLab, 1 - ph(sec, 4.2, 4.8));
          rotLab.textContent = sec >= 4.0 && sec < 5.8 ? '反方向轉 → 放開' : '';
        }
      });
    } },
    { say: '牢不牢？平台加相機總重 298.7 g，約 2.92 N。磁吸介面最弱，但也能承受約 12 倍重量的側向力、4 倍的拉開力；真空吸盤本身更強。', enter: function () {
      cur = 4; ctl();
      scene({ chart: true });
      chart(0); st.anim(1200, chart);
    } },
    { say: '為什麼磁鐵要比吸盤弱？因為機器人是靠「拉開磁鐵」把平台取下的，吸盤若比磁鐵弱，一拉就整組從牆上掉下來。這是本站的解讀，論文沒有明說。', enter: function () {
      cur = 5; ctl();
      scene({ stand: true, sealed: true, plat: true, grip: true, six: true });
      standLab.textContent = '吸盤座留在牆上'; show(vacLab, false);
      seq(2.2, function (sec) {
        var x = DD.lerp(MOUNT, MOUNT - 80, ph(sec, 0.7, 1.9));
        placePlat(x);
        grip(sec < 0.5 ? DD.lerp(PARK, holdPlatAt(MOUNT), ph(sec, 0, 0.5)) : holdPlatAt(x), DD.lerp(GAP_OPEN, GAP_PLAT, ph(sec, 0.4, 0.6)));
        op(pullArrow, ph(sec, 0.5, 0.8));
        op(g6b, ph(sec, 1.2, 1.6));
      });
    } }
  ]);
  var choice = st.choice({ items: [{ label: '側向（往下滑）', value: 'shear' }, { label: '拉開（往外拔）', value: 'pull' }],
    onpick: function (v) { dirSel = v; if (cur === 4) { st.stopAll(); chart(0); st.anim(900, chart); } } });
  choiceBox = st.bar.querySelector('.dd-choice');
  function ctl() {
    if (choiceBox) choiceBox.style.display = cur === 4 ? '' : 'none';
    standLab.textContent = '吸盤座';
  }
  ctl();
  choice.pick(0, true);
});
