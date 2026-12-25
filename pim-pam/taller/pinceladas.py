"""Taller, paso 3: reparte las pinceladas sobre cada superficie y lo deja todo en datos/.
   python3 taller/pinceladas.py <mano.npz>
   Unidades: decímetros. y hacia arriba. La pelota y la pala se encuentran en el origen; la mesa queda hacia -X.
   Las pinceladas van en orden progresivo: las primeras cubren todo separadas y cada una nueva cae en el hueco más grande. `r` es ese hueco.
   Con eso js/pintor.js elige el tamaño del brochazo en cada momento sin que nada salte."""
import json, os, sys, numpy as np, numba as nb
from scipy.spatial import cKDTree
AQUI = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)
uni = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
PIEL, ROJA, NEGRA, MADERA, PELOTA, MESA, SUELO, MURO, FOCO, RED, LAMINA, PICO, ESPONJA, CHAPA, CASCARA = range(15)
# el brochazo más ancho que admite cada materia, en dm (tope 0.5)
TOPE = np.array([.12, .075, .075, .028, .026, .5, .5, .5, .2, .2, .0042, .0036, .0058, .011, .0045])
# ---- ruido suave en 3D ----
def ruido(p, s=0):
    p = np.asarray(p, float) + s * 17.3; i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f)
    def h(a): q = (a[..., 0] * 374761393 + a[..., 1] * 668265263 + a[..., 2] * 1440662683) & 0xffffffff; q = ((q ^ (q >> 13)) * 1274126177) & 0xffffffff; return ((q ^ (q >> 16)) & 0xffffff) / 0xffffff
    t = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): t = t + h(i + [a, b, c]) * np.where(a, f[..., 0], 1 - f[..., 0]) * np.where(b, f[..., 1], 1 - f[..., 1]) * np.where(c, f[..., 2], 1 - f[..., 2])
    return t * 2 - 1
nube = lambda p, s=0: ruido(p, s) * .6 + ruido(np.asarray(p) * 2.1, s + 3) * .3 + ruido(np.asarray(p) * 4.3, s + 7) * .1
# ---- mallas: cada una es (P, N, T, color, eje, materia) por vértice ----
def junta(ms):
    k, r = 0, []
    for m in ms: r.append((m[0], m[1], m[2] + k, m[3], m[4], m[5])); k += len(m[0])
    return [np.concatenate(q) for q in zip(*r)]
def mal(P, N, T, col, eje, mat): P = np.asarray(P, float); n = len(P); return (P, uni(np.broadcast_to(np.asarray(N, float), (n, 3)).copy()), np.asarray(T, int), np.broadcast_to(np.asarray(col, float), (n, 3)).copy(), uni(np.broadcast_to(np.asarray(eje, float), (n, 3)).copy()), np.full(n, mat))
def tapa(C, z, nz, col, eje, mat, anillos=8, c=None, po=1):
    """cara plana de contorno C (convexo respecto a su centro)"""
    n = len(C); c = C.mean(0) if c is None else np.array(c); P = [[*c, z]]; T = []
    for a in range(1, anillos + 1): P += [[*(c + (q - c) * (a / anillos) ** po), z] for q in C]
    for i in range(n): j = (i + 1) % n; T.append((0, 1 + i, 1 + j))
    for a in range(anillos - 1):
        for i in range(n): j = (i + 1) % n; k = 1 + a * n; T += [(k + i, k + n + i, k + n + j), (k + i, k + n + j, k + j)]
    return mal(P, [0, 0, nz], T, col, eje, mat)
def canto(C, z0, z1, col, mat):
    n = len(C); d = np.roll(C, -1, 0) - np.roll(C, 1, 0); N = np.stack([d[:, 1], -d[:, 0], 0 * d[:, 0]], 1); P = np.concatenate([np.c_[C, np.full(n, z0)], np.c_[C, np.full(n, z1)]])
    T = [t for i in range(n) for j in [(i + 1) % n] for t in ((i, j, n + j), (i, n + j, n + i))]; return mal(P, np.concatenate([N, N]), T, col, np.concatenate([np.c_[d, 0 * d[:, 0]]] * 2), mat)
# la pala
th = np.linspace(-np.pi / 2, 1.5 * np.pi, 120, endpoint=False); ov = np.stack([.75 * np.cos(th), .785 * np.sin(th)], 1)
goma = ov.copy(); goma[:, 1] = np.maximum(goma[:, 1], -.655)
hoja = ov * 1.006; b = hoja[:, 1] < -.5; hoja[b, 0] = np.sign(hoja[b, 0] + 1e-9) * np.maximum(np.abs(hoja[b, 0]), .15 + .35 * np.clip((hoja[b, 1] + .80) / .3, 0, 1) ** 2)
ROJO, NEGRO, CLARA, OSCURA = [.72, .070, .040], [.050, .045, .050], [.74, .50, .27], [.42, .20, .085]
# donde pega la pelota: ahí la malla y las pinceladas son más finas (CL en js/golpe.js)
PEGA = np.array([-.15, .055])
pala = [tapa(goma, .072, 1, ROJO, [.8, .6, 0], ROJA, 30, PEGA, 1.7), tapa(goma, -.072, -1, NEGRO, [.8, -.6, 0], NEGRA), canto(goma, .034, .072, [.80, .45, .25], MADERA), canto(goma, -.072, -.034, [.55, .42, .30], MADERA), canto(hoja, -.034, .034, CLARA, MADERA), tapa(hoja, .034, 1, CLARA, [0, 1, 0], MADERA), tapa(hoja, -.034, -1, CLARA, [0, 1, 0], MADERA)]
a = np.linspace(0, 2 * np.pi, 40, endpoint=False); ys = np.r_[np.linspace(-.60, -1.72, 22), -1.75, -1.765]
def aro(y): f = 1 + .22 * np.clip((-y - 1.35) / .4, 0, 1) ** 1.5; e = [1, 1, .8][int((y < -1.74) + (y < -1.76))]; c, s = np.cos(a), np.sin(a); r = (np.abs(c) ** 4 + np.abs(s) ** 4) ** -.25; ap = np.clip((-y - .55) / .18, .25, 1); return np.stack([.145 * f * e * r * c, 0 * a + y, .112 * (.5 * f + .5) * e * r * s * ap], 1), np.stack([np.sign(c) * np.abs(c) ** 3 / .145, 0 * a, np.sign(s) * np.abs(s) ** 3 / .112], 1)
P, N = map(np.concatenate, zip(*[aro(y) for y in ys])); n = len(a); T = [t for k in range(len(ys) - 1) for i in range(n) for j in [(i + 1) % n] for t in ((k*n+i, k*n+j, k*n+n+j), (k*n+i, k*n+n+j, k*n+n+i))]
col = np.where((np.abs(np.abs(P[:, 2:3]) - .055) < .018) & (np.abs(P[:, :1]) > .08), OSCURA, CLARA); col = np.where(np.abs(P[:, :1]) < .05, [.30, .11, .05], col)
pala += [mal(P, N, T, col, [0, 1, 0], MADERA), mal(np.r_[P[-n:], [[0, -1.765, 0]]], [0, -1, 0], [(n, (i + 1) % n, i) for i in range(n)], [.60, .38, .19], [1, 0, 0], MADERA)]
# la mano
d = np.load(sys.argv[1]); W, Pm = d['W'], d['P']; punta = W[:, [3, 6, 9, 12, 15]].sum(1); nud = W[:, 1:16].sum(1)
c = np.array([.53, .270, .155]) + np.outer(punta * .8 + nud * .25, [.09, -.045, -.035]) + np.outer(nube(Pm * 1.7), [.05, .035, .03]); c = np.clip(c, 0, 1)
mano = (Pm, d['N'], d['T'], c, uni(d['E']), np.full(len(Pm), PIEL)); brazo = junta(pala + [mano])
hombro, codo = d['hombro'], d['codo']
# la pelota, con su marca: una banda y un punto para leer el giro
def esfera(R, k):
    f = (1 + 5 ** .5) / 2; v = [(-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1)]
    t = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    v = [np.array(q) / np.linalg.norm(q) for q in v]
    for _ in range(k):
        m = {}; w = []
        def me(a, b):
            q = (min(a, b), max(a, b))
            if q not in m: m[q] = len(v); s = v[a] + v[b]; v.append(s / np.linalg.norm(s))
            return m[q]
        for a, b, c in t: x, y, z = me(a, b), me(b, c), me(c, a); w += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        t = w
    v = np.array(v); return v * R, v, np.array(t)
P, N, T = esfera(.2, 4); pelota = mal(P, N, T, [.90, .86, .76], np.cross(N, [.3, .2, 1]), PELOTA)
def colpelota(q):
    n = uni(q); u = uni(np.array([.25, 1, .15])); banda = np.abs(n @ u + .02) < .15; p = uni(np.array([1, .2, -.1]) - u * (np.array([1, .2, -.1]) @ u)); punto = (n @ uni(u * .75 + p * .6)) > .955
    return np.where((banda | punto)[:, None], [.035, .10, .30], [.90, .86, .76])
# lo quieto: mesa, red, suelo, pabellón y lámpara
def plano(o, a, b, na, nb_, N, col, eje, mat):
    o, a, b = map(np.array, (o, a, b)); P = [o + a * i / na + b * j / nb_ for i in range(na + 1) for j in range(nb_ + 1)]; w = nb_ + 1
    return mal(P, N, [t for i in range(na) for j in range(nb_) for k in [i * w + j] for t in ((k, k + 1, k + w + 1), (k, k + w + 1, k + w))], col, eje, mat)
MESA_ = json.loads(open(AQUI + '/../js/punto.js').read().split('MESA = ')[1].rstrip().rstrip(';'))  # la mesa del punto, girada respecto al golpe
YM, (X1, X0), (Z0, Z1) = MESA_['y'], MESA_['x'], MESA_['z']; XR = (X0 + X1) / 2; cg, sg = np.cos(MESA_['giro']), np.sin(MESA_['giro'])
GIRA = np.array([[cg, 0, sg], [0, 1, 0], [-sg, 0, cg]]); recto = lambda q: q @ GIRA.T; gira = lambda m: (m[0] @ GIRA, m[1] @ GIRA, m[2], m[3], np.asarray(m[4]) @ GIRA, m[5])
VERDE = [.016, .078, .105]; BLANCO = [.80, .77, .68]
FO = np.array([-10.5, 13.5, 1.5])
P, N, T = esfera(1, 4); q = P[:, 1] > -.35
mesa = [plano([X1, YM, Z0], [X0 - X1, 0, 0], [0, 0, Z1 - Z0], 60, 34, [0, 1, 0], VERDE, [1, 0, .15], MESA), plano([X0, YM - .3, Z0], [0, .3, 0], [0, 0, Z1 - Z0], 1, 34, [1, 0, 0], VERDE, [0, 0, 1], MESA), plano([X1, YM - .3, Z1], [X0 - X1, 0, 0], [0, .3, 0], 60, 1, [0, 0, 1], VERDE, [1, 0, 0], MESA), plano([X1, YM - .3, Z0], [X0 - X1, 0, 0], [0, .3, 0], 60, 1, [0, 0, -1], VERDE, [1, 0, 0], MESA)]
zm = (Z0 + Z1) / 2; AL = .012; LX, LZ = X0 - X1, Z1 - Z0
raya = [plano([X1, YM + AL, z], [LX, 0, 0], [0, 0, .2], 60, 1, [0, 1, 0], BLANCO, [1, 0, 0], MESA) for z in (Z0, Z1 - .2)] + [plano([x, YM + AL, Z0], [.2, 0, 0], [0, 0, LZ], 1, 34, [0, 1, 0], BLANCO, [0, 0, 1], MESA) for x in (X1, X0 - .2)] + [plano([X1, YM + AL, zm - .04], [LX, 0, 0], [0, 0, .08], 60, 1, [0, 1, 0], BLANCO, [1, 0, 0], MESA)]
red = [plano([XR, YM + 1.36, Z0 - 1.5], [0, .17, 0], [0, 0, LZ + 3], 1, 40, [1, 0, 0], BLANCO, [0, 0, 1], RED), plano([XR, YM, Z0 - 1.5], [0, 1.52, 0], [0, 0, Z1 - Z0 + 3], 6, 40, [1, 0, 0], [.035, .05, .045], [0, .3, 1], RED)]
suelo = [plano([-75, MESA_['suelo'], -60], [120, 0, 0], [0, 0, 120], 40, 40, [0, 1, 0], [.40, .115, .055], [1, 0, .4], SUELO)]
muro = [mal(P * [62, 48, 62] + [-14, -10, 0], -N, T, [.20, .125, .070], uni(np.cross(N, uni(FO - P * 60))), MURO)]
# lámpara: pantalla cónica y disco encendido
a = np.linspace(0, 2 * np.pi, 48, endpoint=False); ce = np.stack([np.cos(a), 0 * a, np.sin(a)], 1); n = 48
co = mal(np.r_[ce * 2.3 + FO, ce * .5 + FO + [0, 1.5, 0]], np.r_[ce + [0, 1.2, 0], ce + [0, 1.2, 0]], [t for i in range(n) for j in [(i + 1) % n] for t in ((i, n + j, j), (i, n + i, n + j))], [.05, .10, .08], np.r_[np.cross(ce, [0, 1, 0])] .repeat(1, 0).tolist() * 2, RED)
di = mal(np.r_[ce * 2.2 + FO + [0, .06, 0], [FO + [0, .06, 0]]], [0, -1, 0], [(n, i, (i + 1) % n) for i in range(n)], [1, .86, .55], np.r_[np.cross(ce, [0, 1, 0]), [[1, 0, 0]]], FOCO)
def esraya(col): return col.min(1) > .5
def colquieto(q, mat, col):
    c = col.copy()
    s = mat == MURO; c[s] *= (1 + .55 * nube(q[s] / 14, 2))[:, None]; s = mat == SUELO; c[s] *= (1 + .35 * nube(q[s] / 7, 5))[:, None]; return c
# ---- repartir ----
@nb.njit(fastmath=True, cache=True)
def lejos(P, w, n):
    m = len(P); d = np.full(m, 1e9); o = np.zeros(n, np.int64); r = np.zeros(n); k = 0
    for i in range(n):
        o[i] = k; r[i] = d[k] / w[k]; b = -1.; q = P[k]; s = 0
        for j in range(m):
            e = ((P[j, 0]-q[0])**2 + (P[j, 1]-q[1])**2 + (P[j, 2]-q[2])**2) ** .5 * w[j]
            if e < d[j]: d[j] = e
            if d[j] > b: b = d[j]; s = j
        k = s
    return o, r, b
def reparte(m, n, peso, giro, pinta=None):
    P, N, T, C, E, M = m; t = P[T]; ar = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; w = peso(t.mean(1), M[T[:, 0]]); pr = ar * w * w; pr /= pr.sum(); c = n * 9
    k = rng.choice(len(T), c, p=pr); a, b = rng.random((2, c)); f = a + b > 1; a[f], b[f] = 1 - a[f], 1 - b[f]; bar = np.stack([1 - a - b, a, b], 1)[:, :, None]
    q = (P[T[k]] * bar).sum(1); w = peso(q, M[T[k, 0]]); o, r, fin = lejos(q, w, n); k, bar, q, w = k[o], bar[o], q[o], w[o]; mat = M[T[k, 0]]
    nor = uni((N[T[k]] * bar).sum(1)); eje = (E[T[k]] * bar).sum(1); col = (C[T[k]] * bar).sum(1)
    if pinta: col = pinta(q, mat, col)
    # nada es de un solo color: manchas anchas, más cálidas o más frías
    a_, b_ = nube(q * .9 * min(1, 6 / np.ptp(P, 0).max() ** .5), 21), nube(q * 2.3 * min(1, 6 / np.ptp(P, 0).max() ** .5), 33); vivo = np.isin(mat, [ROJA, NEGRA, MADERA, PIEL, MESA, SUELO, MURO])[:, None]
    col = col * np.where(vivo, 1 + .42 * a_[:, None] + b_[:, None] * [.22, .02, -.25], 1)
    # junto al borde de la goma se perfila
    k_b = np.linalg.norm(q[:, :2] / [.75, .785], axis=1); bor = np.isin(mat, [ROJA, NEGRA]) * np.clip((k_b - .72) / .18, 0, 1); eje = eje * (1 - bor[:, None]) + bor[:, None] * np.stack([-q[:, 1], q[:, 0], 0 * k_b], 1) * 1.3
    r[0] = r[1]; g = giro(q, mat) * (1 - bor); ta = uni(eje - nor * (eje * nor).sum(1, keepdims=True)); bi = np.cross(nor, ta); ta = uni(ta * np.cos(g)[:, None] + bi * np.sin(g)[:, None]); bi = np.cross(nor, ta)
    # curvatura a lo largo y a lo ancho, para que la pincelada abrace la forma
    R = cKDTree(P); dd, v = R.query(q, 10); dp = P[v] - q[:, None]; dn = N[v] - nor[:, None]; bien = ((N[v] * nor[:, None]).sum(-1) > .3)[..., None]
    k_ = lambda e: ((dn * e[:, None]).sum(-1, keepdims=True) * (dp * e[:, None]).sum(-1, keepdims=True) * bien).sum((1, 2)) / (((dp * e[:, None]).sum(-1, keepdims=True) ** 2 * bien).sum((1, 2)) + 1e-5)
    return dict(p=q, n=nor, t=ta, c=np.clip(col, 0, 1), m=mat, r=r, f=fin / w * np.ones(n), kt=k_(ta), kb=k_(bi))
# ---- luz ambiente que llega a cada pincelada: se mira desde 96 lados ----
@nb.njit(cache=True)
def pinta_z(X, Y, Z, T, n):
    b = np.full((n, n), -1e9, np.float32)
    for t in T:
        x, y, z = X[t], Y[t], Z[t]; a = (x[1]-x[0])*(y[2]-y[0]) - (x[2]-x[0])*(y[1]-y[0])
        if abs(a) < 1e-9: continue
        for j in range(max(0, int(y.min())), min(n - 1, int(y.max()) + 1) + 1):
            for i in range(max(0, int(x.min())), min(n - 1, int(x.max()) + 1) + 1):
                u = ((i-x[0])*(y[2]-y[0]) - (x[2]-x[0])*(j-y[0])) / a; v = ((x[1]-x[0])*(j-y[0]) - (i-x[0])*(y[1]-y[0])) / a
                if u >= -.01 and v >= -.01 and u + v <= 1.01:
                    h = z[0] + u*(z[1]-z[0]) + v*(z[2]-z[0])
                    if h > b[j, i]: b[j, i] = h
    return b
def ambiente(s, m, lados=96):
    P, T = m[0], m[2]; c = (P.max(0) + P.min(0)) / 2; R = np.linalg.norm(P - c, axis=1).max(); n = 700; tot = np.zeros(len(s['p'])); lib = tot.copy(); q = s['p'] + s['n'] * .03
    for i in range(lados):
        y = 1 - 2 * (i + .5) / lados; f = i * 2.39996; h = (1 - y * y) ** .5; d = np.array([h * np.cos(f), y, h * np.sin(f)]); a = uni(np.cross(d, [.1, .9, .3])); b = np.cross(d, a); e = n / 2 / R
        z = pinta_z((P - c) @ a * e + n / 2, (P - c) @ b * e + n / 2, (P - c) @ d, T, n); I = np.clip(((q - c) @ a * e + n / 2 + .5).astype(int), 0, n - 1); J = np.clip(((q - c) @ b * e + n / 2 + .5).astype(int), 0, n - 1)
        w = np.maximum(s['n'] @ d, 0); tot += w; lib += w * (z[J, I] < (q - c) @ d + .02)
    return lib / tot
gir = lambda k, f, s, b=0: (lambda q, m: b + k * nube(q * f, s))
def gbrazo(q, m): return np.where(m == PIEL, .55 + .9 * nube(q * 1.1, 1), np.where(m == ROJA, 1.6 * nube(q * .9, 4), np.where(m == NEGRA, 1.6 * nube(q * .9, 6), .12 * nube(q * 3, 2))))
def pbrazo(q, m): return np.where(m == ROJA, 1.25 + 3.4 * np.exp(-(np.linalg.norm(q[:, :2] - PEGA, axis=1) / .24) ** 2), np.where(m == PIEL, np.clip(1.5 / (1 + .9 * np.maximum(np.linalg.norm(q - [.2, -1.1, 0], axis=1) - 1.1, 0)), .42, 1.5), 1.25))
obj = {'brazo': (brazo, reparte(brazo, 23000, pbrazo, gbrazo)), 'pelota': (pelota, reparte(pelota, 6500, lambda q, m: np.ones(len(q)), gir(1.3, 4, 3), lambda q, m, c: colpelota(q)))}
qu = junta([gira(m) for m in mesa + raya + red] + [co, di]); cla = esraya(qu[3]); enraya = lambda q: (np.abs(q[:, 1] - YM - AL) < .004) | ((np.abs(recto(q)[:, 0] - XR) < .001) & (q[:, 1] > YM + 1.355))
obj['quieto'] = (qu, reparte(qu, 14000, lambda q, m: (1 / (1 + np.linalg.norm(q - [-7, -2.8, 0], axis=1) / 6) + .25 * (m == FOCO)) * np.where(enraya(q), 2.6, 1), lambda q, m: np.where(enraya(q), .05, .5) * nube(q * .35, 2)))
sa = junta(suelo + muro); obj['sala'] = (sa, reparte(sa, 7000, lambda q, m: 1 / (1 + np.linalg.norm(q - [-7, -8, 0], axis=1) / 18), gir(1.1, .06, 9), colquieto))
# el corte de la goma: capas en (a lo largo, 0, hondura). js/pintor.js lo coloca, lo dobla y lo recorta con la forma de la hoja
AMAR = [.80, .42, .07]; cap = lambda z0, z1, col, eje, mat, nz=2: plano([-.8, 0, z0], [1.6, 0, 0], [0, 0, z1 - z0], 200, nz, [0, -1, 0], col, eje, mat)
capas = [cap(-.008, 0, [.62, .040, .028], [1, 0, 0], LAMINA), cap(-.017, -.008, [.055, .008, .008], [1, 0, 0], LAMINA, 1), cap(-.038, -.017, AMAR, [1, 0, .2], ESPONJA, 5)]
capas += [plano([x - .0072, -.0004, -.017], [.0144, 0, 0], [0, 0, .0095], 3, 3, [0, -1, 0], [.66, .050, .032], [0, 0, 1], PICO) for x in np.arange(-.79, .8, .0225)]
capas += [cap(a, b, c, [1, 0, 0], CHAPA) for a, b, c in ((-.049, -.038, [.60, .37, .17]), (-.060, -.049, [.36, .19, .08]), (-.084, -.060, [.68, .46, .24]), (-.095, -.084, [.36, .19, .08]), (-.106, -.095, [.60, .37, .17]))]
capas += [cap(-.127, -.106, [.30, .33, .36], [1, 0, .2], ESPONJA), cap(-.144, -.127, [.022, .020, .026], [1, 0, 0], LAMINA)]
a = np.linspace(0, 2 * np.pi, 160, endpoint=False); ca, sa_ = np.cos(a), np.sin(a); n = 160  # la cáscara de la pelota, abierta (y = 1 la distingue)
capas += [mal(np.r_[np.c_[ca * .2, 0 * a + 1, sa_ * .2], np.c_[ca * .1945, 0 * a + 1, sa_ * .1945]], [0, -1, 0], [t for i in range(n) for j in [(i + 1) % n] for t in ((i, j, n + j), (i, n + j, n + i))], [.95, .88, .70], np.tile(np.c_[-sa_, 0 * a, ca], (2, 1)), CASCARA)]
capas = junta(capas); espic = lambda q: np.abs(q[:, 1] + .0004) < 1e-5
def colcorte(q, m, c):
    c = c.copy(); x = (q[:, 0] + .79 + .01125) % .0225 - .01125; p = m == PICO; c[p] *= (1.25 - .55 * (x[p] / .0072 + .35) ** 2)[:, None]
    e = m == ESPONJA; c[e] *= np.where(ruido(q[e] * [210, 1, 240], 3) > .30, .42, 1.06)[:, None]; return c
obj['corte'] = (capas, reparte(capas, 16000, lambda q, m: np.where(q[:, 1] > .5, .75, np.where(q[:, 2] > -.0385, 1, .42) * (.16 + np.exp(-((q[:, 0] + .08) / .27) ** 2)) * np.where(espic(q), 1.6, 1)), lambda q, m: np.where(m == CASCARA, .04, np.where(m == ESPONJA, 1.2, .10)) * nube(q * 30, 4), colcorte))
os.makedirs(AQUI + '/../datos', exist_ok=True); ind, blo, pos = {}, [], 0
def echa(a, t):
    global pos
    b = np.ascontiguousarray(a, t).tobytes(); b += b'\0' * (-len(b) % 4); blo.append(b); p = pos; pos += len(b); return p
for k, (m, s) in obj.items():
    ao = ambiente(s, m) if k == 'brazo' else np.ones(len(s['p'])); n = len(s['p'])
    if k == 'brazo':
        # el brazo se deshace en pintura suelta hacia el hombro
        l = np.linalg.norm(s['p'] - codo, axis=1); al = ((s['p'] - codo) @ uni(hombro - codo)); AM = ((Pm - codo) @ uni(hombro - codo)).max(); pres = np.where(s['m'] == PIEL, np.clip(1.25 - 1.25 * al / AM, 0, 1), 1); amb0 = ao
    else: pres = np.ones(n)
    x = np.zeros(n, dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('h', '<f2', 4), ('c', 'u1', 4), ('e', 'u1', 4)])
    x['p'] = s['p']; x['n'][:, :3] = np.round(s['n'] * 127); q = s['p']; to = TOPE[s['m']].copy()
    if k == 'brazo': de = cKDTree(Pm).query(q)[1]; f_ = np.clip(W[de, 1:16].sum(1) * 1.3, 0, 1); ma = np.clip(1.6 - np.linalg.norm(q - [.35, -1.1, -.1], axis=1), 0, 1); to = np.where(s['m'] == PIEL, .20 - .135 * ma - .022 * f_ * ma, to)
    if k == 'quieto':
        ql = recto(q); bo = np.minimum.reduce([ql[:, 0] - X1, X0 - ql[:, 0], ql[:, 2] - Z0, Z1 - ql[:, 2]]); to = np.where(enraya(q), .09, np.where(s['m'] == MESA, np.clip(.07 + bo * .28, .07, .5), to))
    x['n'][:, 3] = np.round(np.clip(to / .508, 0, 1) * 127)
    x['t'][:, :3] = np.round(s['t'] * 127); x['h'] = np.stack([np.minimum(s['r'], 60), s['f'], s['kt'], s['kb']], 1)
    x['c'][:, :3] = np.round(np.sqrt(s['c']) * 255); x['c'][:, 3] = np.round(ao * 255); x['e'] = np.stack([s['m'], rng.integers(0, 256, n), np.round(pres * 255), rng.integers(0, 256, n)], 1)
    # la capa de debajo: posición, normal y color por vértice
    P, N, T, C, E, M = m; v = np.zeros(len(P), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4)]); v['p'] = P; v['n'][:, :3] = np.round(N * 127); v['n'][:, 3] = M
    if k == 'sala': C = colquieto(P, M, C)
    if k == 'pelota': C = colpelota(P)
    if k == 'corte': C = colcorte(P, M, C)
    pv = np.ones(len(P));
    if k == 'brazo': pv = np.where(M == PIEL, np.clip(1.25 - 1.25 * ((P - codo) @ uni(hombro - codo)) / AM, 0, 1), 1); _, ve = cKDTree(s['p']).query(P); ao_v = ao[ve]; C = C * (.35 + .65 * ao_v[:, None])
    v['c'][:, :3] = np.round(np.sqrt(np.clip(C, 0, 1)) * 255); v['c'][:, 3] = np.round(pv * 255)
    ind[k] = dict(trazos=[echa(x.view(np.uint8), np.uint8), n], verts=[echa(v.view(np.uint8), np.uint8), len(P)], tris=[echa(T.astype(np.uint16) if len(P) < 65536 else T, np.uint16), T.size]); print(k, n, 'vértices', len(P), 'tris', len(T), 'r', s['r'][[1, 50, 500, -1]].round(3), 'fino', s['f'].min().round(3), s['f'].max().round(3), 'ao', ao.min().round(2), ao.mean().round(2))
ind['foco'] = FO.tolist(); ind['hombro'] = hombro.tolist(); ind['codo'] = codo.tolist()
open(AQUI + '/../datos/cuadro.bin', 'wb').write(b''.join(blo)); json.dump(ind, open(AQUI + '/../datos/cuadro.json', 'w')); print(pos)
