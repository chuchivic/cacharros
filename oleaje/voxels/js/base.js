// Estado, dirección, lienzo y cámara. Los nombres y valores de partida son los de ../../ (ver «Versiones de Oleaje» en ../../../README.md).
const $ = id => document.getElementById(id);
if (!window.THREE) { $('load').textContent = 'No se pudo cargar el motor 3D. Recarga la página.'; throw new Error('three'); }
const V3 = THREE.Vector3;
const MOB = Math.min(innerWidth, innerHeight) <= 760;
const S = { scene: 'mar', mode: 'cam', light: 'tarde', wind: 0.7, swell: 1, foam: 1, dir: 200, rain: false, rainAuto: false, quality: MOB ? 0 : 1, sound: true,
  // sólo de la piscina de cubitos
  start: 'calma', color: 'agua', g: 9.8, flip: 0.92, size: 0.95, paused: false };
const Q0 = S.quality; // calidad de partida en este aparato
// Además de los parámetros compartidos, para pruebas: ?t=segundos (congela el oleaje)  ?ui=0 (sin panel)  ?dyn=0 (resolución fija)
const QS = new URLSearchParams(location.search);
const qNum = k => { const v = QS.get(k); return v !== null && v !== '' && isFinite(+v) ? +v : null; };
const T_FIX = qNum('t');

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch (err) { $('load').innerHTML = 'Tu navegador no ha podido iniciar los gráficos 3D (WebGL).<br>Cierra la pestaña y vuelve a abrirla, o prueba en otro navegador.'; throw err; }
renderer.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); $('lost').hidden = false; });
renderer.autoClear = false; renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('stage').appendChild(renderer.domElement);
const gl = renderer.getContext();
// el mar y las rocas se calculan en texturas de coma flotante (WebGL2); sin ellas queda la piscina, que va en el procesador
const canSea = renderer.capabilities.isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
const scene = new THREE.Scene();
const cam = { th: 0.6, ph: 0.12, d: 26, look: new V3(0, 1, 0) };
// n: columnas por lado de cada nivel; sim: celdas de aguas someras en el mar; rN/rsub: celdas y subpasos en las rocas; spl: cubitos que saltan;
// res: celdas de la piscina a lo ancho (la primera es la de partida; baja sola si el procesador no llega)
const QUAL = [
  { n: 96, dpr: 1.25, cres: 128, nw: 24, sim: 192, rN: 192, rsub: 3, spl: 500, rain: 500, res: [24, 20, 16], shadow: 1024 },
  { n: 128, dpr: 1.5, cres: 256, nw: 32, sim: 256, rN: 256, rsub: 3, spl: 1600, rain: 1400, res: [32, 28, 24, 20], shadow: 1024 },
  { n: 176, dpr: 2, cres: 256, nw: 48, sim: 320, rN: 320, rsub: 4, spl: 3000, rain: 2400, res: [44, 40, 32, 24], shadow: 2048 }
];
