"""Part 8, neural networks and CNNs. Run once per LANG_FIG from the site root."""
import math
from hdr import BLUE, GOLD, L, OK, RED, T, arrow, save

INK = 'var(--art)'
FAINT = 'var(--hair)'
PALE, SKY, SUN, ROSE, MINT = '#edf0f3', '#bcdff6', '#ffe09b', '#fcbeb6', '#b5ead9'
body = []


def label(x, y, vi, en=None, size=18, color=None):
    style = f'fill:{color}' if color else ''
    text = L(vi, en if en is not None else vi)
    # Some fallback fonts don't contain subscript digits.
    for sub, digit in zip('₁₂', '12'):
        text = text.replace(sub, f'<tspan dy="4" font-size="75%">{digit}</tspan>'
                                 '<tspan dy="-4">&#8203;</tspan>')
    body.append(T(x, y, text, size, 'hd', style=style))


def path(points, col=INK, width=2, shade=False):
    d = 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in points)
    style = f'stroke:{col};stroke-width:{width}'
    if shade:
        d += 'Z'
        style = f'fill:{col};fill-opacity:0.15;stroke:none'
    body.append(f'<path class="s" style="{style}" d="{d}"/>')


def go(x, y, u, v, col=BLUE):
    body.append(arrow(x, y, u, v, f'stroke:{col};stroke-width:2', 8))


def rect(x, y, w, h, col=INK, fill='none', width=1.5):
    body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" '
                f'class="s" style="fill:{fill};stroke:{col};stroke-width:{width}"/>')


def dot(x, y, col, r=5, hollow=False):
    fill = 'var(--tile)' if hollow else col
    body.append(f'<circle cx="{x}" cy="{y}" r="{r}" class="s" '
                f'style="stroke:{col};stroke-width:2;fill:{fill}"/>')


def grid(cx, top, data, s=36, colors=None, size=17):
    x0 = cx - len(data[0])*s/2
    for i, row in enumerate(data):
        for j, value in enumerate(row):
            x, y = x0+j*s, top+i*s
            fill = colors(i, j) if colors else PALE
            rect(x, y, s, s, '#596574', fill, 1)
            text = str(value).replace('-', '−')
            body.append(T(x+s/2, y+s/2+size*.33, L(text, text), size,
                          style='fill:#152237;stroke:none'))


def box(x, y, w, vi, en=None, col=BLUE, size=18):
    rect(x-w/2, y-21, w, 42, col, width=2)
    label(x, y+6, vi, en, size, col)


def finish(name, height, vi, en):
    save('cv18'+name, 720, height, body, L(vi, en), 180+ord(name[0]))
    body.clear()


# Binary data, unit axes and half spaces in feature coordinates.
def binary_plot(cx, regions, lines, points, axes, lo=-.25, scale=100, y0=180):
    mid = (lo+1.25)/2

    def xy(p):
        return cx+scale*(p[0]-mid), y0-scale*p[1]

    for region in regions:
        path(list(map(xy, region)), BLUE, shade=True)
    path([xy((lo, 0)), xy((1.36, 0))], INK, 1)
    path([xy((0, lo)), xy((0, 1.36))], INK, 1)
    for a, b in lines:
        path([xy(a), xy(b)], BLUE, 2.5)
    for a, b, t in points:
        x, y = xy((a, b))
        dot(x, y, '#136350' if t else '#a13734', 12)
        body.append(T(x, y+5, L(str(t), str(t)), 16, style='fill:white;stroke:none'))
    label(xy((1.36, 0))[0]+17, y0-8, axes[0], size=16)
    if scale == 100:
        label(xy((0, 0))[0]-32, y0-scale*1.32, axes[1], size=16)
    else:
        label(xy((0, 0))[0]+17, y0-scale*1.16, axes[1], size=16)


data = [(0, 0, 0), (1, 0, 1), (0, 1, 1), (1, 1, 1)]
for i, (title, polygon) in enumerate([
    ('x₁ &gt; 0.5', [(.5, -.75), (.5, 1.25), (1.25, 1.25), (1.25, -.75)]),
    ('x₁ + x₂ &gt; −0.5', [(-.75, .25), (.25, -.75), (1.25, -.75), (1.25, 1.25), (-.75, 1.25)]),
    ('x₁ + x₂ &gt; 0.5', [(-.75, 1.25), (1.25, -.75), (1.25, 1.25)])]):
    cx = 115+238*i
    label(cx, 28, title, color=BLUE)
    binary_plot(cx, [polygon], [polygon[:2]], data, ('x₁', 'x₂'), -.75, 76, 142)
    label(cx, 239, ['Sai tại (0,1)', 'Sai tại (0,0)', 'Đúng cả 4'][i],
          ['Error at (0,1)', 'Error at (0,0)', 'All 4 correct'][i], 17)
finish('a-perceptron', 261, 'Ba lần sửa cuối khi học OR, vùng xanh có output 1.',
       'Last three corrections for OR, shaded region gives output 1.')

# Two copies of the graph keep the opposite arrow directions separate.
for back in (False, True):
    y = 88 if not back else 244
    col = RED if back else BLUE
    label(355, y-59, 'Backward' if back else 'Forward', color=col)
    for x, dy, name, value in [(78, -28, 'x', '−2'), (78, 28, 'y', '5'),
                               (365, 48, 'z', '−4'), (355, 0, 'q', '3'), (625, 0, 'f', '−12')]:
        g = {'x': '−4', 'y': '−4', 'z': '3', 'q': '−4', 'f': '1'}[name]
        label(x, y+dy+6, f'∂f/∂{name} = {g}' if back else f'{name} = {value}', size=17, color=col)
    box(222, y, 48, '+', col=col, size=24)
    box(486, y, 48, '×', col=col, size=24)
    for x, dy, u, dv in [(135, -28, 190, -5), (135, 28, 190, 5), (254, 0, 295, 0),
                         (412, 0, 455, 0), (424, 48, 472, 27), (519, 0, 570, 0)]:
        if back:
            x, dy, u, dv = u, dv, x, dy
        go(x, y+dy, u, y+dv, col)
path([(40, 164), (680, 164)], FAINT, 1)
finish('b-gates', 319, 'Cộng rồi nhân được −12. Gradient theo x, y, z là −4, −4, 3.',
       'Add and multiply to obtain −12. Gradients for x, y and z are −4, −4, 3.')

label(164, 27, 'Input')
band = [(-.25, .75), (.75, -.25), (1.25, .25), (.25, 1.25)]
binary_plot(164, [band], [band[:2], band[2:]], data[:3]+[(1, 1, 0)], ('x₁', 'x₂'))
go(294, 127, 422, 127)
label(358, 106, 'Hidden layer', size=17)
label(541, 27, 'Hidden features')
triangle = [(.25, -.25), (1.25, .75), (1.25, -.25)]
binary_plot(541, [triangle], [triangle[:2]], [(0, 0, 0), (1, 0, 1), (1, 1, 0)], ('o₁', 'o₂'))
label(164, 240, '0.5 &lt; x₁ + x₂ &lt; 1.5', color=BLUE)
label(541, 240, 'o₁ − o₂ &gt; 0.5', color=BLUE)
label(360, 275, '(1,0) và (0,1) cùng thành (1,0)', 'Both (1,0) and (0,1) map to (1,0)', 17)
finish('c-xor', 295, 'Hidden layer đưa hai điểm dương của XOR về cùng một điểm.',
       'The hidden layer maps both XOR positives to one point.')

# Forward and backward passes through the 3–2–2 network.
def sigmoid(x):
    return 1/(1+math.exp(-x))


h1, h2 = sigmoid(7), sigmoid(-5)
o1, o2 = sigmoid(1.1*h1+.1*h2), sigmoid(3.1*h1+1.17*h2)
d1, d2 = (1-o1)**2*o1, -o2**2*(1-o2)
a, b = 1.1*d1, 3.1*d2
label(360, 27, 'Forward', color=BLUE)
for y, i, h, o in [(68, '₁', h1, o1), (137, '₂', h2, o2)]:
    box(338, y, 152, f'H{i}   {h:.6f}')
    box(605, y, 162, f'O{i}   {o:.6f}')
    go(193, 102, 254, y)
    for target in (68, 137):
        go(422, y, 516, target)
box(106, 102, 154, 'x = (10, 30, 20)')
path([(24, 185), (696, 185)], FAINT, 1)
label(360, 217, 'Backward qua H₁', 'Backward through H₁', color=RED)
for y, name, term in [(263, '1.1 × δO₁', a), (335, '3.1 × δO₂', b)]:
    box(599, y, 175, f'{term:+.8f}'.replace('-', '−'), col=RED)
    label(443, y+16 if y == 335 else y-10, name, size=16)
    go(503, y, 368, 299, RED)
box(333, 299, 52, '+', col=RED, size=23)
label(204, 279, f'{a+b:.8f}'.replace('-', '−'), size=17)
go(299, 299, 123, 299, RED)
box(69, 299, 88, '× σ′(7)', col=RED)
label(189, 361, f'δH₁ ≈ {h1*(1-h1)*(a+b):.8f}'.replace('-', '−'), color=RED)
finish('d-backprop', 389, 'Cộng hai nhánh về H₁ rồi nhân với sigmoid derivative tại 7.',
       'Sum the two branches to H₁ and multiply by the sigmoid derivative at 7.')

# Each panel uses u in [-4,4]. ReLU needs a larger vertical range.
for k, name in enumerate(['Step', 'Sigmoid', 'Tanh', 'ReLU']):
    x = 94+177*k
    label(x, 27, name, size=19)
    for derivative in (False, True):
        y = 130 if not derivative else 314
        col = RED if derivative else BLUE
        scale = 17 if k == 3 and not derivative else 64
        path([(x-72, y), (x+72, y)], FAINT, 1.5)
        path([(x, y-79), (x, y+(71 if k == 2 and not derivative else 19))], FAINT, 1.5)
        tick = 4 if scale == 17 else 1
        label(x-65, y-77, str(tick), size=14)
        path([(x-69, y-tick*scale), (x+69, y-tick*scale)], FAINT, 1)
        for u in [-4, 4]:
            label(x+16*u, y+21, str(u).replace('-', '−'), size=14)
        if k == 0 or (k == 3 and derivative):
            jump = int(k == 3 or not derivative)
            path([(x-68, y), (x-4, y)], col, 2.6)
            path([(x+4, y-64*jump), (x+68, y-64*jump)], col, 2.6)
            # Step is 0 at u = 0 (output 1 only for net > 0). Derivatives are undefined there.
            dot(x, y, col, 4, derivative or k == 3)
            if jump:
                dot(x, y-64, col, 4, True)
        else:
            points = []
            for n in range(-32, 33):
                u = n/8
                v = [0, sigmoid(u), math.tanh(u), max(0, u)][k]
                if derivative:
                    v = v*(1-v) if k == 1 else 1-v**2
                points.append((x+16*u, y-scale*v))
            path(points, col, 2.5)
label(360, 382, 'Trên: f(u), dưới: f′(u), trục ngang: u = net',
      'Top: f(u), bottom: f′(u), horizontal axis: u = net', 17)
finish('e-activations', 403, 'Step, sigmoid, tanh, ReLU và derivative tương ứng.',
       'Step, sigmoid, tanh, ReLU and their derivatives.')

# Move a fixed learned filter, here chosen as a horizontal difference.
image = [[1, 1, 4, 2], [1, 2, 5, 1], [0, 1, 3, 0]]
kernel = [[-1, 0, 1]]*3
response = [sum(row[j+2]-row[j] for row in image) for j in (0, 1)]
for j, cx in enumerate((132, 585)):
    label(cx, 29, f'Lần {j+1}', f'Step {j+1}')
    grid(cx, 55, image, 48, lambda r, c: SKY if j <= c < j+3 else PALE)
    rect(cx-96+j*48, 55, 144, 144, BLUE, width=3)
    label(cx, 233, f'net = {response[j]}'.replace('-', '−'), color=BLUE)
grid(360, 68, kernel, 40, lambda r, c: [ROSE, PALE, MINT][c])
label(360, 29, 'Filter', color=GOLD)
label(360, 233, 'b = 0')
go(291, 127, 239, 127, GOLD)
go(429, 127, 479, 127, GOLD)
label(360, 276, 'ReLU:  [10, −1]  →  [10, 0]', color=OK)
finish('f-slide', 296, 'Filter trượt sang phải một cột. Hai response là 10 và −1.',
       'The filter moves one column right. The responses are 10 and −1.')

# Three independent placements show the overlap with stride two.
label(359, 29, 'W = 6,  F = 3,  P = 1,  S = 2')
for n in range(8):
    label(195+52*n, 68, str(n), size=16)
for i in range(3):
    top = 84+i*73
    label(87, top+32, f'Lần {i+1}', f'Step {i+1}')
    grid(377, top, [[0, 'a', 'b', 'c', 'd', 'e', 'f', 0]], 52,
         lambda r, c: SUN if c in (0, 7) else SKY if 2*i <= c <= 2*i+2 else PALE)
    rect(169+104*i, top, 156, 52, BLUE, width=3)
    label(647, top+32, f'x = {i*2}', color=BLUE)
label(360, 321, 'Ô vàng là padding. Khung xanh rộng 3 ô.',
      'Gold cells are padding. Each blue window spans 3 cells.', 17)
finish('g-stride', 343, 'Ba cửa sổ bắt đầu ở 0, 2, 4 trên hàng đã padding.',
       'Three windows start at 0, 2 and 4 in the padded row.')

label(101, 30, 'Pixel RGB')
label(360, 30, 'Filter 1 × 1')
label(611, 30, 'Output')
grid(101, 62, [[2], [3], [4]], 54, lambda r, c: [ROSE, MINT, SKY][r], 20)
for i, (f, bias) in enumerate([([1, 0, -1], 1), ([0, 2, 0], 0)]):
    y = 85+i*110
    value = bias + sum(a*b for a, b in zip(f, (2, 3, 4)))
    go(144, 143, 263, y)
    grid(360, y-24, [f], 48, lambda r, c: [ROSE, MINT, SKY][c], 19)
    label(360, y+49, f'b = {bias}', size=17)
    go(452, y, 560, y)
    grid(611, y-25, [[value]], 50, lambda r, c: SUN, 20)
label(360, 291, '3 input channel, 2 filter, 2 output channel',
      '3 input channels, 2 filters, 2 output channels', 18, BLUE)
finish('h-channels', 315, 'Hai filter đọc cùng pixel RGB. Mỗi filter trả về một số.',
       'Two filters read the same RGB pixel. Each returns one number.')

pool_input = [[1, 3, 2, 0], [4, 2, 1, 5], [0, 2, 8, 1], [3, 1, 2, 1]]
colors = [SKY, SUN, MINT, ROSE]


def pooled(fn):
    return [[fn([pool_input[r+i][c+j] for i in (0, 1) for j in (0, 1)])
             for c in (0, 2)] for r in (0, 2)]


maxima = pooled(max)
means = pooled(lambda q: f'{sum(q)/4:g}')
label(132, 31, 'Input')
grid(132, 65, pool_input, 49, lambda r, c: colors[2*(r//2)+c//2], 20)
for i, row in enumerate(pool_input):
    for j, v in enumerate(row):
        if v == maxima[i//2][j//2]:
            rect(39+j*49, 70+i*49, 39, 39, '#174878', width=2.6)
for cx, title, values in [(389, 'Max', maxima), (599, 'Average', means)]:
    label(cx, 31, title)
    grid(cx, 104, values, 59, lambda r, c: colors[2*r+c], 20)
go(245, 162, 315, 162)
label(162, 300, 'Backward ở vùng xanh', 'Backward in blue', color=BLUE)
label(162, 329, 'Gradient đến = 6', 'Incoming gradient = 6', 17)
grid(389, 269, [[0, 0], [6, 0]], 44, lambda r, c: SKY)
grid(599, 269, [[1.5, 1.5], [1.5, 1.5]], 44, lambda r, c: SKY)
finish('i-pool', 380, 'Bốn vùng pooling. Khung đậm đánh dấu ô lớn nhất mỗi vùng.',
       'Four pooling regions. Dark frames mark the maximum of each region.')

# Connect every window to its output so the 1D support can be traced.
levels = [('Input', 8, 1, 1), ('CONV 3', 6, 3, 1),
          ('POOL 2', 3, 4, 2), ('CONV 3', 1, 8, 2)]
for index, (title, count, rf, jump) in enumerate(levels):
    y = 56+91*index
    label(79, y+6, title, size=17)
    label(625, y+6, f'r = {rf},  j = {jump}', size=17)
    centers = [342+48*jump*(i-(count-1)/2) for i in range(count)]
    for i, x in enumerate(centers):
        if index:
            f, stride = [(3, 1), (2, 2), (3, 1)][index-1]
            for source in prev[i*stride:i*stride+f]:
                path([(source, y-71), (x, y-20)], BLUE if i % 2 == 0 else GOLD, 1.45)
        grid(x, y-19, [[i]], 38, lambda r, c: [PALE, SKY, SUN, MINT][index])
    prev = centers
label(350, 390, '1 ô cuối nhìn đủ 8 pixel đầu', 'The last cell sees all 8 input pixels', color=OK)
finish('j-field', 410, 'Từ tám pixel tới một ô qua hai convolution và một pooling.',
       'From eight pixels to one cell through two convolutions and a pooling layer.')

# True-scale widths in input pixels. Width of a feature map is a separate count.
label(92, 27, 'Layer')
label(208, 27, 'W')
label(422, 27, 'Receptive field (px)')
label(661, 27, 'Jump')
r = j = 1
w = 227
for i, (name, f, s, p) in enumerate([
        ('Input', 1, 1, 0), ('CONV1', 11, 4, 0), ('POOL1', 3, 2, 0),
        ('CONV2', 5, 1, 2), ('POOL2', 3, 2, 0), ('CONV3', 3, 1, 1),
        ('CONV4', 3, 1, 1), ('CONV5', 3, 1, 1), ('POOL3', 3, 2, 0)]):
    w = (w-f+2*p)//s+1
    r, j = r+(f-1)*j, j*s
    y = 65+39*i
    label(92, y+5, name, size=17)
    label(208, y+5, str(w), color=BLUE)
    label(661, y+5, str(j))
    path([(273, y), (273+1.4*r, y)], GOLD if 'POOL' in name else OK, 8)
    label(273+1.4*r+31, y+6, str(r), size=17)
finish('k-alexnet', 407, 'AlexNet. W giảm từ 227 còn 6, receptive field tăng từ 1 tới 195.',
       'AlexNet. Width falls from 227 to 6 as receptive field grows from 1 to 195.')

exam = [[1, 2, 0, 1], [0, 3, 1, 2], [2, 0, 7, 0], [1, 2, 0, 3]]
net = [[exam[i][j]-exam[i+1][j+1]+1 for j in range(3)] for i in range(3)]
relu = [[max(0, x) for x in row] for row in net]
for cx, title, values, size in [(102, 'X', exam, 39), (310, 'CONV', net, 40),
                                (503, 'ReLU', relu, 40), (653, 'Max', [[max(map(max, relu))]], 54)]:
    label(cx, 32, title)
    grid(cx, 140-len(values)*size/2, values, size,
         lambda i, j: SUN if min(i, j) >= (0 if cx == 653 else 2) else PALE)
for u, v in [(190, 240), (380, 433), (572, 617)]:
    go(u, 140, v, 140)
label(112, 260, '7 − 3 + 1 = 5', color=GOLD)
for x in (350, 543, 653):
    path([(x, 210), (x, 241)], RED, 1.5)
go(653, 241, 543, 241, RED)
go(543, 241, 350, 241, RED)
label(502, 281, 'Backward:  ∂E/∂h = −0.0625', color=RED)
finish('l-exam', 307, 'Patch dưới phải cho 5. Max pooling gửi gradient về ô này.',
       'The lower right patch gives 5. Max pooling sends the gradient back to this cell.')

# Gradient flow through three types of gate in f = 2(xy + max(z, w)).
label(200, 27, 'Forward: giá trị', 'Forward: values', color=BLUE)
label(510, 27, 'Backward: gradient', color=RED)
for name, value, grad, y in [('x', '3', '−8', 70), ('y', '−4', '6', 130),
                             ('z', '2', '2', 210), ('w', '−1', '0', 270)]:
    label(58, y-4, f'{name} = {value}', color=BLUE)
    label(58, y+17, grad, color=RED)
for x, y, w, name, value, grad in [(230, 100, 48, '×', '−12', '2'), (230, 240, 68, 'max', '2', '2'),
                                   (400, 170, 48, '+', '−10', '2'), (540, 170, 60, '× 2', '−20', '1')]:
    box(x, y, w, name, col=INK, size=20)
    label(x, y-31, value, color=BLUE)
    label(x, y+45, grad, color=RED)
for a, b, c, d in [(100, 72, 203, 93), (100, 128, 203, 107), (100, 212, 193, 233),
                   (100, 268, 193, 247), (257, 108, 373, 162), (267, 232, 373, 178),
                   (427, 170, 507, 170), (573, 170, 628, 170)]:
    go(a, b, c, d, INK)
label(672, 166, 'f = −20', color=BLUE)
label(672, 187, '1', color=RED)
label(360, 318, 'add chép gradient, mul nhân với nhánh kia, max chỉ gửi về bên lớn hơn',
      'add copies the gradient, mul multiplies by the other input, max routes to the larger input', 16)
finish('m-flow', 338, 'Ví dụ f = 2(xy + max(z, w)). Gradient theo x, y, z, w là −8, 6, 2, 0.',
       'Example f = 2(xy + max(z, w)). Gradients for x, y, z, w are −8, 6, 2, 0.')

# A small CNN: three blocks of CONV, CONV, POOL and one FC layer.
stages = [('Input', 32, 3, PALE), ('CONV', 32, 16, SKY), ('CONV', 32, 16, SKY), ('POOL', 16, 16, SUN),
          ('CONV', 16, 32, SKY), ('CONV', 16, 32, SKY), ('POOL', 8, 32, SUN),
          ('CONV', 8, 64, SKY), ('CONV', 8, 64, SKY), ('POOL', 4, 64, SUN)]
for i, (name, size, depth, fill) in enumerate(stages):
    x = 44+61*i
    w = {3: 10, 16: 18, 32: 26, 64: 34}[depth]
    label(x, 30, name, size=15, color=GOLD if name == 'POOL' else None)
    rect(x-w/2, 125-2*size, w, 4*size, '#596574', fill, 1.2)
    label(x, 215, f'{size} × {size}', size=14)
    label(x, 234, f'× {depth}', size=14)
    if i:
        go(x-38, 125, x-23, 125, INK)
x = 44+61*10+16
label(x, 30, 'FC', size=15, color=OK)
go(x-48, 125, x-28, 125, INK)
grid(x, 75, [['2.1'], ['0.3'], ['−1'], ['0.5'], ['−2']], 20, lambda r, c: MINT, 11)
label(x, 215, '5 scores', size=14)
label(360, 268, 'Mỗi CONV kèm ReLU. POOL giảm một nửa chiều rộng và chiều cao.',
      'Each CONV includes ReLU. POOL halves width and height.', 16)
label(360, 292, 'Chiều rộng hình chữ nhật tăng theo số channel.',
      'Rectangle width grows with the channel count.', 16)
finish('n-pipeline', 312, 'Một CNN nhỏ: ba block CONV, CONV, POOL rồi một FC layer cho 5 score.',
       'A small CNN: three CONV, CONV, POOL blocks and one FC layer giving 5 scores.')
