// node tostada/pruebas/fisica.mjs: cientos de caídas sin pantalla. Comprueba que la explicación sale sola del simulador.
import { tira } from '../js/fisica.js';
let mal = 0; const pide = (q, ok, d) => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; };
// el empuje normal del juego va de 0,27 a 0,33 m/s; el manotazo, de 1,35 a 2
const lote = (h, a, b) => { const n = 60, r = { buenas: 0, giro: 0, paradas: 0, seg: 0 }; for (let i = 0; i < n; i++) { const t = tira(h, a + (b - a) * i / (n - 1)); r.buenas += t.buena / n; r.giro += t.alLlegar / (2 * Math.PI) / n; r.paradas += t.fase == 'quieta'; r.seg = Math.max(r.seg, t.t); } return r; };
const di = r => `${Math.round(r.buenas * 100)} % bien, ${r.giro.toFixed(2)} vueltas, ${r.seg.toFixed(1)} s como mucho`;
let r = lote(.75, .27, .33); pide('mesa normal: media vuelta y por la mantequilla', r.buenas < .02 && r.giro > .45 && r.giro < .7, di(r));
r = lote(2.8, .27, .33); pide('a 2,8 m: la vuelta entera y por el lado bueno', r.buenas > .98 && r.giro > .9 && r.giro < 1.2, di(r));
r = lote(.75, 1.35, 2); pide('de un manotazo: casi no gira', r.buenas > .9 && r.giro < .25, di(r));
for (const h of [.16, .3, .5, 1, 1.3, 1.6, 2, 2.4, 3.2]) { r = lote(h, .27, .33); pide(`a ${h} m todas se paran`, r.paradas == 60 && r.seg < 5, di(r)); }
process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
