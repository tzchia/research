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
