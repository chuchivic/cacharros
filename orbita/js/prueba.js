// Banco de pruebas del prototipo: ?t=jugada&min=minuto&rumbo=&baja=&alto=&cam=x,y,z&mira=x,y,z&fov=&lamp=&fuera=
import { crearNave } from './nave.js'; import { estado, orienta, PASOS, VUELTA } from './orbita.js'; import { crearLinea, movimientos } from './partida.js';
const q = new URLSearchParams(location.search), n = (k, d) => +(q.get(k) ?? d), v = (k, d) => (q.get(k) ?? d).split(',').map(Number);
// La línea de arriba: cuatro vueltas como las dibuja un mapa, encendidas donde hay radio
function hud() {
  const m = n('min', 12671), A = PASOS[0][0] - 22, B = A + VUELTA * 4, W = 100, y = (t) => 6 - 4.6 * estado(t).lat / 51.7; let l = '', r = ''; for (let k = 0; k <= 240; k++) { const t = A + (B - A) * k / 240; l += `${k ? 'L' : 'M'}${(k / 240 * W).toFixed(2)} ${y(t).toFixed(2)}`; }
  for (const [a, b] of PASOS) for (let k = 0; k <= 12; k++) { const t = a + (b - a) * k / 12; r += `${k ? 'L' : 'M'}${((t - A) / (B - A) * W).toFixed(2)} ${y(t).toFixed(2)}`; }
  document.querySelector('#linea').innerHTML = `<path d="${l}" stroke="#ffffff70" stroke-width=".35"/><path d="${r}" stroke="#ff4a2b" stroke-width="1.1"/><circle cx="${(m - A) / (B - A) * W}" cy="${y(m)}" r="1.3" fill="#fff"/>`;
  for (const k of ['titulo', 'jugada', 'texto', 'estado']) document.getElementById(k).innerHTML = q.get(k) ?? '';
}
Promise.all(['600 20px "Golos Text"', '800 20px Unbounded', '500 20px Unbounded'].map((f) => document.fonts.load(f))).finally(() => {
  const N = crearNave(document.querySelector('canvas'), n('calidad', 2), () => { N.mide(); const e = estado(n('min', 12671)), o = orienta(e, n('rumbo', 0), n('baja', 20)); N.fuera.visible = !!n('fuera', 0); N.dentro.visible = !N.fuera.visible; if (N.fuera.visible) { N.fuera.rotation.set(...v('gira', '0.5,0.5,0.9')); }
    N.coloca(crearLinea(movimientos()), n('t', 0), 4); N.tab.rotation.set(...v('tab', '0,0,0')); N.cam.fov = n('fov', 36); N.cam.updateProjectionMatrix(); N.cam.position.set(...v('cam', '0,7,13')); N.cam.lookAt(...v('mira', '0,2,0')); N.ambiente(e, o, n('alto', 0.12), n('lamp', 0.3), 4); N.tierra.u.uSenal.value = n('senal', 0); { const a = v('antena', '45.2,33.4').map((x) => x * Math.PI / 180); N.tierra.u.uAntena.value.set(Math.cos(a[0]) * Math.cos(a[1]), Math.sin(a[0]), -Math.cos(a[0]) * Math.sin(a[1])); N.tierra.u.uT.value = 1.4; } hud(e); N.pinta(); N.pinta(); document.title = `listo ${e.lat.toFixed(0)} ${e.lon.toFixed(0)} sol ${e.alturaSol.toFixed(0)}`; });
});
