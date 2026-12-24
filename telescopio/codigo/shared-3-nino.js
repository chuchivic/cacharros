window.W ||= {};
W.nino = kit.person({ body: { years: 11, height: 1.45, fem: .25, weight: .3, muscle: .25, heads: 6.4 }, skin: W.col('skin'),
  hair: { color: W.col('hair'), length: [8, 4, 5], curl: .3, volume: 1.25, fringe: 5 },
  wear: [{ name: 'trousers', color: W.col('jean'), legs: 1, to: 8.7, ease: 3 }, { name: 'sweater', color: W.col('sweater'), to: 4.4, sleeve: 1, ease: 4.5, bands: [[1.5, 1.95, W.col('second')]], trim: { wide: 5, color: W.col('rim') } }, { is: 'shoes', color: W.col('second') }] });
W.look = () => ({ style: 'flat', light: [W.L.x, W.L.y], warm: W.col('second'), shade: '#8C86C4', ink: W.col('ink'), line: .0042, rim: W.col('lamp'), rimWidth: .008, shadow: FX.mixHex(W.col('floor'), W.col('ink'), .5) });
W.face = p => {   // ejes de la cabeza y punto del ojo
  const vx = p.crown[0] - p.chin[0], vy = p.crown[1] - p.chin[1], H = Math.hypot(vx, vy) || 1, u = [vx / H, vy / H]; let q = [-u[1], u[0]];
  if (q[0] * (p.nose[0] - p.head[0]) + q[1] * (p.nose[1] - p.head[1]) < 0) q = [-q[0], -q[1]];
  const at = (a, b) => [p.nose[0] + q[0] * a * H + u[0] * b * H, p.nose[1] + q[1] * a * H + u[1] * b * H];
  return { H, u, q, at, eye: at(-.1, .11) };
};
W.scope = (c, eye, ang, m, floor) => {   // m: píxeles por metro; el ocular queda en el ojo
  const C = W.tone(W.col('second')), D = W.tone(W.col('jean')), B = W.tone(W.col('lamp')), WD = W.tone(FX.mixHex(W.col('rim'), W.col('main'), .45)), ln = .0042 * 1.45 * m;
  const px = eye[0] + Math.cos(ang) * .62 * m, py = eye[1] + Math.sin(ang) * .62 * m + .1 * m;
  const leg = (x, col) => { const a = [px, py + .02 * m], b = [x, floor], w = .022 * m, p = W.poly([[a[0] - w, a[1]], [a[0] + w, a[1]], [b[0] + w * .6, b[1]], [b[0] - w * .6, b[1]]]); W.fill(c, p, col); W.ink(c, p, ln); };
  c.fillStyle = FX.mixHex(W.col('floor'), W.col('ink'), .5); c.beginPath(); c.ellipse(px - .12 * m, floor, .5 * m, .045 * m, 0, 0, FX.TAU); c.fill();
  leg(px + .05 * m, WD.shade); leg(px - .34 * m, WD.base); leg(px + .4 * m, WD.light);
  const brace = W.poly([[px - .17 * m, py + .5 * (floor - py)], [px + .2 * m, py + .5 * (floor - py)], [px + .2 * m, py + .5 * (floor - py) + .02 * m], [px - .17 * m, py + .5 * (floor - py) + .02 * m]]); W.fill(c, brace, WD.shade); W.ink(c, brace, ln * .7);
  const hub = W.poly([[px - .05 * m, py - .08 * m], [px + .05 * m, py - .08 * m], [px + .06 * m, py + .06 * m], [px - .06 * m, py + .06 * m]]); W.fill(c, hub, D.base); W.ink(c, hub, ln);
  c.save(); c.translate(eye[0], eye[1]); c.rotate(ang); c.scale(m, m);
  const tube = (x0, x1, r0, r1, t) => { const p = W.poly([[x0, -r0], [x1, -r1], [x1, r1], [x0, r0]]); W.fill(c, p, t.base); c.save(); c.clip(p); W.fill(c, W.poly([[x0, r0 * .25], [x1, r1 * .25], [x1, r1], [x0, r0]]), t.shade); W.fill(c, W.poly([[x0, -r0 * .82], [x1, -r1 * .82], [x1, -r1 * .5], [x0, -r0 * .5]]), t.light); c.restore(); W.ink(c, p, ln / m); };
  tube(.0, .035, .026, .026, W.tone(W.col('ink'))); tube(.035, .1, .018, .018, B); tube(.09, .2, .027, .027, D); tube(.19, .25, .046, .055, D); tube(.24, 1.02, .055, .055, C);
  tube(.4, .43, .06, .06, B); tube(.78, .81, .06, .06, B); tube(1, 1.2, .068, .07, D); tube(1.185, 1.21, .075, .075, B);
  tube(.34, .6, .011, .014, D); c.save(); c.translate(0, -.098); tube(.3, .33, .015, .015, W.tone(W.col('ink'))); tube(.33, .52, .012, .012, D); tube(.52, .57, .018, .018, B); c.restore();
  c.fillStyle = D.shade; c.fillRect(.37, -.085, .012, .03); c.fillRect(.5, -.085, .012, .03);
  c.beginPath(); c.arc(.145, .04, .02, 0, FX.TAU); c.fillStyle = B.base; c.fill(); c.lineWidth = ln / m; c.strokeStyle = W.col('ink'); c.stroke(); c.restore();
};
W.spectacles = (c, F, w) => {   // gafas redondas y sonrisa, de perfil
  const { H, at, eye, u, q } = F, ang = Math.atan2(q[1], q[0]);
  const ear = at(-.52, .1), arm = new Path2D(); arm.moveTo(...eye); arm.lineTo(...ear); W.ink(c, arm, w * 1.5, W.col('rim'));
  c.save(); c.translate(...eye); c.rotate(ang); c.beginPath(); c.ellipse(0, 0, H * .062, H * .1, 0, 0, FX.TAU); c.fillStyle = FX.rgba(W.col('accent'), .35); c.fill(); c.lineWidth = w * 1.7; c.strokeStyle = W.col('rim'); c.stroke();
  c.beginPath(); c.ellipse(0, 0, H * .04, H * .075, 0, -1.9, -.7); c.lineWidth = w * .9; c.strokeStyle = W.col('second'); c.stroke(); c.restore();
  const a = at(-.16, -.2), b = at(-.23, -.235), d = at(-.31, -.14), s = new Path2D(); s.moveTo(...a); s.quadraticCurveTo(...b, ...d); W.ink(c, s, w * 1.1, FX.mixHex(W.col('skin'), W.col('rim'), .75));
};
W.boy = (c, f, act, t, o) => {   // telescopio y niño como rotoscopia: color por un lado, tinta por otro
  const X = o.xf, xf = g => { if (X) { g.translate(X[0], X[1]); g.scale(X[2], X[2]); g.translate(-X[3], -X[4]); } }, L = { ...W.look(), ink: false, rim: false }, end = act.at(o.rest, L), E = W.face(end.p), eye = E.at(.02, .11), T = o.tall, m = T / 1.45, k = W.boil(t), tt = Math.floor(t * 12) / 12, now = act.at(tt, L), J = (n, a) => FX.noise(n * 3.3, k) * a * T;
  const ink = W.col('ink'), cold = FX.mixHex(W.col('ground'), W.col('rim'), .5), warm = W.col('lamp'), hi = W.col('second');
  W.roto(c, f, 'nino', k, o.amp, g => {
    xf(g); W.scope(g, eye, o.ang, m, o.floor);
    act.draw(g, tt, L);
    g.save(); g.clip(now.outline);
    const lump = (x, y, r, s, col, w = .4) => { const p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * FX.TAU, v = r * (1 + w * FX.noise(i * 1.8 + s * 4, k * .8 + s)); p.push([x + Math.cos(a) * v, y + Math.sin(a) * v * 1.15]); } W.fill(g, W.curved(p), col); };
    // planos de sombra y de luz sobre el cuerpo, en dos tonos cada uno
    const P = now.p, pts = ['neck', 'chest', 'waist', 'hips', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'kneeL', 'kneeR', 'ankleL', 'ankleR'].filter(n => P[n]);
    const slab = (d, a, s) => { const q = new Path2D(); q.rect(-4e3, -4e3, 8e3, 8e3); q.addPath(now.outline, new DOMMatrix().translate(W.L.x * d * T + J(s, .008), W.L.y * d * T + J(s + 1, .008))); g.fillStyle = FX.rgba(cold, a); g.fill(q, 'evenodd'); };
    slab(.022, .3, 1); slab(.05, .3, 4);
    pts.forEach((n, i) => { const [x, y] = P[n]; lump(x - W.L.x * .03 * T, y + .035 * T, .034 * T, i, FX.rgba(cold, .22)); lump(x + W.L.x * .02 * T, y - .02 * T, .026 * T, i + 20, FX.rgba(warm, .2)); lump(x + W.L.x * .027 * T, y - .028 * T, .0095 * T, i + 40, FX.rgba(warm, .24)); });
    // pliegues de la ropa, a pincel
    for (const [a, b] of [['chest', 'waist'], ['waist', 'hips'], ['shoulderL', 'elbowL'], ['shoulderR', 'elbowR'], ['hips', 'kneeL'], ['hips', 'kneeR'], ['kneeL', 'ankleL'], ['kneeR', 'ankleR']]) { if (!P[a] || !P[b]) continue; for (let i = 0; i < 2; i++) { const u = .3 + i * .34, x = P[a][0] + (P[b][0] - P[a][0]) * u, y = P[a][1] + (P[b][1] - P[a][1]) * u, s = new Path2D(); s.moveTo(x - .028 * T + J(i + u, .008), y + J(i + 3, .008)); s.quadraticCurveTo(x - .006 * T, y + (i ? .016 : -.004) * T, x + (.014 + .012 * i) * T, y + (i ? -.01 : .012) * T + J(i + 6, .008)); W.ink(g, s, .0052 * T, FX.rgba(cold, .55)); } }
    // la cabeza: mechones y planos de la cara
    const F = W.face(P); for (let i = 0; i < 7; i++) { const a = F.at(-.24 - i * .1, .5 + J(i, .00008)), b = F.at(-.3 - i * .1, .24), s = new Path2D(); s.moveTo(...a); s.quadraticCurveTo(a[0] - .01 * T, (a[1] + b[1]) / 2, b[0] + J(i, .006), b[1]); W.ink(g, s, .0048 * T, i % 2 ? FX.rgba(hi, .6) : FX.rgba(W.col('rim'), .6)); }
    lump(...F.at(-.17, -.08), .02 * T, 71, FX.rgba(W.col('sweater'), .28)); lump(...F.at(-.3, -.26), .026 * T, 72, FX.rgba(cold, .28));
    g.restore(); W.spectacles(g, F, .0046 * T);
  });
  // la tinta va aparte, corrida y con su propio temblor
  W.roto(c, f, 'tinta', k + 40, o.amp * 1.25, g => {
    const w = .0046 * T; xf(g); g.save(); g.translate(J(1, .003), J(2, .003));
    now.shapes.forEach((s, i) => W.ink(g, s.path, w * (.55 + .3 * FX.noise(i * 5, k)), ink)); W.ink(g, now.outline, w * 1.25, ink); g.restore();
    g.save(); g.translate(J(3, .006), J(4, .006)); g.globalAlpha = .75; W.ink(g, now.outline, w * .4, ink); g.restore();
  });
};
// el plano cercano: lo comparten "mira" y el arranque del viaje
W.closeAct = () => { const T = 1250, F = 1474, X = 600, P = (dy, hx, hy) => ({ hips: [X - 45, F - .5 * T - dy], head: [X + .15 * T, F - .835 * T - dy * .4], handNear: [X + .335 * T + hx, F - .84 * T + hy], gripNear: .6, look: [2100, -60] });
  return W.nino.act([ { t: 0, x: X, y: F, tall: T, facing: 88, pose: P(0, 0, 0) }, { t: .7 }, { t: 1.1, pose: P(0, 16, -12) }, { t: 1.5, pose: P(0, -4, 6) }, { t: 1.9, pose: P(0, 10, -8) }, { t: 2.6 }, { t: 3.1, pose: P(30, 0, 0) }, { t: 3.5, pose: P(4, 0, 0) }, { t: 3.9, pose: P(30, 0, 0) }, { t: 4.4, pose: P(0, 0, 0) }, { t: 12 } ]); };
W.closeBoy = (c, f, act, t, xf) => W.boy(c, f, act, t, { xf, rest: .2, tall: 1250, floor: 1484, ang: -.42, amp: 4 });
