"""Taller, paso 2: reparte las pinceladas sobre la mano, la cerilla y el fondo, y lo deja todo en datos/.
   python3 taller/pinceladas.py <pinza.npz>
   Centímetros. La pinza está en el origen y la cerilla sube por el eje Y. Sale de pim-pam/taller/pinceladas.py.
   Las pinceladas van en orden progresivo: las primeras cubren todo separadas y cada una nueva cae en el hueco más grande. `r` es ese hueco."""
import json, multiprocessing, os, sys, numpy as np, numba as nb
from scipy.spatial import cKDTree
AQUI = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)
uni = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
PIEL, MADERA, CABEZA, FONDO = range(4)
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
    a_, b_ = nube(q * .25, 21), nube(q * .8, 33); col = col * (1 + np.where(mat == PIEL, .22, .42)[:, None] * a_[:, None] + b_[:, None] * [.16, .02, -.18])
    r[0] = r[1]; g = giro(q, mat); ta = uni(eje - nor * (eje * nor).sum(1, keepdims=True)); bi = np.cross(nor, ta); ta = uni(ta * np.cos(g)[:, None] + bi * np.sin(g)[:, None]); bi = np.cross(nor, ta)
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
    P, T = m[0], m[2]; c = (P.max(0) + P.min(0)) / 2; R = np.linalg.norm(P - c, axis=1).max(); n = 700; tot = np.zeros(len(s['p'])); lib = tot.copy(); q = s['p'] + s['n'] * .12
    for i in range(lados):
        y = 1 - 2 * (i + .5) / lados; f = i * 2.39996; h = (1 - y * y) ** .5; d = np.array([h * np.cos(f), y, h * np.sin(f)]); a = uni(np.cross(d, [.1, .9, .3])); b = np.cross(d, a); e = n / 2 / R
        z = pinta_z((P - c) @ a * e + n / 2, (P - c) @ b * e + n / 2, (P - c) @ d, T, n); I = np.clip(((q - c) @ a * e + n / 2 + .5).astype(int), 0, n - 1); J = np.clip(((q - c) @ b * e + n / 2 + .5).astype(int), 0, n - 1)
        w = np.maximum(s['n'] @ d, 0); tot += w; lib += w * (z[J, I] < (q - c) @ d + .08)
    return lib / tot
# ---- la mano ----
d = np.load(sys.argv[1]); P, N, T, U = d['P'], d['N'], d['T'], d['U']; W = d['W']; D = np.linalg.norm(P - [0, -1.5, 0], axis=1)
usa = (D < 12.5)[T].all(1); T = T[usa]; v, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3); P, N, U, W, E = P[v], N[v], U[v], W[v], uni(d['E'][v])
# en las yemas y las uñas la pincelada rodea el dedo; en el resto lo recorre
arb = cKDTree(P); punta = W[:, [3, 6, 9, 12, 15]].sum(1); nud = W[:, [2, 5, 8, 11, 14]].sum(1)
def cerca(q, X): e, f = arb.query(q, 3); w = 1 / (e + .01) ** 2; w /= w.sum(1, keepdims=True); return (X[f] * w[..., None]).sum(1)
def una(u): return np.where(u[:, 2] > .2, ((u[:, 0] - .79) / .245) ** 2 + (u[:, 1] / .74) ** 2, 9)
def colmano(q, m=None, c=None):
    u = cerca(q, U); w = cerca(q, np.c_[punta, nud])
    k = np.array([.50, .245, .140]) + np.outer(w[:, 0] * .9 + w[:, 1] * .2, [.10, -.035, -.025]) + np.outer(nube(q * .22, 4), [.05, .035, .03]); e = una(u)
    bor = np.exp(-((e - 1.12) / .16) ** 2); k = k * (1 - .40 * bor[:, None] * [.7, 1, 1]); s = e < 1; lun = np.clip((.66 - u[:, 0]) / .06, 0, 1); pun = np.clip((u[:, 0] - .955) / .03, 0, 1)
    k[s] = np.array([.66, .36, .27]) + (lun[s, None] * .7 + pun[s, None]) * [.12, .17, .15]; return np.clip(k, 0, 1)
mano = (P, N, T, colmano(P), E, np.full(len(P), PIEL))
# ---- la cerilla: el palo, algo menos que cuadrado, y la cabeza ----
a = np.linspace(0, 2 * np.pi, 20, endpoint=False) + np.pi / 20; c, s = np.cos(a), np.sin(a); r = (np.abs(c) ** 7 + np.abs(s) ** 7) ** (-1 / 7); nx = np.stack([np.sign(c) * np.abs(c) ** 4, 0 * a, np.sign(s) * np.abs(s) ** 4], 1); G = .108
def tubo(ys, R, col, mat, lump=0):
    n = len(a); P_, N_ = [], []
    for i, y in enumerate(ys):
        k = R(y); f = r if lump == 0 else 1; h = .01; dr = (R(y + h) - R(y - h)) / 2 / h; q = np.stack([c * f * k, 0 * a + y, s * f * k], 1)
        nn = (nx if lump == 0 else np.stack([c, 0 * a, s], 1)) + [0, -dr if lump else 0, 0]
        if lump: q = q * [1, 1, 1] + uni(nn) * nube(q * 14, 3)[:, None] * lump
        P_.append(q); N_.append(nn)
    k = len(ys); T_ = [t for j in range(k - 1) for i in range(n) for o in [(i + 1) % n] for t in ((j*n+i, j*n+n+o, j*n+o), (j*n+i, j*n+n+i, j*n+n+o))]
    P_ += [np.array([[0, ys[0], 0], [0, ys[-1], 0]])]; N_ += [np.array([[0, -1, 0], [0, 1, 0.]])]; T_ += [t for i in range(n) for o in [(i + 1) % n] for t in ((k*n, i, o), (k*n+1, (k-1)*n+o, (k-1)*n+i))]
    return mal(np.concatenate(P_), np.concatenate(N_), T_, col, [0, 1, 0], mat)
YA, YC, YB = 3.18, 3.40, 3.70   # la cabeza empieza, su centro y su punta
def rc(y): t = np.clip((y - YA) / (YB - YA), 1e-4, 1 - 1e-4); return .185 * (1 - abs(2 * t ** .85 - 1) ** 2.6) ** .5 + .004
palo = tubo(np.linspace(-.85, 3.42, 90), lambda y: G, [.70, .47, .23], MADERA); cab = tubo(YA + (YB - YA) * (.5 - .5 * np.cos(np.linspace(0, np.pi, 26))), rc, [.50, .040, .030], CABEZA, .014); cerilla = junta([palo, cab])
def colcer(q, m, c): return c * (1 + .30 * nube(q * [9, .9, 9], 8))[:, None]
# ---- el fondo: media esfera de pinceladas que rodean la llama ----
VISTA = np.radians(-58); rd = np.array([np.cos(VISTA), 0, -np.sin(VISTA)]); vd = np.array([np.sin(VISTA), .087, np.cos(VISTA)]); P, N, T = esfera(1, 5); ok = (P @ uni(vd) < .30)[T].all(1); T = T[ok]; v, T = np.unique(T, return_inverse=True); T = T.reshape(-1, 3); P = P[v]
OJO0 = np.array([0, 2.9, 0]) + rd * .35 + vd * 17.5; LL = np.array([0, 4.5, 0]) - rd * .62; di_ = uni(LL - OJO0); hz = uni(OJO0 + di_ * (-(OJO0 @ di_) + ((OJO0 @ di_) ** 2 - OJO0 @ OJO0 + 46 ** 2) ** .5)); Q = P * 46
gira_ = np.cross(-P, hz); fondo = (Q, -P, T, [.16, .085, .050], gira_, FONDO); fondo = mal(*fondo)
def colfon(q, m, c):
    # siena junto a la llama; hacia fuera se cuelan azules y verdes apagados, que son los que la hacen arder
    e = np.linalg.norm(uni(q) - hz, axis=1); f = np.clip((e - .10) / .55, 0, 1) * .55 + .45 * (nube(q / 4, 12) > .12 - .25 * np.clip(e, 0, 1)) * np.clip(e / .35, 0, 1); f = np.clip(f, 0, .9)[:, None]
    return (c * (1 - f) + np.array([.045, .075, .105]) * f) * (1 + .55 * nube(q / 9, 2))[:, None]
gir = lambda k, f, s, b=0: (lambda q, m: b + k * nube(q * f, s))
def gmano(q, m):
    # junto a la uña la pincelada la rodea; dentro, va a lo largo
    u = cerca(q, U); e = una(u); x, y = (u[:, 0] - .79) / .245, u[:, 1] / .74; ro = np.arctan2(-x * .6, -y); ro = (ro + np.pi / 2) % np.pi - np.pi / 2
    return np.where(e < .92, .1 * nube(q * 2, 1), np.where(e < 1.45, ro, .5 + .7 * nube(q * .3, 1)))
def pmano(q, m): f = np.linalg.norm(q - [0, -.3, 0], axis=1); e = una(cerca(q, U)); return np.clip(1.9 / (1 + .32 * np.maximum(f - 1.6, 0)), .5, 1.9) * np.where(e < 1.35, 1.35, 1)
obj = {'mano': (mano, lambda: reparte(mano, 15000, pmano, gmano, colmano)), 'cerilla': (cerilla, lambda: reparte(cerilla, 4200, lambda q, m: np.where(m == CABEZA, 1.5, 1), lambda q, m: np.where(m == CABEZA, 2.5 * nube(q * 3, 2), .10 * nube(q * 3, 2)), colcer)),
    'fondo': (fondo, lambda: reparte(fondo, 5200, lambda q, m: 1 / (1 + np.linalg.norm(uni(q) - hz, axis=1) * 1.1), gir(.55, .05, 9), colfon))}
os.makedirs(AQUI + '/../datos', exist_ok=True); ind, blo, pos = {}, [], 0
def echa(a, t):
    global pos
    b = np.ascontiguousarray(a, t).tobytes(); b += b'\0' * (-len(b) % 4); blo.append(b); p = pos; pos += len(b); return p
def hace(k):
    global rng; rng = np.random.default_rng([7, *k.encode()]); s = obj[k][1](); return s, ambiente(s, mano) if k == 'mano' else np.ones(len(s['p']))
with multiprocessing.get_context('fork').Pool(3) as po_: hecho = dict(zip(obj, po_.map(hace, obj, chunksize=1)))
for k, (m, _) in obj.items():
    s, ao = hecho[k]; n = len(s['p']); q = s['p']
    x = np.zeros(n, dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('h', '<f2', 4), ('c', 'u1', 4), ('e', 'u1', 4)])
    # el brochazo más ancho que se admite: fino en yemas y uñas, brocha en la palma
    if k == 'mano': to = np.interp(np.linalg.norm(q - [0, -.3, 0], axis=1), [1.6, 6], [.20, .55]); to = np.where(una(cerca(q, U)) < 1.35, .11, to); s['kt'], s['kb'] = np.maximum(s['kt'], .15), np.maximum(s['kb'], .15)
    elif k == 'cerilla': to = np.where(s['m'] == CABEZA, .055, .045)
    else: to = np.full(n, 1.2)
    x['p'] = q; x['n'][:, :3] = np.round(s['n'] * 127); x['n'][:, 3] = np.round(np.clip(to / 1.27, 0, 1) * 127); x['t'][:, :3] = np.round(s['t'] * 127); x['h'] = np.stack([np.minimum(s['r'], 60), s['f'], s['kt'], s['kb']], 1)
    x['c'][:, :3] = np.round(np.sqrt(s['c']) * 255); x['c'][:, 3] = np.round(ao * 255); mt = s['m'].copy(); mt[(una(cerca(q, U)) < 1) if k == 'mano' else np.zeros(n, bool)] = 4  # las uñas brillan de otra manera
    x['e'] = np.stack([mt, rng.integers(0, 256, n), np.full(n, 255), rng.integers(0, 256, n)], 1)
    P, N, T, C, E, M = m; v = np.zeros(len(P), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('c', 'u1', 4)]); v['p'] = P; v['n'][:, :3] = np.round(N * 127); v['n'][:, 3] = M
    if k == 'mano': C = C * (.35 + .65 * ao[cKDTree(q).query(P)[1]][:, None])
    v['c'][:, :3] = np.round(np.sqrt(np.clip(C, 0, 1)) * 255); v['c'][:, 3] = 255; assert len(P) < 65536
    ind[k] = dict(trazos=[echa(x.view(np.uint8), np.uint8), n], verts=[echa(v.view(np.uint8), np.uint8), len(P)], tris=[echa(T.astype(np.uint16), np.uint16), T.size]); print(k, n, 'vértices', len(P), 'tris', len(T), 'r', s['r'][[1, 50, 500, -1]].round(3), 'fino', s['f'].min().round(3), s['f'].max().round(3), 'ao', ao.mean().round(2))
open(AQUI + '/../datos/cuadro.bin', 'wb').write(b''.join(blo)); json.dump(ind, open(AQUI + '/../datos/cuadro.json', 'w')); print(pos)
