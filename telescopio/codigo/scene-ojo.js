const { seg, eio, ei, eo, lerp } = kit;
const black = () => FX.mixHex(W.col('ink'), '#000000', .55);
// el ojo, en unidades suyas: iris de 165, centro en la pupila
const eye = (c, t, o) => {
  const sk = W.col('skin'), S = W.tone(sk), warm = FX.mixHex(sk, W.col('main'), .3), dk = FX.mixHex(sk, W.col('rim'), .62), hb = W.col('hair'), hair = { base: hb, light: FX.mixHex(hb, W.col('second'), .5), shade: FX.mixHex(hb, W.col('rim'), .38) }, ink = W.col('ink'), rim = W.tone(W.col('rim')), k = W.boil(t), j = (n, a) => FX.noise(n * 3.1, k) * a;
  const bl = u => Math.max(0, 1 - Math.abs(u) / .17), b = eio(Math.min(1, Math.max(bl(t - 7.2), bl(t - 10.9)) * 1.25)), laugh = eio(seg(t, 11, 11.5)), joy = .35 + .65 * eio(seg(t, 7.5, 8.4)) + laugh * .3 + laugh * .07 * Math.sin((t - 11) * 13);
  // piel en planos
  c.fillStyle = sk; c.fillRect(-2600, -1700, 5200, 3400);
  W.fill(c, W.curved([[-2600, -1700], [-300, -1700], [-420, -420], [-520, 60], [-430, 480], [-700, 1700], [-2600, 1700]]), FX.mixHex(sk, W.col('haze'), .3));
  W.fill(c, W.curved([[-470, -120], [-200, -300], [150, -312], [420, -150], [350, -60], [0, -190], [-330, -60]]), FX.mixHex(sk, dk, .13));   // cuenca
  W.fill(c, W.curved([[-330, 212 - joy * 44], [-60, 258 - joy * 74], [260, 214 - joy * 52], [420, 330], [160, 470], [-210, 440]]), FX.mixHex(sk, W.col('sweater'), .1 + joy * .16));   // mejilla
  W.fill(c, W.curved([[430, -40], [560, -260], [800, -300], [840, 380], [560, 420]]), S.light);
  const r = FX.rng(21); for (let i = 0; i < 24; i++) { const x = -260 + r() * 700, y = 285 + r() * 190; c.fillStyle = FX.mixHex(sk, dk, .5); c.beginPath(); c.ellipse(x, y, 5 + r() * 5, 4 + r() * 4, r(), 0, FX.TAU); c.fill(); }
  // abertura del ojo
  const up = lerp(158 + joy * 18, -128, b), lo = lerp(128, 118, b) - joy * 98, A = [-300, 26 + j(1, 3)], B = [305, 6 + j(2, 3)], top = [-180, -up * 1.34, 170, -up * 1.42], bot = [190, lo * 1.42, -150, lo * 1.42];
  const hole = new Path2D(); hole.moveTo(...A); hole.bezierCurveTo(...top, ...B); hole.bezierCurveTo(...bot, ...A);
  const lid = new Path2D(); lid.moveTo(...A); lid.bezierCurveTo(...top, ...B); const low = new Path2D(); low.moveTo(...B); low.bezierCurveTo(...bot, ...A);
  c.save(); c.clip(hole);
  c.fillStyle = '#F4EFE6'; c.fillRect(-400, -400, 800, 800);
  const gx = Math.sin(eio(seg(t, 5.9, 6.4)) * Math.PI) * 16 + eio(seg(t, 9.1, 9.4)) * 20 - eio(seg(t, 10.2, 10.5)) * 20, cl = o.color, I = W.tone(cl), R = 182;
  c.save(); c.translate(gx, -4);
  const disc = (q, col, w = 0) => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * FX.TAU, v = q * (1 + w * FX.noise(i * 2.3, q)); p.push([Math.cos(a) * v, Math.sin(a) * v]); } W.fill(c, W.curved(p), col); };
  const blue = W.col('jean'); disc(R + 7, FX.mixHex(blue, ink, .55)); disc(R - 5, blue); disc(R * .9, FX.mixHex(blue, cl, .5), .03); disc(R * .77, cl, .06);
  const q = FX.rng(5); for (let i = 0; i < 96; i++) { const a = i / 96 * FX.TAU + (q() - .5) * .05, a1 = a + .016 + q() * .018, r0 = R * (.46 + q() * .08), r1 = R * (.68 + q() * .27), h = q(), wv = .012 * Math.sin(t * 1.7 + i); W.fill(c, W.poly([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos((a + a1) / 2 + wv) * r1, Math.sin((a + a1) / 2 + wv) * r1], [Math.cos(a1 + .02) * r0, Math.sin(a1 + .02) * r0]]), h < .45 ? I.light : h < .8 ? FX.mixHex(blue, ink, .15) : W.col('second')); }
  disc(R * .6, FX.mixHex(W.col('lamp'), cl, .35), .1);
  const pr = R * lerp(.56, .5, eo(seg(t, 4.6, 6))), bk = black(); disc(pr, bk, .008);
  // el universo, dentro de la pupila
  const show = seg(t, 4.3, 5.4); if (show > 0) { c.globalAlpha = show; const p = FX.rng(3); for (let i = 0; i < 30; i++) { const a = p() * FX.TAU, d = Math.sqrt(p()) * pr * .82; c.fillStyle = p() < .3 ? W.col('accent') : W.col('second'); c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, .7 + p() * 1.5, 0, FX.TAU); c.fill(); } c.save(); c.translate(-18, 20); c.rotate(-.4 + t * .1); for (let n = 0; n < 2; n++) { const v = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 4.2 + n * Math.PI; v.push([Math.cos(a) * i * 2.5, Math.sin(a) * i * 1.2]); } const s = new Path2D(); FX.curve(s, v, false); W.ink(c, s, 3.6, W.col('haze')); W.ink(c, s, 1.5, W.col('second')); } c.restore(); const sf = seg(t, 9.2, 9.9); if (sf > 0 && sf < 1) { const s = new Path2D(), x = lerp(-60, 62, sf), y = lerp(-48, 12, sf), l = 34 * Math.sin(sf * Math.PI); s.moveTo(x, y); s.lineTo(x - l, y - l * .5); W.ink(c, s, 3.4, W.col('second')); } c.globalAlpha = 1; }
  c.restore();
  // sombra del párpado sobre el ojo
  c.save(); c.translate(0, 30); const sh = new Path2D(); sh.moveTo(-420, -500); sh.lineTo(420, -500); sh.lineTo(420, 6); sh.lineTo(...B); sh.bezierCurveTo(170, -up * 1.42, -180, -up * 1.34, ...A); sh.lineTo(-420, 26); sh.closePath(); W.fill(c, sh, FX.rgba(W.col('ground'), .34)); c.restore();
  // brillos: la Luna y su eco
  c.globalAlpha = seg(t, 4.1, 4.9); c.fillStyle = '#FFFDF6'; c.beginPath(); c.arc(62 + gx, -64, 31, 0, FX.TAU); c.fill(); c.beginPath(); c.arc(-62 + gx, 66, 14, 0, FX.TAU); c.fill(); c.beginPath(); c.arc(-40 + gx, 88, 6, 0, FX.TAU); c.fill(); c.globalAlpha = 1;
  W.fill(c, W.curved([[-262, 10], [-300, 26], [-268, 48], [-236, 30]]), FX.mixHex(sk, W.col('main'), .35));
  c.restore();
  // planos de sombra pintados, como una rotoscopia
  const slab = (pts, s, col) => W.fill(c, W.curved(pts.map(([x, y], i) => [x + FX.noise(i * 3 + s, k * .8) * 16, y + FX.noise(s, i * 3 + k * .8) * 16])), col), sha = FX.rgba(W.col('haze'), .3), glo = FX.rgba(W.col('second'), .34);
  slab([[-440, -230], [-330, -300], [-250, -190], [-330, -60], [-372, 60], [-440, 40]], 1, sha); slab([[-420, -20], [-372, 40], [-350, 190], [-300, 330], [-380, 380], [-450, 180]], 2, sha); slab([[270, -240], [390, -190], [430, -40], [370, -70], [330, -160]], 3, FX.rgba(W.col('rim'), .16));
  slab([[-120, -262], [40, -286], [200, -252], [120, -232], [-40, -240]], 4, glo); slab([[60, 262 - joy * 40], [220, 236 - joy * 40], [320, 300], [210, 336], [90, 312]], 5, glo); slab([[-250, 380], [-90, 420], [100, 418], [260, 360], [180, 450], [-120, 470]], 6, sha);
  // párpados, pestañas rubias y pliegue de la sonrisa
  W.ink(c, low, 6, dk); W.ink(c, lid, 15 + j(4, 2), FX.mixHex(W.col('rim'), ink, .45));
  const bz = u => { const v = 1 - u, X = v ** 3 * A[0] + 3 * v * v * u * top[0] + 3 * v * u * u * top[2] + u ** 3 * B[0], Y = v ** 3 * A[1] + 3 * v * v * u * top[1] + 3 * v * u * u * top[3] + u ** 3 * B[1]; return [X, Y]; };
  const e = FX.rng(6); for (let i = 1; i < 17; i++) { const u = i / 17, [x, y] = bz(u), l = (34 + e() * 22) * (.7 + .5 * Math.sin(u * Math.PI)), a = lerp(-2.35, -.75, u) + b * (u < .5 ? -1.4 : 1.4) * .9 + (e() - .5) * .16, s = new Path2D(); s.moveTo(x - 6, y + 3); s.quadraticCurveTo(x + Math.cos(a + .35) * l * .6, y + Math.sin(a + .35) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l); s.lineTo(x + 6, y + 3); s.closePath(); W.fill(c, s, i % 3 ? FX.mixHex(W.col('rim'), ink, .3) : hair.shade); }
  const fold = new Path2D(); fold.moveTo(-290, -30); fold.bezierCurveTo(-170, -222, 170, -236, 300, -56); W.ink(c, fold, 8, dk);
  const sm = new Path2D(); sm.moveTo(-218, 138 - joy * 10); sm.quadraticCurveTo(0, 226 - joy * 52, 226, 118 - joy * 8); if (joy > 0) W.ink(c, sm, 7 * joy, FX.mixHex(sk, dk, .5));
  // ceja levantada
  c.save(); c.translate(0, -26 * joy); const br = W.curved([[-330, -268], [-190, -356], [30, -392], [262, -340], [352, -262], [240, -300], [20, -338], [-180, -304]]); W.fill(c, br, hair.shade); const g = FX.rng(17); for (let i = 0; i < 60; i++) { const u = g(), x = -310 + u * 640, y = -276 - Math.sin(u * Math.PI) * 92 + g() * 24, s = new Path2D(); s.moveTo(x, y + 18); s.lineTo(x + 34, y - 8 + g() * 14); W.ink(c, s, 6, g() < .5 ? hair.base : hair.light); } c.restore();
  // segunda línea de tinta, suelta
  c.save(); c.translate(FX.noise(k, 3) * 7, FX.noise(5, k) * 7); W.ink(c, lid, 4, ink); W.ink(c, low, 2.6, FX.mixHex(W.col('rim'), ink, .4)); c.restore();
  // gafas redondas
  const G = [10, 24], GR = 468; const ring = new Path2D(); ring.arc(...G, GR, 0, FX.TAU); ring.moveTo(1206 + GR, 24); ring.arc(1206, 24, GR, 0, FX.TAU);
  c.save(); c.translate(FX.noise(k, 11) * 6, FX.noise(13, k) * 6); W.ink(c, ring, 72, ink); c.restore(); const br1 = new Path2D(); br1.moveTo(G[0] + GR - 6, -40); br1.quadraticCurveTo(610, -160, 748, -40); W.ink(c, br1, 62, rim.deep); W.ink(c, br1, 44, rim.base);
  const tm = new Path2D(); tm.moveTo(G[0] - GR, -70); tm.lineTo(-1500, -130); W.ink(c, tm, 66, rim.deep); W.ink(c, tm, 46, rim.shade);
  W.ink(c, ring, 66, rim.deep); W.ink(c, ring, 48, rim.base); const g1 = new Path2D(); g1.arc(...G, GR + 9, -1.3, -.15); W.ink(c, g1, 12, FX.mixHex(W.col('rim'), W.col('lamp'), .7)); const g2 = new Path2D(); g2.arc(...G, GR - 4, 1.9, 3.1); W.ink(c, g2, 16, rim.shade);
  const gl = new Path2D(); gl.arc(...G, GR - 58, -.95, -.5); W.ink(c, gl, 13, FX.rgba('#FFFFFF', .55)); const gl2 = new Path2D(); gl2.arc(...G, GR - 58, -.4, -.33); W.ink(c, gl2, 13, FX.rgba('#FFFFFF', .55));
  // flequillo rubio
  W.fill(c, W.curved([[-1100, -1700], [1100, -1700], [1000, -500], [600, -500], [200, -540], [-200, -520], [-640, -470], [-1100, -380]]), hair.shade);
  for (let i = 0; i < 17; i++) { const n = (i * 7) % 17, x = -820 + n * 98, w = 96, y = -392 - Math.abs(Math.sin(n * 1.7)) * 95, sw = Math.sin(t * 1.1 + n * .6) * 7, s = new Path2D(); s.moveTo(x - w, -1700); s.lineTo(x + w * 1.2, -1700); s.bezierCurveTo(x + w * 1.3, -760, x + 100, -520, x - 40 + sw, y); s.bezierCurveTo(x - 20, -560, x - w * .9, -760, x - w, -1700); W.fill(c, s, [hair.base, hair.light, hair.base, hair.shade][i % 4]); W.ink(c, s, 3, hair.shade); }
};
const LAG = 2.4;   // eye() cuenta desde antes: el iris asoma en 3
kit.scene('ojo', {
  init(kit) {
    const ground = kit.h('<div class="ground"></div>'); kit.stage.append(ground);
    this.bg = FX.backdrop(kit, { into: ground, flat: 'var(--ink)', label: 'Negro' });
    this.back = this.bg.paint((c, d, f) => { c.fillStyle = black(); c.fillRect(0, 0, f.W, f.H); });
    this.things = W.run(kit, 'ojo', this.bg, { ojo: (c, o, f) => {
      const t = o.t + LAG, z = Math.exp(lerp(Math.log(15), Math.log(.98), eio(seg(t, 3, 7)))) * lerp(1, .92, eio(seg(t, 7.2, 13)));
      c.save(); c.scale(z, z); eye(c, t, o); c.restore();
    } });
    this.front = this.bg.paint((c, d, f) => {
      const T = d.t + LAG; W.swim(c, f, W.boil(d.t), 5);
      const R = lerp(1500, 545, eio(seg(T, 5.8, 9))) * (1 - ei(seg(d.t, 11.1, 11.8)));   // el ocular, que al final se cierra
      if (T > 5.8) { const k = W.boil(d.t), rim = (q, a, b, n) => { const s = new Path2D(); for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n), v = Math.max(0, q + FX.noise(Math.cos(u) * 3 + q, Math.sin(u) * 3 + k) * 5); s[i ? 'lineTo' : 'moveTo'](f.W / 2 + Math.cos(u) * v, f.H / 2 + Math.sin(u) * v); } return s; };
        const p = rim(R, 0, FX.TAU, 80); p.rect(0, 0, f.W, f.H); c.fillStyle = black(); c.fill(p, 'evenodd'); for (const [q, w, a, b, m] of [[R + 26, 10, -1.5, -.1, 'dusk'], [R + 74, 22, -1.3, -.3, 'ground'], [R + 74, 22, 1.9, 2.9, 'ground'], [R + 150, 34, -1.15, -.35, 'ground']]) W.ink(c, rim(q, a, b, 24), w * Math.min(1, R / 300), W.col(m)); }
    });
  },
  render(t) { this.back({ t }); this.things(t); this.front({ t }); },
});
