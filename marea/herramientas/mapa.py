# python3 marea/herramientas/mapa.py: la Tierra vista desde el polo norte, para modelarla en arcilla.
# Sale de los mapas de «Jaque desde la órbita». Rojo: altura de la tierra. Verde: lo verde que es. Azul: nieve.
# Proyección equidistante desde el polo: el ecuador queda a radio 1 y el borde del cuadrado a 1,2 (18 grados sur).
import numpy as np
from PIL import Image, ImageFilter
N, B = 768, 1.2
dia = np.asarray(Image.open('orbita/mapas/dia-2k.webp').convert('RGB')).astype(float) / 255
agua = np.asarray(Image.open('orbita/mapas/capas-2k.jpg').convert('RGB').resize((dia.shape[1], dia.shape[0]))).astype(float)[..., 2] / 255
v, u = np.mgrid[0:N, 0:N]; x = ((u + .5) / N * 2 - 1) * B; y = (1 - (v + .5) / N * 2) * B
r = np.hypot(x, y); lat = np.pi / 2 * (1 - r); lon = np.arctan2(y, x)
H, W = agua.shape; px = ((lon / (2 * np.pi) + .5) * W).astype(int) % W; py = np.clip((.5 - lat / np.pi) * H, 0, H - 1).astype(int)
borra = lambda a, k: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(k))).astype(float) / 255
c = dia[py, px]; tierra = 1 - agua[py, px]
nieve = np.clip((c.min(-1) - .55) * 4, 0, 1); hielo = nieve * (lat > 1.0); tierra = np.clip(tierra, 0, 1)
costa = np.clip((borra(tierra, 3.5) - .3) / .4, 0, 1); dentro = borra(tierra, 26) ** 2
verde = np.clip((c[..., 1] - c[..., 0]) * 7 + .35, 0, 1); alto = np.clip(costa * (.55 + .45 * dentro), 0, 1)
Image.fromarray((np.stack([alto, borra(verde, 5), borra(hielo * tierra, 5)], -1) * 255).astype('uint8')).save('marea/mapas/polo.webp', quality=88, method=6)
