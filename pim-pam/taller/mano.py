"""Taller, paso 1: posa una mano de MakeHuman (CC0) agarrando la pala y la deja en una malla.
   python3 taller/mano.py <makehuman/makehuman/data> <salida.npz>
   Unidades: decímetros. Marco de la pala: centro de la hoja en el origen, mango hacia -Y, goma de derecha mirando a +Z."""
import json, os, sys, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
D, SAL = sys.argv[1], sys.argv[2]
V, caras, g = [], [], ''
for l in open(D + '/3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g == 'body': caras.append([int(q.split('/')[0]) - 1 for q in l.split()[1:]])
V = np.array(V)
def mezcla(n, k):
    for l in open(f'{D}/targets/{n}.target'):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): V[int(p[0])] += k * np.array([float(x) for x in p[1:]])
mezcla('macrodetails/caucasian-male-young', 1); mezcla('macrodetails/universal-male-young-averagemuscle-averageweight', .45); mezcla('macrodetails/universal-male-young-maxmuscle-averageweight', .55)
esq = json.load(open(D + '/rigs/default.mhskel')); J = {k: V[v].mean(0) for k, v in esq['joints'].items()}
B = lambda b, e='head': J[esq['bones'][b + '.R'][e]]
pesos = json.load(open(D + '/rigs/default_weights.mhw'))['weights']
FAL = [f'finger{i}-{j}' for i in range(1, 6) for j in (1, 2, 3)]
MANO = ['wrist'] + [f'metacarpal{i}' for i in range(1, 5)]
ANTE, BRAZO = ['lowerarm01', 'lowerarm02'], ['upperarm01', 'upperarm02', 'shoulder01']
grupos = [MANO] + [[f] for f in FAL] + [ANTE, BRAZO]; W = np.zeros((len(V), len(grupos)))
tot = np.zeros(len(V))
for b, l in pesos.items():
    if not isinstance(l, list): continue
    for i, w in l: tot[i] += w
for k, gr in enumerate(grupos):
    for b in gr:
        for i, w in pesos[b + '.R']: W[i, k] += w
dentro = W.sum(1) > .55 * tot
caras = [c for c in caras if all(dentro[i] for i in c)]
usa = sorted({i for c in caras for i in c}); nuevo = {i: k for k, i in enumerate(usa)}
P, W = V[usa], W[usa]; W /= W.sum(1, keepdims=True); caras = [[nuevo[i] for i in c] for c in caras]
print('vértices', len(P), 'caras', len(caras))
# marco de la mano en reposo
u = lambda v: v / np.linalg.norm(v)
F = u((B('finger3-1') + B('finger4-1')) / 2 - B('wrist')); R_ = B('finger2-1') - B('finger5-1'); N = u(np.cross(R_, F)); R_ = np.cross(F, N)
print('la flexión natural va hacia la palma:', np.dot(u(B('finger3-3', 'tail') - B('finger3-3')) - u(B('finger3-1', 'tail') - B('finger3-1')), N))
M0 = np.stack([R_, F, N], 1); centro = (B('finger3-1') + B('finger4-1')) / 2 * .55 + B('wrist') * .45
# la pala, como distancia con signo
def caja(q, c, h, r): d = np.abs(q - c) - (np.array(h) - r); return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - r
def sd(q):
    ab = np.clip((-q[..., 1] - 1.35) / .4, 0, 1) * .035
    m = caja(q, np.array([0, -1.2, 0]), [.145, .56, .112], .09) - ab
    k = np.linalg.norm(q[..., :2] / np.array([.75, .785]), axis=-1); d2 = (k - 1) * .765; dz = np.abs(q[..., 2]) - .07
    return np.minimum(m, np.minimum(np.maximum(d2, dz), 0) + np.hypot(np.maximum(d2, 0), np.maximum(dz, 0)))
eje = {}
for i in range(1, 6):
    if i > 1:
        f = u(B(f'finger{i}-3', 'tail') - B(f'finger{i}-1')); a = u(np.cross(f, N)); eje[i] = (a, N)
    else:
        a = u(np.cross(B('finger1-2', 'tail') - B('finger1-2'), B('finger1-3', 'tail') - B('finger1-3'))); eje[1] = (a, None)
def huesos(x):
    """x: 3 giro, 3 sitio, pulgar (3+2), y por dedo flexión, abertura, flexión 2, flexión 3"""
    T = [None] * len(grupos); I = (np.eye(3), np.zeros(3)); T[0] = I
    def enc(pad, R, c): Rp, tp = pad; return Rp @ R, Rp @ (c - R @ c) + tp
    k = 6
    for i in range(1, 6):
        a, n = eje[i]
        if i == 1: r = [Rot.from_rotvec(x[k:k+3]).as_matrix(), Rot.from_rotvec(a * x[k+3]).as_matrix(), Rot.from_rotvec(a * x[k+4]).as_matrix()]; k += 5
        else: r = [(Rot.from_rotvec(n * x[k+1]) * Rot.from_rotvec(a * x[k])).as_matrix(), Rot.from_rotvec(a * x[k+2]).as_matrix(), Rot.from_rotvec(a * x[k+3]).as_matrix()]; k += 4
        p = I
        for j in range(3): p = enc(p, r[j], B(f'finger{i}-{j+1}')); T[1 + (i-1)*3 + j] = p
    return T
def posa(P, W, T): return sum(W[:, k:k+1] * (P @ T[k][0].T + T[k][1]) for k in range(len(T)) if T[k] is not None)
def alMarco(q, x): return (q - centro) @ M0 @ BASE.T @ Rot.from_rotvec(x[:3]).as_matrix().T + SITIO + x[3:6]
# palma mirando a +Z; el mango cruza la palma en diagonal
# como en las fotos de referencia: la pala sigue la línea del antebrazo, el índice va por el borde de abajo de la goma y el pulgar se apoya en ella
A = np.radians(float(os.environ.get('CRUCE', 60))); BASE = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]]).T
BASE = np.stack([[-(-np.sin(A)) * 1.0, np.cos(A), 0], [-np.cos(A), np.sin(A), 0], [0, 0, 1]], 1)  # columnas: a dónde van R, F y N
GM = np.radians(float(os.environ.get('RODEA', -5))); BASE = Rot.from_rotvec([0, GM, 0]).as_matrix() @ BASE
SITIO = np.array([.02, -1.13, -.30])
enM = (W[:, :16].sum(1) > .5); idx = np.where(enM)[0]; Pm, Wm = P[idx], W[idx].copy(); Wm[:, 0] += Wm[:, 16:].sum(1); Wm[:, 16:] = 0
dom = Wm.argmax(1)
# normales de reposo, para saber qué es yema y qué es dorso
def normales(P, caras):
    n = np.zeros_like(P)
    for c in caras:
        q = P[c]; m = np.cross(q[2] - q[0], q[-1] - q[1])
        n[c] += m
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
no = normales(P, caras)[idx]
pal = no @ N > .45
def yema(i, j):
    k = 1 + (i-1)*3 + j - 1; s = dom == k
    if i == 1:
        a = eje[1][0]; d = u(B('finger1-3', 'tail') - B('finger1-3')); q = np.cross(a, d); return np.where(s & (no @ u(q) > .5))[0]
    return np.where(s & pal)[0]
Y = {(i, j): yema(i, j) for i in range(1, 6) for j in (1, 2, 3)}; print({k: len(v) for k, v in Y.items()})
DP, DI = np.where((dom >= 1) & (dom <= 3))[0], np.where((dom >= 4) & (dom <= 15))[0]
palma = np.where((dom == 0) & pal)[0]
x0 = np.zeros(6 + 5 + 16); prior = x0.copy()
for i in (2, 3, 4, 5): k = 11 + (i-2)*4; prior[k:k+4] = ([.25, 0, .25, .12] if i == 2 else [.75, 0, 1.0, .5])
prior[6:11] = [0, 0, 0, .1, .2]
def coste(x, det=False):
    T = huesos(x); q = alMarco(posa(Pm, Wm, T), x); d = sd(q); r = []
    r.append(9 * np.minimum(d - .004, 0))
    # el índice nunca pasa a la cara de delante de la hoja, ni el pulgar a la de atrás
    hoja = np.clip((1.12 - np.hypot(q[:, 0] / .75, q[:, 1] / .785)) / .1, 0, 1); r.append(6 * hoja[DI] * np.maximum(q[DI, 2] + .076, 0)); r.append(6 * hoja[DP] * np.maximum(.076 - q[DP, 2], 0))
    for i in (3, 4, 5):
        for j, w in ((1, .25), (2, .6), (3, .9)): r.append(w * np.atleast_1d(np.sort(np.maximum(d[Y[i, j]], 0))[:6].mean()) * 5)
    r.append(np.atleast_1d(np.sort(np.maximum(d[palma], 0))[:40].mean()) * 5)
    # pulgar: la yema, en la cara de delante, junto al arranque de la hoja. Índice: estirado por detrás, al borde de la goma
    r.append((q[Y[1, 3]].mean(0) - np.array([.0, -.42, .10])) * np.array([1.6, 2.2, 3]))
    r.append((q[Y[2, 3]].mean(0) - np.array([-.46, -.50, -.085])) * np.array([1.0, 1.4, 3]))
    r.append((q[Y[2, 2]].mean(0) - np.array([-.24, -.60, -.09])) * np.array([.5, .9, 2]))
    r.append((x - prior)[6:] * np.r_[[.10]*3, .12, .12, np.tile([.10, .5, .10, .12], 4)]); r.append(x[:3] * 1.2); r.append(x[3:6] * .25)
    r.append(6 * np.minimum(x[[9, 10, 13, 14, 17, 18, 21, 22, 25, 26]] + .05, 0))
    # las yemas de los otros tres asoman por debajo del mango, juntas, una detrás de otra
    for i, y in ((3, -.88), (4, -1.05), (5, -1.22)): r.append(PESO * (q[Y[i, 3]].mean(0) - np.array([-.13, y, .10])) * np.array([.9, .7, .9]))
    # los dedos vecinos, parecidos
    for a, b in ((15, 19), (19, 23)): r.append(.12 * (x[a:a+4] - x[b:b+4]))
    return np.concatenate(r)
# lo que da de sí cada articulación; las yemas tiran cada vez más, para que ningún dedo atraviese el mango por el camino
gr = np.radians; tope = np.r_[[1.0]*3, [.8]*3, gr([50, 50, 40]), gr([55, 75]), np.tile(gr([85, 14, 105, 70]), 4)]; bajo = np.r_[[-1.0]*3, [-.8]*3, gr([-50, -50, -40]), gr([-8, -8]), np.tile(gr([-8, -14, 0, 0]), 4)]
x = np.clip(prior, bajo + .01, tope - .01)
for PESO in (0, .25, .6, 1):
    s = least_squares(coste, x, bounds=(bajo, tope), method='trf', max_nfev=25); x = np.clip(s.x, bajo + 1e-6, tope - 1e-6)
T = huesos(x); q = alMarco(posa(Pm, Wm, T), x); d = sd(q)
print('coste', s.cost, 'penetra', d.min().round(3), 'dedos', np.degrees(x[6:]).round(), 'giro', np.degrees(x[:3]).round(), 'sitio', x[3:6].round(2))
# muñeca y codo: la mano queda fija y el antebrazo cuelga de ella
muñ, codo = B('wrist'), B('lowerarm01')
def cad(Rm, Rc): return (Rm, muñ - Rm @ muñ), (Rm @ Rc, Rm @ (codo - Rc @ codo) + muñ - Rm @ muñ)
# el antebrazo queda en el plano de la hoja y a 20 grados del mango; de la muñeca sale lo justo para conseguirlo
VUEL = M0 @ BASE.T @ Rot.from_rotvec(x[:3]).as_matrix().T; ANG = np.radians(20); quiere = VUEL @ np.array([-np.sin(ANG), np.cos(ANG), 0]); era = u(B('wrist') - B('lowerarm01'))
giro_ = np.cross(era, quiere); giro_ = u(giro_) * np.arccos(np.clip(era @ quiere, -1, 1)); Rm = Rot.from_rotvec(giro_).as_matrix(); print('mano y mango', np.degrees(np.arctan2(*(F @ VUEL)[:2])).round(), 'fuera', np.degrees(np.arcsin((F @ VUEL)[2])).round(), 'muñeca: de lado', np.degrees(giro_ @ N).round(), 'atrás', np.degrees(giro_ @ R_).round())
flex = np.radians(35); ec = u(np.cross(B('lowerarm01') - B('upperarm01'), B('wrist') - B('lowerarm01'))); Rc = Rot.from_rotvec(-ec * flex).as_matrix()
T[16], T[17] = cad(Rm, Rc)
Q = alMarco(posa(P, W, T), x)
ju = lambda q, k: alMarco((T[k][0] @ q + T[k][1])[None], x)[0]
huella = {'muñeca': ju(muñ, 0), 'codo': ju(codo, 16), 'hombro': ju(B('upperarm01'), 17)}; print({k: v.round(2) for k, v in huella.items()})
# subdivisión de Catmull-Clark, que redondea la malla
def cc(P, A, caras):
    n = len(P); fp = np.array([P[c].mean(0) for c in caras]); fa = np.array([A[c].mean(0) for c in caras]); ar = {}
    for k, c in enumerate(caras):
        for a, b in zip(c, c[1:] + c[:1]): ar.setdefault((min(a, b), max(a, b)), []).append(k)
    ks = list(ar); ei = {e: n + len(fp) + i for i, e in enumerate(ks)}; ep = np.zeros((len(ks), 3)); ea = np.zeros((len(ks), A.shape[1])); borde = np.zeros(n, bool)
    sF, sE, cu, bs, bc = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros(n), np.zeros((n, 3)), np.zeros(n)
    for i, (a, b) in enumerate(ks):
        f = ar[a, b]; m = (P[a] + P[b]) / 2; ea[i] = (A[a] + A[b]) / 2
        ep[i] = m if len(f) == 1 else (P[a] + P[b] + fp[f[0]] + fp[f[1]]) / 4
        for v in (a, b):
            sE[v] += m; cu[v] += 1
            if len(f) == 1: borde[v] = True; bs[v] += m; bc[v] += 1
    nf = np.zeros(n)
    for k, c in enumerate(caras):
        for v in c: sF[v] += fp[k]; nf[v] += 1
    v2 = np.where(borde[:, None], P * .5 + bs / np.maximum(bc, 1)[:, None] * .5, (sF / np.maximum(nf, 1)[:, None] + 2 * sE / np.maximum(cu, 1)[:, None] + (cu[:, None] - 3) * P) / np.maximum(cu, 1)[:, None])
    q = []
    for k, c in enumerate(caras):
        for i, v in enumerate(c): q.append([v, ei[min(v, c[(i+1) % len(c)]), max(v, c[(i+1) % len(c)])], n + k, ei[min(v, c[i-1]), max(v, c[i-1])]])
    return np.concatenate([v2, fp, ep]), np.concatenate([A, fa, ea]), q
# hacia dónde corre cada hueso, para que la pincelada lo siga
ej = [centro - centro + F] + [B(f, 'tail') - B(f) for f in FAL] + [B('wrist') - B('lowerarm01'), B('lowerarm01') - B('upperarm01')]
ej = np.array([(T[k][0] @ u(e)) @ M0 @ BASE.T @ Rot.from_rotvec(x[:3]).as_matrix().T for k, e in enumerate(ej)])
A_ = np.concatenate([W, W @ ej], 1); c = caras
for _ in range(1): Q, A_, c = cc(Q, A_, c)
n = normales(Q, c); tri = np.array([t for a in c for t in ((a[0], a[1], a[2]), (a[0], a[2], a[3]))])
print('final', len(Q), len(tri)); np.savez(SAL, P=Q, N=n, T=tri, W=A_[:, :18], E=A_[:, 18:], **huella)
# para el cuerpo entero (jugadores.py): la mano con los dedos ya cerrados, en reposo, y cómo se pasa de ahí a la pala
Tr = T[:16] + [None, None]; Wr = W.copy(); Wr[:, 0] += Wr[:, 16:].sum(1); Wr[:, 16:] = 0
np.savez(SAL.replace('.npz', '_reposo.npz'), usa=usa, P=posa(P, Wr, Tr), A=VUEL, c=centro, t=SITIO + x[3:6], Rm=Rm)
