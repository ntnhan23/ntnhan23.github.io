import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hdr import *
def line(x1,y1,x2,y2,style=''):
    st=f' style="{style}"' if style else ''
    return f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" class="s"{st}/>'
def dot(x,y,col,r=6):return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" class="s" style="fill:{col};stroke:{col}"/>'
def poly(pts,style='',close=False):
    return '<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+('Z' if close else '')+f'" class="s" style="{style}"/>'
def g(v):c=int(30+v*.85) if v<=255 else 255;return f'rgb({c},{c},{c})'
def cell(x,y,w,h,fill,lab='',size=16,dark=False,stroke=''):
    st=f';stroke:{stroke};stroke-width:3' if stroke else ''
    o=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" class="s" style="fill:{fill};stroke-width:1.2{st}"/>'
    if lab!='':o+=T(x+w/2,y+h/2+size*.34,lab,size,'hd',style='fill:#1c1c1c;stroke:none' if dark else 'fill:#f4f4f4;stroke:none')
    return o
# ---------- cv11-rig
o=[];O=(330,250)
def Pa(a,b):return O[0]-a*42,O[1]-b*42+a*14   # left wall: a along -x, b up
def Pb(a,b):return O[0]+a*42,O[1]-b*42+a*14   # right wall
for P_,n in [(Pa,4),(Pb,4)]:
    for i in range(n):
        for j in range(4):
            q=[P_(i,j),P_(i+1,j),P_(i+1,j+1),P_(i,j+1)]
            fill='color-mix(in srgb,var(--ink,#333) 55%,transparent)' if (i+j)%2==0 else 'transparent'
            o.append(poly(q,f'fill:{fill};stroke-width:1',True))
o.append(arrow(*O,*Pa(5.2,0),f'stroke:{BLUE};stroke-width:2.6'));o.append(T(Pa(5.2,0)[0]-6,Pa(5.2,0)[1]+20,'X',18,a='end',style=f'fill:{BLUE}'))
o.append(arrow(*O,*Pb(5.2,0),f'stroke:{BLUE};stroke-width:2.6'));o.append(T(Pb(5.2,0)[0]+6,Pb(5.2,0)[1]+20,'Y',18,a='start',style=f'fill:{BLUE}'))
o.append(arrow(*O,O[0],O[1]-215,f'stroke:{BLUE};stroke-width:2.6'));o.append(T(O[0]+10,O[1]-205,'Z',18,a='start',style=f'fill:{BLUE}'))
c=Pb(2,3);o.append(dot(*c,GOLD,8));o.append(line(c[0]+8,c[1]-4,506,118,f'stroke:{GOLD};stroke-width:1.4'));o.append(T(510,114,L('(X, Y, Z) đã biết','(X, Y, Z) known'),17,a='start',style=f'fill:{GOLD}'))
ix,iy,iw,ih=520,165,170,120
o.append(f'<rect x="{ix}" y="{iy}" width="{iw}" height="{ih}" rx="4" class="s" style="stroke-width:2"/>');o.append(T(ix+iw/2,iy+ih+22,L('ảnh chụp','the photo'),16,'hd mu'))
pt=(ix+112,iy+44);o.append(dot(*pt,RED,6));o.append(T(ix+iw/2,pt[1]+30,L('(u, v) đo trên ảnh','(u, v) measured'),16,a='middle',style=f'fill:{RED}'))
o.append(f'<path d="M{c[0]+10} {c[1]+6}Q{(c[0]+pt[0])/2} {c[1]+90} {pt[0]-8} {pt[1]+4}" class="s" style="stroke:{RED};stroke-width:1.8;stroke-dasharray:6 5"/>')
o.append(arrow(pt[0]-30,pt[1]+16,pt[0]-9,pt[1]+5,f'stroke:{RED};stroke-width:1.8',8))
o.append(T(360,392,L('mỗi góc ô cờ: 1 cặp điểm, 2 phương trình','each checker corner: 1 pair, 2 equations'),17))
save('cv11-rig',720,405,o,L('Vật mẫu calibration: hai bàn cờ vuông góc tạo thành một góc 3D, world frame đặt ở góc đó. Mỗi góc ô cờ có tọa độ 3D đã biết và một pixel đo trên ảnh, tức 2 phương trình.','A calibration target: two checkerboards at a right angle forming a 3D corner, with the world frame at that corner. Each checker corner has known 3D coordinates and a measured pixel, which gives 2 equations.'),21)
# ---------- cv11-fov
o=[];C=(60,190);S=0.25
o.append(dot(*C,'var(--art)',5));o.append(T(C[0],C[1]+26,'C',17,'hd mu'))
cols=[(400,RED,'77.3°'),(800,GOLD,'43.6°'),(1600,BLUE,'22.6°')]
for f,col,ang in cols:
    x=C[0]+f*S;h=320*S
    o.append(poly([C,(x,C[1]-h),(x,C[1]+h)],f'fill:color-mix(in srgb,{col} 12%,transparent);stroke:{col};stroke-width:2',True))
    o.append(line(x,C[1]-h,x,C[1]+h,f'stroke:{col};stroke-width:4'))
    o.append(T(x,C[1]-h-12,f'f = {f}',16,style=f'fill:{col}'))
    o.append(T(x+10,C[1]+h+22 if f!=1600 else C[1]+h+22,'FOV '+ang,16,a='start',style=f'fill:{col}'))
o.append(line(C[0],C[1],C[0]+430,C[1],'stroke:var(--hair);stroke-dasharray:4 6'))
o.append(T(520,80,L('cùng bề rộng ảnh W = 640','same image width W = 640'),17,a='start'))
o.append(T(520,110,'FOV = 2 tan⁻¹(W / 2f)',18,a='start'))
o.append(T(520,140,L('f lớn: nhìn hẹp, zoom vào','larger f: narrower, zoomed in'),16,'hd mu','start'))
save('cv11-fov',720,320,o,L('Nhìn từ trên xuống: cùng bề rộng ảnh W = 640, image plane đặt ở f = 400, 800, 1600 cho field of view 77.3, 43.6 và 22.6 độ.','Top view: with the same image width W = 640, an image plane at f = 400, 800, 1600 gives fields of view of 77.3, 43.6 and 22.6 degrees.'),23)
# ---------- cv11-vanish
o=[];s_=0.75;ox,oy=60,20
P_=lambda u,v:(ox+u*s_,oy+v*s_)
o.append(f'<rect x="{ox}" y="{oy}" width="{640*s_}" height="{480*s_}" rx="4" class="s" style="stroke-width:2"/>')
o.append(line(*P_(0,240),*P_(640,240),f'stroke:{OK};stroke-dasharray:7 6;stroke-width:1.6'));o.append(T(P_(640,240)[0]+8,P_(640,240)[1]+5,'horizon',16,a='start',style=f'fill:{OK}'))
for a,b,lab in [((120,440),(240,320),'L'),((520,440),(400,320),'R')]:
    o.append(line(*P_(*a),*P_(320,240),f'stroke:{BLUE};stroke-width:2.6'))
    for q in (a,b):
        p=P_(*q);o.append(dot(*p,BLUE,5))
        o.append(T(p[0]+(-10 if lab=='L' else 10),p[1]+18,f'({q[0]}, {q[1]})',14,a='end' if lab=='L' else 'start',style=f'fill:{BLUE}'))
vp=P_(320,240);o.append(dot(*vp,RED,7));o.append(T(vp[0],vp[1]-14,'(320, 240) = K d',16,style=f'fill:{RED}'))
o.append(T(632,120,L('hai ray song song','two parallel rails'),17,a='middle'));o.append(T(632,146,L('gặp nhau tại','meet at the'),17,a='middle'));o.append(T(632,172,'vanishing point',17,style=f'fill:{RED}'))
save('cv11-vanish',720,400,o,L('Ảnh 640 nhân 480: hai thanh ray qua các pixel (120, 440), (240, 320) và (520, 440), (400, 320) gặp nhau tại vanishing point (320, 240), nằm trên đường horizon v = 240.','A 640 by 480 image: two rails through pixels (120, 440), (240, 320) and (520, 440), (400, 320) meet at the vanishing point (320, 240), on the horizon line v = 240.'),25)
# ---------- cv12-noise
o=[];C_=38
import random
grids=[(L('gốc','original'),[[100]*5 for _ in range(5)]),
 ('Gaussian noise',[[97,103,101,98,104],[102,99,96,101,100],[100,105,98,103,97],[99,101,102,95,101],[103,98,100,102,99]]),
 ('salt and pepper',[[100,100,255,100,100],[100,100,100,100,100],[100,0,100,100,100],[100,100,100,100,255],[100,100,100,100,100]])]
for k,(title,G) in enumerate(grids):
    gx=30+k*235;o.append(T(gx+2.5*C_,28,title,18))
    for r in range(5):
        for c in range(5):
            v=G[r][c];hit=k==2 and v!=100
            o.append(cell(gx+c*C_,44+r*C_,C_,C_,g(v),v,13,dark=v>120,stroke=RED if hit else ''))
save('cv12-noise',720,250,o,L('Ba lưới 5 nhân 5 cùng nền 100. Lưới gốc toàn 100. Gaussian noise: mọi ô lệch vài đơn vị như 97, 103. Salt and pepper: gần hết vẫn 100, nhưng có hai ô 255 và một ô 0.','Three 5 by 5 grids around a flat 100. The original is all 100. Gaussian noise: every cell is off by a few, such as 97 or 103. Salt and pepper: almost all stay 100, but two cells are 255 and one is 0.'),27)
# ---------- cv12-zero
f=[20,28,16,26,18,60,64,58,62];s={i:(f[i-1]+2*f[i]+f[i+1])/4 for i in range(1,8)}
d1={i:s[i+1]-s[i] for i in range(1,7)};d2={i:d1[i+1]-d1[i] for i in range(1,6)}
o=[];X=lambda x:110+x*66
rows=[('f',{i:v for i,v in enumerate(f)},20,64,1.0,BLUE),('s',s,20,64,1.0,GOLD),("s′",d1,0,22,2.0,OK),("s″",d2,0,14,2.4,RED)]
ys=[70,175,280,385]
for (lab,vals,base,top,sc,col),y0 in zip(rows,ys):
    o.append(T(40,y0-10,lab,19,'hd mu'))
    if base==0: o.append(line(70,y0-10,X(8)+20,y0-10,'stroke:var(--hair)'))
    pts=[]
    for i,v in sorted(vals.items()):
        x=X(i) if lab in ('f','s') else X(i)+33 if lab=="s′" else X(i)+66
        y=(y0+20-(v-base)*1.25*sc*(64/ (top+0.001))*0.55) if base else y0-10-v*sc*1.4
        pts.append((x,y))
    o.append(poly(pts,f'stroke:{col};stroke-width:2.6;fill:none'))
    for (x,y),(i,v) in zip(pts,sorted(vals.items())):
        o.append(dot(x,y,col,4))
        if lab in ("s′","s″"): o.append(T(x,y-10 if v>=0 else y+20,('%g'%v).replace('-','−'),14,style=f'fill:{col}'))
xe=X(4)+33+33
o.append(line(xe,20,xe,420,f'stroke:{GOLD};stroke-width:1.6;stroke-dasharray:6 6'))
o.append(T(xe+8,462,L('đỉnh của s′ = chỗ s″ đổi dấu','peak of s′ = where s″ changes sign'),16,a='middle',style=f'fill:{GOLD}'))
save('cv12-zero',720,475,o,L('Bốn đồ thị chung trục x: hàng pixel f có noise, bản làm mượt s, s phẩy có một đỉnh 20, và s hai phẩy đổi dấu từ 11 sang âm 9 đúng tại chỗ đó.','Four plots sharing the x axis: the noisy row f, its smoothed version s, s prime with a single peak of 20, and s double prime flipping from 11 to minus 9 at the same place.'),29)
# ---------- cv12-nms-dir
o=[];S=40
dirs=[('0°',[(1,0),(1,2)],(1,0)),('45°',[(0,0),(2,2)],(1,1)),('90°',[(0,1),(2,1)],(0,1)),('135°',[(0,2),(2,0)],(-1,1))]
for k,(lab,nb,v) in enumerate(dirs):
    gx=30+k*175;gy=50
    o.append(T(gx+1.5*S,32,lab,19))
    for r in range(3):
        for c in range(3):
            fill='color-mix(in srgb,var(--gold-t) 60%,transparent)' if (r,c)==(1,1) else 'color-mix(in srgb,var(--ty) 45%,transparent)' if (r,c) in nb else 'transparent'
            o.append(f'<rect x="{gx+c*S}" y="{gy+r*S}" width="{S}" height="{S}" class="b hx" style="fill:{fill}"/><rect x="{gx+c*S}" y="{gy+r*S}" width="{S}" height="{S}" class="s" style="stroke-width:1.2"/>')
    cx,cy=gx+1.5*S,gy+1.5*S;n=math.hypot(*v);ux,uy=v[0]/n,v[1]/n
    o.append(arrow(cx-ux*52,cy-uy*52,cx+ux*58,cy+uy*58,f'stroke:{RED};stroke-width:2.6',10))
o.append(T(360,215,L('mũi tên đỏ: hướng gradient (trục y chỉ xuống)','red arrow: gradient direction (y points down)'),16,a='middle',style=f'fill:{RED}'))
o.append(T(360,240,L('ô vàng: pixel đang xét, ô xanh: hai hàng xóm đem so','gold: the pixel, blue: the two neighbours it is compared with'),16,'hd mu'))
save('cv12-nms-dir',720,260,o,L('Bốn lưới 3 nhân 3 cho bốn hướng đã làm tròn 0, 45, 90, 135 độ. Ô giữa là pixel đang xét, hai ô tô xanh là hai hàng xóm nằm dọc theo hướng gradient: trái phải, chéo trên trái và dưới phải, trên dưới, chéo trên phải và dưới trái.','Four 3 by 3 grids for the rounded directions 0, 45, 90 and 135 degrees. The centre is the pixel, the two blue cells are the neighbours along the gradient: left and right, top left and bottom right, top and bottom, top right and bottom left.'),31)
# ---------- cv12-psi-s
o=[];sq=(50,70,140)
x0,y0,w=sq
o.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{w}" class="s" style="stroke-width:2.6;stroke:{BLUE}"/>')
o.append(dot(x0,y0,GOLD,7));o.append(T(x0-8,y0-12,L('bắt đầu','start'),15,a='middle',style=f'fill:{GOLD}'))
for a,b in [((x0+40,y0-16),(x0+100,y0-16)),((x0+w+16,y0+40),(x0+w+16,y0+100)),((x0+100,y0+w+16),(x0+40,y0+w+16)),((x0-16,y0+100),(x0-16,y0+40))]:
    o.append(arrow(*a,*b,f'stroke:{RED};stroke-width:2',9))
o.append(T(x0+w/2,y0+w+50,L('cạnh 10, chiều kim đồng hồ','side 10, clockwise'),15,'hd mu'))
PX=lambda s_:300+s_*9.5;PY=lambda p:60+(-p)*0.85
o.append(line(PX(0),PY(0)-10,PX(0),PY(-300),'stroke:var(--hair)'));o.append(line(PX(0),PY(0),PX(42),PY(0),'stroke:var(--hair)'))
for p in (0,-90,-180,-270): o.append(T(PX(0)-8,PY(p)+5,f'{p}°'.replace('-','−'),14,'hd mu','end'))
for s_ in (10,20,30,40): o.append(T(PX(s_),PY(0)-8,s_,14,'hd mu'))
o.append(T(PX(42)+6,PY(0)+5,'s',16,'hd mu','start'));o.append(T(PX(0)+10,PY(-300)+4,'ψ',17,'hd mu','start'))
def stair(off,col,style):
    pts=[];p=0+off
    for k in range(4):
        pts+= [(PX(k*10),PY(p)),(PX(k*10+10),PY(p))];p-=90
    return poly(pts,f'stroke:{col};fill:none;{style}')
o.append(stair(0,BLUE,'stroke-width:3'))
o.append(stair(30,GOLD,'stroke-width:1.8;stroke-dasharray:6 5'));o.append(T(PX(35),PY(-240)-10,L('xoay 30°','rotated 30°'),15,a='middle',style=f'fill:{GOLD}'))
save('cv12-psi-s',720,330,o,L('Bên trái là hình vuông cạnh 10, đi theo chiều kim đồng hồ từ góc trên trái. Bên phải là Ψ-s plot của nó: bốn bậc nằm ngang ở 0, âm 90, âm 180, âm 270 độ, mỗi bậc dài 10. Đường đứt nét vàng là plot khi xoay hình 30 độ, dịch lên 30 độ.','Left, a square of side 10 walked clockwise from the top left corner. Right, its Ψ-s plot: four flat steps at 0, minus 90, minus 180 and minus 270 degrees, each 10 long. The dashed gold line is the plot after rotating the square by 30 degrees, shifted up by 30.'),33)
# ---------- cv12-hough
o=[];pl=Plane(100,250,48,(0,4),(0,4));o+=pl.axes()
a,b=pl.P(0,0),pl.P(4,4);o.append(line(*a,*b,f'stroke:{BLUE};stroke-width:2;stroke-dasharray:7 5'))
for (x,y),col in [((1,1),BLUE),((2,2),BLUE),((3,3),BLUE),((3,1),RED)]:
    p=pl.P(x,y);o.append(dot(*p,col,7));o.append(T(p[0]+10,p[1]+(18 if col==RED else -8),f'({x}, {y})',14,a='start',style=f'fill:{col}'))
n0=pl.P(0,0);n1=pl.P(-0.9,0.9)
o.append(arrow(*n0,*n1,f'stroke:{GOLD};stroke-width:2.4',9));o.append(T(n1[0]-36,n1[1]-12,'θ = 135°',15,a='start',style=f'fill:{GOLD}'))
o.append(T(pl.P(4,4)[0]-6,pl.P(4,4)[1]-10,'y = x',16,a='end',style=f'fill:{BLUE}'))
TX,TY=370,40;cw,rh=86,34
heads=['ρ','0°','45°','90°','135°'];rhos=['−1.41','0','1','1.41','2','2.83','3','4.24']
votes={('0','135°'):3,('1','0°'):1,('2','0°'):1,('3','0°'):2,('1.41','45°'):1,('2.83','45°'):2,('4.24','45°'):1,('1','90°'):2,('2','90°'):1,('3','90°'):1,('−1.41','135°'):1}
for j,h in enumerate(heads):o.append(T(TX+j*cw*0.8+20,TY,h,15,'hd mu'))
for i,r in enumerate(rhos):
    y=TY+14+i*rh
    o.append(T(TX+20,y+22,r,14,'hd mu'))
    for j,h in enumerate(heads[1:]):
        x=TX+(j+1)*cw*0.8-10;v=votes.get((r,h),0);hit=v==3
        o.append(f'<rect x="{x}" y="{y}" width="{cw*0.8-6}" height="{rh-4}" rx="3" class="s" style="stroke-width:1;fill:{"color-mix(in srgb,var(--ok) 55%,transparent)" if hit else "transparent"}"/>')
        if v:o.append(T(x+(cw*0.8-6)/2,y+21,v,15,style=f'fill:{OK}' if hit else ''))
o.append(T(TX+190,TY+14+8*rh+20,L('accumulator: ô (135°, 0) được 3 phiếu','accumulator: cell (135°, 0) gets 3 votes'),15,a='middle',style=f'fill:{OK}'))
save('cv12-hough',720,372,o,L('Bên trái: ba pixel (1, 1), (2, 2), (3, 3) nằm trên đường y = x và một pixel noise (3, 1), pháp tuyến của đường có θ = 135 độ, ρ = 0. Bên phải: bảng accumulator theo θ và ρ, ô (135 độ, 0) có 3 phiếu, nhiều nhất.','Left: three pixels (1, 1), (2, 2), (3, 3) on the line y = x and a noise pixel (3, 1); the line normal has θ = 135 degrees and ρ = 0. Right: the accumulator over θ and ρ, where the cell (135 degrees, 0) has 3 votes, the most.'),35)
