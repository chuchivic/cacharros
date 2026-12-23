import fs from 'fs'; import { Deformador } from '../js/cabeza.js'; import { Gesto } from '../js/gesto.js';
const raiz = new URL('../', import.meta.url).pathname;
export function modelo() { const meta = JSON.parse(fs.readFileSync(raiz+'modelo/cabeza.json')), b = fs.readFileSync(raiz+'modelo/cabeza.bin'), buf = b.buffer.slice(b.byteOffset, b.byteOffset+b.length), g = (n, T) => new T(buf, meta.bloques[n][0], meta.bloques[n][1]);
  return { ...meta, posicion: g('posicion', Float32Array), uv: g('uv', Float32Array), vertice: g('vertice', Uint16Array), quads: g('quads', Uint16Array), indices: g('indices', Uint16Array), deltas: g('deltas', Int16Array) }; }
export const nuevoGesto = () => { const m = modelo(), D = new Deformador(m); return new Gesto(D, JSON.parse(fs.readFileSync(raiz+'modelo/puntos.json'))); };
export function traza(base) { const j = JSON.parse(fs.readFileSync(base+'.json')), b = fs.readFileSync(base+'.f32'), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset+b.length)); const c = [];
  for (let i = 0; i < j.n; i++) { const o = i*j.TAM; if (!a[o]) { c.push(null); continue; } const bs = {}; j.nombres.forEach((n, k) => bs[n] = a[o+1435+k]); c.push({ L: a.subarray(o+1, o+1435), w: j.dims[0], h: j.dims[1], bs, t: i*1000/j.fps }); } return c; }
