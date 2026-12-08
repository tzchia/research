// Headless Chrome (CDP, real time so requestAnimationFrame runs) screenshot + layout check.
// usage: node shot.mjs <url> <out.png> [--w 1000] [--h 900] [--wait 1200] [--sel "css"] [--js "expr run before the shot"] [--after 800] [--full]
// Prints one JSON line: { logs: [console errors / exceptions], issues: [svg text outside the viewBox, text-on-text overlaps, page overflow] }
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const a = process.argv.slice(2), url = a[0], out = a[1];
const opt = (k, d) => { const i = a.indexOf("--" + k); return i < 0 ? d : a[i + 1]; };
const W = +opt("w", 1000), H = +opt("h", 900), wait = +opt("wait", 1200), sel = opt("sel", ""), js = opt("js", ""), after = +opt("after", 800), full = a.includes("--full");
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn("/usr/bin/google-chrome", ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, `--window-size=${W},${H}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === "page"); } catch {} }
if (!target) { console.log(JSON.stringify({ error: "chrome did not start" })); chrome.kill(); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener("open", r, { once: true }));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener("message", ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push("console.error " + m.params.args.map(x => x.value ?? x.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") logs.push("LOG " + m.params.entry.text + " " + (m.params.entry.url || ""));
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); return r.result?.result?.value; };
await send("Runtime.enable"); await send("Page.enable"); await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 800 });
await send("Page.navigate", { url });
await sleep(wait);
if (js) { await ev(js); await sleep(after); }
const check = `(() => {
  const issues = [];
  document.querySelectorAll('details').forEach(d => d.open = true);
  for (const svg of document.querySelectorAll('svg')) {
    const vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || !vb.width) continue;
    const name = (svg.closest('[data-dd]')?.getAttribute('data-dd')) || svg.closest('figure')?.id || svg.querySelector('title')?.textContent?.slice(0, 30) || 'svg';
    const boxes = [];
    for (const t of svg.querySelectorAll('text')) {
      if (!t.textContent.trim()) continue;
      const cs = getComputedStyle(t); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
      let hidden = false; for (let p = t.parentNode; p && p !== svg; p = p.parentNode) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) hidden = true; }
      if (hidden) continue;
      if (t.getAttribute('transform') || t.closest('[transform*="rotate"]')) continue;
      let b; try { b = t.getBBox(); } catch { continue; }
      const m = t.getCTM(), sm = svg.getCTM(); if (!m || !sm) continue;
      const k = sm.inverse().multiply(m);
      const x = b.x * k.a + k.e, y = b.y * k.d + k.f, w = b.width * k.a, h = b.height * k.d;
      if (x < -1 || y < -1 || x + w > vb.width + 1 || y + h > vb.height + 1) issues.push(name + ': text outside viewBox: "' + t.textContent.slice(0, 24) + '" [' + [x, y, x + w, y + h].map(v => Math.round(v)).join(',') + ']');
      boxes.push({ x, y, w, h, s: t.textContent.slice(0, 18) });
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const p = boxes[i], q = boxes[j];
      const ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), oy = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y);
      if (ox > 3 && oy > 4) issues.push(name + ': text overlap: "' + p.s + '" × "' + q.s + '"');
    }
  }
  const de = document.documentElement; if (de.scrollWidth > de.clientWidth + 1) issues.push('page overflows horizontally: ' + de.scrollWidth + ' > ' + de.clientWidth);
  return issues;
})()`;
const issues = await ev(check);
let clip;
if (sel) clip = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({block:'start'}); const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height, scale: 1 }; })()`);
const metrics = await send("Page.getLayoutMetrics");
const cs = metrics.result.cssContentSize || metrics.result.contentSize;
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: clip || (full ? { x: 0, y: 0, width: cs.width, height: cs.height, scale: 1 } : { x: 0, y: 0, width: W, height: H, scale: 1 }) });
if (shot.result?.data) writeFileSync(out, Buffer.from(shot.result.data, "base64"));
console.log(JSON.stringify({ out, logs, issues }));
ws.close(); chrome.kill(); process.exit(0);
