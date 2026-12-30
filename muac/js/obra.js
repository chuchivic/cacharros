/* Muac: monta la escena, lleva el reloj y los mandos. La historia está en guion.js. */
import * as T from 'three';
import { U, uni, lim, sua, mez } from './comun.js';
import { trae, marco, cara, ropa, cejas, gomas, Suelo, vello, pelo } from './caras.js';
import { Pueblo, chispas } from './pueblo.js';
import { cuarto } from './cuarto.js';
import { Post } from './post.js';
import { estado, camara, quieto, FRASES, DURA, ASOMA, TOCA, MUAC, CAE, ALEJA } from './guion.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), cv = $('#c'), Q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, dedos = matchMedia('(pointer:coarse)').matches;
const falla = () => { $('#aviso').textContent = 'No se ha podido cargar. Prueba a recargar la página.'; }; addEventListener('unhandledrejection', falla); addEventListener('error', falla);
const r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); r.autoClear = false; r.setClearColor(0, 1); r.outputColorSpace = T.LinearSRGBColorSpace; T.ColorManagement.enabled = true;
const post = new Post(r), escena = new T.Scene, cam = new T.PerspectiveCamera(40, 1, .1, 1e4), son = new Sonido, R = 112;
const [ab, ni] = await Promise.all([trae('abuela'), trae('nieta')]);
/* ---- las cosas ---- */
const M = marco(ab.m), dirV = (x, y, z) => new T.Vector3(x, y, z).transformDirection(M), abuela = cara(ab, M, false, '#dcae98', '#d8d4d0', 5.42, R - 3), suelo = new Suelo(ab, R), piso = suelo.malla('#dcae98'), pueblo = new Pueblo(suelo); piso.material.uniforms.uPisa.value = pueblo.pisadas();
const pesos = dedos ? .55 : 1, [pelusa, flores] = vello(suelo, abuela, (x, z) => pueblo.libre(x, z), 26000 * pesos), canas = pelo(abuela, false, M, 7400 * pesos), chal = ropa(ab, 5.42, '#8d3f4a'); chal.applyMatrix4(M.clone().multiply(new T.Matrix4().makeScale(1 / U, 1 / U, 1 / U)));
/* la nieta: el origen, en los labios; el frente un poco metido, para que aprieten */
const lab = (() => { const { m, b } = ni, q = new Int16Array(b, m.a.en, m.a.n), d = new Uint8Array(b, m.d.en, m.d.n); let y = 0, n = 0, z = -9; for (let i = 0; i < q.length / 3; i++) if (d[i * 4] > 170 && Math.abs(q[i * 3] * m.escala) < .1) { y += q[i * 3 + 1] * m.escala + 7; n++; z = Math.max(z, q[i * 3 + 2] * m.escala); } return [0, y / n, z - .055]; })(), MN = new T.Matrix4().makeScale(U, U, U).multiply(new T.Matrix4().makeTranslation(-lab[0], -lab[1], -lab[2])), nieta = new T.Group, cn = cara(ni, MN, true, '#efbb9e', '#4a2a18', 2.36, 0), melena = pelo(cn, true, MN, 6400 * pesos), jersey = ropa(ni, 2.36, '#c9973a'); jersey.applyMatrix4(MN.clone().multiply(new T.Matrix4().makeScale(1 / U, 1 / U, 1 / U))); nieta.add(cn.malla, melena, jersey, cejas(ni.m, cn, true, MN), gomas(cn, MN));
const cu = cuarto(M), brillos = chispas(); escena.add(cu.grupo, abuela.malla, piso, pelusa, flores, canas, chal, cejas(ab.m, abuela, false, M), nieta, pueblo.grupo, brillos);
/* cómo mira la nieta: primero de frente al pueblo, como una luna; al final, con la mejilla delante */
const arr = dirV(0, 1, 0), base = (z, y) => { y = y.clone().addScaledVector(z, -y.dot(z)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); }, q0 = base(new T.Vector3(.04, -.12, -1).normalize(), new T.Vector3(-.10, 1, 0)), q1 = base(new T.Vector3(0, -1, 0), arr);
/* la lámpara, el árbol y la penumbra */
uni.uSolD.value.copy(dirV(-.62, .42, .66)); uni.uArbolD.value.copy(dirV(-.80, .25, .30));
/* la sombra del pueblo */
const TS = dedos ? 1024 : 2048, rs = new T.WebGLRenderTarget(TS, TS); rs.depthTexture = new T.DepthTexture(TS, TS, T.UnsignedIntType); uni.uSombraT.value = rs.depthTexture; const cs = new T.OrthographicCamera(-62, 62, 40, -40, 1, 420); cs.position.copy(uni.uSolD.value).multiplyScalar(210); cs.lookAt(0, 6, 0); cs.updateMatrixWorld(); uni.uSombraM.value.multiplyMatrices(cs.projectionMatrix, cs.matrixWorldInverse);
const C = (a, b, c) => new T.Color(a, b, c), noche = { sol: C(.66, .47, .38), a: C(.070, .105, .215), b: C(.045, .040, .062), ar: C(.08, .045, .040) }, fiesta = { sol: C(1.50, .92, .58), a: C(.17, .16, .24), b: C(.13, .080, .085), ar: C(.22, .12, .085) }, V = new T.Vector3, tinta = new T.Color;
/* ---- el reloj ---- */
let s = 0, anda = false, modo = 'entrada', w = 1, h = 1, calidad = +(Q.get('calidad') || (dedos ? .8 : 1)), listo = false, sucio = true, toque = { x: 0, z: 0, t: -9 };
const giro = { a: 0, b: 0, z: 0 }, meta = { a: 0, b: 0, z: 0 };
/* el plano final: las dos de perfil. De pie hay que alejarse y mirar algo más abajo */
const alAb = (x, y, z) => V.set(x, y, z).applyMatrix4(M).toArray(), fin = () => { const v = w < h * .9; return v ? { ojo: alAb(14.2, 7.3, 2.1), mira: alAb(.1, 6.85, 1.82), fov: 25, foco: .955 } : { ojo: alAb(8.6, 7.1, 2.1), mira: alAb(.1, 6.86, 1.68), fov: 21, foco: .93 }; };
let elFin = fin();
function mide() { const d = Math.min(devicePixelRatio || 1, dedos ? 1.6 : 1.5) * calidad; w = Math.max(2, Math.round(innerWidth * d)); h = Math.max(2, Math.round(innerHeight * d)); r.setPixelRatio(1); r.setSize(w, h, false); post.mide(w, h, calidad > .75 ? 4 : 2); elFin = fin(); sucio = true; }
function cuadro() {
  const t = s, e = estado(t), L = e.labios, c = camara(calma ? quieto(t) : t, elFin), U0 = uni, k = lim((e.color - .48) / .85), am = sua(CAE - 1.5, CAE + 4, t); U0.uT.value = calma ? t * .4 : t; U0.uCupula.value = e.cupula; U0.uHunde.value = e.hunde; U0.uRubor.value.set(...e.rubor); U0.uViento.value.set(-.35, 0, -1).multiplyScalar(e.viento); U0.uFaroles.value = e.faroles;
  { const d = t - toque.t, a = d > 0 && d < 4 ? 1 : 0; U0.uToque.value.set(toque.x, toque.z, a * 5 * Math.exp(-d * 2.2) * Math.cos(d * 7) * sua(0, .12, d), a * sua(0, .4, d) * sua(4, 1.5, d) * .9); }
  const m = (u, a, b) => { tinta.copy(a).lerp(b, am); u.value.set(tinta.r, tinta.g, tinta.b); }; m(U0.uSolC, noche.sol, fiesta.sol); m(U0.uCieloA, noche.a, fiesta.a); m(U0.uCieloB, noche.b, fiesta.b); m(U0.uArbolC, noche.ar, fiesta.ar);
  /* la nieta */ const q = sua(0, 1, L[3]); nieta.position.set(L[0], L[1], L[2]); nieta.quaternion.copy(q0).slerp(q1, q); nieta.visible = t > ASOMA - 1; U0.uBeso.value.set(L[0], L[1] + 30, L[2], nieta.visible ? 1 - .55 * sua(CAE, ALEJA + 5, t) : 0); cn.u.uGesto.value = e.sonrieN; abuela.u.uGesto.value = e.sonrie; U0.uSonrie.value = sua(CAE, ALEJA, t);
  pueblo.mueve(t, L); brillos.material.uniforms.uVuelo.value = e.vuelo; brillos.material.uniforms.uFiesta.value = t - CAE - 1.2; brillos.material.uniforms.uAlto.value = h;
  /* la cámara. Las alturas del guion son sobre el suelo */
  const ojo = new T.Vector3(...c.ojo), mira = new T.Vector3(...c.mira), sob = p => { const f = sua(70, 20, p.y) * (Math.hypot(p.x, p.z) < 200 ? 1 : 0); p.y += f * suelo.alto(p.x, p.z); }; sob(ojo); sob(mira);
  /* acercarse, al final, es volver a la plaza: se mira cada vez más al pueblo y el suelo vuelve a quedar abajo */ const vu = modo === 'libre' ? 1 - Math.exp(Math.min(0, giro.z) * 1.7) : 0; if (vu > 0) { const l = ojo.distanceTo(mira), u = ojo.clone().sub(mira).normalize(); mira.lerp(V.set(0, 5, 0), vu); u.lerp(V.set(-.42, .50, -.75).normalize(), vu).normalize(); ojo.copy(mira).addScaledVector(u, l); } let fov = c.fov; if (w < h) fov = Math.min(86, 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * mez(Math.min(1.7, Math.sqrt(h / w) * 1.05), 1, c.arriba)) * 180 / Math.PI);
  V.set(0, 1, 0).lerp(arr, c.arriba * (1 - vu)).normalize(); cam.up.copy(V); const d = ojo.clone().sub(mira); if (giro.a || giro.b || giro.z) { d.applyAxisAngle(V, giro.a); const x = V.clone().cross(d).normalize(), al = Math.asin(lim(d.clone().normalize().dot(V), -1, 1)); d.applyAxisAngle(x, -lim(giro.b, (c.arriba > .5 ? mez(-.7, .10, vu) : .06) - al, 1.35 - al)); d.multiplyScalar(Math.exp(giro.z)); ojo.copy(mira).add(d); const y = Math.hypot(ojo.x, ojo.z) < 200 ? suelo.alto(ojo.x, ojo.z) + 1.2 : -1e9; ojo.y = Math.max(ojo.y, y); }
  if (!calma && e.temblor) { const j = e.temblor * Math.min(1, d.length() * .02); ojo.x += Math.sin(t * 71) * j; ojo.y += Math.sin(t * 83 + 1) * j; mira.x += Math.sin(t * 64 + 2) * j; }
  const D = d.length(); cam.position.copy(ojo); cam.lookAt(mira); cam.fov = fov; cam.aspect = w / h; cam.near = lim(D * .02, .25, 60); cam.far = 30000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U0.uOjo.value.copy(ojo); U0.uPix.value = 2 * Math.tan(fov * Math.PI / 360) / h; U0.uNiebla.value = mez(.00022, .00001, lim((D - 150) / 900)); U0.uNieblaC.value.set(.050, .058, .105).lerp(V.set(.16, .085, .085), am);
  const lu = cu.luces.material.uniforms; lu.uDisco.value = mez(.0105, .021, c.arriba) * (w < h ? .8 : 1); lu.uLuces.value = mez(.38, .85, am) * mez(1, .55, c.arriba); cu.fondo.material.uniforms.uCalor.value = am; pelusa.visible = D < 2600; pueblo.grupo.visible = D < 7000;
  r.setRenderTarget(rs); r.clear(); r.render(pueblo.sombras, cs);
  post.pinta(escena, cam, { foco: vu > 0 ? mez(c.foco * Math.exp(giro.z), D, vu) : c.foco * Math.exp(giro.z), abre: c.abre, neg: modo === 'entrada' ? .25 : e.negro * (s < 3 ? 1 : 0), color: mez(.70, .95, k), t, brillo: 1 + .6 * am });
  const f = modo === 'peli' ? FRASES.find(f => t > f[0] && t < f[1]) : null, el = $('#frase'), tx = f ? f[2] : ''; if (el.dataset.t !== tx) { el.dataset.t = tx; if (tx) el.textContent = tx; el.classList.toggle('sale', !!tx); }
}
/* si el aparato no llega, menos píxeles */
let antes = 0, tramo = [], calla = 40, bajas = 0, ms60 = 0; const ritmo = ms => { if (Q.has('fijo') || ms > 400 || ms <= 0) return; if (calla-- > 0) return; /* la mediana, para no asustarse con un tirón suelto */ tramo.push(ms); if (tramo.length < 36) return; tramo.sort((a, b) => a - b); ms60 = tramo[tramo.length * .6 | 0]; tramo = []; if (ms60 > 29 && calidad > .42 && bajas < 6) { bajas++; calla = 12; calidad = Math.max(.42, calidad * Math.max(.72, Math.sqrt(26 / ms60))); mide(); } };
function bucle(a) {
  const ms = a - antes, dt = Math.min(.05, ms / 1000 || 0); antes = a; if (anda) { ritmo(ms); s += dt; sucio = true; if (s >= DURA && modo === 'peli') acaba(); }
  for (const k of ['a', 'b', 'z']) { if (modo === 'peli' && !tocando) meta[k] *= Math.exp(-dt * .9); const x = (meta[k] - giro[k]) * (1 - Math.exp(-dt * 8)); giro[k] += x; if (Math.abs(x) > 1e-5) sucio = true; }
  son.sigue(s, anda && modo !== 'entrada', estado(s)); if (sucio && listo && !document.hidden) { sucio = false; cuadro(); } requestAnimationFrame(bucle);
}
/* ---- mandos ---- */
let tocando = false; const pon = m => { modo = m; document.body.dataset.modo = m; $('#entrada').hidden = m !== 'entrada'; $('#fin').hidden = m !== 'libre'; sucio = true; };
function peli(desde = 0) { s = desde; Object.assign(meta, { a: 0, b: 0, z: 0 }); if (desde === 0) Object.assign(giro, meta); toque.t = -9; pon('peli'); anda = true; son.reinicia(s); cv.focus({ preventScroll: true }); }
/* al acabar, el tiempo sigue: la fiesta no para y la cámara es tuya */
function acaba() { pon('libre'); }
const P = new Map; let pd = 0, lleva = 0; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; lleva = 0; tocando = true; });
cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a || modo === 'entrada') return; const x = e.clientX - a[0], y = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); lleva += Math.hypot(x, y); if (P.size === 1) { meta.a -= x * .005; meta.b = lim(meta.b - y * .004, -1.4, 1.4); } else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; } });
const suelta = e => { if (P.size === 1 && lleva < 8 && modo === 'libre' && e.type === 'pointerup') pulsa(e.clientX, e.clientY); P.delete(e.pointerId); pd = 0; tocando = P.size > 0; }; for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, suelta);
/* en libre se puede bajar otra vez hasta la plaza */ const zoom = k => { meta.z = lim(meta.z + Math.log(k), modo === 'libre' ? -4.6 : -.7, modo === 'libre' ? .35 : .7); };
cv.addEventListener('wheel', e => { e.preventDefault(); if (modo !== 'entrada') zoom(Math.exp(e.deltaY * .0014)); }, { passive: false });
/* tocar la mejilla: se hunde, se pone colorada y el pueblo bota */ function pulsa(x, y) { const ra = new T.Raycaster; ra.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); const o = ra.ray.origin, d = ra.ray.direction; if (d.y >= -.02) return; const k = -o.y / d.y, px = o.x + d.x * k, pz = o.z + d.z * k; if (Math.hypot(px, pz) > 260) return; toque = { x: px, z: pz, t: s }; son.toque(); }
cv.addEventListener('keydown', e => { if (modo === 'entrada') return; const k = { ArrowLeft: () => meta.a -= .15, ArrowRight: () => meta.a += .15, ArrowUp: () => meta.b += .1, ArrowDown: () => meta.b -= .1, '+': () => zoom(.86), '-': () => zoom(1.16), ' ': () => { anda = !anda; sucio = true; } }[e.key]; if (k) { k(); e.preventDefault(); } });
$('#ver').onclick = () => { son.enciende(); peli(0); }; $('#otro').onclick = () => { son.enciende(); peli(ASOMA); }; $('#son').onclick = e => { const v = son.con = !son.con; e.currentTarget.setAttribute('aria-pressed', v); };
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); anda = listo = false; $('#aviso').textContent = 'El navegador ha soltado la imagen. Un momento…'; }); cv.addEventListener('webglcontextrestored', () => location.reload()); addEventListener('resize', mide);
mide(); s = 3.2; listo = true; cuadro(); $('#aviso').textContent = ''; pon(Q.has('t') ? 'peli' : 'entrada');
/* para las pruebas: muac.ve(t) pinta ese segundo y se queda ahí */
window.muac = { ve(t, g = {}, m = 'peli') { pon(m); anda = false; s = t; Object.assign(giro, { a: 0, b: 0, z: 0 }, g); Object.assign(meta, giro); cuadro(); return r.info.render.triangles; }, get s() { return s; }, get ms() { return ms60; }, get calidad() { return calidad; }, get modo() { return modo; }, info: r.info, peli, son };
if (Q.has('t')) muac.ve(+Q.get('t')); requestAnimationFrame(bucle); window.listo = true;
