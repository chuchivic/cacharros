# Prepara los mapas de la demo a partir de las imágenes de la NASA que trae el paquete three-globe de npm (carpeta g/).
import numpy as np
from PIL import Image,ImageFilter
D='g/package/example/'; O='/home/user/cacharros/orbita/mapas/'
W,H=4096,2048
a=np.asarray(Image.open(D+'img/earth-blue-marble.jpg').convert('RGB')).astype(float)/255
w=np.asarray(Image.open(D+'img/earth-water.png').convert('L').resize((W,H),3)).astype(float)/255
print('agua',w.mean())
if w.mean()<.5: pass
lat=(90-(np.arange(H)+.5)/H*180)[:,None]; lon=((np.arange(W)+.5)/W*360-180)[None,:]
# Junio: el mapa trae nieve en Siberia y Canada; se cambia por taiga, conservando el relieve
lum=a.mean(2); sat=a.max(2)-a.min(2)
nieve=np.clip((lum-.30)/.25,0,1)*np.clip((.22-sat)/.12,0,1)
zona=np.clip((lat-38)/8,0,1)*np.clip((74-lat)/5,0,1)*(1-((lon>-75)&(lon<-10)&(lat>59)))*(1-((lon>70)&(lon<104)&(lat<41)))
sua=np.asarray(Image.fromarray((lum*255).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float)/255
rel=np.clip(lum/(sua+.02),.5,1.5)
k=np.clip((lat-60)/12,0,1)
taiga=np.stack([.115+.10*k,.15+.075*k,.07+.075*k],2)*rel[...,None]**1.3 if False else np.concatenate([(.115+.10*k+0*lon)[...,None],(.15+.075*k+0*lon)[...,None],(.07+.075*k+0*lon)[...,None]],2)*rel[...,None]**1.3
m=(nieve*zona)[...,None]; b=a*(1-m)+taiga*m
Image.fromarray((np.clip(b,0,1)*255).astype('uint8')).save(O+'dia.webp',quality=80,method=6)
n=np.asarray(Image.open(D+'img/earth-night.jpg').convert('RGB')).astype(float)/255
luz=np.clip((n[...,0]-n[...,1]*.62-.05)*4.2,0,1)**.85; wf=np.asarray(Image.fromarray((w*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)/255; luz*=np.clip((.8-wf)/.3,0,1)
c=np.asarray(Image.open(D+'clouds/clouds.png').convert('RGBA')).astype(float)[...,3]/255
print('nubes',c.mean(),c.max(),'luz',luz.max(),luz.mean())
Image.fromarray((np.stack([luz,c,w],2)*255).astype('uint8')).save(O+'capas.jpg',quality=68,subsampling=0)
v=np.concatenate([b,np.repeat(np.concatenate([luz],0)[...,None],3,2),np.repeat(c[...,None],3,2)],0)[::4,::4]
Image.fromarray((np.clip(v,0,1)*255).astype('uint8')).save('../mapas.png')
