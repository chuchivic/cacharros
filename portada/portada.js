// La portada: un cajón lleno de cosas con peso. Cada cosa es una demo de la lista de index.html.
(() => {
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const M = window.Matter;

// ── Todo sale de la lista ──
const grupos = $$('.grupo').map(g => ({ g, nombre: $('h3', g).textContent, frase: $('p', g).textContent, demos: [] }));
const demos = grupos.flatMap(c => c.demos = $$('li', c.g).map(li => { const a = $('a', li), s = li.dataset; return {
  li, a, url: a.href, id: a.pathname.split('/').filter(Boolean).pop(), nombre: a.textContent, frase: $('span', li).textContent, cajon: c.nombre,
  forma: s.forma || 'foto', con: (s.con || '').split(' ').concat(s.para), busca: s.busca || '', gafas: c.nombre === 'Virtual', alta: s.alta || '', min: +s.min || 0, dia: (s.dia || '').split(' ').filter(Boolean) }; }));
const de = id => demos.find(d => d.id === id);
// Las de realidad virtual solo salen al entrar si se entra con unas gafas. No vale preguntar por WebXR: muchos Android dicen que sí sin tenerlas
const conGafas = /OculusBrowser|Quest|Pico|Wolvic|VisionOS/i.test(navigator.userAgent);
const nuevas = () => { const l = [...demos].sort((a, b) => b.alta.localeCompare(a.alta)); return (conGafas ? l : [...l.filter(d => !d.gafas), ...l.filter(d => d.gafas)]).map(d => d.id); };
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
grupos.forEach(c => c.clave = llano(c.nombre).replace(/[^a-z0-9]+/g, '-'));

// ── Memoria. No sale del navegador ──
const lee = (k, x, donde = 'localStorage') => { try { return JSON.parse(window[donde].getItem('cacharros.' + k)) ?? x; } catch { return x; } };
const guarda = (k, v, donde = 'localStorage') => { try { window[donde].setItem('cacharros.' + k, JSON.stringify(v)); } catch { /* sin memoria también va */ } };
const leeAbiertos = () => new Set([].concat(lee('abiertos', [])).filter(de));
let abiertos = leeAbiertos();

// ── El paquete del día ──
// Es el mismo para todos, salvo que ya lo hayas abierto: entonces te toca el siguiente. data-dia le reserva una fecha (12-31) o un día de la semana (viernes).
const hoy = () => { const f = new Date(), p = n => String(n).padStart(2, '0'); return { clave: `${f.getFullYear()}-${p(f.getMonth() + 1)}-${p(f.getDate())}`, fecha: `${p(f.getMonth() + 1)}-${p(f.getDate())}`, semana: llano(f.toLocaleDateString('es', { weekday: 'long' })), etiqueta: f.toLocaleDateString('es', { day: 'numeric', month: 'short' }), n: Math.round(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5) }; };
const paqueteDeHoy = () => { const h = hoy(), p = lee('paquete', null); if (p?.dia === h.clave && de(p.id)) return p;
  const todas = demos.filter(d => !d.con.includes('camara')), l = todas.filter(d => conGafas || !d.gafas), vale = d => !abiertos.has(d.id);   // sin gafas, una virtual solo llega si es su día
  const d = todas.find(d => d.dia.includes(h.fecha) && vale(d)) || todas.find(d => d.dia.includes(h.semana) && vale(d))
    || l.map((_, k) => l[(h.n * 17 + k * 7) % l.length]).find(vale) || l[h.n * 17 % l.length];   // 17 y 7: saltos para que no salgan en el orden de la lista
  const nuevo = { dia: h.clave, id: d.id, abierto: false }; guarda('paquete', nuevo); return nuevo; };
let paquete = paqueteDeHoy();

// ── El mazo: qué sale en cada puñado. Al entrar, las más nuevas (data-alta), y sin gafas las virtuales las últimas; cada puñado sigue hacia atrás, y no se repite nada hasta que ha salido todo ──
const baraja = l => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const guardado = lee('mazo', null, 'sessionStorage');
let estreno = !guardado, mazo = guardado?.filter?.(de) ?? nuevas();   // dura lo que la visita
// Al entrar salen las últimas, abiertas o no
const roba = (n, fuera = []) => { const sale = [], no = id => (!estreno && abiertos.has(id)) || fuera.includes(id) || sale.includes(id) || (id === paquete.id && !paquete.abierto);
  for (let vuelta = 0; vuelta < 2 && sale.length < n; vuelta++) {
    if (!mazo.length || vuelta) mazo = baraja(demos.map(d => d.id));
    while (mazo.length && sale.length < n) { const id = mazo.shift(); if (!no(id)) sale.push(id); } }
  if (sale.length < Math.min(8, n)) sale.push(...baraja([...abiertos].filter(id => !sale.includes(id) && !fuera.includes(id))).slice(0, n - sale.length));   // si ya has abierto casi todo, vuelve lo de antes
  estreno = false; guarda('mazo', mazo, 'sessionStorage'); return sale; };
// Lo último que cae queda encima: el puñado se echa al revés, para que lo más nuevo se vea
const puñado = () => roba(cuantas()).reverse();

// ── La escena ──
const escena = $('.escena'), lienzo = $('#monton'), c = lienzo.getContext('2d'), frente = $('.frente'), nombre = $('.nombre'), teclas = $('.teclas');
const peso = { x: 0, y: 1 };   // hacia dónde caen las cosas. Lo cambia la inclinación del móvil
let W, H, dpr, suelo, s, cosas = [], cajon = null, motor, tope, generacion = 0, entero = false;
const cuantas = () => W < 600 ? 17 : W < 1000 ? 22 : 28;
const fotos = new Map;
const foto = (id, grande) => { const k = id + (grande ? '' : '-p'); if (!fotos.has(k)) fotos.set(k, new Promise(ok => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => { if (i.dataset.otra) return ok(null); i.dataset.otra = 1; i.src = `portada/${id}.jpg`; }; i.src = `portada/recortes/${k}.webp`; })); return fotos.get(k); };

const mideEscena = () => { const r = escena.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); lienzo.width = W * dpr; lienzo.height = H * dpr; suelo = frente.offsetTop + 26; };
const montaMotor = () => { motor = M.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 }); motor.gravity.scale = .0021; Object.assign(motor.gravity, peso);
  const pared = (x, y, w, h) => M.Bodies.rectangle(x, y, w, h, { isStatic: true, friction: .6 });
  tope = pared(W / 2, suelo + 100, W + 800, 200);
  M.Composite.add(motor.world, [tope, pared(-100, H / 2 - 2000, 200, H + 5000), pared(W + 100, H / 2 - 2000, 200, H + 5000)]);
  M.Events.on(motor, 'collisionStart', e => { if (performance.now() - tocado > 2500) return; for (const p of e.pairs.slice(0, 3)) { const v = Math.hypot(p.bodyA.velocity.x - p.bodyB.velocity.x, p.bodyA.velocity.y - p.bodyB.velocity.y); if (v > 2.2) suena((p.bodyA.cosa || p.bodyB.cosa).suena, Math.min(1, v / 22)); } }); };

// Una cosa: su dibujo, su sombra y su cuerpo
const hazCosa = (d, i, envuelto) => { const forma = envuelto ? 'paquete' : i ? d.forma : 'dia', [w, h] = Formas.mide(forma, s, i);
  const dibujo = Formas.pinta(forma, envuelto ? hoy().etiqueta : i || document.createElement('canvas'), w, h, dpr), b = s * .09;
  const k = { d, w, h, b, envuelto, dibujo, brillo: Formas.brillo(forma, w, dpr), sombra: Formas.sombra(dibujo, w, h, b), suena: Formas.suena(forma), alza: 0 };
  const o = { friction: .55, frictionStatic: .8, restitution: k.suena === 'cristal' ? .32 : .16, density: .001, sleepThreshold: 45 }, p = Formas.contorno(forma, dibujo, w, h);
  if (!p) { k.cuerpo = M.Bodies.circle(0, 0, w / 2, o); k.cx = k.cy = 0; }
  else { const v = M.Vertices.hull(p.map(([x, y]) => ({ x, y }))), g = M.Vertices.centre(v); k.cuerpo = M.Bodies.fromVertices(0, 0, [v], o); k.cx = -g.x; k.cy = -g.y; }   // el centro de masas no es el del dibujo
  if (envuelto) M.Body.setInertia(k.cuerpo, k.cuerpo.inertia * 15);   // gira poco, para que la etiqueta se lea
  k.cuerpo.cosa = k; return k; };

const despierta = () => { for (const k of cosas) M.Sleeping.set(k.cuerpo, false); arranca(); };
const suelta = (k, x, y, giro) => { M.Body.setPosition(k.cuerpo, { x, y }); M.Body.setAngle(k.cuerpo, giro); M.Body.setVelocity(k.cuerpo, { x: 0, y: 4 }); M.Composite.add(motor.world, k.cuerpo); cosas.push(k); despierta(); };
const azarX = k => { const m = Math.max(k.w, k.h) / 2 + 4, x = W / 2 + (Math.random() - .5) * W * .96; return Math.max(m, Math.min(W - m, x)); };

// Echa un puñado: caen de una en una, y el paquete el último, encima de todo
async function echa(ids, puestas) {
  entero = false; const g = ++generacion, conPaquete = !paquete.abierto && !cajon;
  const area = W * Math.min(H * (W < 600 ? .46 : W < 1000 && H > W ? .4 : .31), 480) * .82; s = Math.min(W < 600 ? 124 : 190, H * .185, Math.sqrt(area / (ids.length + (conPaquete ? 1.5 : 0)) / 1.12));
  const imagenes = await Promise.all(ids.map(id => foto(id))); await Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 1200))]);
  if (g !== generacion) return;
  const nuevas = ids.map((id, k) => hazCosa(de(id), imagenes[k])); if (conPaquete) nuevas.push(hazCosa(de(paquete.id), null, true));
  if (quieto.matches || puestas) {
    nuevas.forEach((k, i) => { const p = puestas?.[k.envuelto ? 'paquete' : k.d.id]; suelta(k, p?.[0] ?? azarX(k), p?.[1] ?? -i * s * .7 - s, p?.[2] ?? Math.random() * 1.2 - .6); });
    if (!puestas || quieto.matches) for (let i = 0; i < 420; i++) M.Engine.update(motor, 1000 / 60);
  } else for (const [i, k] of nuevas.entries()) { if (k.envuelto) await espera(450); if (g !== generacion) return; suelta(k, k.envuelto ? W * (W < 600 ? .5 : .62) : azarX(k), -Math.max(k.w, k.h), Math.random() * 1.6 - .8); if (k.envuelto) M.Body.setAngle(k.cuerpo, -.12); await espera(55 - i); }
  entero = true; ponTeclas(); pinta();
}
const conBrillo = (l, b) => { const c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0, l.width, l.height); };
const espera = t => new Promise(r => setTimeout(r, t));

// Se abre el fondo del cajón, cae todo y llega otra cosa
async function vacia() { entero = false; const g = ++generacion; sueltaMano(); señala(null); tocado = performance.now();
  if (!quieto.matches && cosas.length) { M.Composite.remove(motor.world, tope); for (const k of cosas) M.Body.setVelocity(k.cuerpo, { x: (Math.random() - .5) * 5, y: 7 + Math.random() * 5 }); despierta(); await espera(520); if (g !== generacion) return false; }
  cosas = []; montaMotor(); pinta(); return true; }
async function otroPuñado(clave = null) { cajon = grupos.find(z => z.clave === clave) || null; apuntaCajon(); cuenta(); if (!await vacia()) return; echa(cajon ? baraja(cajon.demos.map(d => d.id)) : puñado()); }

// ── Pintar y mover. Cuando todo está quieto, no se gasta nada ──
let marcha = false, antes = 0, resto = 0, señalada = null, tocado = -1e9;
function pinta() { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  for (const k of cosas) { const { x, y } = k.cuerpo.position, a = k.cuerpo.angle, m = 2 * k.b, z = 1 + k.alza * .07;
    const pon = (i, dx, dy, g, margen) => { c.setTransform(dpr, 0, 0, dpr, (x + dx) * dpr, (y + dy) * dpr); c.rotate(a); c.scale(z, z); c.translate(k.cx, k.cy); if (g) c.rotate(-a); c.drawImage(i, -k.w / 2 - margen, -k.h / 2 - margen, k.w + 2 * margen, k.h + 2 * margen); };
    c.globalAlpha = .5; pon(k.sombra, s * (.03 + k.alza * .05), s * (.06 + k.alza * .12), false, m); c.globalAlpha = 1;
    pon(k.dibujo, 0, 0, false, 1); if (k.brillo) pon(k.brillo, 0, 0, true, 1); }
  if (señalada) ponNombre(); }
function paso(t) { let vivo = false; resto = Math.min(50, resto + t - antes); antes = t;
  while (resto >= 1000 / 60) { M.Engine.update(motor, 1000 / 60); resto -= 1000 / 60; }
  for (const k of cosas) { const p = k.cuerpo.position, meta = k === señalada || k === mano?.k ? 1 : 0; k.alza += (meta - k.alza) * .25; if (Math.abs(meta - k.alza) < .01) k.alza = meta; else vivo = true;
    if (generacionFija() && (p.y > H + 400 || p.y < -H || p.x < -60 || p.x > W + 60)) { M.Body.setPosition(k.cuerpo, { x: W / 2, y: -s }); M.Body.setVelocity(k.cuerpo, { x: 0, y: 0 }); }   // lo que se cuele por una pared, vuelve
    if (!k.cuerpo.isSleeping) vivo = true; }
  pinta(); marcha = vivo || !!mano; if (marcha) requestAnimationFrame(paso); }
const generacionFija = () => M.Composite.get(motor.world, tope.id, 'body');
const arranca = () => { if (marcha) return; marcha = true; antes = performance.now(); resto = 0; requestAnimationFrame(paso); };

// ── La mano ──
const bajo = (x, y) => { const dentro = cosas.filter(k => M.Vertices.contains(k.cuerpo.vertices, { x, y })); return dentro.pop() || (y < frente.offsetTop ? cosas.filter(k => Math.hypot(k.cuerpo.position.x - x, k.cuerpo.position.y - y) < 26).pop() : null); };   // con margen para el dedo
const punto = e => { const r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.x, y: e.clientY - r.y }; };
const ponNombre = () => { const k = señalada, p = k.cuerpo.position, m = nombre.offsetWidth / 2 + 8; nombre.style.transform = `translate(${Math.max(m, Math.min(W - m, p.x))}px,${Math.max(50, k.cuerpo.bounds.min.y - 10)}px) translate(-50%,-100%)`; };
const señala = k => { if (k === señalada) return; señalada = k; lienzo.style.cursor = k ? 'grab' : ''; nombre.hidden = !k; if (k) { nombre.textContent = k.envuelto ? 'El paquete de hoy' : k.d.nombre; ponNombre(); } arranca(); };
let mano = null;
const sueltaMano = () => { if (!mano) return; M.Composite.remove(motor.world, mano.hilo); mano = null; lienzo.style.cursor = ''; };
lienzo.addEventListener('touchstart', e => { const t = e.changedTouches[0]; const p = punto(t); if (bajo(p.x, p.y)) e.preventDefault(); }, { passive: false });   // sobre una cosa se coge; en la pared, el dedo baja por la página
lienzo.addEventListener('pointerdown', e => { if (e.button || mano) return; const p = punto(e), k = bajo(p.x, p.y); if (!k) return;
  tocado = performance.now(); abreSonido(); lienzo.setPointerCapture(e.pointerId); despierta();
  cosas.splice(cosas.indexOf(k), 1); cosas.push(k);   // encima de las demás
  const b = k.cuerpo, hilo = M.Constraint.create({ pointA: { ...p }, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0, stiffness: .16, damping: .12 });
  M.Composite.add(motor.world, hilo); mano = { k, hilo, id: e.pointerId, p, t: performance.now(), lejos: 0 }; señala(k); lienzo.style.cursor = 'grabbing'; });
lienzo.addEventListener('pointermove', e => { const p = punto(e); if (!mano) { if (e.pointerType === 'mouse') señala(bajo(p.x, p.y)); return; } if (e.pointerId !== mano.id) return;
  mano.lejos = Math.max(mano.lejos, Math.hypot(p.x - mano.p.x, p.y - mano.p.y)); mano.hilo.pointA = { x: Math.max(6, Math.min(W - 6, p.x)), y: Math.min(frente.offsetTop, p.y) }; tocado = performance.now(); M.Sleeping.set(mano.k.cuerpo, false); });
const levanta = e => { if (!mano || e.pointerId !== mano.id) return; const { k, lejos, t } = mano; sueltaMano(); tocado = performance.now(); if (e.pointerType !== 'mouse') señala(null); despierta(); if (e.type === 'pointerup' && lejos < 9 && performance.now() - t < 600) coge(k); };
lienzo.addEventListener('pointerup', levanta); lienzo.addEventListener('pointercancel', levanta); lienzo.addEventListener('pointerleave', () => { if (!mano) señala(null); });
// Lo mismo, con el teclado o un lector de pantalla
const ponTeclas = () => teclas.replaceChildren(...[...cosas].reverse().map(k => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = k.envuelto ? 'El paquete de hoy' : k.d.nombre; b.onfocus = () => señala(k); b.onblur = () => señala(null); b.onclick = () => coge(k); li.append(b); return li; }));

// ── La inclinación del móvil ──
// Las cosas ruedan hacia donde lo inclinas y, si lo agitas, saltan. En iPhone hay que pedir permiso, y solo desde un toque.
const inclina = $('#inclina'), pide = window.DeviceOrientationEvent?.requestPermission && matchMedia('(pointer:coarse)').matches;
let sx = 0, sy = 1, salto = 0;
let techo = null, hace = 0, reloj = 0, mx = 0, my = 1;
// Como una caja en la mano: pesan hacia donde está el suelo. Sin empujones ni memoria de cómo lo sujetabas, que se sentía raro.
const alInclinar = e => { if (e.beta === null || e.gamma === null) return;
  // La gravedad vista en la pantalla. No vale usar gamma a secas: con el móvil de pie salta de -90 a 90 con nada.
  const r = Math.PI / 180, x = Math.cos(e.beta * r) * Math.sin(e.gamma * r), y = Math.sin(e.beta * r), a = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  const lado = x * Math.cos(a) + y * Math.sin(a), alzado = y * Math.cos(a) - x * Math.sin(a);
  mx = Math.max(-1, Math.min(1, lado * 2.2));   // a los lados, algo exagerado: con 27 grados van del todo
  // De pie o algo inclinado caen con todo su peso; tumbado en plano, poco; y solo suben si bajas la parte de arriba del móvil
  my = alzado > .35 ? 1 : alzado > -.12 ? Math.max(.3, .3 + alzado * 2) : Math.max(-1, (alzado + .12) * 3);
  inclina_cajon(); reloj ||= setInterval(inclina_cajon, 50); };
const inclina_cajon = () => { if (cogida || document.hidden) return; const t = performance.now(), k1 = 1 - Math.exp(-Math.min(200, t - hace) / 90); hace = t;
  sx += (mx - sx) * k1; sy += (my - sy) * k1;
  if (Math.hypot(sx - peso.x, sy - peso.y) < .06) return;   // el pulso de la mano no cuenta, y así el montón puede quedarse quieto
  peso.x = sx; peso.y = sy; Object.assign(motor.gravity, peso); tocado = t; ponTecho(); despierta();
  // Inclinado resbalan más, que si no el montón se traba
  const liso = Math.abs(sx) > .2 || sy < 0;
  for (const k of cosas) { k.cuerpo.friction = liso ? .15 : .55; k.cuerpo.frictionStatic = liso ? .12 : .8; } };
// Cuando suben, un techo bajo la frase para que no tapen el título
const ponTecho = () => { if (techo && !M.Composite.get(motor.world, techo.id, 'body')) techo = null;
  const alto = $('.pared').offsetTop + $('.pared').offsetHeight;
  if (peso.y < 0 && !techo && cosas.every(k => k.cuerpo.bounds.min.y > alto)) { techo = M.Bodies.rectangle(W / 2, alto - 100, W + 800, 200, { isStatic: true }); M.Composite.add(motor.world, techo); }
  else if (peso.y >= 0 && techo) { M.Composite.remove(motor.world, techo); techo = null; } };
const alAgitar = e => { const v = e.acceleration, t = performance.now(); if (!v || v.x === null || cogida || document.hidden || t - salto < 260) return; const f = Math.hypot(v.x, v.y, v.z); if (f < 13) return;
  salto = tocado = t; const q = Math.min(1, f / 32); for (const k of cosas) { M.Sleeping.set(k.cuerpo, false); M.Body.setVelocity(k.cuerpo, { x: (Math.random() - .5) * 16 * q, y: -(6 + Math.random() * 11) * q }); M.Body.setAngularVelocity(k.cuerpo, (Math.random() - .5) * .3 * q); } arranca(); };
const permiso = async () => { inclina.hidden = true; const p = await Promise.allSettled([DeviceOrientationEvent, window.DeviceMotionEvent].map(async s => s?.requestPermission?.())); const si = p.some(r => r.value === 'granted'); if (si) activo = true; guarda('giro', si, 'sessionStorage'); };
// No se mira la marca del móvil, sino si llegan datos: en Android llegan solos. Si no llegan y hay a quien pedir permiso, sale el botón.
// Con «reducir movimiento» no se mueven solas: hay que pedirlo con el botón. Con ?giro en la dirección se ve lo que dice el sensor.
const diag = new URLSearchParams(location.search).has('giro') && document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'diag' }));
let llegan = 0, activo = !quieto.matches; const dato = { beta: '-', gamma: '-' };
const informa = () => { if (diag) diag.textContent = `sensor: ${llegan ? llegan + ' datos' : 'sin datos'}\nbeta ${dato.beta}  gamma ${dato.gamma}\nreducir movimiento: ${quieto.matches ? 'sí' : 'no'}${activo ? '' : ' (pulsa el botón)'}\ngravedad ${peso.x.toFixed(2)} ${peso.y.toFixed(2)}\n${navigator.userAgent}`; };
{ addEventListener('deviceorientation', e => { if (e.beta === null) return informa(); llegan++; dato.beta = Math.round(e.beta); dato.gamma = Math.round(e.gamma); if (activo) { inclina.hidden = true; alInclinar(e); } else if (llegan === 1 && matchMedia('(pointer:coarse)').matches) inclina.hidden = false; informa(); }); addEventListener('devicemotion', e => { if (activo) alAgitar(e); }); informa();
  if (pide) setTimeout(() => { if (llegan) return; const antes = lee('giro', null, 'sessionStorage'); if (antes) addEventListener('click', permiso, { once: true }); else if (antes === null) inclina.hidden = false; }, 1500); }
// En un móvil sin datos del sensor, lo normal es que el navegador los tenga bloqueados (Brave lo hace de serie). La página no puede cambiarlo, solo decirlo.
const singiro = $('#singiro');
// Sale cuando no llega nada y tampoco queda botón que pulsar. En iPhone no: allí la única llave es el botón.
let atento = false;
const revisa = () => { if (llegan || !activo || !inclina.hidden || !matchMedia('(pointer:coarse)').matches || /iPhone|iPad|iPod/.test(navigator.userAgent)) return;
  $('p', singiro).textContent = (navigator.brave ? 'Brave bloquea de serie los sensores de movimiento. ' : 'Puede que tu navegador tenga bloqueados los sensores de movimiento. ') + 'Permite «Sensores de movimiento» en Ajustes, dentro de la configuración de sitios, y recarga la página.';
  singiro.hidden = false; if (!atento) { atento = true; addEventListener('deviceorientation', e => { if (e.beta !== null) singiro.hidden = true; }); } };
setTimeout(revisa, 2500);
inclina.addEventListener('click', () => { abreSonido(); activo = true; if (pide) permiso(); else inclina.hidden = true; setTimeout(revisa, 1500); });

// ── En la mano: la cosa en grande, su frase y la puerta para entrar ──
const palma = $('#palma'), pieza = $('.pieza', palma); let cogida = null;
async function coge(k) { if (cogida) return; cogida = k; const d = k.d, sorpresa = !!k.envuelto, r0 = { ...k.cuerpo.position }, giro = k.cuerpo.angle; señala(null);
  M.Composite.remove(motor.world, k.cuerpo); cosas = cosas.filter(z => z !== k); despierta();
  $('h2', palma).textContent = d.nombre; $('.rv', palma).hidden = d.cajon !== 'Virtual'; $('.frase', palma).textContent = d.frase;
  $('.datos', palma).textContent = (sorpresa ? 'El paquete de hoy. ' : '') + [d.min === 1 ? 'Cosa de un minuto' : d.min ? `Unos ${d.min} minutos` : d.con.includes('rato') ? 'Para un rato' : 'Para un minuto', d.con.includes('sonido') && 'con sonido', d.con.includes('camara') && 'con cámara'].filter(Boolean).join(', ') + '.';
  $('.abrir', palma).href = d.url; repone($('#manda')); palma.classList.toggle('envuelto', sorpresa); palma.classList.remove('entra');
  const lado = Math.min(innerWidth * .62, innerHeight * .44, 420), grande = (forma, i, dato) => { let [w, h] = Formas.mide(forma, 100, i); const q = Math.min(lado * 1.25 / w, lado / h); w *= q; h *= q; const l = Formas.pinta(forma, dato ?? i, w, h, Math.min(2, devicePixelRatio || 1)), b = Formas.brillo(forma, w, 2); if (b) conBrillo(l, b); l.style.width = w + 2 + 'px'; return l; };
  const chica = foto(d.id), i = await Promise.race([foto(d.id, true), espera(900).then(() => chica)]);
  const cosa = grande(i ? d.forma : 'dia', i || document.createElement('canvas'), undefined); cosa.className = 'cosa'; pieza.replaceChildren(cosa); let papeles = [];
  if (sorpresa) papeles = [0, 1].map(n => { const p = grande('paquete', null, hoy().etiqueta); p.className = 'papel'; const borde = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(z => `${50 + (z % 2 ? 3.5 : -3.5) + (z * 7 % 5 - 2)}% ${z * 12.5}%`); p.style.clipPath = `polygon(${n ? '100% 0' : '0 0'},${borde.join(',')},${n ? '100% 100%' : '0 100%'})`; pieza.append(p); return p; });
  palma.showModal(); $('.abrir', palma).focus({ preventScroll: true });
  if (!quieto.matches) { const r = pieza.getBoundingClientRect(), e = escena.getBoundingClientRect(), chico = Math.max(k.w, k.h) / Math.max(r.width, r.height);
    pieza.animate([{ transform: `translate(${e.x + r0.x - r.x - r.width / 2}px,${e.y + r0.y - r.y - r.height / 2}px) rotate(${giro}rad) scale(${chico})` }, { transform: 'translate(0,-3%) rotate(3deg) scale(1.05)', offset: .72 }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
  if (sorpresa) { // se rasga solo
    if (!quieto.matches) { cosa.style.visibility = 'hidden'; await espera(850); if (cogida !== k) return; suena('rasga', 1); cosa.style.visibility = '';
      cosa.animate([{ transform: 'scale(.7) rotate(-8deg)' }, { transform: 'scale(1.08) rotate(3deg)', offset: .6 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
      await Promise.all(papeles.map((p, n) => p.animate([{}, { transform: `translate(${n ? 14 : -14}%,-3%) rotate(${n ? 7 : -7}deg)`, offset: .3 }, { transform: `translate(${n ? 95 : -95}%,70vh) rotate(${n ? 65 : -65}deg)` }], { duration: 900, easing: 'ease-in', fill: 'forwards' }).finished)); }
    papeles.forEach(p => p.remove()); if (cogida !== k) return; palma.classList.remove('envuelto'); paquete.abierto = true; guarda('paquete', paquete); cuenta(); }
}
// Si no se abre, vuelve al montón (el paquete, ya desenvuelto)
palma.addEventListener('close', async () => { const k = cogida; if (!k) return; const g = generacion, vuelve = k.envuelto && paquete.abierto ? hazCosa(k.d, await foto(k.d.id)) : k; cogida = null; if (g !== generacion) return;
  tocado = performance.now(); suelta(vuelve, W / 2, -s, Math.random() - .5); ponTeclas(); if (quieto.matches) for (let i = 0; i < 200; i++) M.Engine.update(motor, 1000 / 60); });
$('.dejar', palma).addEventListener('click', () => palma.close());
palma.addEventListener('click', e => { if (e.target === palma) palma.close(); });
$('.abrir', palma).addEventListener('click', e => { if (!(e.ctrlKey || e.metaKey || e.shiftKey)) palma.classList.add('entra'); });

// ── Compartir: en el móvil, el menú del sistema; en el ordenador, el enlace al portapapeles ──
const repone = b => { clearTimeout(b.vuelta); b.textContent = 'Compartir'; };
async function comparte(boton, datos) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share(datos); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${datos.text}\n${datos.url}`); boton.textContent = 'Copiado'; boton.vuelta = setTimeout(repone, 2500, boton); } catch { prompt('Copia el enlace:', datos.url); } }
$('#compartir').addEventListener('click', e => comparte(e.currentTarget, { title: 'Cacharros', text: window.FRASES?.cacharros || 'Un cajón lleno de cacharros para tocar.', url: new URL('./', location).href }));
$('#manda').addEventListener('click', e => { if (cogida) comparte(e.currentTarget, { title: cogida.d.nombre, text: window.FRASES?.[new URL(cogida.d.url, location).pathname.split('/').filter(Boolean).pop()] || `${cogida.d.nombre}. ${cogida.d.frase}`, url: cogida.d.url }); });

// ── La balda: lo que ya has abierto ──
const balda = $('.balda'), aviso = $('.aviso');
const cuenta = () => { const n = abiertos.size, de54 = `Llevas ${n} de ${demos.length}. `; escena.classList.toggle('conBalda', n > 0);
  aviso.textContent = cajon ? `${cajon.nombre}. ${cajon.frase}` : n === demos.length ? 'Los has abierto todos.' : (n ? de54 : '') + (paquete.abierto ? 'Mañana llega otro paquete.' : n ? 'Hoy hay un paquete.' : 'Mete la mano y coge uno.'); };
const ponBalda = async nueva => { cuenta(); const l = [...abiertos].reverse(), ya = new Map($$('a', balda).map(a => [a.dataset.id, a]));
  balda.replaceChildren(...l.map(id => { if (ya.has(id)) return ya.get(id); const d = de(id), a = document.createElement('a'); a.href = d.url; a.dataset.id = id; a.title = d.nombre; a.setAttribute('aria-label', d.nombre + ', ya abierto');
    foto(id).then(i => { if (!i) return; const alto = balda.clientHeight - 6, [w, h] = Formas.mide(d.forma, 100, i), q = Math.min(alto / h, alto * 1.25 / w), v = Formas.pinta(d.forma, i, w * q, h * q, 2), b = Formas.brillo(d.forma, w * q, 2); if (b) conBrillo(v, b); v.style.width = w * q + 2 + 'px'; a.append(v); if (nueva && id === l[0] && !quieto.matches) v.animate([{ transform: 'translateY(-90px) rotate(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .5, easing: 'ease-out' }, { transform: 'translateY(-10px) rotate(3deg)', offset: .72, easing: 'ease-in' }, { transform: 'none' }], { duration: 700, easing: 'ease-in' }); }); return a; })); balda.scrollLeft = 0; };

// ── Sonido: golpecitos según el material, solo cuando tocas tú ──
let audio = null, mudo = lee('mudo', false), ultimo = 0; const boton = $('#sonido');
const abreSonido = () => { if (mudo) return; try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { /* sin sonido también va */ } };
const VOZ = { cristal: [2300, .09, .1, 5], metal: [1250, .13, .25, 7], madera: [330, .06, .5, 3], plastico: [620, .05, .6, 2], papel: [210, .05, 1, .7], rasga: [2600, .5, 1, .5] };
let ruido; const suena = (que, fuerza) => { if (mudo || !audio || audio.state !== 'running') return; const t = audio.currentTime; if (t - ultimo < .028) return; ultimo = t; const [f, dura, r, q] = VOZ[que] || VOZ.madera, tono = f * (.85 + Math.random() * .35), g = audio.createGain();
  if (!ruido) { ruido = audio.createBuffer(1, audio.sampleRate * .6, audio.sampleRate); const v = ruido.getChannelData(0); for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1; }
  g.gain.setValueAtTime(.13 * fuerza * fuerza + .008, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura); g.connect(audio.destination);
  const n = audio.createBufferSource(), b = audio.createBiquadFilter(), a = audio.createGain(); n.buffer = ruido; b.type = 'bandpass'; b.frequency.value = tono; b.Q.value = q; a.gain.value = r * 2.4; n.connect(b).connect(a).connect(g); n.start(t); n.stop(t + dura);
  if (r < .8) { const o = audio.createOscillator(), z = audio.createGain(); z.gain.value = 1 - r; o.frequency.value = tono; o.connect(z).connect(g); o.start(t); o.stop(t + dura); } };
const ponSonido = () => { boton.setAttribute('aria-pressed', !mudo); boton.textContent = mudo ? 'Sin sonido' : 'Con sonido'; };
boton.addEventListener('click', () => { mudo = !mudo; guarda('mudo', mudo); ponSonido(); if (!mudo) abreSonido(); }); ponSonido();

// ── El frente del cajón ──
const menu = $('#menu');
const direccion = clave => { const u = new URL(location); clave ? u.searchParams.set('cajon', clave) : u.searchParams.delete('cajon'); u.hash = ''; return u.href; };
const apuntaCajon = () => { try { history.replaceState(history.state, '', direccion(cajon?.clave)); } catch { /* sin dirección también va */ } $('#otro span').textContent = cajon ? 'Todo revuelto' : 'Otro puñado'; };
const asa = $('#otro'); asa.addEventListener('click', () => { abreSonido(); if (!quieto.matches) $('.tirador', asa).animate([{}, { transform: 'translateY(9px)', offset: .3 }, {}], 380); otroPuñado(); });
$('nav', menu).append(...grupos.map(z => { const a = document.createElement('a'); a.href = direccion(z.clave); a.textContent = z.nombre; a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); menu.close(); abreSonido(); otroPuñado(z.clave); }); return a; }));
$('#elige').addEventListener('click', () => menu.showModal());
$('header button', menu).addEventListener('click', () => menu.close());
menu.addEventListener('click', e => { if (e.target === menu) menu.close(); });

// ── Buscador y filtros de la lista ──
const caja = $('.filtros input'), activos = new Set, despliega = $('#despliega');
const filtra = () => { const p = llano(caja.value).split(/\s+/).filter(Boolean); let k = 0;
  for (const d of demos) { const t = llano([d.nombre, d.frase, d.cajon, d.busca].join(' ')); const v = p.every(q => t.includes(q)) && [...activos].every(f => d.con.includes(f)); d.li.hidden = !v; k += v; }
  grupos.forEach(z => z.g.hidden = z.demos.every(d => d.li.hidden));
  const buscando = p.length > 0 || activos.size > 0, desplegada = despliega.getAttribute('aria-expanded') === 'true';   // plegada, salvo que se busque algo
  $('#grupos').hidden = !buscando && !desplegada; despliega.hidden = buscando; despliega.textContent = desplegada ? 'Plegar la lista' : `Ver los ${demos.length}`; $('#cuantas').hidden = !buscando;
  $('#cuantas').textContent = k === demos.length ? `Hay ${k}.` : k ? `${k} de ${demos.length}.` : 'No hay ninguno así. Prueba con otra palabra o quita un filtro.'; };
despliega.addEventListener('click', () => { despliega.setAttribute('aria-expanded', despliega.getAttribute('aria-expanded') !== 'true'); filtra(); });
caja.addEventListener('input', filtra);
$$('.filtros button').forEach(b => b.addEventListener('click', () => { const f = b.dataset.filtro, contrario = { minuto: 'rato', rato: 'minuto' }[f]; if (!activos.delete(f)) { activos.add(f); activos.delete(contrario); } $$('.filtros button').forEach(z => z.setAttribute('aria-pressed', activos.has(z.dataset.filtro))); filtra(); }));
filtra();
const marca = () => demos.forEach(d => { $('.visto', d.li)?.remove(); if (abiertos.has(d.id)) d.a.insertAdjacentHTML('afterend', ' <span class="visto"><span aria-hidden="true">✓</span><span class="oculto">, ya abierto</span></span>'); });

// ── Ir y volver ──
const apunta = e => { const a = e.target.closest?.('a'), d = a && demos.find(d => d.url === a.href); if (d && e.button < 2 && !abiertos.has(d.id)) { abiertos.add(d.id); guarda('abiertos', [...abiertos]); guarda('recien', d.id, 'sessionStorage'); } };
document.addEventListener('click', apunta); document.addEventListener('auxclick', apunta);
// Al irte se apunta cómo queda el montón, y al volver está igual
// (si entretanto ha llegado una demo nueva, no vale: se vuelve a echar)
const ultima = demos.reduce((u, d) => d.alta > u ? d.alta : u, '');
const recuerda = () => { guarda('monton', !entero ? null : { ultima, W, H, cajon: cajon?.clave, dia: paquete.dia, donde: Object.fromEntries(cosas.concat(cogida || []).map(k => [k.envuelto ? 'paquete' : k.d.id, k === cogida ? [W / 2, -s, 0] : [k.cuerpo.position.x, k.cuerpo.position.y, k.cuerpo.angle].map(v => +v.toFixed(2))])) }, 'sessionStorage'); };
addEventListener('pagehide', recuerda);
// Lo recién abierto sube a la balda, y en su hueco cae algo nuevo
const alVolver = async () => { const id = lee('recien', null, 'sessionStorage'); abiertos = leeAbiertos(); marca(); ponBalda(id && abiertos.has(id)); if (!id) return; guarda('recien', null, 'sessionStorage'); if (cajon) return;
  const g = generacion, vieja = cosas.find(k => k.d.id === id && !k.envuelto); if (vieja) { M.Composite.remove(motor.world, vieja.cuerpo); cosas = cosas.filter(k => k !== vieja); despierta(); }
  const [nueva] = roba(1, cosas.map(k => k.d.id)); if (!nueva) return; const i = await foto(nueva); await espera(700); if (g !== generacion) return; const k = hazCosa(de(nueva), i); suelta(k, azarX(k), -s, Math.random() - .5); ponTeclas(); };
addEventListener('pageshow', e => { if (!e.persisted) return; if (cogida) { const k = cogida; cogida = null; palma.close(); if (!leeAbiertos().has(k.d.id) || cajon) suelta(k, W / 2, -s, 0); } alVolver(); nuevoDia(); });
// Si la pestaña se queda abierta hasta mañana, el paquete llega igual
const nuevoDia = async () => { if (document.hidden || paquete.dia === hoy().clave) return; cosas.filter(k => k.envuelto).forEach(k => M.Composite.remove(motor.world, k.cuerpo)); cosas = cosas.filter(k => !k.envuelto); paquete = paqueteDeHoy(); cuenta(); if (!cajon) { suelta(hazCosa(de(paquete.id), null, true), W / 2, -s, .1); ponTeclas(); } };
document.addEventListener('visibilitychange', nuevoDia);

let plazo; new ResizeObserver(() => { const r = escena.getBoundingClientRect(); if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2) return; clearTimeout(plazo); plazo = setTimeout(() => { const ids = cosas.filter(k => !k.envuelto).map(k => k.d.id); generacion++; sueltaMano(); mideEscena(); cosas = []; montaMotor(); echa(ids.length ? ids : puñado()); }, 180); }).observe(escena);

mideEscena(); montaMotor(); marca();
const pedido = new URLSearchParams(location.search).get('cajon'), m = lee('monton', null, 'sessionStorage');
cajon = grupos.find(z => z.clave === pedido) || null; apuntaCajon(); ponBalda();
const igual = m && m.ultima === ultima && Math.abs(m.W - W) < 2 && Math.abs(m.H - H) < 2 && (m.cajon || null) === (cajon?.clave || null) && m.dia === paquete.dia;
if (!igual) { estreno = true; mazo = nuevas(); }
if (igual) { const ids = Object.keys(m.donde).filter(de); echa(ids.length ? ids : puñado(), m.donde).then(alVolver); }
else { guarda('recien', null, 'sessionStorage'); echa(cajon ? baraja(cajon.demos.map(d => d.id)) : puñado()); }
})();
