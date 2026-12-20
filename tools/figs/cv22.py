"""Bilingual figures for CV 12. Run once per LANG_FIG from the site root."""
import math
import sys

sys.dont_write_bytecode = True
from hdr import BLUE, GOLD, OK, RED, L, T, arrow, save

INK = 'var(--art)'
MUTE = 'var(--mute)'
HAIR = 'var(--hair)'
body = []


def label(x, y, vi, en=None, size=19, col=INK, anchor='middle'):
    text = L(str(vi), str(vi if en is None else en))
    cls = 'hd mu' if col == MUTE else 'hd'
    body.append(T(x, y, text, size, cls, anchor, f'fill:{col};stroke:none'))


def style(col, width=2, dash=False):
    return f'stroke:{col};stroke-width:{width}' + (';stroke-dasharray:6 5' if dash else '')


def path(d, col=INK, width=2, dash=False):
    body.append(f'<path class="s" d="{d}" style="{style(col,width,dash)}"/>')


def link(x, y, u, v, col=INK):
    body.append(arrow(x, y, u, v, style(col), 9))


def box(x, y, w, h, col=HAIR, tint=0, dash=False, radius=3):
    fill = f'color-mix(in srgb,{col} {tint}%,transparent)' if tint else 'none'
    body.append(f'<rect class="s" x="{x}" y="{y}" width="{w}" height="{h}" '
                f'rx="{radius}" style="fill:{fill};{style(col,1.6,dash)}"/>')


def dot(x, y, col, r=5):
    body.append(f'<circle class="s" cx="{x}" cy="{y}" r="{r}" style="fill:{col};stroke:{col}"/>')


def cell(x, y, w, h, value, col=HAIR, size=19):
    box(x-w/2, y-h/2, w, h, col, 12 if col != HAIR else 0)
    label(x, y+size*.33, value, size=size, col=INK if col == HAIR else col)


def finish(name, height, vi, en):
    save('cv22'+name, 720, height, body, L(vi, en), 220+ord(name[0])-97)
    body.clear()


# The backpack moves with person 1 even when left-to-right ordering changes.
def walker(x, y, direction, col, bag, stride):
    dot(x, y, col, 8)
    path(f'M{x} {y+14}v30m0 -28l{direction*11} 15l{direction*7} -3', col, 5)
    path(f'M{x-stride} {y+69}L{x} {y+43}l{stride} 26', col, 5)
    if bag:
        box(x-18, y+13, 12, 24, GOLD, 65)
    box(x-25, y-15, 50, 94, col, 4)
    label(x, y-25, 'ID 1' if bag else 'ID 2', col=col)


for k, (a, b) in enumerate([(42, 160), (77, 129), (160, 42)]):
    x = 18 + k*240
    box(x, 15, 202, 180)
    path(f'M{x+14} 185h174', HAIR)
    walker(x+a, 97, 1, BLUE, True, 12 if k != 1 else 6)
    walker(x+b, 78, -1, RED, False, 7 if k != 1 else 13)
    label(x+101, 225, ['Trước', 'Gặp nhau', 'Sau'][k], ['Before', 'Passing', 'After'][k])
    if k < 2:
        link(x+208, 105, x+234, 105, MUTE)
finish('a-crossing', 244, 'ID 1 đeo ba lô đi từ trái sang phải.',
       'ID 1 carries a backpack from left to right.')

# Horizontal coordinates are to scale. Both rows use the same frame.
label(360, 32, '1. Predict', col=BLUE)
for x, name in [(10, 'P1'), (24, 'P2')]:
    box(54+15*(x-5), 50, 150, 61, BLUE, 6, True)
    label(54+15*x, 87, f'{name}   u = {x}', col=BLUE)
for x, name in [(12, 'D2'), (22, 'D1')]:
    box(54+15*(x-5), 167, 150, 61, GOLD, 8)
    label(54+15*x, 204, f'{name}   u = {x}', col=GOLD)
for a, b in [(10, 12), (24, 22)]:
    link(54+15*a, 118, 54+15*b, 160, OK)
label(263, 146, '2/3', col=OK)
label(355, 146, '2/3', col=OK)
label(360, 257, '2. Detection')
label(360, 293, '3. Ghép theo IoU', '3. Match by IoU', col=OK)
for i, (x, d) in enumerate([(190, 2), (530, 1)]):
    cell(x, 331, 235, 41, f'P{i+1}  →  D{d}      C = 1/3', OK)
finish('b-iou', 370, 'Tọa độ ngang của prediction và detection trong cùng frame.',
       'Horizontal positions of predictions and detections in the same frame.')

# Cross the covered cells near their edges so the numbers remain readable.
matrices = [[[4, 1, 3], [2, 0, 5], [3, 2, 2]],
            [[2, 0, 2], [1, 0, 5], [0, 0, 0]],
            [[1, 0, 1], [0, 0, 4], [0, 1, 0]]]
for k, mat in enumerate(matrices):
    x = 74 + k*236
    label(x+49, 32, ['Cost gốc', 'Hai đường phủ', 'Ba ô được chọn'][k],
          ['Original cost', 'Two covering lines', 'Three chosen cells'][k])
    for j in range(3):
        label(x+j*49, 66, j+1, size=17, col=MUTE)
    for i, row in enumerate(mat):
        y = 96+i*49
        label(x-43, y+6, 'ABC'[i], col=MUTE)
        for j, v in enumerate(row):
            chosen = j == [1, 0, 2][i]
            col = OK if chosen and k == 2 else GOLD if (k, i, j) == (1, 1, 0) else HAIR
            cell(x+49*j, y, 45, 45, v, col, 21)
    if k == 1:
        path(f'M{x+64} 73V220M{x-29} 209H{x+127}', RED, 2.5)
    if k != 2:
        link(x+133, 145, x+162, 145, MUTE)
label(360, 261, 'A2 + B1 + C3     →     1 + 2 + 2 = 5', col=OK, size=22)
finish('c-hungarian', 282, 'Phủ cột 2 và hàng C rồi điều chỉnh một đơn vị.',
       'Cover column 2 and row C, then adjust by one.')

# Slice of a four-dimensional gate with zero shape residuals.
cx, cy, u = 225, 178, 25
r = u*math.sqrt(9.4877)
body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{2*r}" ry="{r}" class="s" '
            f'style="stroke:{BLUE};fill:{BLUE};fill-opacity:0.06"/>')
link(30, cy, 427, cy, MUTE)
link(cx, 309, cx, 42, MUTE)
label(434, cy+24, 'Δu', col=MUTE)
label(cx+25, 44, 'Δv', col=MUTE)
for x, y, col in [(4, 2, OK), (6, 1, RED)]:
    px, py = cx+u*x, cy-u*y
    dot(px, py, col)
    path(f'M{px} {py+8}V{cy}', col, 1.3, True)
    label(px-40 if x == 4 else px+32, py+5, f'({x}, {y})', col=col, size=16)
label(568, 66, 'Motion gate', size=23)
label(568, 105, 'Δu² / 4 + Δv² ≤ 9.4877', col=BLUE)
label(568, 162, '(4, 2)     8 ≤ 9.4877', col=OK)
label(568, 197, 'Giữ cặp', 'Keep pair', col=OK)
label(568, 244, '(6, 1)     10 &gt; 9.4877', col=RED)
label(568, 279, 'Loại cặp', 'Reject pair', col=RED)
finish('d-gate', 327, 'Gate rộng gấp đôi theo trục ngang.',
       'The gate is twice as wide in the horizontal direction.')

# Matching cascade. Each row shows the candidates available in that round.
for k, (name, a, b) in enumerate([('A', '0.10', '0.20'), ('B', '0.05', '0.18')]):
    x = 182 + 355*k
    label(x, 34, f'Lượt {k+1}', f'Round {k+1}', size=22)
    cell(x, 82, 180, 43, f'{name}     age = {1+2*k}', BLUE)
    for j, val in enumerate([a, b]):
        dx = x+(-87 if not j else 87)
        unavailable = k == 1 and j == 0
        chosen = j == k
        col = OK if chosen else MUTE
        if not unavailable:
            link(x+(j*2-1)*35, 112, dx, 172, col)
            label(dx+(-28 if not j else 28), 144, val, col=col)
        cell(dx, 203, 107, 42, f'D{j+1}', col if chosen else HAIR)
        if unavailable:
            path(f'M{dx-44} 197l12 12m0 -12l-12 12', RED)
            label(dx, 254, 'A đã lấy', 'Taken by A', col=RED, size=17)
        if chosen:
            label(dx, 254, f'{name} → D{j+1}', col=OK)
link(330, 129, 383, 129, INK)
finish('e-cascade', 276, 'Track A ghép trước B dù B có cost nhỏ hơn với D1.',
       'A matches before B even though B has a lower cost for D1.')

# FairMOT at stride 4. Show a local window of the feature map.
label(153, 35, 'Feature map', size=21)
for j in range(5):
    label(58+j*47, 70, j+8, size=16, col=MUTE)
    for i in range(4):
        x, y = 35+j*47, 83+i*47
        hit = (j, i) == (2, 1)
        box(x, y, 46, 46, GOLD if hit else HAIR, 18 if hit else 0)
        if hit:
            dot(x+.75*47, y+.5*47, GOLD)
for i in range(4):
    label(20, 112+i*47, i+5, size=15, col=MUTE)
label(155, 305, 'Ô (10, 6)', 'Cell (10, 6)', col=GOLD)
for k, (y, name, col) in enumerate([(95, 'Detection', BLUE), (237, 'Re-ID', OK)]):
    link(285, 153, 377, y, col)
    box(390, y-54, 300, 108, col, 5)
    label(540, y-21, name, col=col, size=21)
    if k == 0:
        label(540, y+9, 'offset (0.75, 0.5)')
        label(540, y+38, '(43, 26)     w, h')
    else:
        for i, h in enumerate([13, 29, 18, 11, 23, 25, 15, 21]):
            box(450+i*23, y+35-h, 14, h, OK, 40)
label(330, 72, 'stride 4', size=16, col=MUTE)
finish('f-fairmot', 327, 'Hai nhánh của FairMOT đọc cùng ô trên feature map.',
       'The two FairMOT branches read the same feature cell.')

# BYTE: score splits the columns, IoU chooses a pair within each pass.
for k, (x, heading, col) in enumerate([(179, 'High', BLUE), (539, 'Low', GOLD)]):
    label(x, 34, f'Lượt {k+1}    {heading}', f'Pass {k+1}    {heading}', col=col, size=22)
    if k == 0:
        cell(x, 87, 142, 44, 'H    0.92', col)
        ends = [(x-85, 212, 'A', '0.80'), (x+85, 212, 'B', '0.10')]
    else:
        cell(x, 87, 142, 44, 'B', col)
        ends = [(x-85, 212, 'L    0.34', '0.70'), (x+85, 212, 'X    0.22', '0.05')]
    for j, (dx, y, name, iou) in enumerate(ends):
        color = OK if j == 0 else RED
        link(x+(-25 if not j else 25), 117, dx, 181, color)
        label(dx+(-28 if not j else 28), 148, iou, col=color)
        cell(dx, y, 131, 44, name, color if not j or k else HAIR)
    label(x, 275, ['A lấy H, còn B', 'B lấy L, bỏ X'][k],
          ['A takes H, B remains', 'B takes L, discard X'][k], col=OK)
link(312, 184, 431, 95, MUTE)
label(360, 94, 'B', col=MUTE)
label(360, 316, 'Số bên mũi tên nhánh là IoU', 'Branch labels give IoU', size=17, col=MUTE)
finish('g-byte', 338, 'Hai lượt association của BYTE, chỉ B cần lượt hai.',
       'Two BYTE passes. Only B needs the second.')

# Exact step functions for three examples. Outline boxes above each plot.
for k, delta in enumerate([0, 2, 6]):
    x = 70 + 232*k
    box(x, 23, 70, 70, BLUE, 7)
    box(x+delta*7, 23, 70, 70, GOLD, 9, True)
    label(x+53, 121, f'Δu = {delta}     IoU = '+['1', '2/3', '1/4'][k], size=17)
for k in range(2):
    x, y, w, h = 67+355*k, 364, 247, 154
    label(x+w/2, 175, ['Precision', 'Success'][k], size=22)
    link(x-6, y, x+w+20, y, MUTE)
    link(x, y+5, x, y-h-18, MUTE)
    for i, v in enumerate(['0', '1/3', '2/3', '1']):
        label(x-13, y-h*i/3+5, v, size=15, col=MUTE, anchor='end')
        if 0 < i < 3:
            path(f'M{x+2} {y-h*i/3}h{w}', HAIR, 1, True)
    ticks = [(0, '0'), (.25, '2'), (.75, '6'), (1, '8')] if not k else [
        (0, '0'), (.25, '1/4'), (2/3, '2/3'), (1, '1')]
    for q, v in ticks:
        label(x+w*q, y+25, v, size=16, col=MUTE)
    for i in range(3):
        a, b = x+w*ticks[i][0], x+w*ticks[i+1][0]
        level = y-h*((3-i) if k else (i+1))/3
        col = BLUE if not k else OK
        if k:
            box(a, level, b-a, y-level, OK, 7, radius=0)
        path(f'M{a} {level}H{b}', col, 3)
        dot(a, level, col, 3)
        if i < 2 or k:
            path(f'M{b} {level}v{h/3 if k else -h/3}', col, 1.4, True)
    dot(x+w, y if k else y-h, col, 3)
    label(x+w/2, 419, 't (IoU)' if k else 'd (pixel)', col=col)
finish('h-sot', 439, 'Ba độ lệch và hai đường bậc thang cho SOT.',
       'Three offsets and two step functions for SOT.')

# MOT example. Keep the GT rows fixed and colour the reported identities.
def timeline(n, x, step, names):
    for t in range(n):
        label(x+step*t, 35, f'Frame {t+1}', size=18, col=MUTE)
    for i, name in enumerate(names):
        label(x-step*.64, 87+65*i, name, size=18, anchor='end')


palette = {1: BLUE, 2: OK, 3: GOLD, 9: RED, 0: RED}
seq = [[1, 1, 3, 3], [2, 0, 2, 2]]
timeline(4, 186, 141, ['GT A', 'GT B', L('Box dư', 'Extra')])
for i, row in enumerate(seq):
    for t, p in enumerate(row):
        x, y = 186+141*t, 81+65*i
        if t:
            if i == 0 and t == 2:
                link(x-83, y, x-55, y, RED)
            elif p and p == row[t-1]:
                path(f'M{x-92} {y}h42', palette[p])
        cell(x, y, 99, 44, f'ID {p}' if p else 'FN', palette[p])
cell(468, 211, 99, 44, 'ID 9', RED)
label(360, 272, 'Frame 3     A → ID 3     +1 IDSW     +1 FP', col=RED)
finish('i-sequence', 291, 'Hai GT trong bốn frame với một FN, một FP và một IDSW.',
       'Two GT identities in four frames with one FN, one FP and one IDSW.')

# Construct the identity count table from the sequence above.
for j, p in enumerate([1, 2, 3, 9]):
    x = 138+j*81
    label(x, 48, f'ID {p}', col=palette[p])
    for i, row in enumerate(seq):
        cell(x, 96+i*61, 69, 49, row.count(p), OK if j == i else HAIR, 22)
for i, name in enumerate(['A', 'B']):
    label(61, 103+i*61, name, size=22)
link(438, 124, 474, 124, MUTE)
label(580, 79, 'A → 1     B → 2', col=OK)
label(580, 127, 'IDTP = 2 + 3 = 5', size=21)
label(580, 175, 'IDFN = IDFP = 3', col=RED)
label(360, 231, 'A → 3 cũng đạt 2 lượt', 'A → 3 also gives two matches', col=MUTE)
finish('j-identity', 251, 'Chọn một mapping ID cho cả video.',
       'Choose one identity mapping for the entire video.')

# Per-match Jaccard scores. No ID has any FPAs in this particular example.
for t in range(4):
    label(168+98*t, 34, f'Frame {t+1}', size=16, col=MUTE)
label(605, 34, 'A(g, p)', col=MUTE)
for k, (i, p) in enumerate([(0, 1), (0, 3), (1, 2)]):
    y = 80+63*k
    label(68, y+6, f'{"AB"[i]} + ID {p}', col=palette[p])
    for t, actual in enumerate(seq[i]):
        hit = actual == p
        cell(168+t*98, y, 83, 46, 'TPA' if hit else 'FNA', OK if hit else RED, 17)
    count = seq[i].count(p)
    label(605, y+6, f'{count}/4    (×{count})', size=20)
label(360, 273, 'AssA = (2 × 2/4 + 2 × 2/4 + 3 × 3/4) / 7', col=OK, size=21)
finish('k-assa', 296, 'Mỗi TPA đóng góp điểm của cặp ID đúng một lần.',
       'Each TPA contributes its identity pair score once.')

# Exam: two different people each change their reported ID at the same instant.
timeline(3, 193, 196, ['GT A', 'GT B'])
for i, ids in enumerate([[1, 1, 2], [2, 2, 1]]):
    y = 81+65*i
    for t, p in enumerate(ids):
        x = 193+196*t
        cell(x, y, 114, 46, f'ID {p}', palette[p], 21)
        if t:
            link(x-130, y, x-67, y, RED if t == 2 else MUTE)
label(360, 213, 'IoU = 1     TP = 6     IDSW = 2', size=22)
finish('l-exam', 236, 'Hai ID đổi chỗ ở frame 3 dù IoU hoàn hảo.',
       'The IDs swap in frame 3 despite perfect overlap.')

# DeepSORT track life cycle (slide 31 and the paper: three frames, A_max = 30).
cell(130, 62, 170, 50, 'Tentative', GOLD, 21)
cell(590, 62, 170, 50, 'Confirmed', OK, 21)
cell(360, 196, 170, 50, 'Deleted', RED, 21)
link(222, 62, 498, 62, OK)
label(360, 44, '3 hit liên tiếp', '3 consecutive hits', col=OK)
link(160, 94, 290, 174, RED)
label(196, 150, 'miss trong 3 frame đầu', 'miss in first 3 frames', col=RED, size=17, anchor='end')
link(560, 94, 430, 174, RED)
label(516, 150, 'miss quá 30 frame', 'over 30 misses', col=RED, size=17, anchor='start')
label(360, 250, 'Track mới luôn bắt đầu ở Tentative', 'A new track always starts as Tentative',
      size=17, col=MUTE)
finish('m-lifecycle', 270, 'Ba trạng thái của track trong DeepSORT.',
       'The three states of a DeepSORT track.')

# Tracking-by-detection pipeline (slide 13).
stages = [('Detection', L('box, score', 'boxes, scores'), BLUE),
          ('Feature extraction', L('vị trí, embedding', 'position, embedding'), BLUE),
          ('Affinity', 'cost matrix', OK),
          ('Association', L('ID cho từng box', 'an ID per box'), OK)]
for k, (name, out, col) in enumerate(stages):
    x = 96 + 176*k
    cell(x, 58, 152, 50, name, col, 17)
    label(x, 108, out, size=16, col=MUTE)
    if k < 3:
        link(x+79, 58, x+97, 58, MUTE)
for x0, x1, name, col in [(20, 348, 'Object detection', BLUE), (372, 700, 'Data association', OK)]:
    path(f'M{x0} 128v10H{x1}v-10', col, 1.6)
    label((x0+x1)/2, 164, name, col=col)
finish('n-pipeline', 182, 'Bốn bước của tracking-by-detection.',
       'The four stages of tracking-by-detection.')
