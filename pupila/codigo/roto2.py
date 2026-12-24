"""Rotoscopia v2: más tonal y realista; el trazo flota de forma continua (24 fps)."""
import numpy as np, cv2, numba as nb
from functools import lru_cache
G=lambda a,s: cv2.GaussianBlur(a,(0,0),s)
def lab(b): return cv2.cvtColor(b.astype(np.float32)/255,cv2.COLOR_BGR2Lab)
def unlab(l): return np.clip(cv2.cvtColor(l.astype(np.float32),cv2.COLOR_Lab2BGR)*255,0,255)
@lru_cache(64)
def _nf(h,w,s,seed):
    r=np.random.default_rng(seed); k=max(1,s//4); n=G(r.normal(size=(h//k+3,w//k+3)).astype(np.float32),s/k); n/=n.std()
    return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def flow(h,w,s,seed,t,per):
    """ruido suave que evoluciona: claves cada `per` fotogramas, mezcla de varianza constante"""
    k=int(t//per); u=(t/per-k); u=u*u*(3-2*u); a=_nf(h,w,s,seed*1000+k%7); b=_nf(h,w,s,seed*1000+(k+1)%7); c,d=np.float32(np.cos(u*np.pi/2)),np.float32(np.sin(u*np.pi/2))
    return (a*c+b*d).astype(np.float32)
@lru_cache(2)
def _grid(h,w): return np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
def warp(a,s,seed,t,per,amp):
    h,w=a.shape[:2]; X,Y=_grid(h,w); return cv2.remap(a,X+flow(h,w,s,seed,t,per)*np.float32(amp),Y+flow(h,w,s,seed+1,t,per)*np.float32(amp),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
@nb.njit(fastmath=True,cache=True)
def nearest(A,P,out):
    """color más cercano; P va ordenada por luminosidad, así que se busca desde la más parecida hacia fuera"""
    H,W,_=A.shape; K=P.shape[0]; j0=0
    for y in range(H):
        for x in range(W):
            l,a,c=A[y,x,0],A[y,x,1],A[y,x,2]
            while j0<K-1 and P[j0,0]<l: j0+=1
            while j0>0 and P[j0-1,0]>=l: j0-=1
            b=1e9;j=j0;u=j0;d=j0-1
            while u<K or d>=0:
                go=False
                if u<K:
                    e=(l-P[u,0])**2
                    if e<b:
                        go=True; e+=(a-P[u,1])**2+(c-P[u,2])**2
                        if e<b: b=e;j=u
                        u+=1
                    else: u=K
                if d>=0:
                    e=(l-P[d,0])**2
                    if e<b:
                        go=True; e+=(a-P[d,1])**2+(c-P[d,2])**2
                        if e<b: b=e;j=d
                        d-=1
                    else: d=-1
                if not go: break
            out[y,x]=j
def guided(I,r,eps):
    g=cv2.cvtColor(I,cv2.COLOR_BGR2GRAY)[...,None]; B=lambda a: cv2.blur(a,(r,r)).reshape(a.shape)
    m=B(g); v=B(g*g)-m*m; mI=B(I); c=B(g*I)-m*mI; a=c/(v+eps); return B(a)*g+B(mI-a*m)
def simplify(im,med=9,r=13,eps=.0016):
    o=cv2.medianBlur(im,med); return guided(o.astype(np.float32)/255,r,eps)*255
def make_palette(ims,K,cw=1.35,masks=None,seed=3):
    r=np.random.default_rng(seed); pts=[]
    for i,im in enumerate(ims):
        L=lab(im).reshape(-1,3)
        if masks is not None: L=L[masks[i].ravel()]
        if len(L)<50: continue
        # mitad muestreo uniforme, mitad ponderado hacia lo luminoso/saturado
        w=(L[:,0]+.8*np.hypot(L[:,1],L[:,2])+2)
        idx=np.concatenate([r.integers(0,len(L),12000),np.searchsorted(np.cumsum(w)/w.sum(),r.random(14000)).clip(0,len(L)-1)]); pts.append(L[idx])
    p=(np.concatenate(pts)*[1,cw,cw]).astype(np.float32); p=p[r.choice(len(p),min(len(p),60000),False)]
    cv2.setRNGSeed(seed); _,_,c=cv2.kmeans(p,K,None,(3,30,.3),2,cv2.KMEANS_PP_CENTERS); return c[np.argsort(c[:,0])].astype(np.float32)
def rotoscope(im,t,pal,sm=None,cw=1.35,mix=.24,lab_med=7,ink=.92,thr=1.0,det=1.3,boil=1.7,sat=1.0,con=1.06,per=6,breathe=1.3,inkw=1.0,med=9):
    h,w=im.shape[:2]; sm=simplify(im,med) if sm is None else sm
    S=warp(sm.astype(np.float32),44,1,t,per,boil) if boil else sm
    L=lab(S); A=L*np.array([1,cw,cw],np.float32); A[...,0]+=flow(h,w,72,5,t,per*1.5)*breathe*np.clip(A[...,0]/25,.15,1)
    lb=np.zeros((h,w),np.uint8); nearest(A,pal,lb); lb=cv2.medianBlur(lb,lab_med)
    C=pal/np.array([1,cw,cw],np.float32); O=C[lb]; O=O*(1-mix)+L*mix
    O[...,0]=np.clip((O[...,0]-46)*con+46,0,100) if con!=1 else O[...,0]; O[...,1:]*=sat
    out=unlab(O); out=out*.55+G(out,.9)*.45
    if ink:
        W=warp(im,30,11,t,per*.8,boil*.75); Q=lab(W); a=G(Q,det); b=G(Q,det*1.8); e=b-a
        E=np.maximum(e[...,0],0)+.5*np.maximum(np.abs(e[...,1]),np.abs(e[...,2])); E=G(E,.7)
        T=thr*(1+.28*flow(h,w,90,21,t,per*1.6)).clip(.45); m=np.clip((E-T)/(T*.55),0,1)*ink
        if inkw>1: m=G(m,inkw*.6)*1.35; m=np.clip(m,0,ink)
        dark=np.stack([O[...,0]*.16+3,O[...,1]*.35,O[...,2]*.35-3],-1); out=out*(1-m[...,None])+unlab(dark)*m[...,None]   # tinta teñida del color local
    return np.clip(out,0,255)
