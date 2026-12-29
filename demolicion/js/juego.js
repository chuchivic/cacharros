// ---- Demolición: el mundo físico, la entrada y el dibujo. Lo pintado sale de pintura.js ----
const { Engine, Bodies, Body, Composite, Constraint, Events, Query, Vector, Sleeping } = Matter;
const GROUND = 940, VIEW = { x0: 30, x1: 1570, y0: 90, y1: 975 };
const MAT = {
  hormigon: { density: 0.0024, friction: 0.8, base: '#c9c2b2', edge: '#8f8778' },
  ladrillo: { density: 0.002, friction: 0.85, base: '#c05f3f', edge: '#8a3a26' },
  madera: { density: 0.0009, friction: 0.7, base: '#c58f52', edge: '#8a5a2c' },
  piedra: { density: 0.0028, friction: 0.85, base: '#d8c39a', edge: '#a88f63' },
  acero: { density: 0.012, friction: 0.3, base: '#6d7d82', edge: '#3a464b' }
};
const S = { scene: 'torre', grav: 1, mass: 1, pow: 1, slow: false, paused: false, dust: true, shake: true, real: true, dustAmt: 1, wind: 0.25 };
// cómo se llama cada una y hasta dónde llega por la derecha (para encuadrarla de pie)
const OBRA = { torre: ['la torre', 1250], muro: ['el muro', 1420], piramide: ['la pirámide', 1420], castillo: ['el castillo', 1400], puente: ['el puente', 1480] };
// ---------- lienzo y texturas ----------
const stage = $('stage'), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
stage.appendChild(cv);
let W = 1, H = 1, scale = 1, ox = 0, oy = 0, dpr = 1, bg = null, bgDirty = true;
// encuadre base (todo a la vista) y, encima, el acercamiento con dos dedos
const base = { s: 1, ox: 0, oy: 0 };
let zoom = 1, panX = 0, panY = 0;
function applyView() {
  zoom = Math.min(4, Math.max(1, zoom)); if (zoom < 1.02) zoom = 1;
  panX = Math.min(0, Math.max(W - W * zoom, panX)); panY = Math.min(0, Math.max(H - H * zoom, panY));
  scale = base.s * zoom; ox = base.ox * zoom + panX; oy = base.oy * zoom + panY;
  $('viewAll').classList.toggle('on', zoom > 1);
}
$('viewAll').addEventListener('click', () => { zoom = 1; applyView(); });
// el fondo se pinta una vez para el encuadre base; al acercarse se estira, como si quedara desenfocado
function drawBackground() {
  bgDirty = false; bg = bg || document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const g = bg.getContext('2d'), k = dpr * base.s; g.setTransform(k, 0, 0, k, dpr * base.ox, dpr * base.oy);
  pintaFondo(g, S.scene, -base.ox / base.s, -base.oy / base.s, (W - base.ox) / base.s, (H - base.oy) / base.s, GROUND);
}
const wx = x => ox + x * scale, wy = y => oy + y * scale;
const toWorld = (px, py) => ({ x: (px - ox) / scale, y: (py - oy) / scale });
function onResize(w, h) {
  W = w; H = h; dpr = Shell.dpr(2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  // en vertical el ancho manda: grúa, cañón y dinamita se arriman, y el encuadre se ciñe a lo que hay que derribar
  const tall = Shell.sheet.matches, x0 = tall ? 330 : VIEW.x0, x1 = tall ? OBRA[S.scene][1] : VIEW.x1;
  crane.x = tall ? 470 : 250; crane.jibA = tall ? 370 : 150; CANNON.x = tall ? 390 : 110; CAJA.x = tall ? 590 : 440;
  const top = tall ? 130 : h > 500 ? 92 : 0, low = $('abajo').offsetHeight + (tall ? 24 : 0), vw = x1 - x0, vh = VIEW.y1 - VIEW.y0;
  base.s = Math.min(w / vw, Math.max(60, h - top - low) / vh);
  base.ox = (w - vw * base.s) * (tall ? 0.5 : 0.75) - x0 * base.s; // tumbado, lo que sobra se deja a la izquierda, para el título
  base.oy = h - low - VIEW.y1 * base.s - Math.max(0, h - top - low - vh * base.s) * (tall ? 0.35 : 0.08);
  bgDirty = true; applyView(); if (piezas.length) pinta();
}

// ---------- mundo ----------
const engine = Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8, constraintIterations: 4 });
const world = engine.world;
const LARGO = 430; // el cable
let ball, rope, crane = { x: 250, top: 150, jibA: 150, jibB: 720, anchor: { x: 680, y: 165 } };
let breakables = [], bullets = [], grab = null, piezas = [], caido = -1;
let cuartos = [], obra = null; // las habitaciones del bloque, que cuelgan de su techo, y la obra pintada
function box(x, y, w, h, mat, opts = {}) {
  const m = MAT[mat];
  const b = Bodies.rectangle(x, y, w, h, { density: m.density, friction: m.friction, frictionStatic: 1, restitution: 0.02, slop: 0.02, ...opts });
  b.plugin = { w, h, mat };
  return b;
}
const SCENES = {
  torre(cx) {
    const out = []; let base = GROUND;
    for (let f = 0; f < 7; f++) {
      const muros = [-112, -38, 38, 112].map(dx => box(cx + dx, base - 40, 22, 80, 'hormigon')), techo = box(cx, base - 91, 262, 22, 'hormigon');
      out.push(...muros, techo); techo.plugin.antena = f == 6;
      [0, 1, 2].forEach(k => {
        const m = PISOS[f][k >> 1], x = cx - 112 + [0, 74, 150][k], w = [74, 76, 74][k];
        cuartos.push({ x, y: base - 80, w, h: 80, i: f * 2 + k, tipo: k == 1 ? 'escalera' : HUMEDO[m] ? 'azulejo' : 'papel', de: [techo, muros[k], muros[k + 1]].map(b => ({ b, x: b.position.x, y: b.position.y })) });
        if (k != 1 && m) { const [a, h] = MUEBLE[m], b = box(x + w / 2, base - h / 2, a, h, 'madera', { friction: 0.6 }); b.plugin.mueble = m; out.push(b); }
      });
      base -= 102;
    }
    out.push(box(cx - 50, base - 25, 50, 50, 'acero'));
    return out;
  },
  muro(cx) {
    const out = [], bw = 56, bh = 28, cols = 11, rows = 15, w = cols * bw;
    for (let r = 0; r < rows; r++) {
      const y = GROUND - bh / 2 - r * bh, off = r % 2 ? bw / 2 : 0;
      let x = cx - w / 2;
      if (off) { out.push(box(x + bw / 4, y, bw / 2, bh, 'ladrillo')); x += bw / 2; }
      for (let c = 0; c < cols - (off ? 1 : 0); c++) { out.push(box(x + bw / 2, y, bw, bh, 'ladrillo')); x += bw; }
      if (off) out.push(box(x + bw / 4, y, bw / 2, bh, 'ladrillo'));
    }
    return out;
  },
  piramide(cx) {
    const out = [], s = 44, n = 14;
    for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) out.push(box(cx - (n - r - 1) * s / 2 + c * s, GROUND - s / 2 - r * s, s, s, 'piedra'));
    return out;
  },
  castillo(cx) {
    const out = [], s = 40;
    const tower = (x, levels) => {
      for (let r = 0; r < levels; r++) for (let c = 0; c < 2; c++) out.push(box(x - s / 2 + c * s, GROUND - s / 2 - r * s, s, s, 'piedra'));
      const top = GROUND - levels * s;
      out.push(box(x, top - 8, 3 * s, 16, 'piedra'));
      for (const dx of [-50, 0, 50]) { const b = box(x + dx, top - 16 - 13, 20, 26, 'piedra'); if (!dx) b.plugin.bandera = true; out.push(b); }
    };
    tower(cx - 230, 11); tower(cx + 230, 11);
    const x0 = cx - 230 + s + 6, x1 = cx + 230 - s - 6, nb = 7, ww = (x1 - x0) / nb, wh = 30;
    for (let r = 0; r < 7; r++) {
      const y = GROUND - wh / 2 - r * wh;
      if (r % 2) {
        out.push(box(x0 + ww / 4, y, ww / 2, wh, 'piedra'));
        for (let c = 0; c < nb - 1; c++) out.push(box(x0 + ww / 2 + ww * (c + 0.5), y, ww, wh, 'piedra'));
        out.push(box(x1 - ww / 4, y, ww / 2, wh, 'piedra'));
      } else for (let c = 0; c < nb; c++) out.push(box(x0 + ww * (c + 0.5), y, ww, wh, 'piedra'));
    }
    const top = GROUND - 7 * wh;
    for (let x = x0 + 12; x < x1 - 10; x += 44) out.push(box(x + 10, top - 13, 20, 26, 'piedra'));
    return out;
  },
  puente(cx) {
    const out = [], L = cx - 300, R = cx + 300, deck = 700;
    const pier = x => Bodies.rectangle(x, (deck + GROUND) / 2 + 6, 70, GROUND - deck + 12, { isStatic: true, plugin: { w: 70, h: GROUND - deck + 12, mat: 'piedra' } });
    out.push(pier(L - 35), pier(R + 35));
    const n = 12, pw = (R - L) / n, planks = [];
    for (let i = 0; i < n; i++) { const p = box(L + pw * (i + 0.5), deck + 7, pw - 4, 14, 'madera', { collisionFilter: { group: -1 } }); planks.push(p); out.push(p); }
    const cons = [];
    cons.push(Constraint.create({ pointA: { x: L, y: deck + 7 }, bodyB: planks[0], pointB: { x: -pw / 2 + 2, y: 0 }, stiffness: 0.9, length: 0 }));
    for (let i = 0; i < n - 1; i++) cons.push(Constraint.create({ bodyA: planks[i], pointA: { x: pw / 2 - 2, y: 0 }, bodyB: planks[i + 1], pointB: { x: -pw / 2 + 2, y: 0 }, stiffness: 0.9, length: 4 }));
    cons.push(Constraint.create({ pointA: { x: R, y: deck + 7 }, bodyB: planks[n - 1], pointB: { x: pw / 2 - 2, y: 0 }, stiffness: 0.9, length: 0 }));
    cons.forEach(c => { c.plugin = { brk: c.length + 26 }; });
    breakables = cons;
    for (let i = 0; i < 5; i++) out.push(box(L + 90 + i * 100, deck - 25, 40, 36, 'madera'));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) out.push(box(cx - 40 + c * 40 + r * 20, deck - 20 - r * 40, 38, 38, 'madera'));
    return { bodies: out, cons };
  }
};
function rebuild() {
  Composite.clear(world, false, true);
  engine.gravity.y = S.grav;
  breakables = []; cuartos = []; bullets = []; cargas = []; parts.length = 0; grab = lleva = aim = null; caido = -1; $('fin').hidden = true;
  field.clear(); field.total = 0;
  const ground = Bodies.rectangle(800, GROUND + 100, 6000, 200, { isStatic: true, friction: 1, plugin: { ground: true } });
  Composite.add(world, ground);
  const r = SCENES[S.scene](1080);
  if (Array.isArray(r)) Composite.add(world, r); else { Composite.add(world, r.bodies); Composite.add(world, r.cons); }
  piezas = (Array.isArray(r) ? r : r.bodies).filter(b => !b.isStatic && !b.plugin.mueble).map(b => ({ b, x: b.position.x, y: b.position.y }));
  for (const b of Array.isArray(r) ? r : r.bodies) b.plugin.de = { x: b.position.x, y: b.position.y };
  enteras = (Array.isArray(r) ? r : r.bodies).filter(b => !b.plugin.mueble).map(({ plugin: p }) => ({ x: p.de.x - p.w / 2, y: p.de.y - p.h / 2, w: p.w, h: p.h, mat: p.mat }));
  pinta();
  // grúa y bola
  ball = Bodies.circle(crane.anchor.x, crane.anchor.y + LARGO, 46, { density: 0.02 * S.mass, frictionAir: 0.002, friction: 0.2, restitution: 0.05, plugin: { ball: true, mat: 'acero' } });
  ball.sleepThreshold = Infinity;
  rope = Constraint.create({ pointA: { ...crane.anchor }, bodyB: ball, length: LARGO, stiffness: 0.95, damping: 0 });
  Composite.add(world, [ball, rope]);
  document.querySelectorAll('#scenes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s == S.scene));
}
// la obra se pinta entera; cada pieza se queda con su sitio (plugin.de) y dibuja solo ese trozo
let enteras = [];
function pinta() { obra = pintaObra(S.scene, enteras, cuartos, Math.min(2.4, Math.max(1, base.s * dpr * 1.25))); }
// se mira cuánto se separan entre sí, no del suelo: el edificio entero se asienta un poco al empezar
const rota = ([t, ...m]) => Math.abs(t.b.angle) > 0.16 || m.some(({ b, x, y }) => Math.abs(b.angle - t.b.angle) > 0.14 || Math.hypot(b.position.x - x - t.b.position.x + t.x, b.position.y - y - t.b.position.y + t.y) > 17);
// una habitación se rompe en cuanto cede su techo o uno de sus tabiques
function miraCuartos() {
  for (const q of cuartos) if (!q.roto && rota(q.de)) {
    q.roto = true; const [a, c] = q.tipo == 'escalera' ? ['#ece2c9', '#4f8276'] : PAPEL[q.i % PAPEL.length], v = q.de[0].b.velocity;
    for (let i = 0; i < 26; i++) esquirla(q.x + Math.random() * q.w, q.y + Math.random() * q.h, v.x * 0.5 + (Math.random() - 0.5) * 4, v.y * 0.4 + (Math.random() - 0.7) * 4, Math.random() < 0.6 ? a : c, 4 + Math.random() * 8);
    dustPuff(q.x + q.w / 2, q.y + 50, 0.3, 0, 0, 34); Ruido.yeso();
  }
}
function setBallMass(v) { if (ball) Body.setDensity(ball, 0.02 * v); }

// ---------- polvo: campo de fluido ----------
const DNX = Math.min(innerWidth, innerHeight) < 600 ? 110 : 160, DCW = (VIEW.x1 - VIEW.x0 + 80) / DNX;
const DNY = Math.ceil((GROUND - VIEW.y0 + 60) / DCW) + 1;
const field = new DustField(DNX, DNY, VIEW.x0 - 40, GROUND - (DNY - 1) * DCW, DCW);
const dcv = document.createElement('canvas'); dcv.width = DNX; dcv.height = DNY;
const dctx = dcv.getContext('2d'), dimg = dctx.createImageData(DNX, DNY);
let fno = 0;
const realOn = () => S.dust && S.real;
function dustPuff(x, y, amt, vx, vy, r, heat) { if (realOn()) field.puff(x, y, amt * S.dustAmt, vx, vy, r, heat); }

// ---------- partículas: polvo y esquirlas ----------
const parts = [];
function esquirla(x, y, vx, vy, col, r) { if (S.dust && parts.length < 1800) parts.push({ x, y, vx, vy, life: 1, decay: 0.006 + Math.random() * 0.01, r, col, kind: 1, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4, f: 0.35 + Math.random() * 0.5 }); }
function spawn(x, y, n, col, speed, kind) {
  if (!S.dust) return;
  if (!kind && S.real) return; // el polvo lo hace el campo de fluido
  for (let i = 0; i < n && parts.length < 1800; i++) {
    const a = Math.random() * 6.283, v = speed * (0.3 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, life: 1, decay: kind ? 0.012 + Math.random() * 0.015 : 0.006 + Math.random() * 0.01, r: kind ? 3 + Math.random() * 6 : 8 + Math.random() * 16, col, kind, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.5, f: 0.5 + Math.random() * 0.5 });
  }
}
Events.on(engine, 'collisionStart', e => {
  for (const p of e.pairs) {
    const A = p.bodyA, B = p.bodyB;
    const rv = Math.hypot(A.velocity.x - B.velocity.x, A.velocity.y - B.velocity.y);
    if (rv < 5) continue;
    const sp = p.collision.supports && p.collision.supports[0]; if (!sp) continue;
    const m = (A.plugin && MAT[A.plugin.mat]) || (B.plugin && MAT[B.plugin.mat]) || MAT.hormigon;
    spawn(sp.x, sp.y, Math.min(14, rv * 0.9) | 0, m.base, Math.min(4, rv * 0.25), 0);
    const onGround = (A.plugin && A.plugin.ground) || (B.plugin && B.plugin.ground);
    const mvx = (A.velocity.x + B.velocity.x) * 0.5, mvy = (A.velocity.y + B.velocity.y) * 0.5;
    const soft = (A.plugin && A.plugin.mat == 'madera') || (B.plugin && B.plugin.mat == 'madera') ? 0.45 : 1;
    dustPuff(sp.x, sp.y, Math.min(0.9, rv * 0.045) * soft * (onGround ? 1.5 : 1), mvx * 0.5 + (Math.random() - 0.5) * rv * 0.6, onGround ? -rv * 0.08 : mvy * 0.3 - rv * 0.15, 16 + rv * 2.2);
    for (const b of [A, B]) if (!b.isStatic) { b.plugin = b.plugin || {}; b.plugin.hit = fno; }
    if (rv > 10) spawn(sp.x, sp.y, Math.min(10, rv * 0.5) | 0, m.edge, Math.min(9, rv * 0.5), 1);
    if (rv > 14) shakeIt(Math.min(10, rv * 0.35));
    Ruido.golpe(A, B, rv);
  }
});
// al irse lo que la sujetaba, la pieza dormida despierta: si no, se queda flotando
Events.on(engine, 'collisionEnd', e => { for (const p of e.pairs) for (const b of [p.bodyA, p.bodyB]) if (b.isSleeping) Sleeping.set(b, false); });
let shake = 0, flash = 0, rings = [];
function shakeIt(v) { if (S.shake) shake = Math.max(shake, v); }
function explode(p) {
  const R = 240 * Math.sqrt(S.pow), F = 26 * S.pow;
  for (const b of Composite.allBodies(world)) {
    if (b.isStatic) continue;
    Sleeping.set(b, false); // todas: las de arriba también se quedan sin apoyo
    const dx = b.position.x - p.x, dy = b.position.y - p.y, d = Math.hypot(dx, dy);
    if (d > R) continue;
    const k = F * (1 - d / R) / Math.sqrt(Math.max(0.5, b.mass * 0.35));
    Body.setVelocity(b, { x: b.velocity.x + dx / (d + 1) * k, y: b.velocity.y + dy / (d + 1) * k - k * 0.25 });
    Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.4 * (1 - d / R));
  }
  for (const c of breakables) { const a = c.bodyB ? c.bodyB.position : c.pointA; if (Math.hypot(a.x - p.x, a.y - p.y) < R * 0.6) c.plugin.broken = true; }
  Ruido.bum(S.pow);
  spawn(p.x, p.y, 70, '#d8cdb6', 7, 0); spawn(p.x, p.y, 40, '#4a3a34', 14, 1); spawn(p.x, p.y, 34, '#f2a23a', 12, 1);
  if (realOn()) { field.blast(p.x, p.y, R * 0.85, 0.9 * S.dustAmt * Math.sqrt(S.pow)); if (GROUND - p.y < 160) field.puff(p.x, GROUND - 10, 1.2 * S.dustAmt, 0, -2, R * 0.5); }
  for (const b of Composite.allBodies(world)) if (!b.isStatic && Math.hypot(b.position.x - p.x, b.position.y - p.y) < R) { b.plugin = b.plugin || {}; b.plugin.hit = fno; }
  flash = 1; rings.push({ x: p.x, y: p.y, r: 10, a: 1, R }); shakeIt(18 * Math.min(2, S.pow));
}

// ---------- cañón ----------
const CANNON = { x: 110, y: GROUND - 34 };
function shotVel(from, to) {
  let vx = (from.x - to.x) * 0.11, vy = (from.y - to.y) * 0.11;
  const L = Math.hypot(vx, vy); if (L > 42) { vx *= 42 / L; vy *= 42 / L; }
  return { x: vx, y: vy };
}
function muzzle(v) { const L = Math.hypot(v.x, v.y) || 1; return { x: CANNON.x + v.x / L * 52, y: CANNON.y + v.y / L * 52 }; }
function fire(v) {
  const m = muzzle(v);
  const b = Bodies.circle(m.x, m.y, 15, { density: 0.03, frictionAir: 0.005, restitution: 0.1, plugin: { ball: true, mat: 'acero', born: performance.now() } });
  Body.setVelocity(b, v); Composite.add(world, b); bullets.push(b);
  if (bullets.length > 25) Composite.remove(world, bullets.shift());
  spawn(m.x, m.y, 18, '#cfc8bb', 3, 0); dustPuff(m.x, m.y, 0.7, v.x * 0.5, v.y * 0.5, 26, 0.7); shakeIt(5); Ruido.canon();
}

// ---------- dinamita: se saca de la caja y se deja donde se quiera ----------
const CAJA = { x: 440, y: GROUND - 24 }, MECHA = 66; // pasos de simulación: algo más de un segundo
let cargas = [], lleva = null;
const piezaEn = p => { const l = Query.point(Composite.allBodies(world), p).filter(b => b !== ball && !(b.plugin && b.plugin.ground)); return l[l.length - 1]; };
function dejaCarga(p) {
  const b = piezaEn(p); // sobre una pieza se queda pegada; en el aire, cae
  cargas.push({ x: p.x, y: Math.min(p.y, GROUND - 17), vy: 0, t: MECHA, b, l: b && Vector.rotate(Vector.sub(p, b.position), -b.angle), a: b ? b.angle : 0 });
}
function stepCargas() {
  for (let i = cargas.length - 1; i >= 0; i--) {
    const c = cargas[i];
    if (c.b) { const q = Vector.add(c.b.position, Vector.rotate(c.l, c.b.angle)); c.x = q.x; c.y = q.y; }
    else if (c.y < GROUND - 17) {
      c.vy += 0.28 * S.grav; c.y = Math.min(GROUND - 17, c.y + c.vy);
      const b = piezaEn({ x: c.x, y: c.y + 15 }); if (b) { c.b = b; c.l = Vector.rotate(Vector.sub(c, b.position), -b.angle); }
    }
    if (--c.t <= 0) { cargas.splice(i, 1); explode(c); }
  }
}
function drawCartuchos(x, y, a, t) {
  ctx.save(); ctx.translate(wx(x), wy(y)); ctx.rotate(a); ctx.scale(scale, scale);
  for (const dx of [-9.5, 0, 9.5]) { ctx.fillStyle = BERMELLON; ctx.beginPath(); ctx.roundRect(dx - 4.6, -17, 9.2, 34, 1.5); ctx.fill(); caja(ctx, dx - 3.2, -16, 2.2, 32, 'rgba(255,235,210,.45)'); caja(ctx, dx + 2.4, -16, 2.2, 32, 'rgba(70,10,10,.3)'); }
  caja(ctx, -15, -5, 30, 9, '#f6e7c6'); caja(ctx, -15, 2, 30, 2, '#cdb78c');
  const m = t == null ? 1 : t / MECHA, px = 9 * m, py = -17 - 17 * m;
  ctx.strokeStyle = TINTA; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, -17); ctx.quadraticCurveTo(0, py, px, py); ctx.stroke();
  if (t != null) { ctx.translate(px, py); ctx.rotate(Math.random() * 6); for (let i = 0; i < 4; i++) { ctx.rotate(0.785); const l = 7 + Math.random() * 9; forma(ctx, i % 2 ? '#fff6c8' : '#f59a23', -l, 0, 0, -2.2, l, 0, 0, 2.2); } }
  ctx.restore();
}
function drawCaja() {
  for (const dx of [-17, 0, 17]) drawCartuchos(CAJA.x + dx, CAJA.y - 20, 0);
  ctx.save(); ctx.translate(wx(CAJA.x), wy(CAJA.y)); ctx.scale(scale, scale);
  for (const y of [-22, -6, 9]) { caja(ctx, -40, y, 80, 14.5, '#c58f52'); caja(ctx, -40, y, 80, 2, 'rgba(255,240,205,.5)'); caja(ctx, -40, y + 12.5, 80, 2, 'rgba(70,30,10,.45)'); }
  for (const x of [-40, 32]) { caja(ctx, x, -22, 8, 46, '#a8733c'); for (const y of [-15, 1, 16]) bola(ctx, x + 4, y, 1.5, '#5c3817'); }
  ctx.font = '30px "Passion One",Impact,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(60,20,10,.82)'; ctx.fillText('¡PUM!', 0, 2);
  ctx.restore();
}

// ---------- la herramienta elegida: decide qué hace un toque donde no hay nada que coger ----------
const FRASE = { bola: 'Echa la bola hacia atrás y suéltala.', canon: 'Toca donde quieras pegar el cañonazo.', dinamita: 'Toca donde quieras la explosión.', mano: 'Coge una pieza y tírala.' };
let herramienta = 'bola', callaT = 0;
function di(t) { clearTimeout(callaT); $('hint').textContent = t; $('hint').classList.remove('used'); callaT = setTimeout(calla, 9000); }
Shell.pick('tools', 't', herramienta, t => { herramienta = t; di(FRASE[t]); Ruido.abre(); });
// el cañonazo que pasa por donde se ha tocado
function disparaA(p) {
  const dx = p.x - CANNON.x, dy = p.y - CANNON.y, n = Math.min(55, Math.max(16, Math.hypot(dx, dy) / 28));
  let vx = dx / n * (1 + 0.0025 * n), vy = dy / n * (1 + 0.0025 * n) - 0.139 * S.grav * n;
  const L = Math.hypot(vx, vy); if (L > 46) { vx *= 46 / L; vy *= 46 / L; }
  fire({ x: vx, y: vy });
}
// la pieza más cercana al dedo, aunque no le dé de lleno
function cerquita(p, r) {
  let mejor = null, d = r;
  for (const b of Composite.allBodies(world)) if (!b.isStatic && b !== ball) { const q = Math.hypot(b.position.x - p.x, b.position.y - p.y); if (q < d) { d = q; mejor = b; } }
  return mejor;
}

// ---------- las frases ----------
const calla = () => { $('hint').classList.add('used'); };
let tocado = false; // hasta entonces, la pista mece la bola
// ---------- entrada: cada cosa se coge directamente ----------
let aim = null;
const ptr = ev => { const r = cv.getBoundingClientRect(); return toWorld(ev.clientX - r.left, ev.clientY - r.top); };
cv.addEventListener('contextmenu', e => e.preventDefault());
// un dedo usa la herramienta; dos dedos acercan y desplazan la vista
const fingers = new Map(); let pinch = null;
const coge = (b, a, l, k) => { grab = Constraint.create({ pointA: { ...a }, bodyB: b, pointB: l, stiffness: k, damping: 0.08, length: 0 }); Composite.add(world, grab); };
const pinchState = () => { const [a, b] = [...fingers.values()], r = cv.getBoundingClientRect(); return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top }; };
cv.addEventListener('pointerdown', ev => {
  cv.setPointerCapture(ev.pointerId);
  fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (fingers.size > 1) { aim = lleva = null; release(); if (fingers.size == 2) pinch = pinchState(); return; }
  const p = ptr(ev);
  calla(); Ruido.abre(); tocado = true;
  // qué hay bajo el dedo. En pantallas pequeñas, lo que se coge es más ancho que su dibujo
  const cerca = (q, r) => Math.hypot(p.x - q.x, p.y - q.y) < Math.max(r, (ev.pointerType == 'touch' ? 30 : 18) / scale);
  if (!cerca(ball.position, 52)) {
    if (cerca({ x: CAJA.x, y: CAJA.y - 14 }, 50)) { lleva = { x: p.x, y: p.y, alza: ev.pointerType == 'touch' ? 46 / scale : 0 }; return; }
    if (cerca(CANNON, 50)) { aim = { from: p, to: p }; return; }
    if (herramienta == 'canon') { aim = { from: p, to: p, toque: true }; return; } // arrastrar apunta como un tirachinas; tocar dispara ahí
    if (herramienta == 'dinamita') { lleva = { x: p.x, y: p.y, x0: p.x, y0: p.y, alza: 0 }; return; }
    const l = Query.point(Composite.allBodies(world).filter(b => !b.isStatic && b !== ball), p), b = l[l.length - 1];
    if (b) { Sleeping.set(b, false); coge(b, p, Vector.rotate(Vector.sub(p, b.position), -b.angle), 0.12); return; }
    if (herramienta == 'mano') { const c = cerquita(p, 70 / Math.min(1, scale * 2)); if (c) { Sleeping.set(c, false); coge(c, { ...c.position }, { x: 0, y: 0 }, 0.12); grab.dx = c.position.x - p.x; grab.dy = c.position.y - p.y; } return; }
  }
  // ni caja, ni cañón, ni pieza: la bola, sin que salte hacia el dedo
  coge(ball, { ...ball.position }, { x: 0, y: 0 }, 0.05); grab.dx = ball.position.x - p.x; grab.dy = ball.position.y - p.y;
});
cv.addEventListener('pointermove', ev => {
  if (fingers.has(ev.pointerId)) fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pinch) {
    if (fingers.size != 2) return;
    const q = pinchState(), z = Math.min(4, Math.max(1, zoom * q.d / pinch.d)), k = z / zoom;
    panX = q.x - (pinch.x - panX) * k; panY = q.y - (pinch.y - panY) * k; zoom = z; pinch = q;
    applyView(); return;
  }
  const p = ptr(ev);
  if (aim) aim.to = p;
  if (lleva) { lleva.x = p.x; lleva.y = p.y; }
  if (grab) { grab.pointA.x = p.x + (grab.dx || 0); grab.pointA.y = p.y + (grab.dy || 0); }
});
const release = () => {
  if (aim) { const v = shotVel(aim.from, aim.to); if (Math.hypot(v.x, v.y) > 2) fire(v); else if (aim.toque) disparaA(aim.from); aim = null; }
  if (lleva) { const q = { x: lleva.x, y: lleva.y - lleva.alza }; if (lleva.x0 != null || Math.hypot(lleva.x - CAJA.x, lleva.y - CAJA.y) > 60) { dejaCarga(q); Ruido.mecha(); } lleva = null; } // devuelta a la caja, no pasa nada
  if (grab) { Composite.remove(world, grab); grab = null; }
};
const lift = ev => {
  fingers.delete(ev.pointerId);
  if (pinch) { if (!fingers.size) pinch = null; else if (fingers.size == 2) pinch = pinchState(); return; }
  if (ev.type == 'pointercancel') aim = lleva = null;
  release();
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);

// ---------- dibujo ----------
function dibujaBola(x, y, R, a) {
  const r = R * scale; ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (R > 30) { ctx.fillStyle = '#3c4449'; ctx.fillRect(-r * 0.16, -r * 1.2, r * 0.32, r * 0.35); ctx.strokeStyle = '#3c4449'; ctx.lineWidth = r * 0.09; ctx.beginPath(); ctx.arc(0, -r * 1.24, r * 0.13, 0, 6.283); ctx.stroke(); }
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.08, 0, 0, r);
  g.addColorStop(0, '#a9b4b5'); g.addColorStop(0.28, '#5d6a70'); g.addColorStop(0.72, '#30383e'); g.addColorStop(1, '#1b2026');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  if (R > 30) { // rozaduras, y la luz que rebota del suelo
    ctx.strokeStyle = 'rgba(205,215,212,.35)'; ctx.lineWidth = r * 0.03; for (const [u, v, l] of [[-0.3, 0.32, 0.3], [0.1, 0.5, 0.22], [0.3, -0.1, 0.2], [-0.05, 0.12, 0.13]]) { ctx.beginPath(); ctx.moveTo(u * r, v * r); ctx.lineTo((u + l) * r, (v - l * 0.4) * r); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(240,170,110,.45)'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0.5, 2.1); ctx.stroke();
  }
  ctx.restore();
}
function drawBody(b) {
  const pl = b.plugin || {};
  if (pl.ground) return;
  if (pl.ball) { const a = b === ball ? cable().a : 0; dibujaBola(wx(b.position.x), wy(b.position.y), b.circleRadius, a); return; }
  const w = pl.w, h = pl.h;
  ctx.save(); ctx.translate(wx(b.position.x), wy(b.position.y)); ctx.rotate(b.angle); ctx.scale(scale, scale);
  if (pl.mueble) MUEBLE[pl.mueble][2](ctx);
  else if (pl.de && obra) {
    if (pl.bandera) { // el banderín de las torres
      caja(ctx, -1.5, -h / 2 - 62, 3, 62, '#5a351f'); const t = performance.now() / 260, y = -h / 2 - 60;
      ctx.fillStyle = BERMELLON; ctx.beginPath(); ctx.moveTo(1, y); for (let i = 1; i <= 8; i++) ctx.lineTo(1 + i * 6, y + i * 1.7 + Math.sin(i * 0.8 - t) * i * 0.5); for (let i = 8; i >= 0; i--) ctx.lineTo(1 + i * 6, y + 28 - i * 1.7 + Math.sin(i * 0.8 - t) * i * 0.5); ctx.fill();
    }
    if (pl.antena) { for (const [x, y, l] of [[62, 74, 0], [62, 68, 17], [62, 58, 13], [62, 48, 9]]) l ? raya(ctx, TINTA, 2, x - l, -h / 2 - y, x + l, -h / 2 - y) : raya(ctx, TINTA, 2.6, x, -h / 2, x, -h / 2 - y); }
    const e = obra.e; ctx.drawImage(obra.c, (pl.de.x - w / 2 - obra.x) * e, (pl.de.y - h / 2 - obra.y) * e, w * e, h * e, -w / 2 - 0.25, -h / 2 - 0.25, w + 0.5, h + 0.5);
  }
  ctx.restore();
}
function drawCuartos() {
  if (!obra?.pisos) return; const e = obra.e;
  for (const q of cuartos) if (!q.roto) { const { b, x, y } = q.de[0]; ctx.save(); ctx.translate(wx(b.position.x), wy(b.position.y)); ctx.rotate(b.angle); ctx.scale(scale, scale); ctx.drawImage(obra.pisos, (q.x - obra.x) * e, (q.y - obra.y) * e, q.w * e, q.h * e, q.x - x, q.y - y - 1, q.w, q.h + 2); ctx.restore(); }
}
function drawShadows(bodies) { // sol a la izquierda: la sombra cae hacia la derecha
  const gy = wy(GROUND);
  ctx.fillStyle = '#2a1512';
  for (const b of bodies) {
    if (b.isStatic) continue;
    const hgt = GROUND - b.bounds.max.y; if (hgt > 420 || hgt < -10) continue;
    const k = 1 - Math.max(0, hgt) / 420, w = (b.bounds.max.x - b.bounds.min.x) * scale * (0.7 + 0.5 * k);
    ctx.globalAlpha = 0.3 * k;
    ctx.beginPath(); ctx.ellipse(wx(b.position.x) + (8 + hgt * 0.16) * scale, gy + 3 * scale, w / 2, 5 * scale * k + 1, 0, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// la curva del cable: recta si está tenso; si sobra, hace un seno que cae por su peso. a: cómo cuelga la bola
function cable() {
  const o = { x: crane.anchor.x, y: crane.anchor.y + 7 }, p = ball.position, d = Math.max(1, Math.hypot(p.x - o.x, p.y - o.y)), sobra = Math.max(0, LARGO - 7 - d);
  const panza = Math.sqrt(sobra * (d + sobra * 0.5)) * 0.7, ancho = Math.min(70, sobra * 0.3) * Math.max(0, 1 - Math.abs(p.x - o.x) / 240); // el ancho separa las dos ramas
  const y = (o.y + p.y) / 2 + panza, c1 = { x: o.x + ancho, y }, c2 = { x: p.x - ancho, y };
  return { o, c1, c2, a: Math.atan2(c2.y - p.y, c2.x - p.x) + Math.PI / 2 };
}
function drawCrane() {
  ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale); ctx.lineCap = 'round';
  const { x, top, jibA, jibB, anchor } = crane, a = x - 17, b = x + 17, osc = '#a32718';
  forma(ctx, '#8f877b', x - 46, GROUND, x - 36, GROUND - 24, x + 36, GROUND - 24, x + 46, GROUND); caja(ctx, x - 36, GROUND - 24, 72, 4, '#b9b0a0');
  for (let y = GROUND - 24, i = 0; y > top + 50; y -= 40, i++) { const v = Math.max(top + 44, y - 40), c = i % 6 > 3 ? '#f5ead2' : BERMELLON; raya(ctx, i % 6 > 3 ? '#cdbd9d' : osc, 2.6, b, y, a, v); raya(ctx, c, 2.6, a, y, b, v); raya(ctx, c, 3, a, v, b, v); raya(ctx, c, 6, a, y, a, v); raya(ctx, i % 6 > 3 ? '#cdbd9d' : osc, 6, b, y, b, v); }
  // tirantes, pico y pluma
  raya(ctx, TINTA, 2, x, top - 58, jibA + 14, top); raya(ctx, TINTA, 2, x, top - 58, x + (jibB - x) * 0.72, top);
  forma(ctx, BERMELLON, x - 17, top, x - 3, top - 60, x + 3, top - 60, x + 17, top); forma(ctx, SITIO[S.scene].cielo[1], x - 9, top - 4, x, top - 42, x + 9, top - 4);
  for (let u = jibA; u < jibB - 5; u += 26) { raya(ctx, osc, 2.2, u, top + 17, u + 13, top); raya(ctx, osc, 2.2, u + 13, top, u + 26, top + 17); }
  raya(ctx, BERMELLON, 5, jibA, top, jibB, top); raya(ctx, BERMELLON, 5, jibA, top + 17, jibB, top + 17); raya(ctx, BERMELLON, 5, jibB, top, jibB, top + 17);
  caja(ctx, jibA - 8, top + 4, 50, 46, '#b7ad9b'); caja(ctx, jibA - 8, top + 4, 50, 5, '#d8cfbd'); caja(ctx, jibA + 16, top + 4, 2, 46, 'rgba(50,30,25,.4)'); // contrapeso
  caja(ctx, x - 21, top + 14, 46, 44, '#f5ead2'); caja(ctx, x - 21, top + 52, 46, 6, '#cdbd9d'); forma(ctx, '#2f6473', x - 2, top + 20, x + 25, top + 20, x + 25, top + 44, x - 2, top + 44); forma(ctx, 'rgba(255,255,255,.4)', x + 4, top + 20, x + 11, top + 20, x + 3, top + 44, x - 2, top + 44); // cabina
  caja(ctx, anchor.x - 15, top + 13, 30, 9, TINTA); bola(ctx, anchor.x - 9, top + 12, 4, '#6d7d82'); bola(ctx, anchor.x + 9, top + 12, 4, '#6d7d82');
  const { o, c1, c2, a: q } = cable(), p = ball.position; ctx.strokeStyle = TINTA; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p.x + Math.sin(q) * 62, p.y - Math.cos(q) * 62); ctx.stroke();
  ctx.restore();
}
function drawCannon(v) {
  const a = v ? Math.atan2(v.y, v.x) : -0.5;
  ctx.save(); ctx.translate(wx(CANNON.x), wy(CANNON.y)); ctx.scale(scale, scale);
  forma(ctx, '#8a5a30', -48, 34, -40, 34, 14, 6, 6, -6); // cureña
  ctx.save(); ctx.rotate(a); const g = ctx.createLinearGradient(0, -16, 0, 16); g.addColorStop(0, '#f0cb74'); g.addColorStop(0.35, '#c08a35'); g.addColorStop(1, '#6d4520');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, -15); ctx.lineTo(56, -11); ctx.lineTo(56, 11); ctx.lineTo(-14, 15); ctx.quadraticCurveTo(-24, 0, -14, -15); ctx.fill(); bola(ctx, -24, 0, 5, '#9a6a2c');
  for (const [x, h] of [[-4, 17], [22, 15.5], [53, 14]]) { ctx.fillStyle = g; ctx.fillRect(x, -h, 7, h * 2); } caja(ctx, 59, -8, 2, 16, TINTA); ctx.restore();
  ctx.strokeStyle = '#7b4d28'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 14, 18, 0, 6.283); ctx.stroke(); ctx.lineWidth = 2.6; for (let i = 0; i < 4; i++) { const c = Math.cos(i * 0.785), d = Math.sin(i * 0.785); ctx.beginPath(); ctx.moveTo(-c * 17, 14 - d * 17); ctx.lineTo(c * 17, 14 + d * 17); ctx.stroke(); }
  ctx.strokeStyle = TINTA; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 14, 20.5, 0, 6.283); ctx.stroke(); bola(ctx, 0, 14, 4.5, '#c08a35');
  ctx.restore();
}
function drawAim() {
  if (!aim) return;
  const v = shotVel(aim.from, aim.to), m = muzzle(v);
  ctx.fillStyle = BERMELLON;
  let x = m.x, y = m.y, vx = v.x, vy = v.y;
  const g = 0.001 * S.grav * (1000 / 60) ** 2;
  for (let i = 0; i < 120; i++) {
    vy += g; vx *= 0.995; vy *= 0.995; x += vx; y += vy;
    if (y > GROUND || x > VIEW.x1 + 100) break;
    if (i % 3 == 0) { ctx.beginPath(); ctx.arc(wx(x), wy(y), Math.max(2, (6 - i * 0.03) * scale), 0, 6.283); ctx.fill(); }
  }
  ctx.strokeStyle = TINTA; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(wx(aim.from.x), wy(aim.from.y)); ctx.lineTo(wx(aim.to.x), wy(aim.to.y)); ctx.stroke(); ctx.setLineDash([]);
}
function drawParts() {
  for (const p of parts) {
    ctx.globalAlpha = p.kind ? Math.min(1, p.life * 1.5) : p.life * 0.35;
    ctx.fillStyle = p.col;
    if (p.kind) { const r = p.r * scale; ctx.save(); ctx.translate(wx(p.x), wy(p.y)); ctx.rotate(p.a); ctx.fillRect(-r / 2, -r * p.f / 2, r, r * p.f); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(wx(p.x), wy(p.y), p.r * scale * (1.6 - p.life * 0.6), 0, 6.283); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
function stepParts() {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx; p.y += p.vy;
    if (p.kind) { p.vy += 0.35 * S.grav; p.a += p.va; if (p.y > GROUND - 2) { p.y = GROUND - 2; p.vy *= -0.3; p.vx *= 0.6; p.va *= 0.5; } }
    else { p.vx *= 0.94; p.vy = p.vy * 0.94 - 0.04; }
    p.life -= p.decay;
    if (p.life <= 0) parts.splice(i, 1);
  }
}

function stepDust(n) {
  fno++;
  field.wind = S.wind; field.heavy = 1;
  // las piezas que se mueven arrastran el aire; las recién golpeadas sueltan polvo al caer y rozar
  if (n == 0) for (const b of Composite.allBodies(world)) {
    if (b.isStatic || b.isSleeping) continue;
    const sp = Math.hypot(b.velocity.x, b.velocity.y); if (sp < 1.2) continue;
    const r = Math.min(70, Math.sqrt(b.area) * 0.6);
    field.drag(b.position.x, b.position.y, r, b.velocity.x, b.velocity.y);
    const hit = b.plugin && b.plugin.hit != null ? fno - b.plugin.hit : 1e9;
    if (b !== ball && hit < 90 && sp > 2.5 && Math.random() < 0.5) {
      const soft = b.plugin && b.plugin.mat == 'madera' ? 0.35 : 1;
      field.puff(b.position.x - b.velocity.x * 2, b.position.y - b.velocity.y * 2, 0.035 * Math.min(sp, 12) * soft * S.dustAmt * (1 - hit / 90), -b.velocity.x * 0.2, -b.velocity.y * 0.2, r * 0.8);
    }
  }
  field.step();
}
function drawDust() {
  if (!realOn() || !(field.total > 0.02)) return;
  field.render(dimg, SITIO[S.scene].polvo); dctx.putImageData(dimg, 0, 0);
  ctx.save();
  ctx.beginPath(); ctx.rect(-50, -50, W + 100, wy(GROUND) + 50); ctx.clip();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(dcv, wx(field.x0), wy(field.y0), DNX * DCW * scale, DNY * DCW * scale);
  ctx.restore();
}

// ---------- cuándo ha caído: con un tercio de las piezas fuera de su sitio, se espera a verlo y salen los botones ----------
const ORDEN = Object.keys(OBRA), sigue = () => ORDEN[(ORDEN.indexOf(S.scene) + 1) % ORDEN.length];
let mira = 0;
function miraCaida() {
  if (caido == -2) return;
  if (caido < 0) {
    if (++mira % 10) return;
    const n = piezas.filter(({ b, x, y }) => Math.hypot(b.position.x - x, b.position.y - y) > 45).length;
    if (n > piezas.length / 3) caido = 200;
  } else if (!--caido) {
    caido = -2; $('next').textContent = 'Ahora, ' + OBRA[sigue()][0]; $('again').textContent = /^el/.test(OBRA[S.scene][0]) ? 'Levantarlo otra vez' : 'Levantarla otra vez';
    $('fin').hidden = false; $('dice').textContent = 'Al suelo.'; window.Siguiente?.(9000);
  }
}
function ponObra(s) { S.scene = s; zoom = 1; piezas = []; onResize(W, H); rebuild(); snapS(); }

// ---------- bucle ----------
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = now - last; last = now; if (dt > 100) dt = 100;
  if (!S.paused) {
    acc += dt * (S.slow ? 0.25 : 1);
    let n = 0;
    while (acc >= STEP && n < 3) {
      // el cable tira, pero no empuja: si la bola se acerca, se afloja y cuelga
      rope.stiffness = Vector.magnitude(Vector.sub(ball.position, crane.anchor)) > LARGO ? 0.95 : 1e-6;
      Engine.update(engine, STEP);
      // uniones que se rompen
      for (const c of breakables) {
        if (c.plugin.broken) continue;
        const a = c.bodyA ? Vector.add(c.bodyA.position, Vector.rotate(c.pointA, c.bodyA.angle)) : c.pointA;
        const b = Vector.add(c.bodyB.position, Vector.rotate(c.pointB, c.bodyB.angle));
        if (Vector.magnitude(Vector.sub(a, b)) > c.plugin.brk) c.plugin.broken = true;
      }
      for (const c of breakables) if (c.plugin.broken && !c.plugin.gone) { Composite.remove(world, c); c.plugin.gone = true; const p = c.bodyB.position; spawn(p.x, p.y, 10, '#c9a272', 4, 1); dustPuff(p.x, p.y, 0.25, 0, -1, 24); }
      stepParts();
      if (realOn()) stepDust(n);
      stepCargas(); miraCuartos(); miraCaida();
      acc -= STEP; n++;
    }
    if (n == 3) acc = 0;
    // fuera de la escena
    for (const b of Composite.allBodies(world)) if (!b.isStatic && (b.position.y > 1600 || b.position.x < -800 || b.position.x > 2600) && b !== ball) Composite.remove(world, b);
  }
  // dibujo
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake; shake *= 0.88;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (bgDirty) drawBackground();
  ctx.translate(sx, sy);
  ctx.drawImage(bg, panX - 12, panY - 12, W * zoom + 24, H * zoom + 24);
  const bodies = Composite.allBodies(world);
  drawShadows(bodies);
  drawCrane(); drawCaja(); drawCuartos();
  for (const b of bodies) if (b.isStatic && !(b.plugin && b.plugin.ground)) drawBody(b);
  // puente: cuerdas
  ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 3.5 * scale;
  for (const c of breakables) if (!c.plugin.gone) {
    const a = c.bodyA ? Vector.add(c.bodyA.position, Vector.rotate(c.pointA, c.bodyA.angle)) : c.pointA;
    const b = Vector.add(c.bodyB.position, Vector.rotate(c.pointB, c.bodyB.angle));
    ctx.beginPath(); ctx.moveTo(wx(a.x), wy(a.y)); ctx.lineTo(wx(b.x), wy(b.y)); ctx.stroke();
  }
  for (const b of bodies) if (!b.isStatic) drawBody(b);
  for (const c of cargas) drawCartuchos(c.x, c.y, c.b ? c.b.angle : 0, c.t);
  if (lleva) drawCartuchos(lleva.x, lleva.y - lleva.alza, 0);
  drawCannon(aim ? shotVel(aim.from, aim.to) : null);
  drawAim();
  if (grab && grab.bodyB !== ball) {
    const b = grab.bodyB, p = Vector.add(b.position, Vector.rotate(grab.pointB, b.angle));
    ctx.strokeStyle = BERMELLON; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(wx(p.x), wy(p.y)); ctx.lineTo(wx(grab.pointA.x), wy(grab.pointA.y)); ctx.stroke(); bola(ctx, wx(p.x), wy(p.y), 4, BERMELLON);
  }
  drawParts();
  drawDust();
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.r += (r.R - r.r) * 0.18; r.a *= 0.9;
    ctx.strokeStyle = `rgba(255,248,224,${r.a})`; ctx.lineWidth = 16 * r.a * scale + 1;
    ctx.beginPath(); ctx.arc(wx(r.x), wy(r.y), r.r * scale, 0, 6.283); ctx.stroke();
    if (r.a < 0.03) rings.splice(i, 1);
  }
  if (flash > 0.01) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = `rgba(255,240,205,${flash * 0.7})`; ctx.fillRect(0, 0, W, H); flash *= 0.82; }
}

// ---------- panel ----------
Shell.pick('scenes', 's', S.scene, ponObra);
new ResizeObserver(() => { document.documentElement.style.setProperty('--barra', $('abajo').offsetHeight + 'px'); dispatchEvent(new Event('resize')); }).observe($('abajo'));
$('again').addEventListener('click', rebuild); $('next').addEventListener('click', () => ponObra(sigue()));
function togglePause() { S.paused = !S.paused; $('pause').textContent = S.paused ? 'Seguir' : 'Pausa'; }
function toggleSlow() { S.slow = !S.slow; $('slowBtn').setAttribute('aria-pressed', S.slow); snapS(); }
$('sonido').addEventListener('click', e => { const b = e.currentTarget, si = b.getAttribute('aria-pressed') != 'true'; b.setAttribute('aria-pressed', si); Ruido.abre(); Ruido.calla(!si); });
$('pause').addEventListener('click', togglePause);
$('rebuild').addEventListener('click', rebuild);
$('slowBtn').addEventListener('click', toggleSlow);
const setGrav = Shell.range('grav', v => '×' + v.toFixed(2), v => { S.grav = v; engine.gravity.y = v; snapS(); });
const setMass = Shell.range('mass', v => '×' + v.toFixed(1), v => { S.mass = v; setBallMass(v); snapS(); });
const setPow = Shell.range('pow', v => '×' + v.toFixed(1), v => { S.pow = v; snapS(); });
Shell.check('dust', v => { S.dust = v; if (!v) { parts.length = 0; field.clear(); field.total = 0; } snapS(); });
Shell.check('realDust', v => { S.real = v; if (!v) { field.clear(); field.total = 0; } snapS(); });
const setDustAmt = Shell.range('dustAmt', v => v == 0 ? 'nada' : '×' + v.toFixed(1), v => { S.dustAmt = v; snapS(); });
const setWind = Shell.range('wind', v => Math.abs(v) < 0.05 ? 'calma' : (v > 0 ? '→ ' : '← ') + Math.abs(v).toFixed(2), v => { S.wind = v; snapS(); });
Shell.check('shake', v => { S.shake = v; snapS(); });
addEventListener('keydown', ev => {
  if (ev.target.closest && ev.target.closest('select,input') || ev.key == ' ' && ev.target.closest && ev.target.closest('button,a')) return;
  Ruido.abre();
  const k = ev.key.toLowerCase();
  if (k == 'arrowleft' || k == 'arrowright') { Body.setVelocity(ball, { x: ball.velocity.x + (k == 'arrowleft' ? -5 : 5), y: ball.velocity.y }); $('hint').classList.add('used'); }
  else if (k == 'r') rebuild(); else if (k == ' ') togglePause(); else if (k == 'l') toggleSlow();
  else return;
  ev.preventDefault();
});
function snapS() { const { scene, grav, mass, pow, slow, dust, shake, real, dustAmt, wind } = S; Shell.snap(() => ({ scene, grav, mass, pow, slow, dust, shake, real, dustAmt, wind })); }

Shell.start(d => {
  if (d.scene && SCENES[d.scene]) S.scene = d.scene;
  if (typeof d.grav == 'number') setGrav(d.grav);
  if (typeof d.pow == 'number') setPow(d.pow);
  if (typeof d.dustAmt == 'number') setDustAmt(d.dustAmt);
  if (typeof d.wind == 'number') setWind(d.wind);
  if (typeof d.real == 'boolean') { $('realDust').checked = d.real; S.real = d.real; }
  if (d.slow) toggleSlow();
  Shell.layout(onResize);
  rebuild();
  document.fonts?.load('90px "Passion One"').then(pinta, () => {}); // el anuncio lleva letras
  if (typeof d.mass == 'number') setMass(d.mass);
  // la bola se mece sola un poco: es lo que se coge
  window.Amago?.(cv, g => { if (g && ball && !S.paused) Body.setVelocity(ball, { x: ball.velocity.x - g * 0.16, y: ball.velocity.y }); }, { puede: () => !tocado });
  requestAnimationFrame(t => { last = t; frame(t); });
});
