// Medidas del cuerpo de la gente, en metros. Las usan el taller (para modelarla) y gente.js (para moverla).
export const HUESO = { base: 0, pecho: 1, cabeza: 2, brazoD: 3, anteD: 4, manoD: 5, brazoI: 6, anteI: 7, manoI: 8, muslo: 9, pie: 10 }; // D: su derecha, a la izquierda de quien mira
export const TIPO = { nada: 0, pupila: 1, parpado: 2, ceja: 3, boca: 4, dedo: 5, mojado: 6 };
export const CUERPO = { cadera: 0.86, pecho: 0.10, cuello: [0, 0.385, 0.004], hombro: [0.158, 0.315, 0], brazo: 0.215, ante: 0.205, muslo: 0.34, espinilla: 0.36 };
export const CARA = { ojo: [0.038, 0.142, 0.0905], ro: 0.0265, ceja: [0.040, 0.186], boca: [0, 0.066], centro: [0, 0.122, 0.008], radio: [0.100, 0.122, 0.106] };
