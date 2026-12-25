"""Taller, paso 2: el vuelo de la pelota en el punto elegido de TT4D, ajustado con su física (rozamiento, efecto y botes).
   python3 -I taller/punto.py <carpeta con los .pkl de TT4D> <salida.npz> js/punto.js
   Metros y segundos en el marco de la mesa: x a lo largo, y a lo ancho, z arriba. t = 0 es el golpe del fotograma 133."""
import glob, json, pickle, sys, numpy as np
from scipy.optimize import least_squares
# los .pkl vienen de fuera: solo se dejan pasar matrices y datos sueltos, nada que ejecute código
SI = {('numpy', 'ndarray'), ('numpy', 'dtype'), ('numpy.core.multiarray', '_reconstruct'), ('numpy._core.multiarray', '_reconstruct'), ('numpy.core.multiarray', 'scalar'), ('numpy._core.multiarray', 'scalar'), ('numpy.core.numeric', '_frombuffer'), ('numpy._core.numeric', '_frombuffer'), ('_codecs', 'encode')}
class Caja:
    def __setstate__(s, d): s.__dict__.update(d if isinstance(d, dict) else {'_': d})
class Lector(pickle.Unpickler):
    def find_class(s, m, n):
        if (m, n) in SI or (m == 'copyreg' and n == '_reconstructor'): return super().find_class(m, n)
        if m == 'builtins' and n in ('object', 'slice', 'set', 'range'): return __import__('builtins').__dict__[n]
        if m.startswith('ttg.'): return type(n, (Caja,), {})
        raise pickle.UnpicklingError(f'no permitido: {m}.{n}')
def abre(d): return Lector(open(glob.glob(d + '/**/32iAEvEyTmw_296410_297020*.pkl', recursive=True)[0], 'rb')).load().__dict__
KD, KM, M, G, R = 3.8e-4, 4.86e-6, 2.7e-3, 9.81, .02
# nudos: (fotograma aproximado, h golpe / m bote en la mesa / s bote en el suelo)
NUD = [(88, 'h'), (96, 'm'), (101, 'h'), (107, 'm'), (114, 'h'), (124.4, 'm'), (133.2, 'h'), (139.4, 'm')]
def acel(v, w): return np.array([0, 0, -G]) + (-KD * np.linalg.norm(v) * v + KM * np.cross(w, v)) / M
def vuela(p, v, w, T, n=24):
    h = T / n; P = [p]; v0 = v
    for _ in range(n):
        a = acel(v, w); vm = v + a * h / 2; b = acel(vm, w); p = p + vm * h; v = v + b * h; P.append(p)
    return np.array(P), v
if __name__ == '__main__':
    o = abre(sys.argv[1]); b, sp = o['ball_3d'], o['spin_3d'] * 2 * np.pi; n = len(NUD); fin = 147.4
    lim = [f for f, _ in NUD] + [fin]
    W = [np.nanmedian(sp[int(np.ceil(a + .6)):int(np.floor(c - .4)) + 1], 0) for a, c in zip(lim, lim[1:])]
    for i in (2, 3, 6, 7): W[i] = W[i] * [-1, -1, 1]  # el efecto viene visto desde quien golpea; estos los da el de la derecha
    def vuelos(x):
        t = np.r_[x[:n], fin]; return t, [(x[n + 6 * i:n + 6 * i + 3], x[n + 6 * i + 3:n + 6 * i + 6]) for i in range(n)]
    def resto(x):
        t, V = vuelos(x); r = [np.where([k == 'h' for _, k in NUD], 3, .6) * (x[:n] - lim[:n])]
        for i, (p, v) in enumerate(V):
            T = (t[i + 1] - t[i]) / 30; P, vf = vuela(p, v, W[i], T); f = np.arange(np.ceil(t[i] + .5), np.floor(t[i + 1] - .5) + 1).astype(int); u = (f - t[i]) / (t[i + 1] - t[i]) * 24
            q = np.stack([np.interp(u, range(25), P[:, k]) for k in range(3)], 1); d = (q - b[f]) / .05; c = np.where((f < 98) | (f == 117), .15, 1)[:, None]; r.append((c * d / np.sqrt(1 + (d ** 2).sum(1, keepdims=True) / 9) ** .5).ravel())
            if i + 1 < n: r.append((P[-1] - V[i + 1][0]) * 300)
            if NUD[i][1] == 'm':
                r.append([(p[2] - .76 - R) * 300])
        return np.concatenate(r)
    x = np.r_[lim[:n], np.concatenate([np.r_[b[int(round(f))], (b[int(min(147, g)) - 1] - b[int(round(f)) + 1]) / (int(min(147, g)) - 2 - int(round(f))) * 33 + [0, 0, 1.5]] for (f, _), g in zip(NUD, lim[1:])])]
    s = least_squares(resto, x, max_nfev=60); t, V = vuelos(s.x); th = t[6]; np.set_printoptions(precision=2, suppress=True)
    print('coste', s.cost.round(1)); S = []
    for i, (p, v) in enumerate(V):
        T = (t[i + 1] - t[i]) / 30; P, vf = vuela(p, v, W[i], T); S.append((p, v, W[i], T)); f = np.arange(np.ceil(t[i] + .5), np.floor(t[i + 1] - .5) + 1).astype(int); q = np.stack([np.interp((f - t[i]) / (t[i + 1] - t[i]) * 24, range(25), P[:, k]) for k in range(3)], 1)
        print(NUD[i], 'f', t[i].round(2), 't', ((t[i] - th) / 30).round(3), 'p', p, 'v', v, np.linalg.norm(v).round(1), '-> v', vf, np.linalg.norm(vf).round(1), 'vueltas/s', (np.linalg.norm(W[i]) / 2 / np.pi).round(), W[i] / 2 / np.pi, 'error cm', (100 * np.median(np.linalg.norm(q - b[f], axis=1))).round(1))
    # al marco del golpe: decímetros, y arriba, el contacto en el origen y la pelota saliendo hacia -X
    c = V[6][0]; giro = np.mean([np.arctan2(*S[5][1][1::-1]), np.arctan2(*-V[6][1][1::-1])]); a = lambda q: (np.stack([np.cos(giro) * q[..., 0] + np.sin(giro) * q[..., 1], q[..., 2], np.sin(giro) * q[..., 0] - np.cos(giro) * q[..., 1]], -1))
    l = [{'t': round((t[i] - th) / 30, 5), 'tipo': NUD[i][1], 'p': (a(V[i][0] - c) * 10).round(3).tolist(), 'v': (a(V[i][1]) * 10).round(2).tolist(), 'w': (a(W[i])).round(1).tolist()} for i in range(1, n)]
    m = {'giro': round(float(giro), 5), 'y': round((.76 - c[2]) * 10, 3), 'suelo': round(-c[2] * 10, 3), 'x': [round((k - c[0]) * 10, 3) for k in (-1.37, 1.37)], 'z': [round((c[1] - k) * 10, 3) for k in (.7625, -.7625)]}
    open(sys.argv[3], 'w').write('/* Lo hace taller/punto.py a partir de TT4D (CC BY-NC-SA 4.0). NUDOS: de dónde sale la pelota tras cada golpe (h) y cada bote (m): sitio, velocidad y giro en rad/s.\n   MESA: en decímetros y girada respecto al golpe */\nexport const NUDOS = ' + json.dumps(l) + ';\nexport const MESA = ' + json.dumps(m) + ';\n'); print(m)
    np.savez(sys.argv[2], giro=giro, c=c, t=(t[:n] - th) / 30, tipo=[k for _, k in NUD], p=np.array([q[0] for q in V]), v=np.array([q[1] for q in V]), w=np.array(W), th=th)
