"""CV 9. Run once per language, with PYTHONUTF8=1."""
from hdr import BLUE, GOLD, OK, RED, L, T, arrow, save

INK = 'var(--art)'
MUTE = 'var(--mute)'
HAIR = 'var(--hair)'


def label(x, y, vi, en=None, color=None, size=18, anchor='middle', solid=False):
    style = f'fill:{color}' if color else ''
    if solid:
        style += ';stroke:none'
    out.append(T(x, y, L(vi, vi if en is None else en), size,
                 'hd mu' if color == MUTE else 'hd', anchor, style))


def line(d, color=INK, weight=1.6, dash=False):
    extra = ';stroke-dasharray:6 5' if dash else ''
    out.append(f'<path class="s" d="{d}" style="stroke:{color};stroke-width:{weight}{extra}"/>')


def box(x, y, w, h, color=INK, fill='none', weight=1.6, dash=False):
    extra = ';stroke-dasharray:6 5' if dash else ''
    out.append(f'<rect class="s" x="{x}" y="{y}" width="{w}" height="{h}" '
               f'style="fill:{fill};stroke:{color};stroke-width:{weight}{extra}"/>')


def tint(color, strength=17):
    return f'color-mix(in srgb,{color} {strength}%,transparent)'


def dot(x, y, color=RED, r=5):
    out.append(f'<circle cx="{x}" cy="{y}" r="{r}" class="s" style="fill:{color};stroke:none"/>')


def link(x, y, u, v, color=MUTE):
    out.append(arrow(x, y, u, v, f'stroke:{color};stroke-width:1.8', 8))


def grid(x, y, n, m, step, color=HAIR):
    box(x, y, n*step, m*step, MUTE)
    for i in range(1, n):
        line(f'M{x+i*step} {y}v{m*step}', color, 1)
    for j in range(1, m):
        line(f'M{x} {y+j*step}h{n*step}', color, 1)


def finish(name, h, vi, en):
    save('cv19'+name, 720, h, out, L(vi, en), 190 + ord(name[0])-97)
    out.clear()


out = []
# One score per crop, in row-major order.
scores = ['0.5', '0.75', '0.6', '0.8']
for i, score in enumerate(scores):
    x, y = 20 + 121*i, 48
    c, r = i % 2, i // 2
    grid(x, y, 6, 6, 16)
    color = OK if i == 3 else BLUE
    box(x+c*32, y+r*32, 64, 64, color, tint(color), 2.5)
    label(x+48, 30, f'({2*c}, {2*r})', color=MUTE)
    label(x+48, 174, score, color=color)
    u, v = 564+65*c, 50+46*r
    box(u, v, 65, 46, color, tint(color))
    label(u+32, v+29, score, color=color, solid=True)
link(497, 96, 548, 96)
label(629, 174, 'score map')
finish('a-windows', 197, 'Bốn cửa sổ 4 × 4 trên ảnh 6 × 6, stride 2.',
       'Four 4 × 4 windows on a 6 × 6 image, stride 2.')

# Keep intermediate proposals.
for k, names in enumerate([('A', 'B', 'C'), ('AB', 'C'), ('ABC',)]):
    x = 26+240*k
    label(x+94, 29, ['Superpixel', 'A + B', 'AB + C'][k])
    box(x, 48, 186, 124, MUTE)
    for j in range(1, 6):
        line(f'M{x+31*j} 172v-8', MUTE, 1.2)
    for j in range(1, 4):
        line(f'M{x} {48+31*j}h8', MUTE, 1.2)
    u = x
    for name in names:
        w = 62*len(name)
        color = {'A': BLUE, 'B': OK, 'C': GOLD, 'AB': BLUE, 'ABC': RED}[name]
        box(u, 48, w, 62, color, tint(color), 2.5)
        label(u+w/2, 86, name, color=color, solid=True)
        u += w
    label(x+93, 148, 'background', color=MUTE)
    if k < 2:
        link(x+197, 80, x+230, 80)
finish('b-search', 195, 'Selective Search ghép hai vùng kề nhau mỗi lần.',
       'Selective Search merges neighbouring regions one pair at a time.')

# Two paths from the same street scene.
def scene(x, y):
    box(x, y, 116, 84, MUTE)
    out.append(f'<g transform="translate({x} {y})">')
    line('M12 58V42L26 37L36 22H70L85 36L101 41V58H12Z', BLUE, 2)
    line('M32 37H78L67 26H40ZM54 26V37', BLUE)
    dot(32, 59, INK, 7)
    dot(82, 59, INK, 7)
    box(6, 14, 101, 58, OK, 'none', 2)
    box(19, 8, 93, 60, RED, 'none', 1.5, True)
    out.append('</g>')


def node(x, y, w, name, color):
    box(x, y-18, w, 36, color, tint(color, 9))
    label(x+w/2, y+6, name, color=color, size=17, solid=True)


for k, y in enumerate([93, 266]):
    label(24, y-58, ['R-CNN', 'SPPNet'][k], color=BLUE, anchor='start', size=21)
    scene(25, y-42)
    link(152, y, 193, y)
    if k == 0:
        label(380, y-58, 'CNN riêng cho từng RoI', 'One CNN pass per RoI')
        for dy, color in [(-24, OK), (24, RED)]:
            node(205, y+dy, 86, 'warp', color)
            link(302, y+dy, 342, y+dy)
            node(354, y+dy, 82, 'CNN', BLUE)
            link(448, y+dy, 545, y+dy)
    else:
        label(380, y-58, 'Chung feature map', 'Shared feature map')
        node(205, y, 86, 'CNN', BLUE)
        link(302, y, 329, y)
        grid(341, y-36, 6, 4, 18)
        box(347, y-19, 87, 48, OK, tint(OK), 2)
        box(359, y-29, 84, 46, RED, 'none', 1.5, True)
        for dy, color in [(-24, OK), (24, RED)]:
            link(456, y+dy, 484, y+dy)
            node(492, y+dy, 57, 'SPP', color)
            link(554, y+dy, 576, y+dy)
    for dy, color in [(-24, OK), (24, RED)]:
        node(586 if k else 558, y+dy, 107 if k else 135,
             'FC → SVM' if k else 'SVM', color)
line('M25 178H695', HAIR, 1.2)
finish('c-regions', 334, 'Nhánh classification của hai RoI trước và sau khi dùng chung convolution.',
       'Classification of two RoIs with separate and shared convolution.')

# A numeric, two-level spatial pyramid.
values = [[1, 6, 2, 4], [3, 2, 8, 1], [5, 9, 3, 7], [4, 1, 6, 2]]
colors = [BLUE, GOLD, OK, RED]
maxima = [max(values[r+i][c+j] for i in range(2) for j in range(2))
          for r in (0, 2) for c in (0, 2)]


def pixel(x, y, side, value, color, winner=True):
    box(x, y, side, side, color, '#f7e6ae' if winner else '#edf1f5', 2 if winner else 1)
    label(x+side/2, y+side/2+7, str(value), color='#202537', size=21, solid=True)


label(125, 30, 'Một channel 4 × 4', 'One 4 × 4 channel')
for r, row in enumerate(values):
    for c, v in enumerate(row):
        i = r//2*2+c//2
        pixel(29+48*c, 52+48*r, 48, v, colors[i], v == maxima[i])
for i, color in enumerate(colors):
    box(29+i%2*96, 52+i//2*96, 96, 96, color, weight=2.6)
link(240, 110, 347, 73)
link(240, 175, 319, 205)
label(391, 29, '1 × 1')
pixel(367, 46, 48, max(maxima), INK)
label(391, 132, '2 × 2')
for i, v in enumerate(maxima):
    pixel(343+48*(i%2), 153+48*(i//2), 48, v, colors[i])
link(451, 75, 527, 128)
link(451, 204, 527, 158)
label(612, 110, 'Ghép lại', 'Concatenate', MUTE)
label(612, 151, '(9, 6, 8, 9, 7)', size=22)
label(612, 191, '5 số / channel', '5 values / channel', BLUE)
finish('d-pooling', 271, 'SPP lấy max ở hai mức, được 5 số mỗi channel.',
       'SPP takes maxima at two levels for five values per channel.')

# Two copies of exactly the same boxes, at 5 drawing units per pixel.
for k in range(2):
    x, y = 57+360*k, 89
    label(x+125, 29, ['Intersection = 600', 'Union = 1800'][k], color=OK, size=20)
    if k:
        box(x, y, 200, 50, 'none', tint(OK, 30))
        box(x, y+50, 250, 100, 'none', tint(OK, 30))
        box(x+50, y+150, 200, 50, 'none', tint(OK, 30))
    else:
        box(x+50, y+50, 150, 100, 'none', tint(OK, 30))
        label(x+125, y+106, '30 × 20', color=OK, size=19, solid=True)
    box(x, y, 200, 150, BLUE, weight=2.6)
    box(x+50, y+50, 200, 150, RED, weight=2.6)
    label(x, y-12, 'A (10, 10)', color=BLUE, anchor='start', size=16)
    label(x+250, y+226, 'B (60, 50)', color=RED, anchor='end', size=16)
    dot(x, y, BLUE, 4)
    dot(x+250, y+200, RED, 4)
finish('e-iou', 336, 'Intersection 600, union 1800, IoU bằng 1/3.',
       'Intersection 600, union 1800, IoU equals 1/3.')

# Cell coordinates and zoomed local offsets.
x, y, side = 53, 53, 40
grid(x, y, 7, 7, side, MUTE)
for i in range(7):
    label(x+side*i+20, 36, str(i), color=BLUE if i == 3 else MUTE, size=16)
    label(29, y+side*i+26, str(i), color=BLUE if i == 2 else MUTE, size=16)
u, v = x+3*side, y+2*side
box(u, v, side, side, BLUE, tint(BLUE, 25), 2.5)
box(x+152*side/64, y+148*side/64, 112*side/64, 56*side/64, RED, weight=2.6)
dot(u+10, v+30)
label(193, 364, '448 × 448')
link(356, 178, 412, 178, BLUE)
label(554, 31, 'Cột 3, hàng 2', 'Column 3, row 2', BLUE, 20)
box(445, 73, 224, 224, BLUE, tint(BLUE, 9), 2.3)
line('M501 73V241H445', RED, 1.7, True)
dot(501, 241)
label(473, 62, '16 px', color=RED, size=16)
label(587, 164, '48 px', color=RED)
link(554, 156, 512, 156, RED)
label(574, 270, '(208, 176)', color=RED, solid=True)
label(557, 334, '64 × 64')
label(557, 364, 'x = 0.25, y = 0.75', color=BLUE)
finish('f-grid', 385, 'Cell cột 3 hàng 2 chứa tâm, box vượt ra ngoài cell.',
       'Column 3, row 2 holds the centre. The box extends beyond the cell.')

# NMS. Each horizontal bar is the x interval of a box of the same height.
lefts = [0, 2, 4, 20, 21]
scores = [0.95, 0.90, 0.85, 0.80, 0.70]
label(32, 30, 'Box', color=MUTE, anchor='start')
label(138, 30, 'Score', color=MUTE)
label(599, 30, 'Từng lượt', 'Rounds', color=MUTE)
for val in (0, 10, 20, 30):
    x = 199+10*val
    label(x, 30, str(val), color=MUTE, size=16)
    line(f'M{x} 43V275', HAIR, 1, True)
for i, (left, score) in enumerate(zip(lefts, scores)):
    y = 65+46*i
    x = 199+left*10
    suppressed = i in [1, 4]
    color = RED if suppressed else OK
    label(46, y+6, 'ABCDE'[i], color=color, size=20)
    label(138, y+6, f'{score:.2f}', color=color)
    box(x, y-14, 100, 28, color, tint(color), 2, suppressed)
    if suppressed:
        line(f'M{x+6} {y+10}l88 -20', RED, 1.8)
    vi = ['1. Giữ A', 'A loại B', '2. Giữ C', '3. Giữ D', 'D loại E'][i]
    en = ['1. Keep A', 'A removes B', '2. Keep C', '3. Keep D', 'D removes E'][i]
    label(604, y+6, vi, en, color)
for i, s in enumerate(['IoU(A, B) = 2/3', 'IoU(A, C) = 3/7', 'IoU(D, E) = 9/11']):
    label(125+235*i, 310, s, size=17)
finish('g-nms', 331, 'Cả năm box cùng cao. Giữ A, C và D.',
       'All five boxes have the same height. Keep A, C and D.')

# PR envelope, including the quarter of the recall axis never reached.
X = lambda r: 79+440*r
Y = lambda p: 318-240*p
for i, height in enumerate([1, .6, .6]):
    box(X(i/4), Y(height), 110, 240*height, 'none', tint(OK, 19))
    label(X((i+.5)/4), 283, ['0.25', '0.15', '0.15'][i], color=OK, solid=True)
for i, s in enumerate(['0', '1/4', '1/2', '3/4', '1']):
    label(X(i/4), 345, s, color=MUTE, size=16)
    if i:
        line(f'M{X(i/4)} 65V318', HAIR, 1, True)
for p, s in [(1, '1'), (.6, '3/5'), (.5, '1/2'), (1/3, '1/3')]:
    label(60, Y(p)+5, s, color=MUTE, size=16, anchor='end')
    line(f'M79 {Y(p)}H519', HAIR, 1, True)
link(79, 318, 79, 54, INK)
link(79, 318, 544, 318, INK)
label(79, 32, 'Precision')
label(580, 345, 'Recall')
line('M79 78H189V174H409V318H519', OK, 3)
for i, (r, p) in enumerate([(.25, 1), (.25, .5), (.25, 1/3), (.5, .5), (.75, .6)]):
    dot(X(r), Y(p), BLUE)
    label(X(r)+16, Y(p)-9 if i in (0, 4) else Y(p)+20, str(i+1), color=BLUE, size=15)
label(465, 283, '0', color=MUTE)
label(617, 104, 'Rank 1 → 5', color=BLUE)
label(617, 150, 'Envelope', color=OK)
label(617, 212, 'AP = 0.55', size=21)
finish('h-ap', 368, 'Precision envelope có ba phần diện tích 0.25, 0.15 và 0.15.',
       'The precision envelope has areas 0.25, 0.15 and 0.15.')

# Widths in the ratio 25 : 16 : 4. Draw GT and prediction separately per panel.
for k, (width, color) in enumerate([(250, OK), (40, RED)]):
    cx = 180+360*k
    label(cx, 30, f'Box {k+1}', color=color, size=21)
    box(cx-width/2, 59, width, 250, color, tint(color), 2.6)
    box(cx-80, 59, 160, 250, BLUE, 'none', 2.2, True)
    dot(cx, 184, BLUE, 4)
    label(cx, 341, ['0.16 / 0.25 = 0.64', '0.04 / 0.16 = 0.25'][k], color=color)
    label(cx, 372, ['Tọa độ + confidence', 'Chỉ confidence'][k],
          ['Coordinates + confidence', 'Confidence only'][k], color)
line('M214 411H261', BLUE, 2.2, True)
label(275, 417, 'GT', color=BLUE, anchor='start')
label(459, 417, 'Class chỉ tính một lần', 'Count class loss once', MUTE)
finish('i-loss', 439, 'Cùng tâm và chiều cao. Predictor 1 có IoU cao hơn.',
       'Same centre and height. Predictor 1 has higher IoU.')

# One query, shown as a dot, attends to the shaded positions.
for k in range(2):
    x, y = 60+360*k, 57
    label(x+120, 32, ['Global attention', 'Area attention'][k], size=20)
    box(x, y+60*k, 240, 240 if not k else 60, 'none', tint(BLUE, 24))
    grid(x, y, 8, 8, 30, MUTE)
    if k:
        for dy in (60, 120, 180):
            line(f'M{x} {y+dy}h240', GOLD, 2.8)
    dot(x+105, y+105, RED, 7)
    label(x+120, 330, ['64 × 64 = 4096', '4 × 16 × 16 = 1024'][k], color=BLUE)
finish('j-attention', 352, 'Mỗi điểm trong dải chỉ so với 16 vị trí cùng dải.',
       'Each point in a strip compares with 16 positions in its strip.')

# Worked problem: same y interval for every box. Use one common scale in both axes.
for x1, x2, name, color, ty in [(90, 130, 'A', OK, 68), (94, 134, 'B', RED, 34),
                                 (100, 140, 'GT', BLUE, 68)]:
    x = 90+10*(x1-90)
    box(x, 96, (x2-x1)*10, 200, color, tint(color, 6), 2.4, name == 'GT')
    label(x, ty, str(x1), color=color, size=16)
    label(x+400, ty, str(x2), color=color, size=16)
    line(f'M{x} {ty+10}V89M{x+400} {ty+10}V89', color, 1.25)
label(63, 102, '70', color=MUTE)
label(63, 302, '90', color=MUTE)
label(645, 147, 'A  0.72', color=OK)
label(645, 195, 'B  0.54', color=RED)
label(645, 244, 'GT', color=BLUE)
line('M190 326H490M190 318V334M490 318V334', BLUE)
label(340, 359, 'A ∩ GT     30 × 20', color=BLUE)
finish('k-problem', 381, 'A và B lệch nhau 4 pixel. A và GT giao nhau trên chiều rộng 30.',
       'A and B differ by four pixels. A and GT overlap over width 30.')

# RPN schematic. Three of the candidate shapes at one location.
for i in range(3):
    x, y = 24+240*i, 67
    label(x+96, 34, ['1. Anchor', '2. Proposal', '3. RoI pooling'][i],
          ['1. Anchors', '2. Proposal', '3. RoI pooling'][i])
    grid(x, y, 6, 6, 32)
    if i == 0:
        for w, h, color in [(64, 160, GOLD), (160, 64, RED), (110, 110, BLUE)]:
            box(x+96-w/2, y+96-h/2, w, h, color, tint(color, 6), 2.3)
        dot(x+96, y+96)
    else:
        u, v = x+32, y+32
        box(u, v, 128, 96, OK, tint(OK), 2.6)
        if i == 1:
            box(x+41, y+41, 110, 110, BLUE, weight=1.8, dash=True)
            link(x+96, y+96, x+96, y+80, OK)
        else:
            line(f'M{u+64} {v}v96M{u} {v+48}h128', OK, 2.3)
    if i < 2:
        link(x+202, 163, x+230, 163)
    label(x+96, 295, ['Cùng tâm', 'Chỉnh box và lọc', 'Chấm class, chỉnh box'][i],
          ['Shared centre', 'Refine and filter', 'Classify and refine'][i], MUTE, 16)
finish('l-rpn', 319, 'Từ anchor tới proposal rồi RoI pooling trên feature map chung.',
       'From anchors to proposals and RoI pooling on a shared feature map.')

# Three tasks side by side: one label, one box, a list of boxes.
def car(x, y, color=BLUE):
    out.append(f'<g transform="translate({x} {y})">')
    line('M12 58V42L26 37L36 22H70L85 36L101 41V58H12Z', color, 2)
    line('M32 37H78L67 26H40ZM54 26V37', color)
    dot(32, 59, INK, 7)
    dot(82, 59, INK, 7)
    out.append('</g>')


for k in range(3):
    x, y = 20+235*k, 48
    label(x+105, 30, ['Classification', 'Classification + localization',
                      'Object detection'][k], size=17)
    box(x, y, 210, 150, MUTE)
    if k < 2:
        car(x+49, y+31)
        if k:
            box(x+55, y+45, 101, 58, OK, 'none', 2.4)
    else:
        car(x+2, y+2)
        box(x+8, y+16, 101, 58, OK, 'none', 2.4)
        car(x+96, y+70)
        box(x+102, y+84, 101, 58, OK, 'none', 2.4)
        dot(x+160, y+20, INK, 6)
        line(f'M{x+160} {y+26}V{y+46}M{x+150} {y+33}H{x+170}'
             f'M{x+160} {y+46}L{x+152} {y+60}M{x+160} {y+46}L{x+168} {y+60}', INK, 2)
        box(x+143, y+9, 34, 56, GOLD, 'none', 2.4)
    label(x+105, 226, ['car', 'car, (x, y, w, h)', '2 car, 1 person: 3 dòng'][k],
          ['car', 'car, (x, y, w, h)', '2 cars, 1 person: 3 entries'][k],
          [BLUE, OK, RED][k])
    label(x+105, 254, ['1 class label', '1 class + 4 số', 'Số dòng thay đổi'][k],
          ['1 class label', '1 class + 4 numbers', 'Length varies'][k], MUTE, 16)
finish('m-tasks', 272, 'Ba bài toán: classification, classification kèm localization, object detection.',
       'Three tasks: classification, classification with localization, object detection.')

# The 30 numbers of one YOLO v1 cell on VOC.
for k, color in enumerate([BLUE, RED]):
    label(120+180*k, 32, f'Box predictor {k+1}', color=color, size=18)
    for i, s in enumerate(['x', 'y', 'w', 'h', 'C']):
        u = 30+180*k+36*i
        box(u, 48, 36, 44, color, tint(color), 2)
        label(u+18, 77, s, color=color, size=19, solid=True)
box(390, 48, 300, 44, OK, tint(OK), 2)
label(540, 32, 'Class, cả cell dùng chung', 'Class, shared by the cell', OK, 18)
label(540, 77, 'p(1), p(2), ..., p(20)', color=OK, size=19, solid=True)
for u, w, s in [(30, 180, '5'), (210, 180, '5'), (390, 300, '20')]:
    line(f'M{u+6} 106H{u+w-6}M{u+6} 100V112M{u+w-6} 100V112', MUTE, 1.3)
    label(u+w/2, 132, s, color=MUTE, size=17)
label(360, 168, '5 + 5 + 20 = 30 số mỗi cell', '5 + 5 + 20 = 30 numbers per cell', size=19)
label(360, 198, '7 × 7 cell  →  tensor 7 × 7 × 30', '7 × 7 cells  →  tensor 7 × 7 × 30', BLUE, 18)
finish('n-tensor', 216, 'Mỗi cell của YOLO v1 trên VOC xuất 30 số.',
       'Each YOLO v1 cell on VOC outputs 30 numbers.')
