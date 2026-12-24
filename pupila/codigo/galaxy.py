import numpy as np,cv2,sys
G=lambda a,s: cv2.GaussianBlur(a,(0,0),s)
def fbm(h,w,rng,s0,oct=6,g=.55):
    o=np.zeros((h,w),np.float32); a=1
    for i in range(oct):
        s=max(2,s0/2**i); o+=a*cv2.resize(rng.normal(size=(int(h/s)+3,int(w/s)+3)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); a*=g
    return o/o.std()
def stars(h,w,rng,n,big=.985):
    im=np.zeros((h,w,3),np.float32)
    for _ in range(n):
        x,y=rng.integers(0,w),rng.integers(0,h); q=rng.random(); r=.8+rng.random()*1.1+(q>big)*rng.uniform(1.5,3.2); c=[(255,236,214),(255,250,245),(190,220,255),(255,214,170)][rng.integers(4)]
        cv2.circle(im,(x*8,y*8),int(r*8),[v*rng.uniform(.45,1) for v in c],-1,cv2.LINE_AA,3)
    return im
def galaxy(W=1920,H=1080,seed=4):
    rng=np.random.default_rng(seed); N=2200                      # plano del disco visto de frente
    y,x=np.mgrid[-1:1:N*1j,-1:1:N*1j].astype(np.float32); r=np.hypot(x,y)+1e-4; th=np.arctan2(y,x)
    w1=fbm(N,N,rng,300,6,.6); w2=fbm(N,N,rng,120,6,.62); 
    phase=2*(th-3.1*np.log(r+.05))+.33*w1
    arm=np.exp(-(1-np.cos(phase))*2.1); arm2=.42*np.exp(-(1-np.cos(phase*1.0+2.3+.5*w2))*3.2)
    disk=np.exp(-r/.30)*np.clip((1-r)/.18,0,1)
    d=disk*(.10+1.25*(arm+arm2)*np.clip(r/.12,0,1)*(1+.42*w2).clip(.1))
    dust=np.clip(np.exp(-(1-np.cos(phase+.95))*7)*1.0+.30*(w2>1.0),0,1)*np.clip(r/.10,0,1)*np.clip((.85-r)/.2,0,1)
    core=np.exp(-(r/.085)**1.15)*1.15+.30*np.exp(-r/.14)
    hii=np.zeros((N,N),np.float32); p=(arm*disk*np.clip((r-.13)/.1,0,1)*(w1>-.2)).ravel(); p/=p.sum()
    for i in rng.choice(N*N,420,p=p): cv2.circle(hii,(int(i%N),int(i//N)),int(rng.uniform(3,9)),float(rng.uniform(.5,1)),-1,cv2.LINE_AA)
    hii=G(hii,5)*1.5
    blue=np.array([1.0,.62,.34]); gold=np.array([.20,.60,1.0]); pink=np.array([.62,.30,1.0]); vio=np.array([.80,.34,.62])
    I=(d*(1-.72*dust))[...,None]*(blue*np.clip(r/.5,0,1)[...,None]+vio*np.clip(1-abs(r-.33)/.28,0,1)[...,None]*.55+gold*np.clip(1-r/.42,0,1)[...,None])*1.7
    I+=(core*(1-.35*dust))[...,None]*gold+(hii*.75)[...,None]*pink
    s=rng.random((N,N))<(.004+.05*np.clip(d,0,1)); I+=(G(s.astype(np.float32),.8)*1.2)[...,None]*np.array([1,.9,.8])*np.clip(1.1-r,0,1)[...,None]
    a=np.radians(-24); sx,sy=1010,425                             # inclinación y giro
    src=np.float32([[N/2,N/2],[N,N/2],[N/2,N]]); cx,cy=W*.53,H*.50; ca,sa=np.cos(a),np.sin(a)
    dst=np.float32([[cx,cy],[cx+sx*ca,cy+sx*sa],[cx-sy*sa,cy+sy*ca]]); k=W/1920; dst=np.float32([cx,cy])+(dst-np.float32([cx,cy]))*k
    I=cv2.warpAffine(G(I.astype(np.float32),1.4),cv2.getAffineTransform(src,dst),(W,H),flags=cv2.INTER_AREA)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=(xx-cx)/k; Y=(yy-cy)/k; b=np.exp(-(np.hypot(X/150,Y/118))**1.35)*.75; I+=b[...,None]*gold   # bulbo en 3D
    neb=fbm(H,W,rng,620,5,.5); bg=np.array([58,22,16])+np.clip(neb+.6,0,2.4)[...,None]*np.array([20,9,10])
    st=stars(H,W,rng,int(950*k*k)); I=1-np.exp(-I*1.25)
    return np.clip(bg+st*(1-I.max(-1,keepdims=True))+I*255,0,255).astype(np.uint8)
if __name__=='__main__': cv2.imwrite(sys.argv[1],galaxy())
