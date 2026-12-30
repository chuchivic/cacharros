// node ducha/pruebas/fisica.mjs: la tubería y varios jugadores de mentira, sin pantalla.
// Comprueba que el retraso y el ir y venir salen solos de la simulación, y que con paciencia se consigue.
import { Ducha, VELOCIDAD, IDEAL, FRIA, CALIENTE, GUSTO, mezcla, mandoPara, buena, tarda, lim } from '../js/fisica.js';
import { LARGO, EN_PARED } from '../js/tuberia.js';
let mal = 0; const pide = (q, ok, d = '') => { console.log(ok ? 'bien ' : 'MAL  ', q, d); if (!ok) mal++; }, n = v => +v.toFixed(2);
const corre = LARGO / VELOCIDAD, T = tarda();
pide('la tubería mide lo que se dibuja', LARGO > 4.5 && LARGO < 5.8 && EN_PARED < LARGO, `${n(LARGO)} m a ${n(VELOCIDAD)} m/s`);
pide('el cambio tarda lo que tarda el agua, y algo más por el cobre', T > corre && T < corre * 1.45, `${n(corre)} s el agua, ${n(T)} s el calor`);
{ const d = new Ducha, a = d.salida; d.p = 1; d.paso(corre * .8); pide('antes de llegar no se nota nada', Math.abs(d.salida - a) < .05, `${n(d.salida)}°`); d.paso(20); pide('y al final sale lo que entra', Math.abs(d.salida - CALIENTE) < .2, `${n(d.salida)}°`); }
{ const d = new Ducha(mandoPara(IDEAL)); d.p = 1; d.paso(.6); d.p = 0; d.paso(1.2); const i = d.agua.indexOf(Math.max(...d.agua)); pide('un golpe de grifo es una franja que viaja', d.agua[i] > 44 && i > 100 && d.agua[2] < FRIA + 1 && Math.abs(d.salida - IDEAL) < .5, `${n(d.agua[i])}° a ${n(i / d.N * LARGO)} m`); }
{ const a = mandoPara(GUSTO[0]), b = mandoPara(GUSTO[1]); pide('lo bueno no está en el centro del mando y cabe en un dedo', b < .47 && b - a > .08 && b - a < .14 && Math.abs(mezcla(mandoPara(IDEAL)) - IDEAL) < 1e-9, `${n(a)} a ${n(b)}; el centro da ${n(mezcla(.5))}°`); }

// Jugadores: cada uno mira la piel (o la tubería) 20 veces por segundo y mueve el mando
function juega(mano, seg = 60, p0) { const d = new Ducha(p0), r = { max: 0, min: 99, quema: 0, hiela: 0, gana: null }; let est = 'hiela', bien = 0; for (let t = 0; t < seg; t += .05) { d.p = lim(mano(d, t), 0, 1); d.paso(.05); if (t > 5) { r.max = Math.max(r.max, d.piel); if (r.quema) r.min = Math.min(r.min, d.piel); } if (d.piel > 45 && est != 'quema') { est = 'quema'; r.quema++; } if (d.piel < 29 && est != 'hiela') { est = 'hiela'; r.hiela++; } bien = d.lista ? bien + .05 : 0; if (bien > 1 && r.gana == null) r.gana = n(t); } return r; }
const di = r => `${n(r.max)}° y ${n(r.min)}°; quema ${r.quema}, hiela ${r.hiela}; ${r.gana == null ? 'no lo consigue' : `lo consigue a los ${r.gana} s`}`;
for (const k of [.007, .012, .03]) { const r = juega(d => d.p + (IDEAL - d.piel) * k * .05); pide(`impaciente (${k}): se abrasa, se hiela y no acaba`, r.quema >= 1 && r.hiela >= 1 && r.gana == null, di(r)); }
{ const r = juega(d => d.p + (d.piel < 35 ? .22 : d.piel > 41 ? -.22 : 0) * .05); pide('a tirones: también da bandazos', r.quema >= 2 && r.hiela >= 1, di(r)); }
{ let sig = 0; const r = juega((d, t) => { if (t < sig) return d.p; sig = t + T + 2; return buena(d.piel) ? d.p : d.p + (mandoPara(IDEAL) - mandoPara(d.piel)) * .6; }); pide('poco y esperando: lo consigue sin quemarse', r.gana != null && r.gana < 40 && !r.quema, di(r)); }
{ const r = juega(d => buena(d.entrada) ? d.p : d.p + (d.entrada < IDEAL ? .01 : -.01)); pide('mirando lo que entra en la tubería: a la primera', r.gana != null && r.gana < 10 && !r.quema, di(r)); }
// La cadena del váter: si no se toca, vuelve sola
{ const d = new Ducha(mandoPara(IDEAL)); let M = 0; for (let t = 0; t < 25; t += .05) { d.fria = t < 6 ? .4 : 1; d.paso(.05); M = Math.max(M, d.piel); } pide('alguien tira de la cadena: quema, y se arregla solo', M > 45 && d.lista, `${n(M)}°, luego ${n(d.piel)}°`); }
process.exitCode = mal ? 1 : 0; console.log(mal ? `${mal} mal` : 'todo bien');
