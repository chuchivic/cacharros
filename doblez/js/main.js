import * as THREE from 'three';
import { C, L, W, FIN, T, U, punto, arriba, giro, dobla, tramos, mideCielo, toca } from './pliegue.js';
import { ciudad, suelo, rios, resplandor, material, profundidad, preparaChoques, choca, TORRES, ALTO, SALTO } from './ciudad.js';
import { trafico, Pajaros, cielo, lluvia, Polvo, Fuegos, pelota } from './vida.js';
import { persona, paraguas, Hilo, gato, cuna, mesa } from './gente.js';
import { Sonido } from './sonido.js';

const $ = s => document.querySelector(s), lienzo = $('#lienzo'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, dedo = matchMedia('(pointer:coarse)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mezcla = (a, b, k) => a + (b - a) * k, tope = (v, a, b) => Math.min(b, Math.max(a, v)), suave = t => { t = tope(t, 0, 1); return t * t * (3 - 2 * t); }, MAX = 2.95;

// ── El cuento ──
// tipo: sin nada, dos azoteas que se tocan y Ada salta; 'sombra', que al rayo de sol lo tape algo; 'pelota', rodarla cuesta abajo hasta Ada; 'anillo', juntar las dos puntas.
// de/sale/a: torre donde está Ada, desde la que salta y a la que llega. quien: quién habla allí. ejes: los ríos que hacen falta. fin: con qué frase acaba la tanda.
const DRON = { cam: { s: -90, y: 104, ps: 190, py: 4 }, cerrada: { s: -150, y: 88, ps: 120, py: 92 } };
const NIVELES = [
  { de: 'ada', sale: 'ada', a: 'bruno', ejes: [0], cuento: 'Ada se ha encontrado un paraguas. Será de Bruno, que vive al otro lado del río.', pista: 'Dobla la ciudad: arrástrala hacia arriba.', ayuda: 'Sigue tirando hasta que se junten las dos azoteas.', dice: 'Gracias, pero no es mío. Pregúntale a mi abuela.', voz: 150, cam: { s: -80, y: 98, ps: 165, py: 6 }, cerrada: { s: -120, y: 62, ps: 120, py: 74 } },
  { de: 'bruno', sale: 'bruno', a: 'abuela', ejes: [1], cuento: 'La abuela vive pasado el segundo río.', pista: 'Tira de la ciudad que hay más allá.', ayuda: 'Coge la ciudad por detrás del segundo río y súbela.', dice: '¿Mío? Qué va. Es de la chica del tejado verde.', voz: 230, cam: { s: 92, y: 92, ps: 335, py: 6 }, cerrada: { s: 60, y: 62, ps: 295, py: 74 } },
  { de: 'abuela', sale: 'pasarela', a: 'vecina', ejes: [0, 1], cuento: 'El tejado verde está en la otra punta de la ciudad.', pista: 'Esta vez hay que doblar por los dos ríos.', ayuda: 'Levanta primero lo de aquí, casi de pie. Luego echa el resto encima, como un techo.', dice: '¡Mi paraguas! Pero si vives aquí al lado.', voz: 300, ...DRON, fin: 'Has doblado la ciudad entera para no andar dos calles.' },
  { tipo: 'sombra', a: 'abuela', ejes: [0, 1], cuento: 'El nieto de la abuela no se duerme: le da el sol en la cara.', pista: 'Dobla la ciudad para hacerle sombra.', ayuda: 'Inclina su barrio hasta dar la espalda al sol. Con los dos ríos es más fácil.', dice: 'Chsss… Ya duerme.', voz: 230, ...DRON },
  { de: 'rosa', sale: 'rosa', a: 'morada', quien: 'gato', huye: 'turquesa', ejes: [0], mx: 20, cuento: 'El gato de la abuela se ha escapado por los tejados.', pista: 'Junta las azoteas para que Ada llegue hasta él.', ayuda: 'Dobla por el primer río.', dice: '¡Fu!', voz: 0, cam: { s: -80, y: 98, ps: 165, py: 6 }, cerrada: { s: -120, y: 62, ps: 120, py: 74 } },
  { de: 'morada', sale: 'morada', a: 'turquesa', quien: 'gato', huye: 'abuela', ejes: [1], mx: 20, cuento: 'El gato ha cruzado el segundo río.', pista: 'Que no se te escape.', ayuda: 'Dobla por el segundo río.', dice: '¡Fu!', voz: 0, luego: { a: 'abuela', dice: 'Déjalo, hija. Ya ha vuelto él solo.', voz: 230 }, cam: { s: 92, y: 92, ps: 335, py: 6 }, cerrada: { s: 60, y: 62, ps: 295, py: 74 } },
  { tipo: 'pelota', ejes: [1, 0], cuento: 'Se ha escapado la pelota de la feria. Hoy no hay tranvías.', pista: 'Inclina la ciudad para que ruede hasta Ada. Sin pasarse.', ayuda: 'Levanta un poco lo del fondo y, cuando la pelota cruce el río, el barrio del medio.', dice: '¡La tengo!', voz: 260, ...DRON },
  { tipo: 'sombra', a: 'vecina', ejes: [0, 1], cena: true, cuento: 'Bruno ha hecho una cena con velas en el tejado verde. Pero es de día.', pista: 'Haz que se haga de noche ahí.', ayuda: 'Cierra la ciudad por los dos ríos, como una tienda de campaña.', dice: 'Ahora sí que lucen.', voz: 300, ...DRON },
  { tipo: 'anillo', ejes: [0, 1], cuento: 'El tranvía está harto de llegar al final y dar la vuelta.', pista: 'Junta las dos puntas de la ciudad.', ayuda: 'Dobla por los dos ríos hasta cerrar un triángulo.', ...DRON, fin: 'Una ciudad sin principio ni final. El tranvía, encantado.' },
];
// Con qué ángulos se tocan las dos azoteas de cada nivel
const punta = (n, t, o) => punto(TORRES[n].x, ALTO + SALTO, TORRES[n].s, o, t), pa = V(), pb = V(), lejos = (n, t) => n.tipo == 'anillo' ? punto(0, 0, 0, pa, t).distanceTo(punto(0, 0, FIN, pb, t)) : n.tipo ? 1e9 : punta(n.sale, t, pa).distanceTo(punta(n.a, t, pb));
for (const n of NIVELES) { if (n.tipo && n.tipo != 'anillo') continue; let m = [0, 0], d = 1e9, paso = .05; const mira = (a, b) => { const e = lejos(n, [a, b]); if (e < d) { d = e; m = [a, b]; } }; if (n.ejes.length > 1) { for (let a = 1; a < 2.3; a += paso) for (let b = 1; b < 2.3; b += paso) mira(a, b); } else for (let a = 0; a < 2.9; a += paso) n.ejes[0] ? mira(0, a) : mira(a, 0);
  while (paso > 1e-4) { const [a, b] = m, q = d; for (const i of n.ejes) for (const e of [-paso, paso]) i ? mira(a, b + e) : mira(a + e, b); if (d >= q) paso /= 2; } n.sol = m; n.error = d; }
// Las casas que estorbarían al doblar se quedan más bajas: ninguna llega a la mitad del hueco
const distA = (p, r) => { const c = Math.cos(r.a), n = Math.sin(r.a), k = tope((p.u - r.u) * c + (p.v - r.v) * n, -30, r.s1 - r.s0 + 30); return Math.hypot(p.u - r.u - k * c, p.v - r.v - k * n); };
const limita = b => NIVELES.some(n => { if (!n.sol) return false; const r = tramos(n.sol), k = b.s0 < C[0] ? 0 : b.s0 < C[1] ? 1 : 2; return [b.s0, b.s1].some(s => { const p = dobla(s, b.h, n.sol); return r.some((q, j) => j != k && distA(p, q) < b.h + 3); }); });

// ── La escena ──
const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, 2, 1600); esc.fog = new THREE.Fog('#f2a985', 380, 1500);
const SOL = V(-.74, .52, .43).normalize(), sol = new THREE.DirectionalLight('#ffd2a0', 5); sol.castShadow = true; sol.shadow.mapSize.setScalar(dedo ? 2048 : 4096); sol.shadow.bias = -.0006; sol.shadow.normalBias = .35; esc.add(sol, sol.target); const relleno = new THREE.HemisphereLight('#cfe0ff', '#c98f78', 2.6); esc.add(relleno);
const obra = ciudad(limita); preparaChoques(obra.techos);
for (const g of [suelo(), obra.geo]) { const m = new THREE.Mesh(g, material()); m.customDepthMaterial = profundidad(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; esc.add(m); }
const luces = resplandor(obra.farolas), pajaros = new Pajaros(), agua = lluvia(), polvo = new Polvo(), fuegos = new Fuegos(), coches = trafico(), RP = 3.2, bola = pelota(RP), META = 92, diana = new THREE.Group(); esc.add(cielo(SOL), rios(SOL), coches, luces, pajaros.m, agua, polvo.m, fuegos.g, bola, diana);
[[7, '#d9402e'], [5.4, '#fff6e2'], [3.8, '#d9402e'], [2.1, '#fff6e2']].forEach(([q, c], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(q, 36).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -2 - i })); m.position.set(0, .14 + i * .03, -META); m.receiveShadow = true; diana.add(m); });
const G = { ada: persona({ ropa: '#f3bf2f', pelo: '#3a211a', mono: true, falda: true, piernas: '#2c3f63' }), bruno: persona({ ropa: '#2d6ca8', pelo: '#2a1f1c', boina: '#8e3a2c' }), abuela: persona({ ropa: '#8a4a86', pelo: '#e6e2de', mono: true, falda: true, piernas: '#d8b49a' }), vecina: persona({ ropa: '#2f9a6b', pelo: '#a8481f', melena: true, falda: true, piel: '#f3c6a4' }) }, michi = gato(), nene = cuna(), cena = mesa(), par = paraguas(), hilo = new Hilo(); for (const k in G) esc.add(G[k]); esc.add(michi, nene, cena); esc.add(hilo.m); G.ada.brazos[1].add(par); par.position.y = -.76;
const fantasma = new THREE.Mesh(hilo.m.geometry, new THREE.MeshBasicMaterial({ color: '#ff2f24', transparent: true, opacity: .28, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); fantasma.frustumCulled = false; fantasma.renderOrder = 7; esc.add(fantasma);
const son = new Sonido();

// ── Estado ──
let tPapel = 0, modo = 'juega', nivel = 0, tm = 0, tNivel = 0, meta = [0, 0], vel = [0, 0], elegido = 0, tiempo = 0, calle = false, casa = 'ada', movio = true, tocado = false, amago = 0, girada = 0, alza = 0, zoom = 1, abre = 0, llega = 9, susto = 0, vMedia = 0, foco = null, enSombra = 0, rodando = { s: 398, v: 0, e: 'quieta', t: 0, p: V(), u: V() }, fuga = { de: 'pasarela', a: 'pasarela', t: 9 };
const n = () => NIVELES[nivel];
const papel = $('#papel'), escribe = (a, b) => { $('#cuento').textContent = a; $('#pista').textContent = b; $('#pista').hidden = !b; papel.classList.remove('fuera', 'plegado'); tPapel = 0; };
const globo = $('#globo'); let habla = null; const di = (quien, t, voz) => { habla = quien; globo.textContent = t; globo.classList.add('ve'); son.habla(voz, Math.min(14, t.length / 4 | 0)); }, calla = () => { habla = null; globo.classList.remove('ve'); };
const HILO = '#ff2f24', ORO = '#ffcf3a', quien = N => N.quien == 'gato' ? michi : G[N.quien || N.a] || G.ada;
const guarda = v => { try { localStorage.setItem('doblez', v); } catch { } }, guardado = () => { try { return +localStorage.getItem('doblez') || 0; } catch { return 0; } };
function empieza(i) { nivel = i; const N = n(); modo = 'juega'; tm = tNivel = enSombra = 0; foco = null; N.avisado = false; meta = [0, 0]; tocado = false; calla(); escribe(N.cuento, N.pista); elegido = N.ejes[0]; casa = N.de || 'ada'; girada = alza = 0; zoom = 1; i && guarda(i);
  hilo.m.visible = fantasma.visible = N.tipo != 'pelota'; for (const m of [hilo.m, fantasma]) m.material.color.set(N.tipo == 'sombra' ? ORO : HILO); if (N.quien == 'gato' && !NIVELES[i - 1]?.huye) fuga = { de: N.a, a: N.a, t: 9 }; else if (N.quien != 'gato') fuga = { de: 'pasarela', a: 'pasarela', t: 9 }; coloca(N); }
function coloca(N) { const p = N?.tipo == 'pelota'; coches.tranvias.visible = !p; bola.visible = diana.visible = p; nene.visible = N?.tipo == 'sombra' && !N.cena; cena.visible = !!N?.cena; par.visible = !!N && nivel < 3; if (p) suelta0(); }
function reinicia() { $('#fin').hidden = true; agua.visible = false; empieza(0); }
function acaba() { const u = nivel == NIVELES.length - 1; $('#fin-t').textContent = n().fin; $('#fin').classList.toggle('ultimo', u); $('#sigue').hidden = u; $('#otra').hidden = !u; $('#libre').classList.toggle('fuerte', u); $('#fin').hidden = false; guarda(u ? 0 : nivel + 1); }

// ── La pelota: baja por donde la calle se inclina, roza en lo llano y, si el suelo se da la vuelta, se cae ──
const suelta0 = () => { Object.assign(rodando, { s: 398, v: 0, e: 'quieta', t: 0 }); bola.quaternion.identity(); };
function falla(t) { rodando.e = 'mal'; rodando.t = 0; meta = [0, 0]; escribe(n().cuento, t); }
function rueda(dt) {
  const b = rodando; b.t += dt; if (b.e == 'cae') { b.u.y -= 45 * dt; b.p.addScaledVector(b.u, dt); bola.position.copy(b.p); if (b.t > 1.5) falla('Se ha caído. Más suave.'); son.rueda(0); return; }
  if (b.e == 'mal') { if (b.t > .8 && Math.max(...T) < .06) suelta0(); else if (b.t > .8) meta = [0, 0]; } if (b.e == 'quieta' && tocado && b.t > .2) { b.e = 'rueda'; b.t = 0; }
  if (b.e == 'rueda') { for (let i = 0; i < 4; i++) { const h = dt / 4, a = dobla(b.s).a, g = -30 * Math.sin(a); if (Math.cos(a) < -.05) { punto(0, RP, b.s, b.p); b.u.copy(punto(0, RP, b.s + b.v * .02, V())).sub(b.p).multiplyScalar(50); b.e = 'cae'; b.t = 0; return; } if (Math.abs(b.v) < .4 && Math.abs(g) < 4) b.v = 0; else { b.v += (g - b.v * .28) * h; b.v -= Math.sign(b.v) * Math.min(Math.abs(b.v), 4 * h); } b.s += b.v * h; bola.rotateOnWorldAxis(EX, b.v * h / RP); }
    if (Math.abs(b.v) > .5) b.t = 0; if (Math.abs(b.s - META) < 9 && Math.abs(b.v) < 34) { b.e = 'llega'; logro(.2); son.golpe(.35); } else if (b.s < 4) { punto(0, RP, b.s, b.p); b.u.set(0, 4, -b.v); b.e = 'cae'; b.t = 0; } else if (b.s < C[0] && b.v == 0 && b.t > .7) falla('Se ha quedado corta. Otra vez, con más ganas.'); }
  if (b.e == 'llega') b.s += (META - b.s) * Math.min(1, dt * 6); punto(0, RP + .15, b.s, bola.position); son.rueda(b.e == 'rueda' ? Math.abs(b.v) : 0);
}
const EX = V(1, 0, 0);
function logro() { modo = 'logro'; tm = 0; gesto = null; calle && $('#calle').click(); girada = 0; zoom = 1; papel.classList.add('fuera'); }

// ── La mano: decide lo que hay bajo el dedo. La ciudad de más allá de un río se dobla; el cielo y lo de aquí giran la vista ──
const rayo = new THREE.Raycaster(), dedos = new Map(); let gesto = null;
const bajo = e => { rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return toca(rayo.ray.origin, rayo.ray.direction); };
lienzo.addEventListener('pointerdown', e => { son.abre(); lienzo.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size == 2) { const [a, b] = [...dedos.values()]; gesto = { tipo: 'pinza', d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }; return; } if (dedos.size > 2) return; const t = bajo(e); gesto = { tipo: t && t.i ? 'dobla' : t ? 'duda' : 'gira', k: t ? Math.max(0, t.i - 1) : 0, x: e.clientX, y: e.clientY }; if (gesto.tipo == 'dobla') elegido = gesto.k; });
lienzo.addEventListener('pointermove', e => { const p = dedos.get(e.pointerId); if (!p || !gesto) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (gesto.tipo == 'pinza') { const l = [...dedos.values()]; if (l.length > 1) zoom = tope(gesto.z * gesto.d / Math.max(20, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)), .5, 1.5); return; }
  if (gesto.tipo == 'duda') { const a = Math.abs(e.clientX - gesto.x), b = Math.abs(e.clientY - gesto.y); if (a + b < 8) return; gesto.tipo = b > a ? 'dobla' : 'gira'; if (b > a) { elegido = gesto.k = n().ejes.includes(0) || modo == 'libre' ? 0 : 1; } }
  if (gesto.tipo == 'dobla') { if (modo != 'juega' && modo != 'libre') return; tocado = true; papel.classList.add('plegado'); meta[gesto.k] = tope(meta[gesto.k] - dy / innerHeight * 3.3, 0, MAX); }
  else { girada = tope(girada - dx / innerWidth * 2.2, -1.5, 1.5); alza = tope(alza + dy / innerHeight * 1.4, -.55, .8); } });
const suelta = e => { dedos.delete(e.pointerId); if (!dedos.size) gesto = null; else if (gesto?.tipo == 'pinza') gesto = { tipo: 'nada' }; };
for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, suelta);
lienzo.addEventListener('wheel', e => { e.preventDefault(); zoom = tope(zoom * Math.exp(e.deltaY * .0011), .5, 1.5); }, { passive: false });
const teclas = new Set(); addEventListener('keydown', e => { if (e.target.closest?.('button,a')) return; if (!e.key.startsWith('Arrow')) return; e.preventDefault(); son.abre(); teclas.add(e.key); if (e.key == 'ArrowLeft') elegido = 0; if (e.key == 'ArrowRight') elegido = 1; }); addEventListener('keyup', e => teclas.delete(e.key));
$('#sonido').onclick = e => { const b = e.currentTarget, si = b.getAttribute('aria-pressed') != 'true'; b.setAttribute('aria-pressed', si); son.abre(); son.calla(!si); };
$('#calle').onclick = e => { calle = !calle; son.abre(); girada = alza = 0; zoom = 1; const b = e.currentTarget, t = calle ? 'Volver arriba' : 'Bajar a la calle'; b.setAttribute('aria-pressed', calle); b.setAttribute('aria-label', t); b.title = t; };
$('#libre').onclick = () => { $('#fin').hidden = true; modo = 'libre'; tm = 0; foco = null; calla(); coloca(null); casa = 'ada'; fuga = { de: 'pasarela', a: 'pasarela', t: 9 }; meta = [0, 0]; hilo.m.visible = fantasma.visible = false; girada = alza = 0; escribe('La ciudad es tuya.', 'Se dobla por los dos ríos. Baja a la calle y mira arriba.'); setTimeout(() => modo == 'libre' && papel.classList.add('fuera'), 6000); };
$('#otra').onclick = reinicia; $('#sigue').onclick = () => { $('#fin').hidden = true; empieza(nivel + 1); };

// ── Física del doblez: pesa, frena y, si dos casas se tocan, no pasa de ahí ──
function pliega(dt) {
  const juega = modo == 'juega' || modo == 'libre'; if (juega) { if (teclas.has('ArrowUp') || teclas.has('ArrowDown')) { meta[elegido] = tope(meta[elegido] + (teclas.has('ArrowUp') ? 1 : -1) * dt * .9, 0, MAX); tocado = true; papel.classList.add('plegado'); } }
  if (llega < 3.6) { llega += dt; if (tocado) llega = 9; else { const k = 1 - suave((llega - .5) / 3); meta = [1.5 * k, 1.15 * k]; } }
  if (modo == 'juega' && n().sol) { // cerca de la buena, tira sola
    const N = n(), d = lejos(N, T), R = N.ejes.length > 1 ? 46 : 25; if (d < R && tocado) { const k = 1 - Math.exp(-dt * 5 * (1.15 - d / R)); for (const i of N.ejes) meta[i] += (N.sol[i] - meta[i]) * k; } }
  let rapido = 0; for (const i of [0, 1]) { const obj = meta[i] + (i == elegido && modo == 'juega' ? amago * .16 : 0), a = (obj - T[i]) * 34 - vel[i] * 9.5; vel[i] = tope(vel[i] + a * dt, -1.5, 1.5); let v = tope(T[i] + vel[i] * dt, 0, MAX); if (Math.abs(v - T[i]) < 1e-5) continue; const t = [...T]; t[i] = v;
    const c = v > T[i] || i == 0 ? choca(t) : null; if (c && !choca(T)) { if (Math.abs(vel[i]) > .12) { son.golpe(Math.min(1, Math.abs(vel[i]) * 1.4)); polvo.salta(punto(c.x, c.h, c.s), .8); pajaros.asusta(.7); } vel[i] *= -.18; meta[i] = T[i]; continue; }
    T[i] = v; rapido = Math.max(rapido, Math.abs(vel[i])); movio = true; }
  vMedia += (rapido - vMedia) * Math.min(1, dt * 8); susto -= dt; if (rapido > .3) { pajaros.asusta(dt * 1.6); if (susto < 0) { son.palomas(); susto = 7; } }
  U.uAgarra.value.set(...[0, 1].map((k, j) => mezcla(j ? U.uAgarra.value.y : U.uAgarra.value.x, gesto?.tipo == 'dobla' && gesto.k == k ? 1 : modo == 'juega' && n().ejes.includes(k) ? .22 + .18 * Math.sin(tiempo * 3) : 0, 1 - Math.exp(-dt * 7))));
}
const Lz = new THREE.Matrix4(), caja = new THREE.Box3(), q3 = V();
function sombras() { // la cámara del sol se ajusta a la forma de ahora
  U.uT.value.set(...T); mideCielo(); Lz.lookAt(SOL, V(0, 0, 0), V(0, 1, 0)); const inv = Lz.clone().invert(); caja.makeEmpty(); for (let s = 0; s <= FIN; s += 20) for (const x of [-W, W]) for (const h of [-8, 38]) caja.expandByPoint(punto(x, h, s, q3).applyMatrix4(inv));
  const m = caja.getCenter(V()), t = caja.getSize(V()), c = sol.shadow.camera; q3.copy(m).applyMatrix4(Lz); sol.target.position.copy(q3); sol.position.copy(q3).addScaledVector(SOL, t.z / 2 + 20); c.left = -t.x / 2; c.right = t.x / 2; c.top = t.y / 2; c.bottom = -t.y / 2; c.near = 1; c.far = t.z + 40; c.updateProjectionMatrix(); sol.target.updateMatrixWorld(); r.shadowMap.needsUpdate = true;
}

// ── La gente ──
const Y = V(0, 1, 0), qg = new THREE.Quaternion(), qy = new THREE.Quaternion();
const pie = (t, dx, ds, o) => punto(TORRES[t].x + dx, ALTO + .13, TORRES[t].s + ds, o);
function planta(g, t, dx, ds, mira) { pie(t, dx, ds, g.position); giro(TORRES[t].s, g.quaternion).multiply(qy.setFromAxisAngle(Y, mira)); }
const respira = (g, t, k) => { g.cuerpo.position.y = Math.abs(Math.sin(t * 2.1 + k)) * .05; g.cabeza.rotation.z = Math.sin(t * 1.3 + k) * .06; };
const saluda = (g, t, k) => { g.brazos[0].rotation.z = -(2.6 + Math.sin(t * 7) * .35) * k - .25 * (1 - k); };
// El gato: sentado en su azotea o dando brincos por los tejados hacia la siguiente
function minino(dt, l) { const f = fuga, a = TORRES[f.de], b = TORRES[f.a], k = f.a == 'abuela' ? -1 : 1; f.t += dt; const t = tope(f.t / 2.6, 0, 1), corre = t < 1 && f.de != f.a, s = mezcla(a.s, b.s + 1.6 * k, t), x = mezcla(a.x, b.x, t); punto(x, ALTO + .13 + (corre ? Math.abs(Math.sin(t * Math.PI * 4)) * 11 : 0), s, michi.position); giro(s, michi.quaternion).multiply(qy.setFromAxisAngle(Y, corre ? Math.PI : l ? l * (Math.PI / 2 - .55 * k) : .1)); michi.patas.forEach((p, i) => { p.rotation.x = corre ? Math.sin(tiempo * 16 + (i & 1) * 2.4) * .9 : 0; }); michi.cola.rotation.z = Math.sin(tiempo * 2.6) * .35; }
let sombra = false; const pMeta = V(), alSol = V(), finRayo = V();
function gente(dt) {
  const N = n(), A = G.ada; const cine = modo != 'juega' && modo != 'libre', F = foco || N.a, lf = TORRES[F] ? Math.sign(TORRES[F].x) : 1;
  for (const k of ['bruno', 'abuela', 'vecina']) { const t = k == 'bruno' && cena.visible ? 'vecina' : k, d = t != k ? -1 : 1; planta(G[k], t, 0, 1.6 * d * (cena.visible && t == 'vecina' ? 1.25 : 1), cine && F == t ? lf * (Math.PI / 2 - .55 * d) : .1); respira(G[k], tiempo, k.length); saluda(G[k], tiempo, modo == 'juega' && N.a == k && !N.quien && !N.tipo ? 1 : 0); }
  if (nene.visible) { planta(nene, 'abuela', 0, -1.1, lf * Math.PI / 2); nene.rotateZ(Math.sin(tiempo * 1.8) * .13); } if (cena.visible) { planta(cena, 'vecina', 0, 0, lf * Math.PI / 2); cena.llama.scale.setScalar(1 + .2 * Math.sin(tiempo * 17) * Math.sin(tiempo * 7)); }
  minino(dt, cine && F == fuga.a ? lf : 0);
  respira(A, tiempo, 0); let ab = 0;
  if (modo == 'salto') { const lado = Math.sign(TORRES[N.a].x), via = N.sale != N.de, anda = via ? 1.5 : 0, t0 = tm - .55, t = tope((t0 - anda) / 2.1, 0, 1);
    if (t0 < anda) { const f = suave(t0 / anda), a = TORRES[N.de], b = TORRES[N.sale]; punto(mezcla(a.x, b.x, f), ALTO + .13, mezcla(a.s, b.s, f) - 1.6, A.position); giro(TORRES[N.sale].s, A.quaternion).multiply(qy.setFromAxisAngle(Y, a.x == b.x ? Math.PI : Math.PI / 2)); A.pies.forEach((p, i) => p.rotation.x = Math.sin(tiempo * 13 + i * Math.PI) * .7 * (f < 1 ? 1 : 0)); }
    else { const f = suave(t), a = pie(N.sale, 0, -1.6, V()), b = pie(N.a, 0, -1.6, V()), qa = giro(TORRES[N.sale].s, new THREE.Quaternion()), qb = giro(TORRES[N.a].s, new THREE.Quaternion()), g = suave((t - .12) / .7); A.quaternion.slerpQuaternions(qa, qb, g).multiply(qy.setFromAxisAngle(Y, mezcla(Math.PI / 2 * lado, Math.PI * 2 + lado * (Math.PI / 2 + .55), suave(t)))); A.position.lerpVectors(a, b, f); // gira alrededor de la barriga, no de los pies
      const m = V(0, 2.3, 0); A.position.add(m.clone().applyQuaternion(qa).multiplyScalar(4 * f * (1 - f) * .6)).add(m.clone().applyQuaternion(qb).multiplyScalar(4 * f * (1 - f) * .6)).sub(m.clone().applyQuaternion(A.quaternion).multiplyScalar(4 * f * (1 - f) * .6)); A.pies.forEach((p, i) => p.rotation.x = (i ? -.8 : .7) * Math.sin(Math.PI * t)); ab = suave(t / .16) * (1 - suave((t - .93) / .07)); } }
  else if (N.tipo == 'pelota' && modo != 'libre') { punto(0, .2, META - 9, A.position); giro(META, A.quaternion).multiply(qy.setFromAxisAngle(Y, Math.PI)); A.pies.forEach(p => p.rotation.x = 0); }
  else { planta(A, casa, 0, -1.6, cine && F == casa ? lf * (Math.PI / 2 + .55) : .1); A.pies.forEach(p => p.rotation.x = 0); if (modo == 'fin' && nivel == 2) ab = suave(tm - .4); }
  abre += (ab - abre) * Math.min(1, dt * 12); par.abre(abre); A.brazos[1].rotation.z = mezcla(.3, 2.75, abre); if (N.tipo == 'pelota' && modo != 'libre') { A.brazos[1].rotation.z = 2.3 + Math.sin(tiempo * 7) * .3; A.brazos[0].rotation.z = -A.brazos[1].rotation.z; } else A.brazos[0].rotation.z = -.25; par.rotation.z = mezcla(-.62, -2.75, abre); par.rotation.x = mezcla(.25, 0, abre);
  // el hilo va de la mano de Ada a la de quien toca
  if (hilo.m.visible && N.tipo == 'sombra') { const a = N.cena ? cena : nene; a.updateMatrixWorld(); pMeta.set(N.cena ? 0 : -.3, 1.4, 0).applyMatrix4(a.matrixWorld); const h = toca(alSol.copy(pMeta).addScaledVector(SOL, .5), SOL); sombra = !!h; finRayo.copy(pMeta).addScaledVector(SOL, h ? Math.min(h.k, 260) : 260); hilo.pon((t, o) => o.lerpVectors(pMeta, finRayo, t), cam.position, tiempo, h ? .7 : 1.25 + .2 * Math.sin(tiempo * 5)); fantasma.material.opacity = h ? .12 : .28; }
  else if (hilo.m.visible && N.tipo == 'anillo') { hilo.pon((t, o) => { punto(0, 2.5, 1, alSol); punto(0, 2.5, FIN - 1, finRayo); const d = alSol.distanceTo(finRayo), k = 4 * t * (1 - t); o.lerpVectors(alSol, finRayo, t); o.y += k * Math.min(d * .2, 75) * tope((d - 20) / 200, 0, 1); return o; }, cam.position, tiempo); }
  else if (hilo.m.visible) { const a = V(.5, 1.7, .3).multiplyScalar(1.75).applyQuaternion(A.quaternion).add(A.position), g = quien(N), b = V(-.5, 2.2, .2).multiplyScalar(1.75).applyQuaternion(g.quaternion).add(g.position), via = N.sale != N.de && modo == 'juega' ? punto(TORRES[N.sale].x, ALTO + 4.5, TORRES[N.sale].s) : null, c = via || a, d = c.distanceTo(b), ua = arriba(TORRES[N.sale].s), ub = arriba(TORRES[N.a].s), al = Math.min(d * .16, 34) * tope((d - 14) / 50, 0, 1);
    const cur = (t, o) => { if (via && t < .12) return o.lerpVectors(a, via, t / .12); if (via) t = (t - .12) / .88; const k = 4 * t * (1 - t); o.lerpVectors(c, b, t).addScaledVector(ua, al * k * (1 - t)).addScaledVector(ub, al * k * t); o.x += Math.sin(t * 9 + tiempo * 1.7) * k * Math.min(1.2, d * .02); return o; }; hilo.pon(cur, cam.position, tiempo, .85 + .15 * Math.sin(tiempo * 4)); }
}

// ── La cámara ──
const cp = V(), cq = new THREE.Quaternion(), Mx = new THREE.Matrix4(), ojo = V(), ve = V(), up = V(0, 1, 0), vista = { listo: false };
function objetivo() {
  const N = n(), alto = innerHeight > innerWidth;
  if (modo == 'vuelta') { const s = ((tm - .6) * FIN / 9.5 + 30 + FIN) % FIN; punto(-.6, 8.5, s, ojo); punto(-.6, 7.5, (s + 17) % FIN, ve); arriba((s + 6) % FIN, up); return alto ? 84 : 70; }
  if (modo == 'logro' && N.tipo == 'pelota') { up.set(0, 1, 0); ve.set(0, 5, -META + 5); ojo.set(9, 13, -META - (alto ? 30 : 24)); return alto ? 50 : 42; }
  if (modo == 'logro' || foco) { const F = foco || N.a, l = Math.sign(TORRES[F].x), D = (alto ? 33 : 27) * zoom; arriba(TORRES[F].s, up); punta(F, T, ve).addScaledVector(up, -1.5); ojo.copy(ve).addScaledVector(V(l, 0, 0), D).addScaledVector(up, 3.5).addScaledVector(V(0, -up.z, up.y), D * (.35 + girada)); return alto ? 48 : 42; }
  if (modo == 'salto' || modo == 'habla' || modo == 'fin' && N.tipo != 'anillo') { const via = N.sale != N.de, t = modo == 'salto' ? tm - .55 - (via ? 1.5 : 0) : 9, f = calma ? 1 : suave((t - .3) / 1.7), a = punta(N.sale, T, pa), b = punta(N.a, T, pb), l = Math.sign(TORRES[N.a].x), ua = arriba(TORRES[N.sale].s), ub = arriba(TORRES[N.a].s), g = f * Math.PI; ve.lerpVectors(a, b, .5).addScaledVector(ub, -f * 1.5);
    // el cenit de la cámara gira con ella: al final Ada está de pie y es la ciudad la que se ha dado la vuelta
    const ang = v => Math.atan2(v.z, v.y); let d = ang(ub) - ang(ua); if (d < 0) d += Math.PI * 2; const h = ang(ua) + d * f; up.set(0, Math.cos(h), Math.sin(h)); const D = (alto ? 33 : 27) * (modo == 'fin' ? 1.25 : 1) * zoom, fr = V(0, -up.z, up.y); ojo.copy(ve).addScaledVector(V(l, 0, 0), D).addScaledVector(up, 3.5).addScaledVector(fr, D * (.35 + girada)); if (modo == 'fin') ve.addScaledVector(up, alto ? -4 : 0); return alto ? 48 : 42; }
  const f = suave(Math.max(T[0], T[1] * (N.ejes[0] == 1 || modo == 'libre' ? 1 : .6)) / 2.3); up.set(0, 1, 0);
  if (calle) { ojo.set(0, 5.6, 14); punto(0, 5.6, 34, ojo); const a = -girada * 1.3, b = tope(.1 + f * .55 + alza * 1.5, -.5, 1.45); ve.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).add(ojo); return alto ? 82 : 66; }
  const A = modo == 'libre' ? NIVELES[2] : N, a = A.cam, b = A.cerrada, m = k => mezcla(a[k], b[k], f); ve.set(N.mx || 0, m('py'), -m('ps')); ojo.set(-8 + (N.mx || 0), m('y'), -m('s')).sub(ve); const lado = N.ejes.length > 1 || modo == 'libre' ? suave((T[0] + T[1] - 2) / 1.35) : 0; if (lado) { ve.lerp(q3.set(0, 78, -118), lado); ojo.set(-8, m('y'), -m('s')).lerp(V(235, 105, 95), lado).sub(ve); } const z = zoom * (alto ? 1 + lado * .12 : .86); ojo.multiplyScalar(z); const R = Math.hypot(ojo.x, ojo.z), az = Math.atan2(ojo.x, ojo.z) + girada, el = tope(Math.atan2(ojo.y, R) + alza, -.5, 1.4), D = ojo.length(); ojo.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(D).add(ve); if (modo == 'fin' && alto) ve.y -= 62; return alto ? 62 : 48;
}
function camara(dt) { const fov = objetivo(); Mx.lookAt(ojo, ve, up); cq.setFromRotationMatrix(Mx); const cine = modo == 'salto' && tm > 1.1 || modo == 'vuelta' && tm > 1.2, k = !vista.listo || calma ? 1 : 1 - Math.exp(-dt * (cine ? 9 : modo == 'salto' ? 4.2 : gesto ? 7 : 2.6)); cam.position.lerp(ojo, k); cam.quaternion.slerp(cq, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); vista.listo = true; }

// ── El hilo de los hechos ──
let sonado = 0, cohete = 0;
function cuento(dt) {
  tm += dt; const N = n(); if (papel.classList.contains('plegado') && (tPapel += dt) > 2.5) papel.classList.add('fuera');   // el papel no estorba mientras se dobla
  if (modo == 'juega') { tNivel += dt; if (tNivel > 22 && !N.avisado) { N.avisado = true; escribe(N.cuento, N.ayuda); } const quieta = Math.max(...vel.map(Math.abs)) < .25;
    if (N.tipo == 'pelota') rueda(dt); else if (N.tipo == 'sombra') { enSombra = sombra && tocado && quieta ? enSombra + dt : 0; if (enSombra > 1) { logro(); hilo.m.visible = fantasma.visible = false; N.cena ? son.fin() : son.nana(); } }
    else if (N.tipo == 'anillo') { if (tocado && quieta && lejos(N, T) < 2) { logro(); modo = 'vuelta'; meta = [...N.sol]; hilo.m.visible = fantasma.visible = false; son.encaja(); son.campana(); polvo.salta(punto(0, 2, 2), 1.4); pajaros.asusta(1); cohete = 1.5; } }
    else if (tocado && lejos(N, T) < 1.1 && quieta) { modo = 'salto'; tm = 0; sonado = 0; gesto = null; calle && $('#calle').click(); girada = 0; zoom = 1; papel.classList.add('fuera'); son.encaja(); polvo.salta(punta(N.a, T, pb).clone()); pajaros.asusta(.8); N.ejes.forEach(i => { meta[i] = N.sol[i]; }); } }
  else if (modo == 'salto') { const t = tm - .55 - (N.sale != N.de ? 1.5 : 0); if (t > 0 && !sonado) { sonado = 1; son.salta(); } if (t > 2 && sonado == 1) { sonado = 2; son.aterriza(); hilo.m.visible = fantasma.visible = false; } if (t > 2.15) { casa = N.a; modo = 'habla'; tm = 0; hilo.m.visible = fantasma.visible = false; di(quien(N), N.dice, N.voz); if (N.quien == 'gato') son.miau(); if (nivel == 2) son.fin(); } }
  else if (modo == 'habla') { if (N.huye) { if (tm > .9 && fuga.a != N.huye) { fuga = { de: N.a, a: N.huye, t: 0 }; calla(); son.palomas(); } if (N.luego && tm > 3.4 && !foco) { foco = N.luego.a; } if (N.luego && tm > 4.4 && !habla) di(G[foco], N.luego.dice, N.luego.voz); if (tm > (N.luego ? 8 : 2.6)) empieza(nivel + 1); }
    else if (tm > 3.6) { calla(); if (!N.fin) empieza(nivel + 1); else { modo = 'fin'; tm = 0; agua.visible = true; } } }
  else if (modo == 'logro') { if (N.tipo == 'pelota') rueda(dt); if (tm > 1 && tm < 3 && !habla) di(quien(N), N.dice, N.voz); if (tm > 5) empieza(nivel + 1); }
  else if (modo == 'vuelta') { if (tm > 10.6) { modo = 'fin'; tm = 0; son.fin(); } }
  else if (modo == 'fin') { if (tm > 2.4 && $('#fin').hidden) acaba(); }
  if (N.tipo == 'anillo' && (modo == 'vuelta' || modo == 'fin') && !document.hidden && (cohete -= dt) < 0) { cohete = .45 + Math.random() * .8; const p = V(); for (const s of [60, 235, 400]) p.addScaledVector(punto(0, 0, s, V()), 1 / 3); fuegos.tira(p.add(V((Math.random() - .5) * 90, (Math.random() - .3) * 45, (Math.random() - .5) * 60))); son.petardo(); }
  const no = modo == 'fin' || modo == 'vuelta' ? 1 : modo == 'logro' && N.tipo == 'sombra' ? .72 : 0, ll = modo == 'fin' && nivel == 2 ? 1 : 0; U.uNoche.value += (no - U.uNoche.value) * Math.min(1, dt * .9); U.uLluvia.value += (ll - U.uLluvia.value) * Math.min(1, dt * .8); if (!ll && U.uLluvia.value < .02) agua.visible = false; const q = U.uNoche.value; sol.intensity = 5 * (1 - q * .93); sol.color.set('#ffd2a0').lerp(new THREE.Color('#7f9cff'), q); relleno.intensity = mezcla(2.6, 1.2, q); esc.fog.color.set('#f2b089').lerp(new THREE.Color('#252444'), q);
}
function bocadillo() { if (!habla) return; const p = V(0, 3.05, 0).multiplyScalar(1.75).applyQuaternion(habla.quaternion).add(habla.position).addScaledVector(up, habla == michi ? -1.6 : 0).project(cam), w = globo.offsetWidth / 2 + 8, x = tope((p.x + 1) / 2 * innerWidth, w, innerWidth - w); globo.style.transform = `translate(${x}px,${(1 - p.y) / 2 * innerHeight - 12}px) translate(-50%,-100%)`; }

function mide() { const w = innerWidth, h = innerHeight; r.setPixelRatio(ppp); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); luces.material.uniforms.uAlto.value = polvo.m.material.uniforms.uAlto.value = h * ppp; for (const m of fuegos.l) m.material.uniforms.uAlto.value = h * ppp; }
let ppp = Math.min(devicePixelRatio || 1, 2); addEventListener('resize', mide); mide();
function avanza(dt) { tiempo += dt; U.uTiempo.value = tiempo; pliega(dt); if (movio) { sombras(); movio = false; } cuento(dt); gente(dt); pajaros.mueve(dt, tiempo, cam.position); polvo.mueve(dt); fuegos.mueve(dt); camara(dt); bocadillo(); const f = Math.min(1, Math.max(...T) / 2.4); son.dobla(vMedia, f, dt, f, U.uNoche.value); }
const dibuja = () => r.render(esc, cam);
empieza(0); window.Amago?.(lienzo, g => { amago = g; }, { puede: () => modo == 'juega' && llega > 3.6 && Math.max(...T) < .05 && !gesto });
// Al llegar, la ciudad viene doblada y se abre: así se ve de qué va
if (!calma) { T[0] = meta[0] = 1.5; T[1] = meta[1] = 1.15; llega = 0; }
const quieta = new URLSearchParams(location.search).has('quieta'); { const g = guardado(); if (!quieta && g > 2 && g < NIVELES.length) empieza(g); } let antes = 0, lento = 0, cuenta = 0;
if (!quieta) r.setAnimationLoop(t => { const dt = Math.min(.05, (t - antes) / 1000 || .016), real = t - antes; antes = t; avanza(dt); dibuja();
  // si el aparato no llega, menos puntos
  if (++cuenta > 40 && real < 400) { lento += (real - lento) * .04; if (cuenta % 60 == 0 && lento > 25 && ppp > .9) { ppp = Math.max(.9, ppp * .82); mide(); } } });
document.body.classList.add('lista'); if (quieta) { avanza(1 / 60); dibuja(); }
window.Doblez = { avanza, dibuja, T, NIVELES, choca, lejos, r, empieza, get modo() { return modo; }, get nivel() { return nivel; }, rodando, get sombra() { return sombra; }, mete(a, b) { meta = [a, b]; tocado = true; }, pon(a, b) { T[0] = meta[0] = a; T[1] = meta[1] = b; vel = [0, 0]; movio = true; tocado = true; }, cam };
