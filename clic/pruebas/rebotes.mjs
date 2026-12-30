// node clic/pruebas/rebotes.mjs: cuánto tarda en repartirse la luz y si las cuentas salen
import fs from 'node:fs'; import z from 'node:zlib'; import * as R from '../js/rebotes.js';
const b = z.gunzipSync(fs.readFileSync(new URL('../datos/cuarto.bin', import.meta.url))), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); console.log('árbol', (await R.prepara(ab)).toFixed(0), 'ms');
const deM = h => { const e = h >> 10 & 31, m = h & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : m / 2 ** 24; }; let o;
for (const B of [R.D.bombilla, R.D.bombilla, [1, .8, 1]]) { const t = performance.now(); o = R.reparte(B); console.log('reparte', (performance.now() - t).toFixed(0), 'ms'); }
o = R.reparte(R.D.bombilla); const mira = (n, p) => { let q = 0, m = 1e9; for (let j = 0; j < R.D.nr; j++) { const d = Math.hypot(R.D.rPos[j * 3] - p[0], R.D.rPos[j * 3 + 1] - p[1], R.D.rPos[j * 3 + 2] - p[2]); if (d < m) m = d, q = j; } console.log(n.padEnd(12), [4, 8, 12, 16, 24, 47].map(k => [0, 1, 2].map(c => deM(o.S[(q * R.CUBOS + k) * 4 + c]).toFixed(3)).join('/')).join('  ')); };
mira('techo', [0, 2.6, 0]); mira('bajo mesa', [-.15, 0, .1]); mira('pared', [2, 1.5, .8]); mira('tras sillón', [-1.95, .3, -2.1]);
