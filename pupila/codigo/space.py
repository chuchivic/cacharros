"""Motor de vuelo: todas las escenas espaciales. Cámara: x derecha, y arriba, z adelante. Devuelven (BGR 0-255 float, máscara que tapa estrellas)."""
import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import numpy as np,cv2,numba as nb,glob
from functools import lru_cache
S=RAIZ+'/'
W,H=1280,720; F=.72   # tan(medio campo horizontal)
G=lambda a,s: cv2.GaussianBlur(a,(0,0),s)
ss=lambda a,b,x: (lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
nrm=lambda v: np.asarray(v,float)/np.linalg.norm(v)
_x,_y=np.meshgrid((np.arange(W)+.5-W/2)/(W/2)*F,-(np.arange(H)+.5-H/2)/(W/2)*F); RAY=np.stack([_x,_y,np.ones_like(_x)],-1).astype(np.float32); RAY/=np.linalg.norm(RAY,axis=-1,keepdims=True)
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
@lru_cache(12)
def pyr(n):
    im=cv2.imread(S+f'tex/m_{n}.png'); p=[im]
    while p[-1].shape[1]>256: p.append(cv2.resize(p[-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    return p
def noise1(n,seed,oct):
    r=np.random.default_rng(seed); o=np.zeros(n); a=1
    for c in oct: o+=a*np.interp(np.linspace(0,c,n),np.arange(c+1),r.normal(size=c+1)); a*=.8
    return o/o.std()
def bg(col=(30,12,7),n=None): return np.ones((H,W,3),np.float32)*np.array(col,np.float32),np.zeros((H,W),np.float32)
def planet(img,mask,C,R,tex,rot,sun,atm=None,amb=.03,gain=1.15,thick=.03,ringN=None,flat=None):
    C=np.asarray(C,float); d=np.linalg.norm(C)
    b=RAY@C.astype(np.float32); q2=d*d-b*b; q=np.sqrt(np.maximum(q2,0)); front=b>0
    if d<R: return None
    px=np.maximum(b,1e-3)*F/(W/2)
    A=np.clip((R-q)/px+.5,0,1)*front
    if atm is not None:
        h=(q-R)/(R*thick); lim=C/d; near=RAY*b[...,None]-C.astype(np.float32); nn=near/(np.linalg.norm(near,axis=-1,keepdims=True)+1e-6); lit=np.clip(nn@np.float32(sun)*1.2+.35,0,1.2)
        gl=np.exp(-np.clip(h,0,40)*1.6)*lit*front*(q>R*.98); img+=gl[...,None]*np.array(atm,np.float32)*1.0
    if A.max()<=0: return None
    s=b-np.sqrt(np.maximum(R*R-q2,0)); P=RAY*s[...,None]-C.astype(np.float32); n=P/(np.linalg.norm(P,axis=-1,keepdims=True)+1e-9)
    if tex is not None:
        l=n@np.float32(rot); lon=np.arctan2(l[...,0],l[...,2]); lat=np.arcsin(np.clip(l[...,1],-1,1)); p=pyr(tex); rp=R/d*(W/2)/F; k=int(np.clip(np.log2(4096/max(2*np.pi*rp,1))-.3,0,len(p)-1)); T=p[k]; h_,w_=T.shape[:2]
        c=cv2.remap(T,((lon/(2*np.pi)+.5)*w_).astype(np.float32),((.5-lat/np.pi)*(h_-1)).astype(np.float32),1,borderMode=cv2.BORDER_WRAP).astype(np.float32)
    else: c=np.ones((H,W,3),np.float32)*np.array(flat,np.float32)
    nl=n@np.float32(sun); L=np.clip(nl,0,1)**.85*gain+amb
    if ringN is not None:
        N=ringN.astype(np.float32); hN=n@N; sn=float(np.dot(sun,ringN)); kk=-hN/sn; Q=n+np.float32(sun)*kk[...,None]; rr=np.linalg.norm(Q,axis=-1); al=np.interp(rr,RR,RA,left=0,right=0); L=L*(1-.8*al*(kk>0)*(nl>0))
    v=np.clip(-(n*RAY).sum(-1),0,1); L=L*(.55+.45*v**.6); c=c*L[...,None]
    if atm is not None: c+=(((1-v)**3)*np.clip(nl+.25,0,1))[...,None]*np.array(atm,np.float32)*.8
    img[:]=img*(1-A[...,None])+c*A[...,None]; mask[:]=np.maximum(mask,A); return s,A
# ---- anillos de Saturno
RR=np.linspace(1.2,2.32,3000); _n=noise1(3000,5,(14,50,180,700))
RA=np.clip(np.where(RR<1.52,.28+.05*_n,np.where(RR<1.95,.88+.09*_n,np.where(RR<2.03,.05,np.where(RR<2.27,.62+.10*_n,0)))),0,1)*ss(1.23,1.30,RR)*(1-.8*np.exp(-((RR-2.21)/.006)**2))
RC=np.stack([np.clip(v*(1+.10*_n),0,1.2) for v in (.60,.76,.88)],-1)*(.72+.28*ss(1.4,1.8,RR))[:,None]
def rings(img,mask,C,R,N,sun,hit,gain=235.):
    C=np.float32(C); N=np.float32(N); dn=RAY@N; s=(C@N)/np.where(np.abs(dn)<1e-5,1e-5,dn); P=(RAY*s[...,None]-C)/R; r=np.linalg.norm(P,axis=-1); a=np.interp(r,RR,RA,left=0,right=0)*(s>0)
    # suaviza anillos finos cuando un píxel cubre muchos
    pxr=(s*F/(W/2)/R)/np.maximum(np.abs(dn),.02); a=a*np.clip(1.15-pxr*2,.5,1)
    if hit is not None: sp,A=hit; a=np.where((A>.5)&(sp<s),0,a)
    su=np.float32(sun); al=P@su; perp=np.linalg.norm(P-al[...,None]*su,axis=-1); sh=np.where((al<0),np.clip((1.0-perp)/.03,0,1),0)
    c=np.stack([np.interp(r,RR,RC[:,i]) for i in range(3)],-1).astype(np.float32)*gain*(1-.93*sh)[...,None]*(.75+.25*np.clip(P@np.float32([1,0,0])+.5,0,1))[...,None]
    a=a.astype(np.float32); img[:]=img*(1-a[...,None])+c*a[...,None]; mask[:]=np.maximum(mask,a*.9)
def seq(img,mask,folder,i):
    f=cv2.imread(S+f'seq/{folder}/{i:03d}.png',-1)
    if f is None: return
    f=cv2.resize(f,(W,H)).astype(np.float32); a=f[...,3:]/255; img[:]=img*(1-a)+f[...,:3]*a; mask[:]=np.maximum(mask,a[...,0])
def milky(img,ang=0.5,off=0.,amt=1.,seed=3):
    n=_neb2d(seed); d=(_x*np.sin(ang)+_y*np.cos(ang)-off); b=np.exp(-(d/.17)**2)*(.6+.5*n[0]).clip(0); dk=np.exp(-((d+.03*n[1])/.05)**2)*.75; img+=(b*(1-dk)*amt)[...,None].astype(np.float32)*np.array([46,30,30],np.float32)
@lru_cache(4)
def _neb2d(seed):
    r=np.random.default_rng(seed); out=[]
    for k in range(3):
        o=np.zeros((H,W),np.float32); a=1
        for s in(300,150,75,38,19,10): o+=a*cv2.resize(r.normal(size=(H//s+3,W//s+3)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC); a*=.58
        out.append(o/o.std())
    return out
SUN=nrm((-.62,.42,-.55))
# ================= escenas
CAM=lambda t: 17.5-17.5*np.exp(-(.30*t+.127*t*t))   # la boca del tubo se abre a ritmo creciente, sin tirón
def tubo(t,T):
    u=t/T; img,mask=bg((10,6,4)); rh=np.hypot(_x,_y)+1e-4; th=np.arctan2(_y,_x); z=.36/rh; cam=CAM(t); dep=z+cam; end=17.5
    band=(np.sin(dep*2*np.pi/1.0)>.82).astype(np.float32); step=np.floor(dep); al=.5+.5*np.cos(th*1-.9)
    warm=np.array([38,92,170.]); cold=np.array([120,84,52.]); L=np.exp(-z*.20)
    c=1.5*(warm*(.18+.55*al**3)[...,None]+cold*(.10+.55*(.5+.5*np.cos(th+2.2))**4)[...,None])*L[...,None]*(1.0+.25*np.sin(step*2.4))[...,None]; c=c*(1-.8*band[...,None])+warm*(band*al**6*1.6*L)[...,None]; ribs=(np.sin(dep*2*np.pi*4)>.55); c=c*(1-.16*ribs[...,None])
    c+=(np.exp(-((end-dep).clip(0)/4.5))*.8)[...,None]*np.array([150,100,48.])*(.4+.6*al)[...,None]
    sky=(dep>end); n=_neb2d(8); skyc=np.array([88,44,20.])+n[0][...,None]*np.array([22,13,8.])+(np.exp(-((_y+.3*_x)/.16)**2)*np.clip(.7+.5*n[1],0,2))[...,None]*np.array([60,44,40.])
    img=np.where(sky[...,None],skyc,c).astype(np.float32)
    for zl in(4.5,9.0,13.5):                                 # lentes que atravesamos
        dz=zl-cam
        if .25<dz<9:
            rl=.36/dz; e=np.exp(-((rh-rl)/(.012+.05*rl))**2); img+=(e*(.25+.9*np.clip(np.cos(th-2.2),0,1)**5))[...,None]*np.array([235,215,190.])*min(1,dz)
            g=np.exp(-(((_x+rl*.45)/(rl*.30))**2+((_y-rl*.42)/(rl*.16))**2)); img+=g[...,None]*np.array([150,110,60.])*.5*min(1,dz)
    return img,1-np.where(sky,1,0).astype(np.float32)*ss(.1,.4,u)
def orbita(t,T):
    img,mask=bg((34,13,7)); milky(img,.9,.25,.9); u=t/T; p=rx(np.radians(-17+52*ss(.12,1,u)**1.25)); C=p@np.array([-.06,-(1.075+.42*u**1.7),.16]); hit=None
    planet(img,mask,C,1.,'earth',(p@rz(.35)@ry(2.25+.10*u)@rx(-.9)),nrm(p@np.array([-.55,.42,.35])),atm=(255,176,88),thick=.022,gain=1.2)
    f=int(t*24); 
    if f<144: seq(img,mask,'iss',f)
    if f>=100: seq(img,mask,'hubble',f-100)
    return img,mask
def luna(t,T):
    img,mask=bg((28,11,7)); milky(img,-.5,.12,.8,5); seq(img,mask,'moon',min(239,int(t*24))); return img,mask
def marte(t,T):
    u=t/T; img,mask=bg((26,12,12)); milky(img,.4,-.2,.8,6); z=11*(1-u)**1.35-.55*u**3; C=ry(-.45*ss(.55,.95,u))@rz(.18*u)@np.array([.95+.25*u,-.62-.30*u,z]); s=nrm((-.72,.38,-.35))
    planet(img,mask,C,1.,'mars',rz(-.4)@ry(1.1+.3*u)@rx(.2),s,atm=(120,150,225),thick=.02,gain=1.25)
    P=np.array([-1.15+.35*u,.62-.1*u,5.6*(1-u)**1.2-.25]); rock(img,mask,P,.17,0,int(t*9)%30); return img,mask
@lru_cache(140)
def _rk(k,i,s):
    f=cv2.imread(S+f'seq/rock/{k}_{i:02d}.png',-1); return cv2.resize(f,(s,s),interpolation=cv2.INTER_AREA) if s!=640 else f
def rock(img,mask,P,r,k,i,ang=0.):
    if P[2]<.12: return
    s=r*2.9/P[2]*(W/2)/F; x=P[0]/P[2]*(W/2)/F+W/2; y=-P[1]/P[2]*(W/2)/F+H/2
    if s<2 or x<-s or x>W+s or y<-s or y>H+s or s>2600: return
    m=640 if s>320 else 320 if s>160 else 160 if s>80 else 80; f=_rk(k,i,m); q=s/m; c,n=np.cos(ang)*q,np.sin(ang)*q; x0,y0=max(0,int(x-s*.75)),max(0,int(y-s*.75)); x1,y1=min(W,int(x+s*.75)+1),min(H,int(y+s*.75)+1)
    if x1<=x0 or y1<=y0: return
    M=np.float32([[c,-n,x-x0-(c-n)*m/2],[n,c,y-y0-(n+c)*m/2]]); g=cv2.warpAffine(f,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR).astype(np.float32); a=g[...,3:]/255; fog=np.clip(1.25-P[2]/16,.25,1)
    R_=img[y0:y1,x0:x1]; R_[:]=R_*(1-a)+(g[...,:3]*fog+img[2,2]*(1-fog))*a; mask[y0:y1,x0:x1]=np.maximum(mask[y0:y1,x0:x1],a[...,0])
def rock2(img,mask,P,r,k,i,ang=0.,fo=1.):
    if P[2]<.12: return
    s=r*2.9/P[2]*(W/2)/F; x=P[0]/P[2]*(W/2)/F+W/2; y=-P[1]/P[2]*(W/2)/F+H/2
    if s<2 or x<-s or x>W+s or y<-s or y>H+s or s>2600: return
    m=640 if s>320 else 320 if s>160 else 160 if s>80 else 80; f=_rk(k,i,m); q=s/m; c,n=np.cos(ang)*q,np.sin(ang)*q; x0,y0=max(0,int(x-s*.75)),max(0,int(y-s*.75)); x1,y1=min(W,int(x+s*.75)+1),min(H,int(y+s*.75)+1)
    if x1<=x0 or y1<=y0: return
    M=np.float32([[c,-n,x-x0-(c-n)*m/2],[n,c,y-y0-(n+c)*m/2]]); g=cv2.warpAffine(f,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR).astype(np.float32); a=g[...,3:]/255*fo
    R_=img[y0:y1,x0:x1]; R_[:]=R_*(1-a)+g[...,:3]*a; mask[y0:y1,x0:x1]=np.maximum(mask[y0:y1,x0:x1],a[...,0])
def asteroides(t,T):
    img,mask=bg((30,15,11)); milky(img,.2,.1,1,7); r=np.random.default_rng(5); n=230; X=r.uniform(-7,7,n); Y=r.uniform(-4,4,n); X+=np.sign(X)*.32; Y+=np.sign(Y)*.12; Z=r.uniform(0,16,n); sz=.05*(1-r.random(n))**(-.62); sz=np.minimum(sz,.62); sp=r.uniform(2,9,n); d=5.2*t+.62*t*t
    z=(Z-d)%16; o=np.argsort(-z); roll=rz(.10*t)
    for i in o: rock(img,mask,roll@np.array([X[i],Y[i],z[i]+.1]),sz[i],i%4,int(i*7+t*sp[i])%30,i*1.3)
    return img,mask
def jupiter(t,T):
    u=t/T; img,mask=bg((24,12,12)); milky(img,-.3,.3,.8,8); z=9.5*(1-u)**1.55-1.0*u**4; R_=rz(-.10-.25*u); C=R_@np.array([1.12-.02*u,-.42,z]); s=nrm((-.78,.30,-.42)); R_=ry(-.62*ss(.52,.95,u))@R_; C=R_@np.array([1.12-.02*u,-.42,z])
    planet(img,mask,R_@np.array([-2.0+.5*u,.95,12*(1-u)**1.3+1.0-2*u]),.13,None,np.eye(3),s,flat=(96,170,214),gain=1.1)
    planet(img,mask,C,1.,'jup',rz(.22)@ry(2.1+.75*u),s,atm=(150,190,235),thick=.012,gain=1.28)
    planet(img,mask,R_@np.array([.12-.75*u,.12+.22*u,4.4*(1-u)**1.25+.25-1.6*u**2]),.062,None,np.eye(3),s,flat=(214,214,206),gain=1.1); return img,mask
def saturno(t,T):
    u=t/T; img,mask=bg((24,11,9)); milky(img,.6,-.25,.8,9); z=12.5*(1-u)**1.5-.9*u**4; roll=rz(.30-.52*ss(0,1,u)); C=roll@np.array([-1.62-.02*u,-.30-.55*ss(.35,1,u)+.95*ss(.62,1,u),z]); N=nrm(roll@np.array([.20,.94,-.27+.10*u])); s=nrm((.62,.48,-.62))
    ax=np.linalg.qr(np.c_[N,[0,0,1.],[1,0,0.]])[0]; ax=ax*np.sign(ax[:,0]@N) if ax[:,0]@N<0 else ax; rot=np.c_[ax[:,1],N,np.cross(ax[:,1],N)]
    hit=planet(img,mask,C,1.,'sat',rot,s,atm=(140,190,225),thick=.012,gain=1.2,ringN=N); rings(img,mask,C,1.,N,s,hit); 
    q=np.random.default_rng(2); k=ss(.55,.8,u)                      # polvo del anillo al cruzarlo
    if k>0:
        for _ in range(420):
            a,b,c=q.uniform(-3,3),q.normal()*.05-.02,q.uniform(0,3); zz=(c-t*2.6)%3+.03; P=roll@np.array([a,(C@N)*1.0+b,zz]); x,y=int(P[0]/P[2]*W/2/F+W/2),int(-P[1]/P[2]*W/2/F+H/2)
            if 0<=x<W and 0<=y<H: cv2.circle(img,(x,y),int(min(5,.011/zz*W/2)),(np.array([150,190,215])*k).tolist(),-1,cv2.LINE_AA)
    return img,mask
def neptuno(t,T):
    u=t/T; img,mask=bg((34,14,6)); milky(img,-.7,.05,.9,10); z=5.4-3.2*u; C=rz(.1*u)@np.array([-1.35-.25*u,-.35-.1*u,z]); s=nrm((-.25,.42,-.72))
    planet(img,mask,C,1.,'nep',rz(.45)@ry(.6+.25*u),s,atm=(255,190,110),thick=.03,gain=1.12); planet(img,mask,C+np.array([2.0,1.15,1.5]),.09,None,np.eye(3),s,flat=(200,190,196)); seq(img,mask,'voy',min(143,int(t*24))); return img,mask
def cometa(t,T):
    u=t/T; img,mask=bg((34,14,8)); milky(img,.5,.1,1,11); p=np.array([1.25-1.95*u,.62-.75*u,3.2*(1-u)+.55]); x0,y0=p[0]/p[2],p[1]/p[2]; dr=nrm((.80,.46,0))[:2]; k=1/p[2]
    a=(_x-x0)*dr[0]+(_y-y0)*dr[1]; b=-(_x-x0)*dr[1]+(_y-y0)*dr[0]; n=_neb2d(12); L=2.4*k; w=.028*k+.13*np.clip(a,0,None)
    str_=np.interp((b/(w+1e-4)*90+450).ravel(),np.arange(900),noise1(900,3,(30,90,220))).reshape(H,W); tail=np.exp(-(b/w)**2)*np.exp(-np.clip(a,0,None)/L*2.6)*(a>0)*(1+.30*str_)*.95
    b2=b-.16*np.clip(a,0,None)**1.35; dust=np.exp(-(b2/(w*1.5))**2)*np.exp(-np.clip(a,0,None)/L*3.4)*(a>0)*.6; r=np.hypot(_x-x0,_y-y0)/k; coma=np.exp(-(r/.055))*1.5+np.exp(-(r/.016)**2)*1.4
    img+=(tail[...,None]*np.array([235,190,96.])+dust[...,None]*np.array([140,190,225.])+coma[...,None]*np.array([245,238,205.])).astype(np.float32).clip(0); return np.minimum(img,252),np.clip(tail+coma,0,1).astype(np.float32)*.8
# ---- nebulosa volumétrica
@lru_cache(1)
def vol():
    r=np.random.default_rng(1); n=r.normal(size=(64,64,64)).astype(np.float32); f=np.fft.rfftn(n); k=np.sqrt(sum(np.square(a) for a in np.meshgrid(np.fft.fftfreq(64)*64,np.fft.fftfreq(64)*64,np.arange(33),indexing='ij'))); f*=np.exp(-(k/11)**2); n=np.fft.irfftn(f,s=(64,)*3).astype(np.float32); return n/n.std()
@nb.njit(fastmath=True,cache=True)
def smp(V,x,y,z):
    fx,fy,fz=np.floor(x),np.floor(y),np.floor(z); u,v,w=x-fx,y-fy,z-fz; i,j,k=int(fx)&63,int(fy)&63,int(fz)&63; a,b,c=(i+1)&63,(j+1)&63,(k+1)&63
    return ((V[i,j,k]*(1-u)+V[a,j,k]*u)*(1-v)+(V[i,b,k]*(1-u)+V[a,b,k]*u)*v)*(1-w)+((V[i,j,c]*(1-u)+V[a,j,c]*u)*(1-v)+(V[i,b,c]*(1-u)+V[a,b,c]*u)*v)*w
@nb.njit(fastmath=True,cache=True)
def march(V,D,cam,lights,lc,steps,far,out,tr,jit):
    h,w,_=D.shape
    for y in range(h):
        for x in range(w):
            dx,dy,dz=D[y,x,0],D[y,x,1],D[y,x,2]; T=1.0; r=g=b=0.0; ds=far/steps; s=.15+ds*jit[y&63,x&63]
            for i in range(steps):
                px,py,pz=cam[0]+dx*s,cam[1]+dy*s,cam[2]+dz*s
                n=smp(V,px*3.1,py*3.1,pz*3.1)*.9+smp(V,px*7.3+9,py*7.3,pz*7.3)*.42+smp(V,px*16.1,py*16.1+5,pz*16.1)*.21+smp(V,px*34.,py*34.,pz*34.)*.10
                tun=((px-.25*np.sin(pz*.8))**2+(py-.2*np.cos(pz*.6))**2)            # túnel libre por donde volamos
                d=n*.80-.42+min(tun*.40,.9)-.45*np.exp(-tun*3.0)
                if d>0:
                    d=min(d,1.6); a=1-np.exp(-d*ds*7.5); lr=lg=lb=.0
                    for l in range(lights.shape[0]):
                        q=(px-lights[l,0])**2+(py-lights[l,1])**2+(pz-lights[l,2])**2; f=1/(.07+q*1.5); lr+=lc[l,2]*f; lg+=lc[l,1]*f; lb+=lc[l,0]*f
                    e=.05+1.15*np.exp(-d*3.2); hy=.5+.5*np.sin(n*1.3+pz*.9)
                    r+=T*a*e*(lr*1.7+.26*hy+.04); g+=T*a*e*(lg*1.7+.06+.10*(1-hy)); b+=T*a*e*(lb*1.7+.10+.26*(1-hy)); T*=1-a
                    if T<.02: break
                s+=ds*(1+i*.018)
            out[y,x,0]=b;out[y,x,1]=g;out[y,x,2]=r;tr[y,x]=T
@nb.njit(fastmath=True,cache=True)
def march2(V,D,cam,lights,lc,steps,far,out,tr,jit):
    h,w,_=D.shape
    for y in range(h):
        for x in range(w):
            dx,dy,dz=D[y,x,0],D[y,x,1],D[y,x,2]; T=1.0; r=g=b=0.0; ds=far/steps; s0=max(.15,(-1.6-cam[2])/max(dz,.05)) if cam[2]<-1.7 else .15; s=s0+ds*jit[y&63,x&63]
            if dz<=.05 and cam[2]<-1.7: tr[y,x]=1.; continue
            if cam[2]<-1.7 and np.hypot(cam[0]+dx*s0,cam[1]+dy*s0)>9: tr[y,x]=1.; continue
            for i in range(steps):
                px,py,pz=cam[0]+dx*s,cam[1]+dy*s,cam[2]+dz*s
                n=smp(V,px*3.1,py*3.1,pz*3.1)*.9+smp(V,px*7.3+9,py*7.3,pz*7.3)*.42+smp(V,px*16.1,py*16.1+5,pz*16.1)*.21+smp(V,px*34.,py*34.,pz*34.)*.10
                tun=((px-.25*np.sin(pz*.8))**2+(py-.2*np.cos(pz*.6))**2)            # túnel libre por donde volamos
                d=n*.80-.42+min(tun*.40,.9)-.45*np.exp(-tun*3.0)
                ez=max(0.,.9-pz)/1.7+max(0.,pz-10.6)/1.5; er=max(0.,np.sqrt(px*px+py*py)-2.6)/2.2; d-=(ez*ez*1.5+ez*.4+er*er*1.4+er*.3); d-=max(0.,(s-s0)-3.6)*.5
                if d>0:
                    d=min(d,1.6); a=1-np.exp(-d*ds*7.5); lr=lg=lb=.0
                    for l in range(lights.shape[0]):
                        q=(px-lights[l,0])**2+(py-lights[l,1])**2+(pz-lights[l,2])**2; f=1/(.07+q*1.5); lr+=lc[l,2]*f; lg+=lc[l,1]*f; lb+=lc[l,0]*f
                    e=.05+1.15*np.exp(-d*3.2); hy=.5+.5*np.sin(n*1.3+pz*.9)
                    r+=T*a*e*(lr*1.7+.26*hy+.04); g+=T*a*e*(lg*1.7+.06+.10*(1-hy)); b+=T*a*e*(lb*1.7+.10+.26*(1-hy)); T*=1-a
                    if T<.02: break
                s+=ds*(1+i*.018)
            out[y,x,0]=b;out[y,x,1]=g;out[y,x,2]=r;tr[y,x]=T
_NL=np.array([[-.9,.55,3.0],[1.05,-.35,5.2],[-.7,-.6,7.6],[.8,.7,10.2],[-.2,.1,13.5]],np.float32); _NC=np.array([[.62,.42,.16],[.16,.36,.85],[.70,.46,.12],[.36,.16,.80],[.55,.60,.75]],np.float32)*.62
_J=np.random.default_rng(0).random((64,64)).astype(np.float32)
NEB=[]
def nebulosa(t,T):
    NEB.clear()
    u=t/T; w,h=640,360; D=cv2.resize(RAY,(w,h)); D=(D@(rz(.45*u)@ry(.14*np.sin(t*.6))).T.astype(np.float32)); o=np.zeros((h,w,3),np.float32); tr=np.zeros((h,w),np.float32); z=.2+.62*t+.052*t*t; cam=np.array([.25*np.sin(z*.8),.2*np.cos(z*.6),z],np.float32)
    march(vol(),D.astype(np.float32),cam,_NL,_NC,54,5.0,o,tr,_J); o=cv2.resize(G(o,1.0),(W,H),interpolation=cv2.INTER_CUBIC); tr=cv2.resize(tr,(W,H)); img=(1-np.exp(-np.maximum(o,0)*2.5))*255+tr[...,None]*np.array([40,16,12.])
    inv=(rz(.45*u)@ry(.14*np.sin(t*.6)))
    for l,c in zip(_NL,_NC):
        q=inv.T@(l-cam) if False else (l-cam)@inv
        if q[2]>.15: x,y=q[0]/q[2],q[1]/q[2]; a=np.hypot(_x-x,_y-y); w_=min(.11,.05/q[2]+.012); k_=min(1,2.2/q[2])*np.clip((q[2]-.2)/.6,0,1); img+=(np.exp(-a/w_)*.75*k_)[...,None]*(np.array([150,150,150.])+c*70); NEB.append((x,y,q[2],k_,c))
    return img.astype(np.float32).clip(0,253),1-tr
# ---- agujero negro (geodésicas)
@lru_cache(1)
def starmap():
    r=np.random.default_rng(9); m=np.zeros((1024,2048,3),np.float32); y=np.linspace(-1,1,1024)[:,None]; import maps; n=maps.noise(2048,1024,5,50,6); n2=maps.noise(2048,1024,9,51,6); X=np.linspace(0,2*np.pi,2048)[None]; d=y-.22*np.sin(X+1)
    m+=(np.exp(-(d/.13)**2)*np.clip(.6+.5*n,0,2)*(1-.7*np.exp(-((d+.02*n2)/.04)**2)))[...,None]*np.array([84,58,52.])+np.array([26,11,8.])
    for _ in range(2600): cv2.circle(m,(int(r.integers(2048)),int(r.integers(1024))),int(r.random()>.93),[float(v*r.uniform(.4,1)) for v in(255,240,225)],-1,cv2.LINE_AA)
    return m
@nb.njit(fastmath=True,cache=True)
def hole(D,cam,tm,NS,out,dirs,al):
    h,w,_=D.shape
    for y in range(h):
        for x in range(w):
            px,py,pz=cam[0],cam[1],cam[2]; vx,vy,vz=D[y,x,0],D[y,x,1],D[y,x,2]; hx,hy,hz=py*vz-pz*vy,pz*vx-px*vz,px*vy-py*vx; h2=hx*hx+hy*hy+hz*hz; T=1.0; r_=g_=b_=0.0; cap=False
            for i in range(260):
                r2=px*px+py*py+pz*pz; r=np.sqrt(r2)
                if r<1.0: cap=True; break
                if r>34 and px*vx+py*vy+pz*vz>0: break
                dt=min(max(.045*r,.03),1.0)*(1.0 if r>4 else .8); a=-1.5*h2/(r2*r2*r); ox,oy,oz=px,py,pz
                vx+=a*px*dt; vy+=a*py*dt; vz+=a*pz*dt; px+=vx*dt; py+=vy*dt; pz+=vz*dt
                if oy*py<0:
                    f=oy/(oy-py); qx,qz=ox+(px-ox)*f,oz+(pz-oz)*f; rr=np.sqrt(qx*qx+qz*qz)
                    if 2.6<rr<12.5:
                        ph=np.arctan2(qz,qx)+tm*5.2/rr**1.5; n=smp(NS,rr*5.5,np.cos(ph)*3.2+20,np.sin(ph)*3.2+20)*.55+smp(NS,rr*15.,np.cos(ph)*5.+20,np.sin(ph)*5.+20)*.35
                        e=min(1.,(rr-2.6)/.7)*max(0.,1-(rr-2.6)/9.9)**1.25; I=e*(1.0+.42*n); vk=np.sqrt(.5/rr); sp=np.sqrt(vx*vx+vy*vy+vz*vz); cs=(-(-qz)*vx-(qx)*vz)/(rr*sp); dop=1/(1-vk*cs*.95)**2.6; I=max(I,0)*dop
                        k=min(1.,(rr-2.6)/8); al_=min(.93,1.25*e*(1.+.3*n)); al_=max(al_,0)
                        r_+=T*al_*I*1.75; g_+=T*al_*I*(1.22-.62*k); b_+=T*al_*I*(.78-.66*k); T*=1-al_
                        if T<.03: break
            out[y,x,0]=b_;out[y,x,1]=g_;out[y,x,2]=r_; al[y,x]=0. if cap else T; dirs[y,x,0]=vx;dirs[y,x,1]=vy;dirs[y,x,2]=vz
@nb.njit(fastmath=True,cache=True)
def hole2(D,ini,hit,tm,NS,out,dirs,al):
    h,w,_=D.shape
    for y in range(h):
        for x in range(w):
            if not hit[y,x]: al[y,x]=1.; continue
            px,py,pz=float(ini[y,x,0]),float(ini[y,x,1]),float(ini[y,x,2]); vx,vy,vz=D[y,x,0],D[y,x,1],D[y,x,2]; hx,hy,hz=py*vz-pz*vy,pz*vx-px*vz,px*vy-py*vx; h2=hx*hx+hy*hy+hz*hz; T=1.0; r_=g_=b_=0.0; cap=False
            for i in range(260):
                r2=px*px+py*py+pz*pz; r=np.sqrt(r2)
                if r<1.0: cap=True; break
                if r>34.05 and px*vx+py*vy+pz*vz>0: break
                dt=min(max(.045*r,.03),1.0)*(1.0 if r>4 else .8); a=-1.5*h2/(r2*r2*r); ox,oy,oz=px,py,pz; ux,uy,uz=vx,vy,vz
                vx+=a*px*dt*.5; vy+=a*py*dt*.5; vz+=a*pz*dt*.5; px+=vx*dt; py+=vy*dt; pz+=vz*dt; r2=px*px+py*py+pz*pz; a=-1.5*h2/(r2*r2*np.sqrt(r2)); vx+=a*px*dt*.5; vy+=a*py*dt*.5; vz+=a*pz*dt*.5
                if oy*py<0:
                    f=oy/(oy-py)
                    for _ in range(3):
                        f2=f*f; f3=f2*f; h0,h1,h_2,h3=2*f3-3*f2+1,f3-2*f2+f,-2*f3+3*f2,f3-f2; g=h0*oy+h1*uy*dt+h_2*py+h3*vy*dt; dg=(6*f2-6*f)*(oy-py)+(3*f2-4*f+1)*uy*dt+(3*f2-2*f)*vy*dt
                        if abs(dg)>1e-9: f=min(1.,max(0.,f-g/dg))
                    f2=f*f; f3=f2*f; h0,h1,h_2,h3=2*f3-3*f2+1,f3-2*f2+f,-2*f3+3*f2,f3-f2; qx=h0*ox+h1*ux*dt+h_2*px+h3*vx*dt; qz=h0*oz+h1*uz*dt+h_2*pz+h3*vz*dt; rr=np.sqrt(qx*qx+qz*qz)
                    if 2.6<rr<12.5:
                        ph=np.arctan2(qz,qx)+tm*5.2/rr**1.5; n=smp(NS,rr*4.5,np.cos(ph)*3.2+20,np.sin(ph)*3.2+20)*.55+smp(NS,rr*11.,np.cos(ph)*5.+20,np.sin(ph)*5.+20)*.28
                        e=min(1.,(rr-2.6)/.7)*max(0.,1-(rr-2.6)/9.9)**1.25; I=e*(1.0+.42*n); vk=np.sqrt(.5/rr); sp=np.sqrt(vx*vx+vy*vy+vz*vz); cs=(-(-qz)*vx-(qx)*vz)/(rr*sp); dop=1/(1-vk*cs*.95)**2.6; I=max(I,0)*dop
                        k=min(1.,(rr-2.6)/8); al_=min(.93,1.25*e*(1.+.3*n)); al_=max(al_,0); nf=min(1.,max(0.,(np.sqrt((qx-ini[y,x,0])**2+ini[y,x,1]**2+(qz-ini[y,x,2])**2)-.6)/6.4)); al_*=nf*nf*(3-2*nf)   # el disco se aclara al atravesarlo
                        r_+=T*al_*I*1.75; g_+=T*al_*I*(1.22-.62*k); b_+=T*al_*I*(.78-.66*k); T*=1-al_
                        if T<.03: break
            out[y,x,0]=b_;out[y,x,1]=g_;out[y,x,2]=r_; al[y,x]=0. if cap else T; dirs[y,x,0]=vx;dirs[y,x,1]=vy;dirs[y,x,2]=vz
def agujero(t,T):
    u=t/T; w,h=800,450; D=cv2.resize(RAY,(w,h)); e=u*u*(3-2*u); d=25-13.5*e-2.2*u**5; az=.35+.95*u; el=.13+.10*np.sin(u*2.6); cam=d*np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)]); f=nrm(-cam+np.array([np.cos(az),0,np.sin(az)])*(1.0+8.5*ss(.62,1,u)**1.6)*1.0); r=nrm(np.cross([0,1,0],f)); up=np.cross(f,r); M=np.stack([r,up,f],1)@rz(.16-.42*u)
    D=(D@M.T.astype(np.float32)).astype(np.float32); o=np.zeros((h,w,3),np.float32); dr=np.zeros((h,w,3),np.float32); al=np.zeros((h,w),np.float32); hole(D,cam.astype(np.float64),t*1.6,vol(),o,dr,al)
    dr/=np.linalg.norm(dr,axis=-1,keepdims=True); m=starmap(); B=cv2.remap(m,((np.arctan2(dr[...,0],dr[...,2])/(2*np.pi)+.5)*2047).astype(np.float32),((.5-np.arcsin(np.clip(dr[...,1],-1,1))/np.pi)*1023).astype(np.float32),1,borderMode=cv2.BORDER_WRAP)
    im=(1-np.exp(-np.maximum(o,0)*1.25))*255; im+=G(im,14)*.30+G(im,45)*.16; im=cv2.resize(im+B*al[...,None],(W,H),interpolation=cv2.INTER_CUBIC); return im.clip(0,253),np.ones((H,W),np.float32)
# ---- galaxias
def face(N,seed,wind=3.1,arms=2,hue=0.):
    r_=np.random.default_rng(seed); y,x=np.mgrid[-1:1:N*1j,-1:1:N*1j].astype(np.float32); r=np.hypot(x,y)+1e-4; th=np.arctan2(y,x)
    def fb(s0,g=.6):
        o=np.zeros((N,N),np.float32); a=1; s=s0*N/2200
        for i in range(6): k=max(1.5,s/2**i); o+=a*cv2.resize(r_.normal(size=(int(N/k)+3,)*2).astype(np.float32),(N,N),interpolation=cv2.INTER_CUBIC); a*=g
        return o/o.std()
    w1,w2=fb(300),fb(120); ph=arms*(th-wind*np.log(r+.05))+.33*w1; arm=np.exp(-(1-np.cos(ph))*2.1)+.42*np.exp(-(1-np.cos(ph+2.3+.5*w2))*3.2); disk=np.exp(-r/.30)*np.clip((1-r)/.18,0,1)
    d=disk*(.10+1.25*arm*np.clip(r/.12,0,1)*(1+.42*w2).clip(.1)); dust=np.clip(np.exp(-(1-np.cos(ph+.95))*7)+.30*(w2>1.0),0,1)*np.clip(r/.10,0,1)*np.clip((.85-r)/.2,0,1); core=np.exp(-(r/.085)**1.15)*1.15+.30*np.exp(-r/.14)
    c=lambda a,b: np.array(a)*(1-hue)+np.array(b)*hue; blue,gold,vio=c([1.0,.62,.34],[.55,.66,.80]),c([.20,.60,1.0],[.22,.50,1.0]),c([.80,.34,.62],[.40,.36,.80])
    hii=np.zeros((N,N),np.float32); p=(arm*disk*np.clip((r-.13)/.1,0,1)*(w1>-.2)).ravel().astype(float); p/=p.sum()
    for i in r_.choice(N*N,int(420*(1-hue*.7)),p=p): cv2.circle(hii,(int(i%N),int(i//N)),max(1,int(r_.uniform(3,9)*N/2200)),float(r_.uniform(.5,1)),-1,cv2.LINE_AA)
    hii=G(hii,max(.8,5*N/2200))*1.5; I=(d*(1-.72*dust))[...,None]*(blue*np.clip(r/.5,0,1)[...,None]+vio*np.clip(1-abs(r-.33)/.28,0,1)[...,None]*.55+gold*np.clip(1-r/.42,0,1)[...,None])*1.7+(core*(1-.35*dust))[...,None]*gold+(hii*.75)[...,None]*np.array([.62,.30,1.0]); return I.astype(np.float32)
@lru_cache(1)
def bigface(): return face(3000,4)
@lru_cache(1)
def sprites():
    L=[face(700,s,w,a,h) for s,w,a,h in((1,3.1,2,0),(2,2.2,2,.3),(3,4.0,2,.1),(5,2.6,3,0),(6,3.4,2,.8),(7,1.8,2,.5),(8,3.0,4,.2))]; y,x=np.mgrid[-1:1:700j,-1:1:700j]; r=np.hypot(x,y); L.append((np.exp(-r/.13)[...,None]*np.array([.42,.72,1.0])*1.3*np.clip((1-r)/.3,0,1)[...,None]).astype(np.float32)); return [[l,cv2.resize(l,(175,175),interpolation=cv2.INTER_AREA),cv2.resize(l,(44,44),interpolation=cv2.INTER_AREA)] for l in L]
@lru_cache(1)
def soft():
    I=bigface(); k=cv2.resize(I,(600,600),interpolation=cv2.INTER_AREA); k=G(cv2.medianBlur(k,5),2.2); return k
def viaLactea(t,T):
    u=t/T; acc=np.zeros((H,W,3),np.float32); e=u**1.7; hgt=.030+1.02*e; cam=np.array([.22*(1-u),hgt,-1.0+.30*u]); pit=np.arctan2(hgt,-cam[2])*(.80+.12*u)-.03*(1-u); Mx=ry(-.10*(1-u))@rx(pit)@rz(.42-.62*u); D=RAY@Mx.T.astype(np.float32)
    for y,g in((.016,.26),(.008,.36),(0,.80),(-.008,.36),(-.016,.26)):
        I=bigface() if y==0 else soft(); N=I.shape[0]; s=(y-cam[1])/np.where(np.abs(D[...,1])<1e-4,1e-4,D[...,1]); X=(cam[0]+D[...,0]*s); Z=(cam[2]+D[...,2]*s); ok=(s>0); a=.4*u; c_,s_=np.cos(a),np.sin(a); mx=((X*c_-Z*s_+1)*.5*(N-1)); my=((X*s_+Z*c_+1)*.5*(N-1)); q=cv2.remap(I,np.where(ok,mx,-9).astype(np.float32),np.where(ok,my,-9).astype(np.float32),1,borderValue=(0,0,0)); acc+=q*g*np.clip(1/(np.abs(D[...,1])*3+.25),0,1.9)[...,None]
    q=-cam@Mx
    if q[2]>.05: dx=np.hypot((_x-q[0]/q[2]),(_y-q[1]/q[2])*1.25)*q[2]; acc+=(np.exp(-(dx/.075)**1.3)*.9)[...,None]*np.array([.20,.60,1.0])
    img=(1-np.exp(-acc*1.25))*255; return (img+np.array([26,10,9.])*np.exp(-acc.sum(-1,keepdims=True))).astype(np.float32).clip(0,253),np.clip(acc.max(-1)*1.6,0,1)*.7
_r=np.random.default_rng(12); NG=520; GX,GY,GZ=_r.uniform(-9,9,NG),_r.uniform(-5.5,5.5,NG),_r.uniform(0,26,NG); GX+=np.sign(GX)*.42; GY+=np.sign(GY)*.2; GS=np.minimum(.24*(1-_r.random(NG))**(-.5),1.15); GK=_r.integers(0,8,NG); GA=_r.uniform(0,np.pi,NG); GI=_r.uniform(.22,.95,NG)
def galaxias(t,T):
    u=t/T; acc=np.zeros((H,W,3),np.float32); d=2.6*t+2.4*(np.exp(.265*t)-1); z=(GZ-d)%26; sp=2.6+2.4*.265*np.exp(.265*t); roll=rz(.05*t+.006*t*t); dens=NG*min(1,.42+.7*u); S_=sprites()
    for i in np.argsort(-z):
        if i>dens or z[i]<.22: continue
        P=roll@np.array([GX[i],GY[i],z[i]]); x=P[0]/z[i]*(W/2)/F+W/2; y=-P[1]/z[i]*(W/2)/F+H/2; R=GS[i]/z[i]*(W/2)/F
        if x<-R or x>W+R or y<-R or y>H+R: continue
        fade=np.clip((26-z[i])/7,0,1)*np.clip((z[i]-.22)/.5,0,1); lv=0 if R>90 else 1 if R>16 else 2; I=S_[GK[i]][lv]; m=I.shape[0]; ca,sa=np.cos(GA[i]),np.sin(GA[i]); k=2*R/m
        st=1+min(3.2,max(0,(sp/z[i]*.15-.25)))*np.clip(1.4-R/160,0,1); A=np.array([[ca,-sa*GI[i]],[sa,ca*GI[i]]])*k                 # estela radial por velocidad
        rd=np.array([x-W/2,y-H/2]); rd/=np.linalg.norm(rd)+1e-6; A=(np.eye(2)+(st-1)*np.outer(rd,rd))@A; ex=int(np.abs(A).sum(1).max()*m/2)+2; x0,y0,x1,y1=max(0,int(x-ex)),max(0,int(y-ex)),min(W,int(x+ex)),min(H,int(y+ex))
        if x1<=x0 or y1<=y0: continue
        M=np.c_[A,np.array([x-x0,y-y0])-A@np.array([m/2,m/2])].astype(np.float32); acc[y0:y1,x0:x1]+=cv2.warpAffine(I,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*float(fade)*(1.0/st**.5)*1.15
    n=_neb2d(14); web=ss(.5,1,u); 
    if False:
        rh=np.hypot(_x,_y); acc+=(web*.16*np.exp(-rh/.10))[...,None]*np.array([.75,.70,1.0])
    img=(1-np.exp(-acc*1.3))*255; return (img+np.array([22,8,7.])*np.exp(-acc.sum(-1,keepdims=True)*2)).astype(np.float32).clip(0,253),np.clip(acc.max(-1)*1.5,0,1)*.8
def ultimo(t,T):
    """las luces se acaban: enrojecen, se alejan y queda una"""
    u=t/T; acc=np.zeros((H,W,3),np.float32); r=np.random.default_rng(77); S_=sprites(); d=9*t*(1-.35*u)
    for i in range(46):
        X,Y,Z=r.uniform(-7,7),r.uniform(-4,4),r.uniform(1,34); z=Z-d; k=r.integers(8); a,inc,s=r.uniform(0,3),r.uniform(.3,.9),r.uniform(.12,.4)
        if z<.4: continue
        x=X/z*(W/2)/F+W/2; y=-Y/z*(W/2)/F+H/2; R=s/z*(W/2)/F
        if x<-R or x>W+R or y<-R or y>H+R or R<.7: continue
        I=S_[k][0 if R>90 else 1 if R>16 else 2]; m=I.shape[0]; q=2*R/m; A=np.array([[np.cos(a),-np.sin(a)*inc],[np.sin(a),np.cos(a)*inc]])*q; M=np.c_[A,np.array([x,y])-A@np.array([m/2,m/2])].astype(np.float32); f=float(np.clip((z-.4)/.8,0,1)*np.clip((30-z)/8,0,1)); acc+=cv2.warpAffine(I,M,(W,H))*f
    red=ss(0,.8,u); acc=acc*(1-red)+acc.mean(-1,keepdims=True)*np.array([.14,.30,1.1])*red; acc*=float(1-ss(.45,.92,u)); R=float(13*(1-u)+2.2); dd=np.hypot(_x*W/2/F,(_y*W/2/F)*1.0); acc+=(np.exp(-(dd/R)**1.2)*1.6*(1-ss(.9,.985,u)))[...,None]*np.array([.45,.70,1.0]); b=1-ss(.3,.9,u); return ((1-np.exp(-acc*1.3))*255+np.array([18,7,6.])*b).astype(np.float32).clip(0,253),np.ones((H,W),np.float32)*float(red)
