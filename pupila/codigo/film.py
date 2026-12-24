"""Línea de tiempo + rotoscopia + estrellas. uso: film.py f0 f1 paso  |  film.py paletas"""
import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2; cv2.setNumThreads(1)
import space; from space import ss,G; from roto2 import *
S=RAIZ+'/'; FPS=24; OW,OH=1920,1080
TL=[('nino',0,10),('ojoIn',10,16),('viaje',16,126),('negro',126,130),('ojoOut',130,138),('final',138,150)]
B=dict(K=40,mix=.26,ink=.9,thr=1.15,det=1.3,boil=1.7,med=9)
O=dict(nino=dict(K=52,med=7),final=dict(K=52,med=7),ojoIn=dict(K=44,med=11,thr=1.0,det=1.5),ojoOut=dict(K=44,med=11,thr=1.0,det=1.5),tubo=dict(K=44,thr=1.2,mix=.45),orbita=dict(K=52,thr=1.7,med=7),luna=dict(K=30,thr=2.0,med=7),marte=dict(K=44,thr=1.5),asteroides=dict(K=36,thr=1.5,med=7),jupiter=dict(K=48,thr=1.7),saturno=dict(K=48,thr=1.7,med=7),neptuno=dict(K=44,thr=1.6,med=7),cometa=dict(K=36,ink=0),nebulosa=dict(K=48,ink=.55,thr=1.6,det=2.2,med=11,boil=2.4,mix=.2),agujero=dict(K=44,thr=2.0,ink=.7,med=7),viaLactea=dict(K=46,ink=0,boil=2.2),galaxias=dict(K=40,ink=0,med=5,boil=1.3,lab_med=5),ultimo=dict(K=26,ink=0,med=5,boil=1.0,lab_med=5))
# parámetros del filtro durante el viaje: cambian poco a poco, sin saltos
from rumbo import key; import rumbo
KG=key((16,.84),(20,.88),(32,.92),(41,.86),(78,.85),(83,.80),(90,.80),(94,.88),(98,.86),(102,.74),(121,.74),(125,.85)); KS=key((16,1.12),(32,1.02),(44,1.12),(80,1.12),(84,1.28),(90,1.28),(94,1.08),(102,1.22),(121,1.2),(125,1.0))
KP=dict(ink=key((16,.9),(79,.9),(84,.5),(90,.5),(94,.45),(99,.35),(101,0)),thr=key((16,1.2),(20,1.7),(32,2.0),(42,1.55),(56,1.7),(98,2.0)),det=key((16,1.3),(80,1.3),(84,2.1),(90,2.1),(94,1.3)),mix=key((16,.45),(20,.28),(126,.26)),boil=key((16,1.7),(81,1.7),(85,2.4),(90,2.3),(95,1.7),(102,2.0),(108,1.3),(126,1.0)))
# ---------- niño
@lru_cache(8)
def plate(p,w=None):
    f=cv2.imread(S+p,-1); return f
def tone(f):
    a=f[...,3:].astype(np.float32)/255; g=f[...,:3].astype(np.float32); L=cv2.cvtColor(g/255,cv2.COLOR_BGR2Lab); m=np.clip((L[...,1:2]-2)/8,0,1)*np.clip((40-L[...,1:2])/12,0,1)*np.clip((L[...,0:1]-22)/15,0,1); g=g*(1+m*np.array([-.08,.01,.12],np.float32))+m*3; return np.clip((g/255)**.90*255,0,255).astype(np.float32),a
@lru_cache(2)
def sky():
    import comp; comp.stars=lambda *a,**k: np.zeros((1080,1920,3),np.float32); return cv2.resize(np.clip(comp.night(),0,255).astype(np.float32),(2400,1350),interpolation=cv2.INTER_CUBIC)
_sr=np.random.default_rng(21); SK=[( _sr.uniform(0,2400),_sr.uniform(0,820),.9+_sr.random()*1.3+(_sr.random()>.95)*_sr.uniform(1.2,2.4),_sr.integers(4),_sr.uniform(.5,1),_sr.uniform(0,6.3)) for _ in range(420)]
SC=[(255,240,220),(235,248,255),(255,226,190),(190,224,255)]
def boy_layers(fg,zoom_f,zoom_b,cx,cy,dy,breath):
    h,w=fg.shape[:2]; k=2400/w; g,a=tone(fg)
    def M(z,k,ty=0): s=OW/2400*k*z; return np.float32([[s,0,OW*cx*(1-z)],[0,s,OH*cy*(1-z)+ty]])
    if breath:
        Y,X=np.mgrid[0:h,0:w].astype(np.float32); m=np.exp(-((X/w-.13)/.13)**2)*ss(.45,.8,Y/h)*breath*2.6/k; g=cv2.remap(g,X,(Y+m).astype(np.float32),1); a=cv2.remap(a[...,0] if a.ndim==3 else a,X,(Y+m).astype(np.float32),1)
    F_=cv2.warpAffine(g,M(zoom_f,k,dy),(OW,OH),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); A=cv2.warpAffine(a if a.ndim==2 else a[...,0],M(zoom_f,k,dy),(OW,OH),borderMode=cv2.BORDER_REPLICATE); Mb=M(zoom_b,1,dy*.45); Bk=cv2.warpAffine(sky(),Mb,(OW,OH),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); A=A[...,None]; return Bk*(1-A)+F_*A,A[...,0],Mb
def nino(t,T):
    b=t-5.2; k=0 if b<0 or b>.30 else (1 if b<.09 or b>.21 else 2); z=1.0+.20*ss(0,10.5,t); im,A,Mb=boy_layers(plate(f'seq/boy/open_{k}.png'),z,1+(z-1)*.45,.36,.42,0,np.sin(t*2*np.pi/3.6)); return im,A,dict(skM=Mb)
def final(t,T):
    f=(t-1.0)*24/1.15; k=int(np.clip(f,0,47)); n=f'seq/boy/lift_{k:02d}.png'
    for t0 in(5.4,8.7):
        b=t-t0
        if 0<=b<=.30: n='seq/boy/up_1.png' if (b<.09 or b>.21) else 'seq/boy/up_2.png'
    e=ss(3.0,12,t); im,A,Mb=boy_layers(plate(n),1.04+.02*e,1.05+.01*e,.30,.4,0+150*e,np.sin(t*2*np.pi/3.6)*.7); return im,A,dict(skM=Mb,meteor=(t-6.3)/1.0)
# ---------- ojo: dos planchas, zoom continuo
PC=[None,None]
def eyeg(im,z4):
    h,w=im.shape[:2]; f=im[...,:3].astype(np.float32); a=im[...,3:].astype(np.float32)/255; f=f*a+(1-a)*np.array([16,14,22.]); L=cv2.cvtColor(np.clip((f/255)**.86*1.12,0,1).astype(np.float32),cv2.COLOR_BGR2Lab)
    if z4: sk=np.clip((L[...,1]-6)/6,0,1)*np.clip((60-L[...,0])/20,0,1)*0+np.clip((L[...,1]-8)/5,0,1)*0
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); px,py=pupil(z4); u=(5.191 if z4 else 1.); e=np.clip(1.25-np.hypot((xx-px+60*u)/(300*u),(yy-py)/(145*u)),0,.25)*4; ir=np.clip(1.14-np.hypot((xx-px)/(152*u),(yy-py)/(146*u)),0,.14)/.14*e; k=1-e; q=np.clip(L[...,0]/60,0,1)*k
    L[...,1]+=q*6; L[...,2]+=q*11; L[...,0]*=1+.08*k; L[...,0]=np.clip(L[...,0]*(1+.55*ir*(L[...,0]<80)+.2*(e-ir).clip(0)),0,99); L[...,1:]*=(1+.45*ir)[...,None]; return np.clip(cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR)*255,0,255)
def pupil(z4): return (2160*.0+ PZ[0],PZ[1]) if z4 else (PP[0],PP[1])
PP=(941.5,683.); PZ=(1204.5,707.5); RATIO=5.191
@lru_cache(8)
def eplate(k):
    f=cv2.imread(S+(f'seq/eye/bl_{k}.png' if k>=0 else 'seq/eye/z4b.png'),-1); f=cv2.resize(f,(1920,1080),interpolation=cv2.INTER_CUBIC) if k>=0 and f.shape[1]!=1920 else f; return eyeg(f,k<0)
def eye(z,bl,cx,cy):
    """zoom z alrededor de la pupila; (cx,cy)=posición de la pupila en pantalla"""
    def w(im,p,s,fl=cv2.INTER_LINEAR): return cv2.warpAffine(im,np.float32([[s,0,cx-p[0]*s],[0,s,cy-p[1]*s]]),(OW,OH),flags=fl,borderMode=cv2.BORDER_REPLICATE)
    a=ss(1.55,2.1,z); o=w(eplate(bl),PP,z)
    if a>0:
        E=eplate(-1); h_,w_=E.shape[:2]; s_=z/RATIO; Y=np.arange(OH)[:,None]; X=np.arange(OW)[None]; ex=np.minimum(X-(cx-PZ[0]*s_),(cx-PZ[0]*s_)+w_*s_-X); ey=np.minimum(Y-(cy-PZ[1]*s_),(cy-PZ[1]*s_)+h_*s_-Y); k=(np.clip(np.minimum(ex,ey)/(h_*s_*.10),0,1)*a)[...,None]; o=o*(1-k)+w(E,PZ,s_,cv2.INTER_AREA if s_<1 else cv2.INTER_CUBIC)*k
    if z>7: d=(z-7)/9; Y,X=np.mgrid[0:OH,0:OW]; R=45.75*z; r=np.hypot(X-cx,Y-cy); o=o*(1-np.clip((R*1.02-r)/(R*.12),0,1)[...,None]*min(1,d))
    return o
def ojoIn(t,T):
    u=t/T; z=1.0*(1+.10*u)*np.exp(np.log(27)*max(0,(u-.42)/.58)**1.9); c=ss(.42,.8,u); b=t-1.1; k=0 if b<0 or b>.34 else int(5-abs(b-.17)/.17*5); return eye(z,k,942+(960-942)*c,686+(540-686)*c),None,{}
def ojoOut(t,T):
    u=np.clip(t/5.2,0,1); z=1.0+27*(1-u)**3.1*np.exp(-u*1.0)+.05*(1-t/T); c=ss(.35,1,u); b=t-5.9; k=0 if b<0 or b>.36 else int(5-abs(b-.18)/.18*5); return eye(z,k,960+(942-960)*c,540+(686-540)*c),None,{}
# ---------- estrellas en vuelo
_q=np.random.default_rng(99); NS=1500; SX,SY,SZ=_q.uniform(-1.9,1.9,NS),_q.uniform(-1.15,1.15,NS),_q.random(NS); SB=_q.uniform(.35,1,NS)**1.3; SCi=_q.integers(0,4,NS); far=np.hypot(SX,SY)>.03
KT=[16,20,30,46,62,78,82,92,100,106,116,122,126]; KV=[.01,.012,.022,.035,.045,.07,.34,.10,.10,.16,.75,2.2,.25]
_tt=np.arange(0,151,1/FPS); _vv=np.exp(np.interp(_tt,KT,np.log(KV))); _dd=np.cumsum(_vv)/FPS
DEN=key((16,.3),(20,1),(80,1),(84,.35),(90,.4),(94,.9),(99,.9),(103,.5),(108,.6),(121,.65),(125,.25))
_u=_q.normal(size=(3200,3)); _u/=np.linalg.norm(_u,axis=1,keepdims=True); FB=(1-_q.random(3200))**-.42; FB=np.clip((FB-1)/2.2,.10,1); FC=_q.integers(0,4,3200)
def starlayer(im,mask,T_,name,dim=1.):
    V=rumbo.V(T_); V2=rumbo.V(T_-1/FPS); n=NS*DEN(T_); d=np.interp(T_,_tt,_dd); v=np.interp(T_,_tt,_vv); z=(SZ-d)%1.0; z2=z+v/FPS*1.15; f=OW/2/space.F; L=np.zeros((OH,OW,3),np.float32); fl=8
    fij=dim*(1-.72*float(ss(101,105,T_)))*float(ss(17,19.5,T_)); P=(_u@(V@rumbo.cielo(T_).T).T)                  # estrellas fijas en la esfera del cielo
    for i in np.flatnonzero(P[:,2]>.5):
        x,y=P[i,0]/P[i,2]*f+OW/2,-P[i,1]/P[i,2]*f+OH/2
        if -4<x<OW+4 and -4<y<OH+4: b=FB[i]; cv2.circle(L,(int(x*fl),int(y*fl)),int((.75+1.25*b)*fl),(np.array(SC[FC[i]])*min(1,.30+b)*fij).tolist(),-1,cv2.LINE_AA,3)
    zz=np.maximum(z,.012); W1=np.stack([SX*.5,SY*.5,zz],1)@V.T; W2=np.stack([SX*.5,SY*.5,z2],1)@V2.T; br=SB*np.clip((1-z)/.25,0,1)*np.clip(z/.02,0,1)*dim*np.clip(n-np.arange(NS),0,1)    # y las que pasan a nuestro lado
    for i in np.flatnonzero((br>.02)&(W1[:,2]>.004)&(W2[:,2]>.004)&far):
        x1,y1,x2,y2=W1[i,0]/W1[i,2]*f+OW/2,-W1[i,1]/W1[i,2]*f+OH/2,W2[i,0]/W2[i,2]*f+OW/2,-W2[i,1]/W2[i,2]*f+OH/2
        if not(-50<x2<OW+50 and -50<y2<OH+50): continue
        ln=np.hypot(x1-x2,y1-y2); r=1.05+1.3*(1-z[i])**3+.8*SB[i]; col=np.array(SC[SCi[i]])*min(1,.25+1.1*br[i])*min(1,br[i]*6)*(1 if ln<6 else max(.45,(6/ln)**.35))
        if ln<1.6: cv2.circle(L,(int(x2*fl),int(y2*fl)),int(r*fl),col.tolist(),-1,cv2.LINE_AA,3)
        else: cv2.line(L,(int(np.clip(x2,-3e3,5e3)*fl),int(np.clip(y2,-3e3,5e3)*fl)),(int(np.clip(x1,-3e3,5e3)*fl),int(np.clip(y1,-3e3,5e3)*fl)),col.tolist(),max(1,int(round(r*1.25))),cv2.LINE_AA,3)
    return 255-(255-im)*(1-L/255*(1-mask[...,None]))
def skystars(im,A,o,t):
    M=o['skM']; L=np.zeros((OH,OW,3),np.float32)
    for x,y,r,c,b,p in SK:
        X,Y=M[0,0]*x+M[0,2],M[1,1]*y+M[1,2]; q=b*(.86+.14*np.sin(t*2.6+p*3))*np.clip(1.25-y/760,0,1); col=[v*q for v in SC[c]]; cv2.circle(L,(int(X*8),int(Y*8)),int(r*8),col,-1,cv2.LINE_AA,3)
        if r>3:
            for d in((r*2.7,.28),(.28,r*2.7)): cv2.ellipse(L,(int(X*8),int(Y*8)),(int(d[0]*8),max(3,int(d[1]*8))),0,0,360,col,-1,cv2.LINE_AA,3)
    m=o.get('meteor',-1)
    if 0<m<1.25:
        h=min(1,m); p0,p1=np.array([1480.,250.]),np.array([1010.,470.]); a,b=p0+(p1-p0)*max(0,m*1.25-.42),p0+(p1-p0)*h
        for k in range(24): u=k/24; q=a+(b-a)*u; cv2.line(L,tuple(int(v*8) for v in q),tuple(int(v*8) for v in a+(b-a)*(u+1/24)),[v*u**1.6*(1-ss(.95,1.25,m)) for v in(255,250,235)],max(1,int(1+3.2*u)),cv2.LINE_AA,3)
    return 255-(255-im)*(1-L/255*(1-A[...,None]))
def source(name,t,T):
    if name in('nino','final','ojoIn','ojoOut'): return globals()[name](t,T)
    import viaje
    im,m=viaje.cuadro(T_viaje(t)); im=np.clip(im,0,255)/255; im=im**KG(t+16); y_=im.mean(-1,keepdims=True); im=(y_+(im-y_)*KS(t+16))*255; return cv2.resize(np.clip(im,0,255).astype(np.float32),(OW,OH),interpolation=cv2.INTER_CUBIC),cv2.resize(m.astype(np.float32),(OW,OH)),{}
T_viaje=lambda t: t+16
MU=[16.8,18.6,19.6,21,23,25,27,28,30,33,36,38.5,41,43.5,45,48,51,55,58,60,63,66,69,70.5,73,75.5,77.5,79.5,81.5,83.5,85.5,87.5,89.5,91.5,93.5,95.5,97,98.5,100.5,102.5,104.5,106.5,110,114,118,121,123,124.5]
def muestra(T_): return simplify(np.clip(source('viaje',T_-16,110)[0],0,255).astype(np.uint8))
@lru_cache(8)
def pal(name):
    p=S+f'pal/{name}.npy'
    if os.path.exists(p): return np.load(p)
    if name=='viaje':
        q=np.concatenate([np.load(S+f'pal/m_{T_}.npy') for T_ in MU]).astype(np.float32); cv2.setRNGSeed(4); c=cv2.kmeans(q,190,None,(3,60,.1),4,cv2.KMEANS_PP_CENTERS)[2]; c=c[np.argsort(c[:,0])]; np.save(p,c); return c
    T=dict((a,c-b) for a,b,c in TL)[name]; ims=[cv2.resize(simplify(np.clip(source(name,T*u,T)[0],0,255).astype(np.uint8)),(960,540),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8) for u in(.06,.25,.45,.62,.78,.93)]
    P=make_palette(ims,O[name].get('K',40)); os.makedirs(S+'pal',exist_ok=True); np.save(p,P); return P
def where(T_):
    for n,a,b in TL:
        if a<=T_<b: return n,T_-a,b-a
def nebstars(im):
    import space
    X,Y=np.meshgrid(np.arange(OW,dtype=np.float32),np.arange(OH,dtype=np.float32)); L=np.zeros((OH,OW),np.float32)
    for x,y,z,k,c in space.NEB:
        px=(x/space.F+1)*OW/2; py=OH/2-y/space.F*OW/2
        if not(-300<px<OW+300 and -300<py<OH+300): continue
        s=min(1.6,.45+.9/z); dx=np.abs(X-px); dy=np.abs(Y-py); d=np.hypot(dx,dy)
        core=np.clip(9*s-d+.5,0,1); sp=np.maximum(np.clip(3.2*s*(1-dx/(85*s))-dy+.3,0,1)*(dx<85*s),np.clip(3.2*s*(1-dy/(85*s))-dx+.3,0,1)*(dy<85*s)); L=np.maximum(L,(np.maximum(core,sp)+.45*np.exp(-(d/(20*s))**2)).clip(0,1)*min(1,k*1.5))
    return im+(np.array([240,248,255.])-im)*L[...,None]
def render(f):
    T_=f/FPS; name,t,T=where(T_)
    if name=='negro': return np.zeros((OH,OW,3),np.uint8)
    im,m,o=source(name,t,T); k={**B,**O.get(name,dict(med=7,lab_med=5))}; k.pop('K'); k.update({a:b(T_) for a,b in KP.items()} if name=='viaje' else {}); r=rotoscope(np.clip(im,0,255).astype(np.uint8),f,pal(name),**k)
    if name=='viaje' and T_>98:                                               # lo casi negro se funde sin escalones de paleta
        w=(ss(98,99,T_)*(1-ss(22,52,im.max(-1))))[...,None]; r=r*(1-w)+im*w
    if 'skM' in o: r=skystars(r,m,o,t)
    elif m is not None: r=starlayer(r,m,T_,name,dim=1-ss(123,125.4,T_))
    if name=='viaje' and 70<T_<95: r=nebstars(r)
    fd=1.
    if name=='nino': fd=ss(.6,2.6,T_)
    if name=='final': fd=1-ss(147.0,149.4,T_)
    if name=='ojoIn': fd=1-ss(15.55,15.95,T_)
    if T_<17 and name=='viaje': fd=ss(16,16.45,T_)
    if name=='ojoOut': fd=ss(130,131.4,T_)
    v=1-.16*((_vx**2+_vy**2)); return np.clip(r*fd*v[...,None],0,255).astype(np.uint8)
_vx,_vy=np.meshgrid(np.linspace(-1,1,OW,dtype=np.float32),np.linspace(-.8,.8,OH,dtype=np.float32))
if __name__=='__main__':
    if sys.argv[1]=='m':
        for T_ in MU[int(sys.argv[2])::int(sys.argv[3])]: cv2.setRNGSeed(3); np.save(S+f'pal/m_{T_}.npy',make_palette([muestra(T_)],26))
    elif sys.argv[1]=='s':
        for T_ in map(float,sys.argv[2:]): cv2.imwrite(S+f'out/k_{T_:06.2f}.jpg',render(int(T_*FPS)),[1,92])
    else:
        f0,f1,st=map(int,sys.argv[1:4]); os.makedirs(S+'film',exist_ok=True)
        for f in range(f0,f1,st):
            p=S+f'film/{f:05d}.jpg'
            if not os.path.exists(p): cv2.imwrite(p+'.tmp.jpg',render(f),[1,95]); os.replace(p+'.tmp.jpg',p)
