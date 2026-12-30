// La vuelta: dos rectas y dos curvas, en el sentido de una rotonda. De metros recorridos a sitio y rumbo.
import { VUELTA } from './trafico.js'; const { PI, sin, cos } = Math;
export const R = 15, L = (VUELTA - 2 * PI * R) / 2, ANCHO = 5.4, ENTRA = 15;
// d: metros hacia dentro
export function sitio(s, d = 0) {
  s = ((s % VUELTA) + VUELTA) % VUELTA; const r = R - d, h = L / 2; if (s < L) return [r, h - s, 0, -1]; s -= L; const a = s / R; if (a < PI) return [r * cos(a), -h - r * sin(a), -sin(a), -cos(a)]; s -= PI * R; if (s < L) return [-r, -h + s, 0, 1]; const b = (s - L) / R; return [-r * cos(b), h + r * sin(b), sin(b), cos(b)]; }
// Cuánto está metido hacia dentro el que se incorpora: e, metros que le faltan
export const dentro = (e, T) => { const k = e / T; return 7.5 * k * k * (3 - 2 * k); };
