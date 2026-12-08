#!/usr/bin/env python3
"""Build ../index.html for the human-demo-to-deploy digest.

Inputs (all in this folder):
  papers/<id>.json     per-paper data written from a full read of each paper (numbers carry line refs)
  figs_manifest.json   original figures we may host (CC-licensed papers only)
  content.py           section prose, paper order, per-paper links and videos
  lib.js, widgets/     animated explainers
  dd.css               styles for the explainers
Run:  python3 build.py   (then tools/shot.mjs to check the result)
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import content as C  # noqa: E402

esc = html.escape
WARN = []


def load(pid):
    return json.load(open(os.path.join(HERE, 'papers', pid + '.json'), encoding='utf-8'))


FIGS = json.load(open(os.path.join(HERE, 'figs_manifest.json'), encoding='utf-8'))


def em_width(s):
    """Rough text width in em: CJK and full-width = 1, ASCII letters/digits about 0.56."""
    w = 0.0
    for ch in s:
        o = ord(ch)
        if o < 0x2000:
            w += 0.34 if ch in ' .,:;|!il' else (0.62 if ch.isupper() or ch.isdigit() else 0.56)
        else:
            w += 1.0
    return w


def wrap2(s, max_em):
    """Split s into at most two lines no wider than max_em; prefer breaks after spaces, slashes and CJK punctuation."""
    if em_width(s) <= max_em:
        return [s]
    best, cut = None, None
    for i in range(1, len(s)):
        a, b = s[:i].rstrip(), s[i:].lstrip()
        if s[i - 1].isascii() and s[i].isascii() and s[i - 1] not in ' /、，；：-' and s[i] != ' ':
            continue  # do not split inside an ASCII word
        score = max(em_width(a), em_width(b))
        if best is None or score < best:
            best, cut = score, (a, b)
    return list(cut) if cut else [s]


# ───────── self-drawn figure: pipeline strip ─────────
def strip_svg(j):
    steps = j['pipeline']
    n = len(steps)
    gap, m = 22, 6
    bw = (900 - 2 * m - (n - 1) * gap) / n
    H = 100
    o = ['<div class="svgwrap"><svg viewBox="0 0 900 %d" role="img" aria-label="%s 流程"><title>%s 的流程（本站依論文整理）</title>' % (H, esc(j['short']), esc(j['short']))]
    for i, st in enumerate(steps):
        x = m + i * (bw + gap)
        last = i == n - 1
        o.append('<rect x="%.1f" y="8" width="%.1f" height="84" rx="9" fill="#1c2330" stroke="%s" stroke-width="1.4"/>' % (x, bw, '#3987e5' if last else '#30363d'))
        lab = st['label']
        fs = 14.0
        if em_width(lab) * fs > bw - 12:
            fs = max(12.0, (bw - 12) / em_width(lab))
        if em_width(lab) * fs > bw - 6:
            WARN.append('%s strip label too wide: %s' % (j['id'], lab))
        o.append('<text x="%.1f" y="36" text-anchor="middle" style="fill:#e6edf3;font-family:var(--sans);font-size:%.1fpx;font-weight:700">%s</text>' % (x + bw / 2, fs, esc(lab)))
        lines = wrap2(st['sub'], (bw - 10) / 12.0)
        sf = 12.0
        widest = max(em_width(l) for l in lines)
        if widest * sf > bw - 8:
            WARN.append('%s strip sub too wide: %s' % (j['id'], st['sub']))
        y0 = 62 if len(lines) == 1 else 55
        for k, l in enumerate(lines):
            o.append('<text x="%.1f" y="%d" text-anchor="middle" style="fill:#8b949e;font-family:var(--sans);font-size:%.1fpx">%s</text>' % (x + bw / 2, y0 + k * 17, sf, esc(l)))
        if not last:
            ax = x + bw + 4
            o.append('<path d="M%.1f 50 H%.1f" stroke="#6e7681" stroke-width="1.6"/><path d="M%.1f 45 L%.1f 50 L%.1f 55 z" fill="#6e7681"/>' % (ax, ax + gap - 9, ax + gap - 9, ax + gap - 3, ax + gap - 9))
    o.append('</svg></div>')
    return ''.join(o)


# ───────── self-drawn figure: bar chart from numbers in the text ─────────
def fmt_num(v):
    if isinstance(v, int) or float(v).is_integer():
        return '{:,}'.format(int(v))
    s = ('%.3f' % v).rstrip('0').rstrip('.')
    return s


def bars_svg(j):
    b = j.get('bars')
    if not b:
        return ''
    items = b['items']
    unit = b['unit']
    suffix = '%' if unit == '%' else ''
    vmax = max(it['value'] for it in items)
    top = 100.0 if unit == '%' and vmax <= 100 else (1.0 if vmax <= 1 else vmax)
    rh, y0 = 30, 16
    H = y0 + rh * len(items) + 8
    x0, x1 = 236, 800
    o = ['<div class="svgwrap"><svg viewBox="0 0 900 %d" role="img" class="chart"><title>%s</title>' % (H, esc(b['title']))]
    o.append('<line x1="%d" x2="%d" y1="8" y2="%d" stroke="#30363d"/>' % (x0, x0, H - 6))
    for i, it in enumerate(items):
        y = y0 + i * rh
        w = max(2.0, (x1 - x0) * it['value'] / top) if top else 2.0
        hl = bool(it.get('hl'))
        lab = it['label']
        if em_width(lab) * 13 > x0 - 14:
            WARN.append('%s bar label too wide: %s' % (j['id'], lab))
        o.append('<text x="%d" y="%d" text-anchor="end" style="fill:%s;font-family:var(--sans);font-size:13px;font-weight:%s">%s</text>' % (x0 - 10, y + 15, '#e6edf3' if hl else '#c9d1d9', '700' if hl else '400', esc(lab)))
        o.append('<rect x="%d" y="%d" width="%.1f" height="18" rx="3" fill="%s"/>' % (x0, y + 2, w, '#3987e5' if hl else '#5d6b7a'))
        o.append('<text x="%.1f" y="%d" class="val" style="fill:#e6edf3;font-family:var(--mono);font-size:12.5px">%s%s</text>' % (x0 + w + 8, y + 16, fmt_num(it['value']), suffix))
    o.append('</svg></div>')
    unit_note = '' if unit in ('%', '') else '（單位：%s）' % esc(unit.replace('其他：', '').replace('其他', '見標題'))
    cap = '<figcaption><b>本站繪圖</b>%s%s。數字取自論文 %s；藍色是該論文自己的方法。</figcaption>' % (esc(b['title']), unit_note, esc(b['source']))
    return '<figure class="dark">' + ''.join(o) + cap + '</figure>'


# ───────── per-paper card ─────────
def arxiv_url(pid):
    m = C.META[pid]
    return m.get('url') or 'https://arxiv.org/abs/' + pid


def video_html(v, short):
    if v['type'] == 'yt':
        inner = ('<div class="ytwrap"><iframe src="https://www.youtube-nocookie.com/embed/%s" title="%s" loading="lazy" '
                 'allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>') % (esc(v['src']), esc(v['label']))
        src = '<a href="https://youtu.be/%s">YouTube</a>' % esc(v['src'])
    else:
        inner = '<video controls preload="none" playsinline src="%s"></video>' % esc(v['src'])
        src = '<a href="%s">%s</a>' % (esc(v['page']), '官方專案頁')
    return ('<figure class="vid">%s<figcaption><b>官方影片</b>%s（%s 作者製作，%s；本站未轉存，按播放才從來源載入%s）</figcaption></figure>'
            % (inner, esc(v['label']), esc(short), src, '，' + esc(v['note']) if v.get('note') else ''))


def figures_html(j):
    pid = j['id']
    figs = j.get('figures') or []
    if not figs:
        return ''
    out = []
    man = FIGS.get(pid)
    have = {f['fig']: f for f in man['figs']} if man else {}
    todo = []
    for f in figs:
        if f['fig'] in have:
            imgs = ''.join('<img src="figs/%s" alt="%s %s" loading="lazy">' % (esc(x['file']), esc(j['short']), esc(f['fig'])) for x in have[f['fig']]['files'])
            out.append('<figure>%s<figcaption><b>原圖 · %s</b>%s　<span class="src">出處：%s，<a href="%s">arXiv %s</a>，%s。</span></figcaption></figure>'
                       % (imgs, esc(f['fig']), esc(f['caption_zh']), esc(j['short']), arxiv_url(pid), esc(pid), esc(man['licence'])))
        else:
            todo.append(f)
    if todo:
        m = C.META[pid]
        link = m.get('html') or ('https://arxiv.org/html/%sv%s' % (pid, m['ver']))
        lis = ''.join('<li><b>%s</b>：%s</li>' % (esc(f['fig']), esc(f['caption_zh'])) for f in todo)
        why = '這篇不是創用 CC 授權，本站不轉載原圖' if not man else '這張圖在原文是多格組圖，本站不轉載'
        out.append('<div class="figlink"><span class="tag">原圖怎麼看</span>%s，請到 <a href="%s">原文</a> 對照：<ul>%s</ul></div>' % (why, esc(link), lis))
    return ''.join(out)


def paper_card(pid, idx):
    j = load(pid)
    m = C.META[pid]
    s, d = j['setup'], j['data']
    links = ['<a href="%s">%s</a>' % (arxiv_url(pid), '論文 PDF' if m.get('url') else 'arXiv ' + esc(pid))]
    proj = m.get('project') or j.get('project_url')
    if proj:
        links.append('<a href="%s">專案頁</a>' % esc(proj))
    lic = m['lic']
    o = ['<details class="paper" id="p-%s"><summary><span class="pb">%s</span><span class="pt">%s</span><span class="po">%s</span></summary><div class="inner">' % (
        esc(pid.replace('.', '-')), esc(idx), esc(j['short']), esc(j['one_line']))]
    o.append('<p class="pmeta"><strong>%s</strong><br>%s　|　%s　|　%s　|　授權：%s</p>' % (esc(j['title']), esc(j['affil']), esc(j['date']), '　'.join(links), esc(lic)))
    o.append('<figure class="dark strip">%s<figcaption><b>本站繪圖</b>%s 的流程，由左到右。</figcaption></figure>' % (strip_svg(j), esc(j['short'])))
    o.append('<h4>做了什麼</h4><ul>%s</ul>' % ''.join('<li>%s</li>' % esc(w) for w in j['what']))
    rows = [('機器人', s['robot']), ('末端', s['effector']), ('感測', s['sensors']), ('人類資料怎麼錄', s['human_capture']), ('任務', s['tasks']), ('模擬', s['sim']),
            ('人類資料量', d['human']), ('機器人資料量', d['robot']), ('模擬資料量', d['sim']), ('模型', d['model']), ('算力', d['compute']), ('推論速度', d['inference'])]
    o.append('<div class="tablewrap"><table class="tight kv">%s</table></div>' % ''.join('<tr><th>%s</th><td>%s</td></tr>' % (esc(k), esc(v or '未說明')) for k, v in rows))
    for v in m.get('video', []):
        o.append(video_html(v, j['short']))
    o.append('<h4>關鍵數字</h4><ul class="res">%s</ul>' % ''.join(
        '<li>%s<span class="q">%s｜“%s”</span></li>' % (esc(r['claim']), esc(r['line']), esc(r['quote'])) for r in j['results']))
    o.append(bars_svg(j))
    base = j['baseline']
    o.append('<div class="callout %s"><span class="tag">有沒有拿「只用機器人資料」或「同量機器人資料」當基準</span>%s</div>' % ('green' if base['has'] else 'red', esc(base['note'])))
    o.append(figures_html(j))
    o.append('<h4>限制</h4><ul>%s</ul>' % ''.join('<li><span class="who %s">%s</span>%s%s</li>' % (
        'a' if l['who'] == '作者' else 's', esc(l['who']), esc(l['text']), ('<span class="q">%s</span>' % esc(l['line'])) if l.get('line') else '') for l in j['limits']))
    o.append('<p class="rel"><strong>釋出：</strong>%s</p>' % esc(j['released']))
    o.append('<div class="callout purple"><span class="tag">對小團隊的一句話</span>%s</div>' % esc(j['takeaway']))
    o.append('</div></details>')
    return ''.join(o)


def compare_table():
    rows = []
    for sec in C.SECTIONS:
        for pid in sec['papers']:
            j = load(pid)
            b = j['baseline']
            rows.append('<tr><td><a href="#p-%s">%s</a></td><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td>%s</td><td class="%s">%s</td><td>%s</td></tr>' % (
                esc(pid.replace('.', '-')), esc(j['short']), esc(sec['tag']), esc(j['setup']['effector']), esc(j['data']['human']), esc(j['data']['robot']),
                esc(j['data']['compute']), 'up' if b['has'] else 'down', '有' if b['has'] else '沒有', esc(j['released'])))
    head = '<tr><th>論文</th><th>問題</th><th>末端</th><th>人類資料</th><th>機器人資料</th><th>算力</th><th>機器人資料基準</th><th>釋出</th></tr>'
    return '<div class="tablewrap"><table class="tight wide">%s%s</table></div>' % (head, ''.join(rows))


def widget(name, h, title, cap):
    return ('<figure class="dark anim" id="w-%s"><div class="dd" data-dd="%s" data-h="%d" data-title="%s"><noscript>這個動畫需要 JavaScript；文字說明見下方圖說。</noscript></div>'
            '<figcaption><b>本站動畫</b>%s</figcaption></figure>') % (name, name, h, esc(title), cap)


def build():
    css = open(os.path.join(HERE, 'page.css'), encoding='utf-8').read() + open(os.path.join(HERE, 'dd.css'), encoding='utf-8').read()
    idx = {}
    n = 0
    body = []
    for si, sec in enumerate(C.SECTIONS):
        cards = []
        for pid in sec['papers']:
            n += 1
            idx[pid] = 'P%d' % n
            cards.append(paper_card(pid, 'P%d' % n))
        text = sec['html']
        for wname, (wh, wtitle, wcap) in C.WIDGETS.items():
            text = text.replace('{{W:%s}}' % wname, widget(wname, wh, wtitle, wcap))
        body.append('<section id="%s"><h2><span class="num">§%d</span>%s</h2><p class="sec-sub">%s</p>%s<h3>這一節的 %d 篇</h3><p class="note2">點開看每一篇的流程、數字（附原文行號與原句）、限制與釋出狀況。</p>%s</section>' % (
            sec['id'], si + 2, sec['title'], sec['sub'], text, len(sec['papers']), ''.join(cards)))
    page = C.PAGE
    page = page.replace('{{STYLE}}', css).replace('{{SECTIONS}}', '\n'.join(body)).replace('{{COMPARE}}', compare_table())
    left = re.findall(r'\{\{[A-Z:a-z_]+\}\}', page)
    if left:
        WARN.append('unreplaced placeholders: %s' % left)
    js = open(os.path.join(HERE, 'lib.js'), encoding='utf-8').read()
    missing = []
    for wname in C.WIDGETS:
        p = os.path.join(HERE, 'widgets', 'w_%s.js' % wname)
        if os.path.exists(p):
            js += '\n' + open(p, encoding='utf-8').read()
        else:
            missing.append(wname)
    out_dir = os.path.dirname(HERE)
    open(os.path.join(out_dir, 'widgets.js'), 'w', encoding='utf-8').write(js)
    open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8').write(page)
    print('papers', n, '| bytes', len(page.encode('utf-8')), '| widgets missing', missing)
    for w in WARN:
        print('WARN', w)


if __name__ == '__main__':
    build()
