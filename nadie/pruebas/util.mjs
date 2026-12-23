import fs from 'fs'; import { Deformador } from '../js/cabeza.js'; import { Gesto } from '../js/gesto.js';
const raiz = new URL('../', import.meta.url).pathname;
const QUIEN = process.env.PERSONA || '';   // PERSONA=ella para medir con la otra cara
export function modelo() { const meta = JSON.parse(fs.readFileSync(raiz+'modelo/cabeza.json')), b = fs.readFileSync(raiz+'modelo/cabeza.bin'), buf = b.buffer.slice(b.byteOffset, b.byteOffset+b.length), g = (n, T) => new T(buf, meta.bloques[n][0], meta.bloques[n][1]);
  const m = { ...meta, posicion: g('posicion', Float32Array), uv: g('uv', Float32Array), vertice: g('vertice', Uint16Array), quads: g('quads', Uint16Array), indices: g('indices', Uint16Array), deltas: g('deltas', Int16Array) };
  if (QUIEN) { const o = JSON.parse(fs.readFileSync(raiz+`modelo/${QUIEN}/ojos.json`)), p = fs.readFileSync(raiz+`modelo/${QUIEN}/posicion.bin`); m.quien = QUIEN; m.posicion = new Float32Array(p.buffer.slice(p.byteOffset, p.byteOffset+p.length)); for (const k of 'ID') m.ojos[k] = { ...m.ojos[k], ...o[k] }; } return m; }
export const nuevoGesto = () => { const m = modelo(), D = new Deformador(m); return new Gesto(D, JSON.parse(fs.readFileSync(raiz+'modelo/puntos.json'))); };
export function traza(base) { const j = JSON.parse(fs.readFileSync(base+'.json')), b = fs.readFileSync(base+'.f32'), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset+b.length)); const c = [];
  for (let i = 0; i < j.n; i++) { const o = i*j.TAM; if (!a[o]) { c.push(null); continue; } const bs = {}; j.nombres.forEach((n, k) => bs[n] = a[o+1435+k]); c.push({ L: a.subarray(o+1, o+1435), w: j.dims[0], h: j.dims[1], bs, t: i*1000/j.fps }); } return c; }
