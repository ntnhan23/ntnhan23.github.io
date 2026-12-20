import os,sys,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hdr import *
import numpy as np
def line(x1,y1,x2,y2,style=''):
    st=f' style="{style}"' if style else ''
    return f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" class="s"{st}/>'
def dot(x,y,col,r=6):return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" class="s" style="fill:{col};stroke:{col}"/>'
def poly(pts,style='',close=False):
    return '<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+('Z' if close else '')+f'" class="s" style="{style}"/>'
def g(v):c=int(30+v*.85) if v<=255 else 255;return f'rgb({c},{c},{c})'
def cell(x,y,w,h,fill,lab='',size=16,dark=False,stroke=''):
    st=f';stroke:{stroke};stroke-width:3' if stroke else ''
    o=f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="2" class="s" style="fill:{fill};stroke-width:1{st}"/>'
    if lab!='':o+=T(x+w/2,y+h/2+size*.34,lab,size,'hd',style='fill:#1c1c1c;stroke:none' if dark else 'fill:#f4f4f4;stroke:none')
    return o
def box(x,y,w,h,col,sw=3,dash=''):
    d=f';stroke-dasharray:{dash}' if dash else ''
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="3" class="s" style="fill:none;stroke:{col};stroke-width:{sw}{d}"/>'

# ---------- cv13-windows: flat / edge / corner, window shifted
o=[]
titles=[L('flat: dịch đâu cũng như cũ','flat: no change anywhere'),L('edge: dọc edge không đổi','edge: no change along it'),L('corner: dịch đâu cũng đổi','corner: changes every way')]
for k in range(3):
    gx=30+k*235;S=200
    o.append(f'<rect x="{gx}" y="40" width="{S}" height="{S}" rx="4" class="s" style="fill:rgb(70,70,70);stroke-width:1.5"/>')
    if k==1:o.append(f'<rect x="{gx}" y="140" width="{S}" height="{S/2}" class="s" style="fill:rgb(225,225,225);stroke:none"/>')
    if k==2:o.append(f'<rect x="{gx+100}" y="140" width="{S/2}" height="{S/2}" class="s" style="fill:rgb(225,225,225);stroke:none"/>')
    cx,cy=(gx+100,140) if k else (gx+70,90)
    if k==0:cx,cy=gx+100,140
    o.append(box(cx-30,cy-30,60,60,GOLD,3))
    for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
        x1,y1=cx+dx*34,cy+dy*34;x2,y2=cx+dx*62,cy+dy*62
        col=RED if (k==2 or (k==1 and dy!=0)) else BLUE
        o.append(arrow(x1,y1,x2,y2,f'stroke:{col};stroke-width:2.6',9))
    o.append(T(gx+S/2,272,titles[k],16))
o.append(T(360,300,L('mũi tên xanh: E(u, v) ≈ 0, mũi tên đỏ: E(u, v) lớn','blue arrow: E(u, v) ≈ 0, red arrow: E(u, v) large'),15,'hd mu'))
save('cv13-windows',720,315,o,L('Ba cửa sổ vàng trên ba vùng ảnh. Vùng phẳng: dịch theo hướng nào độ sáng trong cửa sổ cũng không đổi. Edge ngang: dịch trái phải không đổi, dịch lên xuống đổi nhiều. Corner: dịch hướng nào cũng đổi nhiều.','Three gold windows on three image regions. Flat: shifting in any direction changes nothing. Horizontal edge: shifting left or right changes nothing, up or down changes a lot. Corner: every shift changes a lot.'),41)

# ---------- cv13-grid: the 0/10 image with three windows
o=[];N=12;S=26;gx,gy=40,30
I=np.zeros((N,N));I[5:,5:]=10
for y in range(N):
    for x in range(N):
        v=I[y,x];o.append(cell(gx+x*S,gy+y*S,S,S,'rgb(225,225,225)' if v else 'rgb(70,70,70)',int(v),11,dark=v>0))
for (px,py),col,lab in [((2,2),BLUE,'flat'),((8,5),GOLD,'edge'),((5,5),RED,'corner')]:
    o.append(box(gx+(px-1)*S,gy+(py-1)*S,3*S,3*S,col,3.4))
tx=gx+N*S+40
rows=[('','(1, 0)','(0, 1)','(1, 1)'),('flat','0','0','0'),('edge','0','300','300'),('corner','200','200','500')]
cols=[BLUE,GOLD,RED]
o.append(T(tx+150,gy+20,L('E(u, v), cửa sổ 3 × 3, w = 1','E(u, v), 3 × 3 window, w = 1'),15,'hd mu'))
for i,r in enumerate(rows):
    for j,v in enumerate(r):
        o.append(T(tx+40+j*75,gy+60+i*34,v,15 if i else 14,'hd' if i else 'hd mu',style=f'fill:{cols[i-1]}' if (i and j==0) else ''))
o.append(T(tx+150,gy+215,L('pixel đen = 0, pixel sáng = 10','dark pixel = 0, bright pixel = 10'),14,'hd mu'))
o.append(T(tx+150,gy+240,L('(u, v) = (1, 0): dịch sang phải 1 pixel','(u, v) = (1, 0): shift right by 1 pixel'),14,'hd mu'))
save('cv13-grid',720,360,o,L('Ảnh 12 nhân 12: nền 0, góc dưới phải là một khối sáng 10. Ba cửa sổ 3 nhân 3: xanh ở vùng phẳng, vàng trên edge ngang, đỏ ngay góc khối. Bảng bên phải là E(u, v) của từng cửa sổ cho ba phép dịch.','A 12 by 12 image: background 0, a bright block of 10 in the lower right. Three 3 by 3 windows: blue on the flat part, gold on the horizontal edge, red on the corner of the block. The table gives E(u, v) for each window and three shifts.'),43)

# ---------- cv13-ellipse: E(u,v) = 1 for three M
o=[]
cases=[('flat',(0.25,0.2),0,BLUE,L('λ₁, λ₂ nhỏ: ellipse to','λ₁, λ₂ small: big ellipse')),
       ('edge',(6,0.3),0,GOLD,L('λ₁ ≫ λ₂: ellipse dẹt','λ₁ ≫ λ₂: long thin ellipse')),
       ('corner',(5,4),0,RED,L('λ₁, λ₂ lớn: ellipse nhỏ','λ₁, λ₂ large: small ellipse'))]
for k,(nm,(l1,l2),ang,col,cap) in enumerate(cases):
    cx,cy=130+k*230,155;sc=40
    a1,a2=sc/math.sqrt(l1),sc/math.sqrt(l2)   # semi-axes along u (fast) and v (slow)
    a2=min(a2,100)
    o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{a1:.1f}" ry="{a2:.1f}" class="s" style="fill:color-mix(in srgb,{col} 22%,transparent);stroke:{col};stroke-width:2.4"/>')
    o.append(line(cx-105,cy,cx+105,cy,'stroke:var(--hair)'));o.append(line(cx,cy-110,cx,cy+110,'stroke:var(--hair)'))
    o.append(T(cx+100,cy+18,'u',14,'hd mu'));o.append(T(cx+12,cy-98,'v',14,'hd mu','start'))
    o.append(T(cx,32,nm,18,style=f'fill:{col}'))
    o.append(T(cx,290,cap,15))
o.append(T(360,318,L('bán trục theo một eigenvector = λ^(−1/2): λ lớn thì trục ngắn, E tăng nhanh theo hướng đó','semi-axis along an eigenvector = λ^(−1/2): large λ gives a short axis, E grows fast that way'),14,'hd mu'))
save('cv13-ellipse',720,335,o,L('Đường mức E(u, v) = 1 của ba ma trận M. Vùng phẳng: cả hai eigenvalue nhỏ nên phải dịch xa mới đổi, ellipse to. Edge ngang: một eigenvalue lớn theo hướng vuông góc edge, ellipse dẹt và dài dọc theo edge. Corner: cả hai lớn, ellipse nhỏ và gần tròn.','The level curve E(u, v) = 1 for three matrices M. Flat: both eigenvalues small, you must shift far to see a change, so the ellipse is big. Horizontal edge: one large eigenvalue across the edge, the ellipse is long along the edge. Corner: both large, a small, almost round ellipse.'),45)

# ---------- cv13-lambda: lambda plane (log axes) with R regions
o=[];A=0.05;TQ=100
ox,oy,sc=90,330,72          # 72 px per decade, lambda from 1 to 10^4
P_=lambda l1,l2:(ox+math.log10(l1)*sc,oy-math.log10(l2)*sc)
LO,HI=1.0,1e4
def roots(l1,c):
    # solve A*l2^2 - (1-2A)*l1*l2 + A*l1^2 + c = 0
    b=(1-2*A)*l1;d=b*b-4*A*(A*l1*l1+c)
    if d<0:return None
    r=math.sqrt(d);return (b-r)/(2*A),(b+r)/(2*A)
cols=[10**(i/100) for i in range(0,401)]
up,lo_=[],[]
for l1 in cols:
    rr=roots(l1,TQ)
    if rr:lo_.append((l1,max(rr[0],LO)));up.append((l1,min(rr[1],HI)))
cpoly=[P_(*p) for p in lo_]+[P_(*p) for p in reversed(up)]
o.append(poly(cpoly,f'fill:color-mix(in srgb,{RED} 24%,transparent);stroke:{RED};stroke-width:2',True))
e1=[]
for l1 in cols:
    rr=roots(l1,-TQ)
    if rr and rr[0]>LO:e1.append((l1,rr[0]))
if e1:
    o.append(poly([P_(e1[0][0],LO)]+[P_(*p) for p in e1]+[P_(HI,LO)],f'fill:color-mix(in srgb,{GOLD} 26%,transparent);stroke:{GOLD};stroke-width:2',True))
    o.append(poly([P_(LO,e1[0][0])]+[P_(p[1],p[0]) for p in e1]+[P_(LO,HI)],f'fill:color-mix(in srgb,{GOLD} 26%,transparent);stroke:{GOLD};stroke-width:2',True))
o.append(line(ox,oy,ox+4*sc+16,oy,'stroke-width:1.6'));o.append(line(ox,oy,ox,oy-4*sc-16,'stroke-width:1.6'))
for k in range(5):
    o.append(T(ox+k*sc,oy+20,['1','10','100','1000','10⁴'][k],13,'hd mu'))
    o.append(T(ox-8,oy-k*sc+5,['1','10','100','1000','10⁴'][k],13,'hd mu','end'))
o.append(T(ox+4*sc+22,oy+5,'λ₁',17,'hd','start'));o.append(T(ox+6,oy-4*sc-22,'λ₂',17,'hd','start'))
o.append(T(*P_(400,900),'corner',18,style=f'fill:{RED}'));o.append(T(P_(400,900)[0],P_(400,900)[1]+22,'R > 0',15,style=f'fill:{RED}'))
o.append(T(*P_(1500,6),'edge',17,style=f'fill:{GOLD}'));o.append(T(P_(1500,6)[0],P_(1500,6)[1]+20,'R < 0',14,style=f'fill:{GOLD}'))
o.append(T(P_(1.6,2500)[0],P_(1.6,2500)[1],'edge',17,a='start',style=f'fill:{GOLD}'));o.append(T(P_(1.6,2500)[0],P_(1.6,2500)[1]+20,'R < 0',14,a='start',style=f'fill:{GOLD}'))
o.append(T(*P_(3,3),'flat',17,style=f'fill:{BLUE}'));o.append(T(P_(3,3)[0],P_(3,3)[1]+20,L('|R| nhỏ','|R| small'),14,style=f'fill:{BLUE}'))
tx=430
o.append(T(tx,60,'R = λ₁λ₂ − α(λ₁ + λ₂)²',18,a='start'))
o.append(T(tx,88,L('α = 0.05, ngưỡng |R| = 100, trục log','α = 0.05, threshold |R| = 100, log axes'),14,'hd mu','start'))
o.append(T(tx,135,L('λ₁ = λ₂ = λ:','λ₁ = λ₂ = λ:'),15,a='start'))
o.append(T(tx,160,'R = λ²(1 − 4α) > 0',16,a='start',style=f'fill:{RED}'))
o.append(T(tx,200,L('λ₂ ≈ 0:','λ₂ ≈ 0:'),15,a='start'))
o.append(T(tx,225,'R ≈ −αλ₁² < 0',16,a='start',style=f'fill:{GOLD}'))
o.append(T(tx,265,L('R đổi dấu khi λ₂ / λ₁ ≈ 0.056','R changes sign at λ₂ / λ₁ ≈ 0.056'),15,a='start'))
save('cv13-lambda',720,360,o,L('Mặt phẳng hai eigenvalue, hai trục chia log. Dải đỏ quanh đường chéo là corner, R dương. Hai vùng vàng sát hai trục, nơi một eigenvalue lớn gấp khoảng 18 lần cái kia trở lên, là edge, R âm. Góc dưới trái là vùng phẳng, R nhỏ.','The plane of the two eigenvalues on log axes. The red band around the diagonal is corner, R positive. The two gold regions near the axes, where one eigenvalue is about 18 times the other or more, are edges, R negative. The lower left is flat, R small.'),47)

# ---------- cv13-steps: Harris pipeline on a bright square
N=14
Img=np.zeros((N,N));Img[4:10,4:10]=1.0
def gauss(s):
    r=int(3*s+.5);x=np.arange(-r,r+1);k=np.exp(-x*x/(2*s*s));return k/k.sum()
def sep(im,k):
    p=len(k)//2;a=np.pad(im,p,mode='edge')
    t=np.array([[np.dot(a[y+p,x:x+2*p+1],k) for x in range(im.shape[1])] for y in range(im.shape[0])])
    a=np.pad(t,p,mode='edge')
    return np.array([[np.dot(a[y:y+2*p+1,x+p],k) for x in range(im.shape[1])] for y in range(im.shape[0])])
Sm=sep(Img,gauss(0.7))
P=np.pad(Sm,1,mode='edge')
Ix=(P[1:-1,2:]-P[1:-1,:-2])/2;Iy=(P[2:,1:-1]-P[:-2,1:-1])/2
Sxx=sep(Ix*Ix,gauss(1.0));Syy=sep(Iy*Iy,gauss(1.0));Sxy=sep(Ix*Iy,gauss(1.0))
R=Sxx*Syy-Sxy**2-0.05*(Sxx+Syy)**2
thr=0.1*R.max()
nms=np.zeros_like(R,bool)
for y in range(1,N-1):
    for x in range(1,N-1):
        if R[y,x]>thr and R[y,x]>=R[y-1:y+2,x-1:x+2].max():nms[y,x]=True
o=[];S=10.5
panels=[(Img,L('1. ảnh','1. image'),'gray'),(Ix*Ix,'2. Ix²','gray'),(Iy*Iy,'3. Iy²','gray'),(R,'4. R','div'),(nms,L('5. R > T, cực đại','5. R > T, local max'),'pts')]
for k,(A_,ttl,mode) in enumerate(panels):
    gx=18+k*142;gy=50
    mx=np.abs(A_).max() if mode!='pts' else 1
    for y in range(N):
        for x in range(N):
            v=A_[y,x]
            if mode=='gray':f=g(255*v/mx)
            elif mode=='div':
                t=v/mx
                f=f'color-mix(in srgb,{RED} {int(max(t,0)*100)}%,color-mix(in srgb,{BLUE} {int(max(-t,0)*100)}%,rgb(40,40,40)))'
            else:f=g(255*Img[y,x]*0.55)
            o.append(f'<rect x="{gx+x*S:.1f}" y="{gy+y*S:.1f}" width="{S:.1f}" height="{S:.1f}" class="s" style="fill:{f};stroke:none"/>')
    o.append(box(gx,gy,N*S,N*S,'var(--hair)',1))
    if mode=='pts':
        for y in range(N):
            for x in range(N):
                if nms[y,x]:o.append(dot(gx+x*S+S/2,gy+y*S+S/2,RED,5))
    o.append(T(gx+N*S/2,34,ttl,15))
    if k<4:o.append(arrow(gx+N*S+4,gy+N*S/2,gx+N*S+16,gy+N*S/2,'stroke-width:1.6',6))
o.append(T(18+3*142+N*S/2,gy+N*S+24,L('đỏ: R > 0, xanh: R < 0','red: R > 0, blue: R < 0'),13,'hd mu'))
o.append(T(360,gy+N*S+58,L('làm mượt, gradient, cộng trong cửa sổ Gaussian, tính R, giữ chỗ R lớn và là cực đại 3 × 3','smooth, gradients, sum in a Gaussian window, compute R, keep points where R is large and a 3 × 3 maximum'),14,'hd mu'))
save('cv13-steps',720,270,o,L('Năm bước Harris trên một hình vuông sáng: ảnh gốc, Ix bình phương sáng ở hai cạnh dọc, Iy bình phương sáng ở hai cạnh ngang, bản đồ R đỏ ở bốn góc và xanh dọc các cạnh, cuối cùng chỉ còn bốn điểm ở bốn góc.','The five Harris steps on a bright square: the image, Ix squared bright on the two vertical sides, Iy squared bright on the two horizontal sides, the R map red at the four corners and blue along the sides, and finally only four points at the four corners.'),49)

# ---------- cv13-scale: corner seen at two scales
o=[]
def arc_shape(cx,cy,r,sz):
    # rounded corner: horizontal line, quarter circle, vertical line
    pts=[(cx-sz,cy-r)]
    for i in range(0,31):
        a=math.radians(90-i*3);pts.append((cx+r*math.cos(a)-r,cy-r*math.sin(a)+0))
    pts.append((cx,cy+sz))
    return pts
# left panel: zoomed in (big radius), small windows see edges
cx,cy=260,110;r=150
pts=[(40,cy-40)]
for i in range(0,31):
    a=math.radians(90-i*3);pts.append((cx-r+r*math.cos(a),cy-40+r-r*math.sin(a)))
pts.append((cx,300))
o.append(poly(pts,f'stroke:{BLUE};stroke-width:3;fill:none'))
for t in (12,45,78):
    a=math.radians(90-t);px_,py_=cx-r+r*math.cos(a),cy-40+r-r*math.sin(a)
    o.append(box(px_-22,py_-22,44,44,GOLD,2.6))
o.append(T(160,320,L('phóng to: cửa sổ nào cũng chỉ thấy edge','zoomed in: each window sees only an edge'),15))
# right panel: zoomed out, one window sees the corner
cx2,cy2,r2=560,150,22
pts=[(440,cy2-r2)]
for i in range(0,31):
    a=math.radians(90-i*3);pts.append((cx2-r2+r2*math.cos(a),cy2-r2+r2-r2*math.sin(a)))
pts.append((cx2,270))
pts=[(440,cy2-r2)]+[(cx2-r2+r2*math.cos(math.radians(90-i*3)),cy2-r2*math.sin(math.radians(90-i*3))) for i in range(31)]+[(cx2,270)]
o.append(poly(pts,f'stroke:{BLUE};stroke-width:3;fill:none'))
o.append(box(cx2-36,cy2-r2-14,44,44,GOLD,2.6))
o.append(T(560,320,L('thu nhỏ: cùng cửa sổ đó thấy corner','zoomed out: the same window sees a corner'),15))
o.append(line(360,30,360,300,'stroke:var(--hair);stroke-dasharray:5 6'))
save('cv13-scale',720,335,o,L('Cùng một góc bo tròn ở hai tỷ lệ. Bên trái phóng to: mỗi cửa sổ vàng cùng kích thước chỉ thấy một đoạn cong gần như thẳng, Harris gọi là edge. Bên phải thu nhỏ: cả góc lọt vào một cửa sổ, Harris gọi là corner.','The same rounded corner at two scales. Left, zoomed in: each gold window of the same size sees an almost straight piece, Harris calls it an edge. Right, zoomed out: the whole bend fits in one window, Harris calls it a corner.'),51)

# ---------- cv13-norm: derivative of Gaussian response to a step, at three sigmas
o=[]
def gs(x,s):return math.exp(-x*x/(2*s*s))/(s*math.sqrt(2*math.pi))
X0,Y0,SX,SY=60,210,26,460
o.append(line(X0,Y0,X0+640,Y0,'stroke:var(--hair)'))
xs=[i/10 for i in range(-120,121)]
for s,col in [(1,RED),(2,GOLD),(4,BLUE)]:
    pts=[(X0+320+x*SX,Y0-gs(x,s)*SY) for x in xs]
    o.append(poly(pts,f'stroke:{col};stroke-width:2.6;fill:none'))
    pk=gs(0,s);yy=Y0-pk*SY;o.append(line(X0+320,yy,X0+452,yy,f'stroke:{col};stroke-width:1;stroke-dasharray:3 5'));o.append(T(X0+458,yy+5,f'σ = {s}: peak {pk:.3f}',14,a='start',style=f'fill:{col}'))
o.append(T(X0+20,40,L('đáp ứng của step edge với đạo hàm Gaussian','step edge filtered by a derivative of Gaussian'),15,a='start'))
o.append(T(X0+20,64,'peak = 1 / (σ√(2π))',16,a='start'))
o.append(T(X0+20,100,L('nhân với σ:','times σ:'),15,a='start'))
o.append(T(X0+20,124,L('cả ba peak = 0.399','all three peaks = 0.399'),15,a='start',style=f'fill:{OK}'))
o.append(T(X0+320,Y0+22,'x = 0',13,'hd mu'))
save('cv13-norm',720,240,o,L('Một step edge lọc bằng đạo hàm Gaussian ra đúng một Gaussian. Đỉnh của nó là 1 chia cho σ căn 2π: σ = 1 cho 0.399, σ = 2 cho 0.199, σ = 4 cho 0.100. Nhân với σ thì cả ba đỉnh bằng nhau.','A step edge filtered by a derivative of Gaussian gives exactly a Gaussian. Its peak is 1 over σ root 2π: 0.399 for σ = 1, 0.199 for σ = 2, 0.100 for σ = 4. Multiplying by σ makes all three peaks equal.'),53)

# ---------- cv13-curve: response vs sigma for a disk of radius 6
o=[];Rr=6
X0,Y0=80,260;SX,SY=62,280
def un(s):t=Rr*Rr/s/s;return (Rr*Rr/s**4)*math.exp(-t/2)
def nm(s):return s*s*un(s)
o.append(line(X0,Y0,X0+9*SX,Y0,'stroke-width:1.4'));o.append(line(X0,Y0,X0,30,'stroke-width:1.4'))
for s in range(1,10):o.append(T(X0+s*SX,Y0+20,s,13,'hd mu'))
o.append(T(X0+9*SX+10,Y0+5,'σ',16,'hd','start'))
ss=[0.8+i*0.02 for i in range(0,411)]
o.append(poly([(X0+s*SX,Y0-un(s)/0.07*0.32*SY) for s in ss],f'stroke:{GOLD};stroke-width:2.4;fill:none'))
o.append(poly([(X0+s*SX,Y0-nm(s)*SY) for s in ss],f'stroke:{BLUE};stroke-width:3;fill:none'))
sp=Rr/math.sqrt(2);o.append(line(X0+sp*SX,Y0,X0+sp*SX,Y0-nm(sp)*SY,f'stroke:{BLUE};stroke-dasharray:5 5'))
o.append(dot(X0+sp*SX,Y0-nm(sp)*SY,BLUE,6));o.append(T(X0+sp*SX+10,Y0-nm(sp)*SY-10,L('σ² × LoG: đỉnh tại σ = r/√2 ≈ 4.24','σ² × LoG: peak at σ = r/√2 ≈ 4.24'),15,a='start',style=f'fill:{BLUE}'))
o.append(dot(X0+3*SX,Y0-un(3)/0.07*0.32*SY,GOLD,6));o.append(T(X0+3*SX+10,Y0-un(3)/0.07*0.32*SY-10,L('LoG chưa chuẩn hóa: đỉnh lệch về σ = 3','plain LoG: peak pulled to σ = 3'),15,a='start',style=f'fill:{GOLD}'))
o.append(T(X0+8,44,L('|đáp ứng| tại tâm một đĩa bán kính r = 6','|response| at the centre of a disk of radius r = 6'),14,'hd mu','start'))
save('cv13-curve',720,290,o,L('Độ lớn đáp ứng LoG tại tâm một đĩa bán kính 6, vẽ theo σ. Đường vàng là LoG thường, đỉnh ở σ = 3, nhỏ hơn kích thước thật. Đường xanh là LoG nhân σ bình phương, đỉnh ở σ = 6 chia căn 2, khoảng 4.24. Hai đường vẽ theo hai thang khác nhau.','Size of the LoG response at the centre of a disk of radius 6, plotted against σ. Gold is the plain LoG, peaking at σ = 3, too small. Blue is the LoG times σ squared, peaking at σ = 6 over root 2, about 4.24. The two curves use different vertical scales.'),55)

# ---------- cv13-dog: LoG vs DoG profile
o=[]
s=1.0;k=1.6
def g1(x,s):return math.exp(-x*x/(2*s*s))/(2*math.pi*s*s)
def log_(x):return s*s*(x*x-2*s*s)/s**4*g1(x,s)
def dog(x):return (g1(x,k*s)-g1(x,s))/(k-1)
X0,Y0,SX,SY=360,95,52,520
o.append(line(X0-330,Y0,X0+330,Y0,'stroke:var(--hair)'))
xs=[i/50 for i in range(-300,301)]
o.append(poly([(X0+x*SX,Y0-log_(x)*SY) for x in xs],f'stroke:{BLUE};stroke-width:3;fill:none'))
o.append(poly([(X0+x*SX,Y0-dog(x)*SY) for x in xs],f'stroke:{RED};stroke-width:2.2;fill:none;stroke-dasharray:7 5'))
o.append(T(X0+150,Y0+120,'σ²∇²G',16,a='start',style=f'fill:{BLUE}'))
o.append(T(X0+150,Y0+144,'(G(kσ) − G(σ)) / (k − 1)',16,a='start',style=f'fill:{RED}'))
o.append(T(X0-320,40,L('lát cắt qua tâm, σ = 1, k = 1.6','slice through the centre, σ = 1, k = 1.6'),14,'hd mu','start'))
save('cv13-dog',720,290,o,L('Lát cắt qua tâm của hai bộ lọc: LoG đã chuẩn hóa (xanh, liền) và hiệu hai Gaussian chia cho k trừ 1 (đỏ, đứt nét). Hai đường gần trùng nhau: một hố âm ở giữa và hai vai dương hai bên.','A slice through the centre of two filters: the scale-normalized LoG (blue, solid) and the difference of two Gaussians divided by k minus 1 (red, dashed). The two nearly coincide: a negative dip in the middle and two positive shoulders.'),57)

# ---------- cv13-space: scale-space 26 neighbours
o=[];S=34
for k,(lab,dy) in enumerate([(L('σ nhỏ hơn','smaller σ'),0),('σ',1),(L('σ lớn hơn','larger σ'),2)]):
    gx=150+k*20;gy=40+k*96
    skew=lambda x,y:(gx+x*S+y*S*0.9,gy+y*S*0.5)
    for y in range(3):
        for x in range(3):
            q=[skew(x,y),skew(x+1,y),skew(x+1,y+1),skew(x,y+1)]
            fill=f'color-mix(in srgb,{RED} 70%,transparent)' if (k==1 and x==1 and y==1) else f'color-mix(in srgb,{BLUE} 22%,transparent)'
            o.append(poly(q,f'fill:{fill};stroke-width:1.2',True))
    o.append(T(gx-20,gy+44,lab,15,'hd mu','end'))
o.append(T(470,110,L('pixel đỏ được giữ nếu lớn hơn','the red pixel is kept if it beats'),15,a='start'))
o.append(T(470,136,L('cả 26 ô xanh: 8 cùng tầng,','all 26 blue cells: 8 on its level,'),15,a='start'))
o.append(T(470,162,L('9 tầng trên, 9 tầng dưới','9 above, 9 below'),15,a='start'))
o.append(T(470,200,L('vị trí (x, y) và σ cùng lúc','gives (x, y) and σ at once'),15,a='start',style=f'fill:{OK}'))
save('cv13-space',720,345,o,L('Ba tầng scale-space chồng lên nhau, mỗi tầng một lưới 3 nhân 3. Pixel đỏ ở tầng giữa là blob nếu đáp ứng của nó lớn hơn cả 26 hàng xóm: 8 ô cùng tầng, 9 ô tầng σ nhỏ hơn, 9 ô tầng σ lớn hơn.','Three scale-space levels stacked, each a 3 by 3 grid. The red pixel in the middle level is a blob if its response beats all 26 neighbours: 8 on its level, 9 at the smaller σ, 9 at the larger σ.'),59)

# ---------- cv13-ripple: a 1D box filtered by the second derivative of a Gaussian at two sigmas
o=[]
def gd(x,s):return -x/(s*s)*math.exp(-x*x/(2*s*s))/(s*math.sqrt(2*math.pi))
def resp(x,s):return s*s*(gd(x+8,s)-gd(x-8,s))
X0,SX=360,15.5
xs=[i/10 for i in range(-200,201)]
rows=[(70,'box'),(185,2),(310,8)]
for y0,kind in rows:
    o.append(line(X0-20*SX,y0,X0+20*SX,y0,'stroke:var(--hair)'))
for k in (-8,8):
    o.append(line(X0+k*SX,30,X0+k*SX,370,'stroke:var(--hair);stroke-dasharray:4 6'))
# row 1: box
y0=70;o.append(poly([(X0-20*SX,y0),(X0-8*SX,y0),(X0-8*SX,y0-40),(X0+8*SX,y0-40),(X0+8*SX,y0),(X0+20*SX,y0)],f'stroke:{BLUE};stroke-width:3;fill:none'))
o.append(T(X0,y0-48,L('blob, r = 8','blob, r = 8'),15,style=f'fill:{BLUE}'))
for y0,s,col,lab in [(185,2,GOLD,L('σ = 2: hai gợn rời nhau','σ = 2: two separate ripples')),(310,8,RED,L('σ = 8: hai bướu âm chồng lên nhau ở tâm','σ = 8: the two negative lobes add up at the centre'))]:
    vals=[resp(x,s) for x in xs];m=max(abs(v) for v in vals)
    o.append(poly([(X0+x*SX,y0-v/m*48) for x,v in zip(xs,vals)],f'stroke:{col};stroke-width:2.6;fill:none'))
    o.append(T(X0+20*SX-4,y0-56,lab,15,a='end',style=f'fill:{col}'))
for k in (-20,-8,0,8,20):o.append(T(X0+k*SX,385,str(k).replace('-','−'),13,'hd mu'))
save('cv13-ripple',720,400,o,L('Ba hàng chung trục x. Trên: một hộp sáng từ −8 tới 8. Giữa: lọc bằng đạo hàm bậc hai của Gaussian với σ = 2, ra hai gợn sóng tách rời ở hai edge, bướu dương phía ngoài, bướu âm phía trong, giữa hộp gần 0. Dưới: với σ = 8, hai bướu âm phía trong chồng lên nhau thành một cực tiểu sâu ở tâm.','Three rows sharing the x axis. Top: a bright box from −8 to 8. Middle: filtered by the second derivative of a Gaussian with σ = 2, two separate ripples at the two edges, positive lobe outside, negative lobe inside, about 0 in the middle. Bottom: with σ = 8 the two inner negative lobes add up into one deep minimum at the centre.'),61)
