"""Taller: calcula cómo se mueve quien pega un topspin. Lo usa taller/jugadores.py; necesita jax.
   Busca, entre todos los movimientos posibles, el más suave que cumple: la pala pasa por la pelota con su inclinación y su velocidad, los pies
   pisan sin resbalar, el cuerpo pasa por las posturas medidas en jugadores de verdad, el hombro acompaña al brazo y la cabeza mira la pelota.
   Decímetros, segundos y radianes, en el marco del golpe."""
import json
import os
import sys
import time
import jax
import jax.numpy as jn
import numpy as np
from scipy.interpolate import BSpline, CubicSpline
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.spatial.transform import Rotation as Rot
jax.config.update('jax_enable_x64', True)
g2r = np.pi / 180


def ex(w):  # rotvec -> matriz
    t2 = (w * w).sum(-1) + 1e-12; t = jn.sqrt(t2); a = jn.sin(t) / t; b = (1 - jn.cos(t)) / t2; x, y, z = w[..., 0], w[..., 1], w[..., 2]; o = jn.zeros_like(x)
    K = jn.stack([jn.stack([o, -z, y], -1), jn.stack([z, o, -x], -1), jn.stack([-y, x, o], -1)], -2); return jn.eye(3) + a[..., None, None] * K + b[..., None, None] * (K @ K)


un = lambda v: v / jn.sqrt((v * v).sum(-1, keepdims=True) + 1e-12)
NOM = ['cadera', 'musloI', 'musloD', 'lumbar', 'piernaI', 'piernaD', 'dorsal', 'pieI', 'pieD', 'pecho', 'dedosI', 'dedosD', 'cuello', 'claviI', 'claviD', 'cabeza', 'brazoI', 'brazoD', 'anteI', 'anteD', 'manoI', 'manoD', 'giroI', 'giroD']
ix = NOM.index
# grados de libertad: nombre, cuántos, y lo que cuesta acelerarlo (rad/s2)
DOF = [('raiz', 3, 0), ('caderaR', 3, 1.2), ('lumbar', 3, 1), ('dorsal', 3, 1), ('pecho', 3, 1), ('cuello', 3, .7), ('cabeza', 3, .7), ('claviI', 3, .8), ('claviD', 3, .8), ('brazoI', 3, .5), ('brazoD', 3, .35), ('codoI', 1, .4), ('codoD', 1, .3), ('proI', 1, .3), ('proD', 1, .2), ('manoI', 2, .3), ('manoD', 2, .25), ('musloI', 3, .6), ('musloD', 3, .6), ('rodI', 1, .5), ('rodD', 1, .5), ('pieI', 3, .4), ('pieD', 3, .4), ('dedI', 1, .3), ('dedD', 1, .3)]
SL = {}; k = 0
for n, c, _ in DOF: SL[n] = slice(k, k + c); k += c
ND = k


class Gesto:
    def __init__(s, E, bola, golpes, TI=-1.5, TF=1.6, hz=120, paso=.03, pasos=None, mir=1):
        """golpes: [dict(t, R, p, V, az)]; pasos: por pie, [(sale, llega, alto)]; mir: hacia dónde mira de frente (1: hacia -X; -1: hacia +X)"""
        s.J = J = E['J']; s.PA = [int(x) for x in E['PA']]; s.OFF = np.array([J[i] - J[max(p, 0)] for i, p in enumerate(s.PA)]); s.golpes = golpes; s.hz = hz
        s.tt = np.arange(round((TF - TI) * hz) + 1) / hz + TI; s.n = len(s.tt); s.SUE = float(E['SUE']); s.frente = -np.pi / 2 if mir > 0 else np.pi / 2
        kn = np.arange(TI - 3 * paso, TF + 4 * paso + 1e-9, paso); s.K = len(kn) - 4; s.kn = kn
        s.B = np.array(BSpline.design_matrix(s.tt, kn, 3).todense()); f = lambda t, d: np.array([BSpline.basis_element(kn[i:i + 5], extrapolate=False).derivative(d)(t) if d else BSpline.basis_element(kn[i:i + 5], extrapolate=False)(t) for i in range(s.K)])
        s.Bg = np.nan_to_num(np.array([f(g['t'], 0) for g in golpes])); s.Bd = np.nan_to_num(np.array([f(g['t'], 1) for g in golpes])); s.mid = (kn[:-4] + kn[4:]) / 2
        s.dF, s.dR, s.dN = E['dF'], E['dR'], E['dN']; u = lambda v: v / np.linalg.norm(v)
        # bisagras del codo y la rodilla, sacadas del reposo
        s.bis = {}
        for l in 'ID':
            a, b, c = J[ix('brazo' + l)], J[ix('ante' + l)], J[ix('mano' + l)]; s.bis['codo' + l] = u(np.cross(b - a, c - b)); s.bis['flex0' + l] = np.arccos(u(b - a) @ u(c - b)); s.bis['eA' + l] = u(c - b); s.bis['eB' + l] = u(b - a)
        # ejes de la muñeca de la pala: doblar atrás/adelante alrededor de dR, ladear alrededor de dN
        bo = bola['b']; s.bola = np.array([np.interp(s.tt, np.arange(len(bo)) / 120 - 1.8, np.array(bo)[:, k]) for k in range(3)]).T
        s.pasos = pasos; s.SU = E['SU']; s.dePala = (E['cM'] - E['AM'] @ E['tM']) - J[21]; s.AM = E['AM']; s.CL = np.array(bola['CL'])
        s.NF = [len(p) + 1 for p in pasos]; s.quieta = np.ones(s.n) * .3 + sum([np.exp(-((s.tt - g['t'] - .05) / .08)**2) for g in golpes]) * 1.5

    def fk(s, q):
        J = s.J; O = s.OFF; b = s.bis; G = [None] * 24; X = [None] * 24; d = lambda n: q[..., SL[n]]
        c, si = np.cos(s.frente), np.sin(s.frente); R0 = np.array([[c, 0, si], [0, 1, 0], [-si, 0, c]])
        # la cadera: guiñada, inclinación y ladeo, en ese orden
        yw = d('caderaR'); z = jn.zeros_like(yw[..., 0]); G[0] = R0 @ ex(jn.stack([z, yw[..., 0], z], -1)) @ ex(jn.stack([yw[..., 1], z, z], -1)) @ ex(jn.stack([z, z, yw[..., 2]], -1)); X[0] = d('raiz')
        def pon(j, L): p = s.PA[j]; G[j] = G[p] @ L; X[j] = X[p] + G[p] @ O[j]
        pon(3, ex(d('lumbar'))); pon(6, ex(d('dorsal'))); pon(9, ex(d('pecho'))); pon(12, ex(d('cuello'))); pon(15, ex(d('cabeza')))
        for l, (cl, br, an, ma, gi) in (('I', (13, 16, 18, 20, 22)), ('D', (14, 17, 19, 21, 23))):
            pon(cl, ex(d('clavi' + l))); pon(br, ex(d('brazo' + l))); pon(an, ex((d('codo' + l) - b['flex0' + l]) * b['codo' + l]))
            w = d('mano' + l); tw = ex(d('pro' + l) * b['eA' + l])
            m = ex(w[..., :1] * s.dR + w[..., 1:] * s.dN) if l == 'D' else ex(w[..., :1] * np.array([-.46, .53, .71]) * 1. + w[..., 1:] * np.array([-.75, -.67, .02]))
            pon(ma, tw @ m); pon(gi, ex(.55 * d('pro' + l) * b['eA' + l]))
        for l, (mu, ro, pi, de) in (('I', (1, 4, 7, 10)), ('D', (2, 5, 8, 11))):
            x = np.array([1., 0, 0]); pon(mu, ex(d('muslo' + l))); pon(ro, ex(d('rod' + l) * x)); pon(pi, ex(d('pie' + l))); pon(de, ex(-d('ded' + l) * x))
        return jn.stack(G, -3), jn.stack(X, -2)

    def pala(s, G, X):
        g = G[..., 21, :, :]; ej = g @ s.AM; cen = X[..., 21, :] + g @ s.dePala; return ej, cen

    def pies(s, G, X):
        o = []
        for l, (pi, de) in enumerate(((7, 10), (8, 11))): o.append(jn.stack([X[..., pi, :] + G[..., pi, :, :] @ (s.SU[l, 0] - s.J[pi]), X[..., pi, :] + G[..., pi, :, :] @ (s.SU[l, 1] - s.J[pi]), X[..., de, :] + G[..., de, :, :] @ (s.SU[l, 2] - s.J[de])], -2))
        return jn.stack(o, -3)

    def ruta(s, F):
        """dónde va la planta delantera de cada pie: F[l] = apoyos (x, z, guiñada)"""
        o = []; al = []; yw = []
        for l, P in enumerate(s.pasos):
            f = F[l]; p = jn.tile(f[0], (s.n, 1)); h = np.zeros(s.n)
            for k, (a, b, alt) in enumerate(P):
                x = np.clip((s.tt - a) / (b - a), 0, 1); w = x**3 * (10 - 15 * x + 6 * x * x); p = p + w[:, None] * (f[k + 1] - f[k]); h += alt * (16 * x * x * (1 - x)**2)**.8
            o.append(p); al.append(h)
        return jn.stack(o, 1), np.stack(al, 1)

    def desarma(s, x):
        n = s.K * ND; C = x[:n].reshape(s.K, ND); F = []; k = n
        for m in s.NF: F.append(x[k:k + 3 * m].reshape(m, 3)); k += 3 * m
        return C, F
    # medidas anatómicas

    def med(s, G, X):
        T = lambda R: jn.swapaxes(R, -1, -2); m = {}
        fr = G[..., 0, :, :] @ np.array([0, 0, 1.]); m['yawC'] = jn.arctan2(fr[..., 0] * np.cos(s.frente) - fr[..., 2] * np.sin(s.frente), fr[..., 2] * np.cos(s.frente) + fr[..., 0] * np.sin(s.frente))
        ho = X[..., 16, :] - X[..., 17, :]; lx, lz = ho[..., 0], ho[..., 2]; c, si = np.cos(s.frente), np.sin(s.frente); m['yawH'] = jn.arctan2(-(lx * si + lz * c), lx * c - lz * si); m['caeH'] = jn.arcsin(jn.clip(un(ho)[..., 1], -.99, .99))
        m['manoL'] = (T(G[..., 9, :, :]) @ (X[..., 21, :] - X[..., 17, :])[..., None])[..., 0]
        m['brz'] = (T(G[..., 9, :, :]) @ un(X[..., 19, :] - X[..., 17, :])[..., None])[..., 0]; m['brzI'] = (T(G[..., 9, :, :]) @ un(X[..., 18, :] - X[..., 16, :])[..., None])[..., 0]
        d = (T(G[..., 21, :, :]) @ un(X[..., 21, :] - X[..., 19, :])[..., None])[..., 0]; m['ext'] = jn.arctan2(d @ s.dN, d @ s.dF); m['rad'] = jn.arctan2(-(d @ s.dR), d @ s.dF)
        return m

    def dirx(s, yw):
        a = s.frente + yw; return jn.stack([jn.sin(a), jn.cos(a)], -1)


def mirada(s, golpes):
    """a dónde mira: la pelota hasta el golpe; un instante, el sitio del golpe; luego sube la vista hacia la mesa y la vuelve a coger"""
    M = s.bola.copy()
    for g in golpes:
        i = int(round((g['t'] - s.tt[0]) * s.hz)); x = np.clip((s.tt - g['t'] - .10) / .36, 0, 1); x = x * x * (3 - 2 * x); m = (s.tt >= g['t']) & (s.tt < g['t'] + .46); M[m] = (s.bola[i] * (1 - x)[:, None] + s.bola * x[:, None])[m]
    return gaussian_filter1d(M, 3.5, axis=0, mode='nearest')


W0 = dict(acc=.0011, ang=.0045, pies=14, golpe=60, vel=.6)


def resuelve(s, golpes, claves, F0, FY, mira, its=45, cg=70, ver=True, W=W0, x0=None):
    n = s.n; hz = s.hz; B = jn.array(s.B); H = jn.array(s.bola); J = s.J
    coste = np.concatenate([[c] * k for _, k, c in DOF])
    mas = np.zeros(24);
    for k, v in dict(cadera=2.5, pecho=2.8, cabeza=2.0, piernaI=1.1, piernaD=1.1, pieI=.8, pieD=.8, anteI=.8, anteD=.8, manoI=.7, manoD=.8, brazoI=.8, brazoD=.8).items(): mas[ix(k)] = v
    K = [(int(round((t - s.tt[0]) * hz)), m, np.atleast_1d(v), w) for t, m, v, w in claves]
    lim = {'rodI': (.12, 2.3), 'rodD': (.12, 2.3), 'codoI': (.15, 2.45), 'codoD': (.22, 2.45), 'proI': (-1.3, 1.3), 'proD': (-1.4, 1.4), 'dedI': (0, .9), 'dedD': (0, .9)}
    brz0 = np.array([-.66, -.75, -.01]); brz0 /= np.linalg.norm(brz0); brzI0 = brz0 * [-1, 1, 1]
    def res(x):
        C, F = s.desarma(x); q = B @ C; G, X = s.fk(q); m = s.med(G, X); r = []; d = lambda k: q[:, SL[k]]
        ej, cen = s.pala(G, X); punta = cen + ej[..., 1] * .8
        # suavidad: aceleración de los puntos del cuerpo y de cada articulación; y tirón
        A = (X[2:] - 2 * X[1:-1] + X[:-2]) * hz * hz; r.append((A * mas[:, None]**.5 * W['acc']).ravel()); Ac = (cen[2:] - 2 * cen[1:-1] + cen[:-2]) * hz * hz; r.append((Ac * W['acc'] * .45).ravel())
        D2 = jn.diff(q, 2, axis=0) * hz * hz; r.append((D2 * coste * W['ang']).ravel()); D3 = jn.diff(q, 3, axis=0) * hz**3; r.append((D3 * coste * W['ang'] * .012).ravel())
        # golpes
        for k, g in enumerate(golpes):
            f = lambda c: (lambda GX: (lambda e, ce: (e, ce + e @ s.CL))(*s.pala(*GX)))(s.fk(c))
            (e, pc), (de, vc) = jax.jvp(f, (s.Bg[k] @ C,), (s.Bd[k] @ C,)); w = W['golpe']
            r.append(((e - g['R']) * w * .7).ravel()); r.append((pc - (g['p'] + g['R'] @ s.CL)) * w); r.append((vc - g['V']) * W['vel'])
            om = lo_(de @ e.T); r.append(jn.array([(om @ g['V']) / np.linalg.norm(g['V']) * .12])); r.append(jn.maximum(jn.sqrt(om @ om + 1e-9) - 34, 0)[None] * .3)
        # pies
        P, al = s.ruta(F); S_ = s.pies(G, X); ob = S_[:, :, 1]; r.append(((ob[..., 0] - P[..., 0]) * W['pies']).ravel()); r.append(((ob[..., 2] - P[..., 1]) * W['pies']).ravel()); r.append(((ob[..., 1] - s.SUE - al) * W['pies']).ravel())
        r.append((jn.minimum(S_[:, :, 0, 1] - s.SUE - al * .6, 0) * W['pies']).ravel()); r.append((jn.minimum(S_[:, :, 2, 1] - s.SUE, 0) * W['pies']).ravel()); r.append((jn.maximum(S_[:, :, 0, 1] - s.SUE - al - .12, 0) * .55).ravel())
        fd = S_[:, :, 1] - S_[:, :, 0]; yw = P[..., 2]; dx = s.dirx(yw); r.append(((un(fd[..., ::2]) - dx) * 1.6).ravel())
        for l in range(2): r.append(((F[l] - F0[l]) * FY).ravel())
        # rodillas hacia donde mira el pie
        for l, (a, b, c) in enumerate(((1, 4, 7), (2, 5, 8))):
            me = X[:, b] - (X[:, a] + X[:, c]) / 2; me = un(me[:, ::2] + 1e-6); r.append(((me - dx[:, l]) * .5).ravel())
        # posturas clave
        for i, k, v, w in K:
            if k in SL: r.append((q[i, SL[k]] - v) * w)
            elif k == 'incl': r.append((q[i, SL['caderaR']][1:2] - v) * w)
            elif k == 'mano': r.append((X[i, 21] - v) * w)
            elif k == 'cara': r.append((ej[i, :, 2] - v) * w)
            elif k == 'talon': r.append((S_[i, 1, 0, 1] - s.SUE - v) * w)
            elif k == 'altura': r.append((X[i, 0, 1:2] - v) * w)
            elif k == 'pelvis': r.append((X[i, 0] - v) * w)
            elif k == 'peso':  # reparto entre los pies, 0 izquierdo, 1 derecho
                a = ob[i, 0, ::2]; b_ = ob[i, 1, ::2]; r.append(((X[i, 0, ::2] * .5 + X[i, 9, ::2] * .5) - (a + (b_ - a) * v[0])) * w)
            else: r.append(jn.atleast_1d(m[k][i] - v) * w)
        # límites y reposo de cada articulación
        for k, (a, b) in lim.items(): r.append((jn.minimum(d(k) - a, 0) * 8 + jn.maximum(d(k) - b, 0) * 8).ravel())
        for k, w in dict(lumbar=.35, dorsal=.35, pecho=.35, cuello=.35, cabeza=.35, pieI=.10, pieD=.10, musloI=.03, musloD=.03, brazoI=.05, brazoD=.03, proI=.08, proD=.05, manoI=.25, dedI=.3, dedD=.3).items(): r.append((d(k) * w).ravel())
        for a, b in (('lumbar', 'dorsal'), ('dorsal', 'pecho'), ('cuello', 'cabeza')): r.append(((d(a) - d(b)) * .5).ravel())
        r.append((jn.maximum(jn.abs(d('lumbar')) - .28, 0) * 6).ravel()); r.append((jn.maximum(jn.abs(d('dorsal')) - .28, 0) * 6).ravel()); r.append((jn.maximum(jn.abs(d('pecho')) - .30, 0) * 6).ravel()); r.append((jn.maximum(jn.abs(d('cuello')) - .55, 0) * 5).ravel()); r.append((jn.maximum(jn.abs(d('cabeza')) - .55, 0) * 5).ravel())
        r.append((jn.maximum(jn.abs(d('pieI')) - .65, 0) * 5).ravel()); r.append((jn.maximum(jn.abs(d('pieD')) - .65, 0) * 5).ravel())
        e_ = m['ext']; ra = m['rad']; r.append((jn.maximum(e_ - 1.0, 0) * 6 + jn.minimum(e_ + .7, 0) * 6).ravel()); r.append((jn.minimum(ra + .62, 0) * 5 + jn.maximum(ra - .25, 0) * 6).ravel()); r.append((e_ - .35) * .12); r.append((ra + .2) * .15)
        # clavículas: siguen al brazo (ritmo del hombro)
        for l, b0, br in (('D', brz0, m['brz']), ('I', brzI0, m['brzI'])):
            cr = jn.cross(jn.tile(b0, (n, 1)), br); an = jn.arctan2(jn.sqrt((cr * cr).sum(-1) + 1e-9), br @ b0); r.append(((d('clavi' + l) - un(cr) * an[:, None] * .20) * 2.2).ravel())
            # el brazo no gira sobre sí mismo más de lo que da el hombro
            q4 = d('brazo' + l); eB = s.bis['eB' + l]; tw = q4 @ eB; r.append((jn.maximum(jn.abs(tw) - .9, 0) * 4).ravel()); r.append(tw * .10)
        # la mirada: a la pelota
        ojo = X[:, 15] + G[:, 15] @ np.array([0, .5, .9]); mi = G[:, 15] @ un(np.array([0, -.10, 1.])); di_ = un(mira - ojo); r.append(((mi - un(.8 * di_ + .2 * np.array([np.sin(s.frente), -.12, np.cos(s.frente)]))) * 1.6).ravel()); wc = jn.diff(G[:, 15], axis=0) * hz; r.append((wc * s.quieta[1:, None, None] * .28).ravel()); r.append((G[:, 15, 1, 0] * .5))  # sin ladear mucho la cabeza
        # nada atraviesa el tronco ni las piernas
        def cap(p, a, b, R): u_ = b - a; t = jn.clip(((p - a) * u_).sum(-1) / ((u_ * u_).sum(-1) + 1e-9), 0, 1); di = p - a - u_ * t[:, None]; return jn.sqrt((di * di).sum(-1) + 1e-9) - R
        bo = X[:, 21]; co = X[:, 19]
        for p, ex_ in ((cen, .55), (punta, .15), (cen - ej[..., 1] * .5, .4), (bo, .35), ((bo + co) / 2, .35)): r.append(jn.minimum(cap(p, X[:, 0], X[:, 12], 1.45 + ex_), 0) * 4); r.append(jn.minimum(cap(p, X[:, 2], X[:, 5], .85 + ex_), 0) * 4); r.append(jn.minimum(cap(p, X[:, 1], X[:, 4], .85 + ex_), 0) * 4); r.append(jn.minimum(cap(p, X[:, 15] + np.array([0, .5, .2]), X[:, 12], 1.05 + ex_), 0) * 4)
        r.append(jn.minimum(cap(co, X[:, 0], X[:, 12], 1.95), 0) * 4); mi_ = X[:, 20]
        for p in (mi_, (mi_ + X[:, 18]) / 2): r.append(jn.minimum(cap(p, X[:, 0], X[:, 12], 1.9), 0) * 4); r.append(jn.minimum(cap(p, X[:, 1], X[:, 4], 1.3), 0) * 4)
        r.append(jn.minimum(cap(X[:, 4], X[:, 2], X[:, 5], 1.9), 0) * 3); r.append(jn.minimum(cap(X[:, 7], X[:, 5], X[:, 8], 1.7), 0) * 4); r.append(jn.minimum(cap(X[:, 8], X[:, 4], X[:, 7], 1.7), 0) * 4)
        # la mano libre, a la altura del pecho y no delante de la cara
        r.append(jn.maximum(mi_[:, 1] - X[:, 16, 1] + 1.6, 0) * 1.5); r.append(jn.minimum(cap(mi_, X[:, 15] + np.array([0, .5, .2]), X[:, 12], 2.6), 0) * 3)
        # el peso, entre los pies
        me = (ob[:, 0, ::2] + ob[:, 1, ::2]) / 2; r.append(((X[:, 0, ::2] * .6 + X[:, 9, ::2] * .4 - me) * .10).ravel())
        return jn.concatenate([a.ravel() for a in r])
    def lo_(W_): return jn.array([W_[2, 1] - W_[1, 2], W_[0, 2] - W_[2, 0], W_[1, 0] - W_[0, 1]]) / 2
    f = jax.jit(res)
    @jax.jit
    def paso(x, la, M):
        r, jv = jax.linearize(res, x); vj = jax.linear_transpose(jv, x); g = vj(r)[0]; A = lambda p: vj(jv(p))[0] + la * M * .02 * p
        def cuerpo(c, _):
            p, rr, z, pp, rz = c; Ap = A(pp); al = rz / (pp @ Ap + 1e-30); p = p + al * pp; rr = rr - al * Ap; z = rr / M; rn = rr @ z; return (p, rr, z, z + rn / (rz + 1e-30) * pp, rn), 0
        b = -g; z = b / M; c = (jn.zeros_like(x), b, z, z, b @ z); c, _ = jax.lax.scan(cuerpo, c, None, length=cg); return c[0]
    x = x0.copy()
    # precondicionador: diagonal estimada con vectores al azar
    @jax.jit
    def diag(x, key):
        r, jv = jax.linearize(res, x); vj = jax.linear_transpose(jv, x);
        def u(k): z = jax.random.rademacher(k, (x.shape[0],), dtype=jn.float64); return z * vj(jv(z))[0]
        return jn.abs(jax.lax.map(u, jax.random.split(key, 12)).mean(0))
    la = 1.; c = float((f(x)**2).sum()); t0 = time.time()
    for i in range(its):
        if i % 8 == 0:
            h = np.array(diag(x, jax.random.PRNGKey(i))); C = h[:s.K * ND].reshape(s.K, ND); C = np.maximum(C, np.median(C, 0) * .2); h[:s.K * ND] = C.ravel(); M = jn.array(np.maximum(h, 1e-3))
        p = paso(x, la, M)
        for a in (1., .5, .2, .05):
            c2 = float((f(x + a * p)**2).sum())
            if c2 < c: x = x + a * p; dc = c - c2; c = c2; la = max(la * (.4 if a == 1 else 1.), 1e-3); break
        else: la *= 8; dc = 1
        if ver and i % 6 == 0: print('  ', i, 'coste %.1f' % c, 'la %.3g' % la, '%.0fs' % (time.time() - t0), flush=True)
        if dc < c * 2e-4 and i > 12: break
    print('  fin', i, 'coste %.1f' % c, '%.0fs' % (time.time() - t0)); return np.array(x)


def prepara(E, bola, quien):
    """dónde pisa, qué posturas busca y hacia dónde mira cada uno. Los ángulos son los de los estudios que cita el README"""
    f = bola['FIS']; ce = f['cierre'] * g2r; V0 = (np.array([-np.cos(ce), -np.sin(ce), 0]) * f['palaN'] + np.array([-np.sin(ce), np.cos(ce), 0]) * f['palaT']) * 10; SUE = float(E['SUE']); un0 = lambda v: np.array(v) / np.linalg.norm(v)
    mir = 1 if quien == 1 else -1; fr = 0 if mir > 0 else np.pi; golpes = []; cl = []
    for t, q, R, p, Ry, ff in zip(E['gt'], E['gq'], E['gR'], E['gp'], E['gRy'], E['gf']):
        if q == quien: az = float(np.arctan2(Ry[0, 2], Ry[0, 0])) - fr; golpes.append(dict(t=float(t), R=R, p=p, V=Ry @ V0 * ff, az=(az + np.pi) % (2 * np.pi) - np.pi, f=ff, Ry=Ry))
    # un sitio respecto a la pelota del golpe: (adelante, izquierda, guiñada)
    def pon(g, ad, iz, yw=0): c = g['p']; ad += 1.1; iz -= 1.3; v = g['Ry'] @ np.array([-ad, 0, iz]); return [c[0] + v[0], c[2] + v[2], g['az'] + yw]
    C = lambda t, m, v, w: cl.append((t, m, v, w)) if -1.49 < t < 1.59 else None
    def golpe(g):
        t = g['t']; az = g['az']; K = lambda d, m, v, w: C(t + d, m, v, w); pel = lambda ad, iz, y: np.array([pon(g, ad, iz)[0], SUE + y, pon(g, ad, iz)[1]]); mu = lambda v: g['p'] + g['Ry'] @ np.array(v)
        # atrás del todo
        K(-.17, 'yawC', az - 64 * g2r, 4); K(-.10, 'yawC', az - 50 * g2r, 4); K(-.06, 'yawC', az - 30 * g2r, 4); K(-.03, 'yawC', az - 17 * g2r, 4); K(-.13, 'yawH', az - 92 * g2r, 4); K(-.15, 'pelvis', pel(-3.4, 3.9, 7.2), 1.2); K(-.15, 'peso', .72, .8); K(-.15, 'caeH', .22, 3); K(-.14, 'codoD', .72, 1.5); K(-.14, 'manoL', [-2.2, -3.6, -1.2], .9); K(-.14, 'ext', .42, 1.5); K(-.14, 'proD', -.5, 2); K(-.14, 'cara', g['Ry'] @ un0([-.62, -.72, -.3]), 2)
        K(-.06, 'cara', g['Ry'] @ un0([-.62, -.76, -.15]), 2); K(-.06, 'ext', .55, 2); K(-.03, 'ext', .62, 3)
        # contacto
        K(0, 'yawC', az - 9 * g2r, 3); K(0, 'yawH', az - 26 * g2r, 3); K(0, 'pelvis', pel(-2.3, 4.5, 8.5), 4); K(0, 'peso', .48, .6); K(-.09, 'codoD', .66, 7); K(-.045, 'codoD', .60, 10); K(0, 'codoD', .64, 14); K(0, 'ext', .62, 6); K(0, 'rad', -.5, 4); K(0, 'caeH', .12, 4); K(0, 'proD', -.1, 2)
        # final: la mano delante de la cara
        K(.06, 'mano', mu([-4.1, 1.7, 1.7]), 1.); K(.16, 'yawC', az + 12 * g2r, 2.5); K(.17, 'yawH', az + 28 * g2r, 2.5); K(.17, 'codoD', 1.45, 3); K(.17, 'mano', mu([-5.2, 2.1, 6.0]), 2); K(.17, 'pelvis', pel(-1.9, 4.8, 8.7), 1); K(.17, 'ext', .05, 1.); K(.17, 'peso', .25, .7); K(.05, 'talon', .75, 5); K(-.02, 'talon', .35, 4)
        for d, v in ((-.15, .42), (0, .20), (.17, .18)): K(d, 'incl', v, 6)
        for d, b in ((-.15, [.45, -.62, .62]), (0, [.45, -.8, .3]), (.17, [.45, -.85, .0])): K(d, 'codoI', 1.5, 1.8); K(d, 'brzI', b, .9)
    def lista(t, w=1., az=0, y=7.5, incl=.36, brazo=1.):
        C(t, 'yawC', az - 12 * g2r, 2 * w); C(t, 'yawH', az - 14 * g2r, 2 * w); C(t, 'codoD', 1.45, w * brazo); C(t, 'manoL', np.array([.5, -3.0, 2.5]), .6 * w * brazo); C(t, 'codoI', 1.5, .7 * w); C(t, 'brzI', np.array([.4, -.75, .5]), .8 * w); C(t, 'peso', .5, .4 * w); C(t, 'ext', .3, .6 * w); C(t, 'altura', SUE + y, .8 * w); C(t, 'incl', incl, 2 * w)
    for g in golpes: golpe(g)
    FY = np.array([1.3, 1.3, 1.]) if quien else np.array([.5, .5, 1.])
    if quien == 1:
        pasos = [[(-.90, -.67, .7), (-.50, -.30, .6), (.40, .60, .5)], [(-.74, -.46, .8), (.10, .34, .6)]]; g1, g2 = golpes
        LA, RA, LB, RB = pon(g1, -.6, 9.4, -.25), pon(g1, -4.6, 1.6, -.85), pon(g2, -.6, 9.4, -.25), pon(g2, -4.6, 1.6, -.85); LM = [RB[0] - 2.5, RB[1] + 15.2, -.4]
        F0 = [[LA, LM, LB, pon(g2, -1.6, 9.6, -.15)], [RA, RB, pon(g2, -2.6, 1.4, -.5)]]; ev = [(-1.6, LA, RA), (-.9, LA, RA), (-.35, LB, RB), (2, LB, RB)]
        lista(-.52, .7, -.1)
        for t, y in ((.62, 7.7), (.8, 8.1), (1.0, 7.7), (1.2, 8.1), (1.4, 7.8), (1.58, 8.0)): lista(t, .8, 0, y, .30)
    else:
        g, = golpes; L0, R0, LB, RB = pon(g, -1., 12.4, -.15), pon(g, -3.4, 4.6, -.4), pon(g, -.6, 9.4, -.25), pon(g, -4.6, 1.6, -.85)
        # recupera el centro, da el saltito, sale tarde hacia la pelota y se queda a medias
        ce_ = [LB[0] - .8, -15.4, -.1]; cd = [LB[0] - 1.6, -6.8, -.45]
        pasos = [[(-1.12, -.92, .5), (-.34, -.14, .5), (-.06, .07, .5), (.44, .68, .5)], [(-1.26, -1.04, .6), (-.42, -.20, .6), (-.06, .07, .5), (.17, .40, .9)]]
        L2 = [ce_[0] + .4, ce_[1] - .8, .05]; R2 = [cd[0] + .5, cd[1] + .8, -.5]; R3 = [-55.6, 1.4, -.75]; L3 = [-55.2, -8.2, -.4]
        F0 = [[L0, LB, ce_, L2, L3], [R0, RB, cd, R2, R3]]; ev = [(-1.6, L0, R0), (-1., LB, RB), (-.5, LB, RB), (-.1, ce_, cd), (.15, L2, R2), (.45, L2, R3), (2, L3, R3)]
        lista(-1.44, .7); lista(-.12, .8, 0, 7.6); lista(.02, .8, 0, 7.9); lista(.09, .8, 0, 7.0)
        b = s0b(bola, .37); C(.38, 'mano', np.array([b[0] + 1.2, b[1] + .2, b[2] - 5.2]), 1.3); C(.38, 'codoD', .35, 2.); C(.38, 'yawC', -38 * g2r, 2); C(.38, 'yawH', -52 * g2r, 2); C(.38, 'altura', SUE + 6.9, 1.); C(.38, 'incl', .42, 3); C(.38, 'brzI', [.8, -.5, -.2], .8); C(.38, 'codoI', .9, .8); C(.38, 'peso', .72, .8); C(.38, 'cara', [.8, -.5, -.3], 1.)
        for t, y, i in ((.75, 8.4, .22), (1.0, 8.7, .12), (1.3, 8.8, .10), (1.58, 8.8, .10)):
            C(t, 'yawC', -25 * g2r, 1.5); C(t, 'yawH', -28 * g2r, 1.5); C(t, 'altura', SUE + y, 1.); C(t, 'incl', i, 3); C(t, 'manoL', np.array([-.7, -4.4, 1.2]), .8); C(t, 'codoD', .7, 1); C(t, 'codoI', .6, 1); C(t, 'brzI', [.35, -.93, .05], 1); C(t, 'peso', .5, .5)
    s = Gesto(E, bola, golpes, pasos=pasos, mir=mir); F0 = [np.array(a, float) for a in F0]; mira = mirada(s, golpes)
    if quien == 0:  # la ve pasar, y luego baja la vista hacia la mesa
        x = np.clip((s.tt - .55) / .45, 0, 1); x = (x * x * (3 - 2 * x))[:, None]; mira = mira * (1 - x) + np.array([-40, -6.5, 3.]) * x
    else: x = np.clip((s.tt - .40) / .4, 0, 1); x = (x * x * (3 - 2 * x))[:, None]; mira = mira * (1 - x) + np.array([-55, 0, 3.]) * x
    # punto de partida
    c = np.zeros((s.K, ND)); d = lambda n: SL[n]; ts = [e[0] for e in ev]; me = np.array([(np.array(a) + b_) / 2 for _, a, b_ in ev]); c[:, 0] = np.interp(s.mid, ts, me[:, 0]); c[:, 2] = np.interp(s.mid, ts, me[:, 1]); c[:, 1] = SUE + 7.8
    c[:, d('caderaR').start] = np.interp(s.mid, *zip(*sorted((t, float(v)) for t, k, v, w in cl if k == 'yawC'))); c[:, d('caderaR').start + 1] = .3
    for l in 'ID': c[:, d('rod' + l)] = .9; c[:, d('muslo' + l).start] = -.75; c[:, d('pie' + l).start] = -.2; c[:, d('codo' + l)] = 1.2
    c[:, d('brazoD').start] = -.3; c[:, d('musloD').start + 1] = -.2
    return s, golpes, cl, F0, FY, mira, np.r_[c.ravel(), np.concatenate([f.ravel() for f in F0])]


def s0b(bola, t): B = np.array(bola['b']); return np.array([np.interp(t, np.arange(len(B)) / 120 - 1.8, B[:, k]) for k in range(3)])


def brazo(s, golpes, R0, X0, its=25):
    """el cuerpo ya está: solo recoloca el brazo de la pala, para que la muñeca y la pala sigan su línea. El jugador entero puede correrse un poco, siempre lo mismo"""
    b = s.bis; n = s.n; hz = s.hz; J = s.J; T = lambda A: np.swapaxes(A, -1, -2); lg = lambda A: Rot.from_matrix(A).as_rotvec(); e, bi = b['eAD'], b['codoD']
    cl0 = lg(T(R0[:, 9]) @ R0[:, 14]); br0 = lg(T(R0[:, 14]) @ R0[:, 17]); co0 = lg(T(R0[:, 17]) @ R0[:, 19]) @ bi + b['flex0D']; M = T(R0[:, 19]) @ R0[:, 21]
    def mu(v): return np.array(ex(jn.array(v[:, :1] * e)) @ ex(jn.array(v[:, 1:2] * s.dR + v[:, 2:] * s.dN)))
    v = np.zeros((n, 3))
    for _ in range(30):
        f0 = (mu(v) - M).reshape(n, 9); Jc = np.stack([((mu(v + 1e-5 * np.eye(3)[k]) - M).reshape(n, 9) - f0) / 1e-5 for k in range(3)], -1); v = v - np.linalg.solve(np.einsum('nak,nal->nkl', Jc, Jc) + 1e-6 * np.eye(3), np.einsum('nak,na->nk', Jc, f0)[..., None])[..., 0]
    Q0 = np.c_[cl0, br0, co0, v]; C0 = np.linalg.lstsq(s.B, Q0, rcond=None)[0]; m = C0.shape[1]; B = jn.array(s.B); cst = np.array([.8] * 3 + [.35] * 3 + [.3, .2, .25, .25])
    G9, X9 = jn.array(R0[:, 9]), jn.array(X0[:, 9]); wf = np.ones(n)
    for g in golpes: d = s.tt - g['t']; wf *= 1 - .97 * np.exp(-(d / np.where(d < 0, .11, .10))**4)
    wf = wf[:, None] * .8; brz0 = np.array([-.66, -.75, -.01]); brz0 /= np.linalg.norm(brz0)
    def cad(q, g9, x9, o):
        x9 = x9 + jn.array([o[0], 0, o[1]]); g14 = g9 @ ex(q[..., :3]); x14 = x9 + g9 @ s.OFF[14]; g17 = g14 @ ex(q[..., 3:6]); x17 = x14 + g14 @ s.OFF[17]; g19 = g17 @ ex((q[..., 6:7] - b['flex0D']) * bi); x19 = x17 + g17 @ s.OFF[19]; g21 = g19 @ ex(q[..., 7:8] * e) @ ex(q[..., 8:9] * s.dR + q[..., 9:] * s.dN); x21 = x19 + g19 @ s.OFF[21]; return g14, x14, g17, x17, g19, x19, g21, x21
    sp9 = [CubicSpline(s.tt, np.asarray(a)) for a in (G9, X9)]; P9 = [[(np.array(f(g['t'], k))) for f in sp9 for k in (0, 1)] for g in golpes]
    def res(x):
        o = x[-2:]; C = x[:-2].reshape(-1, m); q = B @ C; oo = jn.array([o[0], 0, o[1]]); g14, x14, g17, x17, g19, x19, g21, x21 = cad(q, G9, X9, o); r = [o * .6]; cen = x21 + g21 @ s.dePala; ej = g21 @ s.AM
        for p, k, w in ((x19, 19, .7), (x21, 21, .8)): r.append(((p - X0[:, k] - oo) * wf * w).ravel())
        r.append(((g21 - R0[:, 21]) * wf[..., None] * 1.2).ravel()); r.append(((q - Q0) * wf * .3).ravel()); r.append(((q[:, 3:7] - Q0[:, 3:7]) * .12).ravel())
        for p, w in ((x19, .9), (x21, .9), (cen, .45)): r.append(((p[2:] - 2 * p[1:-1] + p[:-2]) * hz * hz * .0011 * w).ravel())
        r.append((jn.diff(q, 2, axis=0) * hz * hz * cst * .0045).ravel()); r.append((jn.diff(q, 3, axis=0) * hz**3 * cst * .000054).ravel())
        for k, g in enumerate(golpes):
            def f(c, g9, x9): h = cad(c, g9, x9, o); return h[6] @ s.AM, h[7] + h[6] @ s.dePala + h[6] @ s.AM @ s.CL
            a = P9[k]; (E_, p), (_, vv) = jax.jvp(f, (s.Bg[k] @ C, a[0], a[2]), (s.Bd[k] @ C, a[1], a[3])); r += [((E_ - g['R']) * 42).ravel(), (p - g['p'] - g['R'] @ s.CL) * 60, (vv - g['V']) * .6]
        d = (jn.swapaxes(g21, -1, -2) @ un(x21 - x19)[..., None])[..., 0]; ext = jn.arctan2(d @ s.dN, d @ s.dF); ra = jn.arctan2(-(d @ s.dR), d @ s.dF); r += [jn.minimum(ra + .5, 0) * 30, jn.maximum(ra - .25, 0) * 6, jn.maximum(ext - .95, 0) * 8, jn.minimum(ext + .15, 0) * 8]
        for g in golpes: i = int(round((g['t'] - s.tt[0]) * hz)); r += [jn.array([(ra[i] + .42) * 8, (ext[i] - .5) * 4, (q[i, 6] - .55) * 3, q[i, 7] * 1.5])]
        tw = q[:, 3:6] @ b['eBD']; r += [jn.minimum(q[:, 6] - .25, 0) * 8, jn.maximum(jn.abs(q[:, 7]) - 1.2, 0) * 8, jn.maximum(jn.abs(tw) - .9, 0) * 4, tw * .1]
        br = (jn.swapaxes(G9, -1, -2) @ un(x19 - x17)[..., None])[..., 0]; cr = jn.cross(jn.tile(brz0, (n, 1)), br); an = jn.arctan2(jn.sqrt((cr * cr).sum(-1) + 1e-9), br @ brz0); r.append(((q[:, :3] - un(cr) * an[:, None] * .20) * 1.5).ravel())
        X = jn.array(X0) + oo
        def cap(p, a, b_, R): u_ = b_ - a; t = jn.clip(((p - a) * u_).sum(-1) / ((u_ * u_).sum(-1) + 1e-9), 0, 1); di = p - a - u_ * t[:, None]; return jn.sqrt((di * di).sum(-1) + 1e-9) - R
        for p, x_ in ((cen, .55), (cen + ej[..., 1] * .8, .15), (cen - ej[..., 1] * .5, .4), (x21, .35), ((x21 + x19) / 2, .35)):
            for a, c, w in ((0, 12, 1.45), (2, 5, .85), (1, 4, .85)): r.append(jn.minimum(cap(p, X[:, a], X[:, c], w + x_), 0) * 4)
            r.append(jn.minimum(cap(p, X[:, 15] + np.array([0, .5, .2]), X[:, 12], 1.05 + x_), 0) * 4)
        return jn.concatenate([a.ravel() for a in r])
    f = jax.jit(res)
    @jax.jit
    def ec(x): r, jv = jax.linearize(res, x); A = jax.lax.map(jv, jn.eye(len(x)), batch_size=128); return A @ A.T, A @ r
    x = np.r_[C0.ravel(), 0, 0]; c = float((f(x)**2).sum()); la = 1e-2
    for i in range(its):
        H, g = map(np.array, ec(x)); c0 = c
        for _ in range(8):
            p = np.linalg.solve(H + la * np.diag(np.diag(H) + 1e-6), -g); c2 = float((f(x + p)**2).sum())
            if c2 < c: x = x + p; c = c2; la = max(la * .3, 1e-7); break
            la *= 6
        if c0 - c < c * 3e-4 and i > 5: break
    o = x[-2:]; q = B @ x[:-2].reshape(-1, m); h = list(map(np.array, cad(q, G9, X9, o))); R, X = R0.copy(), X0 + np.array([o[0], 0, o[1]]);
    for k, j in enumerate((14, 17, 19, 21)): R[:, j] = h[2 * k]; X[:, j] = h[2 * k + 1]
    R[:, 23] = R[:, 19] @ np.array(ex(.55 * q[:, 7:8] * e)); X[:, 23] = X[:, 19] + R[:, 19] @ s.OFF[23]; print('  brazo listo, coste %.1f; el jugador se corre' % c, o.round(2)); return R, X


def despeja(s, R, X):
    """si el brazo libre toca la mesa, se levanta desde el hombro lo justo"""
    ix_ = (16, 18, 20, 22); falta = np.zeros(s.n); eje = np.zeros((s.n, 3))
    def dist(P): e = np.abs(P - [-23.4, -3.82, 13.93]) - [13.7, .13, 7.63]; return np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0)
    for i in range(s.n):
        a = np.cross(X[i, 18] - X[i, 16], [0, 1, 0]); eje[i] = a / np.linalg.norm(a)
        for g in np.arange(0, .9, .03):
            M = Rot.from_rotvec(eje[i] * g).as_matrix(); P = X[i, 16] + (X[i, list(ix_)] - X[i, 16]) @ M.T; L = np.concatenate([P[0] + (P[1] - P[0]) * np.linspace(.3, 1, 6)[:, None], P[1] + (P[2] - P[1]) * np.linspace(0, 1.35, 9)[:, None]])
            if dist(L).min() > .45: break
        falta[i] = g
    k = np.maximum(gaussian_filter1d(maximum_filter1d(falta, 19), 7, mode='nearest'), 0)
    for i in np.where(k > 1e-4)[0]:
        M = Rot.from_rotvec(eje[i] * k[i]).as_matrix(); P = X[i, 16].copy()
        for j in ix_: X[i, j] = P + M @ (X[i, j] - P); R[i, j] = M @ R[i, j]
    print('  el brazo libre se levanta %.0f°' % np.degrees(k.max())); return R, X


def calcula(E, bola, quien, its=60):
    """el movimiento de quien (0, el que ataca; 1, el que devuelve): giros de mundo sobre el reposo, y sitio de cada hueso.
    Primero el cuerpo entero, con la pala girada 20° sobre su cara, que es como mejor empuja; luego el brazo solo, con la pala en su sitio"""
    a = 20 * g2r; Rz = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); CL = np.array(bola['CL']); gR = E['gR'] @ Rz; gp = E['gp'] + E['gR'] @ CL - gR @ CL
    s, golpes, cl, F0, FY, mira, x0 = prepara({**E, 'gR': gR, 'gp': gp}, bola, quien); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cuerpo.npz')
    if os.path.exists(f):  # el cuerpo elegido; sin este fichero se calcula otro parecido
        z = np.load(f); G = Rot.from_quat(z['giros'][quien].reshape(-1, 4) / 32767).as_matrix().reshape(s.n, 24, 3, 3); X = np.zeros((s.n, 24, 3)); X[:, 0] = z['cadera'][quien]
        for j in range(1, 24): X[:, j] = X[:, s.PA[j]] + G[:, s.PA[j]] @ s.OFF[j]
    else: x = resuelve(s, golpes, cl, F0, FY, mira, its=its, x0=x0); G, X = map(np.array, s.fk(jn.array(s.B @ s.desarma(x)[0])))
    for g in golpes: k = int(np.argmin(abs(E['gt'] - g['t']))); g['R'], g['p'] = E['gR'][k], E['gp'][k]
    G, X = brazo(s, golpes, G, X)
    if quien == 1: G, X = despeja(s, G, X)
    ej, cen = map(np.array, s.pala(G, X)); u = lambda v: v / np.linalg.norm(v)
    for g in golpes: i = int(round((g['t'] - s.tt[0]) * s.hz)); d = G[i, 21].T @ u(X[i, 21] - X[i, 19]); print('  golpe %.2f' % g['t'], 'la pala se va %.2f dm; muñeca %.0f° atrás y %.0f° caída, codo %.0f°' % (np.linalg.norm(cen[i] - g['p']), np.arctan2(d @ s.dN, d @ s.dF) / g2r, np.arctan2(d @ s.dR, d @ s.dF) / g2r, np.arccos(u(X[i, 19] - X[i, 17]) @ u(X[i, 21] - X[i, 19])) / g2r))
    print('  suela más honda %.2f dm' % (np.array(s.pies(jn.array(G), jn.array(X)))[..., 1].min() - s.SUE)); return G, X


if __name__ == '__main__':
    E = dict(np.load(sys.argv[1])); G, X = calcula(E, json.loads(str(E['bola'])), int(sys.argv[2])); np.savez(sys.argv[3], R=G, X=X)
