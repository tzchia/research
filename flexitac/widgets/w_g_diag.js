/* g_diag: where a FlexiTac build goes wrong, station by station along the signal path. Symptoms, causes and fixes
 * are the docs' (doc/_src/pages/get-started/troubleshooting.md, pyflexitac.md). Step 5 runs the docs' minimal
 * reader (read_raw.py: find 0xAA 0x55, take rows x cols bytes, reshape row-major) on a synthetic byte stream, so
 * the scrambled pictures are what that algorithm really returns. Press shapes, which lines are shorted and which
 * side is dead are illustrations (marked 示意). */
DD.register('g_diag', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function rich(p, x, y, parts, cls, anchor) {
    var t = s('text', { x: x, y: y, 'class': cls || 'lab' }, p);
    if (anchor) t.setAttribute('text-anchor', anchor);
    parts.forEach(function (q) {
      var sp = s('tspan', {}, t);
      if (typeof q === 'string') sp.textContent = q; else { sp.textContent = q[0]; sp.setAttribute('class', q[1]); }
    });
    return t;
  }
  function col(t, c) { t.style.fill = c; return t; }
  var GREY = '#6e7681', GREY2 = '#8b949e';

  /* ---------- the signal chain (always visible) ---------- */
  var title = T(svg, 24, 30, '', 'hd');
  var ST = [
    ['① 感測墊', '兩片電路板夾 Velostat'],
    ['② 接頭', '金手指・延長座・排線'],
    ['③ 讀取板＋Nano', '多工器＋移位暫存器'],
    ['④ USB 序列', '2,000,000 baud'],
    ['⑤ 主機讀取程式', '列數、欄數要對上韌體']
  ], boxes = [];
  ST.forEach(function (a, i) {
    var x = 24 + i * 172;
    var r = s('rect', { x: x, y: 46, width: 152, height: 56, rx: 8, fill: 'none', stroke: C.line, 'stroke-width': 1.5 }, svg);
    var t1 = T(svg, x + 76, 70, a[0], 'lab', 'middle'), t2 = T(svg, x + 76, 90, a[1], 'sm', 'middle');
    if (i < 4) DD.arrow(svg, svg, x + 154, 74, x + 170, 74, GREY2, 1.5);
    boxes.push({ r: r, t1: t1, t2: t2 });
  });
  function light(map) { /* map: index -> colour */
    boxes.forEach(function (b, i) {
      var c = map[i];
      DD.set(b.r, { stroke: c || C.line, fill: c ? 'rgba(88,196,221,0.07)' : 'none', 'stroke-width': c ? 2.2 : 1.5 });
      b.t1.style.fill = c || GREY2; b.t2.style.fill = c ? '#c9d1d9' : GREY;
    });
  }

  /* ---------- heatmap helper ---------- */
  function Heat(g, x, y, cell) {
    var cells = [], r, c;
    for (r = 0; r < 16; r++) for (c = 0; c < 32; c++) cells.push(s('rect', { x: x + c * cell, y: y + r * cell, width: cell - 1, height: cell - 1 }, g));
    this.draw = function (f, rows, cols) {
      for (var r = 0; r < 16; r++) for (var c = 0; c < 32; c++) {
        var el = cells[r * 32 + c];
        if (r >= rows || c >= cols) { el.setAttribute('display', 'none'); continue; }
        var v = Math.min(1, f[r * cols + c] / 200);
        el.setAttribute('display', 'inline');
        el.setAttribute('fill', 'rgb(' + Math.round(28 + v * 216) + ',' + Math.round(35 + v * 176) + ',' + Math.round(48 + v * 21) + ')');
      }
    };
  }
  function press(rows, cols, r0, c0, sr, sc, amp) {
    var f = new Array(rows * cols), r, c, v;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      v = Math.round(amp * Math.exp(-Math.pow((r - r0) / sr, 2) - Math.pow((c - c0) / sc, 2)));
      f[r * cols + c] = v === 0xAA ? 0xAB : v;       /* never put the start marker inside the payload */
    }
    return f;
  }
  function para(g, x, y, lines, lh) {
    lines.forEach(function (ln, i) {
      if (typeof ln === 'string') T(g, x, y + i * (lh || 22), ln, 'lab');
      else if (ln.length && typeof ln[0] === 'string' && ln.cls) T(g, x, y + i * (lh || 22), ln[0], ln.cls);
      else rich(g, x, y + i * (lh || 22), ln);
    });
  }
  function hd(str, c) { var a = [str]; a.cls = 'hd'; a.c = c; return a; }
  function sm(str) { var a = [str]; a.cls = 'sm'; return a; }

  var G = [];
  function grp() { var g = s('g', { display: 'none' }, svg); G.push(g); return g; }
  function show(i) { G.forEach(function (g, k) { g.setAttribute('display', k === i ? 'inline' : 'none'); }); }

  /* ---------- step 1: which half is failing ---------- */
  var g1 = grp();
  T(g1, 24, 146, '先跑這一行，看它印出的三個數字', 'hd');
  s('rect', { x: 24, y: 158, width: 852, height: 40, rx: 6, fill: '#0d1117', stroke: C.line }, g1);
  T(g1, 40, 183, 'flexitac-stream --port <port>', 'tk');
  rich(g1, 300, 183, ['印出 ', ['fps', 'tk'], '（每秒幾張）、', ['raw_max', 'tk'], '（最大原始值）、', ['norm_max', 'tk'], '（正規化到 0–1 後的最大值）'], 'sm');
  s('rect', { x: 24, y: 214, width: 416, height: 150, rx: 8, fill: 'rgba(255,146,72,0.06)', stroke: C.orange, 'stroke-width': 1.5 }, g1);
  col(T(g1, 40, 240, '畫面照常進來，但……', 'hd'), C.orange);
  para(g1, 40, 268, ['有些點不亮、數值卡住，', '或亮在不該亮的地方。', '', '→ 文件：先查 ① 感測墊、② 接頭與排線']);
  s('rect', { x: 460, y: 214, width: 416, height: 150, rx: 8, fill: 'rgba(154,114,172,0.07)', stroke: C.purple, 'stroke-width': 1.5 }, g1);
  col(T(g1, 476, 240, '根本沒有畫面，或整張都不對', 'hd'), C.purple);
  para(g1, 476, 268, ['沒有序列埠、fps = 0、燒錄失敗，', '或整張圖錯位、歪斜。', '', '→ 文件：先查 ③ 韌體、④ USB、⑤ 讀取設定']);
  rich(g1, 24, 396, ['PyFlexiTac 預設韌體的參考值：', ['12 × 32', 'num'], ' 的畫面、', ['2,000,000', 'num'], ' baud，大約 ', ['100', 'num'], ' fps 以上。']);
  T(g1, 24, 420, '文件特別註明這是參考值，不是及格線：電腦、USB、視覺化程式都會影響。', 'sm');
  T(g1, 24, 444, 'norm_max 不能當力道看：有接觸時，每張畫面都除以自己的最大值，最強的點永遠是 1（文件）。', 'sm');
  T(g1, 24, 466, '有備用零件時，可以換上去看故障是否跟著零件走，用來分辨 ①②（文件）。', 'sm');

  /* ---------- step 2: crooked gold fingers ---------- */
  var g2 = grp(), h2 = new Heat(g2, 24, 150, 13);
  var cap2 = T(g2, 24, 326, '', 'sm');
  T(g2, 24, 344, '示意：按壓形狀、短路的是哪兩條線，都是本站設定的例子', 'sm');
  T(g2, 470, 150, '一次按壓，亮兩塊', 'hd');
  para(g2, 470, 178, [
    sm('症狀'), '・一次按壓亮兩塊，中間隔著沒亮的列', '・有些列永遠不亮', '・相鄰的點讀數一模一樣',
    sm('原因'), '金手指或排線斜著插進 FFC 延長座：', '一根金手指碰到兩個接點，兩條線就短路。',
    [['20', 'num'], '-pin 延長座比 ', ['12', 'num'], ' 根金手指、', ['16', 'num'], '-pin 排線都寬。'],
    sm('修法'), '拔掉 USB，掀開卡榫，貼著開口的同一側', '插到底、接點朝上；排線那一端也一樣。'], 23);
  function draw2(shorted) {
    var f = press(12, 32, 3, 20, 1.3, 2.6, 200), c;
    if (shorted) for (c = 0; c < 32; c++) { var m = Math.max(f[3 * 32 + c], f[8 * 32 + c]); f[3 * 32 + c] = m; f[8 * 32 + c] = m; }
    h2.draw(f, 12, 32);
    cap2.textContent = shorted ? '插歪：列索引 3 和 8（從 0 算）的線短路，兩列讀到同一個值' : '插正：按一下只亮一塊';
  }

  /* ---------- step 3: dead rows / columns ---------- */
  var g3 = grp(), h3 = new Heat(g3, 24, 150, 13);
  var cap3 = T(g3, 24, 372, '', 'sm');
  T(g3, 24, 390, '示意：整片均勻按壓時的畫面；哪一邊不亮是本站設定的例子', 'sm');
  T(g3, 24, 448, '文件還提到：排線接點朝錯面插入，會讓「一整邊」失效（沒有說是哪一邊，本站不畫）。', 'sm');
  var t3 = [T(g3, 470, 150, '', 'hd')], k3;
  for (k3 = 0; k3 < 5; k3++) t3.push(T(g3, 470, 180 + k3 * 23, '', 'lab'));
  T(g3, 470, 318, '共通的檢查（指令的列數要和韌體一樣）', 'sm');
  var cmd3a = T(g3, 470, 340, '', 'tk'), cmd3b = T(g3, 470, 357, '', 'tk'), rest3 = s('g', {}, g3);
  T(rest3, 470, 364, '沿著同一欄一路按過去，看哪幾列沒反應。', 'lab');
  rich(rest3, 470, 387, [['raw_max', 'tk'], ' 一直卡在 ', ['0', 'num'], ' 或 ', ['255', 'num'], '：通常是連接問題，例如斷線或短路。']);
  T(rest3, 470, 410, '文件的順序：先重插接頭，再重燒韌體，最後換一塊板子交叉測。', 'lab');
  var CASE3 = [
    { rows: 12, cmd: ['flexitac-stream --port <port> --per-row'], cap: '12 × 32 的畫面：沿著一邊的一條是 0',
      t: ['沿著一邊的一條不亮', '文件列了兩個可能：', '・Velostat 沒蓋到那一邊', '・上下兩片軟性電路板疊歪了，', '　邊緣的交叉點沒有重疊', ''],
      f: function (r, c) { return r > 9 ? 0 : 150; } },
    { rows: 16, cmd: ['flexitac-stream --port <port> \\', '    --rows 16 --cols 32 --per-row'], cap: '16 × 32 的畫面：第 0–3 列一直接近 0',
      t: ['前 4 列不亮：這不是故障', '硬體 repo 的 32_16_fast.ino 掃 16 列，', 'V2 感測墊只有 12 列。', '文件：第 0–3 列「設計上就沒接」。', '用 --rows 16 讀，或改燒 PyFlexiTac', '的 12 列韌體。'],
      f: function (r, c) { return r < 4 ? 0 : 150; } }
  ];
  function draw3(i) {
    var k = CASE3[i], f = [], r, c;
    for (r = 0; r < k.rows; r++) for (c = 0; c < 32; c++) f.push(k.f(r, c) ? k.f(r, c) - ((r * 7 + c * 13) % 5) * 8 : 0);
    h3.draw(f, k.rows, 32);
    cap3.textContent = k.cap;
    k.t.forEach(function (str, j) { t3[j].textContent = str; });
    cmd3a.textContent = k.cmd[0]; cmd3b.textContent = k.cmd[1] || '';
    rest3.setAttribute('transform', 'translate(0,' + (k.cmd[1] ? 16 : 0) + ')');
  }

  /* ---------- step 4: port, baud, frames ---------- */
  var g4 = grp();
  T(g4, 24, 146, '線上跑的就是這樣一串位元組', 'hd');
  (function () {
    var x = 24, k;
    for (k = 0; k < 2; k++) {
      s('rect', { x: x, y: 160, width: 36, height: 30, rx: 4, fill: 'rgba(244,211,69,0.14)', stroke: C.yellow }, g4); T(g4, x + 18, 180, 'AA', 'tk', 'middle');
      s('rect', { x: x + 38, y: 160, width: 36, height: 30, rx: 4, fill: 'rgba(244,211,69,0.14)', stroke: C.yellow }, g4); T(g4, x + 56, 180, '55', 'tk', 'middle');
      s('rect', { x: x + 76, y: 160, width: 330, height: 30, rx: 4, fill: 'rgba(88,196,221,0.10)', stroke: C.blue }, g4);
      rich(g4, x + 241, 180, [['384', 'num'], ' 個位元組＝12 × 32，一列接一列'], 'sm', 'middle');
      x += 414;
    }
    T(g4, 864, 180, '…', 'lab');
  })();
  rich(g4, 24, 214, ['開頭記號 ', ['0xAA 0x55', 'num'], '；每個位元組＝ADC 讀數 ÷ 4（10 位元變 8 位元）。沒有檢查碼、沒有序號、沒有長度欄位。'], 'sm');
  var ROWS4 = [
    ['沒有序列埠', '換一條 USB 線（很多 mini-USB 線只供電）；舊系統裝 CH340 驅動；Linux 上 brltty 可能搶走裝置'],
    ['Permission denied', 'Linux：把使用者加進 dialout 群組，重新登入'],
    ['沒有畫面、fps = 0', '重燒韌體；兩邊都要是 2,000,000 baud；確認讀的是讀取板的埠；關掉其他佔用埠的程式'],
    ['燒錄卡住、not in sync', '舊 bootloader 的 Nano：改用 atmega328old 這個選項'],
    ['fps 偏低', '慢的 USB hub、主機太忙、或每張都畫；即時用途改呼叫 read_latest()']
  ];
  T(g4, 24, 250, '看到什麼', 'sm'); T(g4, 220, 250, '文件給的檢查順序', 'sm');
  DD.line(g4, 24, 258, 876, 258, C.line, 1);
  ROWS4.forEach(function (r, i) {
    var y = 282 + i * 36;
    col(T(g4, 24, y, r[0], 'lab'), '#e6edf3');
    T(g4, 220, y, r[1], 'sm');
    DD.line(g4, 24, y + 13, 876, y + 13, C.line, 0.6);
  });
  T(g4, 24, 470, '鮑率不對時，位元組全是亂碼，讀取程式永遠找不到開頭記號（文件）。', 'sm');

  /* ---------- step 5: reader settings do not match the firmware ---------- */
  var g5 = grp(), hA = new Heat(g5, 24, 172, 12), hB = new Heat(g5, 470, 172, 12);
  var capA = T(g5, 24, 162, '', 'sm'), capB = T(g5, 470, 162, '', 'sm');
  var out5 = [T(g5, 24, 392, '', 'hd'), T(g5, 24, 414, '', 'lab'), T(g5, 24, 436, '', 'lab')];
  var cnt5 = rich(g5, 876, 392, [''], 'lab', 'end');
  var hint5 = col(T(g5, 24, 457, '', 'sm'), C.blue);
  function hintText() {
    var at = '按壓中心在感測墊的列索引 ' + row5 + '：';
    if (cur5 === 1) return at + '在韌體畫面裡是列索引 ' + (row5 + 4) + '。右圖只留左圖的前 12 列，' + (row5 >= 8 ? '所以它只剩邊緣或完全看不到。' : '所以還看得到；把滑桿移到 8–11，它就被截掉。');
    if (cur5 === 2) return row5 <= 3 ? at + '最下面 4 列是下一張前 4 列的殘影（往右錯開兩格）。' : at + '殘影只來自下一張的前 4 列，離得越遠越淡。把滑桿移到 0–3 最清楚。';
    return '';
  }
  T(g5, 24, 478, '本站用 JavaScript 重寫文件的讀取迴圈（找 AA 55 → 取 列×欄 個位元組 → 逐列排回），餵 6 張合成畫面的示範；按壓形狀為示意。', 'sm');
  var CASE5 = [
    { fw: 12, rr: 12, rc: 32, h: '設定一致：畫面正確', a: '韌體送 12 × 32，讀取程式也用 12 × 32。', b: '' },
    { fw: 16, rr: 12, rc: 32, h: '韌體 16 列、讀 12 列：最上面 4 列不亮，靠一端的按壓看不到',
      a: '讀取程式只拿每張的前 384 個位元組：前 4 列是沒接線的 0，感測墊最後 4 列被丟掉。', b: '修法：用 --rows 16 讀，或改燒 PyFlexiTac 的 12 列韌體。' },
    { fw: 12, rr: 16, rc: 32, h: '韌體 12 列、讀 16 列：fps 約剩一半，最下面 4 列出現上面的殘影',
      a: '一張不夠 512 個位元組，讀取程式把下一張的開頭也吃進來；這份合成資料裡是每兩張讀到一張。', b: '列索引 12（從 0 算，也就是第 13 排）開頭那兩格亮點，就是下一張的 AA 55。修法：用預設的 12 列讀。' },
    { fw: 12, rr: 12, rc: 31, h: '欄數設成 31：按壓區逐列多偏一格，整塊變斜',
      a: '每一列少拿 1 個位元組，下一列就往旁邊多偏一格。', b: '修法：--cols 用韌體編譯時的值（V2 是 32）。' }
  ];
  var cur5 = 0, row5 = 2;
  function stream(fwRows, r0, nframes) {
    var out = [], sensor = press(12, 32, r0, 20, 2.3, 2.3, 200), k, i;
    for (k = 0; k < nframes; k++) {
      out.push(0xAA, 0x55);
      if (fwRows === 16) for (i = 0; i < 128; i++) out.push(0);
      for (i = 0; i < 384; i++) out.push(sensor[i]);
    }
    return out;
  }
  function reader(buf, rows, cols) {            /* read_raw.py, on a finite buffer */
    var N = rows * cols, frames = [], pos = 0, i;
    for (;;) {
      i = -1;
      for (var j = pos; j + 1 < buf.length; j++) if (buf[j] === 0xAA && buf[j + 1] === 0x55) { i = j; break; }
      if (i < 0 || buf.length < i + 2 + N) break;
      frames.push(buf.slice(i + 2, i + 2 + N));
      pos = i + 2 + N;
    }
    return frames;
  }
  function draw5() {
    var k = CASE5[cur5], NF = 6, buf = stream(k.fw, row5, NF), fr = reader(buf, k.rr, k.rc);
    var sent = buf.slice(2, 2 + k.fw * 32);
    hA.draw(sent, k.fw, 32); hB.draw(fr[0], k.rr, k.rc);
    capA.textContent = '韌體送出的一張：' + k.fw + ' × 32' + (k.fw === 16 ? '（V2 感測墊接在第 4–15 列）' : '');
    capB.textContent = '讀取程式拼出來的：' + k.rr + ' × ' + k.rc;
    out5[0].textContent = k.h; out5[1].textContent = k.a; out5[2].textContent = k.b;
    col(out5[0], cur5 === 0 ? C.green : C.orange);
    cnt5.firstChild.textContent = '送出 ' + NF + ' 張，讀到 ' + fr.length + ' 張';
    hint5.textContent = hintText();
  }

  /* ---------- controls (created before the stepper; shown only on their step) ---------- */
  var ch2 = st.choice({ label: '金手指', items: [{ label: '插正', value: 0 }, { label: '插歪（短路）', value: 1 }], initial: 0, onpick: function (v) { draw2(!!v); } });
  var box2 = st.bar.lastChild;
  var ch3 = st.choice({ label: '畫面', items: [{ label: '邊緣一條不亮', value: 0 }, { label: '前 4 列不亮', value: 1 }], initial: 0, onpick: function (v) { draw3(v); } });
  var box3 = st.bar.lastChild;
  var ch5 = st.choice({ label: '設定', items: [{ label: '一致', value: 0 }, { label: '韌體 16・讀 12', value: 1 }, { label: '韌體 12・讀 16', value: 2 }, { label: '欄數 31', value: 3 }], initial: 0, onpick: function (v) { cur5 = v; draw5(); } });
  var box5 = st.bar.lastChild;
  var sl5 = st.slider({ label: '按壓中心', min: 0, max: 11, step: 1, value: 2, fmt: function (v) { return '列索引 ' + v; }, oninput: function (v) { row5 = v; draw5(); } });
  var box5b = sl5.el.parentNode;
  function ctl(i) { box2.style.display = i === 1 ? '' : 'none'; box3.style.display = i === 2 ? '' : 'none'; box5.style.display = box5b.style.display = i === 4 ? '' : 'none'; }

  st.stepper([
    { say: '訊號從感測墊一路走到主機，共五站。先看 flexitac-stream 印出的數字，就能判斷該先查前兩站的硬體，還是後三站的韌體與設定。',
      enter: function () { show(0); ctl(0); title.textContent = '訊號走過的五站'; light({ 0: C.orange, 1: C.orange, 2: C.purple, 3: C.purple, 4: C.purple }); } },
    { say: '一次按壓亮兩塊？文件說這類症狀通常出在第二站：金手指斜著插進延長座，兩條線短路。按下「插歪」看畫面怎麼變。',
      enter: function () { show(1); ctl(1); title.textContent = '第二站：金手指插歪'; light({ 1: C.blue }); ch2.pick(0, true); draw2(false); } },
    { say: '有些列或欄一直沒反應時，文件要你查感測墊和排線。其中一種其實不是故障：16 列韌體配 12 列的 V2 感測墊。',
      enter: function () { show(2); ctl(2); title.textContent = '第一、二站：有些列或欄不亮'; light({ 0: C.blue, 1: C.blue }); ch3.pick(0, true); draw3(0); } },
    { say: '讀取板每張畫面只送兩個位元組的開頭記號，加上一列接一列的讀數。沒有埠、沒有畫面時，文件要你依序查線材、驅動、韌體和鮑率。',
      enter: function () { show(3); ctl(3); title.textContent = '第三、四站：沒有埠、沒有畫面'; light({ 2: C.blue, 3: C.blue }); } },
    { say: '協定裡沒有長度欄位，所以讀取程式的列數、欄數必須和韌體一樣。切換設定，比較同一個按壓會被讀成什麼樣子。',
      enter: function () { show(4); ctl(4); title.textContent = '第五站：讀取設定和韌體對不上'; light({ 4: C.blue }); cur5 = 0; ch5.pick(0, true); sl5.set(2); } }
  ]);
});
