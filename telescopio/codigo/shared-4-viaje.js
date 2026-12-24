window.W ||= {};
const { seg, eio, ei, lerp } = kit, TAU = Math.PI * 2;
// velocidad del alejamiento: crece sin parar. Z es lo recorrido
W.vel = T => .32 + 2.6 * (Math.max(0, T - 15) / 60) ** 2;
W.trip = T => { const x = T - 15; return .32 * x + (x > 0 ? 52 * (x / 60) ** 3 : 0); };
W.void = () => FX.mixHex(W.col('ink'), '#000000', .55);
// una masa pintada a mano: planos de sombra recortados, manchas y tinta doble que tiembla
W.mass = (c, R, col, seed, k, o = {}) => {
  const rough = o.rough ?? .008, sq = o.sq ?? 1, n = o.rough ? 13 : 34, L = o.L || W.L, bk = FX.mixHex(W.col('ground'), W.col('haze'), .4), hi = W.col('second');
  const ring = (r, dx, dy, w, s) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = r * (1 + (o.rough ? rough * FX.noise(i * 2.7 + seed * 5, 3) : 0) + w * FX.noise(Math.cos(a) * 2.2 + s, Math.sin(a) * 2.2 + k * .9)); p.push([dx + Math.cos(a) * v, dy + Math.sin(a) * v * sq]); } return W.curved(p); };
  const body = ring(R, 0, 0, .008, seed); W.fill(c, body, col); if (R < 5) return body;
  c.save(); c.clip(body);
  if (o.draw) o.draw(R, k);
  for (const [d, a, w] of [[.3, .4, .05], [.62, .42, .07], [1.02, .5, .09]]) { const s = new Path2D(); s.rect(-R * 4, -R * 4, R * 8, R * 8); s.addPath(ring(R * 1.06, L.x * R * d, L.y * R * d, w, seed + d * 9)); c.fillStyle = FX.rgba(bk, a); c.fill(s, 'evenodd'); }
  W.fill(c, ring(R * .42, L.x * R * .46, L.y * R * .46, .22, seed + 31), FX.rgba(hi, .2)); W.fill(c, ring(R * .2, L.x * R * .56, L.y * R * .56, .3, seed + 47), FX.rgba(hi, .32));
  c.restore();
  const lw = Math.min(9, 1.6 + R * .012); W.ink(c, body, lw); if (R > 24) { c.save(); c.translate(FX.noise(k, seed) * lw * 1.1, FX.noise(seed, k) * lw * 1.1); W.ink(c, ring(R * 1.004, 0, 0, .014, seed + 80), lw * .45); c.restore(); }
  return body;
};
const blob = (c, x, y, r, seed, k, col, q = .7, w = .34) => { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, v = r * (1 + w * FX.noise(i * 1.9 + seed * 7, k)); p.push([x + Math.cos(a) * v, y + Math.sin(a) * v * q]); } W.fill(c, W.curved(p), col); };
const box = (c, x, y, w, h, col, lw) => { const p = W.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), t = W.tone(col); W.fill(c, p, col); c.fillStyle = t.shade; c.fillRect(x, y + h * .6, w, h * .4); c.fillStyle = t.light; c.fillRect(x, y, w, h * .14); W.ink(c, p, lw); };
const panel = (c, x, y, w, h, lw) => { box(c, x, y, w, h, W.col('jean'), lw); const g = new Path2D(); for (let i = 1; i < 6; i++) { g.moveTo(x + w * i / 6, y); g.lineTo(x + w * i / 6, y + h); } g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); W.ink(c, g, lw * .6, W.tone(W.col('jean')).light); const s = W.poly([[x + w * .1, y], [x + w * .32, y], [x + w * .2, y + h], [x, y + h]]); W.fill(c, s, FX.rgba(W.col('second'), .28)); };
const D = {
  tierra: (c, R, T, k) => W.mass(c, R, W.col('jean'), 2, k, { draw: r => {
    const land = FX.mixHex(W.col('accent'), W.col('lamp'), .38), l2 = FX.mixHex(land, W.col('ground'), .35), g = (x, y, s, sd, q) => { blob(c, x * r, y * r, s * r, sd, 2 + k * .05, l2, q, .5); blob(c, x * r + .015 * r, y * r - .02 * r, s * r * .88, sd, 2 + k * .05, land, q, .5); };
    c.save(); c.rotate(-.35 + (T - 15) * .02); g(0, -.78, .3, 5, .55); g(.22, -.5, .2, 6, .7); g(.08, -.12, .34, 7, 1.05); g(-.62, -.3, .26, 8, 1.1); g(-.42, .42, .22, 9, 1.4); g(.68, -.35, .3, 10, .8); g(.72, .5, .15, 11, .7); g(0, .95, .34, 12, .3);
    const q = FX.rng(6); for (let i = 0; i < 110; i++) { const a = q() * TAU, d = Math.sqrt(q()) * .9; c.fillStyle = W.col('lamp'); c.beginPath(); c.arc(Math.cos(a) * d * r * .5 - .28 * r, Math.sin(a) * d * r * .8, r * (.002 + q() * .004), 0, TAU); c.fill(); }
    for (let i = 0; i < 12; i++) { const y = -.8 + i * .15; blob(c, (FX.noise(i, 4) * .8) * r, y * r, r * (.14 + .1 * (i % 3)), i + 20, T * .2, FX.rgba(W.col('second'), .62), .16, .6); } c.restore();
  } }),
  luna: (c, R, T, k) => W.mass(c, R, W.col('second'), 4, k, { draw: r => W.moonFace(c, r, W.col('second')) }),
  marte: (c, R, T, k) => W.mass(c, R, W.col('main'), 5, k, { draw: r => { const d = FX.mixHex(W.col('main'), W.col('rim'), .6); blob(c, -.2 * r, .1 * r, .5 * r, 3, 1, d, .35, .6); blob(c, .35 * r, -.3 * r, .3 * r, 4, 1, d, .5, .5); blob(c, 0, .62 * r, .4 * r, 5, 1, d, .25, .5); blob(c, .05 * r, -.95 * r, .32 * r, 6, 1, W.col('second'), .4, .4); for (const [x, y, s] of [[.5, .2, .09], [-.55, -.35, .07], [.15, .35, .05]]) { blob(c, x * r, y * r, s * r, 9, 1, d, 1, .2); blob(c, (x - .02) * r, (y + .02) * r, s * r * .7, 9, 1, W.col('lamp'), 1, .2); } } }),
  jupiter: (c, R, T, k) => W.mass(c, R, FX.mixHex(W.col('second'), W.col('main'), .22), 6, k, { draw: r => { c.save(); c.rotate(.16); const cs = [W.col('main'), W.col('second'), W.col('rim'), FX.mixHex(W.col('second'), W.col('lamp'), .5), FX.mixHex(W.col('main'), W.col('second'), .4)]; for (let i = 0; i < 11; i++) { const y = (-1 + i * .19) * r, h = (.07 + .06 * (i * 7 % 3)) * r, p = []; for (let x = -11; x <= 11; x++) p.push([x * .1 * r, y + FX.noise(x * .6 + i * 9 + T * .5, i) * .035 * r]); for (let x = 11; x >= -11; x--) p.push([x * .1 * r, y + h + FX.noise(x * .7 + i * 5 + T * .4, i + 50) * .045 * r]); W.fill(c, W.poly(p), cs[i % 5]); } blob(c, .28 * r, .32 * r, .24 * r, 3, k * .2, W.col('rim'), .55, .08); blob(c, .28 * r, .32 * r, .16 * r, 4, k * .2, W.col('sweater'), .5, .1); blob(c, .26 * r, .3 * r, .07 * r, 5, k * .2, W.col('main'), .5, .1); c.restore(); } }),
  saturno: (c, R, T, k) => { c.save(); c.rotate(-.38); const S = W.tone(W.col('lamp')), rs = [[2.25, .1, W.col('haze')], [2.02, .2, W.col('second')], [1.76, .16, S.shade], [1.56, .12, W.col('second')], [1.38, .1, W.col('rim')]];
    const ring = (a, b) => { for (const [q, w, col] of rs) { c.lineCap = 'butt'; c.lineWidth = w * R * .9; c.strokeStyle = col; c.beginPath(); c.ellipse(0, 0, q * R, q * R * .27, 0, a, b); c.stroke(); } for (const q of [2.3, 1.9, 1.68, 1.33]) { c.lineWidth = Math.min(6, 1 + R * .008); c.strokeStyle = W.col('ink'); c.beginPath(); c.ellipse(FX.noise(k, q) * 3, 0, q * R, q * R * .27, 0, a, b); c.stroke(); } };
    ring(Math.PI, TAU); W.mass(c, R, W.col('lamp'), 7, k, { draw: r => { for (let i = 0; i < 8; i++) { c.fillStyle = [W.col('main'), W.col('second'), S.shade][i % 3]; c.globalAlpha = .55; c.fillRect(-r, (-1 + i * .26) * r, 2 * r, (.06 + (i % 3) * .04) * r); } c.globalAlpha = 1; } }); ring(0, Math.PI); c.restore(); },
  urano: (c, R, T, k) => W.mass(c, R, W.col('accent'), 8, k), neptuno: (c, R, T, k) => W.mass(c, R, W.col('jean'), 9, k, { draw: r => { blob(c, .1 * r, -.2 * r, .5 * r, 2, 1, W.col('dusk'), .22, .4); blob(c, -.2 * r, .3 * r, .3 * r, 5, 1, W.col('accent'), .16, .4); } }),
  roca: sd => (c, R, T, k) => { c.save(); c.rotate(sd * 2 + (T - 30) * (sd % 2 ? .5 : -.4)); W.mass(c, R, FX.mixHex(W.col('wall'), W.col('haze'), (sd * .37) % 1 * .8), sd, k, { rough: .3, sq: .8, draw: r => { for (let i = 0; i < 4; i++) blob(c, FX.noise(i * 3, sd) * r * .8, FX.noise(sd, i * 4) * r * .6, r * .16, i, 1, W.tone(W.col('wall')).shade, .8, .2); } }); c.restore(); },
  hielo: sd => (c, R, T, k) => { c.save(); c.rotate(sd + T * .6); W.mass(c, R, FX.mixHex(W.col('second'), W.col('accent'), (sd * .31) % 1 * .5), sd, k, { rough: .34, sq: .72 }); c.restore(); },
  satelite: v => (c, R, T, k) => { const lw = Math.max(1, R * .014); c.save(); c.rotate(v * 1.3 + (T - 20) * .14); c.scale(R, R); const l = lw / R; panel(c, -1, -.16, .68, .32, l); panel(c, .32, -.16, .68, .32, l); box(c, -.34, -.025, .68, .05, W.col('second'), l); box(c, -.2, -.25, .4, .5, v % 2 ? W.col('lamp') : W.col('second'), l); box(c, -.12, -.12, .24, .12, W.col('main'), l); W.ink(c, new Path2D('M0 -.25V-.4'), l * 2); const d = new Path2D(); d.ellipse(0, -.45, .2, .08, 0, 0, TAU); W.fill(c, d, W.col('second')); W.ink(c, d, l); const e = new Path2D(); e.ellipse(0, -.46, .13, .045, 0, 0, TAU); W.fill(c, e, W.tone(W.col('second')).shade); c.restore(); },
  estacion: (c, R, T, k) => { const l = Math.max(.0025, 1.2 / R); c.save(); c.rotate(-.25 + (T - 18) * .03); c.scale(R, R); for (const x of [-1, -.74, .52, .78]) { panel(c, x, -.5, .2, .42, l); panel(c, x, .08, .2, .42, l); } box(c, -1.02, -.03, 2.04, .06, W.tone(W.col('second')).shade, l); const m = (x, y, w, h, col) => box(c, x, y, w, h, col, l); m(-.32, -.09, .64, .18, W.col('second')); m(-.09, -.34, .18, .68, W.col('second')); m(-.42, -.07, .1, .14, W.col('lamp')); m(.32, -.07, .14, .14, W.col('main')); m(-.06, -.46, .12, .13, W.col('lamp')); for (const x of [-.24, -.14, .14, .22]) { c.fillStyle = W.col('jean'); c.beginPath(); c.arc(x, -.01, .022, 0, TAU); c.fill(); W.ink(c, (p => { p.arc(x, -.01, .022, 0, TAU); return p; })(new Path2D()), l * .8); } c.restore(); },
  cometa: (c, R, T, k) => { c.save(); c.rotate(-.5); for (const [w, len, col, a] of [[1.7, 9, 'dusk', .7], [1.2, 7, 'accent', .6], [.7, 5, 'second', .8]]) { const p = [[0, -w * R * .6]]; for (let i = 1; i < 6; i++) p.push([i / 6 * len * R, (-w * .6 * (1 + i * .12) + FX.noise(i * 2, k + len) * .3) * R]); p.push([len * R * 1.05, 0]); for (let i = 5; i > 0; i--) p.push([i / 6 * len * R, (w * .6 * (1 - i * .1) + FX.noise(i * 3, k + len) * .3) * R]); p.push([0, w * R * .6]); W.fill(c, W.curved(p), FX.rgba(W.col(col), a)); } W.mass(c, R * .7, W.col('second'), 3, k, { rough: .3, L: { x: -.9, y: 0 } }); c.restore(); },
  nube: (sd, col) => (c, R, T, k) => { const a = kit.clamp01((R - 4) / 40), b = W.col(col), g = W.col('ground'), hz = W.col('haze'), hi = W.col('second'); c.save(); c.globalAlpha *= a; c.rotate(sd * 1.1);
    const puffs = (q, dx, dy, colr, s) => { const r = FX.rng(sd * 13 + 1), p = new Path2D(); for (let i = 0; i < 9; i++) { const an = r() * TAU, d = Math.sqrt(r()) * .72, w = (.26 + r() * .3) * q, x = Math.cos(an) * d * 1.25, y = Math.sin(an) * d * .72, m = []; for (let n = 0; n < 9; n++) { const u = n / 9 * TAU, v = w * (1 + .16 * FX.noise(n * 2 + i * 5, T * .5 + s)); m.push([(x + dx + Math.cos(u) * v) * R, (y + dy + Math.sin(u) * v) * R]); } p.addPath(W.curved(m)); } W.fill(c, p, colr); };
    puffs(1.18, 0, .03, FX.mixHex(FX.mixHex(b, hz, .7), g, .45), 0); puffs(1, .02, -.02, FX.mixHex(b, hz, .5), 1); puffs(.76, .06, -.07, b, 2); puffs(.48, .1, -.12, FX.mixHex(b, hi, .4), 3); puffs(.2, .13, -.16, FX.mixHex(b, hi, .75), 4); c.restore(); },
  sol: sd => (c, R, T, k) => { blob(c, 0, 0, R * 2.1, sd, k * .6, FX.rgba(W.col('lamp'), .22), 1, .16); blob(c, 0, 0, R * 1.5, sd + 2, k * .6, FX.rgba(W.col('lamp'), .4), 1, .14); blob(c, 0, 0, R, sd + 3, k * .6, W.col('second'), 1, .05); c.strokeStyle = W.col('second'); c.lineCap = 'round'; for (let i = 0; i < 4; i++) { c.lineWidth = Math.max(1, R * .1); const a = i * TAU / 4 + .78; c.beginPath(); c.moveTo(Math.cos(a) * R * 1.4, Math.sin(a) * R * 1.4); c.lineTo(Math.cos(a) * R * 3, Math.sin(a) * R * 3); c.stroke(); } },
  agujero: (c, R, T, k) => { c.save(); c.rotate(-.22); const cs = ['rim', 'sweater', 'main', 'lamp', 'second'], half = (a0, a1) => { for (let j = 0; j < 5; j++) { const q = 3.5 - j * .46; c.lineCap = 'butt'; c.lineWidth = .5 * R; c.strokeStyle = W.col(cs[j]); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = lerp(a0, a1, i / 40), v = q * R * (1 + .035 * FX.noise(a * 2.4 + j * 5, k * .5)); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * v, Math.sin(a) * v * .17); } c.stroke(); }
      const r = FX.rng(4); c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const q = 1.55 + r() * 2.2, w = 1.5 / q, a = (r() * TAU + T * w * 1.6) % TAU, l = .12 + r() * .3, col = r(); if (a < a0 || a + l > a1) continue; c.lineWidth = R * (.012 + r() * .03); c.strokeStyle = W.col(col < .4 ? 'ink' : col < .7 ? 'second' : 'main'); c.beginPath(); c.ellipse(0, 0, q * R, q * R * .17, 0, a, a + l); c.stroke(); } };
    half(Math.PI, TAU);
    const arc = (q, w, col, s) => { c.lineWidth = w * R; c.strokeStyle = W.col(col); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, v = q * R * (1 + .02 * FX.noise(Math.cos(a) * 2 + s, Math.sin(a) * 2 + k * .6)); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * v, Math.sin(a) * v); } c.closePath(); c.stroke(); };
    arc(1.62, .3, 'rim', 1); arc(1.46, .22, 'main', 2); arc(1.3, .17, 'lamp', 3); arc(1.17, .09, 'second', 4);
    const h = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, v = 1.13 * R * (1 + .01 * FX.noise(i, k)); h.push([Math.cos(a) * v, Math.sin(a) * v]); } W.fill(c, W.curved(h), W.void()); half(0, Math.PI); c.restore(); },
  galaxia: (sd, tilt = .46) => (c, R, T, k) => { const cols = [['accent', 'jean'], ['main', 'haze'], ['lamp', 'sweater'], ['second', 'dusk']][sd % 4].map(W.col), hi = W.col('second'); c.save(); c.rotate(sd * 1.7); c.scale(1, tilt); c.rotate(T * .35 * (sd % 2 ? 1 : -1));
    if (R < 9) { blob(c, 0, 0, R, sd, 1, cols[0], 1, .2); c.fillStyle = hi; c.beginPath(); c.arc(0, 0, R * .35, 0, TAU); c.fill(); c.restore(); return; }
    blob(c, 0, 0, R, sd, k * .3, FX.rgba(cols[1], .5), 1, .14); blob(c, 0, 0, R * .66, sd + 2, k * .3, FX.rgba(FX.mixHex(cols[1], cols[0], .5), .6), 1, .14);
    for (const [w, col, off] of [[.17, FX.mixHex(cols[0], cols[1], .4), 0], [.1, cols[0], .05], [.045, hi, .1]]) for (let j = 0; j < 2; j++) { const a = [], b = []; for (let i = 0; i <= 18; i++) { const u = i / 18, q = u * 5 + j * Math.PI + off, r = (.1 + u * .84) * R, h = w * R * (1 - u * .8) * (1 + .5 * FX.noise(i * .9 + j * 9 + sd, k * .4)); a.push([Math.cos(q) * (r + h), Math.sin(q) * (r + h)]); b.unshift([Math.cos(q) * (r - h), Math.sin(q) * (r - h)]); } W.fill(c, W.poly([...a, ...b]), col); }
    if (R > 30) { const r = FX.rng(sd + 3); for (let i = 0; i < 90; i++) { const u = Math.sqrt(r()), q = u * 5 + (i % 2) * Math.PI + (r() - .5) * 1.1; c.fillStyle = r() < .5 ? hi : cols[0]; c.beginPath(); c.arc(Math.cos(q) * u * R, Math.sin(q) * u * R, R * (.005 + r() * .012), 0, TAU); c.fill(); } }
    blob(c, 0, 0, R * .22, sd + 5, k * .5, W.col('lamp'), 1, .1); blob(c, 0, 0, R * .13, sd + 6, k * .5, hi, 1, .1); c.restore(); },
  choque: (c, R, T, k) => { const u = kit.clamp01((T - 64.6) / 5), g = 1.15 - .75 * u, a = u * 2.4; const p = [[Math.cos(a) * g * R, Math.sin(a) * g * R * .6], [-Math.cos(a) * g * R, -Math.sin(a) * g * R * .6]];
    for (let s = 0; s < 2; s++) { const [x, y] = p[s], z = s ? -1 : 1; for (const [w, col] of [[.16, 'haze'], [.08, s ? 'accent' : 'main'], [.03, 'second']]) { const q = new Path2D(); q.moveTo(x, y); q.bezierCurveTo(x + z * R * .8, y - z * R * .9, x + z * R * 1.6, y - z * R * (.4 + u), x + z * R * (1.4 + u), y + z * R * (.5 - u * .4) + FX.noise(k, s) * R * .03); W.ink(c, q, w * R * (.4 + u), W.col(col)); } }
    c.save(); c.translate(...p[0]); D.galaxia(1, .55)(c, R * .85, T, k); c.restore(); c.save(); c.translate(...p[1]); D.galaxia(4, .7)(c, R * .75, T, k); c.restore(); },
};
const O = [], add = (t, k, R, a, d, draw, reach = 1.1) => O.push({ t, k, R, a, d, draw, reach });
add(15.3, 1, 2600, Math.PI / 2 - .12, 2900, D.tierra);
add(17.6, 1, 900, -.75, 1500, D.estacion); add(18.6, 1, 420, 2.7, 1250, D.satelite(1), 1.2); add(20.1, 1, 520, .5, 1300, D.satelite(2), 1.2); add(21.5, 1, 380, -2.2, 1200, D.satelite(3), 1.2); add(22.8, 1, 560, 1.9, 1200, D.satelite(4), 1.2); add(24.3, 1, 440, -.2, 1350, D.satelite(5), 1.2);
add(26.8, 1, 1650, 3.5, 2500, D.luna);
add(32.4, 1, 1000, .35, 2000, D.marte);
{ const r = FX.rng(18); for (let i = 0; i < 34; i++) add(34.6 + i * .105 + r() * .2, 1, 90 + r() ** 2 * 420, r() * TAU, 700 + r() * 1100, D.roca(i + 1), 1.6); }
add(35.6, .8, 170, -2.5, 1400, D.cometa, 10);
add(38.3, 1, 1900, 2.75, 2750, D.jupiter);
{ const r = FX.rng(28); for (let i = 0; i < 44; i++) add(40.7 + i * .035, 1.15, 40 + r() ** 2 * 260, -.55 + (r() - .5) * 5, 600 + r() * 1000, D.hielo(i + 1), 1.6); }
add(41, .9, 1150, -.6, 2500, D.saturno, 2.5); add(43, 1, 800, 2.2, 1700, D.urano); add(44, 1, 760, .6, 1700, D.neptuno);
{ const r = FX.rng(41), cs = ['haze', 'main', 'accent', 'sweater', 'haze', 'main', 'jean', 'lamp']; for (let i = 0; i < 70; i++) { add(44.6 + i * .122, .8, 420 + r() * 620, r() * TAU, 900 + r() * 900, D.nube(i + 1, cs[(i * 5) % 8]), 1.6); if (i % 3 === 1) add(45 + i * .122, .8, 30 + r() * 80, r() * TAU, 500 + r() * 900, D.sol(i), 3); } }
add(53.9, .23, 600, -.5, 2200, D.agujero, 4);
add(62.6, .5, 1500, 2.5, 2100, D.galaxia(0)); add(65, .34, 760, -.35, 1700, D.choque, 3);
{ const r = FX.rng(63); for (let i = 0; i < 74; i++) add(67.3 + i * .085, .62, 150 + r() ** 2 * 620, r() * TAU, 700 + r() * 1200, D.galaxia(i + 2, .3 + r() * .6)); }
O.sort((a, b) => a.t - b.t);
const web = (() => { const r = FX.rng(90), P = Array.from({ length: 150 }, () => { const a = r() * TAU, d = Math.sqrt(r()) * 1.15; return [Math.cos(a) * d, Math.sin(a) * d]; }), E = []; P.forEach((p, i) => P.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).slice(0, 1 + i % 3).forEach(([d, j]) => E.some(e => e[0] === j && e[1] === i) || E.push([i, j, r()]))); return { P, E }; })();
W.voyage = (c, T, f) => {
  const k = W.boil(T), v = W.vel(T), Z = W.trip(T), gone = 1 - ei(seg(T, 75.7, 77.1)), g = W.col('ground'), bk = W.void();
  // el fondo cambia de color en el camino
  const stops = [[15, g], [30, FX.mixHex(g, bk, .55)], [44, FX.mixHex(g, W.col('haze'), .28)], [50, FX.mixHex(W.col('haze'), W.col('rim'), .35)], [55, FX.mixHex(bk, W.col('rim'), .12)], [63, FX.mixHex(bk, g, .5)], [72, FX.mixHex(bk, W.col('dusk'), .3)], [76.8, bk]];
  let bg = bk; for (let i = 0; i < stops.length - 1; i++) if (T >= stops[i][0] && T < stops[i + 1][0]) bg = FX.mixHex(stops[i][1], stops[i + 1][1], (T - stops[i][0]) / (stops[i + 1][0] - stops[i][0])); if (T < 15) bg = g;
  c.fillStyle = bg; c.fillRect(-f.W, -f.H, f.W * 2, f.H * 2); if (gone <= 0) return;
  for (let i = 0; i < 7; i++) blob(c, FX.noise(i * 5, 1) * 1100, FX.noise(3, i * 5) * 620, 330 + 90 * (i % 3), i, T * .25, FX.rgba(i % 2 ? W.col('dusk') : bk, .26 * gone), .5, .5);
  c.save(); c.translate(Math.sin(T * .23) * 40 * gone, Math.cos(T * .19) * 26 * gone); c.rotate((T - 15) * .004 + .1 * Math.sin(T * .1) + Math.max(0, T - 52) ** 2 * .0011);
  const r = FX.rng(8), dim = 1 - seg(T, 69, 74) * .75, cs = [W.col('accent'), W.col('main'), W.col('second')]; c.lineCap = 'round';
  for (let i = 0; i < 380; i++) { const a0 = r() * TAU, a = (r() + Z * .11) % 1, R = 1300 * Math.exp(-3.8 * a) * gone, L = R * Math.min(.7, Math.max(0, v - .5) * .2), s = (1 + r() * 3.6) * (R / 700 + .4) * gone, h = r(); c.globalAlpha = Math.min(1, a * 9) * dim; c.strokeStyle = cs[h < .2 ? 0 : h < .34 ? 1 : 2]; c.lineWidth = s; c.beginPath(); c.moveTo(Math.cos(a0) * R, Math.sin(a0) * R); c.lineTo(Math.cos(a0) * (R + L + .1), Math.sin(a0) * (R + L + .1)); c.stroke(); }
  c.globalAlpha = 1;
  if (T > 70.5) {   // la red cósmica: hilos de galaxias, un nivel dentro de otro
    const { P, E } = web, A = seg(T, 70.5, 72.5);
    for (let n = 0; n < 4; n++) { const ph = (Z * .22 + n / 4) % 1, s = 4200 * Math.exp(-4.4 * ph) * gone, al = A * Math.min(1, ph * 5) * Math.min(1, (1 - ph) * 4); if (al < .02 || s < 2) continue; c.save(); c.rotate(n * 1.4 + T * .02); c.globalAlpha = al;
      for (const [w, col, lim] of [[.03, W.col('dusk'), 1], [.014, W.col('haze'), .8], [.005, W.col('lamp'), .55]]) { c.strokeStyle = col; c.lineWidth = Math.max(.6, w * s); c.beginPath(); for (const [i, j, q] of E) { if (q > lim) continue; const p = P[i], u = P[j], b = FX.noise(i, j) * .05 + FX.noise(i + k, j) * .006; c.moveTo(p[0] * s, p[1] * s); c.quadraticCurveTo(((p[0] + u[0]) / 2 + b) * s, ((p[1] + u[1]) / 2 - b) * s, u[0] * s, u[1] * s); } c.stroke(); }
      P.forEach(([x, y], i) => { c.fillStyle = i % 4 ? W.col('second') : W.col('main'); c.beginPath(); c.arc(x * s, y * s, Math.max(.8, s * (.004 + (i % 5) * .0016)), 0, TAU); c.fill(); }); c.restore(); }
  }
  for (const o of O) {
    const lead = (W.trip(T) - W.trip(o.t)) * o.k; if (lead < -.35) break; const z = Math.exp(-lead) * gone, R = o.R * z; if (R < .9) continue;
    const x = Math.cos(o.a) * o.d * z, y = Math.sin(o.a) * o.d * z; if (Math.hypot(x, y) - R * o.reach > 1220) continue;
    c.save(); c.translate(x, y); if (R < 3) { c.fillStyle = W.col('second'); c.beginPath(); c.arc(0, 0, R * .7, 0, TAU); c.fill(); } else o.draw(c, R, T, k); c.restore();
  }
  c.restore();
};
// las nubes que tapan el paso de la azotea al espacio; u de 0 a 1
W.clouds = (c, u, T) => { const r = FX.rng(33), hi = W.col('second'); for (let i = 0; i < 30; i++) { const b = i / 30 * .62, q = (u - b) / .36, a = r() * TAU, d = 300 + r() * 1100, s = 520 + r() * 520, m = r(); if (q <= 0 || q >= 1) continue; const z = Math.exp(1.1 - q * 3.4), x = Math.cos(a) * d * z, y = Math.sin(a) * d * z * .8 + 80, R = s * z, col = FX.mixHex(W.col('dusk'), W.col('haze'), m); c.globalAlpha = Math.min(1, q * 7) * Math.min(1, (1 - q) * 5); blob(c, x, y + R * .1, R, i, T * .5, W.tone(col).shade, .46, .4); blob(c, x, y, R * .95, i, T * .5, col, .42, .4); blob(c, x + R * .15, y - R * .12, R * .62, i + 9, T * .5, FX.mixHex(col, hi, .4), .36, .5); blob(c, x + R * .22, y - R * .18, R * .3, i + 5, T * .5, FX.mixHex(col, hi, .72), .3, .5); } c.globalAlpha = 1; };
W.viaje = T0 => ({
  init(kit) {
    const ground = kit.h('<div class="ground"></div>'); kit.stage.append(ground); this.bg = FX.backdrop(kit, { into: ground, flat: 'var(--ground)', label: 'Espacio' });
    this.back = this.bg.paint((c, d, f) => { c.fillStyle = W.void(); c.fillRect(0, 0, f.W, f.H); });
    this.things = W.run(kit, T0[1], this.bg, { viaje: (c, o, f) => { c.globalAlpha *= o.show; c.scale(o.w / f.W, o.h / f.H); W.voyage(c, T0[0] + o.t, f); } });
    this.front = this.bg.paint((c, d, f) => W.swim(c, f, W.boil(d.T), 2.6));
  },
  render(t) { this.back({ t }); this.things(t); this.front({ T: T0[0] + t }); },
});
