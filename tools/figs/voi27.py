# Figures for src/posts/2026-12-30-VOI2027Solution.md (the interactive ones are in src/figs/Jobs.jsx and JobDeque.jsx)
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hdr import *
YEL='#F2C55C'
# .hd text has a tile-coloured outline (site.css). Some browsers paint outline and fill letter by
# letter, so each letter's outline eats the one before it. Labels on an empty background go without
# the outline; a label over a shape gets the outline as its own layer, with the plain text on top.
def L(x,y,t,size=20,cls='hd',style=''):return T(x,y,t,size,cls,style=style+(';' if style else '')+'stroke:none')
def over(x,y,t,size=20):return T(x,y,t,size).replace('<text ','<text aria-hidden="true" ')+L(x,y,t,size)
def box(x,y,w,h,fill=''):
    if fill:return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" class="s hx" style="fill:{fill}"/>'
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" class="s" style="stroke:var(--mute);stroke-dasharray:5 5"/>'
def brace(x1,x2,y,col):
    return f'<path d="M{x1} {y}L{x1} {y+10}L{x2} {y+10}L{x2} {y}" class="s" style="stroke:{col};stroke-width:2.2"/>'
# ---------- cong-viec-dp: ngày i làm thêm dem việc
o=[];X=lambda k:40+k*70;S=58
for k in range(9):
    o.append(box(X(k),44,S,50,'var(--ty)' if k<4 else YEL if k<7 else ''))
    if 4<=k<7:o.append(over(X(k)+S/2,76,'× i',20))
o.append(L((X(0)+X(3)+S)/2,28,'i − 1 ngày trước',19));o.append(L((X(4)+X(6)+S)/2,28,'ngày thứ i',19));o.append(L((X(7)+X(8)+S)/2,28,'chưa làm',18,'hd mu'))
o.append(brace(X(0),X(3)+S,106,'var(--mute)'));o.append(L((X(0)+X(3)+S)/2,142,'cnt việc',20))
o.append(brace(X(4),X(6)+S,106,'var(--mute)'));o.append(L((X(4)+X(6)+S)/2,142,'dem việc',20))
o.append(L((X(0)+X(3)+S)/2,172,'dp[i − 1][cnt]',19,style=f'fill:{BLUE}'))
o.append(L((X(4)+X(6)+S)/2,172,'+ i × tổng dem việc này',19,style=f'fill:{GOLD}'))
save('cong-viec-dp',700,192,o,'Sau i − 1 ngày đã xong cnt việc, ngày thứ i làm thêm dem việc và mỗi việc được nhân với i.',7)
