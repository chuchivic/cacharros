kit.score(function (S, T) {
S.tempo(80);
// un compás son 3 s; el corte a negro cae en el tiempo 103
const HOLD = 4.95, CH = [[58, 61, 65], [54, 58, 61], [56, 61, 65], [56, 60, 63]], LOW = [34, 30, 37, 32], clamp = x => Math.max(0, Math.min(1, x));
S.scene(0, (n, at) => {
  n('air', 0, 18, null, .14, 'night');
  [.55, .82, 1.09, 1.36, 1.63, 1.88].forEach(s => n('fx', at(s), .25, null, .2, 'step'));
  for (let b = 0; b < 24; b++) {
    const c = CH[b % 4], u = clamp((b - 2) / 22), p = b * 4, sus = b % 4 === 3;
    n('pad', p, HOLD, c, .2 + u * .5, 'organ');
    if (b > 5) n('pad', p, HOLD, c.map(x => x - 12), .14 + u * .5, 'strings');
    if (b > 13) n('pad', p, HOLD, [c[0] + 12, c[2] + 12], .1 + u * .4, 'organ');
    n('bass', p, HOLD, LOW[b % 4], .32 + u * .45, 'sub'); if (b > 9) n('bass', p, HOLD, LOW[b % 4] + 12, .1 + u * .35, 'organ');
    // el reloj, cada vez más deprisa
    const div = b < 4 ? 1 : b < 12 ? 2 : 4; for (let i = 0; i < 4 * div; i++) n('drums', p + i / div, .2, null, (i % 2 ? .18 : .28) + u * .2, i % 2 ? 'tock' : 'tick');
    // el pulso del órgano: notas del acorde que laten
    if (b > 2) { const q = b < 14 ? 2 : 4, top = [c[0] + 12, c[1] + 12, c[2] + 12]; for (let i = 0; i < 4 * q; i++) { const hi = i % (2 * q) >= q; n('keys', p + i / q, 1 / q, b < 9 ? [top[hi ? 2 : 1]] : hi ? [top[1], top[2]] : [top[0], top[2]], (.2 + u * .62) * (i % q ? .8 : 1), 'organ'); } }
    // golpes graves
    if (b > 8) n('drums', p, 1, null, .3 + u * .5, 'big'); if (b > 12) n('drums', p + 2, 1, null, .26 + u * .5, 'big'); if (b > 17) [1, 3].forEach(x => n('drums', p + x, 1, null, .2 + u * .45, 'big')); if (b > 20) [3.5, 3.75].forEach(x => n('drums', p + x, .25, null, .5, 'tom'));
  }
  n('fx', at(14.6), 1.5, null, .3, 'whoosh');
  // la red: dominante que sube hasta el corte
  n('pad', 96, HOLD, [56, 61, 63, 68], .85, 'organ'); n('pad', 100, 3.4, [56, 60, 63, 68, 72], 1, 'organ'); n('pad', 96, 7.4, [44, 51, 56], .8, 'strings');
  n('bass', 96, 7.4, 32, .9, 'sub'); n('bass', 96, 7.4, 44, .5, 'organ');
  for (let i = 0; i < 28; i++) { const x = 96 + i / 4, u = i / 27; n('keys', x, .25, i < 12 ? [75, 80] : i < 20 ? [75, 80, 84] : [80, 84, 87], .42 + u * .4, 'organ'); n('drums', x, .2, null, .34 + u * .3, i % 2 ? 'tock' : 'tick'); }
  [0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75].forEach((b, i) => n('drums', 96 + b, .5, null, .7 + i * .025, 'big'));
  n('fx', 97, 5.95, null, .45, 'riser');
});
S.scene(T.ojo, (n, at) => {
  n('keys', 1, 6, [61, 65, 68], .4, 'felt'); n('pad', 1, 8.4, [49, 56, 61], .3, 'strings'); n('bass', 1, 8, 37, .26, 'sub');
  n('keys', 4, 2, 77, .2, 'felt'); n('keys', 6, 2, [61, 65, 70], .32, 'felt');
  n('keys', 8, 4, [58, 61, 66], .38, 'felt'); n('pad', 8, 4.9, [54, 61], .26, 'strings'); n('bass', 8, 4.9, 30, .3, 'sub'); n('fx', at(6.85), .8, 85, .22, 'shimmer');
  n('keys', 10, 1.4, [70, 73], .22, 'felt'); n('keys', 11.5, 1, [68, 72], .24, 'felt');
  n('keys', 12, 4, [61, 65, 68, 73], .46, 'felt'); n('pad', 12, 4, [49, 56, 61, 65], .3, 'strings'); n('bass', 12, 4, 37, .34, 'sub'); n('keys', 14, 2, 80, .2, 'felt');
});
S.master({ fadeOut: .6, loudness: -14 });
});
