import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import sys,cv2,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from galaxy import fbm,stars,G
S=RAIZ+'/out/'
W,H=1920,1080
def over(bg,p):
    f=cv2.imread(p,-1).astype(np.float32); f=cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA); a=f[...,3:]/255; return bg*(1-a)+f[...,:3]*a
def ramp(t,cs):
    xs=np.linspace(0,1,len(cs)); return np.stack([np.interp(t,xs,[c[i] for c in cs]) for i in range(3)],-1).astype(np.float32)
def night():
    rng=np.random.default_rng(11); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    n=fbm(H,W,rng,700,4,.5); t=np.clip(yy/H*.98+.055*n,0,1)
    sky=ramp(t,[(50,22,14),(74,36,20),(112,66,30),(142,104,52),(132,142,120),(104,150,206),(84,128,232)])
    mw=np.exp(-((yy-(120+.42*xx))/170)**2)*np.clip(1+.5*fbm(H,W,rng,260,5,.6),0,2); sky+=(mw*.75)[...,None]*np.array([52,36,34])*np.clip(1.1-yy/H*1.3,0,1)[...,None]
    sky+=stars(H,W,rng,520,.97)*np.clip(1.15-yy/H*1.6,0,1)[...,None]
    # sierra y pueblo
    x=np.arange(W); hill=820+40*np.sin(x/310+1)+26*np.sin(x/127)+10*np.sin(x/47); hill2=900+26*np.sin(x/240+2)
    sky[yy>hill[None]]=(92,62,58); sky[yy>hill2[None]]=(64,38,34)
    x0=0
    while x0<W:
        w=int(rng.integers(70,150)); y0=int(rng.integers(880,960)); c=np.array([46,26,22])*rng.uniform(.75,1.25); p=int(rng.integers(20,46))
        cv2.fillPoly(sky,[np.int32([[x0,H],[x0,y0],[x0+w//2,y0-p],[x0+w,y0],[x0+w,H]])],c.tolist())
        for wx in range(x0+14,x0+w-22,30):
            for wy in range(y0+16,H,38):
                if rng.random()<.42: cv2.rectangle(sky,(wx,wy),(wx+13,wy+18),(70,176,250),-1)
        x0+=w
    return sky
def eye():
    im=over(np.zeros((H,W,3),np.float32),S+'e.png')
    im=np.clip((im/255)**.88*1.12*255,0,255)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); e=np.clip(1.25-np.hypot((xx-885)/300,(yy-690)/145),0,.25)*4; ir=np.clip(1.12-np.hypot((xx-945)/150,(yy-690)/142),0,.12)/.12*e
    L=cv2.cvtColor(im/255,cv2.COLOR_BGR2Lab); k=1-e; L=np.dstack([G(L[...,i],1.2) for i in range(3)]) if False else L
    L[...,1]+=k*np.clip(L[...,0]/60,0,1)*7; L[...,2]+=k*np.clip(L[...,0]/60,0,1)*13; L[...,0]=L[...,0]*(1+.10*k)
    L[...,0]=np.clip(L[...,0]*(1+.55*ir*(L[...,0]<80)+.18*(e-ir).clip(0)),0,99); L[...,1:]*=(1+.5*ir)[...,None]
    return cv2.cvtColor(L.astype(np.float32),cv2.COLOR_Lab2BGR)*255
def moon():
    rng=np.random.default_rng(5); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); n=fbm(H,W,rng,640,5,.55)
    band=np.exp(-((yy-(700-.62*xx))/260)**2); bg=np.array([44,18,12])+(np.clip(n*.5+.6,0,2)*band)[...,None]*np.array([54,30,26])
    return over(bg+stars(H,W,rng,620,.975),S+'m.png')
if __name__=='__main__':
    for n,f in(('w',lambda:over(night(),S+'w.png')),('e',eye),('m',moon)): cv2.imwrite(S+f'c_{n}.png',np.clip(f(),0,255).astype(np.uint8))
