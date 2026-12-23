#!/usr/bin/env python3
"""Resume lo que mide comparar.html: python3 informe.py out/a.json out/b.json …
corr: parecido de la curva · ganancia: 1 = mismo tamaño de gesto · error: típico, en % del ancho de boca (o de su unidad) · desfase: cuadros"""
import json, sys, numpy as np
F = [f for a in sys.argv[1:] for f in json.load(open(a)) if f['a']]
ok = [f for f in F if abs(f['yaw']) < .5]; print(f'{len(F)} cuadros con cara, {len(ok)} con giro < 30°')
print(f"{'':11}{'corr':>6}{'gan.':>6}{'error':>7}{'rango':>7}{'desf.':>6}{'| malla: corr':>14}{'gan.':>6}")
for k in F[0]['u']:
    L = F if k in ('giro', 'cabeceo', 'ladeo') else ok
    u = np.array([f['u'][k] for f in L]); a = np.array([f['a'][k] for f in L]); i = np.array([f['i'] for f in L]); u0, a0 = u - np.median(u), a - np.median(a)
    g = (u0 @ a0) / (u0 @ u0); c = np.corrcoef(u, a)[0, 1]; e = np.sqrt(np.mean((a0 - u0) ** 2)); cs = [np.corrcoef(u[:len(u)-d], a[d:])[0, 1] for d in range(4)]
    print(f'{k:11}{c:6.2f}{g:6.2f}{e:7.3f}{np.ptp(np.percentile(u, [1, 99])):7.3f}{int(np.argmax(cs)):6d}', end='')
    m = np.array([f['g'][k] for f in L]); m0 = m - np.median(m); print(f'{np.corrcoef(u, m)[0, 1]:14.2f}{(u0 @ m0) / (u0 @ u0):6.2f}' if np.ptp(m) > 1e-6 else '')
