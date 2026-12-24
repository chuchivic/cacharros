kit.scene('mira', {
  init(kit) {
    const ground = kit.h('<div class="ground"></div>'); kit.stage.append(ground);
    this.bg = FX.backdrop(kit, { into: ground, flat: 'var(--ground)', label: 'La azotea, de cerca' });
    this.back = this.bg.paint((c, d, f) => W.place(c, d, f));
    const act = W.closeAct();
    this.things = W.run(kit, 'mira', this.bg, {
      nino: (c, o, f) => { c.globalAlpha *= o.show; c.scale(o.w / f.W, o.h / f.H); c.translate(-f.W / 2, -f.H / 2); W.closeBoy(c, f, act, o.t); } });
  },
  render(t) { this.back({ T: t + 6, moon: 1, sky: 1.5, city: 1.9, wall: 2.5, from: [880, 596], to: [788, 430] }); this.things(t); },
});
