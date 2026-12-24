"""El viaje en un solo plano: del tubo del telescopio (16 s) al negro (126 s). Un único universo colocado a lo largo de la ruta; cuadro(T) lo pinta de atrás hacia delante."""
import numpy as np,cv2,math
import space as E, rumbo as R
from space import W,H,F,RAY,G,ss,nrm,_x,_y,rx,ry,rz
from rumbo import key,paso
K=np.array([[W/2/F,0,W/2],[0,-W/2/F,H/2],[0,0,1.]]); Ki=np.linalg.inv(K); I3=np.eye(3)
_r=np.random.default_rng
import functools; memo=functools.lru_cache(1)
# ---------- cielo: una esfera que solo gira
@memo
def mapas():
    import maps
    y=np.linspace(-1,1,1024)[:,None]; X=np.linspace(0,2*np.pi,2048,endpoint=False)[None]
    per=lambda n: n*ss(0,160,np.arange(2048))[None]+np.roll(n,1024,1)*(1-ss(0,160,np.arange(2048)))[None]
    n,n2,n3=[per(maps.noise(2048,1024,s,o,6)) for s,o in((5,50),(9,51),(3,52))]; d=y-.16*np.sin(X+1)
    a=(np.exp(-(d/.17)**2)*np.clip(.62+.5*n,0,2)*(1-.75*np.exp(-((d+.03*n2)/.045)**2)))[...,None]*np.array([92,62,58.])+np.array([28,12,8.])+(n3.clip(0)*2.2)[...,None]*np.array([1.5,.7,.5])
    r=_r(31); b=np.zeros((1024,2048,3),np.float32)+np.array([22,8,7.],np.float32)
    for _ in range(1500):                                                  # galaxias remotas
        v=r.uniform(.25,1)**2*150; c=np.array([(.95,.72,.55),(.55,.78,1.),(.8,.6,.75)][r.integers(3)])*v; cv2.ellipse(b,(int(r.integers(2048)*8),int((.5-np.arcsin(r.uniform(-.97,.97))/np.pi)*1024*8)),(int(r.uniform(8,26)),int(r.uniform(5,12))),float(r.uniform(0,180)),0,360,c.tolist(),-1,cv2.LINE_AA,3)
    return a.astype(np.float32),G(b,.7)
def cielo(D,T):
    q=float(ss(99.5,103.5,T)); d=D@R.cielo(T).astype(np.float32); u=((np.arctan2(d[...,0],d[...,2])/(2*np.pi)+.5)*2048).astype(np.float32); v=((.5-np.arcsin(np.clip(d[...,1],-1,1))/np.pi)*1023).astype(np.float32); o=0
    for m,k in zip(mapas(),(1-q,q)):
        if k>0: o=o+cv2.remap(m,u,v,1,borderMode=cv2.BORDER_WRAP)*np.float32(k)
    return o
# ---------- láminas de Blender recolocadas en la ruta
def lamina(img,mask,folder,f,V,Vp=I3,acerca=1.):
    """f: fotograma; Vp: giro con que se rindió; acerca<1: el mismo objeto, más lejos"""
    p=E.S+f'seq/{folder}/{f:03d}.png'; a=cv2.imread(p,-1)
    if a is None: return
    a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32); P=np.diag([1,1,1/acerca])          # alejarse = dividir por la distancia
    M=V@P@Vp.T
    if abs(M-I3).max()>1e-6:
        Hm=K@M@Ki; a=cv2.warpPerspective(a,Hm,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE if acerca>=1 else cv2.BORDER_CONSTANT) if acerca>.5 else mini(a,Hm,acerca)
    k=a[...,3:]/255*float(ss(.03,.09,acerca)); img[:]=img*(1-k)+a[...,:3]*k; mask[:]=np.maximum(mask,k[...,0])
def mini(a,Hm,s):
    k=max(1,int(1/s/1.4)); 
    if k>1: a=cv2.blur(a,(k,k))
    return cv2.warpPerspective(a,Hm,(W,H),flags=cv2.INTER_LINEAR)
def lejos(v,z0,k): return z0*math.exp(1.*v*0)/(z0*math.exp(k[0]*v+k[1]*v*v))
# ---------- agujero negro sobre el mismo cielo
def agujero(T,V,D):
    p=np.array([-8.2,-2.7,paso(T,99.6,3.3,7,.30)]); dist=np.linalg.norm(p)
    if dist>420 or p[2]<-26: return D,None,None
    Rh=rz(.34)@rx(-.16); w,h=(800,450); d=cv2.resize(D,(w,h))@Rh.astype(np.float32); cam=-(p@Rh); o=np.zeros((h,w,3),np.float32); dr=d.copy(); al=np.ones((h,w),np.float32)
    b=np.linalg.norm(np.cross(d,cam.astype(np.float32)),axis=-1); s=-(d@cam.astype(np.float32)); hit=((b<33.5)&((s>0)|(dist<34)))
    ini=np.zeros_like(d); 
    if dist>34: t0=np.maximum(s-np.sqrt(np.maximum(34.**2-b*b,0)),0); ini=cam.astype(np.float32)+d*t0[...,None]
    else: ini[:]=cam
    E.hole2(d.astype(np.float32),ini.astype(np.float32),hit,(T-94)*1.6,E.vol(),o,dr,al); dr/=np.linalg.norm(dr,axis=-1,keepdims=True)+1e-9
    atras=1-float(ss(2,17,-p[2])); k=((1-ss(20,33,b))*atras)[...,None].astype(np.float32); dr=d*(1-k)+dr*k; up=lambda a: cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)
    D2=up(dr@Rh.T.astype(np.float32)); D2/=np.linalg.norm(D2,axis=-1,keepdims=True); im=(1-np.exp(-np.maximum(o,0)*1.25))*255; g=min(1,30/dist); im=im+G(im,max(1,14*g))*.30+G(im,max(1,45*g))*.16
    return D2,(up(im),up(al).clip(0,1)),np.maximum(1-up(al),up(((1-ss(9,15,b))*atras).astype(np.float32))).clip(0,1)
# ---------- nuestra galaxia, sobrevolada
hg,zg,xg,ag=key((97,.010),(100,.030),(101.5,.10),(103,.33),(105.2,.93),(106.6,1.22),(108.6,1.62),(111,2.1)),key((97,-1.30),(100,-1.06),(103,-.90),(105.2,-.66),(106.6,-.25),(108.6,.95),(111,3.4)),key((97,.30),(103,.12),(106,.0),(111,-.1)),key((98.6,0),(101.2,1),(109.5,1),(111,0))
def lactea(img,mask,D,T,V):
    amp=ag(T)
    if amp<=0: return
    u=(T-100)/6; cam=np.array([xg(T),hg(T),zg(T)]); acc=np.zeros((H,W,3),np.float32)
    for y,g in((.016,.26),(.008,.36),(0,.80),(-.008,.36),(-.016,.26)):
        I=E.bigface() if y==0 else E.soft(); N=I.shape[0]; s=(y-cam[1])/np.where(np.abs(D[...,1])<1e-4,1e-4,D[...,1]); X=cam[0]+D[...,0]*s; Z=cam[2]+D[...,2]*s; ok=s>0; a=.30*u; c_,s_=np.cos(a),np.sin(a); mx=(X*c_-Z*s_+1)*.5*(N-1); my=(X*s_+Z*c_+1)*.5*(N-1)
        acc+=cv2.remap(I,np.where(ok,mx,-9).astype(np.float32),np.where(ok,my,-9).astype(np.float32),1,borderValue=(0,0,0))*g*np.clip(1/(np.abs(D[...,1])*3+.25),0,1.9)[...,None]
    q=V@(-cam)
    if q[2]>.05: dx=np.hypot(_x-q[0]/q[2],(_y-q[1]/q[2])*1.25)*q[2]; acc+=(np.exp(-(dx/.075)**1.3)*.9)[...,None]*np.array([.20,.60,1.0])
    acc=acc*amp; e=np.exp(-acc*1.25); img[:]=img*np.exp(-acc.max(-1,keepdims=True)*1.6)+(1-e)*255; mask[:]=np.maximum(mask,np.clip(acc.max(-1)*1.6,0,1)*.7)
# ---------- galaxias: velocidad continua, y al final dejan de llegar
_t=np.arange(96,127,1/96); _v=np.where(_t<122,2.6+.636*np.exp(.265*(_t-106)),0); _v[_t>=122]=np.interp(_t[_t>=122],[122,123,126],[2.6+.636*np.exp(4.24),40,16]); _d=np.cumsum(_v)/96; HR=_r(8).random((E.NG,80))
# cada vez que una galaxia vuelve a salir lo hace en otro sitio y con otra forma, para que no se repita el dibujo
_h=_r(21); HX,HY=_h.uniform(-9,9,(E.NG,80)),_h.uniform(-5.5,5.5,(E.NG,80)); HX+=np.sign(HX)*.42; HY+=np.sign(HY)*.2; HS=np.minimum(.24*(1-_h.random((E.NG,80)))**(-.5),1.15); HK=_h.integers(0,8,(E.NG,80)); HA=_h.uniform(0,np.pi,(E.NG,80)); HI=_h.uniform(.22,.95,(E.NG,80))
def galaxias(img,mask,T,V):
    if T<101: return
    d=np.interp(T,_t,_d); sp=np.interp(T,_t,_v); acc=np.zeros((H,W,3),np.float32); n=np.floor((E.GZ-d)/26).astype(int); z=E.GZ-d-26*n; Tb=np.interp(E.GZ-26*(n+1),_d,_t); pr=np.where(Tb<118,.62+.03*(Tb-104).clip(0,13),1-ss(120.6,123.4,Tb)); S_=E.sprites(); f_=W/2/F; ent=float(ss(100.5,104.5,T))
    red=float(ss(121.8,124.4,T)); dim=float(1-ss(123.4,125.5,T))
    for i in np.argsort(-z):
        if HR[i,n[i]%80]>pr[i] or z[i]<.22: continue
        q_=(i,n[i]%80); P=V@np.array([HX[q_],HY[q_],z[i]])
        if P[2]<.15: continue
        x=P[0]/P[2]*f_+W/2; y=-P[1]/P[2]*f_+H/2; Rr=HS[q_]/P[2]*f_
        if x<-Rr or x>W+Rr or y<-Rr or y>H+Rr: continue
        fade=np.clip((26-z[i])/7,0,1)*np.clip((z[i]-.22)/.5,0,1)*ent; lv=0 if Rr>90 else 1 if Rr>16 else 2; I=S_[HK[q_]][lv]; m=I.shape[0]; ca,sa=np.cos(HA[q_]),np.sin(HA[q_]); k=2*Rr/m
        st=1+min(3.2,max(0,(sp/z[i]*.15-.25)))*np.clip(1.4-Rr/160,0,1); A=np.array([[ca,-sa*HI[q_]],[sa,ca*HI[q_]]])*k; rd=np.array([x-W/2,y-H/2]); rd/=np.linalg.norm(rd)+1e-6; A=(np.eye(2)+(st-1)*np.outer(rd,rd))@A
        ex=int(np.abs(A).sum(1).max()*m/2)+2; x0,y0,x1,y1=max(0,int(x-ex)),max(0,int(y-ex)),min(W,int(x+ex)),min(H,int(y+ex))
        if x1<=x0 or y1<=y0: continue
        M=np.c_[A,np.array([x-x0,y-y0])-A@np.array([m/2,m/2])].astype(np.float32); acc[y0:y1,x0:x1]+=cv2.warpAffine(I,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*float(fade/st**.5*1.15)
    if red>0: acc=acc*(1-red)+acc.mean(-1,keepdims=True)*np.array([.14,.30,1.1])*red
    acc=(acc*dim).astype(np.float32); u=float(np.clip((T-122)/4,0,1)); q=float(ss(120.4,123,T)*(1-ss(125.35,125.92,T)))
    if q>0: rr=13*(1-u)+2.2; dd=np.hypot(_x,_y)*W/2/F; acc+=(np.exp(-(dd/rr)**1.2)*1.6*q)[...,None]*np.array([.45,.70,1.0])
    img[:]=img*np.exp(-acc.max(-1,keepdims=True)*2)+(1-np.exp(-acc*1.3))*255; mask[:]=np.maximum(mask,np.clip(acc.max(-1)*1.5,0,1)*.8)
# ---------- nebulosa: una nube con principio y final
def zneb(T): s=T-82.4; return .2+.75*s+.06*s*s if s>0 else .2+.75*s-.10*max(0,-s-.5)**3
def nebulosa(img,mask,T,V,D):
    E.NEB.clear(); z=zneb(T)
    if z<-60 or z>13.4: return
    c_=float(ss(-3,0,z)); cam=np.array([.25*np.sin(z*.8)*c_,.2*np.cos(z*.6)*c_,z],np.float32); w,h=640,360; d=cv2.resize(D,(w,h)).astype(np.float32); o=np.zeros((h,w,3),np.float32); tr=np.ones((h,w),np.float32)
    E.march2(E.vol(),d,cam,E._NL,E._NC,54,5.0,o,tr,E._J); up=lambda a: cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC); o=up(G(o,1.0)); tr=up(tr).clip(0,1); n=(1-np.exp(-np.maximum(o,0)*2.5))*255
    for l,c in zip(E._NL,E._NC):
        q=V@(l-cam)
        if q[2]>.15: x,y=q[0]/q[2],q[1]/q[2]; a=np.hypot(_x-x,_y-y); k_=min(1,2.2/q[2])*np.clip((q[2]-.2)/.6,0,1); n+=(np.exp(-a/min(.11,.05/q[2]+.012))*.75*k_*ss(-14,-2,z))[...,None]*(np.array([150,150,150.])+c*70); E.NEB.append((x,y,q[2],k_*float(ss(-12,-3,z)),c))
    img[:]=img*tr[...,None]+n; mask[:]=np.maximum(mask*tr,1-tr)
# ---------- cometa
def cometa(img,mask,T,V):
    if not 72<T<85: return
    s=T-78; z=max(.42,3.75-.80*s) if s>0 else 3.75-.80*s+.10*(-s)**3; p=V@np.array([1.25-.4875*s if s>-1 else 1.7375+.25*(-s-1),.62-.1875*s if s>-1 else .8075+.12*(-s-1),z]); f=float(ss(72,74.5,T)*(1-ss(82.6,84.4,T)))
    x0,y0=p[0]/p[2],p[1]/p[2]; dr=nrm((.80,.46,0))[:2]; k=1/p[2]; a=(_x-x0)*dr[0]+(_y-y0)*dr[1]; b=-(_x-x0)*dr[1]+(_y-y0)*dr[0]; L=2.4*k; w=.028*k+.13*np.clip(a,0,None)
    st=np.interp((b/(w+1e-4)*90+450).ravel(),np.arange(900),E.noise1(900,3,(30,90,220))).reshape(H,W); tail=np.exp(-(b/w)**2)*np.exp(-np.clip(a,0,None)/L*2.6)*(a>0)*(1+.30*st)*.95; b2=b-.16*np.clip(a,0,None)**1.35; du=np.exp(-(b2/(w*1.5))**2)*np.exp(-np.clip(a,0,None)/L*3.4)*(a>0)*.6; r=np.hypot(_x-x0,_y-y0)/k; co=np.exp(-(r/.055))*1.5+np.exp(-(r/.016)**2)*1.4
    img+=((tail[...,None]*np.array([235,190,96.])+du[...,None]*np.array([140,190,225.])+co[...,None]*np.array([245,238,205.]))*f).astype(np.float32).clip(0); mask[:]=np.maximum(mask,np.clip(tail+co,0,1)*.8*f)
# ---------- cinturón de asteroides: un tramo de la ruta, no un bucle
_a=_r(5); NA=880; AX,AY=_a.uniform(-7,7,NA),_a.uniform(-4,4,NA); AX+=np.sign(AX)*.34; AY+=np.sign(AY)*.14; AZ=_a.triangular(0,24,54,NA); AS=np.minimum(.05*(1-_a.random(NA))**(-.62),.62); AW=_a.uniform(2,9,NA)
def asteroides(img,mask,T,V):
    if not 40.5<T<56: return
    d=5.6*(T-46.2)+.18*(T-46.2)*abs(T-46.2); z=AZ-d
    for i in np.argsort(-z):
        if .1<z[i]<19: E.rock2(img,mask,V@np.array([AX[i],AY[i],z[i]]),AS[i],int(i%4),int(i*7+T*AW[i])%30,i*1.3,float(np.clip((19-z[i])/8,0,1)))
# ---------- planetas
def saturno(img,mask,T,V):
    z=paso(T,70.9,1.18,6.5,.42)
    if not -1.9<z<900: return
    N=nrm(V@np.array([.20,.94,-.22])); s=nrm(V@np.array([-.45,.52,-.62])); C=V@np.array([-1.72,-.62+.40*float(ss(67.5,71.5,T)),z]); ax=np.linalg.qr(np.c_[N,[0,0,1.],[1,0,0.]])[0]; ax=ax*np.sign(ax[:,0]@N) if ax[:,0]@N<0 else ax; rot=np.c_[ax[:,1],N,np.cross(ax[:,1],N)]
    hit=E.planet(img,mask,C,1.,'sat',rot,s,atm=(140,190,225),thick=.012,gain=1.2,ringN=N); E.rings(img,mask,C,1.,N,s,hit); q=_r(2); k=float(ss(68.2,69.8,T)*(1-ss(72,73.2,T)))
    if k>0:
        for _ in range(420):
            a,b,c=q.uniform(-3,3),q.normal()*.05-.02,q.uniform(0,3); zz=(c-T*2.6)%3+.03; P=V@np.array([a,-.35+b,zz])
            if P[2]>.03:
                x,y=int(P[0]/P[2]*W/2/F+W/2),int(-P[1]/P[2]*W/2/F+H/2)
                if 0<=x<W and 0<=y<H: cv2.circle(img,(x,y),int(min(5,.011/zz*W/2)),(np.array([150,190,215])*k*min(1,(3-zz))+img[y,x]*(1-k)).tolist(),-1,cv2.LINE_AA)
def planetas(img,mask,T,V):
    P=lambda c,r,t,rot,s,**k: E.planet(img,mask,V@np.array(c),r,t,V@rot,nrm(V@np.array(s)),**k)
    z=paso(T,78.6,.80,6,.35)                                                        # Neptuno y Tritón
    if -2<z<900 and T>60: P((-1.42,-.42,z),1.,'nep',rz(.45)@ry(.6+.04*(T-72)),(-.45,.42,-.68),atm=(255,190,110),thick=.03,gain=1.12); P((.65,.72,z+1.5),.09,None,I3,(-.45,.42,-.68),flat=(200,190,196))
    if T>58: saturno(img,mask,T,V)
    z=paso(T,60.9,1.02,6.5,.42); s=(-.72,.32,-.52)                                  # Júpiter y dos lunas
    if -2<z<900 and T>42: P((-1.7,1.0,z*1.25+.9),.13,None,I3,s,flat=(96,170,214),gain=1.1); P((1.28,-.46,z),1.,'jup',rz(.22)@ry(2.1+.075*(T-52)),s,atm=(150,190,235),thick=.012,gain=1.28); P((-.42,.27,z*.72-.5),.062,None,I3,s,flat=(214,214,206),gain=1.1)
    asteroides(img,mask,T,V)
    z=paso(T,45.9,1.30,5,.40)                                                       # Marte y Fobos
    if -2<z<700 and T>31:
        P((1.20,-.66,z),1.,'mars',rz(-.4)@ry(1.1+.05*(T-40))@rx(.2),(-.72,.38,-.40),atm=(120,150,225),thick=.02,gain=1.25); q=z*.62-.4
        if .12<q<60: E.rock2(img,mask,V@np.array([-1.0+.3*float(ss(40,46,T)),.58,q]),.17,0,int((T-40)*9)%30,0.,1.)
# ---------- la Tierra y lo que la rodea
def tierra(img,mask,T,V):
    if T<33:                                                                        # la Tierra queda debajo
        u=(T-20)/10; g=52*float(ss(.12,1,u))**1.25 if u>.12 else 0; p=V@rx(np.radians(-17+g)); E.planet(img,mask,p@np.array([-.06,-(1.075+.42*max(0,u)**1.7),.16]),1.,'earth',(p@rz(.35)@ry(2.25+.10*u)@rx(-.9)),nrm(p@np.array([-.55,.42,.35])),atm=(255,176,88),thick=.022,gain=1.2)
def nave(img,mask,n,T,T0,V,z0,p,fin):
    f=int(round((T-T0)*24)); 
    if f>fin or f<-110: return
    e=1+float(ss(20,80,f))*dict(iss=.12,hubble=.10,voy=.15)[n]/(z0*(1-f/143)**p) if 20<f<84 else 1.     # las láminas 0-83 se rindieron un pelo más lejos
    v=max(0,(T0-T)/6); lamina(img,mask,n,max(0,f),V,I3,math.exp(-(p*v+9*v*v))*e)
def luna(img,mask,T,V):
    f=int(round((T-30)*24))
    if f>261 or T<24: return
    v=max(0,30-T); lamina(img,mask,'moon',max(0,f),V,R.look(*R.moonlook(max(0,f)/239)),math.exp(-(.13*v+.10*v*v)))
def cuadro(T):
    V=R.V(T); D=(RAY@V.astype(np.float32)); mask=np.zeros((H,W),np.float32); hm=None; h=None
    if 80<T<106: D2,h,hm=agujero(T,V,D)
    else: D2=D
    img=cielo(D2,T); base=1-.93*float(ss(122.5,125.2,T)); img*=base; lactea(img,mask,D2,T,V); galaxias(img,mask,T,V)
    if h is not None: img=img*h[1][...,None]+h[0]; mask=np.maximum(mask*h[1],hm)
    img=np.ascontiguousarray(img.astype(np.float32))
    if T<96: nebulosa(img,mask,T,V,D)
    cometa(img,mask,T,V)
    if T<82: planetas_y_naves(img,mask,T,V)
    if T<20.6: img,mask=tubo(img,mask,T)
    return img.clip(0,253),mask.clip(0,1)
def planetas_y_naves(img,mask,T,V):
    planetas(img,mask,T,V)
    if T>66: nave(img,mask,'voy',T,71.0,V,7.5,1.5,141)
    luna(img,mask,T,V); 
    if T>17: nave(img,mask,'hubble',T,22.8,V,9,1.55,125)
    nave(img,mask,'iss',T,18.8,V,10,1.55,145); tierra(img,mask,T,V)
def tubo(im,mk,T):
    t=T-16; c,m=E.tubo(t,4.); rh=np.hypot(_x,_y)+1e-4; cam=E.CAM(t); rad=.36/(17.5-cam); k=np.clip((rad-rh)/(1.5*2*F/W)+.5,0,1)[...,None].astype(np.float32); return (c*(1-k)+im*k).astype(np.float32),(1-k[...,0])+mk*k[...,0]
