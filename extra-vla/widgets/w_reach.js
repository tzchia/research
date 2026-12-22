/* reach: why a VLA trained on reached positions touches the button but does not press it.
 * Illustrative side view (示意). Orange dashed = commanded position, blue solid = reached position.
 * Only the counts in step 4 are the paper's (Table 2). */
DD.register('reach', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var TABLE = 370, CAPX = 620, CAP0 = 304, CAP1 = 312;   /* cap top: rest / pressed */
  var S = { x: 150, y: 318 }, L1 = 250, L2 = 250, PALM = 58;
  var P0 = { x: 300, y: 170 }, PA = { x: 620, y: 200 }, PC = { x: 470, y: 110 };

  /* path of the fingertip; u in [0,1] covers the free-space part, then the vertical approach */
  function pathPt(u) {
    if (u <= 0.7) { var t = u / 0.7, a = 1 - t; return { x: a * a * P0.x + 2 * a * t * PC.x + t * t * PA.x, y: a * a * P0.y + 2 * a * t * PC.y + t * t * PA.y }; }
    var v = (u - 0.7) / 0.3; return { x: CAPX, y: DD.lerp(PA.y, CAP0, v) };
  }

  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function tint(el, c) { el.style.fill = c; return el; }

  function drawStatic(g, capY) {
    s('rect', { x: 30, y: TABLE, width: 840, height: 24, fill: '#1c2330', stroke: C.line }, g);
    T(g, 40, TABLE + 17, '桌面', 'sm');
    s('rect', { x: 540, y: 318, width: 160, height: TABLE - 318, rx: 4, fill: '#2a3140', stroke: C.mute, 'stroke-width': 1.2 }, g);
    s('rect', { x: 595, y: capY, width: 50, height: 318 - capY + 1, rx: 3, fill: C.red, opacity: 0.85 }, g);
    T(g, 705, 352, '按鈕', 'sm');
    s('rect', { x: 118, y: 336, width: 64, height: TABLE - 336, rx: 4, fill: '#2a3140', stroke: C.mute }, g);
    T(g, 150, 413, '（場景為示意）', 'sm', 'middle');
  }
  function ik(W) {
    var dx = W.x - S.x, dy = W.y - S.y, d = Math.min(Math.sqrt(dx * dx + dy * dy), L1 + L2 - 1);
    var a = Math.atan2(dy, dx), b = Math.acos(DD.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    var e1 = { x: S.x + L1 * Math.cos(a - b), y: S.y + L1 * Math.sin(a - b) }, e2 = { x: S.x + L1 * Math.cos(a + b), y: S.y + L1 * Math.sin(a + b) };
    return e1.y < e2.y ? e1 : e2;
  }
  function arm(g) {
    var o = {};
    o.l1 = DD.line(g, 0, 0, 0, 0, '#6e7681', 16); o.l2 = DD.line(g, 0, 0, 0, 0, '#6e7681', 13);
    o.j0 = s('circle', { r: 11, fill: '#c9d1d9' }, g); o.j1 = s('circle', { r: 9, fill: '#c9d1d9' }, g);
    o.palm = s('rect', { width: 52, height: 20, rx: 4, fill: '#8b949e' }, g);
    o.f1 = s('rect', { width: 10, height: 38, rx: 2, fill: '#c9d1d9' }, g); o.f2 = s('rect', { width: 10, height: 38, rx: 2, fill: '#c9d1d9' }, g);
    o.set = function (P) {
      var W = { x: P.x, y: P.y - PALM }, E = ik(W);
      DD.set(o.l1, { x1: S.x, y1: S.y, x2: E.x, y2: E.y }); DD.set(o.l2, { x1: E.x, y1: E.y, x2: W.x, y2: W.y });
      DD.set(o.j0, { cx: S.x, cy: S.y }); DD.set(o.j1, { cx: E.x, cy: E.y });
      DD.set(o.palm, { x: P.x - 26, y: W.y }); DD.set(o.f1, { x: P.x - 12, y: P.y - 38 }); DD.set(o.f2, { x: P.x + 2, y: P.y - 38 });
    };
    return o;
  }
  function polyD(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' '); }
  function samples(u1) { var out = [], n = 80, i; for (i = 0; i <= n; i++) out.push(pathPt(u1 * i / n)); return out; }

  /* magnifier around the contact point: zoom 4x */
  var MX = 768, MY = 160, MR = 78, Z = 4;
  function zx(x) { return MX + (x - CAPX) * Z; } function zy(y) { return MY + (y - 310) * Z; }
  function magnifier(g, reachY, cmdY, capY, label, labelCol) {
    var id = 'reach-clip';
    var defs = svg.querySelector('defs') || s('defs', {}, svg);
    if (!svg.querySelector('#' + id)) { var cp = s('clipPath', { id: id }, defs); s('circle', { cx: MX, cy: MY, r: MR }, cp); }
    DD.line(g, CAPX + 14, 300, MX - MR * 0.75, MY + MR * 0.6, C.dim, 1.2, '3 4');
    s('circle', { cx: CAPX, cy: 308, r: 16, fill: 'none', stroke: C.dim, 'stroke-width': 1.2 }, g);
    var inner = s('g', { 'clip-path': 'url(#' + id + ')' }, g);
    s('circle', { cx: MX, cy: MY, r: MR, fill: '#10151c' }, inner);
    s('rect', { x: zx(595), y: zy(capY), width: 50 * Z, height: 200, fill: C.red, opacity: 0.55 }, inner);
    s('rect', { x: zx(CAPX - 12), y: zy(reachY - 38), width: 40, height: 38 * Z, fill: '#c9d1d9' }, inner);
    s('rect', { x: zx(CAPX + 2), y: zy(reachY - 38), width: 40, height: 38 * Z, fill: '#c9d1d9' }, inner);
    DD.line(inner, MX - 60, zy(reachY), MX + 60, zy(reachY), C.blue, 3);
    DD.line(inner, MX, MY - MR, MX, zy(cmdY), C.orange, 3, '7 5');
    s('circle', { cx: MX, cy: zy(cmdY), r: 5, fill: C.orange }, inner);
    if (cmdY - reachY > 1) {
      DD.line(inner, MX + 48, zy(reachY), MX + 48, zy(cmdY), C.yellow, 2);
      DD.line(inner, MX + 42, zy(reachY), MX + 54, zy(reachY), C.yellow, 2);
      DD.line(inner, MX + 42, zy(cmdY), MX + 54, zy(cmdY), C.yellow, 2);
    }
    s('circle', { cx: MX, cy: MY, r: MR, fill: 'none', stroke: C.soft, 'stroke-width': 1.5 }, g);
    T(g, MX, MY - MR - 8, '放大 4 倍（示意）', 'sm', 'middle');
    tint(T(g, MX, MY - MR - 28, label, 'lab', 'middle'), labelCol);
    var lx = MX + MR + 6;
    if (cmdY - reachY < 4) { tint(T(g, lx, zy(reachY) + 5, '指令', 'sm'), C.orange); tint(T(g, lx, zy(reachY) + 21, '≈到達', 'sm'), C.blue); }
    else { tint(T(g, lx, zy(reachY) + 5, '到達', 'sm'), C.blue); tint(T(g, lx, Math.min(zy(cmdY), MY + MR - 4) + 5, '指令', 'sm'), C.orange); }
  }
  function legend(g) {
    DD.line(g, 30, 30, 60, 30, C.orange, 3, '7 5'); T(g, 68, 35, '指令位置（送給控制器的）', 'sm');
    DD.line(g, 260, 30, 290, 30, C.blue, 3); T(g, 298, 35, '到達位置（手臂真的到的）', 'sm');
  }

  function scene(opts) {
    clear();
    drawStatic(root, opts.capY);
    var tr = s('g', {}, root), a = arm(root);
    a.set(opts.tip);
    return { tr: tr, arm: a };
  }

  var steps = [
    { say: '按按鈕：手臂要移到按鈕上方、往下碰到按鈕，再用夠大的力壓下去。示範時，操作員用 VR 手把遙控手臂完成整個動作。',
      enter: function () {
        var sc = scene({ capY: CAP0, tip: P0 });
        T(root, 30, 35, '示範：人遙控手臂按下按鈕', 'hd');
        var blue = s('path', { d: '', fill: 'none', stroke: C.blue, 'stroke-width': 3, 'stroke-linecap': 'round' }, sc.tr);
        var cap = root.querySelector('rect[fill="' + C.red + '"]');
        var done = T(root, 620, 420, '', 'lab', 'middle');
        st.anim(2600, function (t) {
          var pts, tip;
          if (t < 0.85) { var u = t / 0.85; pts = samples(u); tip = pathPt(u); DD.set(cap, { y: CAP0, height: 318 - CAP0 + 1 }); }
          else { var v = (t - 0.85) / 0.15, y = DD.lerp(CAP0, CAP1, v); pts = samples(1).concat([{ x: CAPX, y: y }]); tip = { x: CAPX, y: y }; DD.set(cap, { y: y, height: 318 - y + 1 }); }
          blue.setAttribute('d', polyD(pts)); sc.arm.set(tip);
          done.textContent = t >= 1 ? '喀！按鈕按下去了' : '';
          done.style.fill = C.green;
        });
      } },
    { say: '資料裡每一步都記兩個位置：送出去的「指令位置」（橘色虛線）和手臂「真的到的位置」（藍色實線）。在空中兩條幾乎重合；碰到按鈕之後，指令還往下多走了一小段，手臂卻被按鈕擋住，只往下移了一點。',
      enter: function () {
        var sc = scene({ capY: CAP1, tip: { x: CAPX, y: CAP1 } });
        legend(root);
        var pts = samples(1);
        s('path', { d: polyD(pts.concat([{ x: CAPX, y: CAP1 }])), fill: 'none', stroke: C.blue, 'stroke-width': 3 }, sc.tr);
        s('path', { d: polyD(pts.concat([{ x: CAPX, y: 326 }])), fill: 'none', stroke: C.orange, 'stroke-width': 3, 'stroke-dasharray': '7 5' }, sc.tr);
        magnifier(root, CAP1, 326, CAP1, '指令比到達深：接觸偏移（幾毫米）', C.yellow);
      } },
    { say: '如果 VLA 學的是「到達位置」，它學到的就是手臂「到過」的地方，不包含往下多給的那一段。照著這個位置下指令，指令和到達幾乎沒有差距，力不夠，按鈕壓不下去。',
      enter: function () {
        var sc = scene({ capY: CAP0, tip: P0 });
        legend(root);
        T(root, 30, 62, 'VLA 用「到達位置」訓練後自己做', 'hd');
        var blue = s('path', { d: '', fill: 'none', stroke: C.blue, 'stroke-width': 3 }, sc.tr);
        var org = s('path', { d: '', fill: 'none', stroke: C.orange, 'stroke-width': 3, 'stroke-dasharray': '7 5' }, sc.tr);
        var mg = s('g', {}, root), fail = T(root, 620, 420, '', 'lab', 'middle');
        st.anim(2200, function (t) {
          var pts = samples(t), tip = pathPt(t);
          blue.setAttribute('d', polyD(pts)); org.setAttribute('d', polyD(t >= 1 ? pts.concat([{ x: CAPX, y: 306 }]) : pts));
          sc.arm.set(tip);
          if (t >= 1) {
            magnifier(mg, CAP0, 306, CAP0, '差距幾乎是 0：額外下壓力不足', C.red);
            fail.textContent = '碰到了，但沒按下去'; fail.style.fill = C.red;
          }
        });
      } },
    { say: '論文表 2：三種 VLA（共四種配置）改用到達位置訓練後，按鈕任務 80 次全部失敗；同樣的配置用指令位置訓練，按鈕是 35 次成功（80 次合計由本站加總）。圖 4 的插頭失敗例子也一樣：插頭停在插座口，沒有插到底。',
      enter: function () {
        var sc = scene({ capY: CAP0, tip: { x: CAPX, y: CAP0 } });
        legend(root);
        var pts = samples(1);
        s('path', { d: polyD(pts), fill: 'none', stroke: C.blue, 'stroke-width': 3 }, sc.tr);
        s('path', { d: polyD(pts.concat([{ x: CAPX, y: 306 }])), fill: 'none', stroke: C.orange, 'stroke-width': 3, 'stroke-dasharray': '7 5' }, sc.tr);
        var bx = 700, by = 70;
        s('rect', { x: bx, y: by, width: 180, height: 170, rx: 10, fill: '#10151c', stroke: C.line }, root);
        T(root, bx + 90, by + 26, '按鈕任務（論文表 2）', 'lab', 'middle');
        T(root, bx + 90, by + 46, '4 種配置 × 20 次，本站合計', 'sm', 'middle');
        T(root, bx + 90, by + 78, '用到達位置訓練', 'sm', 'middle');
        T(root, bx + 90, by + 102, '0 / 80', 'num', 'middle');
        T(root, bx + 90, by + 130, '用指令位置訓練', 'sm', 'middle');
        T(root, bx + 90, by + 154, '35 / 80', 'num', 'middle');
      } }
  ];
  st.stepper(steps);
});
