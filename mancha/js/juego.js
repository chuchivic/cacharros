// Las reglas, sin pintura ni pantalla.
// Tubos: 0 amarillo, 1 rojo, 2 azul. Colores: los tres tubos y sus mezclas, 3 naranja, 4 verde, 5 violeta.
export const N = 10, CASILLAS = N * N, MARGEN = 4;
export const NOMBRE = ['amarillo', 'rojo', 'azul', 'naranja', 'verde', 'violeta'];
export const mezcla = (a, b) => a === b ? a : a + b + 2;

export const VECINAS = Array.from({ length: CASILLAS }, (_, i) => { const x = i % N, y = i / N | 0;
  return [x && i - 1, x < N - 1 && i + 1, y && i - N, y < N - 1 && i + N].filter((v, j) => [x, x < N - 1, y, y < N - 1][j]); });

const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// La mancha: las casillas unidas a la esquina, en orden de cercanía. lejos[i] es a cuántos pasos está, o -1
export function mancha(g) {
  const lejos = new Int16Array(CASILLAS).fill(-1), cola = [0]; lejos[0] = 0;
  for (let c = 0; c < cola.length; c++) for (const v of VECINAS[cola[c]]) if (lejos[v] < 0 && g[v] === g[0]) { lejos[v] = lejos[cola[c]] + 1; cola.push(v); }
  return { cola, lejos };
}
// Tocar un tubo. Devuelve el estado nuevo, o null si no cambiaría nada
export function toca({ g, ultimo }, tubo) {
  const color = mezcla(ultimo, tubo); if (color === g[0] && tubo === ultimo) return null;
  const h = g.slice(); if (color !== g[0]) for (const i of mancha(g).cola) h[i] = color;
  return { g: h, ultimo: tubo };
}
export const ganado = g => g.every(c => c === g[0]);

export function tablero(semilla) {
  const r = azar(semilla), g = Uint8Array.from({ length: CASILLAS }, () => r() * 6 | 0); g[0] = r() * 3 | 0;
  return { g, ultimo: g[0] };
}
// Cuántos movimientos tarda alguien que planifica: guarda las 60 mejores jugadas de cada vuelta. Da siempre lo mismo para el mismo tablero
export function resuelve(inicio, ancho = 60) {
  let frente = [{ ...inicio, pasos: [] }];
  for (let m = 1; m < 80; m++) {
    const vistos = new Set(), sigue = [];
    for (const e of frente) for (let t = 0; t < 3; t++) {
      const s = toca(e, t); if (!s) continue;
      const clave = t + String.fromCharCode(...s.g); if (vistos.has(clave)) continue; vistos.add(clave);
      const n = mancha(s.g).cola.length, pasos = [...e.pasos, t]; if (n === CASILLAS) return pasos;
      sigue.push({ ...s, n, pasos });
    }
    frente = sigue.sort((a, b) => b.n - a.n).slice(0, ancho);
  }
  return null;
}
