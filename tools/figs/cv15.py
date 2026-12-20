"""CV 5. Run with PYTHONUTF8=1 and optionally LANG_FIG=en."""
from math import sqrt
from hdr import BLUE, GOLD, OK, RED, L, T, arrow, save

HAIR = 'var(--hair)'
A, B, C = (5, 3, 2), (2, 6, 2), (3, 3, 4)


def label(x, y, value, col=None, size=18, anchor='middle'):
    return T(x, y, value, size, 'hd mu' if col == HAIR else 'hd', anchor,
             f'fill:{col};stroke:none' if col and col != HAIR else '')


def path(d, col=HAIR, width=1.5, dashed=False):
    dash = ';stroke-dasharray:6 5' if dashed else ''
    return f'<path d="{d}" class="s" style="fill:none;stroke:{col};stroke-width:{width}{dash}"/>'


def dot(x, y, col, r=5):
    return f'<circle cx="{x}" cy="{y}" r="{r}" class="s" style="fill:{col};stroke:{col}"/>'


def box(x, y, w, h, col, opacity=.25):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" class="s" '
            f'style="fill:{col};fill-opacity:{opacity};stroke:{col};stroke-width:1.6"/>')


def vector(x1, y1, x2, y2, col):
    return arrow(x1, y1, x2, y2, f'stroke:{col};stroke-width:2.4', 9)


def bars(o, cx, y, data, col, step, unit, fmt, overlap=None):
    for i, val in enumerate(data):
        x = cx + (i - (len(data)-1)/2)*step
        h, w = val*unit, step*.6
        if val:
            o.append(box(x-w/2, y-h, w, h, col))
        if overlap:
            o.append(box(x-w/2, y-unit*overlap[i], w, unit*overlap[i], OK, .65))
        s = fmt(val)
        o.append(label(x, y-h-10, L(s, s), col, 16))
        o.append(label(x, y+23, L(str(i), str(i)), HAIR, 16))
    half = len(data)*step/2
    o.append(path(f'M{cx-half} {y}H{cx+half}'))


def tenths(v):
    return f'{v/10:.1f}'


def histograms():
    o = []
    titles = [L('A   ảnh cần tìm', 'A   query'), L('B   3 pixel đi 1 bước', 'B   3 pixels move 1 step'),
              L('C   2 pixel đi 2 bước', 'C   2 pixels move 2 steps')]
    for k, (data, col) in enumerate([(A, BLUE), (B, RED), (C, GOLD)]):
        cx = 120+240*k
        o.append(label(cx, 30, titles[k], col))
        bars(o, cx, 198, data, col, 61, 22, str)
    o.append(label(360, 256, L('10 pixel mỗi ảnh, từ tối (0) đến sáng (2)',
                              '10 pixels per image, from dark (0) to bright (2)'), HAIR))
    save('cv15a-histograms', 720, 276, o,
         L('Số pixel trong ba bin của A, B, C.', 'Pixel counts in the three bins of A, B and C.'), 151)


def minkowski():
    o = []
    for i, (title, col) in enumerate([(L('L₁ = 7', 'L₁ = 7'), BLUE),
                                      (L('L₂ = 5', 'L₂ = 5'), RED),
                                      (L('L∞ = 4', 'L∞ = 4'), OK)]):
        x = 75+235*i
        o.append(label(x+45, 31, title, col, 21))
        for j in range(5):
            o.append(path(f'M{x} {190-j*30}h90', HAIR, 1))
        for j in range(4):
            o.append(path(f'M{x+j*30} 70v120', HAIR, 1))
        d = ['h90v-120', 'l90 -120', 'l30 -30l30 -30l30 -30v-30'][i]
        o.append(path(f'M{x} 190'+d, col, 3))
        o += [dot(x, 190, col), dot(x+90, 70, col)]
        if i == 2:
            o.extend(dot(x+30*j, 190-30*j, col, 4) for j in range(1, 4))
        o += [label(x+45, 215, L('3', '3'), HAIR), label(x-19, 136, L('4', '4'), HAIR)]
        o.append(label(x+45, 248, [L('đi theo trục', 'axis steps'), L('đi thẳng', 'straight line'),
                                   L('được đi chéo', 'diagonals allowed')][i], col))
    save('cv15b-minkowski', 720, 270, o,
         L('Ba cách đi từ (0,0) đến (3,4).', 'Three paths from (0,0) to (3,4).'), 152)


def moments():
    o = []
    for cx, data, col in [(180, (1, 0, 3, 0), BLUE), (540, (0, 3, 0, 1), RED)]:
        o.append(label(cx, 30, L('μ = 1.5     σ² = 0.75', 'μ = 1.5     σ² = 0.75'), col))
        bars(o, cx, 202, data, col, 75, 43, lambda v: f'{v/4:g}')
        o.append(path(f'M{cx} 48V209', GOLD, 2, True))
    o.append(label(360, 261, L('Cùng mean và standard deviation, WMV = 0',
                              'Same mean and standard deviation, WMV = 0'), GOLD))
    save('cv15c-moments', 720, 282, o, L('Hai histogram khác nhau có cùng hai moment đầu.',
                                        'Different histograms with identical first two moments.'), 153)


def cumulative():
    o = []
    for k, (q, col, title) in enumerate([(B, RED, L('A và B', 'A and B')),
                                        (C, GOLD, L('A và C', 'A and C'))]):
        x = 70+350*k
        o.append(label(x+114, 29, title))
        for j in (0, 5, 10):
            y = 247-19*j
            o.append(path(f'M{x-20} {y}h264'))
            o.append(label(x-30, y+5, L(tenths(j), tenths(j)), HAIR, 15, 'end'))
        for i in range(3):
            a, b = sum(A[:i+1]), sum(q[:i+1])
            u = x+84*i
            o.append(label(u, 270, L(str(i), str(i)), HAIR, 16))
            if a > b:
                o.append(box(u, 247-19*a, 84, 19*(a-b), OK, .14))
                gap = tenths(a-b)
                o.append(label(u+42, 253-9.5*(a+b), L(gap, gap), OK, 16))
        for data, color in [(A, BLUE), (q, col)]:
            d = f'M{x-20} 247h20'
            for v in data:
                d += f'v{-19*v}h84'
            o.append(path(d, color, 2.7, data != A))
        o.append(label(x+114, 305, [L('KS = 0.3     CvM = 0.09', 'KS = 0.3     CvM = 0.09'),
                                    L('KS = 0.2     CvM = 0.08', 'KS = 0.2     CvM = 0.08')][k], col))
    save('cv15d-cdf', 720, 326, o, L('CDF của A vẽ nét liền, B và C vẽ nét đứt.',
                                    'Solid CDF for A and dashed CDFs for B and C.'), 154)


def intersection():
    o = []
    common = tuple(map(min, A, B))
    for i, (data, col, title) in enumerate([(A, BLUE, L('A', 'A')), (B, RED, L('B', 'B')),
                                            (common, OK, L('min(A, B)', 'min(A, B)'))]):
        cx = 120+240*i
        o.append(label(cx, 31, title, col, 21))
        bars(o, cx, 210, data, col, 62, 24, tenths, common)
    o.append(label(360, 270, L('Phần chung   0.2 + 0.3 + 0.2 = 0.7',
                              'Overlap   0.2 + 0.3 + 0.2 = 0.7'), OK))
    save('cv15e-intersection', 720, 290, o,
         L('Giữ phần thấp hơn ở từng bin.', 'Keep the lower height at each bin.'), 155)


def quadratic():
    o = [label(163, 30, L('Similarity matrix', 'Similarity matrix'))]
    for i in range(3):
        for j in range(3):
            v = [1, .6, 0][abs(i-j)]
            x, y = 63+j*67, 76+i*54
            o.append(box(x, y, 65, 52, BLUE, .35*v))
            o.append(label(x+32, y+32, L(str(v), str(v)), BLUE))
        o.append(label(95+i*67, 62, L(str(i), str(i)), HAIR, 16))
        o.append(label(38, 108+i*54, L(str(i), str(i)), HAIR, 16))
    for j, col in [(1, RED), (2, GOLD)]:
        y = 88+(j-1)*120
        end = 375+136*j
        o.append(label(511, y-48, [L('A → B     0.3', 'A → B     0.3'),
                                   L('A → C     0.2', 'A → C     0.2')][j-1], col))
        o.append(path(f'M375 {y-10}Q{(375+end)/2} {y-60} {end} {y-10}', col, 2.4))
        for i in range(3):
            o.append(dot(375+136*i, y, col if i in (0, j) else HAIR, 6))
            o.append(label(375+136*i, y+25, L(str(i), str(i)), HAIR, 16))
    o.append(label(163, 274, L('A₀₁ = 0.6     A₀₂ = 0', 'A₀₁ = 0.6     A₀₂ = 0'), BLUE))
    o.append(label(511, 274, L('QF(A, B) ≈ 0.2683 &lt; 0.2828 ≈ QF(A, C)',
                              'QF(A, B) ≈ 0.2683 &lt; 0.2828 ≈ QF(A, C)'), OK, 16))
    save('cv15f-quadratic', 720, 296, o, L('Hai bin kề nhau có similarity 0.6.',
                                          'Neighbouring bins have similarity 0.6.'), 156)


def transport():
    o = []
    for step, amounts in enumerate([(3, 1, 2, 2), (1, 1, 0, 2), (0, 0, 0, 0)]):
        cx = 120+240*step
        o.append(label(cx, 29, [L('1. Supply / demand', '1. Supply / demand'),
                                L('2. Gửi 2', '2. Send 2'), L('3. Gửi 1 và 1', '3. Send 1 and 1')][step]))
        for i, v in enumerate(amounts):
            x, y = cx + (64 if i%2 else -64), (87 if i<2 else 231)
            col = BLUE if i < 2 else RED
            pos = ('p₁ = 0', 'p₂ = 3', 'q₁ = 1', 'q₂ = 4')[i]
            o.append(label(x, y+(-25 if i<2 else 42), L(pos, pos), col, 16))
            o.append(box(x-22, y-18, 44, 36, col, .2 if v else 0))
            o.append(label(x, y+6, L(str(v), str(v)), col if v else HAIR))
        if step == 0:
            for dx in (-64, 64):
                for ex in (-64, 64):
                    o.append(path(f'M{cx+dx} 109L{cx+ex} 209', HAIR, 1.6, True))
        elif step == 1:
            o.append(vector(cx-64, 109, cx-64, 208, OK))
            o.append(label(cx-38, 165, L('2', '2'), OK))
        else:
            o += [vector(cx-57, 109, cx+52, 208, GOLD), vector(cx+64, 109, cx+64, 208, OK),
                  label(cx-28, 169, L('1', '1'), GOLD), label(cx+43, 148, L('1', '1'), OK)]
        o.append(label(cx, 311, [L('work = 0', 'work = 0'), L('work = 2 × 1', 'work = 2 × 1'),
                                 L('work = 2 + 4 + 1', 'work = 2 + 4 + 1')][step], OK))
    save('cv15g-transport', 720, 330, o, L('Các ô ghi supply và demand còn lại sau mỗi bước.',
                                          'Boxes show remaining supply and demand after each step.'), 157)


def mahalanobis():
    o = []
    for i, (rx, ry, angle) in enumerate([(2, 1, 0), (sqrt(3), 1, -45)]):
        cx, cy, unit = 180+360*i, 176, 54
        o.append(label(cx, 30, [L('S diagonal', 'Diagonal S'),
                                L('Covariance dương', 'Positive covariance')][i]))
        o += [path(f'M{cx-133} {cy}h266M{cx} {cy-130}v260'),
              f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*unit}" ry="{ry*unit}" '
              f'transform="rotate({angle} {cx} {cy})" class="s" '
              f'style="stroke:{BLUE};fill:{BLUE};fill-opacity:.09;stroke-width:2"/>',
              dot(cx, cy, BLUE, 4)]
        points = [(2, 0, OK, '1'), (0, 2, RED, '2')] if not i else [
            (1, 1, OK, '0.8165'), (1, -1, RED, '1.4142')]
        for x, y, col, dist in points:
            px, py = cx+x*unit, cy-y*unit
            o.append(dot(px, py, col, 6))
            # Keep the coloured values clear of both the ellipse and the axes.
            dx, dy = (34, 6) if i else (13, -12)
            o.append(label(px+dx, py+dy, L(dist, dist), col, 16, 'start'))
        o.append(label(cx, 332, [L('(2, 0) và (0, 2)', '(2, 0) and (0, 2)'),
                                 L('(1, 1) và (1, −1)', '(1, 1) and (1, −1)')][i]))
    o.append(label(360, 371, L('Đường ellipse gồm các điểm có D = 1', 'Each ellipse traces D = 1'), BLUE))
    save('cv15h-mahalanobis', 720, 392, o, L('Mahalanobis đo từ tâm theo độ phân tán của dữ liệu.',
                                            'Mahalanobis measures distance from the centre relative to the spread.'), 158)


def hausdorff():
    o = []
    for i, (title, pairs) in enumerate([(L('X → Y', 'X → Y'), [(0, 0), (2, 3), (6, 3)]),
                                        (L('Y → X', 'Y → X'), [(0, 0), (3, 2)])]):
        ox = 60+356*i
        o.append(label(ox+126, 29, title))
        for j, (data, col, name) in enumerate([((0, 2, 6), BLUE, 'X'), ((0, 3), RED, 'Y')]):
            y = 88+j*125
            o.append(label(ox-30, y+6, L(name, name), col))
            o.append(path(f'M{ox-10} {y}h272'))
            for v in data:
                x = ox+42*v
                o += [dot(x, y, col, 6), label(x, y+(30 if j else -16), L(str(v), str(v)), col)]
        for a, b in pairs:
            u, v = (213, 88) if i else (88, 213)
            d = abs(a-b)
            col = GOLD if d == 3 else OK
            o.append(vector(ox+42*a, u+10*(1-2*i), ox+42*b, v-10*(1-2*i), col))
            o.append(label(ox+21*(a+b)+(19 if d!=1 else -20), 156, L(str(d), str(d)), col))
        o.append(label(ox+126, 285, [L('max(0, 1, 3) = 3', 'max(0, 1, 3) = 3'),
                                     L('max(0, 1) = 1', 'max(0, 1) = 1')][i]))
    save('cv15i-hausdorff', 720, 307, o, L('Chỉ đo độ lệch ngang giữa hai hàng điểm.',
                                          'Measure horizontal displacement only.'), 159)


def gromov():
    o = []
    for i, (a, b) in enumerate([(0, 4), (-1, 3)]):
        cx = 180+360*i
        o.append(label(cx, 30, [L('Giữ nguyên vị trí', 'Fixed positions'),
                                L('Đặt trùng tâm', 'Align the centres')][i]))
        for y, left, right, col in [(93, 0, 2, BLUE), (183, a, b, RED)]:
            x1, x2 = cx+49*(left-1.5), cx+49*(right-1.5)
            o += [path(f'M{x1} {y}H{x2}', col, 1.5, True), dot(x1, y, col, 6), dot(x2, y, col, 6)]
            for x, val in [(x1, left), (x2, right)]:
                s = str(val).replace('-', '−')
                o.append(label(x, y+(-18 if y==93 else 29), L(s, s), col))
        for u, v in [(0, a), (2, b)]:
            x1, x2 = cx+49*(u-1.5), cx+49*(v-1.5)
            o.append(path(f'M{x1} 104L{x2} 172', OK, 2))
            s = str(abs(u-v))
            o.append(label((x1+x2)/2+22, 144, L(s, s), OK))
        o.append(label(cx, 255, [L('Hausdorff = 2', 'Hausdorff = 2'),
                                 L('Hausdorff = 1', 'Hausdorff = 1')][i], OK))
    save('cv15j-gromov', 720, 278, o, L('Hai cặp điểm cách nhau 2 và 4, Gromov-Hausdorff bằng 1.',
                                       'Two pairs with separations 2 and 4 have Gromov-Hausdorff distance 1.'), 160)


def exam():
    o = []
    for i, (data, col, title) in enumerate([((4, 1, 5), BLUE, L('P', 'P')), ((1, 6, 3), RED, L('Q', 'Q'))]):
        cx = 120+i*230
        o.append(label(cx, 29, title, col, 21))
        bars(o, cx, 201, data, col, 58, 23, tenths)
    o += [label(580, 29, L('Mass cần chuyển', 'Mass to move')),
          vector(497, 135, 565, 135, OK), vector(663, 135, 595, 135, OK),
          label(531, 113, L('0.3', '0.3'), OK), label(629, 113, L('0.2', '0.2'), OK)]
    for i, val in enumerate(['+0.3', '−0.5', '+0.2']):
        x = 487+i*93
        o += [dot(x, 135, BLUE if i!=1 else RED, 6), label(x, 168, L(str(i), str(i)), HAIR),
              label(x, 212, L(val, val), BLUE if i!=1 else RED)]
    save('cv15k-exam', 720, 245, o, L('Bin giữa cần 0.5, nhận 0.3 từ trái và 0.2 từ phải.',
                                      'The middle bin needs 0.5, drawing 0.3 from the left and 0.2 from the right.'), 161)


if __name__ == '__main__':
    histograms()
    minkowski()
    moments()
    cumulative()
    intersection()
    quadratic()
    transport()
    mahalanobis()
    hausdorff()
    gromov()
    exam()
