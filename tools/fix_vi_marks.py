"""Space out the Vietnamese accents that Libertinus Serif 7.051 draws too close together.

At text size the hook of "ẳ" closes the bowl of its breve and the hook of "ể" runs into its
circumflex. In bold, the horn of "ư" is drawn with the coordinates of the regular weight, so it
lands on top of the stem instead of beside it. Every shape used here comes from the same font,
only moved. Letters whose accents already have room are left alone, so running it twice is safe.

usage: python3 tools/fix_vi_marks.py   (after fix_vi_bold.py; needs fonttools and brotli)
"""
import os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/fonts/libertinus/')
ROOM, AIR = 46, 30        # wanted distance: accent to accent, accent to letter
TONES = {'´': 'ấắếốẤẮẾỐ', '`': 'ầằềồẦẰỀỒ', '?': 'ẩẳểổẨẲỂỔ', '~': 'ẫẵễỗẪẴỄỖ'}
BASE = dict(zip('ấầẩẫếềểễốồổỗắằẳẵẤẦẨẪẾỀỂỄỐỒỔỖẮẰẲẴ', 'ââââêêêêôôôôăăăăÂÂÂÂÊÊÊÊÔÔÔÔĂĂĂĂ'))


def contours(font, ch):
    gs = font.getGlyphSet()
    pen = DecomposingRecordingPen(gs)
    gs[font.getBestCmap()[ord(ch)]].draw(pen)
    out, cur = [], []
    for op, pts in pen.value:
        cur.append((op, pts))
        if op == 'closePath':
            out.append(cur)
            cur = []
    return out


def box(c):
    p = [q for _, a in c for q in a if q]
    return min(x for x, _ in p), min(y for _, y in p), max(x for x, _ in p), max(y for _, y in p)


def move(c, dx, dy):
    return [(op, tuple(q and (round(q[0] + dx), round(q[1] + dy)) for q in a)) for op, a in c]


def flat(c):
    out, cur = [], None
    for op, p in c:
        if op == 'moveTo':
            out.append(p[0])
        elif op == 'lineTo':
            k = max(1, int(abs(p[0][0] - cur[0]) + abs(p[0][1] - cur[1])) // 8)
            out += [(cur[0] + (p[0][0] - cur[0]) * i / k, cur[1] + (p[0][1] - cur[1]) * i / k) for i in range(1, k + 1)]
        elif op == 'qCurveTo':
            a = cur
            for i in range(len(p) - 1):
                m, e = p[i], p[-1] if i == len(p) - 2 else ((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2)
                for t in (.125, .25, .375, .5, .625, .75, .875, 1):
                    out.append(tuple((1 - t) ** 2 * a[j] + 2 * t * (1 - t) * m[j] + t * t * e[j] for j in (0, 1)))
                a = e
        cur = p[-1] if p else cur
    return out


def inside(pt, poly):
    hit = False
    for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
        if (b > pt[1]) != (d > pt[1]) and pt[0] < (c - a) * (pt[1] - b) / (d - b) + a:
            hit = not hit
    return hit


def gap(a, b):
    a, b = flat(a), flat(b)
    if any(inside(p, b) for p in a[::3]) or any(inside(p, a) for p in b[::3]):
        return 0
    return min((x - u) ** 2 + (y - v) ** 2 for x, y in a for u, v in b) ** .5


def push(c, others, step, want):
    """Move a contour step by step until it is `want` units away from the others."""
    for _ in range(80):
        if all(gap(c, o) >= want for o in others):
            break
        c = move(c, *step)
    return c


def split(font, ch, plain):
    """(contours of the plain letter with its breve or circumflex, that mark, the tone or None)"""
    whole = contours(plain, BASE[ch])
    mark = max(whole, key=lambda c: box(c)[1])
    up = box(mark)[1] - 40
    top = [c for c in contours(font, ch) if box(c)[1] > up]
    m = box(mark)
    tone = [c for c in top if abs(box(c)[2] - box(c)[0] - (m[2] - m[0])) > 12 or abs(box(c)[3] - box(c)[1] - (m[3] - m[1])) > 12]
    return whole, mark, tone[0] if len(top) == 2 and len(tone) == 1 else None


def stacked(font, plain):
    """The letters that carry a breve or a circumflex and a tone."""
    got = {ch: split(font, ch, plain(BASE[ch])) for ch in BASE}
    out = {}
    for kind, chars in TONES.items():
        for ch in chars:
            whole, mark, tone = got[ch]
            b = box(mark)
            if tone is None:       # drawn as one shape with the mark below it: borrow the tone of a sibling
                kin = [k for k in chars if k.isupper() == ch.isupper() and got[k][2] and k != ch]
                kin.sort(key=lambda k: BASE[k].lower() in 'ă' and BASE[ch].lower() not in 'ă')
                if not kin:
                    continue
                o = box(got[kin[0]][1])
                tone = move(got[kin[0]][2], b[0] - o[0] if kind == '`' else b[2] - o[2], b[1] - o[1])
            t = box(tone)
            if BASE[ch] in 'ăĂ' or kind == '~':
                step = (0, 3)
            else:
                step = (-2, 1.5) if kind == '`' else (2, 1.5)
            step = tuple(2 * v for v in step)
            out[ch] = whole + [push(tone, [mark], step, ROOM)]
    return out


def lifted(font):
    """Capitals whose single hook sits on the letter."""
    out = {}
    for ch in 'ẢỞỎỬ':
        c = sorted(contours(font, ch), key=lambda k: box(k)[1])
        out[ch] = c[:-1] + [push(c[-1], c[:-1], (0, 4), AIR)]
    return out


def horned(font, latin):
    """Bold "ư": the plain "u" with the horn moved out to where the bold stem ends."""
    u = contours(latin, 'u')[0]
    i = next(k for k, (op, p) in enumerate(u) if op == 'qCurveTo' and p[-1] == (502, 436))
    horn = [('qCurveTo', ((478, 434), (498, 436))), ('qCurveTo', ((516, 441), (539, 456), (539, 466))),
            ('qCurveTo', ((539, 484), (512, 485))), ('qCurveTo', ((484, 487), (460, 514), (460, 530))),
            ('qCurveTo', ((460, 572), (510, 572))), ('qCurveTo', ((543, 572), (581, 516), (581, 478))),
            ('qCurveTo', ((581, 458), (549, 414), (512, 406)))]
    body = u[:i] + horn + u[i + 2:]
    out = {'ư': [body]}
    for ch, src in zip('ứừửữự', 'úùủũụ'):
        c = contours(font if ord(src) > 0x1e00 else latin, src) if ord(src) != 0x169 else contours(font, src)
        tone = [k for k in c if box(k)[1] > 436 or box(k)[3] < 0]
        assert len(tone) == 1, (ch, [box(k) for k in c])
        out[ch] = [body, tone[0] if src == 'ụ' else push(tone[0], [body], (-3, 2), ROOM - 6)]
    return out


def save(path, font, new, width=None):
    cm = font.getBestCmap()
    done = []
    for ch, cs in new.items():
        if ord(ch) not in cm:
            continue
        pen = TTGlyphPen(None)
        for op, pts in (x for k in cs for x in k):
            getattr(pen, op)(*pts)
        g = pen.glyph()
        g.recalcBounds(font['glyf'])
        n = cm[ord(ch)]
        font['glyf'][n] = g
        font['hmtx'][n] = ((width or {}).get(ch, font['hmtx'][n][0]), g.xMin)
        done.append(ch)
    if done:
        font.flavor = 'woff2'
        font.save(path)
    return ''.join(done)


if __name__ == '__main__':
    for style in ('400-normal', '700-normal', '400-italic'):
        path = {s: f'{D}libertinus-serif-{s}-{style}.woff2' for s in ('latin', 'latin-ext', 'vietnamese')}
        font = {s: TTFont(p) for s, p in path.items()}
        vi, la = font['vietnamese'], font['latin']
        new = {**stacked(vi, lambda ch: la if ord(ch) in la.getBestCmap() else vi), **lifted(vi)}
        width = {}
        if style == '700-normal':
            new.update(horned(vi, la))
            width = dict.fromkeys('ưứừửữự', la['hmtx'][la.getBestCmap()[ord('u')]][0])
            width.update(dict.fromkeys('ƯỨỪỬỮỰ', 762))
            tilde = max((c for c in contours(vi, 'Ẫ') if box(c)[1] > 660), key=lambda c: box(c)[1])
            horn = contours(vi, 'Ư')
            t = box(tilde)
            new['Ữ'] = horn + [push(move(tilde, 330 - (t[0] + t[2]) / 2, 670 - t[1]), horn, (-2, 3), AIR)]
            for ch in 'ƯỨỪỰ':
                new[ch] = contours(vi, ch)
        for s in ('latin-ext', 'vietnamese'):
            print(style, s, save(path[s], font[s], new, width))
