"""La cámara del viaje, la misma para todo. Marco de viaje: x derecha, y arriba, z adelante. V(T) pasa de ese marco a la cámara."""
import numpy as np, math
from scipy.interpolate import PchipInterpolator as PI
ss=lambda a,b,x: (lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
def key(*kv):
    f=PI([k for k,_ in kv],[v for _,v in kv]); a,b=kv[0][0],kv[-1][0]; return lambda T: float(f(min(max(T,a),b)))
def rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def look(yaw,pitch,roll=0.):
    """yaw>0 mira a la derecha, pitch>0 mira arriba, roll>0 inclina la cámara a la izquierda"""
    return rz(-roll)@rx(pitch)@ry(-yaw)
# ---- vuelo sobre la Luna (radio 10, centro en el origen); t=0..1 son los segundos 30..40
def moonpos(t):
    q=.93; y=lambda t:-62*(1-t)**1.32+2*t; v=62*1.32*(1-q)**.32+2
    return np.array([3.4*max(0,1-t), 11.05+3.2*max(0,1-t)**1.2+2.2*max(0,t-1)**1.5, y(t) if t<q else y(q)+v*(t-q)])      # x, arriba, adelante
def moonlook(t):
    p=moonpos(t); y,z=p[2],p[1]; yaw=math.atan2(-.30*max(0,1-t)**.7,1); a=math.atan2(-.16-.20*math.exp(-((t-.72)/.2)**2),math.hypot(1,.3*max(0,1-t)**.7))
    hz=-(math.acos(min(1,10/math.hypot(y,z)))+math.atan2(y,z)); b=hz+math.radians(9); k=.06; m=min(a,b); a2=m-k*math.log(math.exp(-(a-m)/k)+math.exp(-(b-m)/k))
    if t>.93: a2=a2 if t<.93 else moonlook(.93)[1]*(1-ss(.93,1.36,t))+(-.10)*(t-.93)*(1-ss(1.0,1.3,t))
    return yaw,a2,(.10-.42*float(ss(0,1,t)))*(1-float(ss(.95,1.5,t)))
# ---- giros suaves para acompañar con la mirada lo que pasa: (segundo, amplitud lateral, vertical, ancho)
B=[(44.6,.34,-.20,1.5),(59.6,.38,-.14,1.9),(69.6,-.36,-.05,1.8),(77.4,-.16,-.05,1.5),(98.3,-.50,-.10,1.5)]
roll=key((44,0),(47,.05),(52,-.07),(58,.10),(65,-.12),(71,.12),(76,.02),(80,-.05),(87,.18),(93,-.10),(97,.14),(100,.26),(104,.02),(108,-.10),(114,.12),(120,-.05),(126,0))
gal_pitch=key((98.5,0),(100,-.02),(101.5,-.12),(103,-.36),(105.2,-.84),(106.6,-.88),(108.6,-.42),(111.4,0),(113,0))
_g=np.linspace(-.6,.6,49); _gw=np.exp(-(_g/.22)**2); _gw/=_gw.sum()
def miraluna(T):
    m=np.array(moonlook(max(0,(T-30)/10))); w=float(ss(38.3,38.9,T)*(1-ss(40.5,41.1,T)))      # se redondea el giro al dejar la Luna
    return m if w==0 else m*(1-w)+w*sum(a*np.array(moonlook((T+d-30)/10)) for a,d in zip(_gw,_g))
def V(T):
    yaw=sum(a*math.exp(-((T-c)/(w if T<c else w*.8))**2) for c,a,_,w in B); pit=sum(a*math.exp(-((T-c)/(w if T<c else w*.8))**2) for c,_,a,w in B)
    pit+=gal_pitch(T)+ (.05*math.sin(T*.55)*ss(82,85,T)*(1-ss(90,94,T))); yaw+=.12*math.sin((T-82)*.6)*ss(82,85,T)*(1-ss(90,94,T))
    M=look(yaw,pit,roll(T))
    if 26<T<46: m=miraluna(T); w=float(ss(27.2,30,T)); M=M@look(*[w*q for q in m])
    return M
def paso(T,Tp,v,a,k):
    """distancia por delante de algo que cruzamos en Tp: lineal de cerca, creciendo deprisa de lejos"""
    s=Tp-T; return v*s+(k*(s-a)**3 if s>a else 0.)
def cielo(T): return ry(.35+.010*(T-20))@rz(.62+.006*(T-20))@rx(.10)
