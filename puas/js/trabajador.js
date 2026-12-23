// Hilo aparte para la física: la imagen nunca espera al líquido.
import { Mundo, L } from './mundo.js';
import { NC } from './fluido.js';
let m = null, n = 256; const cola = [];   // lo que llega mientras carga la física se atiende después
const simd = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

self.onmessage = async ({ data: d }) => {
  if (d.t === 'inicio') {
    n = d.n;
    const url = new URL(simd() ? '../fisica/fluido.wasm' : '../fisica/fluido-basico.wasm', import.meta.url);
    const mod = await WebAssembly.compile(await (await fetch(url)).arrayBuffer());
    m = new Mundo(mod, n); if (d.escena) m.escena(d.escena);
    for (const d of cola.splice(0)) self.onmessage({ data: d });
    return postMessage({ t: 'listo', simd: simd() });
  }
  if (!m) return void cola.push(d);
  if (d.t === 'escena') return m.escena(d.id);
  if (d.t === 'dedo') return void m.dedo(d.id, d.x, d.y, d.tipo, d.pol, d.fijo);
  if (d.t === 'soltar') return m.soltar(d.id);
  if (d.t === 'quitar') { const i = m.imanes.get(d.id); if (i) { i.fijo = false; i.viva = false; } return; }
  if (d.t === 'limpiar') { for (const i of m.imanes.values()) { i.fijo = false; i.viva = false; } return; }
  if (d.t === 'fuerza') { m.fuerza = d.v; if (d.toque) m.sinTocar = Math.min(m.sinTocar, 0); return; }
  if (d.t === 'mus') { Object.assign(m.mus, d.v); return; }
  if (d.t === 'coreo') { m.tCoreo = d.v; m.sinTocar = 99; m.mezcla = 1; return; }
  if (d.t === 'cuadro') {
    const t0 = performance.now();
    for (let i = 0; i < (d.veces || 1); i++) m.avanza(d.ds, d.pasos);
    const h = m.f.copiar('h', new Float32Array(d.buf || n * n * 4)), T = m.T.slice();
    const g = new Float32Array(m.gotas.length * 7); m.gotas.forEach((q, i) => g.set([q.x, q.y, q.z, q.vx, q.vy, q.vz, q.vol], i * 7));
    const im = []; for (const [id, q] of m.imanes) im.push({ id, x: q.x, y: q.y, amp: q.amp, pol: q.pol, tipo: q.tipo, fijo: !!q.fijo, ang: q.ang });
    let foco = null, s = 0, fx = 0, fy = 0, mh = 0;                       // dónde mirar: centro de las púas más altas
    for (let i = 0; i < m.nPicos; i++) { const w = Math.max(0, m.f.pk[i * 4 + 2] - 2) ** 2; s += w; fx += w * m.f.pk[i * 4]; fy += w * m.f.pk[i * 4 + 1]; mh = Math.max(mh, m.f.pk[i * 4 + 2]); }
    if (s > 1) foco = [fx / s, fy / s, mh];
    const golpes = m.golpes || 0, saltos = m.saltos || 0; m.golpes = m.saltos = 0;
    postMessage({ t: 'cuadro', h, T, g, im, foco, nac: m.nac.slice(0, 48), picos: m.nPicos, energia: m.energia, golpes, saltos, solo: m.mezcla, musB: m.musB, vol: m.volumen() / m.v0, ms: performance.now() - t0, duo: m.duo && m.duo.fase, escena: m.esc }, [h.buffer, T.buffer, g.buffer]);
  }
};
