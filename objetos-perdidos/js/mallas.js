// Las formas vienen hechas del taller, en datos/modelos.bin: así las gafas no tienen que modelar nada al cargar.
// El fichero: longitud de la cabecera (4 bytes), cabecera JSON { nombre: { n, m, lo, tam, x, luz, extra } } y, seguidos, los datos de cada malla.
import * as THREE from 'three';
const M = {}; let datos = null;
export const ATRIBUTOS = [['position', Uint16Array, 3, true], ['normal', Int8Array, 3, true], ['aCol', Uint8Array, 4, true], ['aDe', Uint8Array, 1, false], ['aLuz', Uint8Array, 3, true], ['aX', Int16Array, 4, false]];
export const alinea = (n) => (n + 3) & ~3;
export function lee(buf) {
  const largo = new Uint32Array(buf, 0, 1)[0], cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, largo))); let o = alinea(4 + largo);
  for (const [k, c] of Object.entries(cab)) { const D = {}; for (const [a, T, w] of ATRIBUTOS) { if ((a === 'aLuz' && !c.luz) || (a === 'aX' && !c.x)) continue; D[a] = new T(buf, o, c.n * w); o += alinea(D[a].byteLength); } const I = c.n > 65535 ? Uint32Array : Uint16Array; D.i = new I(buf, o, c.m); o += alinea(D.i.byteLength); M[k] = { ...c, D }; }
  datos = M;
}
export const trae = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`no se ha podido bajar ${url} (${r.status})`); lee(await r.arrayBuffer()); };
/** Una geometría nueva, con lo suyo aparte en `extra`. */
export function malla(nombre) {
  if (!datos?.[nombre]) throw new Error(`falta la forma «${nombre}»: repite taller/hornear.mjs`); const c = M[nombre], g = new THREE.BufferGeometry(), P = new Float32Array(c.n * 3), Q = c.D.position; for (let i = 0; i < Q.length; i++) P[i] = c.lo[i % 3] + Q[i] / 65535 * c.tam[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const N = new Float32Array(c.n * 3); for (let i = 0; i < N.length; i++) N[i] = c.D.normal[i] / 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); const C = new Float32Array(c.n * 4); for (let i = 0; i < C.length; i++) { const v = c.D.aCol[i] / 255; C[i] = i % 4 === 3 ? v * 3 : v * v; } g.setAttribute('aCol', new THREE.BufferAttribute(C, 4)); // el color va en raíz, y lo que luce, entre tres
  g.setAttribute('aDe', new THREE.BufferAttribute(new Float32Array(c.D.aDe), 1)); if (c.luz) g.setAttribute('aLuz', new THREE.BufferAttribute(c.D.aLuz, 3, true)); if (c.x) g.setAttribute('aX', new THREE.BufferAttribute(Float32Array.from(c.D.aX, (v) => v / 2000), 4)); g.setIndex(new THREE.BufferAttribute(c.D.i.slice(), 1)); g.computeBoundingSphere(); return { g, extra: c.extra ?? {} };
}
