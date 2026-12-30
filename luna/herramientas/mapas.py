# python3 luna/herramientas/mapas.py: la Tierra con las nubes ya puestas y los mares más claros, desde los mapas de «Jaque desde la órbita»
import numpy as np
from PIL import Image
a=np.asarray(Image.open('orbita/mapas/dia-2k.webp').convert('RGB')).astype(float)/255; c=np.asarray(Image.open('orbita/mapas/capas-2k.jpg').convert('RGB')).astype(float)/255
n=np.clip(c[...,1]*1.25,0,1)[...,None]; w=c[...,2][...,None]; a=a**.8; a=a*(1-w)+(a*.8+np.array([.02,.10,.22]))*w; a=a*(1-n)+np.array([.97,.98,1])*n
Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save('luna/mapas/tierra.webp',quality=80,method=6)
