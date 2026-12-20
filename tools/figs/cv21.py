"""CV 11. Run once with LANG_FIG unset, then with LANG_FIG=en."""
from math import cos, sin, tau, log
from random import Random

from hdr import BLUE, GOLD, OK, RED, L, T, arrow, save

INK = 'var(--art)'
HAIR = 'var(--hair)'


def label(x, y, words, size=18, colour=None, anchor='middle'):
    style = f'fill:{colour}' if colour else ''
    body.append(T(x, y, words, size, 'hd', anchor, style))


def path(d, col=INK, width=2, extra=''):
    body.append(f'<path d="{d}" class="s" style="stroke:{col};stroke-width:{width};{extra}"/>')


def line(x, y, u, v, col=INK, width=2, extra=''):
    path(f'M{x} {y}L{u} {v}', col, width, extra)


def go(x, y, u, v, col=INK):
    body.append(arrow(x, y, u, v, f'stroke:{col};stroke-width:2', 9))


def box(x, y, w, h, col=INK, fill='none'):
    body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" '
                f'class="s" style="stroke:{col};fill:{fill}"/>')


def node(x, y, w, words, col=INK, h=42):
    box(x-w/2, y-h/2, w, h, col)
    label(x, y+6, words, 18, col)


def dot(x, y, col, r=5):
    body.append(f'<circle cx="{x}" cy="{y}" r="{r}" class="s" style="fill:{col};stroke:{col}"/>')


def seven(x, y, crossed, col):
    box(x-26, y-30, 52, 60, col)
    path(f'M{x-16} {y-17}q16 -3 30 0q-14 18 -19 37', col, 4)
    if crossed:
        line(x-10, y+2, x+12, y+2, col, 3)


# Both sources pass through the same discriminator.
body = []
label(92, 39, L('latent vector', 'latent vector'))
label(92, 71, L('z ~ N(0, I)', 'z ~ N(0, I)'), 20, RED)
go(154, 64, 196, 64, RED)
node(230, 64, 54, L('G', 'G'), RED)
go(264, 64, 308, 64, RED)
seven(344, 64, False, RED)
seven(344, 177, True, BLUE)
label(344, 116, L('G(z)', 'G(z)'), 18, RED)
label(154, 183, L('x thật', 'real x'), 19, BLUE)
go(249, 177, 308, 177, BLUE)
go(378, 64, 447, 101, RED)
go(378, 177, 447, 140, BLUE)
node(491, 120, 70, L('D', 'D'), INK, 78)
go(534, 101, 576, 75, RED)
go(534, 140, 576, 166, BLUE)
label(639, 78, L('0.1  (giả)', '0.1  (fake)'), 19, RED)
label(639, 177, L('0.8  (thật)', '0.8  (real)'), 19, BLUE)
path('M491 168V235H230V123', OK, 2, 'stroke-dasharray:6 6')
go(230, 122, 230, 94, OK)
label(360, 262, L('gradient về G', 'gradient to G'), 18, OK)
save('cv21a-game', 720, 282, body, L('Ảnh thật và ảnh giả qua cùng D.', 'Real and fake images share D.'), 211)

# Maximizing the contribution at A, including its probability weights.
body = []
label(135, 32, L('4 thật và 4 giả', '4 real and 4 fake'), 20)
for i, y in enumerate((94, 198)):
    seven(52, y, i == 0, INK)
    label(102, y+6, L('AB'[i], 'AB'[i]), 20)
    for j in range(4):
        dot(135+j*34, y, BLUE if j < (3, 1)[i] else RED, 10)
    t = (0.75, 0.25)[i]
    label(185, y+39, L(f'D* = {t}', f'D* = {t}'), 18)
label(100, 277, L('thật', 'real'), 18, BLUE)
label(198, 277, L('giả', 'fake'), 18, RED)
line(283, 22, 283, 278, HAIR)
label(520, 32, L('A     h(d) = 0.75 log d + 0.25 log(1 − d)',
                  'A     h(d) = 0.75 log d + 0.25 log(1 − d)'), 17)
go(346, 235, 346, 55)
go(346, 235, 681, 235)
label(695, 241, L('d', 'd'))
for t in (0, .5, .75, 1):
    label(346+314*t, 260, L(f'{t}', f'{t}'), 16)
for v in (0, -1, -2):
    y = 65-80*v
    line(346, y, 660, y, HAIR, 1)
    label(331, y+5, L(str(v), str(v)), 15, INK, 'end')


def score_point(t):
    return 346+314*t, 65-80*(.75*log(t)+.25*log(1-t))


px, py = score_point(.75)
line(px, py, px, 235, OK, 1.5, 'stroke-dasharray:4 5')
samples = [i/200 for i in range(13, 200)] + [.998, .999, .9995, .99978]
path('M'+'L'.join(f'{x:.2f} {y:.2f}' for x, y in map(score_point, samples)), GOLD, 2.4)
dot(px, py, OK)
label(px, py-16, L('maximum', 'maximum'), 17, OK)
save('cv21b-optimum', 720, 298, body, L('Đỉnh của h ở A tại 0.75.', 'At A, h peaks at 0.75.'), 212)

# Alternate parameter updates. Redrawn forward pass on fresh noise.
body = []
label(156, 34, L('1. Rút hai batch', '1. Draw two batches'), 20)
label(531, 34, L('2. Chỉ cập nhật D', '2. Update D only'), 20, BLUE)
label(156, 207, L('3. Rút noise mới', '3. Draw fresh noise'), 20)
label(531, 207, L('4. Chỉ cập nhật G', '4. Update G only'), 20, RED)
line(26, 168, 694, 168, HAIR)
for y, z in [(122, L('z', 'z')), (254, L('z′', 'z′'))]:
    label(52, y+6, z, 20)
    go(74, y, 116, y)
    node(154, y, 58, L('G', 'G'), RED)
    go(191, y, 240, y)
    node(294, y, 92, L('G(z)', 'G(z)') if y == 122 else L('G(z′)', 'G(z′)'), RED)
    go(348, y, 446, y)
    node(484, y, 58, L('D', 'D'), BLUE)
    go(521, y, 574, y)
label(294, 74, L('ảnh thật x', 'real x'), 17, BLUE)
go(348, 68, 446, 68, BLUE)
node(484, 68, 58, L('D', 'D'), BLUE)
go(521, 68, 574, 68)
label(635, 74, L('target 1', 'target 1'), 18)
label(635, 128, L('target 0', 'target 0'), 18)
label(635, 260, L('loss của G', 'loss for G'), 18)
label(398, 109, L('detach', 'detach'), 16, GOLD)
path('M635 273V306H154', OK)
go(154, 306, 154, 283, OK)
label(394, 334, L('gradient đi qua D, giữ nguyên weight của D',
                  'gradient through D, weights of D fixed'), 17, OK)
save('cv21c-training', 720, 354, body, L('Hai lượt cập nhật D và G.', 'Alternating D and G updates.'), 213)

# Absolute logit derivatives, not loss values.
body = []
label(212, 32, L('Độ lớn derivative theo logit', 'Magnitude of logit derivative'), 19)
go(66, 242, 66, 50)
go(66, 242, 418, 242)
for v in (0, .5, 1):
    x, y = 66+330*v, 242-180*v
    label(49, y+6, L(str(v), str(v)), 16, INK, 'end')
    label(x, 266, L(str(v), str(v)), 16)
    if v:
        line(66, y, 396, y, HAIR, 1)
        line(x, y, x, 242, HAIR, 1)
line(66, 242, 396, 62, BLUE, 3)
line(66, 62, 396, 242, RED, 3)
dot(231, 152, GOLD)
label(231, 294, L('t = D(G(z))', 't = D(G(z))'), 18)
label(559, 65, L('t = 0.01', 't = 0.01'), 20)
for y, name, val, col in [(117, L('Non-saturating', 'Non-saturating'), L('1 − t = 0.99', '1 − t = 0.99'), RED),
                           (202, L('Minimax', 'Minimax'), L('t = 0.01', 't = 0.01'), BLUE)]:
    line(454, y-6, 494, y-6, col, 3)
    label(510, y, name, 18, col, 'start')
    label(510, y+30, val, 18, col, 'start')
save('cv21d-gradient', 720, 314, body, L('Hai độ lớn t và 1 − t.', 'The two magnitudes t and 1 − t.'), 214)

body = []
rng = Random(215)
for cx, n, col in [(180, 8, BLUE), (540, 1, RED)]:
    label(cx, 33, L('Ảnh thật', 'Real data') if n == 8 else L('Mode collapse', 'Mode collapse'), 21, col)
    for i in range(8):
        x, y = cx+99*cos(i*tau/8), 165+99*sin(i*tau/8)
        body.append(f'<circle cx="{x}" cy="{y}" r="24" class="s" style="stroke:var(--mute);stroke-dasharray:4 6"/>')
        if i < n:
            for _ in range(64//n):
                dot(x+rng.gauss(0, 8), y+rng.gauss(0, 8), col, 3.1)
    label(cx, 318, L(f'{n}/8 cụm', f'{n}/8 clusters'), 18, col)
save('cv21e-modes', 720, 339, body, L('Tám cụm thật, G chỉ phủ một.', 'G covers one of eight real clusters.'), 215)

body = []
label(360, 31, L('DCGAN     G tăng kích thước ảnh', 'DCGAN     G increases spatial resolution'), 20)
label(62, 111, L('z (100)', 'z (100)'), 18, RED)
last = 100
for i, x in enumerate((161, 265, 377, 499, 636)):
    size, side = 4*2**i, 23+18*i
    go(last, 105, x-side/2-10, 105)
    for off in ([10, 5, 0] if i < 4 else [0]):
        box(x-side/2+off, 105-side/2-off, side, side, RED, 'var(--tile)')
    label(x, 181, L(f'{size}×{size}', f'{size}×{size}'), 16)
    last = x+side/2+17
line(32, 205, 688, 205, HAIR)
label(90, 236, L('cGAN', 'cGAN'), 20)
label(90, 285, L('z', 'z'), 19)
go(115, 279, 182, 279)
node(223, 279, 66, L('G', 'G'), RED)
go(264, 279, 315, 279)
seven(352, 279, True, RED)
go(387, 279, 448, 279)
node(491, 279, 66, L('D', 'D'), BLUE)
go(532, 279, 580, 279)
label(639, 285, L('điểm thật', 'real score'), 17)
label(352, 353, L('y = 7', 'y = 7'), 19, OK)
for x, start in [(223, 308), (491, 396)]:
    line(start, 347, x, 347, OK)
    go(x, 347, x, 308, OK)
save('cv21f-control', 720, 374, body, L('DCGAN tăng resolution. cGAN cho cả hai biết y.', 'DCGAN upsamples. Both cGAN networks see y.'), 216)

# Disjoint point masses and sampled interpolation.
body = []
for j, u in enumerate((2, 1, 2)):
    y = 68+112*j
    line(95, y, 625, y, HAIR)
    for t in (0, 1, 2):
        x = 144+216*t
        line(x, y-5, x, y+5)
        label(x, y+27, L(str(t), str(t)), 16)
    dot(144, y, BLUE, 7)
    dot(144+216*u, y, RED, 7)
    if j < 2:
        go(144+216*u-16, y, 161, y, GOLD)
        label(144+108*u, y-28, L(f'W1 = {u}', f'W1 = {u}'), 19, GOLD)
        label(144, y-23, L('thật', 'real'), 16, BLUE)
        label(144+216*u, y-23, L('giả', 'fake'), 16, RED)
        if j:
            label(548, y+5-25, L('JS vẫn là log 2', 'JS still equals log 2'), 17)
    else:
        line(154, y, 566, y, OK, 2, 'stroke-dasharray:5 5')
        dot(468, y, OK, 7)
        label(468, y-24, L('x̂ = 1.5', 'x̂ = 1.5'), 18, OK)
        label(182, y-24, L('WGAN-GP', 'WGAN-GP'), 18)
save('cv21g-transport', 720, 341, body, L('Dời mass và lấy mẫu ở giữa.', 'Transport and interpolation.'), 217)


def window(x, y, kind):
    box(x-34, y-31, 68, 62)
    for i in range(2):
        for j in range(2):
            fill = 'none' if not kind else ('#96c1d6', '#f5cc86')[(i+j+kind) % 2]
            box(x-28+31*i, y-25+27*j, 25, 22, INK, fill)


def scene(x, y, winter, offset):
    col = BLUE if winter else OK
    box(x-43, y-30, 86, 60, col)
    path(f'M{x-40} {y+21}q30 -12 80 -2', col, 1.6)
    tx = x+offset
    line(tx, y-3, tx, y+15, col)
    path(f'M{tx-16} {y+4}l16 -27 16 27Z', col, 2,
         'fill:#c8e3fa' if winter else 'fill:#88b88a')
    if winter:
        for dx, dy in [(-27, -15), (29, 0), (20, -20), (-29, 6)]:
            dot(x+dx, y+dy, BLUE, 2)
    else:
        dot(x-offset-3, y-15, GOLD, 6)


body = []
label(360, 31, L('Pix2Pix     có cặp', 'Pix2Pix     paired'), 20)
for i, (x, s) in enumerate([(115, L('edge map x', 'edge map x')),
                             (358, L('G(x)', 'G(x)')), (603, L('target y', 'target y'))]):
    window(x, 91, i)
    label(x, 145, s, 17)
go(162, 91, 311, 91, RED)
label(237, 78, L('G', 'G'), 18, RED)
line(404, 91, 557, 91, GOLD, 2, 'stroke-dasharray:6 5')
label(480, 78, L('so L1', 'L1 comparison'), 16, GOLD)
line(28, 167, 692, 167, HAIR)
label(360, 199, L('CycleGAN     không cần cặp', 'CycleGAN     unpaired'), 20)
for j, y in enumerate((251, 369)):
    offset = 16 if j else -16
    words = [L('x', 'x'), L('G(x)', 'G(x)'), L('F(G(x)) ≈ x', 'F(G(x)) ≈ x')] if j == 0 else [
        L('y', 'y'), L('F(y)', 'F(y)'), L('G(F(y)) ≈ y', 'G(F(y)) ≈ y')]
    for i, x in enumerate((115, 358, 603)):
        scene(x, y, (i+j) % 2, offset)
        label(x, y+53, words[i], 17)
        if i < 2:
            go(x+57, y, x+186, y)
            label(x+121, y-12, L('F', 'F') if (i+j) % 2 else L('G', 'G'), 18)
save('cv21h-translation', 720, 443, body, L('So với target hoặc đi về hai chiều.', 'Paired targets or two round trips.'), 218)

body = []
label(360, 28, L('StyleGAN     mapping network', 'StyleGAN     mapping network'), 20)
node(97, 75, 102, L('z (512)', 'z (512)'), RED)
go(158, 75, 246, 75)
node(360, 75, 210, L('8 layer', '8 layers'))
go(475, 75, 562, 75)
node(623, 75, 102, L('w (512)', 'w (512)'), RED)
line(623, 105, 623, 129, RED)
line(136, 129, 623, 129, RED)
for i, x in enumerate((136, 357, 578)):
    go(x, 129, x, 159, RED)
    node(x, 187, 145, L('affine map', 'affine map'), RED)
    go(x, 215, x, 249, RED)
    node(x, 278, 132, [L('4×4', '4×4'), L('8×8', '8×8'), L('1024×1024', '1024×1024')][i], BLUE)
    go(x, 343, x, 307, OK)
    label(x, 368, L('noise riêng', 'local noise'), 17, OK)
    if i < 2:
        go(x+76, 278, x+147, 278)
label(467, 261, L('…', '…'), 22)
label(136, 412, L('pose, hình dáng', 'pose, shape'), 17, BLUE)
label(578, 412, L('màu, texture', 'colour, texture'), 17, BLUE)
go(232, 406, 474, 406, BLUE)
save('cv21i-style', 720, 434, body, L('w điều khiển từng scale qua affine map.', 'Per-scale affine maps transform w.'), 219)

body = []
for j, x in enumerate((135, 585)):
    label(x, 34, L('Edge dọc', 'Vertical edge') if not j else L('Edge ngang', 'Horizontal edge'), 20)
    for r in range(2):
        for c in range(2):
            v = r if j else c
            a, b = x-66+66*c, 58+66*r
            box(a, b, 66, 66, INK, '#f9f9f9' if v else '#242424')
            colour = '#222' if v else '#fff'
            body.append(T(a+33, b+40, L(str(v), str(v)), 20, style=f'fill:{colour};stroke:none'))
    go(x+(1-2*j)*78, 124, 360-(1-2*j)*55, 124, GOLD)
box(318, 82, 84, 84, INK, '#818181')
body.append(T(360, 131, L('0.5', '0.5'), 20, style='fill:#fff;stroke:none'))
label(360, 56, L('mean', 'mean'), 18)
label(360, 228, L('(0 + 0 + 1 + 1) / 4 = 0.5', '(0 + 0 + 1 + 1) / 4 = 0.5'), 19)
save('cv21j-detail', 720, 251, body, L('Hai hướng edge, cùng mean.', 'Two edge directions, one mean.'), 220)

body = []
for j, (points, col) in enumerate([([0, 1, 5, 6], BLUE), ([0, 1], RED)]):
    y = 86+j*132
    label(360, y-48, L('Vùng thật', 'Real region') if not j else L('Vùng giả', 'Generated region'), 20, col)
    for t in points:
        x = 156+68*t
        box(x-68, y-20, 136, 40, col, f'color-mix(in srgb,{col} 12%,transparent)')
    line(62, y, 658, y, INK, 1.3)
    for t in range(-1, 8):
        x = 156+68*t
        line(x, y-4, x, y+4)
        if t in points:
            dot(x, y, col, 7)
        label(x, y+43, L(str(t), str(t)), 16)
for t in (0, 1, 5, 6):
    x = 156+68*t
    line(x, 143, x, 190, HAIR, 1.4, 'stroke-dasharray:5 6')
label(190, 311, L('precision = 2/2', 'precision = 2/2'), 19, RED)
label(530, 311, L('recall = 2/4', 'recall = 2/4'), 19, BLUE)
save('cv21k-coverage', 720, 334, body, L('Mỗi khoảng có bán kính 1.', 'All neighbourhoods have radius 1.'), 221)

body = []
label(173, 36, L('10 thật', '10 real'), 20, BLUE)
label(411, 36, L('10 giả', '10 fake'), 20, RED)
label(615, 36, L('D*', 'D*'), 20)
for j, (a, b) in enumerate([(6, 2), (4, 8)]):
    y = 100+j*110
    label(38, y+6, L('AB'[j], 'AB'[j]), 22)
    for x, count, col in [(173, a, BLUE), (411, b, RED)]:
        for i in range(count):
            dot(x+24*(i-(count-1)/2), y, col, 8)
    go(523, y, 551, y)
    label(625, y+7, L(f'{a} / {a+b} = {a/(a+b):.2f}', f'{a} / {a+b} = {a/(a+b):.2f}')
          if not j else L('4 / 12 = 1/3', '4 / 12 = 1/3'), 18, OK)
line(30, 154, 690, 154, HAIR)
label(360, 273, L('Trong cùng hàng, đếm số thật rồi chia cho tổng số ảnh.',
                  'Within each row divide the real count by the row total.'), 18)
save('cv21l-example', 720, 296, body, L('A có 6 thật, 2 giả. B có 4 thật, 8 giả.', 'A has 6 real and 2 fake. B has 4 real and 8 fake.'), 222)

