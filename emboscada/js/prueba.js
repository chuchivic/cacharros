// Banco de pruebas del prototipo: ?t=&alto=&lado=&noche=&lamp=&rival=x,z,inclina,giro&cam=&mira=&fov=&titulo=&jugada=&texto=
import { crearSala } from './sala.js'; import { crearLinea, movimientos } from './partida.js';
const q = new URLSearchParams(location.search), n = (k, d) => +(q.get(k) ?? d), v = (k, d) => (q.get(k) ?? d).split(',').map(Number);
Promise.all(['400 40px "League Gothic"', '400 17px "Libre Franklin"', '600 17px "Libre Franklin"'].map((f) => document.fonts.load(f))).finally(() => {
  const S = crearSala(document.querySelector('canvas'), n('calidad', 2)); S.mide(); S.coloca(crearLinea(movimientos()), n('t', 0)); S.cam.fov = n('fov', 52); S.cam.updateProjectionMatrix(); S.cam.position.set(...v('cam', '0,9.5,20')); S.cam.lookAt(...v('mira', '0,4.2,-8'));
  S.ambiente({ alto: n('alto', 24), lado: n('lado', -12), tarde: n('tarde', 0), noche: n('noche', 0), lampara: n('lamp', 0), rival: v('rival', '9,-13,0.05,0') }); for (const k of ['titulo', 'jugada', 'texto']) document.getElementById(k).innerHTML = q.get(k) ?? ''; S.pinta(); S.pinta(); document.title = 'listo';
});
