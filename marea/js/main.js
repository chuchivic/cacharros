// El guion, el dedo y las cámaras. Las fases: puerto → sube → globo → tres → junta → sol → fin
import * as T from 'three';
import { R, PI, TAU, SOL_A, MES, nivel, hora, fila, bulto } from './cuentas.js';
import { Mundo, U } from './mundo.js';
import { Puerto } from './puerto.js';
import { Capa } from './capa.js';
import { Sonido } from './sonido.js';
const $ = s => document.querySelector(s), { min, max, abs, hypot, exp, log, sin, cos, tan, atan2, round, floor } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v, suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, paso = (a, b, v) => suave((v - a) / (b - a)), mez = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const q = new URLSearchParams(location.search), nodo = $('#escena'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, tactil = matchMedia('(pointer:coarse)').matches;
let r; try { r = new T.WebGLRenderer({ canvas: nodo, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#no').textContent = 'Este navegador no puede dibujar la maqueta. Prueba con otro más nuevo.'; $('#no').hidden = false; throw e; }
r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = false;
const carga = (f, color) => new T.TextureLoader().loadAsync(new URL(`../mapas/${f}.webp`, import.meta.url).href).then(t => { if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; });
const [polo, luna, relieve] = await Promise.all([carga('polo'), carga('luna', 1), carga('relieve')]);
const mun = new Mundo({ polo, luna, relieve }), pue = new Puerto(mun.s), capa = new Capa($('#capa')), son = new Sonido;
const FOV = 30, TG = tan(FOV * PI / 360), cam = new T.PerspectiveCamera(FOV, 1, .5, 900), lup = new T.PerspectiveCamera(FOV, 1, .5, 200);
// La lupa se dibuja aparte y se pega recortada en círculo
const lente = new T.WebGLRenderTarget(320, 320, { samples: 4, type: T.HalfFloatType }), enc = new T.Scene(), encC = new T.OrthographicCamera(0, 1, 1, 0, -1, 1), disco = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uM: { value: lente.texture }, uV: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform sampler2D uM;uniform float uV;void main(){float d=length(vU-.5)*2.;gl_FragColor=vec4(texture2D(uM,vU).rgb*(1.-.22*smoothstep(.72,1.,d)),uV*smoothstep(1.,.985,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); enc.add(disco);

const ORB = 42, LR = 5.2, KT = 2.5, KR = 4.4, D0 = 78, D1 = 48, TRES = 19; // órbita y tamaño de la Luna, cuánto crece todo de lejos, y las distancias de «los tres»
let t = 0, fase = 'puerto', tf = 0, W = 0, H = 0, L = { t: 110, b: 700 }, alto = true, escala = 1;
let th = SOL_A, vth = 0, lu = PI / 2, fs = 0, fl = 1, sinLuna = false, mes = false, fijo = 0, z = 0, zT = 0, u3 = 0, dL = D0, solV = 0, vI = 0, ventana = 40;
let dedo = null, que = '', punta = [0, 0], tocado = false, lejosDe = 0, horas = 12, hist = [], nA = 0, corre = 0, rho = PI / 2, viva = 0, muerta = 0, movida = false;
const gota = [{ x: TRES, v: 0 }, { x: 0, v: 0 }, { x: -TRES, v: 0 }], P = { s: 3, cx: 0, cy: 0, lx: 0, ly: 0, lr: 60, wx: 0, wy: 0, ww: 100, wa: 60 };
let dicho = ''; const frase = s => { if (s != dicho) $('#frase').textContent = dicho = s; };
const boton = s => { $('#sigue').hidden = !s; if (s) $('#sigue').textContent = s; };
const pasa = f => { fase = f; tf = 0; };

// ---------- medidas ----------
function mide() {
  const w = nodo.clientWidth, h = nodo.clientHeight, pr = min(2, devicePixelRatio || 1) * escala; if (w != W || h != H || pr != r.getPixelRatio()) { W = w; H = h; r.setPixelRatio(pr); r.setSize(W, H, false); alto = H > W * 1.1; const n = lim(round(P.lr * 2 * pr), 160, 460); lente.setSize(n, n); }
  const corto = H < 480 && W >= 560, a = $('header').getBoundingClientRect(), fin = !$('#fin').hidden, b = (fin && !corto && W < 900 ? $('#fin') : $('#ajustes')).getBoundingClientRect(); L = { t: a.bottom, b: (b.height ? b.top : H - 12) - 10, corto, fin };
  let x0 = 0, x1 = W, y0 = L.t, y1 = L.b;
  if (alto) { P.lr = min(66, W * .17, (L.b - L.t) * .15); P.lx = 16 + P.lr; P.ly = L.b - P.lr - 2; P.wx = P.lx + P.lr + 14; P.ww = W - 16 - P.wx; P.wa = P.lr * 1.15; P.wy = P.ly - P.wa / 2 + 10; if (fase != 'tres') y1 = P.ly - P.lr - 6; }
  else { P.lr = min(130, H * .2, W * .14); P.lx = W - 20 - P.lr; P.wa = P.lr * .8; const T0 = P.lr * 2 + 34 + P.wa; P.ly = (min(L.b, H - 70) - T0) / 2 + P.lr + 6; P.wx = P.lx - P.lr; P.ww = P.lr * 2; P.wy = P.ly + P.lr + 34; y0 = 14; y1 = min(L.b, H - 66); if (fin && !corto) y1 = min(y1, W < 900 ? L.b : $('#fin').getBoundingClientRect().top + 60); x0 = L.corto ? min(290, W * .36) : W * .08; if (fase != 'tres') x1 = P.wx - 10; }
  return [x0, y0, x1, y1];
}
const suavePx = (o, k, v, f) => { o[k] += (v - o[k]) * f; };

// ---------- cámaras ----------
const arriba = (a = th) => V(cos(a), sin(a), 0), derecha = () => V(sin(th), -cos(th), 0);
function poseCerca(asp, ancho, altura) { const vh = max(ancho / asp, altura), d = vh / 2 / TG; return { vh, d, e: .2 }; }
// Un astro en el cielo del puerto: sale y se pone por donde toca y pasa por detrás de las casas
const enCielo = (a, ax, ay) => { const e = arriba(a), u = arriba(), l = derecha(), x = e.dot(l), y = e.dot(u); return u.clone().multiplyScalar(R - .1 + y * ay).addScaledVector(l, x * ax).add(V(0, 0, -9)); };
// Coloca Luna, Sol, luces y cielo. l: 0 en el puerto, 1 en el espacio
function viste(l, pc, W_, H_, cen, esp) {
  const mu = mun, f = esp ? 0 : fijo, aS = mez(SOL_A, th + .95, f), s = cos(th - aS), dia = paso(-.16, .22, s), noche = 1 - dia, up = arriba(), k = pc.d / (pc.d + 9), ax = min(pc.vh * W_ / H_ * .42, 5.6) / k, ay = pc.vh * pc.sube / k;
  // Luna
  const cl = enCielo(lu, ax, ay), eu = cos(th - lu), E = lu - SOL_A, dm = arriba(lu), m = mu.luna, eje = u3 > 0 ? mez(ORB, dL, suave(u3)) : ORB, vl = (1 - f) * fl; m.position.copy(cl).lerp(dm.clone().multiplyScalar(eje), l); m.scale.setScalar(mez(.5 / k, LR, l)); m.rotation.z = mez(th - PI / 2, lu - PI / 2, l); m.visible = vl > .01;
  const uL = mu.lunaM.uniforms; uL.uV.value = vl * mez(paso(-.16, .02, eu), 1, l); uL.uMin.value = mez(.05 + .05 * noche, .16, l); uL.uL.value.set(-sin(lu) * -sin(E), cos(lu) * -sin(E), -cos(E)).lerp(V(-1, 0, .3), l).normalize();
  // Sol
  const a = mu.astro, rs = alto ? 60 : 26, borde = alto ? min(-(P.cx - 34) / P.s, -ORB - LR * .2) : -ORB - LR - 7; const cs = enCielo(aS, ax, ay); a.position.copy(cs).lerp(V(borde - rs - (1 - solV) * 50, 0, -14), l); a.scale.setScalar(exp(mez(log(.62 / k), log(rs), l))); a.material.uniforms.uV.value = mez(paso(-.2, 0, s) * (1 - f), solV, l); a.material.uniforms.uBorde.value = mez(.03, .006, l); a.visible = a.material.uniforms.uV.value > .01;
  // luces
  const cen3 = up.clone().multiplyScalar(R).lerp(V(), l), dS = V(-cos(aS - PI), -sin(aS - PI), .42).normalize(); mu.sol.target.position.copy(cen3); mu.sol.position.copy(cen3).addScaledVector(dS, 30); mu.sol.intensity = mez(3.3 * dia, 3.0, l); mu.sol.color.set('#ffb070').lerp(new T.Color('#fff2dc'), mez(paso(0, .5, s), 1, l)); mu.sol.shadow.intensity = 1 - paso(.02, .2, l);
  const lle = (1 - cos(E)) / 2; mu.lunar.target.position.copy(cen3); mu.lunar.position.copy(cen3).addScaledVector(dm.clone().add(V(0, 0, .8)), 30); mu.lunar.intensity = mez(1.25 * noche * (.35 + .65 * lle) * fl * (1 - f), .25 * fl, l);
  mu.cielo.position.copy(up.lerp(V(0, 0, 1), max(l, .25))); mu.cielo.intensity = mez(mez(.62, 1.7, dia), 1.0, l); mu.cielo.color.set('#7f9be8').lerp(new T.Color('#d6ebff'), mez(dia, .45, l)); mu.cielo.groundColor.set('#3a3a5c').lerp(new T.Color('#a08663'), mez(dia, .3, l));
  for (const h of pue.haz) h.visible = noche > .02 && l < .5; pue.haz[0].material.opacity = .5 * noche * (1 - paso(0, .4, l)); pue.nubes.material.opacity = 1 - paso(.03, .3, l); pue.nubes.visible = l < .3;
  U.uNoche.value = mez(paso(.18, -.05, s), .8, l); U.uKt.value = mez(1, KT, l); U.uKr.value = mez(1, KR, l); U.uTierra.value = paso(.12, .75, l); U.uOlas.value = 1 - paso(.1, .7, l); mu.mar.uniforms.uSol.value.copy(V(dS.x, dS.y, mez(.12, .32, l)).normalize());
  // cielo
  const F = mu.fondo.material.uniforms; F.uAlto.value = s; F.uPx.value.set(W_, H_); F.uCen.value.set(cen[0], H_ - cen[1]); F.uLejos.value = paso(.08, .55, l); return noche;
}
function pintaMundo() {
  const l = suave(z), pc = poseCerca(W / H, 8.5, 6.6), hy = alto ? .64 : .66; pc.sube = max(.12, hy - (alto ? .105 : .19) - (alto ? L.t + 84 : 128) / H); pc.dx = alto ? .22 : 0;
  // cerca: de frente al puerto, un poco alta. lejos: desde el polo norte, el planeta en su hueco
  const up = arriba(), dw = H / P.s / 2 / TG, d = exp(mez(log(pc.d), log(dw), l)), vh = d * 2 * TG, bq = max(0, vh - pc.vh) * .36 / R, bl = mez(bq / (1 + bq ** 4) ** .25, l, paso(.8, 1, l)), ob = up.clone().multiplyScalar((R + .15) * (1 - bl)).addScaledVector(derecha(), -(pc.dx ?? 0) * (1 - l)), e = pc.e * (1 - l); rho = th + (vuelta(rhoL - th)) * suave(l * 1.05);
  cam.position.copy(ob).addScaledVector(up, sin(e) * d).add(V(0, 0, cos(e) * d)); cam.up.copy(arriba(rho)); cam.lookAt(ob); cam.aspect = W / H; cam.near = max(.5, d - 60); cam.far = d + 120; const cx = mez(W / 2, P.cx, l), cy = mez(H * hy, P.cy, l); cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld(); mun.mar.uniforms.uCam.value.copy(cam.position);
  const es = mez(1, .5, suave(u3)), u = suave(u3), eje = arriba(lu); U.uE.value = es; U.uC.value.copy(eje).multiplyScalar(gota[1].x * u); U.uAgua.value = 1 - paso(0, .45, u3); mun.agua.visible = U.uAgua.value > .01;
  // las gotas salen de los dos bultos del agua y los muelles las atan
  for (const [i, g] of mun.gotas.entries()) { const j = i * 2, sg = i ? -1 : 1, x = mez(sg * R * .86, gota[j].x, u); g.visible = u3 > .02; g.scale.setScalar(5.2 * paso(.02, .5, u3)); g.position.copy(eje).multiplyScalar(x); g.material.opacity = .9 * paso(.02, .3, u3); const m = mun.muelles[i], a = gota[1].x * u + sg * R * es * .84, b = x - sg * 4.9; m.visible = u3 > .55; if (m.visible) { m.position.copy(eje).multiplyScalar(a); m.quaternion.setFromUnitVectors(V(0, 1, 0), eje.clone().multiplyScalar(sg)); const k = paso(.55, .9, u3); mun.muelle(m, max(.1, (b - a) * sg), 1.5 * k); } }
  const noche = viste(l, pc, W, H, [cx, mez(cy - 6, cy, l)], true), F = mun.fondo.material.uniforms; F.uRho.value = rho - PI / 2; F.uR.value = R * P.s * 1.06 * mez(1, es, 1); if (u3 > 0) F.uCen.value.add(ejePx(gota[1].x * u)); const sp = aPx(mun.astro.position); F.uSolPx.value.set(sp[0] - F.uCen.value.x, H - sp[1] - F.uCen.value.y);
  r.setRenderTarget(null); r.info.reset(); r.clear(); r.render(mun.s, cam); lunaEn = aPx(mun.luna.position); /* la lupa la mueve después a su cielo */ return noche;
}
function pintaLupa() {
  if (vI < .02) return; const pc = poseCerca(1, 7.6, 7.6), up = arriba(), ob = up.clone().multiplyScalar(R + .1), a = U.uAgua.value, e = U.uE.value, c = U.uC.value.clone(); pc.sube = .5; U.uE.value = 1; U.uC.value.set(0, 0, 0); U.uAgua.value = 1; mun.agua.visible = true; for (const g of [...mun.gotas, ...mun.muelles]) g.visible = false;
  lup.position.copy(ob).addScaledVector(up, sin(pc.e) * pc.d).add(V(0, 0, cos(pc.e) * pc.d)); lup.up.copy(up); lup.lookAt(ob); lup.setViewOffset(100, 100, 0, -8, 100, 100); lup.updateMatrixWorld(); mun.mar.uniforms.uCam.value.copy(lup.position); viste(0, pc, 100, 100, [50, 56], false);
  const F = mun.fondo.material.uniforms; F.uRho.value = th - PI / 2; const v = mun.astro.position.clone().project(lup); F.uSolPx.value.set((v.x + 1) * 50 - F.uCen.value.x, (v.y + 1) * 50 - F.uCen.value.y); r.setRenderTarget(lente); r.clear(); r.render(mun.s, lup); r.setRenderTarget(null); U.uAgua.value = a; U.uE.value = e; U.uC.value.copy(c);
  const s = P.lr * 2 * (.6 + .4 * suave(vI)); encC.right = W; encC.top = H; encC.updateProjectionMatrix(); disco.position.set(P.lx, H - P.ly, 0); disco.scale.set(s, s, 1); disco.material.uniforms.uV.value = suave(vI); r.render(enc, encC);
}
let rhoL = PI / 2; const vuelta = a => a - TAU * round(a / TAU);
const aPx = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }, ejePx = x => { const a = lu - rhoL + PI / 2; return new T.Vector2(cos(a), sin(a)).multiplyScalar(x * P.s); };

// ---------- lo dibujado encima ----------
function pintaCapa() {
  capa.limpia(W, H, r.getPixelRatio()); const l = suave(z), [cx, cy] = aPx(V());
  const vh = 1 - paso(.05, .3, z); if (vh > 0) { const h = ((hora(th) % 24) + 24) % 24, m = floor(h * 60 / 15) * 15, x = alto ? W / 2 : W / 2, y = alto ? L.t + 26 : 44; capa.texto(`${floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`, x, y, { t: alto ? 40 : 34, p: 700, a: 'center', v: vh }); const al = paso(.60, .67, nA), ba = paso(-.27, -.32, nA); capa.texto(al ? 'Pleamar' : 'Bajamar', x, y + 32, { t: 18, a: 'center', v: vh * max(al, ba) }); }
  const lejos = paso(.9, 1, z), ref = lejos * (1 - paso(0, .3, u3)); capa.circulo(cx, cy, R * P.s * 1.012, ref * .75);
  if (fase == 'globo' && ref > 0) { const a = -.72; capa.texto('sin marea', cx + cos(a) * R * P.s * 1.25, cy + sin(a) * R * P.s * 1.25 - 4, { v: ref * paso(1, 2, tf) * .95 }); }
  if (vI > .02) { const u = arriba().multiplyScalar(R + 2.2), [px, py] = aPx(u); capa.lupa(P.lx, P.ly, P.lr * (.6 + .4 * suave(vI)), px, py, suave(vI)); capa.curva(hist, horas, ventana, P.wx, P.wy, P.ww, P.wa, suave(vI), mes ? 'Un mes de mareas' : 'El agua en el puerto'); }
  if (u3 > .6) { const v = paso(.6, .95, u3), e = i => aPx(arriba(lu).multiplyScalar(i)), n = alto ? [1, 0] : [0, 1], N = [['agua', 5.2, 0], ['Tierra', 10, 1], ['agua', 5.2, 2]]; for (const [s, rr, i] of N) { const x0 = [TRES, 0, -TRES][i], [ax, ay] = e(x0), [bx, by] = e(gota[i].x), w = (rr + 3.2) * P.s; capa.circulo(ax, ay, rr * P.s, v * .5); capa.flecha(ax - n[0] * w, ay - n[1] * w, bx - n[0] * w, by - n[1] * w, v); capa.texto(s, bx + n[0] * (rr * P.s + 12) + (i == 1 && !alto ? P.s * 7 : 0), by + n[1] * (rr * P.s + 18), { a: alto ? 'left' : 'center', t: 17, v }); } }
}

// ---------- el dedo ----------
let lunaEn = [0, 0]; const lunaPx = () => lunaEn, enLuna = (x, y) => { if (z < 1 || sinLuna || fl < .5) return false; const [a, b] = lunaPx(); return hypot(x - a, y - b) < max(46, LR * P.s + 24); };
const suelta3 = () => fase == 'tres' && u3 > .8;
function abajo(id, x, y) { if (dedo != null) return; dedo = id; punta = [x, y]; vth = 0; tocado = true; que = enLuna(x, y) && fase != 'junta' ? 'luna' : fase == 'tres' ? 'luna' : 'tierra'; if (que == 'luna') son.coge(); }
function mueve(id, x, y) {
  if (id != dedo) return; const dx = x - punta[0], dy = y - punta[1];
  if (que == 'luna') { if (suelta3()) { const a = lu - rhoL + PI / 2, k = (dx * cos(a) - dy * sin(a)) / P.s; dL = lim(dL + k, D1, D0 + 4); if (dL < 64) movida = true; } else if (z >= 1 && fase != 'tres') { const [cx, cy] = [P.cx, P.cy], a = vuelta(atan2(-(y - cy), x - cx) - atan2(-(punta[1] - cy), punta[0] - cx)); lu += a; lejosDe += abs(a); } }
  else { let a; if (z < .5) a = dx / min(W, 520) * TAU * .42; else { const [cx, cy] = [P.cx, P.cy], h0 = hypot(punta[0] - cx, punta[1] - cy), h1 = hypot(x - cx, y - cy); a = min(h0, h1) < 14 ? 0 : vuelta(atan2(-(y - cy), x - cx) - atan2(-(punta[1] - cy), punta[0] - cx)); a = lim(a, -.5, .5); } gira(a); empuje += a; }
  punta = [x, y];
}
let empuje = 0, girado = 0;
function arribaD(id) { if (id != dedo) return; dedo = null; if (que == 'luna') { son.suelta(); } que = ''; }
// Girar la Tierra es que pasen las horas
function gira(a) { th += a; horas += a / TAU * 24; girado += abs(a); if (fase == 'sube') zT += abs(a) / TAU * 1.5; if (mes) lu += a / MES; }

// ---------- el guion ----------
let hitos = 0, minH = 99, extremo = 0, horaA = 12;
function guion(dt) {
  if (fase == 'puerto') { const h = abs(hora(th) - 12), H3 = [[5.6, 'Ha subido el mar. Sigue.'], [11.6, 'Y se ha ido. Sigue.'], [17.7, 'Otra vez arriba: dos veces en un día. ¿De\u00a0dónde\u00a0viene?']]; if (hitos < 3 && tocado && h > H3[hitos][0]) { frase(H3[hitos][1]); hitos++; if (hitos == 3) { pasa('sube'); zT = 0; } } }
  else if (fase == 'sube') { if (tf > 1.4 && dedo == null) zT += dt * (calma ? .5 : .16); if (zT > .45) zT += dt * .22; if (z >= 1) { pasa('globo'); girado = 0; frase('Era esto. El agua no ha subido. Gira la Tierra.'); vI = 0; } }
  else if (fase == 'globo') { if (girado > PI * .8 && tf > 1.5) frase('El agua espera quieta, estirada hacia la Luna. Quien entra y sale eres tú.'); if (girado > PI * 1.7 || tf > 25) boton('¿Y por qué dos?'); }
  else if (fase == 'tres') { if (movida && dL < 56) { frase('La de delante corre más. La de atrás se queda rezagada.'); boton('Júntalo'); } else if (tf > 14) boton('Júntalo'); }
  else if (fase == 'junta') { if (tf > 1.1) { frase('Se estira por los dos lados: dos bultos, dos mareas al día.'); boton('Falta el Sol'); } }
  else if (fase == 'sol') {
    const f = fila(lu); if (f > .93) { if (!viva) son.pleamar(true); viva += dt; if (viva < 60) frase('En fila tiran juntos: marea viva. Se traga hasta el muelle.'); if (viva > 6) frase('Marea viva. Ahora llévala arriba o abajo.'); if (viva > 2) boton('Seguir'); }
    else if (f < .07 && viva > 0) { if (!muerta) son.pleamar(false); muerta += dt; frase('En ángulo recto se estorban: marea muerta. La barca ni se entera.'); if (muerta > 6 && dedo == null) acaba(); }
  }
}
const calmaVel = calma ? .35 : 1;
function sigue() {
  son.abre(); if (fase == 'globo') { boton(); lu = PI / 2 + TAU * round((lu - PI / 2) / TAU) + vuelta(lu - PI / 2) * 0; pasa('tres'); movida = false; dL = D0; [TRES, 0, -TRES].forEach((x, i) => { gota[i].x = x; gota[i].v = 0; }); son.junta(); frase('Agua, Tierra y agua. Acerca la Luna y mira cuánto se mueve cada una.'); }
  else if (fase == 'tres') { boton(); pasa('junta'); frase('Todo junto otra vez…'); son.junta(); }
  else if (fase == 'junta') { boton(); pasa('sol'); viva = muerta = 0; hist = []; frase('El Sol también tira, menos de la mitad. Lleva la Luna a su lado.'); son.sol(); }
  else if (fase == 'sol') acaba();
}
function acaba() { pasa('fin'); boton(); $('#fin').hidden = false; document.body.classList.add('acaba'); frase('Todo tuyo: gira la Tierra y mueve la Luna.'); son.pleamar(true); }
function ponMes(v) { mes = v; $('#mes').setAttribute('aria-pressed', v); } function ponSin(v) { sinLuna = v; $('#sin').setAttribute('aria-pressed', v); frase(v ? 'Sin Luna solo queda la marea del Sol, chiquita.' : 'Todo tuyo: gira la Tierra y mueve la Luna.'); }
function otra() { son.abre(); $('#fin').hidden = true; document.body.classList.remove('acaba'); ponMes(false); ponSin(false); boton(); pasa('puerto'); th = SOL_A; horas = 12; lu = PI / 2; hitos = 0; fs = 0; z = zT = 0; u3 = 0; solV = 0; vI = 0; hist = []; vth = 0; tocado = false; viva = muerta = 0; horaA = 12; frase('Arrastra a un lado: pasan las horas.'); }

// ---------- entradas ----------
const xy = e => { const b = nodo.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
nodo.addEventListener('pointerdown', e => { if (e.button > 0) return; son.abre(); cierra(); try { nodo.setPointerCapture(e.pointerId); } catch { /* ya se ha ido */ } abajo(e.pointerId, ...xy(e)); });
nodo.addEventListener('pointermove', e => { if (e.pointerId == dedo) mueve(e.pointerId, ...xy(e)); else if (e.pointerType == 'mouse') nodo.style.cursor = 'grab'; }); for (const n of ['pointerup', 'pointercancel']) nodo.addEventListener(n, e => arribaD(e.pointerId)); nodo.addEventListener('contextmenu', e => e.preventDefault());
nodo.addEventListener('wheel', e => { e.preventDefault(); tocado = true; vth = lim(vth + (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) / 900, -2.5, 2.5); }, { passive: false });
$('#sigue').onclick = sigue; $('#otra').onclick = otra; $('#mes').onclick = () => { son.abre(); ponMes(!mes); }; $('#sin').onclick = () => { son.abre(); ponSin(!sinLuna); };
const teclas = {}; addEventListener('keydown', e => { if (e.target.closest?.('button,a') && !/^Arrow/.test(e.key)) return; if (/^Arrow/.test(e.key)) { e.preventDefault(); son.abre(); tocado = true; teclas[e.key] = true; } else if (e.key == 'Enter') { if (!$('#sigue').hidden) sigue(); else if (fase == 'fin') otra(); } }); addEventListener('keyup', e => { teclas[e.key] = false; }); addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });
function teclado(dt) { const h = (teclas.ArrowRight ? 1 : 0) - (teclas.ArrowLeft ? 1 : 0), v = (teclas.ArrowUp ? 1 : 0) - (teclas.ArrowDown ? 1 : 0); if (h) { vth = 0; gira(h * dt * 1.3); } if (v && z >= 1) { if (suelta3()) { dL = lim(dL - v * dt * 16, D1, D0 + 4); if (dL < 64) movida = true; } else if (fase != 'tres' && fase != 'junta') { lu += v * dt * .8; lejosDe += .01; } } return h; }
const cierra = () => { $('#panel').hidden = true; $('#ajustes').setAttribute('aria-expanded', false); };
$('#ajustes').onclick = () => { const a = $('#panel').hidden; $('#panel').hidden = !a; $('#ajustes').setAttribute('aria-expanded', a); }; $('#son').onclick = e => { son.abre(); e.currentTarget.setAttribute('aria-pressed', son.calla()); }; if (!tactil) $('#teclas').hidden = false;

// ---------- cada cuadro ----------
let mojado = 0, noche = 0, tens = 0;
function vida(dt, salta) {
  t += dt; tf += dt; U.uT.value = calma ? 0 : t; const [x0, y0, x1, y1] = mide(), tecla = teclado(dt);
  // giro: el dedo, la inercia o, si nadie toca, sola
  if (dedo != null) { vth = mez(vth, lim(empuje / max(dt, .001), -3.5, 3.5), .35); empuje = 0; } else if (!tecla) { const sola = fase == 'sol' || fase == 'fin' ? (mes ? TAU / 1.3 : TAU / 6.5) * calmaVel : fase == 'puerto' && !tocado && !calma ? .035 : fase == 'globo' && tf > 3 && girado < .5 ? .12 : 0; vth = mez(sola, vth, exp(-dt * (abs(vth) > abs(sola) + .02 ? 2.1 : 1.5))); if (abs(vth) > 1e-4 && fase != 'tres') gira(vth * dt); }
  guion(dt); const s1 = 1 - exp(-dt * 2.2), pasa1 = (v, m, vel) => v < m ? min(m, v + dt * vel) : max(m, v - dt * vel);
  if (fase == 'sube') z = min(1, max(z, z + (min(zT, 1.02) - z) * (1 - exp(-dt * 3.2)))); if (fase == 'sube' && z > .995) z = 1;
  fs += ((fase == 'sol' || fase == 'fin' ? 1 : 0) - fs) * s1; solV = pasa1(solV, fase == 'sol' || fase == 'fin' ? 1 : 0, .7); solV = lim(solV, 0, 1); fl = pasa1(fl, sinLuna ? 0 : 1, 1.1); u3 = pasa1(u3, fase == 'tres' ? 1 : 0, .8); vI = pasa1(vI, z >= 1 && (fase == 'globo' ? tf > .9 : fase == 'sol' || fase == 'fin') ? 1 : 0, 1.8); fijo = pasa1(fijo, mes ? 1 : 0, 1.6); ventana = exp(mez(log(ventana), log(mes ? 24 * 30 : 40), s1 * .8));
  // el hueco del planeta en la pantalla
  const tres = fase == 'tres' || u3 > .5, s = tres ? (alto ? min((y1 - y0 - 20) / 116, W / 46) : min((x1 - x0 - 40) / 116, (y1 - y0) / 34)) : min((x1 - x0 - 12) / 2 / (ORB + LR), (y1 - y0 - 6) / 2 / (ORB + LR), 7.4), des = tres ? (D0 + 6 - 29) / 2 * s : 0, sx = alto ? min(0, 0) : 0, cx = (x0 + x1) / 2 - (alto ? 0 : des) + sx, cy = (y0 + y1) / 2 + (alto ? des : 0), k = salta || z < .02 ? 1 : 1 - exp(-dt * 3.4);
  suavePx(P, 's', s, k); suavePx(P, 'cx', cx, k); suavePx(P, 'cy', cy, k); const rm = !alto && tres ? PI : PI / 2; rhoL = mez(rhoL, rm, salta || z < .02 ? 1 : 1 - exp(-dt * 3));
  if (fase == 'tres' && tf < 1.6) th += vuelta(lu - 2.2 - th) * (1 - exp(-dt * 4)); // el puerto, a un lado, que no estorbe a los muelles
  // las tres: cada una va hacia la Luna según lo cerca que la tiene, con su muelle
  if (u3 > 0) { let mx = 0; [TRES, 0, -TRES].forEach((x, i) => { const g = gota[i], m = x + 5e4 / (dL + 30 - x) ** 2; g.v += ((m - g.x) * 70 - g.v * 7) * dt; g.x += g.v * dt; mx = max(mx, abs(g.v)); }); const e = (D0 - dL) / (D0 - D1); if (abs(e - tens) > .16) { tens = e; son.muelle(e); } }
  // el agua en el puerto
  U.uTh.value = th; U.uLu.value = lu; U.uFl.value = fl; U.uFs.value = fs; const n = nivel(th, lu, fl, fs); if (dt) corre = mez(corre, abs(n - nA) / dt, .2); mojado = max(n + .02, mojado - dt * .12); if (salta) mojado = n + .25; U.uMojado.value = mojado;
  const dn = n - nA; if (hist.length && hist.at(-1)[0] > horas) while (hist.length && hist.at(-1)[0] >= horas) hist.pop(); if (!hist.length || horas - hist.at(-1)[0] > .2) hist.push([horas, n]); if (hist.length > 4200) hist.splice(0, 600);
  if (abs(dn) > 1e-5) { const sg = Math.sign(dn); if (extremo && sg != extremo && z < .3) { son.pleamar(sg < 0); navigator.vibrate?.(12); } extremo = sg; } nA = n;
  if (floor(horas) != floor(horaA) && z < .5) son.hora(floor(horas) % 6 == 0); horaA = horas;
  const cr = pue.mueve(n, t, dt, noche, calma); if (cr && (z < .3 || vI > .5) && !mes && t > .5) son.cruje(); son.sigue(dt, 1 - suave(z) * .85, lim((n + .5) / 1.5, 0, 1), z < .3 ? corre : 0, noche);
}
function pinta() { noche = pintaMundo(); pintaLupa(); pintaCapa(); }
let ta = 0, fps = 60, mal = 0, cuadros = 0;
function bucle(Tm) {
  requestAnimationFrame(bucle); const dd = (Tm - ta) / 1000; ta = Tm; if (dd <= 0 || dd > .5) return; const dt = min(dd, 1 / 30); vida(dt); pinta();
  fps += (1 / dd - fps) * .05; if (++cuadros > 60) { mal = fps < 42 ? mal + dd : 0; if (mal > 1 && escala > .5) { mal = 0; cuadros = 0; escala *= .82; } } // si va justo, menos nitidez
  if (q.has('fps')) $('#fps').textContent = `${fps.toFixed(0)} fps · ${nodo.width}×${nodo.height} · ${r.info.render.calls} llamadas`;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (dedo != null) arribaD(dedo); son.c?.suspend(); } else son.c?.resume(); }); nodo.addEventListener('webglcontextrestored', () => location.reload());
// Para las pruebas: ?para no arranca el bucle y marea.haz(segundos) adelanta el reloj y pinta el último cuadro
window.marea = { mun, pue, son, sigue, otra, acaba, ponMes, ponSin, gira(h) { tocado = true; gira(h / 24 * TAU); }, luna(g) { lu = g * PI / 180; }, acerca(d) { dL = d; movida = true; }, get estado() { return { fase, hora: hora(th), th, lu, n: nA, z, u3, dL, fila: fila(lu), gotas: gota.map(g => g.x), frase: dicho, boton: $('#sigue').hidden ? '' : $('#sigue').textContent, P: { ...P }, fs, vI }; }, sitio: lunaPx, haz(s) { for (let i = 0; i < s * 60; i++) vida(1 / 60); pinta(); return this.estado; } };
frase('Arrastra a un lado: pasan las horas.'); vida(0, true); pinta(); if (!q.has('para')) requestAnimationFrame(bucle); document.body.classList.add('lista');
