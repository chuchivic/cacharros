// El tiempo dentro del reloj. Cada pieza guarda "su" hora: si falta una rueda, las que van detrás se quedan
// donde estaban, como en el reloj de verdad.
import { TAU } from './perfiles.js';
import { V, FECHA, SEMANA, giroEstrella, DIA } from './calibre.js';

// quién mueve a quién
export const PADRE = { rotor: null, inter: 'rotor', segundos: 'inter', tercera: 'segundos', centro: 'tercera', canon: 'centro', minuteria: 'canon', horas: 'minuteria', reenvio: 'horas', h24: 'reenvio', arrFecha: 'horas', arrDia: 'horas', fecha: 'arrFecha', dia: 'arrDia' };
export const CADENA = Object.keys(PADRE);
const ELECTRICO = ['pila', 'circuito', 'cuarzo', 'bobina', 'estator', 'rotor'];   // sin una de estas no hay impulso que valga

export const ahora = (d = new Date()) => { const s = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; return { s, mes: d.getDate(), sem: d.getDay() }; };

export class Hora {
  constructor() { this.t = {}; this.falta = new Set(); this.ponerEn(ahora()); }
  ponerEn({ s, mes, sem }) { const e = Math.floor(s); for (const k of CADENA) this.t[k] = e; this.t.fecha = mes * DIA + e; this.t.dia = sem * DIA + e; }
  get conMotor() { return !ELECTRICO.some(p => this.falta.has(p)); }
  // adelanta dt segundos de reloj a todo lo que siga conectado
  avanzar(dt) { const va = {}; for (const k of CADENA) { va[k] = !this.falta.has(k) && (PADRE[k] === null || va[PADRE[k]]); if (va[k]) this.t[k] += dt; } }
  // la corona mueve del cañón en adelante; el tren no se entera
  desdeCanon(dt) { const va = {}; for (const k of CADENA) { va[k] = !this.falta.has(k) && (k === 'canon' || va[PADRE[k]]); if (va[k]) this.t[k] += dt; } }
  angulo(k, extra = 0) {
    const t = this.t[k] + (this.mueve(k) ? extra : 0);
    if (k === 'fecha') return giroEstrella(FECHA, t); if (k === 'dia') return giroEstrella(SEMANA, t);
    return ((t * V[k]) % 1) * TAU;
  }
  mueve(k) { for (let q = k; q; q = PADRE[q]) if (this.falta.has(q)) return false; return true; }
  // lo que marcan las agujas, en segundos del día (0…43200) y su desfase con la hora real
  get marca() { return ((this.t.canon % 3600) + 3600) % 3600 + Math.floor(((this.t.horas % 43200) + 43200) % 43200 / 3600) * 3600; }
  desfase(r = ahora()) { const e = (a, m) => a - m * Math.round(a / m); return Math.max(Math.abs(e(this.t.segundos - r.s, 60)), Math.abs(e(this.t.canon - r.s, 3600)), Math.abs(e(this.t.horas - r.s, 43200)), Math.abs(e(this.t.h24 - r.s, DIA)), Math.abs(e(this.t.fecha - r.mes * DIA - r.s, 31 * DIA)), Math.abs(e(this.t.dia - r.sem * DIA - r.s, 7 * DIA))); }
  get fechaMarcada() { const d = Math.floor(this.t.fecha / DIA) % 31; return d <= 0 ? d + 31 : d; }
  get diaMarcado() { return ((Math.floor(this.t.dia / DIA) % 7) + 7) % 7; }
}
