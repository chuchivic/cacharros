"""Taller, paso 3: los dos jugadores. Un cuerpo de MakeHuman (CC0) que se mueve como calcula taller/gesto.py.
   python3 taller/jugadores.py <makehuman/makehuman/data> <mano_reposo.npz> <punto.npz>
   Lo real: la pelota, cuándo y dónde le pega cada uno, y los ángulos del cuerpo que busca el cálculo. Decímetros, en el marco del golpe."""
import json, os, subprocess, sys, tempfile, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); 
from scipy.spatial.transform import Rotation as Rot
D, MANO, PUN = sys.argv[1:4]; u = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True); np.set_printoptions(precision=2, suppress=True, linewidth=170)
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
# las 22 articulaciones, y dos más a mitad de antebrazo para repartir el giro de la muñeca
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
SUE = -float(np.load(PUN)['c'][2]) * 10; hz = 120; TI, TF = -1.5, 1.6; tt = np.arange(round((TF - TI) * hz) + 1) / hz + TI
# las palas en cada golpe: la del centro es la de js/golpe.js; las otras, la misma girada hacia donde sale su pelota
js = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', f"const g=await import('file://{AQUI}/../js/golpe.js'),p=await import('file://{AQUI}/../js/punto.js');const a=g.pala(0),b=[];for(let i=0;i<=420;i++)b.push(g.pelota(-1.8+i/120));console.log(JSON.stringify({{q:[a.x,a.y,a.z,a.p],n:p.NUDOS,bola:{{b,FIS:g.FIS,CL:g.CL}}}}))"], capture_output=True, text=True, check=True).stdout)
Q = np.array(js['q']); KR = Q[:3].T; Kp = Q[3]; golpes = []
for q in js['n']:
    if q['tipo'] != 'h': continue
    v = np.array(q['v']); az = np.arctan2(v[2], -v[0]); az = 0 if abs(q['t']) < 1e-6 else az; Ry = Rot.from_euler('y', az).as_matrix(); f = np.linalg.norm(v) / 230; golpes.append(dict(t=q['t'], quien=1 if v[0] < 0 else 0, R=Ry @ KR, p=Ry @ Kp + (np.array(q['p']) if az else 0), Ry=Ry, f=f)); assert (Ry @ [-1, 0, 0]) @ u(v * [1, 0, 1]) > .999
# la mano: dF, dR y dN, hacia los dedos, hacia el índice y hacia la palma
dF = u((B('finger3-1.R') + B('finger4-1.R')) / 2 - B('wrist.R')); dR = B('finger2-1.R') - B('finger5-1.R'); dN = u(np.cross(dR, dF)); dR = np.cross(dF, dN)
# la suela: talón, planta y punta de cada pie
SU = []
for l in 'ID':
    z = P[:len(MAT)][MAT == 4]; z = z[np.sign(z[:, 0]) == np.sign(J[ix('pie' + l)][0])]; y0 = z[:, 1].min(); b = z[z[:, 1] < y0 + .12]; s = np.array([b[b[:, 2] < b[:, 2].min() + .5].mean(0), b[np.abs(b[:, 2] - J[ix('dedos' + l)][2]) < .3].mean(0), b[b[:, 2] > b[:, 2].max() - .3].mean(0)]); s[:, 1] = y0; SU.append(s)
# los dos a la vez, cada uno en su proceso: un par de minutos
with tempfile.TemporaryDirectory() as d:
    np.savez(d + '/e.npz', J=J, PA=PA, AM=AM, cM=cM, tM=tM, dF=dF, dR=dR, dN=dN, SU=np.array(SU), SUE=SUE, bola=json.dumps(js['bola']), **{'g' + a: np.array([k[b] for k in golpes]) for a, b in (('t', 't'), ('q', 'quien'), ('R', 'R'), ('p', 'p'), ('Ry', 'Ry'), ('f', 'f'))})
    pr = [subprocess.Popen([sys.executable, AQUI + '/gesto.py', d + '/e.npz', str(p), f'{d}/{p}.npz'], stdout=subprocess.PIPE, text=True) for p in (0, 1)]; sale = []
    for p, x in enumerate(pr): print('jugador', p, x.communicate()[0], sep='\n'); assert x.returncode == 0; a = np.load(f'{d}/{p}.npz'); sale.append((a['R'], a['X'][:, 0], a['X'])); assert len(a['R']) == len(tt)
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
