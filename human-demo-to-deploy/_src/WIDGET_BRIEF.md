# Animated explainers for the "human demo → deploy" digest page: common brief

## What this is
A public 繁體中文 page on a personal research-notes site (static HTML, dark theme) reads 20 robot-learning papers side by side. The owner asked for explanations in the manner of the 3Blue1Brown YouTube channel. On this page that means small animated, steppable figures that each build ONE idea from a concrete picture:

- Start from something the reader can see (a camera, an arm, dots on a plot), not from a definition.
- One new thing per step. Each step has one sentence of narration (≤ 70 characters of 繁中) and one visible change that the sentence describes.
- Motion carries meaning: a thing moves because the quantity it stands for changes. No decorative motion.
- The surprising fact comes late, after the picture that makes it obvious.
- Colour is used consistently inside a widget (one colour = one concept) and labelled directly on the picture, not in a separate legend when avoidable.
- The reader can then play: a slider or a draggable point, with live numbers.

Readers are engineers who have not read the papers. Language: 繁體中文, Taiwan usage (模擬, 資料, 影片, 機器人, 夾爪, 遙操作, 策略, 軌跡). Keep method names in English. Plain sentences, no hype, no em dashes.

## Files
Work in `<_src>/`.

- `lib.js`: the helper library. READ IT FIRST (150 lines). Do not edit it; if you need something it lacks, write a local helper inside your widget file and tell me in your report.
- `dd.css`: styles for the controls and SVG text classes (`lab` 14px, `sm` 12.5px, `hd` 15px bold, `num` yellow mono 15px, `big` 24px mono, `tk` 12px mono). Do not edit.
- `widgets/w_demo.js`: a 12-line example of the API.
- `harness.html?w=<name>&h=<svg height>`: loads `widgets/w_<name>.js` alone.
- `tools/shot.mjs`: headless Chrome screenshot + layout checker (real-time, so animations run).
- You write only `widgets/w_<name>.js` (one file per widget) and screenshots under `shots/`.

## API (from lib.js)
`DD.register(name, function (st) {...})`. `st.svg` is an `<svg viewBox="0 0 900 H">`; `st.W` = 900, `st.H` = H.
- Drawing: `DD.s(tag, attrs, parent)` (SVG element), `DD.text(parent, x, y, str, cls, anchor)`, `DD.line(parent, x1, y1, x2, y2, color, width, dash)`, `DD.arrow(svg, parent, x1, y1, x2, y2, color, width)`, `DD.set(el, attrs)`, colours in `DD.C` (blue, yellow, green, red, purple, teal, orange, ink, soft, mute, dim, line, bg).
- Narration: `st.say(text)`; the stepper calls it for you.
- Steps: `st.stepper([{say, enter(st, i)}])`. `enter` must put the picture into that step's full state from ANY previous state (the reader can jump 1 → 4 → 2). The usual pattern: build every element once, then each `enter` sets visibility/positions, animating with `st.anim(durationMs, fn(t))`. Tweens started with `st.anim` / `st.loop` are cancelled automatically when the step changes.
- Controls: `st.slider({label, min, max, step, value, fmt, oninput})` returns `{set, get, fire}`; `st.choice({label, items: [{label, value}], onpick})`; `st.button(label, onclick)`; `st.drag(node, onmove(x, y))` for pointer dragging in viewBox coordinates.
- `DD.reduce` is true when the reader prefers reduced motion; `st.anim` then jumps to the end state, so every step must also be correct with no animation at all.

## Hard requirements
1. No external libraries, fonts, images or network requests. Plain ES5-style JavaScript like lib.js (var, function), no build step.
2. Never use `innerHTML`. Text goes through `textContent` / `DD.text`.
3. viewBox width is 900; keep H ≤ 460. On phones the SVG is shown at a minimum width of 640 px and scrolls sideways, so SVG text below 12 px is not allowed and long sentences belong in the narration (`st.say`), not inside the SVG.
4. No SVG text may leave the viewBox or overlap other text in ANY step. The checker reports both; fix until `issues` is empty for every step. (Hide unused elements with `display: none` or opacity 0; the checker skips hidden text.)
5. Deterministic: if you need randomness, use a small seeded generator (for example mulberry32) so every load looks the same.
6. Every number that is presented as a paper's result must be exactly one of the numbers given in your spec below, attributed in the SVG or narration to the paper by name. Anything you compute yourself for illustration must be labelled 「示意」 in the picture. Do not invent paper results, and do not round paper numbers.
7. Controls must work by keyboard and touch (the lib's buttons and sliders already do; for `st.drag`, also give a slider or preset buttons so the idea is reachable without dragging).
8. The first step must look complete and inviting as a still image, because many readers will not press anything.

## How to verify (do this, look at the images, iterate)
```
cd <_src>
# desktop, step k (0-based): click the k-th numbered step button, wait for the animation, shoot the widget only
node tools/shot.mjs "file://$PWD/harness.html?w=NAME&h=440" shots/NAME_s2.png --w 1000 --h 900 --sel "figure" \
  --js "document.querySelectorAll('.dd-num')[2].click()" --after 2500
# phone width
node tools/shot.mjs "file://$PWD/harness.html?w=NAME&h=440" shots/NAME_m.png --w 390 --h 900 --sel "figure"
```
The tool prints `{"logs": [...], "issues": [...]}`: `logs` are console errors and exceptions (must be empty), `issues` are layout problems (must be empty). Open each PNG with the Read tool and judge it as a reader would: is the step's sentence visibly true in the picture? Is anything cramped, clipped, or ambiguous? Check every step at desktop width, at least the first and last step at 390 px, and after moving each slider to both ends (set `input.value` and dispatch an `input` event in `--js`). Also run the steps out of order once (for example 4 → 1 → 3) to confirm `enter` is state-independent.

## What to report back
For each widget: the file path, the final list of step sentences, which numbers appear and where each came from (spec line), what you verified (steps × widths, checker output), and anything in the spec you think is wrong or unclear. Keep the report under 300 words per widget.
