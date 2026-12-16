"""從參考圖取出材質與圖案（3 倍解析度）。輸出到 src/brew/img/"""
import numpy as np, cv2, os
from PIL import Image
rng=np.random.default_rng(3)
P=cv2.imread("/tmp/ref/phone.png"); A=cv2.imread("/tmp/ref/sheet.png")
OUT="/home/claude/jubaopen/src/brew/img/"; os.makedirs(OUT,exist_ok=True)
def save(name,im,q=86):
    if im.shape[2]==4: pil=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA))
    else: pil=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2RGB))
    pil.save(OUT+name+".webp","WEBP",quality=q,method=6); print(name,im.shape[1],"x",im.shape[0],round(os.path.getsize(OUT+name+".webp")/1024),"KB")
def lum(b): return cv2.cvtColor(b,cv2.COLOR_BGR2GRAY).astype(np.float32)
# ── 材質合成（image quilting）：從乾淨的小塊拼出大張，保留原本的顆粒 ──
def quilt(srcs,W,H,bs=48,ov=16,wrap=True,tol=.12):
    srcs=[s.astype(np.float32) for s in srcs]; step=bs-ov; nx=-(-(W+ov)//step)+1; ny=-(-(H+ov)//step)+1
    out=np.zeros((ny*step+ov,nx*step+ov,3),np.float32); first={}
    for j in range(ny):
        for i in range(nx):
            y,x=j*step,i*step; best=[]
            for _ in range(70):
                s=srcs[rng.integers(len(srcs))]; sy=rng.integers(0,s.shape[0]-bs+1); sx=rng.integers(0,s.shape[1]-bs+1); b=s[sy:sy+bs,sx:sx+bs]; e=0
                if i: e+=((b[:,:ov]-out[y:y+bs,x:x+ov])**2).sum()
                if j: e+=((b[:ov]-out[y:y+ov,x:x+bs])**2).sum()
                best.append((e,b))
            best.sort(key=lambda t:t[0]); b=best[rng.integers(0,3)][1] if (i or j) else best[0][1]
            m=np.ones((bs,bs),np.float32)
            if i:
                e=((b[:,:ov]-out[y:y+bs,x:x+ov])**2).sum(2); m[:,:ov]=np.minimum(m[:,:ov],cut(e))
            if j:
                e=((b[:ov]-out[y:y+ov,x:x+bs])**2).sum(2).T; m[:ov]=np.minimum(m[:ov],cut(e).T)
            m=cv2.GaussianBlur(m,(3,3),0)[...,None] if (i or j) else m[...,None]
            out[y:y+bs,x:x+bs]=out[y:y+bs,x:x+bs]*(1-m)+b*m
    return out[:H,:W]
def cut(e):
    h,w=e.shape; c=e.copy()
    for y in range(1,h):
        p=np.pad(c[y-1],1,constant_values=1e12); c[y]+=np.minimum(np.minimum(p[:-2],p[1:-1]),p[2:])
    m=np.zeros((h,w),np.float32); x=int(c[-1].argmin())
    for y in range(h-1,-1,-1):
        m[y,x:]=1
        if y: lo=max(0,x-1); x=lo+int(c[y-1,lo:x+2].argmin())
    return m
def tile(im,f): # 讓左右、上下可以接起來
    h,w=im.shape[:2]; a=np.linspace(0,1,f)[None,:,None]; im=im.copy(); im[:,:f]=im[:,:f]*a+im[:,-f:]*(1-a); im=im[:,:-f]; a=np.linspace(0,1,f)[:,None,None]; im[:f]=im[:f]*a+im[-f:]*(1-a); return im[:-f]
# 木紋
w=[P[1300:1425,880:1110],P[1442:1566,880:1110],P[1584:1700,1000:1110]]
wood=tile(quilt(w,960,960,60,20),48); low=cv2.GaussianBlur(wood,(0,0),60); wood=np.clip(wood-low+low.mean((0,1)),0,255).astype(np.uint8); save("wood",wood,72); print("木紋平均色",wood.mean((0,1))[::-1].round())
# 金色紙、深藍綠紙
def even(im,s=26): l=cv2.GaussianBlur(im.astype(np.float32),(0,0),s); return np.clip(im-l+l.mean((0,1)),0,255)
G=P[1828:2052,50:1120]; T=P[2078:2292,50:1120]
g=[even(G[34:190,128:222]),even(G[34:190,878:940])]; t=[even(T[34:98,128:298]),even(T[34:98,778:935]),even(T[34:180,128:208]),even(T[34:180,862:935])]
gold=tile(quilt(g,420,420,44,16),36); save("gold",gold.astype(np.uint8),80); teal=tile(quilt(t,420,420,52,18),36); save("teal",teal.astype(np.uint8),80)
# 五種類別的名稱底：沿用深藍綠紙的顆粒，換成參考圖的底色
L=lum(teal.astype(np.uint8)); n=(L/L.mean())[...,None]
for k,h in dict(green="27402f",gold="4a2d17",blue="16343b",red="551d22",purple="3d2b52").items():
    c=np.array([int(h[i:i+2],16) for i in (4,2,0)],np.float32); save("plate-"+k,np.clip(c*(n**.9),0,255).astype(np.uint8),78)
np.save("/tmp/kit/gold.npy",gold); np.save("/tmp/kit/teal.npy",teal)

# ── 單色圖案：用亮度差當透明度，顏色交給 CSS（mask）或直接上色 ──
from skimage import measure
def alpha(b,lo,hi,inv=False):
    l=lum(b); a=np.clip((l-lo)/(hi-lo),0,1); return 1-a if inv else a
def mono(name,b,lo,hi,inv=False,color=(0,0,0),clean=8,post=None,main=0):
    a=alpha(b,lo,hi,inv)
    n,lab,st,_=cv2.connectedComponentsWithStats((a>.35).astype(np.uint8),8)
    keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>=clean]); keep=cv2.dilate(keep.astype(np.uint8),np.ones((3,3)))
    a=a*keep
    if main:
        big=cv2.dilate((a>.3).astype(np.uint8),np.ones((main,main))); n,lab,st,_=cv2.connectedComponentsWithStats(big,8); i=1+int(st[1:,4].argmax()); a=a*(lab==i)
    if post is not None: a=a*post
    ys,xs=np.where(a>.2); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; a=a[y0:y1,x0:x1]
    o=np.zeros(a.shape+(4,),np.uint8); o[...,:3]=color; o[...,3]=(a*255).astype(np.uint8); save(name,o,90); return a
# 烏鴉（實心、輪廓）
mono("raven-full",P[60:140,736:826],70,170,clean=20,main=1)
mono("raven-line",P[60:140,866:962],62,130,clean=8,main=3)
# 葉枝：按鈕上的（墨線、金色）、牌角的
mono("sprig-ink",P[1880:2036,72:178],95,60,inv=False,clean=12) if False else mono("sprig-ink",P[1882:2034,72:176],70,120,inv=True,clean=12,main=5)
mono("sprig-gold",P[2126:2278,72:172],88,140,clean=12,main=5)
mono("sprig-card",P[300:432,297:410],95,150,clean=30,main=3)
# 背景的植物與星象
def faint(name,b,clean=40):
    l=lum(b); h=l-cv2.GaussianBlur(l,(0,0),40); a=np.clip((h-9)/26,0,1); a=cv2.GaussianBlur(a,(0,0),.5)
    n,lab,st,_=cv2.connectedComponentsWithStats((a>.28).astype(np.uint8),8); keep=np.isin(lab,[i for i in range(1,n) if st[i,4]>=clean and st[i,3]>5]).astype(np.uint8); a=a*cv2.dilate(keep,np.ones((3,3)))
    o=np.zeros(a.shape+(4,),np.uint8); o[...,3]=(a*255).astype(np.uint8); save(name,o,84)
faint("plant-l",P[725:1095,36:246]); faint("plant-r",P[690:1095,925:1138]); faint("sky-l",P[365:735,36:266]); faint("sky-r",P[365:725,904:1134])
# ── 彩色小圖示：去掉木紋底 ──
def cutout(name,b,thr=58,pad=4,S=1,k=5):
    l=lum(b); m=(l>thr).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((k,k)))
    n,lab,st,_=cv2.connectedComponentsWithStats(m,8); i=1+int(st[1:,4].argmax()); m=(lab==i).astype(np.uint8)
    ff=np.zeros((m.shape[0]+2,m.shape[1]+2),np.uint8); inv=np.pad(1-m,1,constant_values=1); cv2.floodFill(inv,None,(0,0),2); m=(inv[1:-1,1:-1]!=2).astype(np.float32)
    a=cv2.GaussianBlur(m,(0,0),.9); a=np.clip((a-.35)/.5,0,1); ys,xs=np.where(a>.1); y0,y1,x0,x1=max(0,ys.min()-1),ys.max()+2,max(0,xs.min()-1),xs.max()+2
    o=np.dstack([b,(a*255).astype(np.uint8)])[y0:y1,x0:x1]; save(name,o,90)
cutout("res-r",P[2348:2454,380:462]); cutout("res-w",P[2346:2452,532:622]); cutout("res-g",P[2344:2454,694:780]); cutout("res-gold",P[2352:2450,846:952],k=7); cutout("res-vial",P[2346:2454,1032:1084]); cutout("crown",P[1196:1262,268:362],thr=70)

# 停在鍋子和櫃子上的黑烏鴉（和進度用的金色烏鴉分開）
b=A[1488:1574,742:816]; a=alpha(b,60,120,inv=True); n,lab,st,_=cv2.connectedComponentsWithStats((a>.4).astype(np.uint8),8); i=1+int(st[1:,4].argmax()); a=a*cv2.dilate((lab==i).astype(np.uint8),np.ones((3,3))); ys,xs=np.where(a>.3)
save("raven-perch",np.dstack([b,(a*255).astype(np.uint8)])[ys.min():ys.max()+1,xs.min():xs.max()+1],92)
# ── 九宮格：牌框、按鈕、倒數條 ──
def solid(b,thr=62,k=7):
    m=cv2.morphologyEx((lum(b)>thr).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((k,k))); n,lab,st,_=cv2.connectedComponentsWithStats(m,8); m=(lab==1+int(st[1:,4].argmax())).astype(np.uint8)
    inv=np.pad(1-m,1,constant_values=1); cv2.floodFill(inv,None,(0,0),2); return (inv[1:-1,1:-1]!=2).astype(np.uint8)
def nine(name,b,c,tx,ty,wx,wy,band,fill=None,thr=62,feather=3.,q=90):
    """c：角的大小；tx,wx：上下邊取樣的位置和寬；ty,wy：左右邊；band：框的厚度"""
    b=cv2.copyMakeBorder(b,4,4,4,4,cv2.BORDER_REPLICATE); m=solid(b,thr); ys,xs=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; b=b[y0:y1,x0:x1]; m=m[y0:y1,x0:x1]
    d=cv2.distanceTransform(np.pad(m,1),cv2.DIST_L2,5)[1:-1,1:-1]; ring=np.clip((band-d)/feather+.5,0,1); out=np.clip(d-.6,0,1); h,w=m.shape
    ix=np.r_[0:c,tx:tx+wx,w-c:w]; iy=np.r_[0:c,ty:ty+wy,h-c:h]; B=b[np.ix_(iy,ix)].astype(np.float32); R=ring[np.ix_(iy,ix)][...,None]; O=out[np.ix_(iy,ix)]
    k=B.shape[0]//2
    for Z in (B,R,O): Z[-k:]=Z[:k][::-1]
    if fill is None: al=O*R[...,0]
    else:
        f=np.tile(fill,(2,2,1))[:B.shape[0],:B.shape[1]]; B=B*R+f*(1-R); al=O
    save(name,np.dstack([np.clip(B,0,255).astype(np.uint8),(al*255).astype(np.uint8)]),q); return B.shape
print(nine("frame-card",P[274:1184,268:904],54,300,440,120,120,15))
print(nine("btn-gold",P[1824:2058,44:1126],54,470,78,240,70,17,gold*np.array([.93,.93,.94])))
print(nine("btn-teal",P[2072:2298,44:1126],54,470,78,240,70,17,teal,thr=50))
print(nine("frame-timer",P[190:254,44:954],30,300,26,200,6,10))
# 頭像圓框
b=P[1566:1730,82:246]; yy,xx=np.mgrid[:b.shape[0],:b.shape[1]]; m=solid(b,70); ys,xs=np.where(m); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; r=min(xs.max()-xs.min(),ys.max()-ys.min())/2; print("圓框",cx,cy,r)

ring=np.clip((9-np.abs(np.hypot(xx-cx,yy-cy)-(r-5)))/2,0,1)*(np.hypot(xx-cx,yy-cy)<r); ring=np.clip((np.hypot(xx-cx,yy-cy)-(r-9))/1.6,0,1)*np.clip((r-np.hypot(xx-cx,yy-cy))/1.4,0,1)
save("frame-avatar",np.dstack([b,(ring*255).astype(np.uint8)]),92)
# 剩五秒用的朱紅紙
g=lum(gold.astype(np.uint8)); n=(g/g.mean())[...,None]; save("ember",np.clip(np.array([0x2c,0x3c,0xb4],np.float32)*n**1.3,0,255).astype(np.uint8),80)
# 羊皮紙
save("parchment",np.clip(np.array([0xa6,0xcf,0xe6],np.float32)*n**.8,0,255).astype(np.uint8),80)
# ── 角色（暫用）：從參考圖裁下的插畫區，不含文字與牌框 ──
art={"witch":P[298:1018,290:884],"snake_catcher":A[944:1202,17:236],"alchemist":A[944:1202,253:468],"pickpocket":A[944:1202,707:920],"warlock":A[944:1202,937:1155]}
for k,b in art.items():
    save("role-"+k,b,86)
    if b.shape[1]>400: save("role-"+k+"-s",cv2.resize(b,(330,round(330*b.shape[0]/b.shape[1])),interpolation=cv2.INTER_AREA),84)

# ── 桌上道具：去掉木紋底（先放大 3 倍算遮罩，邊緣比較平順）──
def prop(name,box,thr=66,k=13,poly=None,hole=True):
    x0,y0,x1,y1=box; b=cv2.resize(A[y0:y1,x0:x1],None,fx=3,fy=3,interpolation=cv2.INTER_LANCZOS4); l=cv2.GaussianBlur(lum(b),(0,0),1.2); m=(l>thr).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)))
    n,lab,st,_=cv2.connectedComponentsWithStats(m,8); keep=[i for i in range(1,n) if st[i,4]>500]; m=np.isin(lab,keep).astype(np.uint8)
    inv=np.pad(1-m,1,constant_values=1); cv2.floodFill(inv,None,(0,0),2); m=(inv[1:-1,1:-1]!=2).astype(np.float32); a=np.clip((cv2.GaussianBlur(m,(0,0),2)-.42)/.3,0,1)
    if poly is not None: a=a*poly
    o=np.dstack([b,(a*255).astype(np.uint8)]); ys,xs=np.where(a>.1); o=o[ys.min():ys.max()+1,xs.min():xs.max()+1]; o=cv2.resize(o,None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA); save(name,o,88)
prop("pot-copper",(26,1270,186,1432)); prop("pot-iron",(202,1272,364,1428),thr=62); prop("pot-silver",(380,1270,540,1428)); prop("cabinet",(748,1270,924,1426),thr=60); prop("spellbook",(928,1286,1154,1432))
# 金櫃上的烏鴉分開：烏鴉自成一張，金櫃補回被遮住的蓋子
bx=(545,1262,740,1428); C=A[bx[1]:bx[3],bx[0]:bx[2]].copy(); h,w=C.shape[:2]
pl=(np.array([[212,118],[262,70],[312,38],[360,40],[392,74],[470,122],[566,188],[660,276],[640,290],[634,326],[606,332],[560,296],[520,256],[478,244],[462,262],[466,292],[436,302],[404,292],[368,276],[352,290],[322,286],[326,258],[368,246],[384,226],[336,196],[306,150],[302,106],[244,104],[222,120]])/4).astype(np.float32)
M=np.zeros((h*4,w*4),np.uint8); cv2.fillPoly(M,[np.round(pl*4).astype(np.int32)],255); big=cv2.resize(C,None,fx=4,fy=4,interpolation=cv2.INTER_LANCZOS4); ra=cv2.GaussianBlur(M.astype(np.float32)/255,(0,0),2.2); ys,xs=np.where(ra>.1)
save("raven-sit",cv2.resize(np.dstack([big,(ra*255).astype(np.uint8)])[ys.min():ys.max()+1,xs.min():xs.max()+1],None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),90)
m1=cv2.dilate(cv2.resize(M,(w,h),interpolation=cv2.INTER_AREA),np.ones((3,3))); F=C.copy()
# 蓋子以上是背景，直接填成木紋色；蓋子的部分用左邊乾淨的木板接過去
F[:54][m1[:54]>0]=(11,14,27)
for x in range(78,166):
    t=(x-78)/88.; sx=52+int(round(abs(((x-78)%44)-22)))            # 從左邊 52～74 取樣，來回鋪
    col=C[:,sx]; dy=0
    for y in range(52,96):
        if m1[y,x]>0: F[y,x]=col[min(h-1,y+dy)]
A2=A.copy(); A2[bx[1]:bx[3],bx[0]:bx[2]]=F; A[:]=A2; prop("chest",(545,1274,740,1428),thr=64)
