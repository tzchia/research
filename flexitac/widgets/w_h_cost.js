/* h_cost: what one setup costs, three price lists on one dollar axis.
 * Real (per-item prices): FlexiTac tech report sec. 2 (FPC pair $3.55 @30 / $1.36 @1000; readout PCB $3.10 / $2.61 without
 *       MCU; Arduino Nano ~ $25); V2 fabrication guide bill of materials; V1 (3D-ViTac) bill of materials.
 * Site's own: every sum (31.65, 28.97, 6.65, 3.97, 43.27, 18.17, 38.49, 13.39) — recomputed in tools/check_h.py.
 *       43.27 uses guide items 10-11 (Adafruit extenders) and rounds each multi-pack unit price to cents first.
 * Two choices: order volume (changes the paper row only) and with / without the Arduino Nano. Without it, the Nano
 *       segment is NOT drawn, later segments move left, and the total label sits at the real amount on the dollar axis;
 *       a dashed tick keeps the with-Nano total for reference. */
DD.register('h_cost', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var AX = 250, PX = 12.4;
  function tint(el, c) { el.style.fill = c; return el; }
  var COL = { fpc: C.orange, pcb: C.green, nano: C.blue, mat: C.purple, cab: '#8b949e' };
  var NAME = { fpc: '軟板一對', pcb: '讀取板', nano: 'Arduino Nano', mat: '薄膜、膠帶等耗材', cab: '線材（各列範圍見下方說明）' };
  var SHORT = { fpc: '軟板', pcb: '讀取板', nano: 'Nano', mat: '耗材', cab: '線材' };
  var vol = 30, withNano = true;

  /* legend */
  var lx = 20;
  ['fpc', 'pcb', 'nano', 'mat', 'cab'].forEach(function (k) {
    s('rect', { x: lx, y: 22, width: 12, height: 12, rx: 2, fill: COL[k] }, svg);
    var t = T(svg, lx + 18, 33, NAME[k], 'sm'); tint(t, C.soft);
    lx += 18 + t.getComputedTextLength() + 22;
  });

  function paperItems() { return vol === 30 ? [['fpc', 3.55], ['pcb', 3.10], ['nano', 25]] : [['fpc', 1.36], ['pcb', 2.61], ['nano', 25]]; }
  var ROWS = [
    { y: 88, name: 'FlexiTac 論文', sub: function () { return '技術報告；訂 ' + vol + ' 套時的單價'; }, items: paperItems, claim: '論文自己的說法：一套約 30 美元' },
    { y: 178, name: '第二代製作指南', sub: function () { return '材料表逐項換算成一套'; },
      items: function () { return [['fpc', 2.5], ['mat', 0.5302], ['pcb', 5], ['nano', 25.10], ['cab', 10.14]]; }, claim: '指南自己的小計：感測墊約 4、讀取板約 30、線材等約 10 美元' },
    { y: 268, name: '第一代材料表', sub: function () { return '3D-ViTac；感測墊一組'; },
      items: function () { return [['mat', 5.3445], ['cab', 3.045], ['pcb', 5], ['nano', 25.10]]; }, claim: '材料表自己的小計：約 35 美元' }
  ];
  ROWS.forEach(function (r) {
    T(svg, 20, r.y + 4, r.name, 'lab'); r.subT = T(svg, 20, r.y + 23, '', 'sm');
    r.g = s('g', {}, svg);
    r.sum = tint(T(svg, 0, r.y + 6, '', 'num'), C.yellow);
    r.det = tint(T(svg, AX, r.y + 34, '', 'sm'), C.soft);
    T(svg, AX, r.y + 53, r.claim, 'sm');
  });
  var AY = 330;
  DD.line(svg, AX, AY, AX + 45 * PX, AY, C.mute, 1.2);
  [0, 10, 20, 30, 40].forEach(function (d) {
    DD.line(svg, AX + d * PX, AY, AX + d * PX, AY + 5, C.mute, 1); T(svg, AX + d * PX, AY + 19, d + ' 美元', 'tk', 'middle');
    DD.line(svg, AX + d * PX, 60, AX + d * PX, AY, C.line, 1, '2 5');
  });
  T(svg, 20, 378, '每一段的單價來自各自的來源，「加總」都是本站算的。指南那一列用第 10、11 項轉接座，多件裝先換算成單件、四捨五入到美分。', 'sm');
  T(svg, 20, 400, '論文那一列沒有算薄膜、護貝膜、膠帶和線材；兩份材料表的耗材是「一捲的價格 × 用掉的比例」。', 'sm');
  T(svg, 20, 422, '線材的範圍兩列不同：第二代指南含兩條排線、兩個轉接座和 USB 線；第一代材料表只計排線，USB 線另列在工具類、沒有算進來。', 'sm');
  T(svg, 20, 444, '第一次下單要付的比一套的價格多：膠帶要買整捲，讀取板一次報價 5 片，軟板量少時單價較高。', 'sm');

  var SAY = {
    '30y': '論文的價目：訂 30 套時，軟板一對 3.55、讀取板 3.10、Arduino Nano 約 25 美元，加起來 31.65。光是 Arduino 就佔了將近八成。',
    '1000y': '訂到 1000 套，軟板和讀取板都變便宜，但總價只從 31.65 降到 28.97 美元，因為 Arduino 的 25 美元沒有變。',
    '30n': '不算 Arduino，論文那一列只剩 6.65 美元。論文提到可以把微控制器直接做在讀取板上，但沒有給那樣做的價格。',
    '1000n': '不算 Arduino、訂 1000 套：軟板加讀取板是 3.97 美元。這還不含 Velostat、膠帶和排線。'
  };
  function fmt(v) { return (Math.round(v * 100 + 1e-6) / 100).toFixed(2); }
  function draw() {
    ROWS.forEach(function (r) {
      while (r.g.firstChild) r.g.removeChild(r.g.firstChild);
      var x = AX, sum = 0, full = 0, parts = [];
      r.items().forEach(function (it) {
        var w = it[1] * PX;
        full += it[1];
        if (it[0] === 'nano' && !withNano) return;          /* excluded: takes no room on the dollar axis */
        s('rect', { x: (x + 0.5).toFixed(2), y: r.y - 10, width: Math.max(w - 1, 1).toFixed(2), height: 22, rx: 2, fill: COL[it[0]], stroke: COL[it[0]], 'stroke-width': 1.2,
          'data-k': it[0] }, r.g);
        sum += it[1]; parts.push(SHORT[it[0]] + ' ' + fmt(it[1]));
        x += w;
      });
      if (!withNano) {                                      /* reference: where the total was with the Nano */
        var fx = AX + full * PX;
        DD.line(r.g, fx, r.y - 14, fx, r.y + 16, C.blue, 1.2, '4 3');
        tint(T(r.g, fx - 6, r.y + 6, '含 Nano：' + fmt(full), 'sm', 'end'), C.soft);
      }
      r.subT.textContent = r.sub();
      r.sum.textContent = '＝ ' + fmt(sum);
      r.sum.setAttribute('x', (AX + sum * PX + 8).toFixed(1));
      r.det.textContent = parts.join(' ＋ ');
    });
    st.say(SAY[vol + (withNano ? 'y' : 'n')]);
  }
  st.choice({ label: '訂量（只影響論文那一列）', items: [{ label: '30 套', value: 30 }, { label: '1000 套', value: 1000 }], onpick: function (v) { vol = v; draw(); } });
  st.choice({ label: 'Arduino Nano', items: [{ label: '含', value: 1 }, { label: '不含', value: 0 }], onpick: function (v) { withNano = !!v; draw(); } });
  draw();
});
