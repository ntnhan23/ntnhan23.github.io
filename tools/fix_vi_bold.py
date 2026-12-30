"""Redraw the stacked Vietnamese accents that Libertinus Serif Bold gets wrong.

In version 7.051 the hook of "ể" sits on top of its circumflex, the tilde of "ẫ"
and "ẵ" runs into the mark below it, and some capitals carry the circumflex above
the tilde. Every mark used here is taken from the same font, only moved.

usage: python3 tools/fix_vi_bold.py   (needs fonttools and brotli)
"""
import os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

D = os.path.join(os.path.dirname(__file__), '../public/fonts/libertinus/')
VI = D + 'libertinus-serif-vietnamese-700-normal.woff2'
vi, la = TTFont(VI), TTFont(D + 'libertinus-serif-latin-700-normal.woff2')


def contours(font, ch):
    pen, gs = DecomposingRecordingPen(font.getGlyphSet()), font.getGlyphSet()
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


def at(c, x, y):
    """The contour moved so that its box starts at (x, y); None keeps a coordinate."""
    b = box(c)
    dx, dy = 0 if x is None else round(x - b[0]), 0 if y is None else round(y - b[1])
    return [(op, tuple(q and (q[0] + dx, q[1] + dy) for q in a)) for op, a in c]


def over(c, base, y):
    """The contour centred over another one."""
    b, m = box(base), box(c)
    return at(c, (b[0] + b[2]) / 2 - (m[2] - m[0]) / 2, y)


def marks(font, ch, low):
    return sorted((c for c in contours(font, ch) if box(c)[1] > low), key=lambda c: box(c)[1])


new = {}
circ, hook = marks(vi, 'ổ', 450)
_, tilde = marks(vi, 'ễ', 450)
breve, _ = marks(vi, 'ẳ', 450)
acute, grave = contours(vi, '\u0301')[0], contours(vi, '\u0300')[0]
a, e = contours(la, 'a'), contours(la, 'e')
c = at(circ, 111, 510)
new['ể'] = e + [c, at(hook, 272, 584)]
new['ẫ'] = a + [c, over(tilde, c, 688)]
new['ẵ'] = a + [breve, over(tilde, breve, 692)]
new['ắ'] = a + [breve, at(over(acute, breve, 632), box(over(acute, breve, 0))[0] + 14, None)]
new['ằ'] = a + [breve, at(over(grave, breve, 632), box(over(grave, breve, 0))[0] - 14, None)]

CAP = {'Â': 'ẪẬ', 'Ê': 'ỄỆỂ', 'Ô': 'ỖỘ'}
capTilde = max(marks(vi, 'Ẫ', 700), key=lambda c: box(c)[2] - box(c)[0])
capBreve, capHook = marks(vi, 'Ẳ', 700)
for src, outs in CAP.items():
    letter = [k for k in contours(la, src) if box(k)[1] < 660]
    hat = [k for k in contours(la, src) if box(k)[1] >= 660][0]
    h = box(hat)
    new[outs[0]] = letter + [hat, over(capTilde, hat, h[3] + 22)]
    new[outs[1]] = letter + [hat] + [k for k in contours(vi, outs[1]) if box(k)[3] < -20]
    if len(outs) > 2:
        new[outs[2]] = letter + [hat, at(capHook, h[2] - 80, h[1] + 62)]
A = [k for k in contours(la, 'Â') if box(k)[1] < 660]
new['Ẵ'] = A + [capBreve, over(capTilde, capBreve, box(capBreve)[3] + 22)]

if __name__ == '__main__':
    cm = vi.getBestCmap()
    for ch, cs in new.items():
        pen = TTGlyphPen(None)
        for k in cs:
            for op, pts in k:
                getattr(pen, op)(*pts)
        g = pen.glyph()
        g.recalcBounds(vi['glyf'])
        n = cm[ord(ch)]
        vi['glyf'][n] = g
        vi['hmtx'][n] = (vi['hmtx'][n][0], g.xMin)
        print(ch, [box(k) for k in cs if box(k)[1] > 450])
    vi.flavor = 'woff2'
    vi.save(VI)
