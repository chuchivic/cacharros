const T = 400, F = 930, X = 820;
kit.scene('azotea', {
  init(kit) {
    const ground = kit.h('<div class="ground"></div>'); kit.stage.append(ground);
    this.bg = FX.backdrop(kit, { into: ground, flat: 'var(--ground)', label: 'La azotea' });
    this.back = this.bg.paint((c, d, f) => W.place(c, d, f));
    const act = W.nino.act([
      { t: 0, x: 420, y: F, tall: T, facing: 70 }, { t: .35 }, { t: 1.9, x: X, move: 'run' }, { t: 2.35 },
      { t: 3.1, facing: 88, pose: { hips: [X - 14, F - .5 * T], head: [X + .15 * T, F - .835 * T], handNear: [X + .335 * T, F - .84 * T], gripNear: .6, look: [1600, 250] } },
      { t: 4.2 }, { t: 4.5, pose: { hips: [X - 12, F - .525 * T], head: [X + .15 * T, F - .845 * T] } }, { t: 4.9, pose: { hips: [X - 14, F - .5 * T], head: [X + .15 * T, F - .835 * T] } }, { t: 6 } ]);
    this.things = W.run(kit, 'azotea', this.bg, {
      luna: W.moon,
      nino: (c, o, f) => { c.globalAlpha *= o.show; c.scale(o.w / f.W, o.h / f.H); c.translate(-f.W / 2, -f.H / 2); W.boy(c, f, act, o.t, { rest: 5.6, tall: T, floor: F + 6, ang: -.42, amp: 2.4 }); } });
    this.front = this.bg.paint((c, d, f) => {  W.pot(c, 1850, 1150, 2.3, d.t, 11, 14, true); W.pot(c, 40, 1170, 2, d.t, 9, 19, true); });
  },
  render(t) { this.back({ T: t, sky: 1, city: 1, wall: 1, from: [0, 0], to: [0, 0] }); this.things(t); this.front({ t }); },
});
