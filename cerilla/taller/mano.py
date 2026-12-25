"""Taller, paso 1: posa una mano de MakeHuman (CC0) sujetando la cerilla en pinza, y la deja en una malla.
   python3 taller/mano.py <makehuman/makehuman/data> <salida.npz>
   Salida en centímetros. La cerilla va por el eje Y y la pinza está en el origen: el pulgar en -X, el índice en +X."""
import json, sys, numpy as np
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
mezcla('macrodetails/caucasian-male-young', 1); mezcla('macrodetails/universal-male-young-averagemuscle-averageweight', .8)
esq = json.load(open(D + '/rigs/default.mhskel')); J = {k: V[v].mean(0) for k, v in esq['joints'].items()}
B = lambda b, e='head': J[esq['bones'][b + '.R'][e]]
pesos = json.load(open(D + '/rigs/default_weights.mhw'))['weights']
FAL = [f'finger{i}-{j}' for i in range(1, 6) for j in (1, 2, 3)]
grupos = [['wrist'] + [f'metacarpal{i}' for i in range(1, 5)]] + [[f] for f in FAL] + [['lowerarm01', 'lowerarm02']]; W = np.zeros((len(V), len(grupos))); tot = np.zeros(len(V))
for b, l in pesos.items():
    if isinstance(l, list):
        for i, w in l: tot[i] += w
for k, gr in enumerate(grupos):
    for b in gr:
        for i, w in pesos[b + '.R']: W[i, k] += w
dentro = W.sum(1) > .55 * tot; caras = [c for c in caras if all(dentro[i] for i in c)]
usa = sorted({i for c in caras for i in c}); nuevo = {i: k for k, i in enumerate(usa)}; P, W = V[usa], W[usa]; W /= W.sum(1, keepdims=True); caras = [[nuevo[i] for i in c] for c in caras]
u = lambda v: v / np.linalg.norm(v)
F = u((B('finger3-1') + B('finger4-1')) / 2 - B('wrist')); R_ = B('finger2-1') - B('finger5-1'); N = u(np.cross(R_, F)); R_ = np.cross(F, N)
M0 = np.stack([R_, F, N], 1); centro = (B('finger2-1') + B('finger1-2')) / 2
eje = {}
for i in range(2, 6): eje[i] = u(np.cross(u(B(f'finger{i}-3', 'tail') - B(f'finger{i}-1')), N))
eje[1] = u(np.cross(B('finger1-2', 'tail') - B('finger1-2'), B('finger1-3', 'tail') - B('finger1-3')))
def huesos(x):
    T = [None] * len(grupos); I = (np.eye(3), np.zeros(3)); T[0] = T[16] = I
    enc = lambda pad, R, c: (pad[0] @ R, pad[0] @ (c - R @ c) + pad[1]); k = 6
    for i in range(1, 6):
        a = eje[i]
        if i == 1: r = [Rot.from_rotvec(x[k:k+3]).as_matrix(), Rot.from_rotvec(a * x[k+3]).as_matrix(), Rot.from_rotvec(a * x[k+4]).as_matrix()]; k += 5
        else: r = [(Rot.from_rotvec(N * x[k+1]) * Rot.from_rotvec(a * x[k])).as_matrix(), Rot.from_rotvec(a * x[k+2]).as_matrix(), Rot.from_rotvec(a * x[k+3]).as_matrix()]; k += 4
        p = I
        for j in range(3): p = enc(p, r[j], B(f'finger{i}-{j+1}')); T[1 + (i-1)*3 + j] = p
    return T
posa = lambda P, W, T: sum(W[:, k:k+1] * (P @ T[k][0].T + T[k][1]) for k in range(len(T)))
giro = lambda x: M0 @ Rot.from_rotvec(x[:3]).as_matrix().T
al = lambda q, x: (q - centro) @ giro(x) + x[3:6]
def normales(P, caras):
    n = np.zeros_like(P)
    for c in caras: q = P[c]; n[c] += np.cross(q[2] - q[0], q[-1] - q[1])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
no0 = normales(P, caras); idx = np.where(W[:, :16].sum(1) > .5)[0]; Pm, Wm, no = P[idx], W[idx], no0[idx]; dom = Wm.argmax(1)
def yema(i):
    k = 3 * i; s = dom == k; b = f'finger{i}-3'; d = B(b, 'tail') - B(b); t = (Pm - B(b)) @ d / (d @ d); q = u(np.cross(eje[1], u(d))) if i == 1 else N
    return np.where(s & (no @ q > .55) & (t > .30) & (t < .85))[0], q, u(d)
Y1, n1, d1 = yema(1); Y2, n2, d2 = yema(2); DP, DI = np.where((dom == 3) | (dom == 2))[0], np.where((dom == 6) | (dom == 5))[0]; otros = np.where((dom >= 7) & (dom <= 15))[0]
G = .011  # medio grueso de la cerilla
def caja(q): d = np.abs(q - [0, .13, 0]) - [G, .23, G]; return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0)
gr = np.radians; prior = np.r_[[0]*6, [0]*3, .15, .35, gr([48, 0, 42, 18]), gr([58, 0, 62, 30]), gr([66, 0, 72, 38]), gr([70, 0, 74, 40])]
bajo = np.r_[[-7.]*3, [-3.]*3, gr([-45, -45, -45]), gr([-10, -10]), np.tile(gr([-5, -12, 0, 0]), 4)]; tope = np.r_[[7.]*3, [3.]*3, gr([45, 45, 45]), gr([50, 60]), np.tile(gr([85, 12, 100, 65]), 4)]
def coste(x):
    T = huesos(x); q = al(posa(Pm, Wm, T), x); A = giro(x); r = []
    v = lambda k, e: (T[k][0] @ e) @ A
    r.append(30 * (q[Y1].mean(0) - [-G - .006, -.01, 0])); r.append(30 * (q[Y2].mean(0) - [G + .006, .01, 0]))
    r.append(1.1 * (v(3, n1) - [1, 0, 0])); r.append(1.1 * (v(6, n2) - [-1, 0, 0]))
    # los dedos suben hacia la cerilla en diagonal, no a lo largo de ella
    r.append(.9 * (v(3, d1) - u(np.array([.1, .62, -.78])))); r.append(.9 * (v(6, d2) - u(np.array([-.1, .50, -.86]))))
    r.append(10 * np.minimum(caja(q) + .003, 0)); r.append(5 * np.minimum(q[DI, 0] - .004, 0)); r.append(5 * np.minimum(-q[DP, 0] - .004, 0))
    r.append(3 * np.minimum(np.linalg.norm(q[otros][:, [0, 2]], axis=1) - .16, 0) * (q[otros][:, 1] > -.6))
    r.append((x - prior)[6:] * np.r_[[.16]*3, .18, .18, np.tile([.16, .5, .16, .2], 4)] * np.r_[np.ones(9), np.full(12, 1.6)])
    return np.concatenate(r)
mejor = None
for i, R0 in enumerate(Rot.random(14, random_state=3).as_rotvec()):
    x = np.clip(prior, bajo + .01, tope - .01); x[:3] = R0; s = least_squares(coste, x, bounds=(bajo, tope), max_nfev=14)
    if mejor is None or s.cost < mejor.cost: mejor = s
s = least_squares(coste, np.clip(mejor.x, bajo + 1e-6, tope - 1e-6), bounds=(bajo, tope), max_nfev=50); x = s.x; T = huesos(x)
print('coste', round(s.cost, 4), 'dedos', np.degrees(x[6:]).round()); q = al(posa(Pm, Wm, T), x); print('yemas', q[Y1].mean(0).round(3), q[Y2].mean(0).round(3), 'penetra', caja(q).min().round(4), 'cruce', q[DI, 0].min().round(3), q[DP, 0].max().round(3))
# la muñeca, algo hacia atrás
c = B('wrist'); Rm = Rot.from_rotvec(u(np.cross(F, N)) * gr(-14)).as_matrix(); T[16] = (Rm, c - Rm @ c); Q = al(posa(P, W, T), x)
# la piel cede donde aprieta
def cc(P, A, caras):
    n = len(P); fp = np.array([P[c].mean(0) for c in caras]); fa = np.array([A[c].mean(0) for c in caras]); ar = {}
    for k, c in enumerate(caras):
        for a, b in zip(c, c[1:] + c[:1]): ar.setdefault((min(a, b), max(a, b)), []).append(k)
    ks = list(ar); ei = {e: n + len(fp) + i for i, e in enumerate(ks)}; ep = np.zeros((len(ks), 3)); ea = np.zeros((len(ks), A.shape[1])); borde = np.zeros(n, bool); sF, sE, cu, bs, bc = np.zeros((n, 3)), np.zeros((n, 3)), np.zeros(n), np.zeros((n, 3)), np.zeros(n)
    for i, (a, b) in enumerate(ks):
        f = ar[a, b]; m = (P[a] + P[b]) / 2; ea[i] = (A[a] + A[b]) / 2; ep[i] = m if len(f) == 1 else (P[a] + P[b] + fp[f[0]] + fp[f[1]]) / 4
        for v in (a, b):
            sE[v] += m; cu[v] += 1
            if len(f) == 1: borde[v] = True; bs[v] += m; bc[v] += 1
    nf = np.zeros(n)
    for k, c in enumerate(caras):
        for v in c: sF[v] += fp[k]; nf[v] += 1
    v2 = np.where(borde[:, None], P * .5 + bs / np.maximum(bc, 1)[:, None] * .5, (sF / np.maximum(nf, 1)[:, None] + 2 * sE / np.maximum(cu, 1)[:, None] + (cu[:, None] - 3) * P) / np.maximum(cu, 1)[:, None])
    q = [[v, ei[min(v, c[(i+1) % len(c)]), max(v, c[(i+1) % len(c)])], n + k, ei[min(v, c[i-1]), max(v, c[i-1])]] for k, c in enumerate(caras) for i, v in enumerate(c)]
    return np.concatenate([v2, fp, ep]), np.concatenate([A, fa, ea]), q
ej = np.array([(T[k][0] @ u(e)) @ giro(x) for k, e in enumerate([F] + [B(f, 'tail') - B(f) for f in FAL] + [B('wrist') - B('lowerarm01')])])
# las uñas: por el dorso de la última falange, con sus medidas a lo largo y a lo ancho
un = np.zeros((len(P), 3)) + [9, 9, 0]
for i in range(1, 6):
    b = f'finger{i}-3'; d = B(b, 'tail') - B(b); dor = -(u(np.cross(eje[1], u(d))) if i == 1 else N); dor = u(dor - u(d) * (dor @ u(d))); la = np.cross(u(d), dor); s_ = W.argmax(1) == 3 * i
    un[s_, 0] = ((P - B(b)) @ d / (d @ d))[s_]; r_ = np.abs((P[s_] - B(b)) @ la).max(); un[s_, 1] = ((P - B(b)) @ la / r_)[s_]; un[s_, 2] = (no0 @ dor)[s_]
A_ = np.concatenate([W, W @ ej, un], 1); c = caras
for _ in range(2): Q, A_, c = cc(Q, A_, c)
for _ in range(3):
    d = caja(Q); h = d < .0005; g_ = np.stack([caja(Q + np.eye(3)[k] * 1e-4) - d for k in range(3)], 1); g_ /= np.maximum(np.linalg.norm(g_, axis=1, keepdims=True), 1e-9); Q = Q - g_ * ((d - .0005) * h)[:, None]
n = normales(Q, c); tri = np.array([t for a in c for t in ((a[0], a[1], a[2]), (a[0], a[2], a[3]))]); k = W.shape[1]
print('final', len(Q), len(tri), Q.min(0).round(2), Q.max(0).round(2)); np.savez(SAL, P=Q * 10, N=n, T=tri, W=A_[:, :k], E=A_[:, k:k+3], U=A_[:, k+3:])
