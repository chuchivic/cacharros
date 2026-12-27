// Prueba para las gafas: ¿se puede pasar de una experiencia a otra sin salir de la realidad virtual?
// Camino A: cambiar de página y que el navegador conceda seguir dentro (sessiongranted), con carga rápida y lenta.
// Camino B: no cambiar de página. La sesión sigue y pasa a otro lienzo, con otro renderer, como si montara otra demo.
import * as THREE from '../../susto/vendor/three/three.module.js';

const $ = (s) => document.querySelector(s), Q = new URLSearchParams(location.search), CLAVE = 'cacharros.prueba-virtual', IDA = CLAVE + '.ida';
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), otra = (s) => (s === 'azul' ? 'naranja' : 'azul');
const COLOR = { azul: 0x3f7fbf, naranja: 0xd97a35 }, NOMBRE = { A: 'Otra página', L: 'Otra página, lenta', B: 'Misma página' };
const OPCIONES = { requiredFeatures: ['local-floor'], optionalFeatures: ['layers', 'hand-tracking'] };
let sala = Q.get('sala') === 'naranja' ? 'naranja' : 'azul', sesion = null, mundo = null, cambiando = false, ultimo = 'Elige una bola', ctx = null, cambiosB = 0;

// ---- resultados ----
const lee = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) ?? []; } catch { return []; } };
function ensena() { const l = lee(); $('#lista').textContent = l.length ? l.join('\n') : 'Todavía nada.'; }
function apunta(texto) { const l = lee(); l.push(`${new Date().toLocaleTimeString('es')} · ${texto}`); try { localStorage.setItem(CLAVE, JSON.stringify(l.slice(-60))); } catch { /* sin memoria, solo se ve esta vez */ } ensena(); }
const estado = (t) => { $('#estado').textContent = t; };

// ---- sonido: dos notas al llegar ----
async function suena() {
  try { ctx ??= new AudioContext(); await Promise.race([ctx.resume(), espera(700)]); } catch { return 'no'; }
  if (ctx.state !== 'running') return 'no';
  [440, 660].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + 0.05 + i * 0.22; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.45); });
  return 'sí';
}

// ---- una sala ----
function cartel(ancho, alto) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round(1024 * alto / ancho) }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: t }));
  m.escribe = (lineas, px) => { const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#14202c'; x.textAlign = 'center'; x.textBaseline = 'middle'; lineas.forEach((l, i) => { x.font = `${i ? 500 : 700} ${px}px system-ui, sans-serif`; x.fillText(l, 512, c.height / 2 + (i - (lineas.length - 1) / 2) * px * 1.35, 980); }); t.needsUpdate = true; };
  return m;
}
class Mundo {
  constructor(color) {
    this.lienzo = document.body.appendChild(document.createElement('canvas')); const r = this.r = new THREE.WebGLRenderer({ canvas: this.lienzo, antialias: true }); r.setSize(640, 360, false); r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor');
    const e = this.escena = new THREE.Scene(); e.background = new THREE.Color(COLOR[color]).lerp(new THREE.Color(0xffffff), 0.45); this.camara = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 60); this.camara.position.set(0, 1.3, 0); e.add(new THREE.HemisphereLight(0xffffff, COLOR[color], 3));
    e.add(new THREE.Mesh(new THREE.CircleGeometry(6, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: COLOR[color] })), new THREE.GridHelper(12, 12, 0xffffff, 0xffffff));
    // delante de quien llega, mire hacia donde mire y tenga la altura que tenga
    this.mesa = new THREE.Group(); this.mesa.visible = false; e.add(this.mesa); this.cartel = cartel(1.5, 0.5); this.cartel.position.set(0, 0.42, -1.7); this.mesa.add(this.cartel); this.dice();
    this.bolas = ['A', 'L', 'B'].map((k, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), new THREE.MeshLambertMaterial({ color: COLOR[otra(color)] })), n = cartel(0.44, 0.11); b.position.set((i - 1) * 0.5, -0.12, -1.25); b.via = k; n.escribe([NOMBRE[k]], 96); n.position.set((i - 1) * 0.5, -0.33, -1.22); this.mesa.add(b, n); return b; });
    this.rayo = new THREE.Raycaster(); this.manos = [0, 1].map((i) => { const c = r.xr.getController(i), l = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.2, 6).rotateX(Math.PI / 2).translate(0, 0, -0.6), new THREE.MeshBasicMaterial({ color: 0x14202c })); l.visible = false; c.add(l); e.add(c); c.addEventListener('connected', () => { l.visible = true; }); c.addEventListener('disconnected', () => { l.visible = false; }); c.addEventListener('select', () => { const b = this.senala(c); if (b) elige(b.via); }); return c; });
    this.primero = new Promise((ok) => { this.llega = ok; });
  }
  dice() { this.cartel.escribe([`Sala ${this.color ?? sala}`, ultimo], 74); }
  /** La bola a la que apunta, con margen, o la que toca. */
  senala(c) {
    if (this.fuera || !this.mesa.visible) return null; const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), d = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld); this.rayo.set(o, d); let m = null, q = 0.18; const p = new THREE.Vector3();
    for (const b of this.bolas) { const x = this.rayo.ray.distanceToPoint(b.getWorldPosition(p)); if (x < q) { q = x; m = b; } } return m;
  }
  async entra(s) {
    const habia = [...s.inputSources ?? []]; this.espera = 0.4; await this.r.xr.setSession(s);
    // three solo se entera de los mandos cuando aparecen; si la sesión ya venía de otra sala, hay que presentárselos
    if (habia.length) s.dispatchEvent(Object.assign(new Event('inputsourceschange'), { added: habia, removed: [] }));
    this.r.setAnimationLoop(() => {
      if (!this.r.xr.isPresenting) return; const v = this.r.xr.getFrame()?.getViewerPose(this.r.xr.getReferenceSpace());
      if (v && !this.mesa.visible && (this.espera -= 1 / 72) < 0) { const { position: p, orientation: q } = v.transform, d = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)); this.mesa.position.set(p.x, p.y, p.z); this.mesa.rotation.y = Math.atan2(-d.x, -d.z); this.mesa.visible = true; }
      const en = this.manos.map((c) => this.senala(c)); for (const b of this.bolas) b.scale.setScalar(en.includes(b) ? 1.25 : 1);
      this.r.render(this.escena, this.camara); if (v) this.llega();
    });
  }
  /** El renderer viejo sigue oyendo a la sesión hasta que acabe: `fuera` hace que no conteste. */
  quita() { this.fuera = true; this.r.setAnimationLoop(null); this.escena.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.r.dispose(); this.r.forceContextLoss(); this.lienzo.remove(); }
}

// ---- entrar, cambiar y salir ----
async function entra() {
  const s = await navigator.xr.requestSession('immersive-vr', OPCIONES); sesion = s; estado('Estás dentro.');
  s.addEventListener('end', () => { sesion = null; mundo?.quita(); mundo = null; if (!cambiando) { estado('Has salido. Puedes volver a entrar.'); boton('Entrar en las gafas'); } });
  mundo = new Mundo(sala); await mundo.entra(s); await Promise.race([mundo.primero, espera(5000).then(() => { throw new Error('la sesión se abrió, pero no se ve nada'); })]);
}
async function elige(via) {
  if (cambiando) return; cambiando = true; const t0 = Date.now();
  if (via !== 'B') { try { sessionStorage.setItem(IDA, JSON.stringify({ via, t0 })); } catch { /* sin memoria no se sabrá cómo se llegó */ } location.href = `?sala=${otra(sala)}`; return; }
  const viejo = mundo;
  try {
    sala = otra(sala); const nuevo = new Mundo(sala); await nuevo.entra(sesion); await Promise.race([nuevo.primero, espera(5000).then(() => { throw new Error('la sala nueva no llega a verse'); })]);
    mundo = nuevo; viejo.quita(); cambiosB++; document.documentElement.dataset.sala = sala; const son = await suena(); ultimo = `Misma página: dentro, ${seg(t0)}, sonido ${son}`; apunta(`${ultimo} (cambio ${cambiosB} seguido)`); nuevo.dice();
  } catch (e) { apunta(`Misma página: FALLA. ${e.name}: ${e.message}`); await sesion?.end().catch(() => {}); estado('El cambio en la misma página ha fallado. Vuelve a entrar si quieres seguir.'); boton('Entrar en las gafas'); }
  cambiando = false;
}
const seg = (t0) => `${((Date.now() - t0) / 1000).toFixed(1).replace('.', ',')} s`;
function boton(t) { const b = $('#entrar'); b.textContent = t; b.disabled = false; }

/** Al llegar desde la otra sala: ¿deja el navegador seguir dentro? */
async function llega({ via, t0 }) {
  if (via === 'L') await espera(4000); estado('Intentando seguir dentro…'); const aviso = await Promise.race([window.concedida, espera(4000).then(() => false)]);
  try { await entra(); const son = await suena(); ultimo = `${NOMBRE[via]}: dentro, ${seg(t0)}, sonido ${son}`; apunta(`${ultimo}${aviso ? '' : ' (sin aviso del navegador)'}`); mundo?.dice(); }
  catch (e) { await sesion?.end().catch(() => {}); apunta(`${NOMBRE[via]}: SE SALE. Aviso del navegador: ${aviso ? 'sí' : 'no'}. ${e.name}: ${e.message}`); estado('Al cambiar de página te ha echado. Es un resultado: queda apuntado abajo.'); boton('Seguir'); }
}

document.documentElement.dataset.sala = sala; ensena();
$('#entrar').addEventListener('click', async () => { $('#entrar').disabled = true; suena(); try { await entra(); } catch (e) { apunta(`Entrar: FALLA. ${e.name}: ${e.message}`); await sesion?.end().catch(() => {}); estado(`No se ha podido entrar: ${e.message}`); boton('Entrar en las gafas'); } });
$('#copiar').addEventListener('click', async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(`${lee().join('\n')}\n${navigator.userAgent}`); b.textContent = 'Copiado'; } catch { b.textContent = 'No se ha podido copiar'; } setTimeout(() => { b.textContent = 'Copiar'; }, 2000); });
$('#borrar').addEventListener('click', () => { localStorage.removeItem(CLAVE); ensena(); });

let ida = null; try { ida = JSON.parse(sessionStorage.getItem(IDA)); sessionStorage.removeItem(IDA); } catch { /* como si se entrara de nuevas */ }
if (!await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)) estado('Aquí no hay gafas. Abre esta página en el navegador de las gafas.');
else if (ida) await llega(ida);
else { estado('Listo. Ponte cómodo y entra.'); boton('Entrar en las gafas'); }
