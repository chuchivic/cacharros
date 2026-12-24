window.W ||= {};
W.L = { x: .78, y: -.62 };
W.tone = h => ({ base: h, light: FX.mixHex(h, W.col('second'), .32), shade: FX.mixHex(h, W.col('ground'), .42), deep: FX.mixHex(h, W.col('ink'), .62) });
W.poly = p => { const s = new Path2D(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
W.curved = (p, close = true) => { const s = new Path2D(); FX.curve(s, p, close); return s; };
W.fill = (c, path, col) => { c.fillStyle = col; c.fill(path); };
W.ink = (c, path, w, col) => { c.strokeStyle = col || W.col('ink'); c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(path); };
// una hoja de trabajo del tamaño del cuadro, limpia en cada uso
W.sheets ||= {};
W.sheet = (name, f) => {
  const w = Math.ceil(f.W * f.px), h = Math.ceil(f.H * f.px); let g = W.sheets[name];
  if (!g || g.canvas.width !== w || g.canvas.height !== h) g = W.sheets[name] = FX.mk(w, h);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.scale(f.px, f.px); return g;
};
// el temblor de la rotoscopia: franjas que ondulan. k es el reloj del temblor
W.strips = (c, cv, f, k, amp, grow = 0) => {
  const h = 4, s = cv.width / f.W;
  for (let y = 0; y < f.H; y += h) {
    const dx = FX.noise(y * .0055 + 3, k) * amp, dy = FX.noise(y * .004 + 40, k + 9) * amp * .4, n = Math.min(h + 2, f.H - y);
    c.drawImage(cv, 0, y * s, cv.width, n * s, dx - grow, y + dy, f.W + grow * 2, n);
  }
};
W.roto = (c, f, name, k, amp, draw) => { const g = W.sheet(name, f); g.save(); draw(g); g.restore(); W.strips(c, g.canvas, f, k, amp); };
W.swim = (c, f, k, amp) => {   // todo el cuadro ondula
  const g = W.sheet('swim', f); g.drawImage(c.canvas, 0, 0, f.W, f.H); c.save(); c.globalAlpha = 1; W.strips(c, g.canvas, f, k, amp, amp + 2); c.restore();
};
W.boil = t => Math.floor(t * 8) * 1.37;
