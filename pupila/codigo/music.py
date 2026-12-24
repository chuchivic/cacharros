"""Banda sonora original, sintetizada: órgano, cuerdas, coro, reloj, percusión y ambiente."""
import os; RAIZ=os.environ.get('CORTO',os.getcwd())   # carpeta de trabajo: assets/, tex/, seq/, out/, film/
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt,sosfiltfilt
from functools import lru_cache
import wave
SR=48000; DUR=150; N=SR*DUR; rng=np.random.default_rng(3)
f=lambda m: 440*2**((m-69)/12)
def bus(): return np.zeros((N+SR*8,2),np.float32)
dry=bus(); wet=bus(); amb=bus(); end=bus()
def add(b,t,x,g=1.,pan=0.):
    i=int(t*SR); 
    if i<0 or i>=len(b): return
    x=x[:len(b)-i]; l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
    if x.ndim==1: b[i:i+len(x),0]+=x*g*l*1.2; b[i:i+len(x),1]+=x*g*r*1.2
    else: b[i:i+len(x)]+=x*g
def lp(x,fc,o=2): return sosfilt(butter(o,fc,fs=SR,output='sos'),x,axis=0)
def hp(x,fc,o=2): return sosfilt(butter(o,fc,'high',fs=SR,output='sos'),x,axis=0)
STOPS=dict(flauta=[(1,1,(1,.12,.10,.02,.02))],fondo=[(1,1,(1,.45,.30,.16,.10,.06)),(2,.35,(1,.3,.15,.05))],principal=[(1,1,(1,.65,.5,.34,.24,.16,.11,.07)),(2,.65,(1,.5,.3,.18,.1)),(3,.22,(1,.3,.1)),(4,.34,(1,.4,.2))],
 lleno=[(.5,.45,(1,.5,.3,.2,.1)),(1,1,(1,.7,.6,.45,.35,.26,.2,.14,.1)),(2,.8,(1,.6,.4,.25,.15)),(3,.35,(1,.4,.2)),(4,.5,(1,.5,.25)),(6,.22,(1,.3)),(8,.20,(1,.3))],pedal=[(.5,1,(1,.5,.35,.2,.12,.08)),(1,.8,(1,.6,.4,.3,.2,.12,.08)),(2,.2,(1,.5,.2))])
@lru_cache(4000)
def organ(m,d,stop,att=.018,rel=.10):
    n=int((d+rel*3)*SR); t=np.arange(n)/SR; x=np.zeros(n,np.float32); r=np.random.default_rng(int(m*7)); f0=f(m)
    for mul,g,h in STOPS[stop]:
        for k,a in enumerate(h,1):
            fr=f0*mul*k
            if fr>9500: continue
            for dt in(-1,1): x+=(g*a*.5*np.sin(2*np.pi*fr*(1+dt*.0006*r.uniform(.5,1.4))*t+r.uniform(0,6.28))).astype(np.float32)
    e=np.clip(t/att,0,1)*np.where(t<d,1,np.exp(-(t-d)/rel*2.3)); ch=rng.normal(size=n).astype(np.float32)*np.exp(-t/.022)*.10; x=x*e+sosfilt(butter(1,[f0*1.5,min(f0*6,20000)],'band',fs=SR,output='sos'),ch); return x.astype(np.float32)*(1 if m>45 else 1.25)
@lru_cache(400)
def strings(m,d,att=.9,rel=1.2,bright=7):
    n=int((d+rel)*SR); t=np.arange(n)/SR; x=np.zeros((n,2),np.float32); r=np.random.default_rng(int(m*13)+1); f0=f(m)
    for v in range(6):
        det=1+r.uniform(-.0035,.0035); vib=1+.0028*np.sin(2*np.pi*r.uniform(4.6,5.8)*t+r.uniform(0,6)); ph=2*np.pi*np.cumsum(f0*det*vib)/SR; s=sum(np.sin(k*ph+r.uniform(0,6))/k*np.exp(-k/bright) for k in range(1,14) if f0*k<11000); p=r.uniform(-.8,.8); x[:,0]+=s*(1-p)*.5; x[:,1]+=s*(1+p)*.5
    e=np.minimum(np.clip(t/att,0,1)**1.3,np.clip((d+rel-t)/rel,0,1)**1.5); return (x*e[:,None]/3).astype(np.float32)
@lru_cache(200)
def choir(m,d,att=1.2,rel=1.5):
    s=strings(m,d,att,rel,16); o=np.zeros_like(s)
    for fc,bw,g in((640,90,1.),(1050,110,.6),(2500,200,.22),(3300,250,.12)): o+=sosfilt(butter(2,[fc-bw,fc+bw],'band',fs=SR,output='sos'),s,axis=0)*g
    return (o*2.6+s*.12).astype(np.float32)
def tick(hard=1.,hi=False):
    n=int(.09*SR); t=np.arange(n)/SR; fr=2350 if hi else 1750; x=(np.sin(2*np.pi*fr*t)*np.exp(-t/.006)+.6*np.sin(2*np.pi*fr*1.52*t)*np.exp(-t/.004)+.35*np.sin(2*np.pi*410*t)*np.exp(-t/.016)); return hp((x+rng.normal(size=n)*np.exp(-t/.0016)*.5),250).astype(np.float32)*hard
def boom(d=2.4,f1=95,f2=33,dr=2.2):
    n=int(d*SR); t=np.arange(n)/SR; ph=2*np.pi*np.cumsum(f2+(f1-f2)*np.exp(-t/.06))/SR; x=np.tanh(np.sin(ph)*dr)*np.exp(-t/(d*.26)); return (x+lp(rng.normal(size=n)*np.exp(-t/.05),700)*.5).astype(np.float32)
def riser(d,f0=120,f1=7000,p=2.2):
    n=int(d*SR); x=rng.normal(size=(n,2)); o=np.zeros((n,2)); B=2048; zi=None
    for i in range(0,n,B):
        u=(i/n)**1.5; fc=f0*(f1/f0)**u; sos=butter(2,[fc*.55,min(fc*1.6,22000)],'band',fs=SR,output='sos'); 
        if zi is None: zi=np.zeros((sos.shape[0],2,2))
        o[i:i+B],zi=sosfilt(sos,x[i:i+B],axis=0,zi=zi)
    return (o*(np.linspace(0,1,n)**p)[:,None]).astype(np.float32)
# ------------------ armonía: 6/8, compás = 2 s (cada corte cae en compás)
C4=60
CH=[(36,(60,63,67)),(32,(60,63,68)),(39-0,(58,63,67)),(34,(58,62,65)),(29,(56,60,65)),(36,(55,60,63)),(37,(56,60,65)),(31,(55,60,62))]   # Cm Ab Eb Bb Fm Cm Db(maj7) Gsus
MEL=[(79,1.0),(75,1.0),(72,.667),(75,.667),(80,.667),(79,1.333),(74,.667),(77,1.0),(74,1.0),(72,.667),(77,.667),(80,.667),(79,1.0),(75,1.0),(77,1.333),(75,.667),(74,1.0),(71,1.0)]
bars=[]     # (t, acorde, transporte, sección)
for i in range(31): bars.append((20+2*i,CH[i%8],0))
SPACE=[(36,(60,63,67)),(32,(60,63,67)),(29,(56,60,63)),(34,(58,62,65)),(31,(55,59,62))]
for i in range(5): bars.append((82+2*i,SPACE[i],0))
HOLE=[(24,(60,63,67)),(24,(61,65,68)),(24,(60,63,69)),(26,(60,62,66))]
for i in range(4): bars.append((92+2*i,HOLE[i],0))
for i in range(8): bars.append((100+2*i,CH[i],2))
for i,c in enumerate([CH[0],CH[1],CH[3],CH[6],(31,(55,60,65))]): bars.append((116+2*i,c,4))
lev=lambda t: np.interp(t,[20,36,52,62,82,84,92,100,116,126],[.20,.34,.50,.66,.82,.34,.55,.86,1.0,1.12])
for t,(b,c),tr in bars:
    L=lev(t); hole=92<=t<100; neb=82<=t<92; st='flauta' if t<36 else 'fondo' if t<62 or neb else 'principal' if t<100 else 'lleno'; tones=sorted([x+tr for x in c]); arp=tones+[tones[0]+12,tones[1]+12,tones[2]+12]
    # pedal
    add(wet,t,organ(b+tr+12 if t<36 else b+tr,2.0,'pedal',.05,.25),.055+.115*L); 
    if t>=62 and not neb: add(dry,t,organ(b+tr,1.95,'pedal',.03,.15),.075*L)
    # ostinato: corcheas -> semicorcheas
    if not hole:
        n=6 if t<46 or neb else 12; pat=[0,1,2,3,2,1] if n==6 else [0,2,1,3,2,4,3,5,4,3,2,1]
        for k in range(n):
            q=arp[pat[k]]+(12 if t>=36 else 12); g=(.040+.060*L)*(1.25 if k%(n//2)==0 else .85); add(wet,t+k*2/n+rng.normal()*.0025,organ(q,2/n*.92,st),g*(.8 if st=='lleno' else 1.),pan=.35*np.sin(k*1.3))
            if t>=100 and k%2==0: add(wet,t+k*2/n,organ(q+12,2/n*.9,'principal'),.028*L,pan=-.4)
    else:
        for k in range(6): add(wet,t+k/3,organ(tones[k%3]+(0 if k<3 else -12),.28,'principal'),.05+.05*k/6,pan=.3*(-1)**k)
    # acordes sostenidos
    if t>=36:
        for x in tones:
            add(wet,t,strings(x,2.0,.5 if t>62 else .9,1.0),.055*L+.012); 
            if t>=52: add(wet,t,strings(x+12,2.0,.6,1.0),.035*L)
        add(wet,t,strings(b+tr+12,2.,.25,.9),.09*L)
    if t>=100:
        for x in tones: add(wet,t,organ(x,1.96,'lleno',.03,.15),.040*L); add(wet,t,organ(x+12,1.96,'principal',.03,.15),.030*L)
    if neb or t>=92:
        for x in tones: add(wet,t,choir(x+12,2.0,.7,1.2),(.085 if neb else .06)*(.7+.5*L))
    # percusión
    if t>=46 and not neb:
        add(dry,t,boom(),.16+.30*(L-.4)); 
        if t>=62: add(dry,t+1,boom(1.4,80,38),.10+.18*(L-.4))
        if t>=106:
            for k in range(6): add(dry,t+k/3,boom(.6,110,48),.10+.03*(k%3==0))
def melody(t0,t1,off,stop,g,tr=0):
    t=t0
    while t<t1-.01:
        for m,d in MEL:
            if t>=t1-.01: break
            add(wet,t,organ(m+off+tr,min(d,t1-t)*.97,stop,.03,.2),g); t+=d
melody(36,52,0,'flauta',.075); melody(52,68,0,'fondo',.085); melody(68,82,0,'principal',.080); melody(100,116,0,'lleno',.075,2); melody(100,116,12,'principal',.030,2); melody(116,126,0,'lleno',.085,4); melody(116,126,12,'principal',.045,4)
for i,(m,d) in enumerate([(67,2),(75,2),(72,2),(74,2),(79,2)]): add(wet,82+2*i,choir(m+12,d,.6,1.4),.10); add(wet,82+2*i,organ(m+12,d,'flauta',.2,.6),.05)
# intro: una nota que espera
for t,m,d,g in((2.6,72,7.0,.030),(4.6,79,5.0,.022),(8.0,75,4.0,.028),(10.0,48,6.0,.10),(10,60,6,.03),(12.0,63,4.0,.035),(14,67,2,.04),(16,43,4,.12),(16,62,4,.04),(16,67,4,.04),(18,71,2,.05)): add(wet,t,organ(m,d,'flauta' if m>50 else 'pedal',.5,.8),g)
# reloj: 1 por segundo -> 2 -> 3 -> 6
t=2.0
while t<126:
    if t<16: st,g=1.,.10+.07*(t/16)
    elif t<20: st,g=.5,.17
    elif t<46: st,g=1/1.5 if t<20 else 1.,.13
    elif t<82: st,g=1/3,.085
    elif t<92: st,g=1.,.12
    elif t<100: st,g=.5,.15
    else: st,g=1/6,.075
    acc=1.5 if abs(t-round(t))<.01 else .8; add(dry,t,tick(1,int(round(t/st))%2==1),g*acc,pan=.12*(-1)**int(round(t/st))); add(wet,t,tick(),g*acc*.35); t=round((t+st)*6)/6
# efectos
add(wet,13.2,riser(2.8,100,4000),.30); add(dry,15.95,boom(1.6,70,30),.35)
add(wet,16,riser(4,200,9000),.20); add(dry,20,boom(3.5,80,28),.45)
for tt in(24.0,27.5,45.7,50.6,76.3): add(wet,tt-1.2,(lp(rng.normal(size=(int(2*SR),2)),700)*(np.exp(-((np.linspace(-1.2,.8,2*SR))/.28)**2))[:,None]).astype(np.float32),.30)
for tt in(39,60.7,70.7,78.4,99.2): add(dry,tt-1.5,(lp(rng.normal(size=(int(3*SR),2)),260,2)*(np.exp(-((np.linspace(-1.5,1.5,3*SR))/.5)**2))[:,None]).astype(np.float32),.8)
for i,tt in enumerate((21.2,21.42,21.64,73.2,73.6,74.0,74.4)): n=int(.12*SR); add(wet,tt,(np.sin(2*np.pi*(1320 if i<3 else 1040)*np.arange(n)/SR)*np.hanning(n)).astype(np.float32),.035,pan=-.5)
add(wet,78,riser(4,150,9000,2.6),.55); add(dry,82,boom(4,90,26),.6); add(wet,90,riser(2,90,2500),.35); add(dry,92,boom(5,75,22,3),.75); add(dry,96,boom(4,75,24,3),.5); add(wet,97.5,riser(2.5,150,8000),.5); add(dry,100,boom(4,95,28),.7); add(wet,112,riser(4,200,9000),.45); add(dry,116,boom(4,95,28),.7); add(wet,117,riser(9,110,11000,2.0),.95)
n=int(26*SR); t=np.arange(n)/SR; sh=np.zeros(n)                       # ascenso infinito tipo Shepard
for k in range(7):
    p=(t/13+k)/7%1; fr=55*2**(p*7); sh+=np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-((p-.45)/.2)**2)
add(wet,100,(sh*np.linspace(0,1,n)**1.6).astype(np.float32),.06)
# reverberación de catedral
def ir(T,seed,pre=.02,hf=5200):
    r=np.random.default_rng(seed); n=int(T*1.5*SR); t=np.arange(n)/SR; x=r.normal(size=(n,2)); a=lp(x,hf)*np.exp(-6.9*t/T)[:,None]*.7+lp(x,1400)*np.exp(-6.9*t/(T*1.35))[:,None]; a[:int(pre*SR)]=0; return a/np.sqrt((a**2).sum(0))
def rev(b,T,seed): I=ir(T,seed); return np.stack([fftconvolve(b[:,i],I[:,i])[:len(b)] for i in(0,1)],1)
mix=dry+wet*.62+rev(wet,4.6,1)*.95+rev(dry,2.2,2)*.16
mix=hp(mix,28)
_lo=sosfiltfilt(butter(1,62,fs=SR,output='sos'),mix,axis=0); _pr=sosfiltfilt(butter(1,1700,'high',fs=SR,output='sos'),mix,axis=0); _ar=sosfiltfilt(butter(1,6500,'high',fs=SR,output='sos'),mix,axis=0); _mu=sosfiltfilt(butter(1,[180,420],'band',fs=SR,output='sos'),mix,axis=0); mix=mix-_lo*.50-_mu*.22+_pr*.95+_ar*.6
_h=np.tanh(sosfiltfilt(butter(2,[45,130],'band',fs=SR,output='sos'),mix,axis=0)*3)*.12; mix=mix+hp(_h,140)*.8   # armónicos del grave para altavoz de móvil
g=np.interp(np.arange(len(mix))/SR,[0,20,60,82,83,92,100,126],[1.3,1.2,1.05,1.,1.15,1.1,1.0,1.06]); mix*=g[:,None]
mix/=np.percentile(np.abs(mix[int(100*SR):int(126*SR)]),99.7); mix=np.tanh(mix*1.12)*.92
cut=int(126*SR); mix[cut-int(.012*SR):cut]*=np.linspace(1,0,int(.012*SR))[:,None]; mix[cut:]=0            # corte en seco
# ambiente nocturno (inicio y final): grillos, brisa
n=N; tt=np.arange(n)/SR; cr=np.zeros((n,2),np.float32)
for fr,rate,ph,p,gg in((4350,2.3,0,-.7,.8),(4720,1.9,.4,.6,1.),(3980,2.7,1.1,.1,.45)):
    chirp=((tt*rate+ph)%1<.42)*(.5+.5*np.sin(2*np.pi*31*tt)); c=np.sin(2*np.pi*fr*tt)*chirp*(.75+.25*np.sin(tt*.7+ph)); c=lp(c,9000); cr[:,0]+=c*gg*(1-p)/2; cr[:,1]+=c*gg*(1+p)/2
w=lp(rng.normal(size=(n,2)),420)*(1+.5*np.sin(tt*.55))[:,None]
env=np.interp(tt,[0,1.5,10,15.6,16,129.6,132.5,146,149.5],[0,1,1,.25,0,0,.9,1,0]); night=(cr*.018+w*.10)*env[:,None]; mix[:n]+=night
# latido en la oscuridad y respiración
for a,b in((127.2,.30),(127.52,.20),(128.7,.42),(129.02,.27),(130.2,.42),(130.5,.26),(131.7,.30),(132.0,.18)): x=boom(.5,62,40,1.2); x=lp(x,130); add(end,a,x,b*1.6)
n1=int(1.7*SR); br=sosfilt(butter(2,[500,2600],'band',fs=SR,output='sos'),rng.normal(size=n1))*np.sin(np.linspace(0,np.pi,n1))**2; add(end,135.0,br.astype(np.float32),.10); add(end,140.4,(br[::-1]).astype(np.float32),.13)
# coda en mayor: la melodía, sola
e2=bus(); q=133.0
for m,d in((79,1.5),(76,1.5),(72,1.0),(76,1.0),(81,1.0),(79,3.0),(74,1.),(76,1.),(79,1.),(84,5.0)): add(e2,q,organ(m,d,'flauta',.06,.5),.085); q+=d
for t_,c in((138,(48,64,67)),(140,(53,65,69)),(142,(45,64,69)),(144,(48,60,64,67,74))):
    for m in c: add(e2,t_,strings(m,2.2 if t_<144 else 4.6,1.0,1.6),.045); add(e2,t_,organ(m,2.0 if t_<144 else 4.4,'flauta',.4,.9),.028)
for a in(133,134,136,138,140,142,144,146): add(e2,a,tick(),.05)
E2=end+e2*.8+rev(e2,4.0,5)*.9; E2*=np.interp(np.arange(len(E2))/SR,[0,147,149.8],[1,1,0])[:,None]; mix+=E2*.75
out=np.clip(mix[:N],-1,1)*.94; w_=wave.open(RAIZ+'/out/music.wav','wb'); w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((out*32767).astype('<i2').tobytes()); w_.close()
for a,b in((0,10),(20,30),(46,62),(62,82),(82,92),(92,100),(100,116),(116,126),(126.02,127),(130,138),(138,150)): s=out[int(a*SR):int(b*SR)]; print(a,b,'rms dB',round(20*np.log10(np.sqrt((s**2).mean())+1e-9),1),'pico',round(float(np.abs(s).max()),2))
