window.W ||= {};
// d: { T, sky, city, wall, from:[x,y], to:[x,y] }  cada plano se acerca a su ritmo
W.at = (c, z, d, draw) => { c.save(); c.translate(d.to[0], d.to[1]); c.scale(z, z); c.translate(-d.from[0], -d.from[1]); draw(); c.restore(); };
W.stars = (c, t, n, seed, y1) => {
  const r = FX.rng(seed), col = W.col('second'), cool = W.col('accent');
  for (let i = 0; i < n; i++) {
    const x = -300 + r() * 2520, y = -300 + (r() ** 1.3) * (y1 + 300), s = 1 + r() ** 5 * 5, tw = .62 + .38 * Math.sin(t * (.8 + r() * 1.4) + i);
    c.globalAlpha = tw; c.fillStyle = r() < .22 ? cool : col; c.beginPath();
    if (s > 3.4) { c.moveTo(x, y - s * 2); c.quadraticCurveTo(x, y, x + s * 2, y); c.quadraticCurveTo(x, y, x, y + s * 2); c.quadraticCurveTo(x, y, x - s * 2, y); c.quadraticCurveTo(x, y, x, y - s * 2); }
    else c.arc(x, y, s, 0, FX.TAU);
    c.fill();
  }
  c.globalAlpha = 1;
};
W.sky = (c, t) => {
  const g = W.col('ground'), du = W.col('dusk'), hz = W.col('haze'), m = W.col('main');
  c.fillStyle = FX.mixHex(g, W.col('ink'), .25); c.fillRect(-900, -900, 3800, 2200);
  const bands = [[60, FX.mixHex(g, du, .12)], [190, FX.mixHex(g, du, .42)], [300, FX.mixHex(g, du, .78)], [385, FX.mixHex(du, hz, .45)], [455, FX.mixHex(du, hz, .95)], [515, FX.mixHex(hz, m, .42)]];
  bands.forEach(([y, col], i) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(-900, 1300);
    for (let x = -900; x <= 2900; x += 60) c.lineTo(x, y + FX.noise(x * .0028 + i * 5, t * .11 + i) * (62 - i * 6) - (x - 960) * .035);
    c.lineTo(2900, 1300); c.fill();
  });
  // la Vía Láctea, a manchas planas
  const r = FX.rng(12);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) {
    const u = i / 14, x = 420 + u * 1050 + (r() - .5) * 110, y = -120 + u * 480 + (r() - .5) * 90, s = (105 - k * 32) * (.6 + r() * .7), n = 9, pts = [];
    for (let a = 0; a < n; a++) { const q = a / n * FX.TAU, w = s * (1 + .35 * FX.noise(i * 3 + a * 1.7, k * 7 + t * .16)); pts.push([x + Math.cos(q) * w * 1.35, y + Math.sin(q) * w * .7]); }
    W.fill(c, W.curved(pts), FX.rgba([FX.mixHex(du, hz, .3), FX.mixHex(hz, W.col('accent'), .3), FX.mixHex(hz, W.col('second'), .42)][k], [.4, .32, .3][k]));
  }
  W.stars(c, t, 330, 5, 470);
};
W.city = (c, t) => {
  const base = W.col('city'), hz = W.col('haze'), lamp = W.col('lamp');
  for (let k = 0; k < 3; k++) {
    const r = FX.rng(30 + k), col = FX.mixHex(base, hz, .5 - k * .24), tn = W.tone(col); let x = -500;
    while (x < 2500) {
      const w = 80 + r() * 130, h = 60 + r() * 75, y = 560 - 62 + k * 34 - h * .55, roof = r();
      c.fillStyle = col; c.fillRect(x, y, w + 2, 420);
      c.fillStyle = tn.shade; c.fillRect(x, y, w * .26, 420);
      c.fillStyle = tn.light; c.fillRect(x - 4, y - 5, w + 8, 6);
      W.wob(c, [[x, y + 220], [x, y], [x + w, y], [x + w, y + 220]], W.boil(t), x + k, 3, 1.4 + k * .5, FX.rgba(W.col('ink'), .45 + k * .25));
      if (roof < .3) { W.fill(c, W.poly([[x - 6, y], [x + w * .5, y - 30], [x + w + 6, y]]), FX.mixHex(col, W.col('rim'), .4)); }
      else if (roof < .5) { c.fillStyle = tn.shade; c.fillRect(x + w * .3, y - 20, w * .28, 20); W.ink(c, new Path2D(`M${x + w * .7} ${y}v-40m-13 6h26m-20 9h14`), 2.4, tn.shade); }
      else if (roof < .66) { c.fillStyle = tn.shade; c.beginPath(); c.ellipse(x + w * .5, y - 14, 17, 13, -.6, 0, FX.TAU); c.fill(); W.ink(c, new Path2D(`M${x + w * .5} ${y - 10}v12`), 3, tn.shade); }
      for (let i = 0; i < 9; i++) if (r() < .55) { const wx = x + 12 + (i % 3) * (w - 24) / 3, wy = y + 16 + (i / 3 | 0) * 27; c.fillStyle = r() < .6 ? FX.mixHex(lamp, col, .12 + r() * .35) : tn.shade; c.fillRect(wx, wy, 11, 15); }
      x += w + (r() < .3 ? 14 : 0);
    }
  }
  const r = FX.rng(77); for (let i = 0; i < 16; i++) { const x = -300 + r() * 2500, s = 26 + r() * 30, pts = [], q = W.air.sway(x, 560, t, { hz: .5, n: i }) * 5; for (let a = 0; a < 10; a++) { const g = a / 10 * FX.TAU, v = s * (.8 + r() * .4); pts.push([x + q + Math.cos(g) * v, 588 + Math.sin(g) * v * .8]); } W.fill(c, W.curved(pts), FX.mixHex(base, W.col('accent'), .16)); }
};
W.air = FX.nature(kit);
W.parapet = c => {
  const t = W.tone(FX.mixHex(W.col('wall'), W.col('dusk'), .42));
  c.fillStyle = t.base; c.fillRect(-900, 606, 3800, 190);
  const r = FX.rng(9); for (let i = 0; i < 26; i++) { const x = -700 + r() * 3200, y = 630 + r() * 130; W.fill(c, W.curved([[x, y], [x + 40 + r() * 60, y - 8], [x + 90, y + 14], [x + 30, y + 24]]), r() < .5 ? t.shade : FX.mixHex(t.base, t.light, .3)); }
  c.fillStyle = t.shade; c.fillRect(-900, 756, 3800, 42);
  const cap = W.tone(FX.mixHex(W.col('rim'), W.col('haze'), .35)); c.fillStyle = cap.base; c.fillRect(-900, 590, 3800, 24); c.fillStyle = cap.light; c.fillRect(-900, 586, 3800, 8); c.fillStyle = t.deep; c.fillRect(-900, 614, 3800, 7);
  for (let x = -880; x < 2900; x += 92) { c.fillStyle = cap.shade; c.fillRect(x, 588, 3, 26); }
};
W.floor = c => {
  const f = W.tone(W.col('floor')), vx = 960, vy = 488; c.fillStyle = FX.mixHex(f.base, f.shade, .35); c.fillRect(-900, 794, 3800, 700);
  const rows = [794, 818, 846, 880, 922, 974, 1040, 1130], r = FX.rng(3);
  for (let j = 0; j < 7; j++) for (let i = -16; i < 16; i++) {
    const a = rows[j], b = rows[j + 1], X = (n, y) => vx + n * 150 * (y - vy) / 442, k = r(); if (k < .5) continue;
    W.fill(c, W.poly([[X(i, a) + 2, a + 1], [X(i + 1, a) - 2, a + 1], [X(i + 1, b) - 3, b - 2], [X(i, b) + 3, b - 2]]), k < .8 ? FX.mixHex(f.base, f.shade, .16) : FX.mixHex(f.base, f.shade, .55));
  }
  // la luz de la puerta en el suelo
  W.fill(c, W.poly([[196, 850], [386, 850], [880, 1090], [300, 1090]]), FX.mixHex(W.col('floor'), W.col('lamp'), .42));
  W.fill(c, W.poly([[232, 850], [352, 850], [660, 1090], [380, 1090]]), FX.mixHex(W.col('floor'), W.col('lamp'), .62));
};
W.hut = c => {
  const w = W.tone(FX.mixHex(W.col('wall'), W.col('haze'), .25)), lamp = W.col('lamp'), rim = W.tone(W.col('rim'));
  c.fillStyle = w.shade; c.fillRect(-900, 246, 1345, 604); c.fillStyle = w.base; c.fillRect(424, 246, 21, 604);
  c.fillStyle = w.light; c.fillRect(437, 246, 8, 604);
  const r = FX.rng(4); for (let i = 0; i < 20; i++) { const x = -40 + r() * 440, y = 290 + r() * 520; W.fill(c, W.curved([[x, y], [x + 50, y - 10], [x + 80 * r() + 20, y + 20], [x + 12, y + 26]]), FX.mixHex(w.shade, i % 2 ? w.deep : w.base, .35)); }
  c.fillStyle = rim.base; c.fillRect(-900, 226, 1370, 28); c.fillStyle = rim.light; c.fillRect(-900, 222, 1370, 7); c.fillStyle = w.deep; c.fillRect(-900, 254, 1345, 12);
  // halo plano junto a la puerta, y la puerta
  W.fill(c, W.curved([[150, 850], [128, 560], [176, 356], [290, 318], [402, 356], [418, 600], [410, 850]]), FX.mixHex(w.base, lamp, .28));
  c.fillStyle = rim.shade; c.fillRect(182, 364, 208, 486); c.fillStyle = FX.mixHex(lamp, W.col('main'), .25); c.fillRect(196, 378, 180, 472);
  c.fillStyle = FX.mixHex(lamp, W.col('second'), .4); c.fillRect(196, 378, 112, 472);
  c.fillStyle = FX.mixHex(W.col('main'), W.col('rim'), .4); for (let i = 0; i < 5; i++) c.fillRect(204 + i * 8, 822 - i * 26, 164 - i * 14, 28);   // escalera que baja
  c.fillStyle = FX.mixHex(lamp, W.col('main'), .5); for (let i = 0; i < 5; i++) c.fillRect(204 + i * 8, 822 - i * 26, 164 - i * 14, 7);
  W.fill(c, W.poly([[182, 364], [126, 384], [126, 884], [182, 850]]), W.tone(W.col('accent')).shade); W.fill(c, W.poly([[172, 400], [138, 412], [138, 590], [172, 582]]), W.tone(W.col('accent')).deep); c.fillStyle = lamp; c.beginPath(); c.arc(136, 640, 6, 0, FX.TAU); c.fill();
  c.fillStyle = W.col('ink'); c.fillRect(278, 316, 22, 10); c.fillStyle = W.col('second'); c.beginPath(); c.arc(289, 336, 13, 0, FX.TAU); c.fill();
};
W.pot = (c, x, y, s, t, n, seed, near) => {   // maceta con hojas
  c.save(); c.translate(x, y); c.scale(s, s); const p = W.tone(near ? FX.mixHex(W.col('rim'), W.col('ink'), .5) : W.col('rim')), lf = W.tone(FX.mixHex(W.col('accent'), W.col('ground'), near ? .74 : .42)), r = FX.rng(seed);
  if (!near) { c.fillStyle = W.tone(W.col('floor')).shade; c.beginPath(); c.ellipse(-26, 0, 74, 12, 0, 0, FX.TAU); c.fill(); }
  for (let i = 0; i < n; i++) {
    const a = -1.57 + (i / (n - 1) - .5) * 2.5 + (r() - .5) * .2, l = 90 + r() * 80, sw = W.air.sway(x + i * 9, y, t, { hz: .8, n: i }) * l * .18, ex = Math.cos(a) * l + sw, ey = -84 + Math.sin(a) * l, w = 11 + r() * 9, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = Math.cos(a) * l * .5 + sw * .3, my = -84 + Math.sin(a) * l * .5 - 14;
    const s1 = new Path2D(); s1.moveTo(0, -78); s1.quadraticCurveTo(mx + nx, my + ny, ex, ey); s1.quadraticCurveTo(mx - nx, my - ny, 0, -78); W.fill(c, s1, i % 3 ? lf.base : lf.shade);
    const s2 = new Path2D(); s2.moveTo(0, -78); s2.quadraticCurveTo(mx + nx, my + ny, ex, ey); s2.quadraticCurveTo(mx, my, 0, -78); W.fill(c, s2, i % 2 ? lf.light : lf.base);
  }
  W.fill(c, W.poly([[-44, -78], [44, -78], [32, 0], [-32, 0]]), p.base); W.fill(c, W.poly([[-44, -78], [-8, -78], [-10, 0], [-32, 0]]), p.shade); W.fill(c, W.poly([[34, -78], [44, -78], [32, 0], [24, 0]]), p.light);
  c.fillStyle = p.base; c.fillRect(-50, -92, 100, 18); c.fillStyle = p.light; c.fillRect(-50, -92, 100, 4); c.fillStyle = p.shade; c.fillRect(-50, -92, 40, 18); c.restore();
};
W.stool = c => {   // taburete con libro de estrellas y taza
  const w = W.tone(FX.mixHex(W.col('main'), W.col('rim'), .5)), sh = W.tone(W.col('floor')).shade;
  c.fillStyle = sh; c.beginPath(); c.ellipse(1372, 934, 100, 13, 0, 0, FX.TAU); c.fill();
  for (const [a, b] of [[1352, 1338], [1462, 1476], [1376, 1370], [1440, 1446]]) W.fill(c, W.poly([[a - 6, 810], [a + 6, 810], [b + 5, 934], [b - 5, 934]]), a > 1400 ? w.base : w.shade);
  c.fillStyle = w.shade; c.fillRect(1350, 872, 114, 8); c.fillStyle = w.base; c.fillRect(1334, 798, 146, 16); c.fillStyle = w.light; c.fillRect(1334, 795, 146, 5);
  const a = W.tone(W.col('accent')); W.fill(c, W.poly([[1346, 795], [1346, 778], [1424, 778], [1424, 795]]), W.col('second')); c.fillStyle = a.base; c.fillRect(1342, 773, 84, 6); c.fillStyle = a.shade; c.fillRect(1342, 791, 84, 5); c.fillStyle = a.shade; c.fillRect(1340, 773, 8, 23);
  const m = W.tone(W.col('second')); c.lineWidth = 5; c.strokeStyle = m.shade; c.beginPath(); c.arc(1468, 778, 8, -1.4, 1.5); c.stroke(); c.fillStyle = m.base; c.fillRect(1440, 762, 26, 33); c.fillStyle = m.shade; c.fillRect(1440, 762, 9, 33); c.fillStyle = W.col('main'); c.fillRect(1440, 772, 26, 5);
};
W.place = (c, d, f) => {
  // cada plano flota y tiembla por su cuenta
  const t = d.T, k = W.boil(t), lay = (name, z, amp, ph, draw) => { const g = W.sheet(name, f); W.at(g, z, d, () => draw(g)); if (name === 'cielo') c.drawImage(g.canvas, 0, 0, f.W, f.H); W.strips(c, g.canvas, f, t * .7 + ph, amp, amp + 2); };
  lay('cielo', d.sky, 13, 0, g => { W.sky(g, t); if (d.moon) { g.save(); g.translate(1610, 262); W.moon(g, { w: 170, h: 170, color: W.col('second'), show: 1, t }); g.restore(); } });
  lay('ciudad', d.city, 10, 30, g => { W.city(g, t); });
  lay('muro', d.wall, 7, 60, c => { W.parapet(c); W.floor(c); W.hut(c); W.pot(c, 500, 862, .9, t, 9, 2); W.pot(c, 1560, 838, .8, t, 11, 6); W.pot(c, 1690, 850, 1, t, 8, 8); W.stool(c); W.inkRoof(c, k); });
};
// contornos de tinta del decorado, que se redibujan ocho veces por segundo
W.wob = (c, pts, k, s, a, w, col) => { const p = new Path2D(); pts.forEach(([x, y], i) => { const q = [x + FX.noise(i * 3 + s, k) * a, y + FX.noise(s, i * 3 + k) * a]; i ? p.lineTo(...q) : p.moveTo(...q); }); W.ink(c, p, w, col); };
W.inkRoof = (c, k) => { const I = W.col('ink'), l = (p, s, w = 3) => W.wob(c, p, k, s, 3.4, w, I); l([[446, 588], [1200, 588], [1900, 589], [2900, 588]], 1); l([[446, 617], [1200, 618], [1900, 617], [2900, 618]], 2, 2); l([[446, 796], [900, 796], [1500, 797], [2900, 796]], 3, 2.4); l([[-900, 224], [100, 223], [470, 224], [470, 255], [100, 256], [-900, 255]], 4, 3.4); l([[445, 256], [446, 500], [445, 850], [390, 851]], 5, 3.4); l([[182, 850], [182, 600], [182, 364], [390, 364], [390, 600], [390, 850]], 6, 3.4); l([[182, 364], [126, 384], [126, 640], [126, 884], [182, 850]], 7, 3); l([[196, 850], [300, 1090]], 8, 1.6); l([[386, 850], [880, 1090]], 9, 1.6); l([[1334, 795], [1480, 795], [1480, 814], [1334, 814], [1334, 795]], 10, 2.4); for (const [x, y, s] of [[500, 862, .9], [1560, 838, .8], [1690, 850, 1]]) l([[x - 50 * s, y - 92 * s], [x + 50 * s, y - 92 * s], [x + 48 * s, y - 74 * s], [x + 42 * s, y - 74 * s], [x + 32 * s, y], [x - 32 * s, y], [x - 42 * s, y - 74 * s], [x - 50 * s, y - 74 * s], [x - 50 * s, y - 92 * s]], x, 2.6);
  // manchas de luz y sombra que respiran
  const r = FX.rng(52); for (let i = 0; i < 26; i++) { const x = 470 + r() * 1500, y = 630 + r() * 420, s = 40 + r() * 90, p = []; for (let a = 0; a < 10; a++) { const q = a / 10 * FX.TAU, v = s * (1 + .5 * FX.noise(a * 2 + i * 7, k * .12)); p.push([x + Math.cos(q) * v, y + Math.sin(q) * v * .36]); } W.fill(c, W.curved(p), i % 2 ? FX.rgba(W.col('ground'), .16) : FX.rgba(W.col('main'), .1)); } };
W.moon = (c, o) => {
  const m = W.tone(o.color), R = 80; c.globalAlpha *= o.show; c.scale(o.w / 170, o.h / 170);
  [[1.95, .1], [1.5, .15]].forEach(([k, a], i) => { const p = []; for (let j = 0; j < 14; j++) { const q = j / 14 * FX.TAU, v = R * k * (1 + .05 * FX.noise(j * 2, o.t * .5 + i * 4)); p.push([Math.cos(q) * v, Math.sin(q) * v]); } W.fill(c, W.curved(p), FX.rgba(o.color, a)); });
  const disc = new Path2D(); disc.arc(0, 0, R, 0, FX.TAU); W.fill(c, disc, m.base); c.save(); c.clip(disc);
  W.moonFace(c, R, o.color); c.restore();
};
W.moonFace = (c, R, col) => {
  const h = W.col('haze'), a = FX.mixHex(col, h, .28), b = FX.mixHex(col, h, .48), S = p => W.curved(p.map(([x, y]) => [x * R, y * R]));
  W.fill(c, S([[-1.2, -1.1], [-.55, -1], [-.72, -.3], [-.7, .3], [-.35, 1.1], [-1.3, 1.1]]), a);
  W.fill(c, S([[-.55, -.55], [-.15, -.72], [.12, -.4], [-.05, -.1], [-.4, -.08], [-.66, -.25]]), b);
  W.fill(c, S([[.2, -.35], [.52, -.42], [.62, -.12], [.36, .06], [.16, -.08]]), b);
  W.fill(c, S([[-.5, .12], [-.12, .04], [.1, .26], [-.1, .5], [-.46, .46]]), a);
  for (const [x, y, r] of [[.42, .5, .13], [-.2, .74, .09], [.66, .24, .07], [.12, -.78, .08], [.08, .06, .05], [.24, .8, .06], [-.72, .5, .08]]) { c.fillStyle = a; c.beginPath(); c.arc(x * R, y * R, r * R, 0, FX.TAU); c.fill(); c.fillStyle = FX.mixHex(col, '#ffffff', .4); c.beginPath(); c.arc((x - r * .25) * R, (y + r * .25) * R, r * R * .72, 0, FX.TAU); c.fill(); }
};
