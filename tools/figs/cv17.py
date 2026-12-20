"""Part 7. Run with PYTHONUTF8=1, then again with LANG_FIG=en."""
from math import cos, sin, radians, exp, pi, sqrt
from hdr import BLUE, RED, GOLD, OK, L, T, arrow, save

INK = 'var(--art)'
HAIR = 'var(--hair)'
body = []


def label(x, y, value, size=18, colour=None, anchor='middle', muted=False):
    # Numbers, variable names and formulae have identical labels in both languages.
    style = f'fill:{colour};stroke:none' if colour else ''
    body.append(T(x, y, L(value, value), size, 'hd mu' if muted else 'hd', anchor, style))


def path(points, colour=INK, width=2, dashed=False, fill=None):
    d = 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in points)
    style = f'stroke:{colour};stroke-width:{width}'
    if dashed:
        style += ';stroke-dasharray:6 5'
    if fill:
        d += 'Z'
        style += f';fill:{fill};fill-opacity:0.11'
    body.append(f'<path d="{d}" class="s" style="{style}"/>')


def box(x, y, w, h, colour=INK, fill='none', opacity=1):
    body.append(f'<rect class="s" x="{x}" y="{y}" width="{w}" height="{h}" '
                f'style="stroke:{colour};fill:{fill};fill-opacity:{opacity}"/>')


def dot(x, y, colour, r=5, hollow=False):
    fill = 'none' if hollow else colour
    body.append(f'<circle class="s" cx="{x}" cy="{y}" r="{r:.2f}" '
                f'style="stroke:{colour};stroke-width:1.6;fill:{fill}"/>')


def point(a, b, colour=INK, head=9):
    body.append(arrow(*a, *b, f'stroke:{colour};stroke-width:2.2', head))


def finish(name, height, vi, en):
    save('cv17' + name, 720, height, body, L(vi, en), 170 + ord(name[0]) - ord('a'))
    body.clear()


# The same 4 x 4 grid. All transforms are applied to the grid intersections.
c, s = cos(radians(25)), sin(radians(25))
for i, (title, transform) in enumerate([
        (L('Ban đầu', 'Original'), lambda u, v: (u, v)),
        (L('Translation   2', 'Translation   2'), lambda u, v: (u+37, v-14)),
        (L('Rigid   3', 'Rigid   3'), lambda u, v: (c*u-s*v, s*u+c*v)),
        (L('Similarity   4', 'Similarity   4'), lambda u, v: (1.2*(c*u-s*v), 1.2*(s*u+c*v))),
        (L('Affine   6', 'Affine   6'), lambda u, v: (1.22*u+.52*v, .88*v)),
        (L('Projective   8', 'Projective   8'),
         lambda u, v: (1.24*u/(1+u/125), v/(1+u/125)))]):
    ox, oy = 120 + (i % 3)*240, 111 + (i // 3)*198
    def grid(u, v):
        a, b = transform(u, v)
        return ox+a, oy+b

    label(ox, oy-80, title, 20)
    if i:
        path([(ox-42, oy-42), (ox+42, oy-42), (ox+42, oy+42),
              (ox-42, oy+42), (ox-42, oy-42)], INK, 1, True)
    for n in range(-42, 43, 21):
        width = 2.5 if abs(n) == 42 else 1.1
        path([grid(n, -42), grid(n, 42)], BLUE, width)
        path([grid(-42, n), grid(42, n)], BLUE, width)
    dot(*grid(-42, -42), RED)
finish('a-transforms', 397, 'Năm kiểu biến đổi và số DoF. Nét đứt là lưới ban đầu.',
       'Five transformations with DoF counts. Dashes mark the original outline.')

# Slice of homogeneous space at v = 0.
point((50, 234), (435, 234))
point((62, 249), (62, 20))
label(447, 240, L('a', 'a'))
label(39, 34, L('w', 'w'))
path([(62, 234), (398, 32)], BLUE, 2.6)
path([(62, 177), (432, 177)], GOLD, 1.6, True)
label(390, 164, L('w = 1', 'w = 1'), 17, GOLD)
for w in (1, 2, 3):
    x, y = 62+95*w, 234-57*w
    dot(x, y, RED if w == 1 else BLUE, 6)
    label(x-6, y-17, f'({2*w}, 0, {w})', 17, anchor='end')
label(568, 73, L('Cùng một điểm', 'One point'), 22)
label(568, 117, L('6 / 3 = 2', '6 / 3 = 2'), 19, BLUE)
label(568, 151, L('4 / 2 = 2', '4 / 2 = 2'), 19, BLUE)
label(568, 203, L('pixel (2, 0)', 'pixel (2, 0)'), 20, RED)
finish('b-scale', 270, 'Chia từng vector cho w để về (2, 0, 1).',
       'Dividing each vector by w gives (2, 0, 1).')

# Top view with actual depth ratios 2:10. The two rays separate after translation.
for i in range(2):
    ox = 142 + 351*i
    camera = (ox+26*i, 320)
    near, far = (ox, 268), (ox, 60)
    label(ox+35, 30, [L('Chỉ xoay', 'Rotate only'), L('Dịch 1 m', 'Move 1 m')][i], 21)
    path([camera, far], BLUE, 2.4)
    path([camera, near], RED, 2.7)
    for loc, colour, name in [(near, RED, L('Cột  2 m', 'Post  2 m')),
                              (far, BLUE, L('Tường  10 m', 'Wall  10 m'))]:
        dot(*loc, colour, 6)
        label(loc[0]-14, loc[1]+5, name, 16, colour, 'end')
    if i:
        path([(ox, 320), camera], INK, 1.4, True)
        dot(ox, 320, INK, 4, True)
        point((ox+26, 300), (ox+26, 212), GOLD)
        label(ox+39, 224, L('trục', 'axis'), 16, GOLD, 'start')
        label(ox+113, 113, L('tường   −10 px', 'wall   −10 px'), 17, BLUE)
        label(ox+113, 150, L('cột   −50 px', 'post   −50 px'), 17, RED)
    else:
        point(camera, (ox+67, 206), GOLD)
        label(ox+107, 202, L('trục mới', 'new axis'), 16, GOLD)
        label(ox+84, 129, L('chung tia', 'one ray'), 18, BLUE)
    dot(*camera, INK, 6)
    label(camera[0], 351, L('camera', 'camera'), 17)
path([(352, 53), (352, 339)], HAIR, 1.4)
finish('c-parallax', 368, 'Nhìn từ trên xuống. Camera dịch sang phải làm hai tia tách ra.',
       'Top view. Moving the camera to the right separates the two rays.')

# Unit square and its image. Intersections and grid lines are projected, not interpolated.
for i, ox in enumerate((79, 437)):
    scale = [190, 96][i]
    def project(u, v):
        if i:
            u, v = 4*u/(1+u), 2*v/(1+u)
        return ox+scale*u, 60+scale*v

    for t in (0, .25, .5, .75, 1):
        colour = BLUE if t in (0, 1) else HAIR
        path([project(t, 0), project(t, 1)], colour)
        path([project(0, t), project(1, t)], colour)
    for v in (0, 1):
        path([project(0, v), project(1, 1-v)], GOLD, 1.5, True)
    for name, u, v in [('A', 0, 0), ('B', 1, 0), ('C', 0, 1), ('D', 1, 1)]:
        x, y = project(u, v)
        dot(x, y, BLUE)
        suffix = '′' if i else ''
        label(x+(16 if i and u and v else 0), y+(32 if v else -16),
              f'{name}{suffix} ({(x-ox)/scale:g}, {(y-60)/scale:g})', 17)
    dot(*project(.5, .5), RED, 7)
    label(ox+scale*(1 if i else .5), 318,
          [L('Tâm (1/2, 1/2)', 'Centre (1/2, 1/2)'),
           L('Ảnh của tâm (4/3, 2/3)', 'Mapped centre (4/3, 2/3)')][i], 18, RED)
point((297, 149), (406, 149))
label(351, 128, L('H', 'H'), 22)
label(351, 180, L('w′ = 1 + u', 'w′ = 1 + u'), 16, muted=True)
finish('d-dlt', 337, 'DLT từ bốn cặp. Tâm là giao hai đường chéo.',
       'DLT from four pairs. The centre is the intersection of the diagonals.')

# RANSAC with vertical residuals.
data = [(0, 1), (1, 2), (2, 3.2), (3, 4), (4, 1)]
for i, (m, b, title, formula) in enumerate([
        (0, 1, L('AE, 2 phiếu', 'AE, 2 votes'), 'y = 1'),
        (1, 1, L('AD, 4 phiếu', 'AD, 4 votes'), 'y = x + 1'),
        (1.02, 1.02, L('Fit lại A tới D', 'Refit A to D'), 'y = 1.02x + 1.02')]):
    left = 41+240*i
    def chart(x, y):
        return left+x*41, 254-y*37

    label(left+82, 30, title, 20)
    point(chart(-.35, 0), chart(4.55, 0), INK, 7)
    point(chart(-.35, 0), chart(-.35, 5.45), INK, 7)
    path([chart(0, b-.25), chart(4, 4*m+b-.25), chart(4, 4*m+b+.25),
          chart(0, b+.25)], BLUE, 1, fill=BLUE)
    path([chart(0, b), chart(4, 4*m+b)], BLUE, 2.4)
    for j, (x, y) in enumerate(data):
        colour = OK if abs(m*x+b-y) < .25 else RED
        px, py = chart(x, y)
        dot(px, py, colour, 5)
        label(px-(11 if i and j in (1, 2, 3) else 0),
              py+(28 if j in (0, 4) else -18), 'ABCDE'[j], 16, colour)
        if i < 2 and j in (0, 4-i):
            dot(px, py, GOLD, 10, True)
    label(left+82, 285, formula, 17, BLUE)
label(360, 326, L('Vòng vàng đánh dấu cặp được rút. Dải xanh rộng ±0.25.',
                  'Gold rings mark the sample. The blue band spans ±0.25.'), 17)
finish('e-consensus', 345, 'Hai lần rút và một lần fit lại trên inlier.',
       'Two samples and a refit on the inliers.')

# Zoomed vertical scale near the confidence target.
def confidence(n, p):
    return 70+n*7.55, 259-(p-.90)*2000


point((70, 260), (701, 260))
point((70, 260), (70, 36))
for p in (.90, .95, .99, 1):
    x, y = confidence(0, p)
    label(x-10, y+5, f'{p:.0%}', 16, anchor='end')
    path([(x, y), (680, y)], GOLD if p == .99 else HAIR, 1.5, True)
for n in (0, 17, 40, 60, 72, 80):
    x, y = confidence(n, .9)
    label(x, y+24, str(n), 16)
for size, n, colour in [(2, 17, OK), (4, 72, BLUE)]:
    curve = [(a/4, 1-(1-.5**size)**(a/4)) for a in range(321)]
    start = next(j for j, (_, p) in enumerate(curve) if p >= .9)
    n0, p0 = curve[start-1]
    n1, p1 = curve[start]
    crossing = n0 + (n1-n0)*(.9-p0)/(p1-p0)
    path([confidence(crossing, .9)] + [confidence(t, p) for t, p in curve[start:]], colour, 2.6)
    x, y = confidence(n, 1-(1-.5**size)**n)
    path([(x, y), (x, 257)], colour, 1.4, True)
    dot(x, y, colour, 6)
label(360, 29, L('Xác suất có ít nhất một nhóm toàn inlier', 'Chance of at least one all-inlier sample'), 20)
label(271, 120, L('Line   s = 2', 'Line   s = 2'), 18, OK)
label(510, 208, L('Homography   s = 4', 'Homography   s = 4'), 18, BLUE)
label(360, 319, L('Số lần thử N, e = 0.5', 'Trials N, e = 0.5'), 18)
finish('f-trials', 338, 'Xác suất từ 90% tới 100%. Cần 17 hoặc 72 lần thử.',
       'Probability from 90% to 100%. The trial budgets are 17 and 72.')


# Bootstrap filter. Keep the position columns separate from the probability ruler.
positions = [2, 4, 6, 8]
weights = [.1, .6, .2, .1]
colours = [GOLD, BLUE, OK, RED]
for y, name in [(52, L('1   Predict', '1   Predict')),
                (139, L('2   Normalise', '2   Normalise')),
                (244, L('3   CSW', '3   CSW')),
                (355, L('4   Resample', '4   Resample'))]:
    label(19, y+6, name, 17, anchor='start')
for j, (p, w, colour) in enumerate(zip(positions, weights, colours)):
    x = 203 + j*145
    dot(x-39, 52, INK, 5, True)
    point((x-29, 52), (x+13, 52), colour, 7)
    dot(x+25, 52, colour, 7)
    label(x-39, 31, str(p-1), 16)
    label(x+25, 31, str(p), 16, colour)
    dot(x+25, 139, colour, 29*sqrt(w))
    label(x+25, 186, f'w = {w:g}', 16, colour)
    selected = [1, 1, 1, 2][j]
    dot(x+25, 355, colours[selected], 14.5)
    label(x+25, 325, f'x = {positions[selected]}', 17, colours[selected])
    label(x+25, 395, L('w = 1/4', 'w = 1/4'), 16, muted=True)
ruler = lambda u: 155 + u*510
for j, w in enumerate(weights):
    low = sum(weights[:j])
    box(ruler(low), 234, 510*w, 20, colours[j], colours[j], .38)
for val in (0, .1, .7, .9, 1):
    label(ruler(val), 223, f'{val:g}', 16)
for u in (.14, .40, .66, .84):
    point((ruler(u), 276), (ruler(u), 258), INK, 6)
    label(ruler(u), 298, f'{u:.2f}', 15)
finish('g-particles', 416, 'Các lần rút 0.14, 0.40, 0.66, 0.84 cho vị trí 4, 4, 4, 6.',
       'Draws 0.14, 0.40, 0.66, 0.84 give positions 4, 4, 4, 6.')

# Adaptive matching. Stylised face features move within each template.
def face(cx, cy, turn, colour):
    box(cx-43, cy-46, 86, 92, colour)
    body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="31" ry="39" class="s" style="stroke:{colour}"/>')
    for sign in (-1, 1):
        dot(cx+turn*15+sign*(13-turn*5), cy-9, colour, 2.8)
    nx = cx+turn*15
    path([(nx, cy-4), (nx+turn*8, cy+5), (nx, cy+5)], colour, 1.5)
    path([(nx-10, cy+16), (nx, cy+19), (nx+9, cy+15)], colour, 1.8)


label(184, 31, L('Thử các template', 'Try templates'), 21)
for x, turn, name in [(68, -.85, 'C'), (182, 0, 'A'), (296, .9, 'B')]:
    face(x, 110, turn, OK if name == 'B' else INK)
    label(x, 183, name, 18)
face(182, 266, .9, BLUE)
point((241, 233), (289, 199), OK)
label(182, 343, L('Frame mới, chọn B', 'New frame, choose B'), 18, BLUE)
path([(363, 28), (363, 341)], HAIR)
label(535, 31, L('Cùng một pixel', 'The same pixel'), 21)
for j, value in enumerate((20, 20, 180, 20, 180)):
    x = 397+j*57
    fill = f'rgb({value},{value},{value})'
    box(x, 58, 50, 44, INK, fill)
    label(x+25, 86, str(value), 17, '#ffffff' if value == 20 else '#161616')
point((414, 279), (686, 279))
point((414, 279), (414, 130))
for value, count, colour in [(20, 3, OK), (180, 2, GOLD)]:
    x = 414+value*1.01
    box(x-11, 279-count*38, 22, count*38, colour, colour, .30)
    label(x, 267-count*38, str(count), 18, colour)
    label(x, 303, str(value), 17)
label(538, 343, L('Background = 20', 'Background = 20'), 18, OK)
finish('h-template', 364, 'Đổi template theo dáng mặt. Chọn background theo histogram tại một pixel.',
       'Switch template with the pose. Choose a background level by a pixel histogram.')

# Densities for a direct observation, likelihood normalised for display.
for i, R in enumerate([1, 9]):
    left = 26+i*352
    gain = 3/(3+R)
    post = 10+2*gain
    label(left+156, 36, f'R = {R}     K = {gain:.2f}', 20)
    def xcoord(q):
        return left+(q-3)*20

    path([(left, 234), (left+314, 234)], INK, 1.6)
    for q in [4, 6, 8, 10, 12, 14, 16, 18]:
        label(xcoord(q), 257, str(q), 15, muted=True)
    for mean, var, colour in [(10, 3, BLUE), (12, R, GOLD), (post, (1-gain)*3, RED)]:
        pts = []
        for j in range(101):
            q = 3+.156*j
            density = exp(-(q-mean)**2/(2*var))/sqrt(2*pi*var)
            pts.append((xcoord(q), 234-355*density))
        path(pts, colour, 2.5, colour == GOLD)
    label(left+156, 294, f'{10:g}  →  {post:g}', 21, RED)
for x, colour, title in [(46, BLUE, L('Prior', 'Prior')),
                         (245, GOLD, L('Likelihood', 'Likelihood')),
                         (493, RED, L('Posterior', 'Posterior'))]:
    path([(x, 335), (x+45, 335)], colour, 2.5, colour == GOLD)
    label(x+60, 341, title, 17, colour, 'start')
finish('i-gain', 362, 'R lớn làm posterior gần prediction hơn.',
       'A larger R leaves the posterior closer to the prediction.')

# Two frames on the same position axis, with the updated velocity carried forward.
def axis(p):
    return 109+(p-8)*89


for i, (start, speed, prior, z, final, velocity) in enumerate([
        (8, 2, 10, 12, 11.5, 2.5), (11.5, 2.5, 14, 12, 12.4, 1.7)]):
    y = 83+i*163
    label(23, y+5, f't = {i+1}', 18, anchor='start')
    path([(axis(7.8), y), (axis(14.4), y)], HAIR, 1.5)
    x0, xp, xz, xf = map(axis, (start, prior, z, final))
    point((x0+10, y-4), (xp-11, y-4), BLUE)
    label((x0+xp)/2, y-35, f'+{speed:g}', 18, BLUE)
    for x, p, colour in [(x0, start, INK), (xp, prior, BLUE), (xz, z, GOLD)]:
        dot(x, y, colour, 6)
        dx = (12 if colour == GOLD else -12 if colour == INK else 0) if i else 0
        label(x+dx, y-16, ('z = ' if colour == GOLD else '')+f'{p:g}', 17, colour)
    path([(xp, y+9), (xp, y+41)], BLUE, 1.5, True)
    path([(xz, y+9), (xz, y+41)], GOLD, 1.5, True)
    direction = 1 if xf > xp else -1
    point((xp, y+41), (xf-direction*10, y+41), RED)
    dot(xf, y+41, RED, 6)
    label(xf, y+77, f'p = {final:g}     v = {velocity:g}', 18, RED)
label(360, 372, L('Predict theo vận tốc đã sửa ở frame trước',
                  'Predict with the velocity updated in the previous frame'), 18)
finish('j-kalman', 393, 'Predict rồi update trong hai frame liên tiếp với cùng số đo 12.',
       'Prediction and update in two successive frames with the same reading 12.')

# One-dimensional KDE and the actual sequence of moving windows.
samples = [1, 2, 3, 4, 4, 9]
h = 2.4
X = lambda v: 84 + (v+2)*41
density = lambda v: sum(.75*max(0, 1-((v-x)/h)**2) for x in samples)/(len(samples)*h)
label(65, 62, L('KDE', 'KDE'), 19, BLUE)
path([(X(-2), 156), (X(11.6), 156)], INK, 1.4)
path([(X(v/10), 156-625*density(v/10)) for v in range(-20, 116)], BLUE, 2.4)
for mode in (2.8, 9):
    y = 156-625*density(mode)
    dot(X(mode), y, RED)
    label(X(mode)+31, y-13 if mode == 9 else y-4, f'{mode:g}', 18, RED, 'start')
for a in [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]:
    label(X(a), 179, str(a), 15, muted=True)
centre = .5
for j in range(4):
    y = 224+j*70
    subset = [v for v in samples if abs(v-centre) < h]
    new = sum(subset)/len(subset)
    path([(X(-2), y), (X(9.45), y)], HAIR, 1)
    box(X(centre-h), y-18, 82*h, 36, BLUE, BLUE, .09)
    for i, v in enumerate(samples):
        offset = (7 if i == 3 else -7) if v == 4 else 0
        dot(X(v), y+offset, OK if v in subset else INK, 4, v not in subset)
    if centre != new:
        point((X(centre), y+30), (X(new), y+30), RED, 6)
    else:
        dot(X(new), y+30, RED, 4)
    label(635, y+7, f'{centre:g}  →  {new:g}', 18, RED)
    centre = new
finish('k-modes', 487, 'Với h = 2.4, cửa sổ dừng ở 2.8 sau ba bước dịch.',
       'With h = 2.4 the window stops at 2.8 after three shifts.')

# Bins are ordered red, blue. The window is deliberately only one row high.
for y, red, title in [(56, .8, L('Mẫu q', 'Target q')), (117, .2, L('Đang xét p', 'Candidate p'))]:
    label(126, y+6, title, 18, anchor='end')
    left = 155
    for fraction, colour in [(red, RED), (1-red, BLUE)]:
        width = 475*fraction
        box(left, y-18, width, 36, colour, colour, .16)
        label(left+width/2, y+6, f'{fraction:.1f}', 17, colour)
        left += width
label(69, 206, L('Pixel yᵢ', 'Pixel yᵢ'), 17)
label(69, 258, L('Weight wᵢ', 'Weight wᵢ'), 17)
for i in range(4):
    x = 211+122*i
    colour = RED if i == 3 else BLUE
    box(x-58, 178, 116, 44, colour, colour, .17)
    label(x, 206, f'{i}', 18, colour)
    label(x, 258, '2' if i == 3 else '0.5', 19, colour)
before, after = 211+122*1.5, 211+122*15/7
path([(153, 304), (635, 304)], HAIR)
dot(before, 304, GOLD, 6)
point((before+12, 304), (after-12, 304), RED)
dot(after, 304, RED, 6)
label(before-12, 342, L('Tâm cũ y = 1.5', 'Old centre y = 1.5'), 18, GOLD, 'end')
label(after+12, 342, L('Tâm mới z = 2.143', 'New centre z = 2.143'), 18, RED, 'start')
finish('l-colour', 365, 'Histogram q ưu tiên đỏ. Tâm mới là 15/7.',
       'Target q favours red. The new centre is 15/7.')

# Laser example: image pixel to floor coordinates, then the steering angle.
from math import atan
box(46, 78, 190, 150, INK)
path([(141, 88), (141, 218)], HAIR, 1.2)
path([(56, 153), (226, 153)], HAIR, 1.2)
label(141, 70, 'x1', 16, muted=True)
label(222, 146, 'x2', 16, muted=True, anchor='end')
label(130, 170, 'O', 15, muted=True)
dot(186, 190, RED, 5)
label(141, 258, L('Ảnh (pixel)', 'Image (pixels)'), 18)
point((262, 140), (352, 140))
label(307, 122, 'H', 22)
label(307, 168, L('rồi chia', 'then divide'), 15, muted=True)
ox, oy, mm = 410, 262, 1/6
point((ox-18, oy), (700, oy))
point((ox, oy+52), (ox, 34))
label(704, oy+24, 'z3', 17, anchor='end')
label(ox-12, 44, 'z1', 17, anchor='end')
px, py = ox+1200*mm, oy-900*mm
path([(px, oy), (px, py)], HAIR, 1.3, True)
path([(ox, py), (px, py)], HAIR, 1.3, True)
label(px, oy+22, '1200', 16, muted=True)
label(ox-8, py+5, '900', 16, muted=True, anchor='end')
point((ox, oy), (px-5, py+4), RED)
dot(px, py, RED, 6)
theta = atan(.75)
path([(ox+62*cos(a*theta/20), oy-62*sin(a*theta/20)) for a in range(21)], GOLD, 2)
label(ox+82, oy-18, 'θ', 19, GOLD)
dot(ox, oy, INK, 6)
label(ox+6, oy+24, 'laser', 16, anchor='start')
label(555, 62, 'θ = arctan(900 / 1200)', 18, GOLD)
label(555, 88, '≈ 0.644 rad', 18, GOLD)
label(555, 318, L('Mặt sàn (mm)', 'Floor plane (mm)'), 18)
finish('m-laser', 336, 'Pixel qua H thành tọa độ trên sàn, rồi tính góc quay laser.',
       'A pixel goes through H to floor coordinates, then to the laser angle.')

# Kernel profiles k and g = -k' as functions of the squared distance, constants dropped.
for i, (title, k, g) in enumerate([
        ('Flat', lambda x: 1 if x <= 1 else 0, None),
        ('Epanechnikov', lambda x: max(0, 1-x), lambda x: 1 if x <= 1 else 0),
        ('Gaussian', lambda x: exp(-x/2), lambda x: exp(-x/2)/2)]):
    left = 52+228*i
    X = lambda v: left+v*72
    Y = lambda v: 226-v*118
    label(left+82, 34, title, 20)
    point((left-8, 226), (left+186, 226), INK, 7)
    point((left, 234), (left, 62), INK, 7)
    label(X(1), 248, '1', 15, muted=True)
    label(X(2), 248, '2', 15, muted=True)
    label(left-10, Y(1)+5, '1', 15, muted=True, anchor='end')
    if i == 0:
        path([(X(0), Y(1)), (X(1), Y(1)), (X(1), Y(0)), (X(2.3), Y(0))], BLUE, 2.6)
        label(X(1.75), Y(.5), 'g = 0', 17, RED)
    else:
        path([(X(v/20), Y(k(v/20)-.012)) for v in range(47)], BLUE, 2.6)
        if i == 1:
            path([(X(0), Y(1.03)), (X(1), Y(1.03)), (X(1), Y(.02)), (X(2.3), Y(.02))], RED, 2, True)
        else:
            path([(X(v/20), Y(g(v/20))) for v in range(47)], RED, 2, True)
for x, colour, title, dashed in [(150, BLUE, L('profile k', 'profile k'), False),
                                 (400, RED, L('g = −k′', 'g = −k′'), True)]:
    path([(x, 286), (x+45, 286)], colour, 2.5, dashed)
    label(x+58, 292, title, 17, colour, 'start')
label(360, 322, L('Trục ngang là bình phương khoảng cách tới tâm, tính theo h',
                  'Horizontal axis is squared distance to the centre, in units of h'), 16, muted=True)
finish('n-kernels', 340, 'Ba profile kernel và g tương ứng, bỏ hằng số chuẩn hóa.',
       'Three kernel profiles and their g, constants dropped.')

# The Kalman recursion as a loop.
for x, title, sub in [(140, 'Predict', L('dùng F, Q', 'uses F, Q')),
                      (430, L('Update', 'Update'), L('tính K từ H, R', 'K from H, R'))]:
    box(x, 108, 170, 84, BLUE, BLUE, .08)
    label(x+85, 146, title, 21, BLUE)
    label(x+85, 174, sub, 16, muted=True)
point((34, 150), (132, 150))
label(80, 132, 'x̂₀, P₀', 17)
point((318, 150), (422, 150))
label(370, 132, 'x̂⁻, P⁻', 18, RED)
label(370, 176, 'prior', 15, muted=True)
point((608, 150), (700, 150))
label(655, 132, 'x̂, P', 18, RED)
label(648, 176, 'posterior', 15, muted=True)
point((225, 48), (225, 100), GOLD)
label(225, 36, L('process noise Q', 'process noise Q'), 16, GOLD)
point((470, 48), (470, 100), GOLD)
label(455, 36, L('measurement z', 'measurement z'), 16, GOLD, 'end')
point((560, 48), (560, 100), GOLD)
label(575, 36, L('noise R', 'noise R'), 16, GOLD, 'start')
path([(694, 162), (694, 246), (225, 246)], INK, 1.8)
point((225, 246), (225, 200))
label(432, 270, L('frame sau: posterior thành điểm xuất phát', 'next frame: the posterior becomes the start'), 16)
label(360, 310, L('Khi viết state là a, prior là (ā, P̄) và posterior là (â, P).',
                  'For state a, the prior is (ā, P̄) and the posterior is (â, P).'), 16, muted=True)
finish('o-loop', 330, 'Vòng lặp predict rồi update của Kalman filter.',
       'The predict then update loop of the Kalman filter.')
