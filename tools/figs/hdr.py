import math,sys,os,re
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from rough import roughen
OUT=os.path.join(HERE,'..','..','src','posts','figures','')
EN=os.environ.get('LANG_FIG')=='en';L=lambda vi,en:en if EN else vi;SUF='-en' if EN else ''
BLUE='var(--ty)';RED='var(--num)';GOLD='var(--gold-t)';OK='var(--ok)'
def T(x,y,s,size=20,cls='hd',a='middle',style=''):
    st=f' style="{style}"' if style else ''
    return f'<text x="{x:.1f}" y="{y:.1f}" class="{cls}" font-size="{size}" text-anchor="{a}"{st}>{s}</text>'
def arrow(x1,y1,x2,y2,style='',head=11):
    dx,dy=x2-x1,y2-y1;Ln=math.hypot(dx,dy);ux,uy=dx/Ln,dy/Ln;nx,ny=-uy,ux
    h1=(x2-ux*head+nx*head*.55,y2-uy*head+ny*head*.55);h2=(x2-ux*head-nx*head*.55,y2-uy*head-ny*head*.55)
    st=f' style="{style}"' if style else ''
    return f'<path d="M{x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}" class="s"{st}/><path d="M{h1[0]:.1f} {h1[1]:.1f}L{x2:.1f} {y2:.1f}L{h2[0]:.1f} {h2[1]:.1f}" class="s"{st}/>'
def save(name,w,h,body,label,seed):
    svg=f'<svg class="sc" role="img" aria-label="{label}" viewBox="0 0 {w} {h}">'+''.join(body)+'</svg>'
    # SVG collapses runs of spaces in text; keep the gaps the label was written with
    svg=re.sub(r'(<(?:text|tspan)\b[^>]*>)([^<]*)',lambda m:m.group(1)+re.sub(r' {2,}',lambda g:' '+'\u00a0'*(len(g.group(0))-1),m.group(2)),svg)
    open(OUT+name+SUF+'.svg','w').write(roughen(svg,seed=seed)+'\n');print(name+SUF)
class Plane:
    def __init__(s,ox,oy,u,xr,yr):s.ox,s.oy,s.u,s.xr,s.yr=ox,oy,u,xr,yr
    def P(s,x,y):return s.ox+x*s.u,s.oy-y*s.u
    def axes(s,ticks=True):
        o=[];x0,y0=s.P(s.xr[0],0);x1,_=s.P(s.xr[1],0);_,ya=s.P(0,s.yr[0]);_,yb=s.P(0,s.yr[1])
        for k in range(s.xr[0],s.xr[1]+1):
            x,_=s.P(k,0);o.append(f'<path d="M{x} {ya}L{x} {yb}" class="s" style="stroke:var(--hair);stroke-width:1"/>')
        for k in range(s.yr[0],s.yr[1]+1):
            _,y=s.P(0,k);o.append(f'<path d="M{x0} {y}L{x1} {y}" class="s" style="stroke:var(--hair);stroke-width:1"/>')
        o.append(f'<path d="M{x0} {s.oy}L{x1} {s.oy}M{s.ox} {ya}L{s.ox} {yb}" class="s"/>')
        if ticks:
            for k in range(s.xr[0],s.xr[1]+1):
                if k: x,_=s.P(k,0);o.append(T(x,s.oy+20,k,15,'hd mu'))
            for k in range(s.yr[0],s.yr[1]+1):
                if k: _,y=s.P(0,k);o.append(T(s.ox-10,y+5,k,15,'hd mu','end'))
        return o
    def vec(s,a,b,x,y,style):
        p,q=s.P(a,b),s.P(x,y);return arrow(*p,*q,style)

