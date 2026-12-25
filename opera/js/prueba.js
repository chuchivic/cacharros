// Prototipo: solo los planos clave, sin recorrido. Toca, o usa las flechas, para pasar al siguiente.
import { crearEscena } from './escena.js';
import { encuadre } from './camara.js';
import { crearLinea, movimientos, cerco, suave } from './partida.js';
import { PLANOS } from './planos.js';

const q = new URLSearchParams(location.search), calidad = q.has('calidad') ? +q.get('calidad') : 1; let n = +(q.get('plano') || 0);
await Promise.all([document.fonts.load('600 20px Besley'), document.fonts.load('20px "Libre Caslon Text"')]);
const E = crearEscena(document.querySelector('#lienzo'), calidad), L = crearLinea(movimientos()), mate = cerco(L.fen[L.total]);
let visto = -1, extra = {};
function pon(k, mas = {}) { n = (k + PLANOS.length) % PLANOS.length; extra = mas; visto = -1; }
function cuadro(ms) {
  const P = { ...PLANOS[n], ...extra }, v = E.W / E.H < 0.8, foto = { cx: 0, cy: 0, ...P.foto, ...(v ? P.vertical : {}) };
  const s = E.coloca(L, P.t), casillas = P.cerco ? mate.casillas.map((c) => ({ ...c, v: P.cerco })) : [];
  E.marca.borra(2); E.marca.borra(3); for (const c of casillas) E.marca.pon(c.propia ? 3 : 2, c.n, c.v);
  E.ambiente({ reloj: q.has('quieto') ? 1 : ms / 1000, sala: 1, candilejas: 1, luna: 1, telon: 0, congela: 0, brillo: { x: 0, z: 0, v: 0 }, ...P.aire, cerco: casillas }); E.pasaMarcas(1);
  encuadre(E.cam, E.W, E.H, foto, null, null); E.pinta(s || visto !== n); visto = n; requestAnimationFrame(cuadro);
}
addEventListener('resize', () => E.mide()); addEventListener('pointerup', (e) => pon(n + (e.clientX < innerWidth / 3 ? -1 : 1))); addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') pon(n + 1); if (e.key === 'ArrowLeft') pon(n - 1); });
E.mide(); requestAnimationFrame(cuadro); document.body.classList.remove('cargando'); window.opera = { E, L, pon, PLANOS, suave };
