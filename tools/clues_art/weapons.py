"""十件兇器：同一組三階金色＋深藍描邊（和人物、地點同一種墨色）＋刻線，32px 仍認得出來
執行 python3 tools/clues_art/weapons.py，直接寫進 src/clues/art/"""
import math
from common import num as N, save
L="#fff3c2";M="#f8cf4c";G="#e6a82a";K="#a96a14";I="#062230"
def wrap(g,s,o=7):  # 先用整組輪廓墊一層深藍描邊，再畫本體
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><g%s><use href="#a" stroke="%s" stroke-width="%s" stroke-linejoin="round"/><g id="a">%s</g></g></svg>'%(' transform="%s"'%g if g else "",I,N(o),s)
def p(f,d,x=""): return '<path fill="%s"%s d="%s"/>'%(f," "+x if x else "",d)
def st(c,w,d,x=""): return '<path fill="none" stroke="%s" stroke-width="%s"%s d="%s"/>'%(c,N(w)," "+x if x else "",d)
def c(f,x,y,r,ry=None): return '<ellipse fill="%s" cx="%s" cy="%s" rx="%s" ry="%s"/>'%(f,N(x),N(y),N(r),N(ry or r)) if ry else '<circle fill="%s" cx="%s" cy="%s" r="%s"/>'%(f,N(x),N(y),N(r))
R='stroke-linecap="round" stroke-linejoin="round"'
def tube(w,d,o=7): return st(I,w+o,d,R)+st(M,w,d,R)+st(L,w*.28,d,R+' transform="translate(-1 -1.2)"')
def en(d,w=2,col=None): return st(col or K,w,d,'stroke-linecap="round"')   # 刻線
def bez(*q): return lambda t:tuple((1-t)**3*q[0][k]+3*t*(1-t)**2*q[1][k]+3*t*t*(1-t)*q[2][k]+t**3*q[3][k] for k in (0,1))
def limb(fs,w,a=-1,b=1,n=16):  # 粗細會變的弓臂：w(t) 是半寬，a～b 取橫切面的一段（亮面、暗面）
    P=[f(i/n) for f in fs for i in range(n+1)][:]; T=[(j+i/n)/len(fs) for j in range(len(fs)) for i in range(n+1)]; lo=[];hi=[]
    for i,(x,y) in enumerate(P):
        x0,y0=P[max(0,i-1)]; x1,y1=P[min(len(P)-1,i+1)]; l=math.hypot(x1-x0,y1-y0) or 1; nx,ny=-(y1-y0)/l,(x1-x0)/l; h=w(T[i])
        lo.append((x+nx*h*a,y+ny*h*a)); hi.append((x+nx*h*b,y+ny*h*b))
    return "M"+"L".join("%s %s"%(N(x),N(y)) for x,y in lo+hi[::-1])+"z"
def fan(x,y,r0,r1,a0,a1,n,w=2,col=None):  # 裝飾藝術的扇形刻線
    return en("".join("M%s %sL%s %s"%(N(x+r0*math.cos(t)),N(y+r0*math.sin(t)),N(x+r1*math.cos(t)),N(y+r1*math.sin(t))) for t in [math.radians(a0+(a1-a0)*i/(n-1)) for i in range(n)]),w,col)

def dagger():
    s=p(M,"M120 236 102 184 104 110h32l2 74z")+p(L,"M120 236 102 184 104 110h10l1 82z")+p(G,"M120 236 138 184 136 110h-9l-1 82z")+p(K,"M117.8 112h4.4v76l-2.2 16-2.2-16z")+en("M109 116l5 14M131 116l-5 14M108 124l4 12M132 124l-4 12",1.8)
    s+=p(M,"M70 90c-10-4-18 6-12 14 5 7 14 5 18 0 12 8 26 12 44 12s32-4 44-12c4 5 13 7 18 0 6-8-2-18-12-14-12 6-24 10-50 10s-38-4-50-10z")+p(L,"M70 91c12 6 24 10 50 10s38-4 50-10c3 0 5 1 6 2-14 8-30 13-56 13s-42-5-56-13c1-1 3-2 6-2z")+c(K,66,98,3)+c(K,174,98,3)
    s+=p(M,"M108 42h24l3 58h-30z")+p(L,"M111 42h6l-2 58h-6z")+p(G,"M127 42h5l3 58h-6z")
    for i in range(6): s+=p(K,"M%s %sl%s-6v3.8l-%s 6z"%(N(108-i*.0+[0,-.4,-.9,-1.3,-1.8,-2.2][i]),51+i*9,N(24+i*.9),N(24+i*.9)))
    s+=p(M,"M102 36h36l-4 8h-28z")+p(L,"M102 36h36l-1.4 2.8h-33.2z")+c(M,120,20,18)+p(L,"M120 2a18 18 0 0 0-17 12 20 20 0 0 1 17-8 20 20 0 0 1 17 8 18 18 0 0 0-17-12z")+c(K,120,20,12)+c("#c9202c",120,20,9.4)+p("#8c1018","M111 22a9.4 9.4 0 0 0 18 0c-5 4-13 4-18 0z")+c("#ffb3a8",116.6,16.4,2.8)
    return wrap("translate(120 120) scale(.96) translate(-120 -119)",s)
def sword():
    s=p(M,"M120-34 136 4 133 164h-26L104 4z")+p(L,"M120-34 104 4l3 160h8L114 2z")+p(G,"M120-34 136 4l-3 160h-7L126 2z")+p(K,"M117.6 4 120-8l2.4 12-.6 128h-3.6z")+en("M109.4 158l4-14M130.6 158l-4-14M109 148l3.4-12M131 148l-3.4-12",1.8)
    s+=p(M,"M72 164c-2-6-12-4-12 5s10 11 12 5l8 3h80l8-3c2 6 12 4 12-5s-10-11-12-5l-8-3H80z")+p(L,"M80 161h80l6 2.4v2.8H74v-2.8z")+p(K,"M80 173h80l-2 3H82z")+p(M,"M120 156l14 13-14 13-14-13z")+p(L,"M120 156l14 13h-28z")+c("#c9202c",120,169,5)+c("#ffb3a8",118.4,167.4,1.6)
    s+=p(M,"M110 182h20l2 46h-24z")+p(L,"M112 182h5l-1 46h-5z")+p(G,"M126 182h4l2 46h-5z")
    for i in range(5): s+=p(K,"M%s %dl%s-5.4v3.8l-%s 5.4z"%(N(109.8-i*.4),192+i*9,N(20.4+i*.8),N(20.4+i*.8)))
    s+=p(M,"M105 226h30v6h-30z")+p(L,"M105 226h30v2.4h-30z")+c(M,120,246,16)+p(L,"M120 230a16 16 0 0 0-15 11 18 18 0 0 1 30 0 16 16 0 0 0-15-11z")+c(K,120,247,9)+c(M,120,247,6.4)+fan(120,252,1,8,-160,-20,5,1.4)
    return wrap("translate(120 120) rotate(43) scale(.88) translate(-120 -112)",s,7.6)
def axe():
    s=p(M,"M108 10h26l-3 112c1 38 6 68 14 100 3 12-4 18-16 18s-19-5-18-16c3-34 2-66 0-102z")+p(L,"M111 10h6l-1 112c1 38 2 70-1 112-3-2-5-6-4-10 3-34 2-66 0-102z")+p(G,"M127 10h7l-3 112c1 38 6 68 14 100 2 8-1 14-6 16-8-38-13-76-13-116z")
    s+=en("M122 94c0 40 1 64 5 90M119 120c0 24 0 40 1 56",1.7)+"".join(p(K,"M%s %dl%s-7v4l-%s 7z"%(N(110.6),190+i*9,N(26+i*2),N(26+i*2))) for i in range(4))+c(I,128,231,3)
    s+=p(K,"M113 13h5v8h-5zM124 13h5v8h-5z")
    s+=p(M,"M92 24l46-4c26 2 48-8 70-28 16 38 16 94-2 132-18-24-42-38-70-42l-44-4c-5-18-5-36 0-54z")+p(G,"M89 60c28 0 56 3 80 16 16 9 28 24 37 48-18-24-42-38-70-42l-44-4c-2-6-3-12-3-18z")+p(L,"M92 24l46-4c26 2 48-8 70-28l3 8c-23 21-46 29-73 27l-47 4z")
    s+=p(L,"M208-8c16 38 16 94-2 132-3-5-7-9-11-13 14-34 14-74 1-108 4-3 8-7 12-11z")+en("M196 3c13 34 13 74-1 108",2.4)+en("M104 22c-4 18-4 38 0 56M136 20c3 20 3 42 0 62",2.4)+fan(142,51,10,38,-34,34,7,2.2)+en("M150 41c4 6 4 14 0 20",2)
    return wrap("translate(118 122) rotate(28) scale(.94) translate(-140 -116)",s,7.4)
def revolver():
    s=p(M,"M86 84c-18 10-30 26-38 46-10 24-18 50-24 72-2 7 1 11 8 11h40c7 0 10-4 9-11-3-22 0-40 12-58 6-10 10-18 12-26l-6-26z")+p(G,"M34 200c6-22 12-42 20-62 6-15 14-27 26-36 12 14 12 28 4 40-12 18-16 38-14 58z")+p(L,"M86 84c-18 10-30 26-38 46-10 24-18 50-24 72-1 3 0 6 1 8 3-2 4-5 5-8 6-22 13-46 22-68 8-19 18-33 34-42z")
    s+=en("M34 200c6-22 12-42 20-62 6-15 14-27 26-36 12 14 12 28 4 40-12 18-16 38-14 58z",2)+en("M50 168l22 6M46 180l24 5M55 156l20 7",1.6)+c(M,70,126,7)+c(K,70,126,4.4)+c(L,68.8,124.6,1.8)
    s+=tube(6.5,"M106 126c-4 28 8 40 26 40s28-14 24-40")+p(M,"M128 124c5 14 2 24-7 30l7 4c11-8 14-20 11-34z")
    s+=p(M,"M88 80c-8-2-12-10-20-14-5-2-10 0-14-2 4-10 16-10 24-6s12 8 22 6l4 12z")+p(L,"M54 64c4-10 16-10 24-6s12 8 22 6l1 4c-12 2-18-4-25-7-8-3-16-3-22 3z")
    s+=p(M,"M86 78 98 62h66v4h8v50c-10 2-14 8-18 14h-48c-14-2-24-12-28-26-3-10 0-18 8-26z")+p(L,"M98 62h66v4h8v3H96l-8 10-2-1z")+p(G,"M78 104c6 12 16 18 30 18h52c4-3 8-5 12-6v0c-10 2-14 8-18 14h-48c-14-2-24-12-28-26z")
    s+=p(I,"M102 68h52v48h-52z")+p(M,"M107 66h42c4 16 4 36 0 52h-42c-4-16-4-36 0-52z")+p(L,"M107 66h42l1.6 8h-45.2z")+p(G,"M105.4 108h45.2l-1.6 10h-42z")+p(K,"M116 80h28c4 0 4 8 0 8h-28c-5 0-5-8 0-8zM116 96h28c4 0 4 8 0 8h-28c-5 0-5-8 0-8z")+en("M108 68c-2.6 16-2.6 32 0 48",2)+c(K,92,104,3)+c(K,164,108,3)+en("M162 72v26",2)
    s+=p(M,"M172 64h92v22h-92z")+p(L,"M172 64h92v5.4h-92z")+p(G,"M172 79h92v7h-92z")+en("M178 74h74",1.8)+p(M,"M260 61h9v28h-9z")+p(L,"M260 61h9v5h-9z")+p(I,"M269 66h3v17h-3z")+p(M,"M240 64l5-12h13v12z")+en("M250 54v8",1.6)
    s+=p(M,"M172 92h66v10h-66z")+p(L,"M172 92h66v3.2h-66z")+p(M,"M234 89h9v16h-9z")+p(G,"M234 99h9v6h-9z")
    return wrap("translate(120 120) rotate(-8) scale(.86) translate(-147 -134)",s,7.8)
def rifle():
    s=p(M,"M-8 24 60-10c10-5 20-4 30-4h108c6 0 9 4 9 9s-3 9-9 10l-76 8c-12 2-20 2-27 9-8 10-16 14-28 20L10 70c-5 2-9 1-11-4l-11-32c-1-5 0-8 4-10z")+p(G,"M-5 56 56 28c12-5 20-10 28-19 7-7 14-8 26-9l80-6c8-1 14-2 17-2-1 7-3 12-9 13l-76 8c-12 2-20 2-27 9-8 10-16 14-28 20L10 70c-5 2-9 1-11-4z")+p(L,"M-8 24 60-10c10-5 20-4 30-4h20l-3 5H90c-9 0-17-1-26 3L-9 31c-1-3-1-5 1-7z")
    s+=p(K,"M-8 24l7-3.5C0 34 5 52 15 67.6L10 70c-5 2-9 1-11-4l-11-32c-1-5 0-8 4-10z")+en("M12 32l40-19M16 46l36-17M28 52l22-11",1.7)
    s+=tube(5,"M96 20c-4 20 6 27 17 26s19-10 14-31",6.4)+p(M,"M110 14c4 9 3 15-1 22l6 2c6-8 7-15 4-25z")
    s+=p(M,"M124-26h172v12H124z")+p(L,"M124-26h172v4h-172z")+p(I,"M124-14.4h83v2.8h-83z")+p(M,"M88-28h46v17H88z")+p(L,"M88-28h46v5H88z")+p(I,"M101-21h26v6h-26z")+p(L,"M103-19.6h20v2.4h-20z")
    s+=p(M,"M92-20 78-4l6 5 15-15z")+c(M,79,2,7.2)+c(L,77,0,2.6)+p(M,"M180-28h9v34l-9 1z")+p(K,"M187-28h2.4v34l-2.4.4z")+p(M,"M280-26v-10h8v10zM292-28h8v16h-8z")+p(L,"M292-28h8v4h-8z")+p(M,"M140-26l5-9h14v9z")+en("M214-18h62",1.7)
    return wrap("translate(120 122) rotate(-35) scale(.86) translate(-144 -8)",s,7.8)
def candelabrum():
    def flame(x,y,k=1): return p(M,"M%s %sc%s %s %s %s 0 %sc%s %s %s %s 0 %sz"%(N(x),N(y),N(15*k),N(17*k),N(12*k),N(34*k),N(36*k),N(-12*k),N(-2*k),N(-15*k),N(-19*k),N(-36*k)))+p("#fffdf0","M%s %sc%s %s %s %s 0 %sc%s %s %s %s 0 %sz"%(N(x),N(y+14*k),N(7*k),N(8*k),N(6*k),N(18*k),N(19*k),N(-6*k),N(-1*k),N(-7*k),N(-11*k),N(-19*k)))+p(K,"M%s %sh2.4v8h-2.4z"%(N(x-1.2),N(y+31*k)))
    def candle(x,y,h,w=24): return p("#fffdf0","M%s %sh%sv%sh-%sz"%(N(x-w/2),N(y),N(w),N(h),N(w)))+p("#f3dfae","M%s %sh%sv%sh-%sz"%(N(x+w*.14),N(y),N(w*.36),N(h),N(w*.36)))+p("#fffdf0","M%s %sh5v%sc0 4-5 4-5 0z"%(N(x-w/2+3),N(y),N(h*.4)))
    def cup(x,y,w): return p(M,"M%s %sh%sv7h-%sz"%(N(x-w/2),N(y),N(w),N(w)))+p(L,"M%s %sh%sv2.6h-%sz"%(N(x-w/2),N(y),N(w),N(w)))+p(G,"M%s %sh%sc-2 12-8 16-14 18h-%sc-6-2-12-6-14-18z"%(N(x-w*.36),N(y+7),N(w*.72),N(max(1,w*.72-28))))
    A="M120 148c-12-16-24 18-44 18-16 0-24-14-24-34M120 148c12-16 24 18 44 18 16 0 24-14 24-34"
    s=st(I,17,A,R)+st(G,10,A,R)+st(M,6.4,A,R)+st(L,1.8,A,R+' transform="translate(0 -2)"')
    s+=tube(4.4,"M84 160c-10-2-12-14-3-15 6 0 7 7 2 8M156 160c10-2 12-14 3-15-6 0-7 7-2 8",6)
    s+=p(M,"M111 110h18l-3 78h-12z")+p(L,"M113 110h5l-1 78h-3z")+c(M,120,150,13,9)+c(L,116,147,5,3)+p(M,"M104 186h32l-4 10h-24z")+p(M,"M110 196h20c2 14 12 20 26 24H84c14-4 24-10 26-24z")+p(L,"M110 196h6c0 12-8 20-22 24H84c14-4 24-10 26-24z")+p(G,"M76 220h88v10H76z")+p(L,"M76 220h88v3.4H76z")
    for x in (52,188): s+=cup(x,108,44)+candle(x,64,44)+flame(x,24)
    s+=en("M98 222c8-4 14-10 16-20M142 222c-8-4-14-10-16-20M120 200v20",1.8)+en("M117 160v22M123 160v22",1.6)
    return wrap("translate(120 120) scale(.97) translate(-120 -117)",s+cup(120,88,46)+candle(120,40,48,26)+flame(120,2,.98),6.4)
def bow():
    up,dn=bez((82,20),(98,50),(164,52),(168,116)),bez((168,116),(168,172),(116,188),(106,226)); w=lambda t:2.6+7.6*math.sin(math.pi*min(1,max(0,t)))**.8
    s=st(I,7.4,"M84 22 56 124 108 224",R)+st(L,3,"M84 22 56 124 108 224",R)
    s+=tube(4.6,"M83 22c-8-12-2-22 7-20 8 3 5 14-3 11M106 224c-2 12 6 19 14 14 6-5 0-14-6-9",6.6)
    s+=p(M,limb([up,dn],w))+p(L,limb([up,dn],w,-.95,-.45))+p(G,limb([up,dn],w,.35,1))
    s+=p(K,"M156 90l24-2 4 28-3 28-24-2c3-18 3-34-1-52z")+"".join(p(M,"M%s %sl24-2 .6 4.4-24 2z"%(N(157.4+[0,1,1.4,1,.2][i]),96+i*9.4)) for i in range(5))
    s+=en("M122 50l-5 9M134 60l-7 8M145 73l-8 6M144 170l-8-6M134 181l-7-8M124 192l-5-8",1.8)
    s+=p(M,"M34 120h172v9H34z")+p(L,"M34 120h172v3.2H34z")+p(K,"M34 126.4h172v2.6H34z")+p(M,"M200 105l42 19.5-42 19.5 9-19.5z")+p(L,"M200 105l42 19.5h-33z")+en("M211 124.5h20",1.8)
    s+=p(M,"M50 120 36 104H4l14 16zM50 129l-14 16H4l14-16z")+p(L,"M50 120 36 104h-9l14 16zM50 129l-14 16h-9l14-16z")+p(M,"M18 119.4h34v10.2H18z")+en("M14 108l11 11M22 108l11 11M14 141l11-11M22 141l11-11",1.8)
    return wrap("translate(120 122) rotate(-9) scale(.93) translate(-122 -121)",s,7.6)
def rope():
    def twist(P,w,cl=False):
        d="M"+" ".join("%s %s"%(N(x),N(y)) for x,y in P)+("z" if cl else ""); s=st(I,w+8,d,R)+st(K,w+3,d,R)+st(M,w,d,R); n=len(P); e="";f=""; acc=0
        for i in range(1,n):
            (x0,y0),(x1,y1)=P[i-1],P[i]; l=math.hypot(x1-x0,y1-y0); acc+=l
            if acc>=11.5:
                acc=0; a=math.atan2(y1-y0,x1-x0); ux,uy=math.cos(a),math.sin(a); vx,vy=-uy,ux; h=w*.5
                q=lambda u,v:(x1+ux*u+vx*v,y1+uy*u+vy*v); A=q(-4.6,-h);B=q(-1,0);C=q(4.6,h); e+="M%s %sQ%s %s %s %s"%tuple(N(v) for v in (*A,*q(-3.4,-h*.1),*B))+"Q%s %s %s %s"%tuple(N(v) for v in (*q(3.4,h*.1),*C))
                A=q(-.6,-h*.72);B=q(2.4,-h*.1); f+="M%s %sL%s %s"%tuple(N(v) for v in (*A,*B))
        return s+st(K,2.2,e)+st(L,2.4,f,'stroke-linecap="round"')
    def ell(cx,cy,rx,ry,rot,a0,a1,n=110):
        r=math.radians(rot); o=[]
        for i in range(n+1): t=math.radians(a0+(a1-a0)*i/n); x,y=rx*math.cos(t),ry*math.sin(t); o.append((cx+x*math.cos(r)-y*math.sin(r),cy+x*math.sin(r)+y*math.cos(r)))
        return o
    def bz(*p): return [tuple((1-t)**3*p[0][k]+3*t*(1-t)**2*p[1][k]+3*t*t*(1-t)*p[2][k]+t**3*p[3][k] for k in (0,1)) for t in [i/60 for i in range(61)]]
    s=twist(ell(134,96,92,50,-20,0,360),14,True)+twist(ell(130,108,84,42,-20,0,360),14,True)
    s+=twist(bz((58,146),(44,166),(34,176),(18,196)),14)+twist(bz((76,140),(74,170),(64,194),(66,222)),14)
    s+=twist(bz((36,118),(54,124),(70,140),(88,160)),15)+twist(bz((86,122),(74,136),(58,146),(46,160)),15)
    for x,y,a in ((18,196,40),(66,222,-4)): s+='<g transform="translate(%d %d) rotate(%d)">'%(x,y,a)+p(K,"M-9-4H9v7H-9z")+p(M,"M-8 3H8l3 13-5-3-3 4-3-4-3 4-3-4-5 3z")+"</g>"
    return wrap("translate(120 120) scale(.94) translate(-122 -128)",s,5)
def dart():
    s=p(I,"M120-2c24 26 34 60 28 96-3 20-12 34-24 46h-8c-12-12-21-26-24-46-6-36 4-70 28-96z")
    for i in range(7):
        y=34+i*14; w=[14,19,22,24,23,20,15][i]; s+=p(M if i%2 else L,"M120 %dl%d-%d 1 4.6-%d %dz"%(y+12,w,w*.9,w+1,w*.9+2))+p(M if i%2 else L,"M120 %dl-%d-%d-1 4.6 %d %dz"%(y+12,w,w*.9,w+1,w*.9+2))
    s+=p(I,"M115.6 6h8.8v140h-8.8z")+p(M,"M117.4 10h5.2v134h-5.2z")
    s+=p(I,"M102 138h36c4 6 4 14 0 20h-6l6 24H102l6-24h-6c-4-6-4-14 0-20z")+p(M,"M105 141h30c3 5 3 9 0 14h-30c-3-5-3-9 0-14z")+p(L,"M107 143h12v4h-13z")+p(G,"M111 158h18l5 21h-28z")+p(L,"M112 158h5l-2 21h-8z")
    s+=p(I,"M102 180h36l-18 62z")+p(M,"M107 183h26l-13 48z")+p(L,"M107 183h12v42z")
    return wrap("translate(120 120) rotate(40) translate(-120 -121)",s,2)
def crossbow():
    le,ri=bez((120,50),(84,48),(52,64),(34,92)),bez((120,50),(156,48),(188,64),(206,92)); w=lambda t:8.6-5.8*t
    s=st(I,7.4,"M32 92 120 156 208 92",R)+st(L,3,"M32 92 120 156 208 92",R)
    s+=tube(4.8,"M35 91c-8 12-22 10-22-1 1-9 13-9 13-1M205 91c8 12 22 10 22-1-1-9-13-9-13-1",6.6)
    s+=p(M,limb([le],w))+p(L,limb([le],w,.4,.95))+p(G,limb([le],w,-1,-.4))+p(M,limb([ri],w))+p(L,limb([ri],w,-.95,-.4))+p(G,limb([ri],w,.4,1))+en("M92 50l4 11M76 57l6 10M62 67l7 8M148 50l-4 11M164 57l-6 10M178 67l-7 8",1.8)
    s+=p(M,"M106 34h28l1 122 5 56c1 14-7 22-20 22s-21-8-20-22l5-56z")+p(L,"M106 34h6l-1 122-4 68c-5-3-7-7-7-12l5-56z")+p(G,"M134 34l1 122 5 56c1 9-3 16-9 19l-3-75-1-122z")+p(I,"M115.6 40h8.8v104l-4.4 12-4.4-12z")
    s+=p(M,"M118 44h4v84h-4z")+p(L,"M120 24l7 22h-14z")+p(K,"M101 42h38v7h-38zM103 62h34v6h-34z")+p(M,"M101 42h38v2.6h-38zM103 62h34v2.4h-34z")
    s+=p(M,"M110 34h20l-4-9h-12z")+c(M,120,13,11)+p(L,"M120 2a11 11 0 0 0-10 7 13 13 0 0 1 20 0 11 11 0 0 0-10-7z")+c(M,120,156,12)+c(K,120,156,7)+c(L,118,154,2.4)+en("M110 178h20M109.4 186h21.2M108.8 194h22.4",2.2)+c(I,120,216,4.4)+fan(120,232,6,14,-160,-20,5,1.6)
    return wrap("translate(120 120) scale(.97) translate(-120 -118.5)",s,6.6)
ALL=["dagger","revolver","axe","rifle","candelabrum","bow","rope","dart","sword","crossbow"]
if __name__=="__main__":
    for n in ALL: save(n,globals()[n]())
