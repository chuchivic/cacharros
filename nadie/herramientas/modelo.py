#!/usr/bin/env python3
"""Convierte ICT-FaceKit (licencia MIT) en el modelo de «Nadie»: modelo/cabeza.bin + cabeza.json.

  git clone --depth 1 https://github.com/ICT-VGL/ICT-FaceKit /ruta
  python3 herramientas/modelo.py /ruta/FaceXModel

La identidad es una combinación aleatoria de los 100 modos del modelo: no parte de ninguna persona.
"""
import sys, os, glob, json
import numpy as np
from concurrent.futures import ProcessPoolExecutor

AQUI = os.path.dirname(os.path.abspath(__file__))
SEMILLA, ESCALA, SEMILLA_ELLA = 33, .9, 16
MAN = {0: None}                     # modo → coeficiente fijado a mano (None: el de la semilla)
RANGOS = dict(cara=(0, 9409), craneo=(9409, 11248), boca=(11248, 13294), cuencaI=(13294, 13678), cuencaD=(13678, 14062),
              encias=(14062, 17039), dientes=(17039, 21451), ojoI=(21451, 22221), irisI=(22221, 23021), ojoD=(23021, 23791), irisD=(23791, 24591),
              lagrimaI=(24591, 24795), lagrimaD=(24795, 24999), mezclaI=(24999, 25023), mezclaD=(25023, 25047),
              oclusionI=(25047, 25199), oclusionD=(25199, 25351), pestanasI=(25351, 26035), pestanasD=(26035, 26719))

def verts(f): return np.array([l.split()[1:4] for l in open(f) if l.startswith('v ')], np.float32)

def leer(d):
    fs = sorted(glob.glob(os.path.join(d, '*.obj')))
    with ProcessPoolExecutor() as p: r = dict(zip([os.path.basename(f)[:-4] for f in fs], p.map(verts, fs)))
    base = r.pop('generic_neutral_mesh'); F, T, M, vt, m = [], [], [], [], ''
    for l in open(os.path.join(d, 'generic_neutral_mesh.obj')):
        if l.startswith('usemtl'): m = l.split()[1]
        elif l.startswith('vt '): vt.append(l.split()[1:3])
        elif l.startswith('f '):
            q = [t.split('/') for t in l.split()[1:]]
            a = [int(t[0]) - 1 for t in q]; c = [int(t[1]) - 1 for t in q]
            if len(a) == 3: a.append(a[2]); c.append(c[2])
            F.append(a); T.append(c); M.append(m)
    return base, {k: v - base for k, v in r.items()}, np.array(F), np.array(T), np.array(M), np.array(vt, np.float32)

def identidad(base, d, semilla=SEMILLA, escala=ESCALA):
    c = np.random.default_rng(semilla).normal(size=100) * escala
    for k, v in MAN.items():
        if v is not None: c[k] = v
    return base + sum(c[i] * d['identity%03d' % i] for i in range(100)), c

# La segunda persona: también azar, pero llevada con la corrección mínima a proporciones más femeninas, y de adulta: cara larga y ojos sin agrandar (en desviaciones típicas del modelo).
# Cada medida: (punto, punto, eje) de MediaPipe, y cuánto se aparta de la cara media
ELLA = dict(semilla=SEMILLA_ELLA, azar=.62, medidas=[(379,150,0,-1.4), (397,172,0,-.9), (377,148,0,-.8), (10,152,1,.9), (17,152,1,.1), (327,98,0,-1.2), (358,129,0,-1.4), (351,122,0,-.8), (168,2,1,.5), (4,2,2,.4), (0,13,1,1.2), (14,17,1,1.0),
    (291,61,0,.5), (2,0,1,-.5), (263,362,0,.4), (386,374,1,-.1), (334,386,1,.7), (105,109,2,-.6), (334,386,2,-.5), (352,123,0,.5), (330,1,2,.9), (454,234,0,-.5)])
def identidad_ella(base, d, o=ELLA):
    at = json.load(open(os.path.join(AQUI, '..', 'modelo', 'puntos.json'))); I = np.stack([d['identity%03d' % i] for i in range(100)]).astype(float)
    P = lambda i, e: sum(at[i][3 + k] * I[:, at[i][k], e] for k in range(3))
    A = np.stack([P(p, e) - P(q, e) for p, q, e, _ in o['medidas']]); A /= np.linalg.norm(A, axis=1, keepdims=True); t = np.array([m[3] for m in o['medidas']])
    r = np.random.default_rng(o['semilla']).normal(size=100) * o['azar']; c = r + A.T @ np.linalg.solve(A @ A.T + .12 * np.eye(len(t)), t - A @ r)
    v = base + np.tensordot(c, I, 1).astype(np.float32); y = v[:, 1]; s = np.clip((-7.5 - y) / 5, 0, 1); s = s * s * (3 - 2 * s); z0 = -3.; a, b = RANGOS['cara'][0], RANGOS['craneo'][1]   # cuello y hombros más finos
    v[a:b, 0] *= 1 - .15 * s[a:b]; v[a:b, 2] = z0 + (v[a:b, 2] - z0) * (1 - .12 * s[a:b]); return v

def esfera(p):
    A = np.c_[2 * p, np.ones(len(p))]; x = np.linalg.lstsq(A, (p * p).sum(1), rcond=None)[0]
    return x[:3], float(np.sqrt(x[3] + x[:3] @ x[:3]))

def boca_ojos(v, dientes):
    # La boca de esta persona es ancha: dentadura un 12 % mayor, creciendo hacia arriba, hacia abajo y a los lados desde el filo de los dientes
    for a, b in (RANGOS['encias'], RANGOS['dientes']):
        p = v[a:b]; f = np.array([0, v[18067:18219, 1].min(), v[RANGOS['dientes'][0]:RANGOS['dientes'][1], 2].max()]); v[a:b] = f + (p - f) * np.array(dientes)
    # Los ojos se dibujan aparte: solo se guarda su esfera. Se quitan ojos, iris y mallas de mezcla.
    ojos = {}
    for l in 'ID':
        a, b = RANGOS['ojo' + l]; p = v[a:b]; c0, r0 = esfera(p)
        atras = p[p[:, 2] < c0[2] + .55 * r0]; c, r = esfera(atras); ojos[l] = dict(c=[round(float(x), 5) for x in c], r=round(r, 5))
    return v, ojos

def main(dic, sal):
    base, d, F, T, M, vt = leer(dic)
    v, ojos = boca_ojos(identidad(base, d)[0], (1.1, 1.14, 1.06)); w, ojos2 = boca_ojos(identidad_ella(base, d), (1.04, 1.12, 1.04))
    fuera = [RANGOS[k + l] for k in ('ojo', 'iris', 'mezcla') for l in 'ID']
    vale = np.ones(len(v), bool)
    for a, b in fuera: vale[a:b] = False
    nuevo = np.full(len(v), -1); nuevo[vale] = np.arange(vale.sum())
    q = vale[F].all(1); F, T, M = nuevo[F[q]], T[q], M[q]
    rang = {k: [int(nuevo[a]), int(nuevo[b - 1]) + 1] for k, (a, b) in RANGOS.items() if (a, b) not in fuera}
    v, w = v[vale], w[vale]; nv = len(v)
    # (posición, uv) únicos
    par = np.c_[F.ravel(), T.ravel()]; u, inv = np.unique(par, axis=0, return_inverse=True); inv = inv.reshape(-1, 4)
    mats = list(dict.fromkeys(M.tolist())); grupos = {}
    orden = np.concatenate([np.where(M == m)[0] for m in mats]); ini = 0
    for m in mats: n = int((M == m).sum()); grupos[m[2:]] = [ini, n]; ini += n
    quads = inv[orden]
    # bordes de los párpados (malla de oclusión) y rejillas de las tiras de pestañas: [raíz→punta][a lo largo]
    uvde = {}
    for k in ('EyeOcclusion', 'EyeLashes'):
        a, n = grupos[k]
        for i in quads[a:a + n].ravel(): uvde[int(u[i, 0])] = vt[u[i, 1]]
    for l in 'ID':
        a, b = rang['oclusion' + l]; L = [i for i in range(a, b) if i in uvde]
        f = {e: sorted([i for i in L if abs(uvde[i][1] - e) < .02], key=lambda i: v[i, 0]) for e in (.0107, .9925)}
        c = sorted(f.values(), key=lambda q: -v[q, 1].mean()); ojos[l]['sup'], ojos[l]['inf'] = [[int(i) for i in q] for q in c]
        a, b = rang['pestanas' + l]; ojos[l]['tiras'] = []
        for t in range(a, b, 114):
            q = sorted(range(t, t + 114), key=lambda i: -uvde[i][1]); cy = np.array(ojos[l]['c'])
            filas = [sorted(q[k * 19:k * 19 + 19], key=lambda i: uvde[i][0]) for k in range(6)]
            if np.linalg.norm(v[filas[0]] - cy, axis=1).mean() > np.linalg.norm(v[filas[-1]] - cy, axis=1).mean(): filas.reverse()
            ojos[l]['tiras'].append(filas)
    bloques, meta, pos = [], dict(vertices=nv, rangos=rang, ojos=ojos, grupos=grupos, formas=[], bloques={}), 0
    def mete(n, a):
        nonlocal pos
        b = a.tobytes(); b += b'\0' * (-len(b) % 4); meta['bloques'][n] = [pos, a.size]; bloques.append(b); pos += len(b)
    mete('posicion', v.astype('<f4').ravel())
    mete('uv', vt[u[:, 1]].astype('<f4').ravel())
    mete('vertice', u[:, 0].astype('<u2'))
    mete('quads', quads.astype('<u2').ravel())
    I, D = [], []; cuenta = 0
    for k in sorted(d):
        if k.startswith('identity') or k.startswith('PupilD'): continue
        x = d[k][vale]; n = np.linalg.norm(x, axis=1); i = np.where(n > .0025)[0]; e = float(np.abs(x).max()) / 32767
        # el modelo original arrastra una errata de ~0,02 cm en la encía en todas las formas _R: se ignora
        if not k.startswith('jaw'):
            a, b = rang['encias']; i = i[(i < a) | (i >= b)]; a, b = rang['dientes']; i = i[(i < a) | (i >= b)]
        meta['formas'].append(dict(n=k, i=cuenta, c=len(i), e=e)); cuenta += len(i)
        I.append(i.astype('<u2')); D.append(np.round(x[i] / e).astype('<i2'))
    mete('indices', np.concatenate(I)); mete('deltas', np.concatenate(D).ravel())
    os.makedirs(sal, exist_ok=True)
    open(os.path.join(sal, 'cabeza.bin'), 'wb').write(b''.join(bloques))
    json.dump(meta, open(os.path.join(sal, 'cabeza.json'), 'w'), separators=(',', ':'))
    os.makedirs(os.path.join(sal, 'ella'), exist_ok=True); w.astype('<f4').tofile(os.path.join(sal, 'ella', 'posicion.bin')); json.dump(ojos2, open(os.path.join(sal, 'ella', 'ojos.json'), 'w'), separators=(',', ':'))   # las expresiones son las mismas: solo cambia la cara de partida
    print(nv, 'vértices', len(quads), 'caras', cuenta, 'desplazamientos', round(pos / 1e6, 2), 'MB', {k: (len(o['sup']), len(o['inf']), len(o['tiras'])) for k, o in ojos.items()})

if __name__ == '__main__': main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, '..', 'modelo'))
