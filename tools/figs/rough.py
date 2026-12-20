"""Hand-drawn (Excalidraw / Rough.js-like) geometry, baked into the SVG so it costs nothing at runtime.
roughen(markup) rewrites every <svg class="sc ..."> block: lines get a slight bow and wobble and are
drawn twice, rects/circles/ellipses become wobbly paths, and elements with class "hx" get a hachure fill."""
import re, math, random

TOK = re.compile(r'[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?')
ARGS = dict(M=2, L=2, H=1, V=1, C=6, S=4, Q=4, T=2, A=7, Z=0)

def parse(d):
    t = TOK.findall(d)
    i, segs = 0, []
    cx = cy = sx = sy = 0.0
    last, lc = None, None  # last command, last control point
    cmd = None
    while i < len(t):
        if t[i].isalpha():
            cmd = t[i]; i += 1
            if cmd in 'Zz':
                segs.append(('Z',)); cx, cy = sx, sy; last = 'Z'; continue
        n = ARGS[cmd.upper()]
        a = [float(v) for v in t[i:i + n]]; i += n
        rel = cmd.islower(); C = cmd.upper()
        if C == 'M':
            x, y = (cx + a[0], cy + a[1]) if rel else a
            segs.append(('M', (x, y))); cx, cy, sx, sy = x, y, x, y
            cmd = 'l' if rel else 'L'
        elif C in 'LHV':
            if C == 'L': x, y = (cx + a[0], cy + a[1]) if rel else a
            elif C == 'H': x, y = (cx + a[0] if rel else a[0]), cy
            else: x, y = cx, (cy + a[0] if rel else a[0])
            segs.append(('L', (x, y))); cx, cy = x, y
        elif C in 'CS':
            if C == 'S':
                c1 = (2 * cx - lc[0], 2 * cy - lc[1]) if last in ('C', 'S') else (cx, cy)
                r = a
            else:
                c1 = (cx + a[0], cy + a[1]) if rel else (a[0], a[1]); r = a[2:]
            c2 = (cx + r[0], cy + r[1]) if rel else (r[0], r[1])
            x, y = (cx + r[2], cy + r[3]) if rel else (r[2], r[3])
            segs.append(('C', (c1, c2, (x, y)))); lc = c2; cx, cy = x, y
        elif C in 'QT':
            if C == 'T':
                c1 = (2 * cx - lc[0], 2 * cy - lc[1]) if last in ('Q', 'T') else (cx, cy)
                r = a
            else:
                c1 = (cx + a[0], cy + a[1]) if rel else (a[0], a[1]); r = a[2:]
            x, y = (cx + r[0], cy + r[1]) if rel else (r[0], r[1])
            segs.append(('Q', (c1, (x, y)))); lc = c1; cx, cy = x, y
        elif C == 'A':
            x, y = (cx + a[5], cy + a[6]) if rel else (a[5], a[6])
            segs.append(('A', (a[0], a[1], a[2], int(a[3]), int(a[4]), (x, y)))); cx, cy = x, y
        last = C
    return segs

def f(v): return ('%.1f' % v).rstrip('0').rstrip('.') if '.' in '%.1f' % v else '%.1f' % v
def pt(p): return f(p[0]) + ' ' + f(p[1])

def one_pass(segs, rnd, R):
    out = []
    def amp(L): return R * min(0.3 + L * 0.011, 1.25)
    def jit(p, a): return (p[0] + rnd.uniform(-a, a), p[1] + rnd.uniform(-a, a))
    cur = curj = st = stj = (0, 0)
    def line(to, toj):
        nonlocal cur, curj
        L = math.dist(cur, to)
        if L < 2.2:
            out.append('L' + pt(toj))
        else:
            dx, dy = (toj[0] - curj[0]) / L, (toj[1] - curj[1]) / L
            bow = rnd.uniform(-1, 1) * min(L * 0.018, 1.6) * R
            m = 0.25 * R
            c1 = (curj[0] + (toj[0] - curj[0]) * .34 - dy * bow + rnd.uniform(-m, m), curj[1] + (toj[1] - curj[1]) * .34 + dx * bow + rnd.uniform(-m, m))
            c2 = (curj[0] + (toj[0] - curj[0]) * .67 - dy * bow + rnd.uniform(-m, m), curj[1] + (toj[1] - curj[1]) * .67 + dx * bow + rnd.uniform(-m, m))
            out.append('C' + pt(c1) + ' ' + pt(c2) + ' ' + pt(toj))
        cur, curj = to, toj
    for s in segs:
        k = s[0]
        if k == 'M':
            cur = st = s[1]; curj = stj = jit(s[1], 0.5 * R); out.append('M' + pt(curj))
        elif k == 'L':
            L = math.dist(cur, s[1])
            line(s[1], jit(s[1], amp(L) if L >= 2.2 else 0.0) if L >= 2.2 else (s[1][0] + curj[0] - cur[0], s[1][1] + curj[1] - cur[1]))
        elif k == 'Q':
            c, e = s[1]; a = amp(math.dist(cur, e))
            ej = jit(e, a * .8); out.append('Q' + pt(jit(c, a)) + ' ' + pt(ej)); cur, curj = e, ej
        elif k == 'C':
            c1, c2, e = s[1]; a = amp(math.dist(cur, e))
            ej = jit(e, a * .8); out.append('C' + pt(jit(c1, a)) + ' ' + pt(jit(c2, a)) + ' ' + pt(ej)); cur, curj = e, ej
        elif k == 'A':
            rx, ry, rot, laf, sf, e = s[1]
            ej = jit(e, 0.25 * R) if math.dist(cur, e) > 2 else e
            out.append(f'A{f(rx)} {f(ry)} {f(rot)} {laf} {sf} {pt(ej)}'); cur, curj = e, ej
        elif k == 'Z':
            if math.dist(cur, st) > 0.01: line(st, stj)
            out.append('Z'); cur, curj = st, stj
    return ''.join(out)

def rough_d(d, rnd, R=1.0, passes=2):
    segs = parse(d)
    return ''.join(one_pass(segs, rnd, R) for _ in range(passes))

K = 0.5523
def ellipse_d(cx, cy, rx, ry, rnd=None):
    a0 = rnd.choice([0, 1, 2, 3]) if rnd else 0
    pts = [(cx + rx, cy), (cx, cy + ry), (cx - rx, cy), (cx, cy - ry)]
    ctr = [((cx + rx, cy + ry * K), (cx + rx * K, cy + ry)), ((cx - rx * K, cy + ry), (cx - rx, cy + ry * K)),
           ((cx - rx, cy - ry * K), (cx - rx * K, cy - ry)), ((cx + rx * K, cy - ry), (cx + rx, cy - ry * K))]
    d = 'M' + pt(pts[a0])
    for i in range(4):
        j = (a0 + i) % 4
        d += 'C' + pt(ctr[j][0]) + ' ' + pt(ctr[j][1]) + ' ' + pt(pts[(j + 1) % 4])
    return d + 'Z'
def rect_d(x, y, w, h, r=0):
    r = min(r, w / 2, h / 2)
    if r <= 0: return f'M{f(x)} {f(y)}H{f(x+w)}V{f(y+h)}H{f(x)}Z'
    return (f'M{f(x+r)} {f(y)}H{f(x+w-r)}Q{f(x+w)} {f(y)} {f(x+w)} {f(y+r)}V{f(y+h-r)}Q{f(x+w)} {f(y+h)} {f(x+w-r)} {f(y+h)}'
            f'H{f(x+r)}Q{f(x)} {f(y+h)} {f(x)} {f(y+h-r)}V{f(y+r)}Q{f(x)} {f(y)} {f(x+r)} {f(y)}Z')

SKIP = {'st', 'sn', 'ha', 'bu', 'pool', 'ey', 'cone', 'pk', 'bd', 'jb', 'cur', 'shn', 'rfl', 'hzr', 'l2', 'pl1', 'pl2', 'xb', 'cs', 'rd', 'sh', 'raw', 'mo'}
SINGLE = {'ev', 'wr', 'snw', 'cst', 'ty', 'tail', 'lg', 'sp', 'lw', 'ok', 'spk', 'xs', 'an2'}
HDEFS = ('<defs><pattern id="hp" width="21" height="21" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">'
         '<path d="M0 2.3L21 2.9M0 7.7L21 7.1M0 12.4L21 13M0 18.2L21 17.6" stroke="#fff" stroke-width="1.35" stroke-linecap="round" fill="none"/></pattern>'
         '<mask id="hm" maskUnits="userSpaceOnUse" x="-400" y="-400" width="2600" height="1600"><rect x="-400" y="-400" width="2600" height="1600" fill="url(#hp)"/></mask></defs>')
EL = re.compile(r'<(path|rect|circle|ellipse)\b([^>]*?)\s*/>')
def attr(s, name):
    m = re.search(r'(?:^|\s)' + name + r'="([^"]*)"', s)
    return m.group(1) if m else None
def strip(s, names):
    for n in names: s = re.sub(r'(^|\s)' + n + r'="[^"]*"', r'\1', s)
    return s

def rough_inner(inner, rnd, R):
    def el(m):
        tag, at = m.group(1), m.group(2)
        cls = set((attr(at, 'class') or '').split())
        if cls & SKIP or 'url(#' in at and 'mask=' not in at and 'clip-path' not in at and attr(at, 'fill'): return m.group(0)
        if tag == 'path':
            d = attr(at, 'd')
            if d is None or '{{' in d: return m.group(0)
            rest = strip(at, ['d'])
        elif tag == 'rect':
            x, y, w, h = (float(attr(at, k) or 0) for k in ('x', 'y', 'width', 'height'))
            d = rect_d(x, y, w, h, float(attr(at, 'rx') or 0)); rest = strip(at, ['x', 'y', 'width', 'height', 'rx'])
        else:
            cx, cy = float(attr(at, 'cx') or 0), float(attr(at, 'cy') or 0)
            if tag == 'circle':
                r = float(attr(at, 'r') or 0)
                if r < 2.4: return m.group(0)
                rx = ry = r
            else: rx, ry = float(attr(at, 'rx') or 0), float(attr(at, 'ry') or 0)
            d = ellipse_d(cx, cy, rx, ry, rnd); rest = strip(at, ['cx', 'cy', 'r', 'rx', 'ry'])
        passes = 1 if cls & SINGLE else 2
        if 'hx' in cls:
            style = attr(rest, 'style') or ''
            fill = re.search(r'fill:\s*([^;]+)', style)
            fill = fill.group(1) if fill else 'currentColor'
            base = strip(rest, ['class', 'style', 'pathLength'])
            ocls = ' '.join(sorted((cls - {'hx', 'b'}) | {'s'}))
            return (f'<path d="{rough_d(d, rnd, R, 1)}" class="hu" style="fill:{fill}"{base}/>'
                    f'<path d="{rough_d(d, rnd, R, 1)}" class="hf" style="fill:{fill}" mask="url(#hm)"{base}/>'
                    f'<path d="{rough_d(d, rnd, R, 2)}" class="{ocls}" pathLength="1"{base}/>')
        return f'<path d="{rough_d(d, rnd, R, passes)}"{rest if rest.startswith(" ") or not rest else " " + rest}/>'
    parts = re.split(r'(<defs>.*?</defs>)', inner, flags=re.S)
    return ''.join(p if p.startswith('<defs>') else EL.sub(el, p) for p in parts)

SVG = re.compile(r'(<svg class="sc[^"]*"[^>]*>)(.*?)(</svg>)', re.S)
def roughen(markup, seed=3, R=1.0):
    rnd = random.Random(seed)
    def blk(m):
        inner = rough_inner(m.group(2), rnd, R)
        return m.group(1) + (HDEFS if 'url(#hm)' in inner else '') + inner + m.group(3)
    return SVG.sub(blk, markup)
