"""Taller, paso 3: los dos jugadores. Un cuerpo de MakeHuman (CC0) movido por el punto de TT4D.
   python3 taller/jugadores.py <makehuman/makehuman/data> <mano_reposo.npz> <carpeta de TT4D> <punto.npz>
   Lo real: las rotaciones de los huesos y por dónde anda cada uno. Lo corregido: la cadera (los datos bailan), los pies (pisan sin resbalar)
   y el brazo de la pala en cada golpe (la mano llega a la pelota). Decímetros, en el marco del golpe."""
import json, os, subprocess, sys, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from punto import abre
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot, Slerp
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import CubicSpline
D, MANO, TT, PUN = sys.argv[1:5]; u = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True); np.set_printoptions(precision=2, suppress=True, linewidth=170)
# ---- el cuerpo en reposo ----
V, caras, g = [], [], ''
for l in open(D + '/3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f ') and g in ('body', 'helper-l-eye', 'helper-r-eye'): caras.append([int(q.split('/')[0]) - 1 for q in l.split()[1:]])
V = np.array(V)
def mezcla(n, k):
    for l in open(f'{D}/targets/{n}.target'):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): V[int(p[0])] += k * np.array([float(x) for x in p[1:]])
mezcla('macrodetails/caucasian-male-young', 1); mezcla('macrodetails/universal-male-young-averagemuscle-averageweight', .45); mezcla('macrodetails/universal-male-young-maxmuscle-averageweight', .55)
esq = json.load(open(D + '/rigs/default.mhskel')); JM = {k: V[v].mean(0) for k, v in esq['joints'].items()}; B = lambda b, e='head': JM[esq['bones'][b][e]]
pesos = json.load(open(D + '/rigs/default_weights.mhw'))['weights']
# las 22 articulaciones de los datos, y dos más a mitad de antebrazo para repartir el giro de la muñeca
NOM = ['cadera', 'musloI', 'musloD', 'lumbar', 'piernaI', 'piernaD', 'dorsal', 'pieI', 'pieD', 'pecho', 'dedosI', 'dedosD', 'cuello', 'claviI', 'claviD', 'cabeza', 'brazoI', 'brazoD', 'anteI', 'anteD', 'manoI', 'manoD', 'giroI', 'giroD']
PA = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19, 18, 19]
def hueso(b):
    l = 'I' if b.endswith('.L') else 'D'; n = b.split('.')[0]
    for p, h in (('upperleg', 'muslo'), ('lowerleg', 'pierna'), ('foot', 'pie'), ('toe', 'dedos'), ('clavicle', 'clavi'), ('shoulder', 'brazo'), ('upperarm', 'brazo'), ('lowerarm01', 'ante'), ('lowerarm02', 'giro'), ('wrist', 'mano'), ('metacarpal', 'mano'), ('finger', 'mano')):
        if n.startswith(p): return h + l
    return {'root': 'cadera', 'pelvis': 'cadera', 'spine05': 'cadera', 'spine04': 'lumbar', 'spine03': 'dorsal', 'spine02': 'pecho', 'spine01': 'pecho', 'breast': 'pecho', 'neck01': 'cuello', 'neck02': 'cuello', 'neck03': 'cuello'}.get(n, 'cabeza')
W = np.zeros((len(V), 24))
for b, l in pesos.items():
    if isinstance(l, list):
        for i, w in l: W[i, NOM.index(hueso(b))] += w
sit = {'cadera': (B('upperleg01.L') + B('upperleg01.R')) / 2 + [0, .3, 0], 'lumbar': B('spine04'), 'dorsal': B('spine03'), 'pecho': B('spine02'), 'cuello': B('neck01'), 'cabeza': B('head')}
for l, q in (('I', '.L'), ('D', '.R')): sit.update({'muslo' + l: B('upperleg01' + q), 'pierna' + l: B('lowerleg01' + q), 'pie' + l: B('foot' + q), 'dedos' + l: B('toe3-1' + q), 'clavi' + l: B('clavicle' + q), 'brazo' + l: B('upperarm01' + q), 'ante' + l: B('lowerarm01' + q), 'giro' + l: B('lowerarm02' + q), 'mano' + l: B('wrist' + q)})
J = np.array([sit[n] for n in NOM]); OFF = np.array([J[i] - J[max(p, 0)] for i, p in enumerate(PA)]); ix = NOM.index
# la mano de la pala, ya cerrada; la otra, relajada
m = np.load(MANO); V[m['usa']] = m['P']
for d in range(1, 6):
    for f, gr in ((1, 14), (2, 26), (3, 18)):
        if d == 1 and f == 1: continue
        k = f'finger{d}-{f}.L'; c = B(k); ej = u(np.cross(B(k, 'tail') - c, u(np.cross(B('finger5-1.L') - B('finger2-1.L'), B('finger3-1.L') - B('wrist.L')))))
        w = np.zeros(len(V))
        for q in range(f, 4):
            for i, x in pesos[f'finger{d}-{q}.L']: w[i] += x
        V += w[:, None] * ((V - c) @ Rot.from_rotvec(ej * np.radians(gr) * -1).as_matrix().T + c - V)
usa = sorted({i for c in caras for i in c}); nue = {i: k for k, i in enumerate(usa)}; P, W = V[usa], W[usa]; W /= np.maximum(W.sum(1, keepdims=True), 1e-9); caras = [[nue[i] for i in c] for c in caras]
T = np.array([t for a in caras for t in ((a[0], a[1], a[2]), (a[0], a[2], a[3]))])
def normales(P): n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); [np.add.at(n, T[:, k], f) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
# ropa: la misma piel, hinchada y alisada
N = normales(P); ce = P[:, 1] - J[0][1]; bra = W[:, [ix('brazoI'), ix('brazoD')]].sum(1); fue = W[:, [ix(k + l) for k in ('ante', 'giro', 'mano') for l in 'ID']].sum(1)
lar = np.max([np.where(W[:, ix('brazo' + l)] > .3, ((P - J[ix('brazo' + l)]) @ u(J[ix('ante' + l)] - J[ix('brazo' + l)])) / np.linalg.norm(J[ix('ante' + l)] - J[ix('brazo' + l)]), -1) for l in 'ID'], 0)
cam = (ce > -.55) & (P[:, 1] < J[ix('cuello')][1] - .10 + .35 * np.clip(-(P[:, 2] - J[ix('cuello')][2]), -.6, .6)) & (lar < .62) & (fue < .3) & (W[:, ix('cabeza')] < .3) & (np.abs(P[:, 0]) < 4.6)
mus = np.max([np.where(np.sign(P[:, 0]) == np.sign(J[ix('muslo' + l)][0]), ((P - J[ix('muslo' + l)]) @ u(J[ix('pierna' + l)] - J[ix('muslo' + l)])) / np.linalg.norm(J[ix('pierna' + l)] - J[ix('muslo' + l)]), -9) for l in 'ID'], 0)
pan = (ce <= .25) & (mus < .66) & (fue < .3); zap = P[:, 1] < J[ix('pieI')][1] - .18; cal = (P[:, 1] < J[ix('pieI')][1] + .75) & ~zap
inf = np.where(pan, .20 + .10 * np.clip(-ce / 3, 0, 1), 0); inf = np.where(cam, .17, inf); inf = np.where(cam & pan, .30, inf); inf = np.where(zap, .09, np.where(cal, .03, inf))
arr = sorted({(min(a, b), max(a, b)) for c in caras for a, b in zip(c, c[1:] + c[:1])}); arr = np.array(arr); gr = np.bincount(arr.ravel(), minlength=len(P))
def alisa(x, n):
    for _ in range(n): s = np.zeros_like(x); np.add.at(s, arr[:, 0], x[arr[:, 1]]); np.add.at(s, arr[:, 1], x[arr[:, 0]]); x = x * .4 + .6 * s / (gr[:, None] if x.ndim > 1 else gr)
    return x
rop = cam | pan; Ps = alisa(P.copy(), 14); k = alisa(rop.astype(float), 2)[:, None] * (rop[:, None]); P = P * (1 - .8 * k) + Ps * .8 * k + alisa(N.copy(), 4) * inf[:, None]
pelo = (W[:, ix('cabeza')] > .6) & (P[:, 1] > np.interp(P[:, 2], [-.4, 0, .45, .85, 1.15, 1.5], [7.75, 7.8, 8.36, 8.42, 8.72, 8.86])) & (np.array(usa) < 13380)
P += N * (.10 * alisa(pelo.astype(float), 1))[:, None]
COL = np.where(pelo[:, None], [.16, .15, .14], np.where(cam[:, None], [.46, .46, .47], np.where(pan[:, None], [.25, .25, .26], np.where(zap[:, None], [.60, .60, .60], np.where(cal[:, None], [.55, .55, .55], [.62, .59, .56])))))
MAT = np.where(pelo, 1, np.where(cam, 2, np.where(pan, 3, np.where(zap | cal, 4, 0)))); N = normales(P)
# la pala, colgada de la mano: del marco de la pala al de reposo
AM, tM, cM = m['A'], m['t'], m['c']; dePala = lambda q: (np.asarray(q) - tM) @ AM.T + cM
# el cuerpo solo, sin pala, para que taller/pinceladas.py lo pinte
np.savez(MANO.replace('_reposo', '_cuerpo'), P=P, N=N, T=T, W=W, MAT=MAT, J=J, PA=PA, AM=AM, cM=cM, tM=tM, usa=usa)
a = np.linspace(0, 2 * np.pi, 72, endpoint=False); C = np.c_[.745 * np.cos(a), .78 * np.sin(a)]
def pieza(P0, T0, col):
    global P, N, T, W, COL, MAT
    P0 = np.array(P0, float); T0 = np.array(T0); f = P0[T0].reshape(-1, 3); n = np.repeat(u(np.cross(f[1::3] - f[::3], f[2::3] - f[::3])), 3, 0); T = np.r_[T, np.arange(len(f)).reshape(-1, 3) + len(P)]; P = np.r_[P, dePala(f)]; N = np.r_[N, n @ AM.T]; w = np.zeros((len(f), 24)); w[:, ix('manoD')] = 1; W = np.r_[W, w]; COL = np.r_[COL, np.tile(col, (len(f), 1))]; MAT = np.r_[MAT, np.full(len(f), 5)]
n = 72; aro = lambda z, k=1: np.c_[C * k, np.full(n, z)]; tapa = lambda z, s: (np.r_[aro(z), [[0, 0, z]]], [((i + 1) % n, n, i) if s < 0 else (i, (i + 1) % n, n) for i in range(n)]); banda = lambda z0, z1: (np.r_[aro(z0), aro(z1)], [t for i in range(n) for j in [(i + 1) % n] for t in ((i, j, n + j), (i, n + j, n + i))])
pieza(*tapa(.072, 1), [.62, .16, .12]); pieza(*tapa(-.072, -1), [.05, .05, .055]); pieza(*banda(.034, .072), [.45, .20, .15]); pieza(*banda(-.034, .034), [.55, .42, .28]); pieza(*banda(-.072, -.034), [.08, .08, .08])
def caja(c, h): q = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * h + c; return q, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]
pieza(*caja(np.array([0, -1.2, 0]), np.array([.13, .55, .10])), [.50, .36, .22])
print('cuerpo', len(P), 'vértices', len(T), 'triángulos; alto', np.ptp(P[:, 1]).round(1))
# ---- el movimiento ----
pu = np.load(PUN); c0, th0, gi = pu['c'], float(pu['th']), float(pu['giro']); RG = np.array([[np.cos(gi), np.sin(gi), 0], [0, 0, 1], [np.sin(gi), -np.cos(gi), 0]]); SUE = -c0[2] * 10
o = abre(TT); F0, F1 = 80, 147; hz = 120; TI, TF = -1.5, 1.6; t30 = (np.arange(F0, F1 + 1) - th0) / 30; tt = np.arange(round((TF - TI) * hz) + 1) / hz + TI; T0 = -int(round(TI * hz))
# las palas en cada golpe: la del centro es la de js/golpe.js; las otras, la misma girada hacia donde sale su pelota
js = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', f"const g=await import('file://{AQUI}/../js/golpe.js'),p=await import('file://{AQUI}/../js/punto.js');const h=1e-5,q=t=>{{const a=g.pala(t);return [a.x,a.y,a.z,a.p]}};console.log(JSON.stringify({{q:q(0),a:q(-h),b:q(h),n:p.NUDOS}}))"], capture_output=True, text=True, check=True).stdout)
Q = np.array(js['q']); KR = Q[:3].T; Kp = Q[3]; Ka, Kb = np.array(js['a']), np.array(js['b']); Kw = (Rot.from_matrix(Kb[:3].T) * Rot.from_matrix(Ka[:3].T).inv()).as_rotvec() / 2e-5
golpes = []
for q in js['n']:
    if q['tipo'] != 'h': continue
    v = np.array(q['v']); az = np.arctan2(v[2], -v[0]); az = 0 if abs(q['t']) < 1e-6 else az; Ry = Rot.from_euler('y', az).as_matrix(); f = np.linalg.norm(v) / 230; golpes.append(dict(t=q['t'], quien=1 if v[0] < 0 else 0, R=Ry @ KR, p=Ry @ Kp + (np.array(q['p']) if az else 0), Ry=Ry, f=f)); assert (Ry @ [-1, 0, 0]) @ u(v * [1, 0, 1]) > .999
def dosHuesos(S, E, M, H, est=.058):
    """lleva la muñeca M a H girando hombro y codo; devuelve los dos giros que se añaden"""
    a, b = np.linalg.norm(E - S), np.linalg.norm(M - E); d = np.linalg.norm(H - S); l_ = a + b; d2 = d if d < .94 * l_ else l_ * (.94 + est * (1 - np.exp(-(d / l_ - .94) / est))); falta = d - d2; d = d2; e = u(H - S); H = S + e * d
    x = (a * a - b * b + d * d) / (2 * d); h = np.sqrt(max(a * a - x * x, 0)); G = alinea(M - S, H - S); p = G @ (E - S); p = u(p - e * (p @ e)); E2 = S + e * x + p * h
    A = alinea(G @ (E - S), E2 - S) @ G; return A, alinea(A @ (M - E), H - E2), E2, H, falta
def alinea(a, b):
    a, b = u(a), u(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
# La muñeca. Dobla hacia atrás (EXT) y cae hacia el meñique (RAD), en grados: así la punta de la pala se queda retrasada. dF, dR y dN: dedos, índice y palma
dF = u((B('finger3-1.R') + B('finger4-1.R')) / 2 - B('wrist.R')); dR = B('finger2-1.R') - B('finger5-1.R'); dN = u(np.cross(dR, dF)); dR = np.cross(dF, dN); f0_ = m['Rm'] @ u(J[21] - J[19])
EX0, RA0 = np.degrees(np.arctan2(f0_ @ dN, f0_ @ dF)), np.degrees(np.arctan2(-f0_ @ dR, f0_ @ dF)); EXT, RAD = 30., -42.
haciaDonde = lambda e, r: u(dF + dN * np.tan(np.radians(e)) - dR * np.tan(np.radians(r))); atras = lambda e, r: alinea(f0_, haciaDonde(e, r)).T
sale = []; BR = np.linalg.norm(J[19] - J[17]) + np.linalg.norm(J[21] - J[19])
for p in (0, 1):
    h = o['_humans'][p][F0:F1 + 1]; sk = o['_skeletons'][p][F0:F1 + 1]
    lo = np.concatenate([np.array([f['global_orient'] for f in h]), np.array([f['body_pose'] for f in h])[:, :21]], 1)  # 22 giros locales
    lo[:, 0] = RG @ lo[:, 0]
    # se suavizan y se pasan a 120 por segundo; después del último dato, el cuerpo se frena y vuelve a una postura suya de antes (inventado)
    lq = np.zeros((len(tt), 22, 4))
    for j in range(22):
        q = Rot.from_matrix(lo[:, j]).as_quat()
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0: q[i] *= -1
        q = u(gaussian_filter1d(q, .75 if j in (17, 19, 21) else 1.25, axis=0, mode='nearest')); s = CubicSpline(t30, q); tf = t30[-1]; x_ = np.clip((tt - tf - .02) / .75, 0, 1); x_ = (x_ * x_ * (3 - 2 * x_))[:, None]; te = np.where(tt < tf, tt, tf + .10 * (1 - np.exp(-(tt - tf) / .10))); a_, b_ = u(s(te)), u(s(.17 if p == 0 else .33)); b_ = b_ * np.sign((a_ @ b_))[:, None]; lq[:, j] = u(a_ * (1 - x_) + b_ * x_)
    L = Rot.from_quat(lq.reshape(-1, 4)).as_matrix().reshape(len(tt), 22, 3, 3); G = np.zeros((len(tt), 24, 3, 3))
    for j in range(22): G[:, j] = L[:, j] if j == 0 else G[:, PA[j]] @ L[:, j]
    # del reposo de los datos (brazos en cruz) al de MakeHuman (brazos caídos)
    dirs = {'brazoI': ([.256, -.011, -.018], 'anteI'), 'brazoD': ([-.262, -.012, -.028], 'anteD'), 'anteI': ([.262, .014, -.006], 'manoI'), 'anteD': ([-.268, .006, -.005], 'manoD'), 'musloI': ([.042, -.394, .009], 'piernaI'), 'musloD': ([-.038, -.393, -.006], 'piernaD'), 'piernaI': ([-.023, -.43, -.044], 'pieI'), 'piernaD': ([.029, -.423, -.044], 'pieD')}
    A = np.tile(np.eye(3), (24, 1, 1))
    for k, (d, hijo) in dirs.items(): A[ix(k)] = alinea(J[ix(hijo)] - J[ix(k)], np.array(d))
    A[ix('manoI')], A[ix('manoD')] = A[ix('anteI')], A[ix('anteD')]; R = G @ A
    R[:, 22], R[:, 23] = R[:, 18], R[:, 19]
    def fk(R, r):
        X = np.zeros((len(R), 24, 3)); X[:, 0] = r
        for j in range(1, 24): X[:, j] = X[:, PA[j]] + R[:, PA[j]] @ OFF[j]
        return X
    X = fk(R, np.zeros(3)); n = len(tt)
    # puntos de la suela: talón y punta de cada pie, colgados del tobillo y de los dedos
    SU = []
    for l in 'ID':
        z = P[:len(MAT)][MAT == 4]; z = z[np.sign(z[:, 0]) == np.sign(J[ix('pie' + l)][0])]; y0 = z[:, 1].min(); b = z[z[:, 1] < y0 + .12]; ta = b[b[:, 2] < b[:, 2].min() + .5].mean(0); pu_ = b[np.abs(b[:, 2] - J[ix('dedos' + l)][2]) < .3].mean(0); de = b[b[:, 2] > b[:, 2].max() - .3].mean(0); ta[1] = pu_[1] = de[1] = y0
        SU += [(ix('pie' + l), ta), (ix('pie' + l), pu_), (ix('dedos' + l), de)]
    suela = lambda X, R: np.stack([X[:, j] + R[:, j] @ (q - J[j]) for j, q in SU], 1)
    # la cadera: pisar sin resbalar, no atravesar el suelo, moverse suave, parecerse a los datos y llegar a la pelota
    sub = np.arange(0, n, 4); f0 = suela(X, R)[sub]; hd = (sk[:, 0] - c0) @ RG.T * 10; hd = gaussian_filter1d(hd, 2.2, axis=0, mode='nearest'); da = CubicSpline(t30, hd)(np.minimum(tt[sub], t30[-1])); ult = tt[sub] > t30[-1]; dt = 4 / hz
    mio = [q for q in golpes if q['quien'] == p]; 
    for q in mio:
        q['RH'] = q['R'] @ AM.T; q['H'] = q['R'] @ (AM.T @ (J[21] - cM) + tM) + q['p']; q['i'] = int(np.argmin(abs(tt - q['t']))); q['is'] = int(np.argmin(abs(tt[sub] - q['t'])))
        # dónde queda el codo si la muñeca dobla así: el hombro tiene que estar a un brazo de él, y no por debajo
        q['E'] = q['H'] - q['RH'] @ haciaDonde(EXT, RAD) * np.linalg.norm(J[21] - J[19])
    r = da.copy(); r[:, 1] = SUE - f0[:, :, 1].min(1); c = None
    for vuelta in range(6):
        al = f0[:, :, 1] + r[:, 1:2] - SUE; c = np.exp(-(np.maximum(al, 0) / .35) ** 2); c = np.minimum(c[1:], c[:-1])
        vel = np.linalg.norm(np.diff(f0[:, :, [0, 2]] + r[:, None, [0, 2]], axis=0), axis=2) / dt; c = c / (1 + (vel / 9) ** 2); pv = np.stack([vel[:, 1], vel[:, 4]], 1); pv = np.maximum(np.r_[pv, pv[-1:]], np.r_[pv[:1], pv]); pa_ = np.stack([al[:, :3].min(1), al[:, 3:].min(1)], 1); qui = np.exp(-(pv / 8) ** 2) * (pa_ < 2.6)
        def resto(x):
            q = x.reshape(-1, 3); s = f0 + q[:, None]; e = [(np.diff(s[:, :, [0, 2]], axis=0) / dt * c[..., None]).ravel() * .22]; y = s[:, :, 1] - SUE
            e.append(np.minimum(y, 0).ravel() * 3.5); e.append(y.min(1) * 3); e.append((np.stack([y[:, :3].min(1), y[:, 3:].min(1)], 1) * qui).ravel() * 1.6); e.append(((q - da)[:, [0, 2]] * np.where(ult, 0, .30)[:, None]).ravel()); e.append((np.diff(q, 2, axis=0) / dt ** 2 * [.006, .004, .006]).ravel()); e.append(np.diff(q, axis=0)[ult[1:]].ravel() / dt * .10)
            for k in mio: hu = X[k['i'], 17] + q[k['is']]; m_ = X[k['i'], 21] + q[k['is']]; g = float(k['t'] == 0); e.append([(np.linalg.norm(k['E'] - hu) - np.linalg.norm(J[19] - J[17])) * 5 * g, max(0, k['E'][1] - hu[1] + .2) * 1.2 * g]); e.append((m_ - k['H']) * ([.3] * 3 if g else [2.2, .5, 2.2])); hs = k['H'] - X[k['i'], 17] - q[k['is']]; e.append(np.repeat(max(0, np.linalg.norm(hs) - .92 * BR) * 5, 3))
            return np.concatenate(e)
        nn = len(r); from_ = np.arange(nn * 3); import scipy.sparse as sp
        # derivadas por bandas: cada fila toca como mucho tres instantes seguidos
        def jac(x):
            f = resto(x); Jx = sp.lil_matrix((len(f), len(x))); h_ = 1e-4
            for k in range(3):
                for s0 in range(5):
                    y = x.copy(); idx = np.arange(s0, nn, 5) * 3 + k; y[idx] += h_; d = (resto(y) - f) / h_; fi = np.nonzero(d)[0]; Jx[fi, col[fi, s0] * 3 + k] = d[fi]
            return Jx.tocsr()
        # a qué instante corresponde cada fila, para repartir las derivadas
        if vuelta == 0:
            fil = [np.repeat(np.arange(nn - 1), 12), np.repeat(np.arange(nn), 6), np.arange(nn), np.repeat(np.arange(nn), 2), np.repeat(np.arange(nn), 2), np.repeat(np.arange(nn - 2), 3), np.repeat(np.where(ult[1:])[0], 3)] + [np.repeat(k['is'], 8) for k in mio]; fil = np.concatenate(fil); col = np.zeros((len(fil), 5), int)
            for s0 in range(5): d = (s0 - fil) % 5; col[:, s0] = np.minimum(fil + np.where(d > 2, d - 5, d), nn - 1).clip(0)
        r = least_squares(resto, r.ravel(), jac=jac, method='trf', x_scale=1, max_nfev=12, tr_solver='lsmr').x.reshape(-1, 3)
    rr = CubicSpline(tt[sub], r)(tt); X = fk(R, rr); print('jugador', p, 'cadera movida', np.abs(r - da)[~ult].max(0), 'faltan a la mano', [np.round(k['H'] - X[k['i'], 21], 1) for k in mio])
    # los pies: cada apoyo se queda en su sitio
    s = suela(X, R)
    for l, (jm, jr, jp) in enumerate((('musloI', 'piernaI', 'pieI'), ('musloD', 'piernaD', 'pieD'))):
        jm, jr, jp, jd = ix(jm), ix(jr), ix(jp), ix('dedosI' if l == 0 else 'dedosD'); a_ = s[:, 3 * l:3 * l + 3]; pu_ = a_[:, 1]; v = np.linalg.norm(np.gradient(gaussian_filter1d(pu_, 2, axis=0)[:, [0, 2]], 1 / hz, axis=0), axis=1); al = a_[:, :, 1].min(1) - SUE; ap = ((al < .55) & (v < 13)) | ((al < 2) & (v < 9)) | ((tt > t30[-1] + .33) & (al < 3.2))  # los datos tienen el suelo algo inclinado: un pie quieto está apoyado
        tr = []; i = 0
        while i < n:
            if ap[i]:
                k = i
                while k + 1 < n and ap[k + 1]: k += 1
                if k - i >= 5: tr.append((i, k))
                i = k + 1
            else: i += 1
        # apoyos casi seguidos y casi en el mismo sitio son el mismo
        un = []
        for q in tr:
            if un and q[0] - un[-1][1] < 10 and np.linalg.norm(pu_[q[0], [0, 2]] - pu_[un[-1][1], [0, 2]]) < 1.2: un[-1] = (un[-1][0], q[1])
            else: un.append(q)
        d = np.zeros((n, 3)); ki, kv = [], []
        for i, k in un:
            me = np.median(pu_[i:k + 1], 0)
            for q in range(i, k + 1): ki.append(q); kv.append(me - pu_[q])
        if ki: d[:, 0], d[:, 2] = np.interp(np.arange(n), ki, np.array(kv)[:, 0]), np.interp(np.arange(n), ki, np.array(kv)[:, 2])
        d = gaussian_filter1d(d, 2.0, axis=0, mode='nearest'); y = a_[:, :, 1].min(1) - SUE; en = np.zeros(n)
        for i, k in un: en[i:k + 1] = 1
        en = gaussian_filter1d(en, 3, mode='nearest'); d[:, 1] = np.where(y < 0, -y, -y * en); d[:, 1] = np.maximum(gaussian_filter1d(d[:, 1], 1.5, mode='nearest'), -y)
        fa = 0
        for i in range(n):
            A1, A2, E2, H2, f = dosHuesos(X[i, jm], X[i, jr], X[i, jp], X[i, jp] + d[i]); fa = max(fa, f); R[i, jm] = A1 @ R[i, jm]; R[i, jr] = A2 @ A1 @ R[i, jr]
        print('  pie', 'ID'[l], 'apoyos', [(round(tt[i], 2), round(tt[k], 2)) for i, k in un], 'corrige', np.abs(d).max(0), 'falta', round(fa, 2))
    # el brazo de la pala: en cada golpe, la pala justa y con su velocidad
    X = fk(R, rr); H = X[:, 21].copy(); RH = R[:, 21].copy()
    if p == 0:  # al recogerse (inventado), la pala pasaba por dentro del muslo: la mano se abre un poco
        i = int(np.argmin(abs(tt - .6))); e = u(X[i, 5] - X[i, 2]); w = H[i] - X[i, 2]; H += 2.6 * np.exp(-((tt - .6) / .13) ** 2)[:, None] * u(w - e * (w @ e))
    else:  # y al que devuelve, que se recoge cruzando la pala, se le separa un poco del pecho
        i = int(np.argmin(abs(tt - .125))); e = u(X[i, 15] - X[i, 0]); w = H[i] - X[i, 0]; H += .9 * np.exp(-((tt - .125) / .045) ** 2)[:, None] * u(w - e * (w @ e))
    # agarre en reposo: cómo cuelga el antebrazo de la mano (los mismos ángulos que en mano.py)
    # Entre golpe y golpe la muñeca va casi recta: de lo que traen los datos, que ahí no son finos, solo queda un tercio y con tope
    neu, lat = m['Rm'].T, np.zeros((n, 2))
    for k in mio: lat += np.array([np.interp(tt - k['t'], [-.36, -.13, -.05, 0, .03, .09, .16, .34], np.array(q) - q[0]) for q in ([EX0, 28, EXT + 2, EXT, 12, -3, 4, EX0], [RA0, RA0, RAD, RAD, RAD, RA0, RA0, RA0])]).T
    neuT, neuG = np.array([neu @ atras(*q) for q in lat + [EX0, RA0]]), neu @ atras(EXT, RAD); rel = Rot.from_matrix(A[19].T @ L[:, 21] @ A[19]).as_rotvec() * .35; an = np.linalg.norm(rel, axis=1, keepdims=True); to = np.radians(16); rel *= to * np.tanh(an / to) / np.maximum(an, 1e-9)
    RH = R[:, 19] @ Rot.from_rotvec(rel).as_matrix() @ neuT
    eA = u(J[21] - J[19]); giA = np.zeros(n)
    def dobla(i, H, RH, gir):
        S_ = X[i, 17]; e = u(H - S_); A1, A2, E2, H2, f = dosHuesos(S_, S_ + Rot.from_rotvec(e * gir).as_matrix() @ (X[i, 19] - S_), S_ + Rot.from_rotvec(e * gir).as_matrix() @ (X[i, 21] - S_), H); Rg = Rot.from_rotvec(e * gir).as_matrix(); Ra = A2 @ A1 @ Rg @ R[i, 19]
        rel = Rot.from_matrix(Ra.T @ RH @ neuG.T); q = rel.as_quat(); q = q * np.sign(q[3] or 1); w = q[:3] @ eA; tw = 2 * np.arctan2(w, q[3]); sw = (rel * Rot.from_rotvec(-tw * eA)).magnitude(); return np.degrees(sw), np.degrees(tw)
    for k in mio:
        i = k['i']; Zp = k['R'][:, 2]; pc = k['p'] + k['R'] @ np.array([-.10, .08, .072]); mej = None
        for al in ([0] if abs(k['t']) < 1e-6 else np.radians(np.arange(-90, 91, 10))):
            Q_ = Rot.from_rotvec(Zp * al).as_matrix(); RK = Q_ @ k['RH']; HK = pc + Q_ @ (k['H'] - pc)
            for gir in np.radians(np.arange(-150, 151, 6)):
                sw, tw = dobla(i, HK, RK, gir); c_ = sw ** 2 + (max(abs(tw) - 45, 0) * .8) ** 2 + (np.degrees(gir) * .10) ** 2 + (np.degrees(al) * .15) ** 2 + (np.linalg.norm(HK - X[i, 21]) * 6) ** 2
                if mej is None or c_ < mej[0]: mej = (c_, al, gir, sw, tw, RK, HK)
        k['RH'], k['H'], k['gir'] = mej[5], mej[6], mej[2]; print('  golpe', round(k['t'], 2), 'mango girado', np.degrees(mej[1]).round(), 'codo', np.degrees(mej[2]).round(), '-> muñeca', np.round(mej[3]), 'antebrazo', np.round(mej[4]))
    for k in mio:
        i = k['i']; d = tt - k['t']; b = np.cos(np.clip(d / np.where(d < 0, .42, .46), -1, 1) * np.pi / 2) ** 2; giA += k['gir'] * b; es = lambda A_, d_: np.array([np.interp(k['t'], tt[i - 3:i + 4], A_[i - 3:i + 4, q]) for q in range(3)])
        H0 = CubicSpline(tt[i - 4:i + 5], H[i - 4:i + 5]); vH = k['f'] * (k['Ry'] @ (np.cross(Kw, np.array([k['Ry'].T @ (k['H'] - (np.zeros(3) if abs(k['t']) < 1e-6 else k['p'] - k['Ry'] @ Kp))])[0] - Kp) + (Kb[3] - Ka[3]) / 2e-5)); dv = vH - H0(k['t'], 1); T_ = np.where(d < 0, .03, .02); H = H + b[:, None] * (k['H'] - H0(k['t'])) + (d * np.exp(-(d / T_) ** 2))[:, None] * dv
        sl = Slerp(tt[i - 2:i + 3], Rot.from_matrix(RH[i - 2:i + 3])); R0 = sl(k['t']); q = (Rot.from_matrix(k['RH']) * R0.inv()).as_rotvec(); b2 = np.cos(np.clip(d / np.where(d < 0, .30, .34), -1, 1) * np.pi / 2) ** 2; w0 = (sl(k['t'] + .004) * sl(k['t'] - .004).inv()).as_rotvec() / .008
        RH = (Rot.from_rotvec(q * b2[:, None]) * Rot.from_matrix(RH)).as_matrix(); wK = k['Ry'] @ Kw * k['f']; w0 = Rot.from_rotvec(q).as_matrix() @ w0; RH = (Rot.from_rotvec((d * np.exp(-(d / np.where(d < 0, .022, .022)) ** 2))[:, None] * (wK - w0)) * Rot.from_matrix(RH)).as_matrix(); k['vH'] = vH
    fa = np.zeros(n)
    for i in range(n):
        S_ = X[i, 17]; Rg = Rot.from_rotvec(u(H[i] - S_) * giA[i]).as_matrix(); A1, A2, E2, H2, fa[i] = dosHuesos(S_, S_ + Rg @ (X[i, 19] - S_), S_ + Rg @ (X[i, 21] - S_), H[i], .030); R[i, 17] = A1 @ Rg @ R[i, 17]; R[i, 19] = A2 @ A1 @ Rg @ R[i, 19]
    # el brazo ya está en su sitio: fuera del instante del golpe, la mano vuelve a seguir al antebrazo
    libre = np.ones(n)
    for k in mio: d = tt - k['t']; libre *= 1 - np.cos(np.clip(d / .13, -1, 1) * np.pi / 2) ** 2
    va_ = Rot.from_matrix(RH); q = (Rot.from_matrix(R[:, 19] @ Rot.from_rotvec(rel).as_matrix() @ neuT) * va_.inv()).as_rotvec(); RH = (Rot.from_rotvec(q * libre[:, None]) * va_).as_matrix()
    R[:, 21] = RH; X = fk(R, rr)
    for l, (a_, m_, g_) in enumerate(((18, 20, 22), (19, 21, 23))):
        rel = Rot.from_matrix(np.swapaxes(R[:, a_], 1, 2) @ R[:, m_]).as_rotvec(); e = u(J[m_] - J[a_]); R[:, g_] = R[:, a_] @ Rot.from_rotvec((rel @ e)[:, None] * e * .55).as_matrix()
    for k in mio: i = k['i']; mu = np.degrees(Rot.from_matrix(R[i, 19].T @ R[i, 21]).magnitude()); print('  golpe', round(k['t'], 2), 'no llega', fa[i].round(2), 'muñeca doblada', mu.round(), 'codo', np.degrees(np.arccos(np.clip(u(X[i, 17] - X[i, 19]) @ u(X[i, 21] - X[i, 19]), -1, 1))).round(), 'mano a', np.round(np.linalg.norm(k['vH']) / 10, 1), 'm/s; hombro', np.round(X[i, 17] - X[i, 0], 1))
    print('  brazo corto en', (fa > .05).sum(), 'cuadros', tt[fa > .05][[0, -1]].round(2) if (fa > .05).any() else '', 'máx', fa.max().round(2), 'penetra suelo', (suela(X, R)[:, :, 1].min() - SUE).round(2)); sale.append((R, rr, X))
# ---- a fichero ----
os.makedirs(AQUI + '/../datos', exist_ok=True); blo, pos = [], 0
def echa(a):
    global pos
    b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); blo.append(b); q = pos; pos += len(b); return q
o4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o4, 1); w4 /= w4.sum(1, keepdims=True); w8 = np.round(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
v = np.zeros(len(P), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4), ('j', 'u1', 4), ('w', 'u1', 4)]); v['p'] = P; v['n'][:, :3] = np.round(N * 127); v['n'][:, 3] = MAT; v['c'][:, :3] = np.round(np.sqrt(COL) * 255); v['c'][:, 3] = 255; v['j'] = o4; v['w'] = w8
ind = dict(verts=[echa(v.view(np.uint8)), len(P)], tris=[echa(T.astype('<u2')), T.size], hz=hz, desde=TI, cuadros=len(tt), huesos=NOM, padres=PA, reposo=J.round(4).tolist(), pala=dict(R=AM.T.round(6).tolist(), p=(cM - AM @ tM).round(5).tolist()), golpes=[[round(k['t'], 5), k['quien']] for k in golpes], jugadores=[])
for R, rr, X in sale:
    q = Rot.from_matrix(R.reshape(-1, 3, 3)).as_quat().reshape(len(tt), 24, 4)
    for i in range(1, len(q)): s = np.sign((q[i] * q[i - 1]).sum(1)); q[i] *= np.where(s == 0, 1, s)[:, None]
    ind['jugadores'].append(dict(giros=echa(np.round(q * 32767).astype('<i2')), cadera=echa(rr.astype('<f4'))))
open(AQUI + '/../datos/jugadores.bin', 'wb').write(b''.join(blo)); json.dump(ind, open(AQUI + '/../datos/jugadores.json', 'w')); print('bytes', pos)
