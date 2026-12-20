"""Bilingual diagrams for CV 10. Run again with LANG_FIG=en."""
from math import exp, sin, sqrt

from hdr import BLUE, GOLD, L, OK, RED, T, arrow, save

INK = 'var(--art)'
HAIR = 'var(--hair)'
SKY, MINT, SAND, PINK, PAPER = '#c8e1fa', '#c0e7d7', '#ffe3a5', '#f8c6bc', '#eff2f5'
body = []


def label(x, y, vi, en=None, size=18, col=None, anchor='middle'):
    s = L(str(vi), str(en if en is not None else vi))
    style = f'fill:{col};stroke:none' if col else ''
    body.append(T(x, y, s, size, 'hd', anchor, style))


def path(d, col=INK, w=1.7, fill='none'):
    body.append(f'<path class="s" d="{d}" style="stroke:{col};stroke-width:{w};fill:{fill}"/>')


def go(x, y, u, v, col=INK, w=1.8):
    body.append(arrow(x, y, u, v, f'stroke:{col};stroke-width:{w}', 8))


def rect(x, y, w, h, fill='none', stroke=INK, sw=1.2, r=4):
    body.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" '
                f'class="s" style="fill:{fill};stroke:{stroke};stroke-width:{sw}"/>')


def cell(x, y, w, h, fill, vi, en=None, size=17):
    rect(x, y, w, h, fill)
    if vi != '':
        label(x+w/2, y+h/2+size*.33, vi, en, size, '#142438')


def dot(x, y, r, color):
    body.append(f'<circle cx="{x}" cy="{y}" r="{r}" class="s" '
                f'style="fill:{color};stroke:{color}"/>')


def finish(name, height, vi, en):
    save('cv20'+name, 720, height, body, L(vi, en), 200+ord(name[0]))
    body.clear()


def softmax(row):
    terms = [exp(x-max(row)) for x in row]
    return [x/sum(terms) for x in terms]


def grid(x, y, data, width, height, fill, size=16):
    for i, row in enumerate(data):
        for j, val in enumerate(row):
            cell(x+j*width, y+i*height, width-3, height-3, fill(i, j), val, size=size)


# a. Compare the paths between positions, keeping the input locations fixed.
xs = [200+77*i for i in range(7)]
for row, y in enumerate([28, 151, 289]):
    for i, x in enumerate(xs):
        live = row != 1 or 2 <= i <= 4
        cell(x-18, y, 36, 32, SKY if live else PAPER, i+1)
        if row == 0 and i:
            go(x-55, y+16, x-24, y+16, BLUE)
        if row and live:
            go(x, y+36, xs[3]+(i-3)*8, y+86, OK if row == 1 else BLUE)
    if row:
        cell(xs[3]-36, y+91, 72, 32, SAND, 'y₄')
label(84, 50, 'RNN', size=21)
label(430, 98, '6 bước liên tiếp', '6 successive steps', col=BLUE)
label(84, 179, '1D convolution')
label(84, 209, 'kernel = 3', size=16, col=OK)
label(84, 316, 'Self-attention')
label(84, 346, '7 key', '7 keys', size=16, col=BLUE)
finish('a-context', 430, 'RNN qua sáu bước, convolution đọc ba ô, attention đọc bảy ô.',
       'Six RNN steps, three convolution inputs, seven inputs to attention.')


# b. Show the same three source regions for two caption queries.
for j, tint in enumerate([SKY, MINT, SAND]):
    rect(200+162*j, 20, 155, 102, tint)
dark = '#293748'
path('M245 59 Q249 32 277 36 Q312 32 313 64 L308 88 Q278 122 248 87 Z', dark, 2, '#f9d49e')
path('M256 40 Q218 44 228 89 Q247 98 256 40 Z', dark, 2, '#aa6845')
path('M301 40 Q340 44 329 89 Q310 98 301 40 Z', dark, 2, '#aa6845')
for x in (265,292):
    dot(x, 64, 3, dark)
dot(279, 80, 5, dark)
path('M279 84 Q274 94 266 88 M279 84 Q284 94 292 88', dark)
for x, y in [(396,83), (438,63), (462,99), (489,75), (418,101)]:
    path(f'M{x-12} {y-16} L{x} {y} L{x+12} {y-19} M{x} {y} L{x-2} {y-26}', '#227053', 2.6)
dot(601, 70, 35, '#c24b38')
path('M571 52 Q595 79 631 88 M617 39 Q577 68 591 103', '#fff5d4', 3)
label(99, 79, 'Vùng ảnh', 'Regions')
for i, (word, weights) in enumerate([('dog', [.7,.2,.1]), ('ball', [.1,.2,.7])]):
    y = 164+92*i
    label(94, y+15, f'“{word}”', size=22)
    go(146, y+9, 186, y+9)
    for j, a in enumerate(weights):
        x = 200+j*162
        rect(x, y, 155, 18, 'none', HAIR)
        rect(x, y, 155*a, 18, BLUE if not i else RED, 'none')
        label(x+77, y+46, f'{a:.1f}')
finish('b-caption', 323, 'Hai query đọc cùng ảnh với weight 0.7, 0.2, 0.1 và 0.1, 0.2, 0.7.',
       'Two queries read the same image with weights 0.7, 0.2, 0.1 and 0.1, 0.2, 0.7.')


# c. Bar shares are proportional even when a weight is almost zero.
label(114, 34, 'Logit', 'Logits')
label(320, 34, 'Softmax')
label(500, 34, 'Key 1', col=BLUE)
label(638, 34, 'Key 2', col=RED)
for i, logits in enumerate([(8, 0), (1, 0), (1001, 1000)]):
    y = 74+55*i
    a, b = softmax(logits)
    label(114, y+6, str(logits))
    rect(213, y-11, 210, 22, RED, 'none')
    rect(213, y-11, 210*a, 22, BLUE, 'none')
    label(500, y+6, f'{a:.6f}', col=BLUE)
    label(638, y+6, f'{b:.6f}', col=RED)
label(360, 239, 'Hai hàng cuối có cùng độ chênh 1.', 'The last two rows have the same gap of 1.')
finish('c-scale', 260, 'Scale thay đổi softmax, cộng cùng một số thì không.',
       'Scaling changes softmax while a shared shift preserves it.')


# d and g. Recompute the three-token example before rounding.
Q = [(1, 0), (0, 1), (1, 1)]
K = [(x, -y) for x, y in Q]
V = [(2*x, y) for x, y in Q]
raw = [[x*u+y*v for u, v in K] for x, y in Q]
E = [[v/sqrt(2) for v in row] for row in raw]
A = [softmax(row) for row in E]
Y = [[sum(w*v for w, v in zip(row, column)) for column in zip(*V)] for row in A]


def decimals(mat):
    return [[f'{v:.3f}' for v in row] for row in mat]


def heat(i, j):
    return SKY if A[i][j] < .3 else MINT if A[i][j] < .5 else SAND


for x, s in [(108, 'QKᵀ'), (355, 'A'), (615, 'Y')]:
    label(x, 34, s, size=21)
grid(42, 53, raw, 45, 48, lambda i,j: PAPER)
grid(254, 53, decimals(A), 68, 48, heat)
grid(540, 53, decimals(Y), 76, 48, lambda i,j: MINT)
go(187, 123, 241, 123, BLUE)
go(468, 123, 528, 123, OK)
label(214, 97, '÷ √2', size=16, col=BLUE)
label(214, 153, 'softmax', size=15, col=BLUE)
label(497, 97, '× V', col=OK)
for i in range(3):
    label(23, 82+48*i, 'q'+'₁₂₃'[i], size=16)
label(360, 237, 'Hàng 3', 'Row 3', col=BLUE)
label(360, 271, '0.576 × (2, 0)  +  0.140 × (0, 1)  +  0.284 × (2, 1)  ≈  (1.720, 0.424)')
finish('d-attention', 292, 'Ba hàng dot product qua scale và softmax rồi nhân với V.',
       'Scale the dot products, apply row softmax and multiply by V.')


# e. Use identical scales to compare the two frequencies.
label(190, 31, 'PE(p, 0) = sin(p)', col=BLUE)
label(504, 31, 'PE(p, 2) = sin(p / 100)', col=RED)
for v in [-1, 0, 1]:
    y = 160-91*v
    path(f'M70 {y} H660', HAIR, 1)
    label(45, y+6, v, size=16)
for p in range(9):
    x = 70+p*73
    path(f'M{x} 68 V253', HAIR, 1)
    label(x, 281, p, size=16)
for div, col in [(1, BLUE), (100, RED)]:
    points = [(70+73*u/16, 160-91*sin(u/16/div)) for u in range(129)]
    path('M'+'L'.join(f'{x:.2f} {y:.2f}' for x, y in points), col, 2.4)
    for x, y in points[::16]:
        dot(x, y, 3.5, col)
label(687, 281, 'p')
label(360, 320, 'Vị trí nguyên, góc tính bằng radian', 'Integer positions, angles in radians')
finish('e-position', 341, 'Cột 0 thay đổi nhanh hơn cột 2 khi d bằng 4.',
       'Column 0 changes faster than column 2 when d is 4.')

# f. Slice the feature axis, never the token axis.
cell(18, 116, 92, 48, PAPER, 'X   3 × 8')
for r, tint in enumerate([SKY, MINT]):
    y = 52+176*r
    go(115, 140, 161, y)
    cell(170, y-23, 122, 46, tint, f'Head {r+1}')
    go(300, y, 335, y)
    for i in range(3):
        for j in range(4):
            rect(345+20*j, y-29+20*i, 17, 17, tint)
    label(383, y+54, '3 × 4')
    go(429, y, 476, 116+49*r)
    for i in range(3):
        for j in range(4):
            rect(483+15*(4*r+j), 109+21*i, 13, 18, tint)
label(543, 83, 'Concat')
label(543, 198, '3 × 8')
go(609, 140, 644, 140)
label(627, 119, '× Wₒ', size=16)
label(675, 146, '3 × 8', size=16)
label(230, 131, 'Mỗi head có', 'Each head has')
label(230, 159, 'A riêng, 3 × 3', 'its own 3 × 3 A')
finish('f-heads', 305, 'Hai head ghép theo chiều feature để giữ nguyên ba hàng token.',
       'Two heads concatenate along the feature axis, keeping three token rows.')


# g. The additive mask and renormalized rows.
B = [['0' if j <= i else '−∞' for j in range(3)] for i in range(3)]
masked = [softmax(row[:i+1])+[0]*(2-i) for i,row in enumerate(E)]
for x, vi, en in [(149, 'Mask B', 'Mask B'), (548, 'Weight mới', 'New weights')]:
    label(x, 31, vi, en, 20)
    for j in range(3):
        label(x+(j-1)*78, 66, 'k'+'₁₂₃'[j], size=16)
for i in range(3):
    label(18, 106+47*i, 'q'+'₁₂₃'[i], size=15)
grid(33, 79, B, 78, 47, lambda i,j: PINK if i < j else PAPER)
grid(432, 79, decimals(masked), 78, 47, lambda i,j: PINK if i < j else MINT)
label(348, 119, 'E + B')
go(280, 146, 419, 146, BLUE)
label(348, 179, 'softmax', col=BLUE)
label(360, 257, 'Ô đỏ bị chặn trước softmax.', 'Red cells are blocked before softmax.')
finish('g-mask', 278, 'Mask tam giác chặn các key tương lai, giữ cả đường chéo.',
       'A triangular mask blocks future keys and keeps the diagonal.')


# h. Every shortcut ends at its own addition, before normalization.
for y, start, op, end, tint in [(83, 'X', 'MHA', 'S', SKY), (252, 'S', 'FFN', 'Z', MINT)]:
    cell(40, y-20, 69, 40, PAPER, start)
    go(116, y, 192, y)
    cell(201, y-23, 117, 46, tint, op)
    go(325, y, 370, y)
    cell(378, y-20, 40, 40, SAND, '+', size=22)
    go(426, y, 465, y)
    cell(474, y-20, 89, 40, PAPER, 'LN')
    go(570, y, 617, y)
    cell(625, y-20, 61, 40, PAPER, end)
    dot(148, y, 3, BLUE)
    path(f'M148 {y} V{y-60} H398 V{y-45}', BLUE, 2)
    go(398, y-45, 398, y-26, BLUE)
path('M655 110 V150 H74 V196', OK, 2)
go(74, 196, 74, 224, OK)
label(360, 319, 'Sau mỗi bước vẫn là N × d', 'The shape stays N × d after each step')
finish('h-encoder', 341, 'Encoder post-LN cộng residual trước LN ở cả MHA và FFN.',
       'In a post-LN encoder both MHA and FFN add the residual before LN.')


# i. The input is patch-major so the flatten order is visible.
colors = [SKY, SAND, MINT, PINK]
label(123, 36, 'Ảnh 4 × 4', '4 × 4 image')
label(398, 36, 'Flatten')
label(635, 36, 'Embedding')
for j, tint in enumerate(colors):
    x, y = 24+103*(j%2), 63+103*(j//2)
    values = list(range(4*j+1, 4*j+5))
    grid(x, y, [values[:2], values[2:]], 48, 48, lambda r,c: tint)
    grid(299, 63+j*51, [values], 50, 45, lambda r,c: tint)
    cell(579, 63+j*51, 112, 42, tint, f'({sum(values)}, −3)')
go(233, 159, 289, 159, BLUE)
go(503, 159, 571, 159, OK)
label(537, 138, '× Eₚ', col=OK)
label(398, 294, '4 × 4')
label(635, 294, '4 × 2')
label(124, 294, 'P = 2')
finish('i-patches', 316, 'Bốn patch 2 × 2 dùng chung projection, patch đầu cho (10, −3).',
       'Four 2 × 2 patches share a projection, the first gives (10, −3).')


# j. Full 14 by 14 patch grid. Position vectors are added, not appended.
label(127, 33, '224 × 224 × 3')
for i in range(14):
    for j in range(14):
        x, y = 22+j*15, 53+i*15
        color = SAND if (i-3)**2+(j-10)**2 < 5 else SKY
        if i >= 9-abs(j-8)//3:
            color = MINT
        if i >= 12-abs(j-2)//4:
            color = '#80bea0'
        rect(x, y, 14, 14, color, 'none', r=1)
rect(21, 52, 211, 211, stroke=INK)
rect(21, 52, 15, 15, stroke=RED, sw=2)
label(127, 297, '14 × 14 patch', '14 × 14 patches')
go(243, 158, 283, 158, BLUE)
label(386, 33, '197 × 768')
for i, (s, pos) in enumerate([('[CLS]', '0'), ('1','1'), ('2','2'), ('…','…'), ('196','196')]):
    y = 53+i*43
    cell(294, y, 88, 36, SAND if i == 0 else SKY, s)
    label(401, y+24, '+')
    cell(420, y, 64, 36, MINT, 'p'+pos)
label(388, 297, 'Token + vị trí', 'Token + position')
go(493, 158, 525, 158, BLUE)
cell(534, 127, 165, 62, SKY, '12 × encoder')
go(616, 196, 616, 222)
cell(534, 229, 165, 36, SAND, 'LN([CLS])')
go(616, 272, 616, 297)
cell(534, 304, 165, 38, MINT, '10 logit', '10 logits')
label(453, 329, 'Linear head', col=OK)
finish('j-vit', 364, 'Lưới 14 × 14, thêm class token, cộng vị trí và phân loại bằng hàng đầu.',
       'A 14 × 14 grid, class token, position addition and classification from the first row.')


# k. Clipped boundary windows show which neighbours can exchange information.
for k, x in enumerate((84, 436)):
    label(x+100, 34, 'Sau khi dịch' if k else 'Chia window',
          'Shifted windows' if k else 'Regular windows', 20)
    for i in range(8):
        for j in range(8):
            shade = ((i+2*k)//4+(j+2*k)//4)%2
            letter = {(3,3): 'A', (3,4): 'B'}.get((i,j), '')
            tint = SAND if letter else (MINT if shade else SKY)
            cell(x+25*j, 55+25*i, 24, 24, tint, letter, size=15)
    for b in ([2,6] if k else [4]):
        path(f'M{x+25*b} 51 V259 M{x-4} {55+25*b} H{x+204}', RED, 2.7)
    label(x+100, 291, 'A và B cùng nhóm' if k else 'A và B khác nhóm',
          'A and B together' if k else 'A and B separated')
go(313, 153, 406, 153, BLUE)
label(360, 127, 'Dịch 2 ô', 'Shift by 2', col=BLUE, size=16)
finish('k-windows', 313, 'Dịch ranh giới hai ô đưa A và B vào cùng một window.',
       'Moving the boundaries by two cells puts A and B in the same window.')


# l. Keep both denominators visible in the worked problem.
label(121, 41, 'Ảnh 4 × 8', '4 × 8 image', 20)
cell(22, 67, 99, 99, SKY, 'Trái', 'Left')
cell(122, 67, 99, 99, MINT, 'Phải', 'Right')
label(121, 201, '2 patch + [CLS]', '2 patches + [CLS]')
label(480, 35, 'Query [CLS]', size=20)
for j,(vi,en) in enumerate([('[CLS]','[CLS]'),('Trái','Left'),('Phải','Right')]):
    cell(394+j*104, 57, 96, 37, [SAND,SKY,MINT][j], vi, en)
for i, (vi,en,vals) in enumerate([
        ('Score','Score', ['1', '0', '−1']),
        ('Weight','Weights', decimals([softmax([1,0,-1])])[0]),
        ('Sau mask','Masked', decimals([softmax([1,0])+[0]])[0])]):
    y = 123+41*i
    label(322, y+5, vi, en, 17)
    for j,v in enumerate(vals):
        label(442+104*j, y+5, v, col=RED if i == j == 2 else INK)
label(360, 260, 'Mẫu số đổi từ e + 1 + 1/e thành e + 1.', 'The divisor changes from e + 1 + 1/e to e + 1.')
finish('l-problem', 282, 'Hai patch và một class token. Mask loại key phải và chuẩn hóa lại.',
       'Two patches and a class token. Mask out the right key and renormalize.')


# m. One decoder block: queries from the target side, keys and values from the encoder.
def box2(x, w, tint, top, bottom, size=15):
    rect(x, 148, w, 46, tint)
    label(x+w/2, 168, top, size=size, col='#142438')
    label(x+w/2, 186, bottom, size=size, col='#142438')


cell(10, 151, 60, 40, PAPER, 'Y')
go(74, 171, 92, 171)
box2(96, 120, SKY, 'Masked', 'self-attention')
go(220, 171, 238, 171)
box2(242, 52, PAPER, 'Add', 'Norm', 14)
go(298, 171, 316, 171, BLUE)
box2(320, 120, SAND, 'Cross-', 'attention')
go(444, 171, 462, 171)
box2(466, 52, PAPER, 'Add', 'Norm', 14)
go(522, 171, 540, 171)
cell(544, 148, 62, 46, MINT, 'FFN')
go(610, 171, 628, 171)
box2(632, 52, PAPER, 'Add', 'Norm', 14)
go(688, 171, 708, 171)
cell(300, 24, 160, 40, PAPER, 'Encoder output')
go(380, 69, 380, 142, OK)
label(412, 112, 'K, V', col=OK)
label(307, 140, 'Q', size=16, col=BLUE)
label(40, 216, 'token đích', 'target tokens', 14)
label(156, 216, 'chỉ đọc j ≤ i', 'reads j ≤ i only', 14)
label(380, 216, 'đọc cả nguồn', 'reads the whole source', 14)
label(575, 216, 'từng hàng', 'row by row', 14)
label(360, 252, 'Lặp lại Nd block, sau đó Linear và softmax trên vocabulary',
      'Repeat for Nd blocks, then Linear and softmax over the vocabulary', 16)
finish('m-decoder', 272, 'Decoder block gồm masked self-attention, cross-attention và FFN, mỗi phần có Add and Norm.',
       'A decoder block has masked self-attention, cross-attention and an FFN, each with Add and Norm.')
