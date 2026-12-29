// node sabana/pruebas/fisica.mjs — la sábana cae, se queda puesta aunque te muevas, no se estira, no se mete dentro y sale de un manotazo.
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => k == 'getImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : o[k] ?? (() => ({ addColorStop() {} })), set: (o, k, v) => (o[k] = v, true) }) }) };
const { Sabana } = await import('../js/sabana.js'), { Cuerpo } = await import('../js/cuerpo.js'), { Maniqui } = await import('../js/maniqui.js');
let mal = 0; const di = (ok, t) => { console.log(ok ? '  bien' : '  MAL ', t); if (!ok) mal++; };
for (const lado of [34, 48, 58]) {
  console.log('malla de', lado); const C = new Cuerpo(), M = new Maniqui(), dt = 1 / 60; let s = null, T = 0, ms = 0, nf = 0;
  const pasa = (seg, op = {}) => { for (let i = 0; i < seg * 60; i++) { M.cuerpo(C, dt, .46); T += dt; const a = performance.now(); s.mueve(dt, C, { brisa: .12, t: T, ...op }); ms += performance.now() - a; nf++; } };
  M.cuerpo(C, dt, .46); s = new Sabana(lado, (u, v) => [u, 0, v]); s.lanza(C.cabeza[0], .75, .02);
  const estira = () => { let p = 0; const l = []; for (let e = 0; e < s.m1; e++) { const a = s.ia[e] * 3, b = s.ib[e] * 3, r = Math.hypot(s.x[a] - s.x[b], s.x[a + 1] - s.x[b + 1], s.x[a + 2] - s.x[b + 2]) / s.lar[e]; l.push(r); p += r; } l.sort((a, b) => a - b); return [l[l.length * .99 | 0], p / s.m1]; };
  const dentro = () => { let n = 0; for (let k = 0; k < s.N; k++) for (const q of C.palos) { const b = q.b.map((v, i) => v - q.a[i]), x = [0, 1, 2].map(i => s.x[k * 3 + i] - q.a[i]), t = Math.max(0, Math.min(1, (x[0] * b[0] + x[1] * b[1] + x[2] * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2))); if (Math.hypot(...x.map((v, i) => v - b[i] * t)) < q.ra + (q.rb - q.ra) * t - .008) { n++; break; } } return n / s.N; };
  const centro = () => { let y = 0; for (let k = 0; k < s.N; k++) y += s.x[k * 3 + 1]; return y / s.N; };
  pasa(2); di(s.tapa(C.cabeza) > .7, `a los 2 s tapa la cara (${s.tapa(C.cabeza).toFixed(2)})`); let e = estira(); di(e[0] < 1.15 && e[1] < 1.04, `no se estira (99 % de los hilos por debajo de ${e[0].toFixed(2)}, media ${e[1].toFixed(3)})`); di(dentro() < .02, `no se mete dentro (${(dentro() * 100).toFixed(1)} %)`);
  pasa(20); di(s.tapa(C.cabeza) > .7, `22 s después, moviéndose, sigue puesta (${s.tapa(C.cabeza).toFixed(2)})`); di(dentro() < .02, `sigue por fuera (${(dentro() * 100).toFixed(1)} %)`);
  let y0 = centro(); pasa(1, { soplo: 1 }); const y1 = centro(); di(y1 > y0 + .05, `soplar la levanta (${(y1 - y0).toFixed(2)} m)`); pasa(2.5); di(s.tapa(C.cabeza) > .6, `y vuelve a su sitio (${s.tapa(C.cabeza).toFixed(2)})`);
  for (let i = 0; i < 6; i++) s.empapa(0, 0, 1.5, 1); y0 = centro(); pasa(2); di(s.agua > .5 && s.tapa(C.cabeza) > .6, `empapada pesa más y sigue (${s.agua.toFixed(2)})`);
  s.manotazo([.1, .1, .1], [3, .5, 0], true); pasa(1.6); di(s.tapa(C.cabeza) < .35, `un manotazo se la quita (${s.tapa(C.cabeza).toFixed(2)})`); console.log(`  ${(ms / nf).toFixed(2)} ms por fotograma`);
}
process.exit(mal ? 1 : 0);
