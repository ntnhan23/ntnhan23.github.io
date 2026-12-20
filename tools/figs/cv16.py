"""CV 6. Run from the repo root, with LANG_FIG=en for the English labels."""
from collections import Counter
from math import cos, sin, pi
from hdr import BLUE, RED, GOLD, OK, L, T, arrow, save

A, B = '#ffc4ad', '#a9d9fa'
PAPER, YELLOW, GREEN = '#edf0f4', '#ffe28c', '#aff0cf'
INK = '#19283b'
X = ['AAAA', 'AAAA', 'BBBB', 'BBBB']
Y = ['ABAB', 'BABA', 'ABAB', 'BABA']
OFFSETS = [(-1, -1), (-1, 0), (-1, 1), (0, 1),
           (1, 1), (1, 0), (1, -1), (0, -1)]


def label(x, y, vi, en, size=18, col=None, muted=False):
    return T(x, y, L(vi, en), size, 'hd mu' if muted else 'hd',
             style=f'fill:{col}' if col else '')


def number(x, y, value, size=18, col=None):
    return label(x, y, str(value), str(value), size, col)


def path(d, style=''):
    return f'<path d="{d}" class="s" style="{style}"/>'


def box(x, y, w, h, fill='none', edge='var(--art)', width=1.3):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" '
            f'class="s" style="fill:{fill};stroke:{edge};stroke-width:{width}"/>')


def dot(x, y, r, fill, edge='var(--art)'):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" class="s" '
            f'style="fill:{fill};stroke:{edge}"/>')


def grid(cx, top, data, pitch, paint, size=17):
    parts = []
    for i, row in enumerate(data):
        for j, value in enumerate(row):
            x, y = cx + pitch * (j - len(row)/2), top + pitch*i
            fill, txt = paint(i, j, value)
            parts.append(box(x+1, y+1, pitch-2, pitch-2, fill))
            if txt != '':
                parts.append(T(x+pitch/2, y+pitch/2+size*.34, L(str(txt), str(txt)),
                               size, style=f'fill:{INK};stroke:none'))
    return ''.join(parts)


def colour(i, j, v):
    return (A if v == 'A' else B), v


def flow(x, y, end):
    return arrow(x, y, end, y, f'stroke:{BLUE};stroke-width:2.4', 10)


def finish(slug, h, body, vi, en):
    save('cv16' + slug, 720, h, body, L(vi, en), 160 + ord(slug[0]))


def histograms():
    o = []
    for cx, name, img, local in [(110, 'X', X, '(4, 0)'), (350, 'Y', Y, '(2, 2)')]:
        o += [number(cx, 31, name, 21), grid(cx, 52, img, 40, colour),
              box(cx-84, 48, 87, 87, edge=OK, width=3.5),
              label(cx, 246, 'Patch ' + local, 'Patch ' + local, 17, OK)]
    o += [flow(452, 132, 504), label(601, 31, 'Cả hai ảnh', 'Both images', 19)]
    for x, v, fill in [(562, 'A', A), (640, 'B', B)]:
        o += [box(x-23, 90, 46, 120, fill), number(x, 77, 8), number(x, 236, v)]
    o += [path('M518 211H687'), number(601, 265, 'H = (1/2, 1/2)', 17, BLUE)]
    finish('a-histogram', 287, o,
           'X và Y cùng có 8 A và 8 B. Hai patch góc trên trái khác nhau.',
           'X and Y each have 8 A and 8 B. Their top left patches differ.')


def rings():
    o = []
    for cx, k, centre, n in [(119, 1, 2, 8), (360, 2, 2, 16), (601, 1, 0, 3)]:
        def paint(i, j, v):
            d = max(abs(i-centre), abs(j-centre))
            if d == 0:
                return YELLOW, 'p'
            return (B, k) if d == k else (PAPER, '')
        o += [number(cx, 31, f'k = {k}', 19),
              grid(cx, 49, range_grid(5), 35, paint),
              label(cx, 254, f'{n} ô trong ảnh', f'{n} in bounds', 17, BLUE)]
    finish('b-rings', 279, o,
           'Chessboard distance tạo vòng vuông. Ở góc chỉ có 3 trong 8 ô thuộc ảnh.',
           'Chessboard rings are square. At a corner only 3 of 8 sites lie inside.')


def range_grid(n):
    return [range(n) for _ in range(n)]


def count_pairs():
    o = []
    for cx, name, img in [(185, 'X', X), (535, 'Y', Y)]:
        counts = Counter()

        def paint(i, j, v):
            ring = [img[i+r][j+c] for r, c in OFFSETS
                    if 0 <= i+r < 4 and 0 <= j+c < 4]
            if v == 'B':
                return B, 'B'
            counts.update(ring)
            return A, f'{ring.count("A")}/{len(ring)}'

        o += [number(cx, 32, name, 21), grid(cx, 50, img, 51, paint, 18),
              number(cx-66, 285, f'A → A = {counts["A"]}', 18),
              number(cx+66, 285, f'A → B = {counts["B"]}', 18)]
    o += [label(360, 322, 'Ô A ghi số A / số pixel trong vòng k = 1',
                'A cells show A neighbours / valid neighbours at k = 1', 17, muted=True)]
    finish('c-pairs', 346, o,
           'Cộng các tử số ở ô A được 32 cho X và 18 cho Y. Hai tổng mẫu số đều là 42.',
           'A numerators sum to 32 for X and 18 for Y. Both denominators sum to 42.')


def moments():
    o = []
    for cx, values, s in [(183, [2, 2, 2, 6], '+2'), (537, [0, 4, 4, 4], '−2')]:
        o += [number(cx, 32, str(values), 20), path(f'M{cx-148} 181h296'),
              path(f'M{cx} 58V181', f'stroke:{GOLD};stroke-dasharray:5 5'),
              number(cx, 53, 'E = 3', 15, GOLD)]
        for v in range(7):
            x = cx + (v-3)*43
            o.append(number(x, 207, v, 16))
            for j in range(values.count(v)):
                o.append(dot(x, 162-36*j, 13, A if v < 3 else B))
        o += [number(cx-50, 247, 'σ = 2', 20, BLUE),
              number(cx+50, 247, f's = {s}', 20, BLUE)]
    finish('d-moments', 272, o,
           'Mỗi chấm là một pixel. Hai nhóm có cùng mean và standard deviation nhưng s trái dấu.',
           'One dot per pixel. The mean and standard deviation agree, but s changes sign.')


def regions():
    o = []
    for top, name, img in [(48, 'X', X), (211, 'Y', Y)]:
        o += [number(32, top+68, name, 21),
              grid(130, top, img, 32, lambda i, j, v: (colour(i, j, v)[0], 2 if v == 'A' else 6)),
              path(f'M56 {top+64}H204', f'stroke:{OK};stroke-width:3.4'),
              flow(218, top+64, 268), number(315, top+70, 4, 24),
              flow(370, top+64, 414)]
        for r in range(2):
            mean = sum(2 if v == 'A' else 6 for row in img[2*r:2*r+2] for v in row)//8
            y = top + 10 + 60*r
            o += [box(456, y, 35*mean, 42, {2: A, 4: GREEN, 6: B}[mean]),
                  number(477+35*mean, y+28, mean)]
    o += [label(130, 29, 'Channel R', 'R channel'),
          label(315, 29, 'Mean chung', 'Global mean'),
          label(551, 29, 'Mean trên, dưới', 'Top and bottom means')]
    finish('e-regions', 361, o,
           'Chia ngang ảnh tách được hai vector mean (2, 6) và (4, 4).',
           'A horizontal split distinguishes the mean vectors (2, 6) and (4, 4).')


def sampling():
    o = []
    for cx, p, r in [(120, 8, None), (360, 8, 1), (600, 16, 2)]:
        for t in range(-2, 3):
            u = t*39
            o += [path(f'M{cx+u} 52v174M{cx-87} {139+u}h174', 'stroke:var(--hair)')]
        if r:
            o.append(dot(cx, 139, 39*r, 'none', BLUE))
            pts = [(r*cos(i*2*pi/p), r*sin(i*2*pi/p)) for i in range(p)]
            o.append(number(cx, 30, f'P = {p}, R = {r}'))
        else:
            pts = OFFSETS
            o.append(label(cx, 30, 'Patch vuông 3 × 3', 'Square 3 × 3 patch'))
        o.append(dot(cx, 139, 8, YELLOW))
        for dx, dy in pts:
            o.append(dot(cx+39*dx, 139+39*dy, 6, B, BLUE))
    o += [label(360, 257, 'Chấm xanh nằm giữa các pixel cần interpolation.',
                'Blue samples between pixel centres need interpolation.', 17, muted=True)]
    finish('f-sampling', 280, o,
           'Tâm vàng, sample xanh. Bốn góc của patch vuông nằm ngoài vòng R = 1.',
           'Gold centre and blue samples. The four square corners lie outside the unit circle.')


def lbp(data, i, j):
    return sum((data[i+r][j+c] >= data[i][j]) << p for p, (r, c) in enumerate(OFFSETS))


def threshold():
    data = [[2, 5, 7], [3, 5, 8], [1, 4, 6]]
    code = lbp(data, 1, 1)
    o = []
    for stage, cx in enumerate((114, 360, 606)):
        def paint(i, j, v):
            if (i, j) == (1, 1):
                return YELLOW, (5, 'c', '+')[stage]
            p = OFFSETS.index((i-1, j-1))
            bit = (code >> p) & 1
            return (B if bit else PAPER), (v, bit, 2**p)[stage]
        o += [grid(cx, 53, data, 54, paint, 20)]
    o += [label(114, 31, '1. Tâm bằng 5', '1. Centre is 5'),
          label(360, 31, '2. So với 5', '2. Compare with 5'),
          label(606, 31, '3. Cộng weight', '3. Add weights'),
          flow(211, 134, 263), flow(457, 134, 509),
          label(114, 246, 'Bắt đầu ở góc trái trên', 'Start at top left', 16),
          label(360, 246, 'Theo chiều kim đồng hồ', 'Clockwise', 16),
          number(606, 246, f'2 + 4 + 8 + 16 = {code}', 17, BLUE)]
    finish('g-threshold', 268, o,
           'So với 5, kể cả bằng. Cộng bốn weight ở ô xanh được 30.',
           'Threshold at 5 including ties. The four blue weights sum to 30.')


def pool():
    data = [[1, 1, 1, 1], [1, 2, 2, 1], [1, 2, 2, 1], [1, 1, 1, 1]]
    codes = [[lbp(data, i, j) for j in (1, 2)] for i in (1, 2)]
    counts = Counter(c for row in codes for c in row)
    o = [label(110, 32, '4 tâm hợp lệ', '4 valid centres'),
         grid(110, 54, data, 42, lambda i, j, v: (YELLOW if v == 2 else PAPER, v)),
         flow(208, 138, 247), number(330, 32, 'LBP'),
         grid(330, 75, codes, 63, lambda i, j, v: (B, v), 21),
         flow(409, 138, 452), number(586, 32, 'Histogram'), path('M473 198H699')]
    for i, (c, n) in enumerate(sorted(counts.items())):
        x = 502+i*56
        o += [box(x-15, 198-76*n, 30, 76*n, B), number(x, 108, n), number(x, 224, c, 16)]
    o.append(label(360, 270, 'Mỗi tâm đóng góp một lần vào histogram.',
                   'Each centre casts one vote in the histogram.', 17, muted=True))
    finish('h-pooling', 292, o,
           'Bỏ viền ảnh. Bốn code 56, 224, 14, 131 mỗi code xuất hiện một lần.',
           'Skip the border. Codes 56, 224, 14 and 131 each occur once.')


def rotations():
    o = []
    for cx, code in [(122, 56), (360, 224), (598, 85)]:
        bits = [(code >> p) & 1 for p in range(8)]
        jumps = sum(bits[p] != bits[p-1] for p in range(8))
        o += [number(cx, 32, f'LBP = {code}'), dot(cx, 147, 78, 'none', BLUE)]
        for p, bit in enumerate(bits):
            angle = (p-3)*pi/4
            x, y = cx+78*cos(angle), 147+78*sin(angle)
            o += [dot(x, y, 16, B if bit else PAPER),
                  T(x, y+6, L(str(bit), str(bit)), 18, style=f'fill:{INK};stroke:none')]
            if bit != bits[p-1]:
                a = angle-pi/8
                o.append(dot(cx+78*cos(a), 147+78*sin(a), 5, RED, RED))
        o += [number(cx, 153, f'U = {jumps}', 17),
              number(cx, 272, f'riu2 = {sum(bits) if jumps <= 2 else 9}', 18, OK)]
    o.append(label(360, 311, 'Chấm đỏ đánh dấu mỗi lần đổi bit.',
                   'A red dot marks each bit transition.', 17, RED))
    finish('i-rotation', 335, o,
           '56 và 224 có 2 lần đổi bit. 85 đổi 8 lần, thuộc bin còn lại.',
           '56 and 224 have two transitions. 85 changes eight times and goes in the catch-all bin.')


def faces():
    o = [label(114, 32, '1. Chia cell', '1. Split into cells'),
         label(353, 32, '2. Đếm theo cell', '2. Count by cell'),
         label(590, 32, '3. Ghép histogram', '3. Concatenate'),
         box(29, 55, 170, 103, B), box(29, 158, 170, 103, A),
         path('M114 74C31 74 62 233 114 237C166 233 197 74 114 74Z'
              'M80 118Q91 112 102 118M126 118Q137 112 148 118'
              'M114 131L107 172H119M92 193Q114 210 136 193',
              f'stroke:{INK};stroke-width:2.5'),
         dot(92, 132, 5, INK, INK), dot(136, 132, 5, INK, INK)]
    for row, (counts, fill) in enumerate([((3, 1), B), ((1, 3), A)]):
        base = 143 + row*112
        o += [flow(218, base-39, 260), path(f'M283 {base}h138'),
              flow(437, base-39, 478)]
        for j, v in enumerate(counts):
            x = 322+j*60
            o += [box(x-18, base-v*20, 36, v*20, fill), number(x, base-v*20-9, v, 16)]
            x = 493+(2*row+j)*49
            o += [box(x, 130, 45, 56, fill), T(x+22, 165, L(str(v), str(v)),
                                               21, style=f'fill:{INK};stroke:none')]
    o += [label(537, 111, 'Trên', 'Top', 16), label(637, 213, 'Dưới', 'Bottom', 16),
          label(360, 304, 'So cùng cell, cùng bin bằng χ².',
                'Compare matching cells and bins with χ².', 18, BLUE)]
    finish('j-face', 328, o,
           'Hai cell trên và dưới cho histogram (3, 1) và (1, 3). Giữ thứ tự khi ghép.',
           'The top and bottom cells give (3, 1) and (1, 3). Keep their order.')


def exam():
    a = [[0, 0, 6], [0, 6, 6], [0, 0, 0]]
    o = [number(120, 32, 'I'), number(360, 32, '6 → 6'),
         label(600, 32, 'Bit quanh tâm', 'Bits around centre')]
    for stage, cx in enumerate((120, 360, 600)):
        def paint(i, j, v):
            if stage == 0:
                return (B if v else PAPER), v
            if stage == 1:
                return (B, 2) if v else (PAPER, '')
            if (i, j) == (1, 1):
                return YELLOW, 6
            return (B if v else PAPER), int(v >= 6)
        o.append(grid(cx, 52, a, 53, paint, 21))
    o += [number(120, 247, 'h = (6, 3)'), number(360, 247, '2 + 2 + 2 = 6', 18, BLUE),
          number(600, 247, f'4 + 8 = {lbp(a, 1, 1)}', 18, BLUE)]
    finish('k-exam', 273, o,
           'Ba pixel có giá trị 6, mỗi pixel có hai pixel 6 kề bên. LBP ở tâm bằng 12.',
           'Three pixels have value 6, each with two neighbours of value 6. Centre LBP is 12.')


def hue():
    # Magnify the tiny vertical components to make them visible.
    o = [label(174, 31, 'Mean trên trục số', 'Arithmetic mean'),
         label(536, 31, 'Hướng của tổng', 'Direction of the sum'),
         path('M37 140H311'), dot(174, 140, 7, B, BLUE),
         number(174, 177, '180°', 20, BLUE),
         label(174, 232, 'Hai đầu trục cách xa nhau', 'Far apart on the line', 16, muted=True),
         label(536, 232, 'Tổng chỉ về 0°', 'Sum points to 0°', 16, OK)]
    for angle in (1, 359):
        x = 37 + 274*angle/360
        o += [dot(x, 140, 6, A, RED), number(x, 117, f'{angle}°', 17, RED)]
    # Stretch only the vertical component, preserving cancellation and the sum direction.
    x, y = 393, 140
    for angle in (1, 359):
        t = angle*pi/180
        end_x, end_y = x+129*cos(t), y-30*129*sin(t)
        style = f'stroke:{RED};stroke-width:2'
        o += [arrow(x, y, end_x, end_y, style, 9),
              path(f'M{end_x} {end_y}L{x+258*cos(t)} {y}',
                   f'stroke:{RED};stroke-dasharray:5 6;stroke-width:1.2'),
              number(end_x+34, end_y+5, f'{angle}°', 17, RED)]
    o += [arrow(x, y, x+258*cos(pi/180), y, f'stroke:{OK};stroke-width:3'),
          number(677, 146, '0°', 19, OK),
          label(536, 269, 'Trục dọc phóng đại 30 lần', 'Vertical scale enlarged 30 times', 15, muted=True)]
    finish('l-hue', 291, o,
           'Hue 1° và 359° có mean thường là 180°. Cộng hai vector cho hướng 0°.',
           'Hues 1° and 359° average to 180° arithmetically. The vector sum points to 0°.')


def slide_examples():
    # The two worked LBP examples of the lecture, read with each bit convention.
    o = [label(360, 28, 'Hai ví dụ LBP của bài giảng trên lớp', 'The two LBP examples of the course lecture', 19)]
    ex1 = [[5, 9, 1], [4, 4, 6], [7, 2, 3]]
    names = [['g3', 'g2', 'g1'], ['g4', 'gc', 'g0'], ['g5', 'g6', 'g7']]
    bits2 = [[1, 0, 0], [1, None, 0], [1, 1, 1]]
    code1 = lbp(ex1, 1, 1)

    def p1(i, j, v):
        return (YELLOW if (i, j) == (1, 1) else PAPER), v

    def b1(i, j, v):
        if (i, j) == (1, 1):
            return YELLOW, 'c'
        bit = int(v >= ex1[1][1])
        return (B if bit else PAPER), bit

    def p2(i, j, v):
        return (YELLOW if (i, j) == (1, 1) else PAPER), v

    def b2(i, j, v):
        if v is None:
            return YELLOW, 'c'
        return (B if v else PAPER), v

    top = 52
    o += [grid(82, top, ex1, 38, p1, 17), flow(148, top+57, 182),
          grid(248, top, ex1, 38, b1, 17),
          label(520, top+22, 'Đọc từ góc trên trái, clockwise', 'Read from top left, clockwise', 16, muted=True),
          number(520, top+50, '1, 1, 0, 1, 0, 0, 1, 1', 18),
          number(520, top+80, 'MSB-first: (11010011)₂ = 211', 17, BLUE),
          number(520, top+106, f'2^p: 1 + 2 + 8 + 64 + 128 = {code1}', 17, OK)]
    top = 214
    o += [grid(82, top, names, 38, p2, 15), flow(148, top+57, 182),
          grid(248, top, bits2, 38, b2, 17),
          label(520, top+22, 'Đọc từ góc trên trái, clockwise', 'Read from top left, clockwise', 16, muted=True),
          number(520, top+50, '1, 0, 0, 0, 1, 1, 1, 1', 18),
          number(520, top+80, '2^p: 1 + 16 + 32 + 64 + 128 = 241', 17, OK),
          number(520, top+106, 'g0 … g7: 8 + 16 + 32 + 64 + 128 = 248', 17, RED)]
    o += [path('M24 190H696', 'stroke:var(--hair)'),
          label(360, 360, 'Bài giảng in 211 cho ví dụ trên và 241 cho ví dụ dưới.',
                'The lecture prints 211 for the top example and 241 for the bottom one.', 16, muted=True)]
    finish('m-slide-lbp', 380, o,
           'Hai ví dụ LBP, ra 211 và 241. Cùng dãy bit, cách gán weight khác nhau cho số khác nhau.',
           'Two LBP examples, giving 211 and 241. The same bits give different numbers under different weightings.')


def ring(cx, cy, code, r=56):
    bits = [(code >> p) & 1 for p in range(8)]
    o = [dot(cx, cy, r, 'none', BLUE)]
    for p, bit in enumerate(bits):
        angle = (p-3)*pi/4
        x, y = cx+r*cos(angle), cy+r*sin(angle)
        o += [dot(x, y, 13, B if bit else PAPER),
              T(x, y+5, L(str(bit), str(bit)), 15, style=f'fill:{INK};stroke:none')]
    return o


def patterns():
    o = []
    for cx, code, name in [(96, 0, 'bright spot'), (272, 15, 'edge'),
                           (448, 240, 'edge'), (624, 255, 'dark spot / flat')]:
        o += [number(cx, 30, f'LBP = {code}', 18)] + ring(cx, 122, code)
        o += [number(cx, 127, 'c', 16), number(cx, 222, name, 17, BLUE)]
    o += [flow(420, 250, 300), number(360, 278, 'ri = 15', 17, OK),
          label(360, 308, '240 là 15 dịch vòng 4 bước. Cả hai có ri = 15.',
                '240 is 15 shifted cyclically by 4 steps. Both have ri = 15.', 16, muted=True)]
    finish('n-patterns', 330, o,
           'Code 0 là bright spot, 255 là dark spot hoặc vùng phẳng, 15 và 240 là edge theo hai hướng.',
           'Code 0 is a bright spot, 255 a dark spot or flat area, 15 and 240 are edges in two directions.')


if __name__ == '__main__':
    histograms()
    rings()
    count_pairs()
    moments()
    regions()
    sampling()
    threshold()
    pool()
    rotations()
    faces()
    exam()
    hue()
    slide_examples()
    patterns()
