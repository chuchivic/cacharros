const { seg, eio, lerp } = kit;
kit.scene('sube', {
  init(kit) {
    const ground = kit.h('<div class="ground"></div>'); kit.stage.append(ground);
    this.bg = FX.backdrop(kit, { into: ground, flat: 'var(--ground)', label: 'Fondo' });
    this.back = this.bg.paint((c, d, f) => { c.fillStyle = W.col('ground'); c.fillRect(0, 0, f.W, f.H); });
    const act = W.closeAct(), CUT = 3.3;
    this.things = W.run(kit, 'sube', this.bg, { viaje: (c, o, f) => {
      const t = o.t; c.globalAlpha *= o.show; c.scale(o.w / f.W, o.h / f.H);
      if (t >= CUT) W.voyage(c, 12 + t, f);
      else {
        c.save(); c.translate(-f.W / 2, -f.H / 2);
        const x = 1.62 * Math.pow(seg(t, .15, 3.5), 2.1), a = Math.min(1, x), b = Math.max(0, x - 1) / .62, to = [lerp(lerp(788, 880, a), 960, b), lerp(lerp(430, 596, a), 650, b)], p = n => Math.pow(n, 1 - x);
        W.place(c, { T: 12 + t, moon: 1, sky: p(1.5), city: p(1.9), wall: p(2.5), from: [880, 596], to }, f);
        const q = Math.pow(.32, x); W.closeBoy(c, f, act, 6 + t, [...to, q, 788, 430]);
        c.restore();
      }
      W.clouds(c, seg(t, 1.5, 5.6), 12 + t);
      const veil = Math.min(seg(t, 2.6, 3.15), 1 - seg(t, 3.4, 4.1)); if (veil > 0) { c.globalAlpha = eio(veil); c.fillStyle = FX.mixHex(W.col('haze'), W.col('second'), .3); c.fillRect(-f.W, -f.H, f.W * 2, f.H * 2); c.globalAlpha = 1; W.clouds(c, .3 + seg(t, 2.6, 4.1) * .4, 40 + t); }
    } });
    this.front = this.bg.paint((c, d, f) => W.swim(c, f, W.boil(d.T), 2.6));
  },
  render(t) { this.back({ t }); this.things(t); this.front({ T: 12 + t }); },
});
