/* world: a world model predicts consequences; planning with it.
 * A table seen from above: push the blue block into the green zone. Each planning cycle imagines three pushes
 * (straight lines of the same length, never longer than the distance left to the target), measures how far
 * each imagined end is from the target centre, executes the first part of the nearest one, then plans again.
 * Every distance on screen is computed from the ghost position; the pick is the true minimum. */
DD.register('world', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var BOX = '#1c2330', PUR_F = 'rgba(185,163,255,0.14)';
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function es(t, a, b) { return DD.ease(seg(t, a, b)); }

  /*MODEL-BEGIN  pure numbers, no DOM */
  var B0 = [200, 262], TG = [660, 155], HB = 20, ZH = 42;        /* block start, target centre, half block, half zone */
  var TH = 18 * Math.PI / 180, L0 = 370, STEP = 165;             /* fan angle, longest imagined push, executed part */
  var DIRS = [[Math.cos(-TH), Math.sin(-TH)], [1, 0], [Math.cos(TH), Math.sin(TH)]];   /* a1 upper right, a2 right, a3 lower right */
  var CYC = [], END;
  (function () {
    var p = B0.slice(), n, rem, len, g, d, k, i, mv;
    for (n = 0; n < 6; n++) {
      if (Math.abs(TG[0] - p[0]) <= ZH - HB && Math.abs(TG[1] - p[1]) <= ZH - HB) break;   /* block fully inside the zone */
      rem = Math.sqrt(Math.pow(TG[0] - p[0], 2) + Math.pow(TG[1] - p[1], 2));
      len = Math.min(L0, rem);
      g = []; d = [];
      for (i = 0; i < 3; i++) {
        g.push([p[0] + len * DIRS[i][0], p[1] + len * DIRS[i][1]]);
        d.push(Math.sqrt(Math.pow(g[i][0] - TG[0], 2) + Math.pow(g[i][1] - TG[1], 2)));
      }
      k = 0; for (i = 1; i < 3; i++) if (d[i] < d[k]) k = i;       /* the true minimum */
      mv = Math.min(STEP, len);
      CYC.push({ p: p.slice(), len: len, g: g, d: d, k: k, mv: mv });
      p = [p[0] + mv * DIRS[k][0], p[1] + mv * DIRS[k][1]];
    }
    END = p;
  })();
  /*MODEL-END*/
  var NC = CYC.length;

  /* ---------- top strip: o + a → World model → o′ ---------- */
  function chip(parent, x, y, w, h, label, col, fill, cls) {
    var g = s('g', {}, parent);
    s('rect', { x: x, y: y, width: w, height: h, rx: 8, fill: fill, stroke: col, 'stroke-width': 1.6 }, g);
    tint(T(g, x + w / 2, y + h / 2 + 5, label, cls || 'lab', 'middle'), C.ink);
    return g;
  }
  var gStrip = s('g', {}, svg);
  chip(gStrip, 147, 14, 84, 38, '觀測 o', C.blue, 'rgba(88,196,221,0.12)');
  T(gStrip, 247, 39, '+', 'hd', 'middle');
  chip(gStrip, 263, 14, 84, 38, '動作 a', C.yellow, 'rgba(244,211,69,0.14)');
  DD.arrow(svg, gStrip, 353, 33, 396, 33, C.soft, 2);
  chip(gStrip, 403, 10, 130, 46, 'World model', C.purple, PUR_F, 'hd');
  DD.arrow(svg, gStrip, 539, 33, 582, 33, C.purple, 2);
  chip(gStrip, 589, 14, 166, 38, '預測的下一個觀測 o′', C.purple, PUR_F);

  /* ---------- the table ---------- */
  var TAB_Y = 70, TAB_FULL = 338, TAB_SHORT = 282;
  var tableR = s('rect', { x: 30, y: TAB_Y, width: 840, height: TAB_FULL, rx: 10, fill: '#10151c', stroke: C.line, 'stroke-width': 1.5 }, svg);
  T(svg, 46, 93, '桌面（俯視）：要把方塊推進目標區', 'sm');
  var zone = s('rect', { x: TG[0] - ZH, y: TG[1] - ZH, width: 2 * ZH, height: 2 * ZH, rx: 8, fill: C.green, 'fill-opacity': 0.08, stroke: C.green, 'stroke-width': 2, 'stroke-dasharray': '7 6' }, svg);
  tint(T(svg, TG[0] + ZH + 10, TG[1] + 5, '目標區', 'lab'), C.green);

  var gTrail = s('g', {}, svg), stubs = [], dots = [], i, k;
  for (i = 0; i < NC; i++) {
    stubs.push([]);
    for (k = 0; k < 3; k++) {
      stubs[i].push(k === CYC[i].k ? null : DD.line(gTrail, CYC[i].p[0] + 26 * DIRS[k][0], CYC[i].p[1] + 26 * DIRS[k][1],
        CYC[i].p[0] + 74 * DIRS[k][0], CYC[i].p[1] + 74 * DIRS[k][1], C.purple, 1.6, '4 5'));
    }
  }
  var trail = s('polyline', { fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gTrail);
  for (i = 0; i < NC; i++) dots.push(s('circle', { cx: CYC[i].p[0], cy: CYC[i].p[1], r: 5, fill: C.yellow, stroke: '#10151c', 'stroke-width': 1.5 }, gTrail));
  var finLab = tint(T(svg, 424, 300, '黃線是實際走的路：每到一個圓點就重新規劃一次', 'lab', 'middle'), C.yellow);

  /* ---------- one planning fan: arrows, ghosts, distance lines ---------- */
  var gFan = s('g', {}, svg), dline = [], gtrail = [], ghost = [], arrows = [], alab = [], dnum = [];
  for (k = 0; k < 3; k++) dline.push(DD.line(gFan, 0, 0, 0, 0, C.mute, 1.5));
  var tdot = s('circle', { cx: TG[0], cy: TG[1], r: 3.5, fill: C.green }, gFan);
  for (k = 0; k < 3; k++) gtrail.push(DD.line(gFan, 0, 0, 0, 0, C.purple, 1.6, '4 5'));
  for (k = 0; k < 3; k++) ghost.push(s('rect', { width: 2 * HB, height: 2 * HB, rx: 5, fill: C.purple, 'fill-opacity': 0.32, stroke: C.purple, 'stroke-width': 1.6 }, gFan));
  for (k = 0; k < 3; k++) arrows.push(DD.arrow(svg, gFan, 0, 0, 1, 0, C.yellow, 2.4));
  for (k = 0; k < 3; k++) alab.push(T(gFan, 0, 0, 'a' + (k + 1), 'num', 'middle'));
  for (k = 0; k < 3; k++) dnum.push(T(gFan, 0, 0, '', 'num', 'middle'));
  /* where each distance number sits, relative to its ghost centre: [dx, dy, anchor], chosen per cycle so that
   * no number lands on a line, a ghost or the zone edge */
  var ABOVE = [0, -27, 'middle'], RIGHT = [28, 5, 'start'], BELOW = [0, 38, 'middle'];
  var LP = [[ABOVE, RIGHT, RIGHT], [ABOVE, BELOW, RIGHT], [ABOVE, RIGHT, BELOW]];
  var preLab = tint(T(svg, 604, 322, '預演（不是真的）', 'lab'), C.purple);
  var capLab = T(svg, 46, 394, '數字：預演結果到目標中心的距離（示意）', 'sm');

  /* ---------- the real block and the arm that pushes it ---------- */
  var gArm = s('g', {}, svg);
  DD.line(gArm, -(HB + 44), 0, -(HB + 10), 0, C.soft, 5);
  s('rect', { x: -(HB + 12), y: -16, width: 8, height: 32, rx: 3, fill: C.soft }, gArm);
  var block = s('rect', { width: 2 * HB, height: 2 * HB, rx: 5, fill: C.blue, stroke: '#10151c', 'stroke-width': 1.5 }, svg);
  var gName = s('g', {}, svg);
  tint(T(gName, B0[0], B0[1] - HB - 9, '方塊', 'lab', 'middle'), C.blue);
  T(gName, B0[0] - HB - 30, B0[1] + 36, '手臂', 'lab', 'middle');

  /* ---------- step 4: the three uses ---------- */
  var gChips = s('g', {}, svg), chips = [];
  [[140, 160, '規劃：預演後挑動作'], [316, 196, '評估：在預測裡跑 policy'], [528, 232, '造資料：預測出的經驗拿來訓練']].forEach(function (c) {
    chips.push(chip(gChips, c[0], 368, c[1], 38, c[2], C.purple, PUR_F));
  });

  /* ---------- state → picture.  o = { c, arr, out, ln, num, hi, mv, fade, ... } ---------- */
  var tabH = TAB_FULL;
  function angOf(kk) { return Math.atan2(DIRS[kk][1], DIRS[kk][0]) * 180 / Math.PI; }
  function draw(o) {
    var cy = CYC[o.c], P = cy.p, d, r, gx, gy, ar = Math.min(130, cy.len - 36), fanA = (o.fan ? 1 : 0) * (1 - (o.fade || 0));
    var mv = o.mv || 0, hi = o.hi || 0, pos = [P[0] + mv * cy.mv * DIRS[cy.k][0], P[1] + mv * cy.mv * DIRS[cy.k][1]];
    var a0 = o.c > 0 ? angOf(CYC[o.c - 1].k) : 0, ang = DD.lerp(a0, angOf(cy.k), o.fin ? 1 : DD.clamp(mv * 5, 0, 1));
    var pts = '', lp, sel, col, j;
    /* fan */
    show(gFan, fanA > 0.01); op(gFan, fanA);
    for (k = 0; k < 3; k++) {
      d = DIRS[k]; r = (o.out == null ? 1 : o.out) * cy.len; gx = P[0] + r * d[0]; gy = P[1] + r * d[1]; sel = k === cy.k;
      DD.set(arrows[k], { x1: P[0] + 27 * d[0], y1: P[1] + 27 * d[1], x2: P[0] + ar * d[0], y2: P[1] + ar * d[1] });
      op(arrows[k], (o.arr == null ? 1 : o.arr) * (sel ? 1 : DD.lerp(1, 0.4, hi)));
      j = k === 2 ? -1 : 1;                                   /* a1, a2: label above the arrow; a3: below */
      DD.set(alab[k], { x: P[0] + (ar - 32) * d[0] + j * 13 * d[1], y: P[1] + (ar - 32) * d[1] - j * 13 * d[0] + 5 });
      op(alab[k], (o.arr == null ? 1 : o.arr) * (sel ? 1 : DD.lerp(1, 0.4, hi)));
      DD.set(ghost[k], { x: gx - HB, y: gy - HB, stroke: sel && hi > 0.5 ? C.teal : C.purple, 'stroke-width': sel && hi > 0.5 ? 2.6 : 1.6 });
      op(ghost[k], (r > 30 ? 1 : 0) * (sel ? 1 : DD.lerp(1, 0.45, hi)));
      show(gtrail[k], r > ar + 14);
      DD.set(gtrail[k], { x1: P[0] + (ar + 8) * d[0], y1: P[1] + (ar + 8) * d[1], x2: gx, y2: gy });
      op(gtrail[k], sel ? 1 : DD.lerp(1, 0.45, hi));
      col = sel && hi > 0.5 ? C.teal : C.mute;
      DD.set(dline[k], { x1: gx, y1: gy, x2: DD.lerp(gx, TG[0], o.ln || 0), y2: DD.lerp(gy, TG[1], o.ln || 0), stroke: col, 'stroke-width': sel && hi > 0.5 ? 3 : 1.5 });
      show(dline[k], (o.ln || 0) > 0.01); op(dline[k], sel ? 1 : DD.lerp(1, 0.5, hi));
      lp = LP[o.c % LP.length][k];
      dnum[k].textContent = String(Math.round(cy.d[k]));
      DD.set(dnum[k], { x: gx + lp[0], y: gy + lp[1], 'text-anchor': lp[2] });
      tint(dnum[k], sel && hi > 0.5 ? C.teal : C.soft);
      op(dnum[k], (o.num || 0) * (sel ? 1 : DD.lerp(1, 0.6, hi)));
    }
    show(tdot, (o.ln || 0) > 0.01);
    /* the real block, the arm, the path walked so far */
    DD.set(block, { x: pos[0] - HB, y: pos[1] - HB });
    gArm.setAttribute('transform', 'translate(' + pos[0].toFixed(1) + ',' + pos[1].toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    for (j = 0; j <= o.c; j++) pts += CYC[j].p[0].toFixed(1) + ',' + CYC[j].p[1].toFixed(1) + ' ';
    pts += pos[0].toFixed(1) + ',' + pos[1].toFixed(1);
    trail.setAttribute('points', pts);
    op(gTrail, o.trailA == null ? 1 : o.trailA);
    for (j = 0; j < NC; j++) {
      r = j < o.c ? 1 : (j === o.c ? seg(mv, 0, 0.3) : 0);
      op(dots[j], r);
      for (k = 0; k < 3; k++) if (stubs[j][k]) op(stubs[j][k], o.noStubs ? 0 : 0.55 * (j < o.c ? 1 : (j === o.c ? (o.fade || 0) : 0)));
    }
    zone.setAttribute('fill-opacity', DD.lerp(0.08, 0.3, o.done || 0));
    /* labels */
    show(gName, !!o.names);
    show(preLab, !!o.pre); op(preLab, o.pre || 0);
    show(capLab, !!o.cap); op(capLab, o.cap || 0);
    show(finLab, !!o.finLab); op(finLab, o.finLab || 0);
    show(gChips, !!o.chips);
    if (o.chips) chips.forEach(function (g, n) { op(g, seg(o.chips, n * 0.25, n * 0.25 + 0.4)); });
    tableR.setAttribute('height', tabH.toFixed(1));
  }
  function tableTo(h) { var from = tabH; if (from !== h) st.anim(600, function (t) { tabH = DD.lerp(from, h, t); tableR.setAttribute('height', tabH.toFixed(1)); }); }
  var LAST = { c: NC - 1, fan: false, mv: 1, fade: 1, fin: true, done: 1 };
  function ext(a, b) { var o = {}, key; for (key in a) o[key] = a[key]; for (key in b) o[key] = b[key]; return o; }

  /* step 3 as a function of seconds: cycle 0 starts with the ghosts already out (the picture of step 2) */
  var T0 = 2.7, TC = 2.3, TOTAL = T0 + TC * (NC - 1) + 0.5;
  function plan(sec) {
    var c, u, o;
    if (sec >= TOTAL - 0.5) { draw(ext(LAST, { finLab: seg(sec, TOTAL - 0.5, TOTAL), done: seg(sec, TOTAL - 0.5, TOTAL - 0.2) })); return; }
    if (sec < T0) { c = 0; u = sec; o = { out: 1, ln: es(u, 0.1, 0.7), num: seg(u, 0.55, 0.8), hi: seg(u, 1.2, 1.45), mv: es(u, 2.0, 2.65), fade: seg(u, 2.0, 2.4) }; }
    else { c = Math.min(NC - 1, 1 + Math.floor((sec - T0) / TC)); u = sec - T0 - (c - 1) * TC;
      o = { arr: seg(u, 0, 0.2), out: es(u, 0.1, 0.7), ln: es(u, 0.7, 1.05), num: seg(u, 0.9, 1.1), hi: seg(u, 1.3, 1.5), mv: es(u, 1.7, 2.28), fade: seg(u, 1.7, 2.05) }; }
    o.c = c; o.fan = true; o.cap = 1;
    draw(o);
  }
  function run(total, fn) {
    if (DD.reduce) { fn(total); return; }
    var stop = st.loop(function (sec) { if (sec >= total) { fn(total); stop(); } else fn(sec); });
  }

  st.stepper([
    { say: 'Policy 回答「現在做什麼」。World model 回答「如果這樣做，接下來會怎樣」。', enter: function () {
      draw({ c: 0, fan: false, names: true, trailA: 0 }); tableTo(TAB_FULL);
    } },
    { say: '給它三個候選動作，它不動真的手臂，先在腦中各預演一次。', enter: function () {
      tableTo(TAB_FULL);
      st.anim(1800, function (t) { draw({ c: 0, fan: true, names: true, trailA: 0, arr: seg(t, 0, 0.2), out: es(t, 0.2, 0.9), pre: seg(t, 0.8, 1) }); });
    } },
    { say: '哪個預演結果離目標最近，就執行那個動作的第一小步，然後重新觀測、重新規劃。', enter: function () {
      tableTo(TAB_FULL); run(TOTAL, plan);
    } },
    { say: '同一個預測器還有兩個用途：不上實機就先評估 policy，以及產生額外的訓練資料。', enter: function () {
      draw(ext(LAST, { noStubs: true, trailA: 0.5 })); tableTo(TAB_SHORT);
      st.anim(1600, function (t) { draw(ext(LAST, { noStubs: true, trailA: 0.5, chips: Math.max(0.001, seg(t, 0.3, 1)) })); });
    } }
  ]);
});
