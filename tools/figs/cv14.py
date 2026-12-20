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
def box(x,y,w,h,col,sw=2,fill='none',rx=4):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" class="s" style="fill:{fill};stroke:{col};stroke-width:{sw}"/>'
def flow(o,items,y,x0,w,h,gap,cols):
    for i,(t1,t2) in enumerate(items):
        x=x0+i*(w+gap);col=cols[i%len(cols)]
        o.append(box(x,y,w,h,col,2.2,f'color-mix(in srgb,{col} 16%,transparent)',6))
        o.append(T(x+w/2,y+h/2-4,t1,15));o.append(T(x+w/2,y+h/2+16,t2,12,'hd mu'))
        if i<len(items)-1:o.append(arrow(x+w+3,y+h/2,x+w+gap-3,y+h/2,'stroke-width:1.8',7))

# ---------- cv14-steps: SIFT overview
o=[]
items=[(L('1. Scale space','1. Scale space'),L('Gaussian, octave','Gaussian, octaves')),('2. DoG',L('cực trị 26 hàng xóm','extrema, 26 neighbours')),(L('3. Localization','3. Localization'),L('Taylor, lọc','Taylor, filtering')),(L('4. Orientation','4. Orientation'),L('histogram 36 bin','36-bin histogram')),('5. Descriptor',L('4 × 4 × 8 = 128','4 × 4 × 8 = 128'))]
flow(o,items,40,14,126,70,16,[BLUE,BLUE,GOLD,RED,OK])
o.append(T(360,150,L('ra: (x, y, σ, θ) và một vector 128 chiều cho mỗi keypoint','output: (x, y, σ, θ) and a 128-number vector per keypoint'),15,'hd mu'))
save('cv14-steps',720,170,o,L('Năm bước của SIFT: dựng scale space bằng Gaussian theo từng octave, lấy DoG và tìm cực trị so với 26 hàng xóm, tinh chỉnh vị trí bằng Taylor và lọc điểm yếu, gán hướng bằng histogram 36 bin, cuối cùng dựng descriptor 128 số.','The five SIFT steps: build a Gaussian scale space octave by octave, take DoG and find extrema against 26 neighbours, refine the position with Taylor and drop weak points, assign an orientation with a 36-bin histogram, then build the 128-number descriptor.'),71)

# ---------- cv14-octaves: scale space as rows of images
o=[]
sig=[1.6*2**(i/3) for i in range(6)]
W,H,G=86,62,24;x0=40
o.append(T(x0,34,L('octave 1 (ảnh gấp đôi kích thước gốc)','octave 1 (image doubled in size)'),15,a='start'))
for i,s_ in enumerate(sig):
    x=x0+i*(W+G);y=48
    o.append(box(x,y,W,H,BLUE,2,f'color-mix(in srgb,{BLUE} {8+i*7}%,transparent)',4))
    o.append(T(x+W/2,y+H/2+5,f'σ = {s_:.2f}',13))
for i in range(5):
    x=x0+i*(W+G)+W/2+G/2+W/2-W/2;xc=x0+i*(W+G)+W+G/2
    o.append(line(xc-W/2+6,48+H+4,xc-6,48+H+22,'stroke:var(--hair)'));o.append(line(xc+W/2-6,48+H+4,xc+6,48+H+22,'stroke:var(--hair)'))
    o.append(box(xc-W/2,48+H+26,W,H*0.8,RED,2,f'color-mix(in srgb,{RED} 14%,transparent)',4))
    o.append(T(xc,48+H+26+H*0.4+5,f'DoG {i+1}',13,style=f'fill:{RED}'))
yb=48+H+26+H*0.8
o.append(T(x0+3*(W+G),yb+22,L('tìm cực trị ở DoG 2, 3, 4 (mỗi tầng cần một tầng trên và một tầng dưới)','extrema searched in DoG 2, 3, 4 (each needs a level above and below)'),13,'hd mu'))
xs3=x0+3*(W+G)+W/2
o.append(arrow(xs3,48+H+2,xs3-180,yb+56,'stroke-width:1.8;stroke-dasharray:5 4',8))
o.append(T(xs3-90,yb+44,L('σ = 3.20, bỏ bớt mỗi pixel thứ hai','σ = 3.20, drop every other pixel'),13,'hd mu','start'))
y2=yb+62
o.append(T(x0,y2-6,L('octave 2: nửa kích thước, σ = 3.2 tới 10.2','octave 2: half size, σ = 3.2 to 10.2'),14,a='start'))
for i in range(6):
    x=x0+i*(W/2+12);o.append(box(x,y2+4,W/2,H/2,BLUE,1.6,f'color-mix(in srgb,{BLUE} {8+i*7}%,transparent)',3))
o.append(T(470,y2+20,L('k = 2^(1/s), s = 3: k ≈ 1.26','k = 2^(1/s), s = 3: k ≈ 1.26'),14,a='start'))
o.append(T(470,y2+44,L('s + 3 = 6 ảnh, s + 2 = 5 DoG','s + 3 = 6 images, s + 2 = 5 DoG'),14,a='start'))
save('cv14-octaves',720,y2+70,o,L('Scale space của SIFT với s = 3 và σ₀ = 1.6. Octave 1 có 6 ảnh Gaussian, σ từ 1.6 tăng gấp k ≈ 1.26 mỗi tầng tới 5.08, trừ từng cặp liền nhau ra 5 ảnh DoG. Ảnh có σ = 3.2 được lấy mẫu cách một pixel để làm ảnh đầu của octave 2, nhỏ bằng một nửa.','The SIFT scale space with s = 3 and σ₀ = 1.6. Octave 1 has 6 Gaussian images, σ growing by k ≈ 1.26 per level from 1.6 to 5.08; subtracting neighbours gives 5 DoG images. The image with σ = 3.2 is subsampled by 2 to seed octave 2, half the size.'),73)

# ---------- cv14-taylor: parabola through three DoG samples
o=[];X0,Y0,SX,SY=200,300,150,700
D=[0.20,0.30,0.26];d1=(D[2]-D[0])/2;d2=D[2]-2*D[1]+D[0];xh=-d1/d2;Dh=D[1]+0.5*d1*xh
o.append(line(X0-1.6*SX,Y0,X0+1.8*SX,Y0,'stroke:var(--hair)'))
xs=[i/100 for i in range(-150,151)]
o.append(poly([(X0+x*SX,Y0-(D[1]+d1*x+0.5*d2*x*x)*SY) for x in xs],f'stroke:{BLUE};stroke-width:2.6;fill:none'))
for i,v in enumerate(D):
    x=X0+(i-1)*SX;o.append(line(x,Y0,x,Y0-v*SY,'stroke:var(--hair);stroke-dasharray:4 5'));o.append(dot(x,Y0-v*SY,GOLD,7))
    o.append(T(x,Y0-v*SY-14,f'{v:.2f}',14,style=f'fill:{GOLD}'));o.append(T(x,Y0+20,['−1','0','+1'][i],14,'hd mu'))
o.append(dot(X0+xh*SX,Y0-Dh*SY,RED,7));o.append(line(X0+xh*SX,Y0,X0+xh*SX,Y0-Dh*SY,f'stroke:{RED};stroke-dasharray:4 4'))
o.append(T(X0+xh*SX+6,Y0+20,'x̂',15,a='start',style=f'fill:{RED}'))
tx=470
o.append(T(tx,70,"D′ = (0.26 − 0.20) / 2 = 0.03",15,a='start'))
o.append(T(tx,100,"D″ = 0.26 − 2(0.30) + 0.20 = −0.14",15,a='start'))
o.append(T(tx,130,"x̂ = −D′ / D″ = 0.214",15,a='start',style=f'fill:{RED}'))
o.append(T(tx,155,"D(x̂) = 0.30 + ½(0.03)(0.214) = 0.3032",14,a='start',style=f'fill:{RED}'))
o.append(T(tx,190,L('|x̂| < 0.5: giữ sample này','|x̂| < 0.5: keep this sample'),14,'hd mu','start'))
o.append(T(tx,215,L('|D(x̂)| > 0.03: đủ contrast','|D(x̂)| > 0.03: enough contrast'),14,'hd mu','start'))
save('cv14-taylor',720,330,o,L('Ba sample DoG liền nhau 0.20, 0.30, 0.26. Parabola đi qua ba điểm có đỉnh tại x̂ = 0.214 bước về phía phải, giá trị tại đỉnh 0.3032. Đây là vị trí cực trị thật, mịn hơn lưới pixel.','Three neighbouring DoG samples 0.20, 0.30, 0.26. The parabola through them peaks at x̂ = 0.214 steps to the right, with value 0.3032. That is the true extremum, finer than the pixel grid.'),75)

# ---------- cv14-edge: (r+1)^2/r curve
o=[];X0,Y0,SX,SY=80,300,28,9
o.append(line(X0,Y0,X0+21*SX,Y0,'stroke-width:1.4'));o.append(line(X0,Y0,X0,Y0-30*SY,'stroke-width:1.4'))
for r in (1,5,10,15,20):o.append(T(X0+r*SX,Y0+20,r,13,'hd mu'))
for v in (4,12.1,20,30):o.append(T(X0-8,Y0-v*SY+5,('%g'%v),13,'hd mu','end'))
o.append(T(X0+21*SX,Y0-10,L('r = α / β','r = α / β'),15,'hd','end'))
o.append(T(X0+6,Y0-30*SY-8,'Tr(H)² / Det(H)',15,'hd','start'))
rs=[1+i*0.05 for i in range(0,381)]
o.append(poly([(X0+r*SX,Y0-((r+1)**2/r)*SY) for r in rs if (r+1)**2/r<=30.5],f'stroke:{BLUE};stroke-width:2.8;fill:none'))
o.append(line(X0,Y0-12.1*SY,X0+21*SX,Y0-12.1*SY,f'stroke:{RED};stroke-dasharray:7 6;stroke-width:1.6'))
o.append(T(X0+21*SX,Y0-12.1*SY-8,L('ngưỡng (10 + 1)² / 10 = 12.1','threshold (10 + 1)² / 10 = 12.1'),14,a='end',style=f'fill:{RED}'))
o.append(line(X0+10*SX,Y0,X0+10*SX,Y0-12.1*SY,'stroke:var(--hair);stroke-dasharray:4 5'))
o.append(dot(X0+1*SX,Y0-4*SY,GOLD,6));o.append(T(X0+1*SX+10,Y0-4*SY+18,L('r = 1: nhỏ nhất, 4','r = 1: minimum, 4'),13,a='start',style=f'fill:{GOLD}'))
o.append(T(X0+4*SX,Y0-24*SY,L('trên ngưỡng: giống edge, bỏ','above: edge-like, rejected'),14,a='start',style=f'fill:{RED}'))
o.append(T(X0+12*SX,Y0-5*SY,L('dưới ngưỡng: giữ','below: kept'),14,a='start',style=f'fill:{OK}'))
save('cv14-edge',720,330,o,L('Đồ thị Tr(H) bình phương chia Det(H) theo tỷ số hai eigenvalue r. Nhỏ nhất bằng 4 khi r = 1, tăng dần theo r. Với r = 10, ngưỡng là 12.1: keypoint nào vượt ngưỡng thì giống edge và bị bỏ.','Tr(H) squared over Det(H) against the eigenvalue ratio r. It is smallest, 4, at r = 1 and grows with r. With r = 10 the threshold is 12.1: keypoints above it look like edges and are dropped.'),77)

# ---------- cv14-orient: 36-bin histogram
o=[];X0,Y0,BW,SY=60,250,16.5,180
vals=[2,3,2,4,6,9,14,22,30,22,15,8,5,4,3,2,2,3,4,6,9,16,24,21,12,6,4,3,2,2,1,1,2,2,1,2]
mx=max(vals)
o.append(line(X0,Y0,X0+36*BW,Y0,'stroke-width:1.4'))
for i,v in enumerate(vals):
    col=RED if v==mx else (GOLD if v>=0.8*mx-1e-9 and vals[i-1]<v>vals[(i+1)%36] else BLUE)
    o.append(f'<rect x="{X0+i*BW+1.5:.1f}" y="{Y0-v/mx*SY:.1f}" width="{BW-3:.1f}" height="{v/mx*SY:.1f}" rx="2" class="s" style="fill:color-mix(in srgb,{col} 45%,transparent);stroke:{col};stroke-width:1.2"/>')
for d in (0,90,180,270,360):o.append(T(X0+d/10*BW,Y0+20,f'{d}°',13,'hd mu'))
o.append(line(X0,Y0-0.8*SY,X0+36*BW,Y0-0.8*SY,f'stroke:{GOLD};stroke-dasharray:6 5;stroke-width:1.5'))
o.append(T(X0+36*BW,Y0-0.8*SY-8,L('80% của đỉnh','80% of the peak'),13,a='end',style=f'fill:{GOLD}'))
o.append(T(X0+8.5*BW,Y0-SY-10,L('đỉnh: 80° tới 90°','peak: 80° to 90°'),14,style=f'fill:{RED}'))
o.append(T(X0+22.5*BW,Y0-0.8*SY-30,L('đỉnh thứ hai ≥ 80%: thêm một keypoint','second peak ≥ 80%: one more keypoint'),13,style=f'fill:{GOLD}'))
save('cv14-orient',720,280,o,L('Histogram hướng 36 bin, mỗi bin 10 độ, mỗi gradient góp phiếu bằng magnitude nhân trọng số Gaussian. Đỉnh cao nhất ở bin 80 tới 90 độ là hướng của keypoint. Đỉnh ở bin 220 tới 230 độ đạt 80% đỉnh chính nên sinh thêm một keypoint cùng vị trí với hướng đó.','A 36-bin orientation histogram, 10 degrees per bin, each gradient voting with its magnitude times a Gaussian weight. The highest peak, bin 80 to 90 degrees, is the keypoint orientation. The peak at 220 to 230 degrees reaches 80% of the main one, so a second keypoint is made at the same place with that orientation.'),79)

# ---------- cv14-desc: 16x16 gradients -> 4x4 cells of 8-bin histograms
o=[];N=16;S=17;gx,gy=30,40
rng=np.random.default_rng(3)
yy,xx=np.mgrid[0:N,0:N]
ang=np.arctan2(yy-5.0,xx-11.0)+0.6+0.35*rng.standard_normal((N,N))
mag=0.5+0.5*rng.random((N,N))
for y in range(N):
    for x in range(N):
        o.append(f'<rect x="{gx+x*S}" y="{gy+y*S}" width="{S}" height="{S}" class="s" style="fill:none;stroke:var(--hair);stroke-width:0.6"/>')
        cx,cy=gx+x*S+S/2,gy+y*S+S/2;L_=6.5*mag[y,x]
        o.append(line(cx-L_*math.cos(ang[y,x])*0.5,cy-L_*math.sin(ang[y,x])*0.5,cx+L_*math.cos(ang[y,x])*0.5,cy+L_*math.sin(ang[y,x])*0.5,f'stroke:{BLUE};stroke-width:1.3'))
for k in range(5):
    o.append(line(gx+k*4*S,gy,gx+k*4*S,gy+N*S,f'stroke:{GOLD};stroke-width:2'));o.append(line(gx,gy+k*4*S,gx+N*S,gy+k*4*S,f'stroke:{GOLD};stroke-width:2'))
o.append(dot(gx+8*S,gy+8*S,RED,5))
o.append(T(gx+N*S/2,gy-12,L('16 × 16 gradient quanh keypoint','16 × 16 gradients around the keypoint'),14))
o.append(arrow(gx+N*S+12,gy+N*S/2,gx+N*S+52,gy+N*S/2,'stroke-width:2.2',9))
hx=gx+N*S+66;C=68
for cy_ in range(4):
    for cx_ in range(4):
        x0,y0=hx+cx_*C,gy+cy_*C
        o.append(box(x0,y0,C,C,GOLD,1.4,'none',2))
        a=ang[cy_*4:cy_*4+4,cx_*4:cx_*4+4]%(2*math.pi);m=mag[cy_*4:cy_*4+4,cx_*4:cx_*4+4]
        h=np.zeros(8)
        for aa,mm in zip(a.ravel(),m.ravel()):h[int(aa//(math.pi/4))%8]+=mm
        h=h/h.max()
        ccx,ccy=x0+C/2,y0+C/2
        for b in range(8):
            th=b*math.pi/4;Lb=4+26*h[b]
            o.append(line(ccx,ccy,ccx+Lb*math.cos(th),ccy+Lb*math.sin(th),f'stroke:{RED};stroke-width:1.8'))
o.append(T(hx+2*C,gy-12,L('4 × 4 cell, mỗi cell một histogram 8 hướng','4 × 4 cells, one 8-direction histogram each'),14))
o.append(T(360,gy+N*S+30,L('16 cell × 8 bin = 128 số, xoay theo hướng keypoint trước khi đếm','16 cells × 8 bins = 128 numbers, rotated to the keypoint orientation before counting'),14,'hd mu'))
save('cv14-desc',720,350,o,L('Trái: lưới 16 nhân 16 gradient quanh keypoint, chia thành 4 nhân 4 cell bằng các đường vàng. Phải: mỗi cell gom 16 gradient của nó vào một histogram 8 hướng, vẽ thành ngôi sao 8 tia, tia dài là hướng có nhiều magnitude. Ghép 16 histogram được 128 số.','Left: a 16 by 16 grid of gradients around the keypoint, split into 4 by 4 cells by the gold lines. Right: each cell pools its 16 gradients into an 8-direction histogram, drawn as an 8-ray star, longer rays for directions with more magnitude. The 16 histograms give 128 numbers.'),81)

# ---------- cv14-ratio: ratio test
o=[];X0,SX=60,820
for row,(d1,d2,y,ok) in enumerate([(0.30,0.45,90,True),(0.40,0.44,220,False)]):
    o.append(line(X0,y,X0+0.55*SX,y,'stroke-width:1.4'))
    for v in (0,0.1,0.2,0.3,0.4,0.5):o.append(T(X0+v*SX,y+22,('%g'%v),12,'hd mu'))
    o.append(dot(X0,y,BLUE,7));o.append(T(X0,y-14,L('keypoint A','keypoint A'),13,style=f'fill:{BLUE}'))
    col=OK if ok else RED
    o.append(dot(X0+d1*SX,y,col,7));o.append(T(X0+d1*SX,y-14,f'd₁ = {d1:.2f}',13,style=f'fill:{col}'))
    o.append(dot(X0+d2*SX,y,'var(--mute)',7));o.append(T(X0+d2*SX,y-32,f'd₂ = {d2:.2f}',13,'hd mu'))
    for extra in (0.51,0.53):o.append(dot(X0+extra*SX,y,'var(--hair)',5))
    r=d1/d2
    o.append(T(X0+0.58*SX,y-4,f'd₁ / d₂ = {r:.2f}',15,a='start',style=f'fill:{col}'))
    o.append(T(X0+0.58*SX,y+20,L('< 0.8: nhận cặp' if ok else '> 0.8: bỏ, quá mơ hồ','< 0.8: accept' if ok else '> 0.8: reject, ambiguous'),14,a='start',style=f'fill:{col}'))
save('cv14-ratio',720,270,o,L('Hai trường hợp ratio test. Trên: hàng xóm gần nhất cách 0.30, gần nhì cách 0.45, tỷ số 0.67 nhỏ hơn 0.8 nên nhận. Dưới: 0.40 và 0.44, tỷ số 0.91, hai ứng viên gần như nhau nên bỏ.','Two ratio-test cases. Top: nearest neighbour at 0.30, second at 0.45, ratio 0.67 below 0.8, accepted. Bottom: 0.40 and 0.44, ratio 0.91, the two candidates are nearly tied, rejected.'),83)

# ---------- cv14-hogpipe
o=[]
items=[(L('Gamma, màu','Gamma, colour'),L('chuẩn hóa','normalize')),('Gradient','[−1, 0, 1]'),(L('Vote vào cell','Cell votes'),L('8 × 8 px, 9 bin','8 × 8 px, 9 bins')),(L('Chuẩn hóa block','Block norm'),L('2 × 2 cell, L2-Hys','2 × 2 cells, L2-Hys')),(L('Gom cả window','Collect window'),'64 × 128 → 3780'),('Linear SVM',L('người / không','person / not'))]
flow(o,items,40,10,104,70,13,[BLUE,BLUE,GOLD,RED,OK,OK])
save('cv14-hogpipe',720,130,o,L('Chuỗi HOG của Dalal và Triggs: chuẩn hóa gamma và màu, tính gradient bằng mask [−1, 0, 1], mỗi pixel bỏ phiếu vào histogram 9 bin của cell 8 nhân 8 pixel, chuẩn hóa contrast theo block 2 nhân 2 cell chồng lên nhau, gom mọi block trong window 64 nhân 128 thành vector 3780 số, rồi đưa vào linear SVM.','The Dalal and Triggs HOG chain: gamma and colour normalization, gradients with the mask [−1, 0, 1], each pixel votes into the 9-bin histogram of its 8 by 8 pixel cell, contrast normalization over overlapping blocks of 2 by 2 cells, all blocks of the 64 by 128 window collected into a 3780-number vector, then a linear SVM.'),85)

# ---------- cv14-hogwin: window, cells, blocks
o=[];C=17;gx,gy=40,22
for y in range(16):
    for x in range(8):
        o.append(f'<rect x="{gx+x*C}" y="{gy+y*C}" width="{C}" height="{C}" class="s" style="fill:none;stroke:var(--hair);stroke-width:0.8"/>')
o.append(box(gx,gy,8*C,16*C,'var(--ink,#333)',2,'none',2))
o.append(box(gx,gy,2*C,2*C,RED,3,f'color-mix(in srgb,{RED} 25%,transparent)',2))
o.append(box(gx+C,gy,2*C,2*C,GOLD,3,'none',2))
o.append(box(gx,gy+C,2*C,2*C,BLUE,2.4,'none',2))
tx=gx+8*C+40
lines=[(L('window 64 × 128 pixel','window 64 × 128 pixels'),''),(L('cell 8 × 8 pixel: 8 × 16 = 128 cell','cell 8 × 8 pixels: 8 × 16 = 128 cells'),''),(L('block 2 × 2 cell (16 × 16 pixel), bước 1 cell','block 2 × 2 cells (16 × 16 pixels), stride 1 cell'),''),(L('đỏ, vàng, xanh: ba block đầu, chồng lên nhau','red, gold, blue: the first three blocks, overlapping'),''),(L('số block: (8 − 1) × (16 − 1) = 105','blocks: (8 − 1) × (16 − 1) = 105'),''),(L('mỗi block: 4 cell × 9 bin = 36 số','each block: 4 cells × 9 bins = 36 numbers'),''),(L('vector: 105 × 36 = 3780 số','vector: 105 × 36 = 3780 numbers'),'')]
for i,(t,_) in enumerate(lines):
    o.append(T(tx,gy+40+i*34,t,15,a='start',style=f'fill:{OK}' if i==6 else ''))
save('cv14-hogwin',720,310,o,L('Window phát hiện người 64 nhân 128 pixel chia thành 8 nhân 16 cell, mỗi cell 8 nhân 8 pixel. Block gồm 2 nhân 2 cell, trượt mỗi lần một cell nên các block chồng lên nhau: ba block đầu tô đỏ, vàng, xanh. Có 7 nhân 15 bằng 105 block, mỗi block 36 số, tổng 3780.','The 64 by 128 pixel person window split into 8 by 16 cells of 8 by 8 pixels. A block is 2 by 2 cells and slides one cell at a time, so blocks overlap: the first three are red, gold and blue. There are 7 by 15 = 105 blocks of 36 numbers, 3780 in total.'),87)

# ---------- cv14-vote: bilinear vote into 9 unsigned bins
o=[];X0,Y0,BW=70,230,62
cent=[0,20,40,60,80,100,120,140,160]
v=[0,0,0,1.5,8.5,0,0,0,0]
o.append(line(X0,Y0,X0+9*BW,Y0,'stroke-width:1.4'))
for i,c in enumerate(cent):
    h=v[i]*17
    col=GOLD if i==4 else (BLUE if v[i] else 'var(--hair)')
    o.append(f'<rect x="{X0+i*BW+8}" y="{Y0-h:.1f}" width="{BW-16}" height="{max(h,1):.1f}" rx="3" class="s" style="fill:color-mix(in srgb,{col} 45%,transparent);stroke:{col};stroke-width:1.4"/>')
    o.append(T(X0+i*BW+BW/2,Y0+20,f'{c}°',13,'hd mu'))
    if v[i]:o.append(T(X0+i*BW+BW/2,Y0-h-8,('%g'%v[i]),15,style=f'fill:{col}'))
xa=X0+(77/20)*BW+BW/2
o.append(line(xa,40,xa,Y0,f'stroke:{RED};stroke-width:2;stroke-dasharray:5 4'))
o.append(T(xa,32,L('gradient θ = 77°, m = 10','gradient θ = 77°, m = 10'),15,style=f'fill:{RED}'))
o.append(T(X0+6.5*BW,80,L('77 cách 60 là 17, cách 80 là 3','77 is 17 from 60 and 3 from 80'),14,a='middle'))
o.append(T(X0+6.5*BW,106,L('bin 80 nhận 10 × 17/20 = 8.5','bin 80 gets 10 × 17/20 = 8.5'),14,a='middle',style=f'fill:{GOLD}'))
o.append(T(X0+6.5*BW,130,L('bin 60 nhận 10 × 3/20 = 1.5','bin 60 gets 10 × 3/20 = 1.5'),14,a='middle',style=f'fill:{BLUE}'))
save('cv14-vote',720,260,o,L('Một gradient góc 77 độ, magnitude 10, bỏ phiếu vào histogram 9 bin không dấu đặt ở 0, 20, ..., 160 độ. Nó nằm giữa bin 60 và bin 80, gần 80 hơn, nên bin 80 nhận 8.5 và bin 60 nhận 1.5.','One gradient at 77 degrees with magnitude 10 votes into a 9-bin unsigned histogram with bins at 0, 20, ..., 160 degrees. It lies between bins 60 and 80, closer to 80, so bin 80 gets 8.5 and bin 60 gets 1.5.'),89)
