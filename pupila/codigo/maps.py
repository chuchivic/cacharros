"""Mapas de planetas en alta: base NASA + detalle turbulento propio."""
import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import numpy as np,cv2
from roto2 import G
S=RAIZ+'/'
def noise(w,h,cells,seed,oct=6,g=.55,asp=1):
    r=np.random.default_rng(seed); o=np.zeros((h,w),np.float32); a=1
    for i in range(oct):
        cy=int(cells*2**i); cx=max(2,int(cells*2**i*2/asp)); n=r.normal(size=(cy+3,cx)).astype(np.float32); n=np.concatenate([n[:,-2:],n,n[:,:3]],1)
        big=cv2.resize(n,(int(w*(cx+5)/cx),int(h*(cy+3)/cy)),interpolation=cv2.INTER_CUBIC); x0=int(2*w/cx); o+=a*big[:h,x0:x0+w]; a*=g
    return o/o.std()
def warpm(im,dx,dy):
    h,w=im.shape[:2]; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32)); return cv2.remap(im,(X+dx)%w,np.clip(Y+dy,0,h-1).astype(np.float32),1,borderMode=cv2.BORDER_WRAP)
W,H=4096,2048
def up(n): return cv2.resize(cv2.imread(S+f'tex/{n}.jpg'),(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
def detail(im,seed,amp,wx,wy,asp,cells=10):
    n1=noise(W,H,cells,seed,6,.6,asp); n2=noise(W,H,cells,seed+1,6,.6,asp); n3=noise(W,H,cells*3,seed+2,5,.62,asp); o=warpm(im,n1*wx,n2*wy); return o*(1+amp*n3[...,None])
def grade(im,mul,sat=1,gam=1):
    im=np.clip(im/255,0,1)**gam*np.array(mul); g=im.mean(-1,keepdims=True); return np.clip((g+(im-g)*sat)*255,0,255)
if __name__=='__main__':
    j=grade(detail(up('Jupiter'),3,.055,16,5,5),(1.28,1.03,.98),.74,.82); cv2.imwrite(S+'tex/m_jup.png',j)
    m=grade(detail(up('Mars'),9,.075,5,5,1),(.95,.94,1.12),1.05,1.05); cv2.imwrite(S+'tex/m_mars.png',m)
    s=cv2.GaussianBlur(up('Saturn'),(0,0),sigmaX=60,sigmaY=5); s=grade(detail(s,15,.018,24,2.5,9),(1.0,.96,.98),.62,.9); cv2.imwrite(S+'tex/m_sat.png',s)
    n=grade(detail(cv2.GaussianBlur(up('Neptune'),(0,0),sigmaX=40,sigmaY=7),21,.03,18,4,6),(1.45,1.0,.62),1.15,.85); cv2.imwrite(S+'tex/m_nep.png',n)
    e=up('Earth (A)'); hsv=cv2.cvtColor(np.clip(e,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV); sea=((hsv[...,0]>84)&(hsv[...,0]<135)&(e[...,0]>e[...,2])).astype(np.float32); sea=cv2.GaussianBlur(cv2.medianBlur((sea*255).astype(np.uint8),9).astype(np.float32)/255,(0,0),2)
    land=grade(detail(e,30,.07,3,3,1),(.52,.80,.92),.55,1.25); lat=np.abs(np.linspace(-1,1,H))[:,None]; land=land*(1-np.clip((lat-.74)/.1,0,1))[...,None]+235*np.clip((lat-.74)/.1,0,1)[...,None]
    ocean=np.array([92,46,14.])*(1+.10*noise(W,H,6,33)[...,None]); base=land*(1-sea[...,None])+ocean*sea[...,None]
    c1=noise(W,H,5,40,7,.62,1.5); c1=warpm(c1,noise(W,H,4,41,4)*70,noise(W,H,4,42,4)*38); c2=noise(W,H,14,43,6,.65,1.3); cl=np.clip((c1*.75+c2*.45-.32)*.85,0,1)**.8
    sh=np.roll(np.roll(cl,5,1),4,0); base=base*(1-.35*sh[...,None]); o=base*(1-cl[...,None])+np.array([252,248,244.])*cl[...,None]; cv2.imwrite(S+'tex/m_earth.png',np.clip(o,0,255))
