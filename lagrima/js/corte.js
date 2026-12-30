// Los dibujos de «¿Por qué?»: la lágrima cortada por la mitad, en un lienzo 2D encima de la escena.
// enfria(k): la piel se enfría antes y el corazón, al encoger, tira de ella. cabeza(t), cola(t) y coche(t): animaciones que se repiten.
const { sin, cos, exp, sqrt, min, max, PI, abs, random } = Math;
const sm = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const CALIENTE = [255, 138, 40], FRIO = [52, 74, 86], AZUL = [70, 140, 255], ROJO = [235, 70, 60];
const R = 1, L = 6.2, radio = x => x <= 0 ? R * sqrt(max(0, 1 - (x / R) ** 2)) : (R * .05 + R * .95 * exp(-((x / 1.75) ** 1.75))) * (1 - sm(L - .3, L, x) * .98);

export class Corte {
  constructor(lienzo) { this.c = lienzo; this.g = lienzo.getContext('2d'); this.ramas = []; this.celdas = []; }
  mide() { const q = min(2, devicePixelRatio || 1), W = this.c.clientWidth, H = this.c.clientHeight; this.c.width = W * q; this.c.height = H * q; this.g.setTransform(q, 0, 0, q, 0, 0); this.W = W; this.H = H; }
  // La lágrima tumbada: cabeza a la izquierda. Devuelve la escala y el origen
  marco(zoom = 1) { const W = this.W, H = this.H, anc = W * .86, alt = H * .5, S = min(anc / (L + R), alt / (2.4 * R)) * zoom; return { S, x0: W / 2 - (L - R) / 2 * S, y0: H * .5 }; }
  silueta(m, enc = 0, f = 1) { const g = this.g, P = []; for (let i = 0; i <= 160; i++) { const x = -R + (L + R) * (i / 160) ** 1.4; P.push([x, radio(x) * f - enc]); } g.beginPath(); P.forEach(([x, r], i) => g[i ? 'lineTo' : 'moveTo'](m.x0 + x * m.S, m.y0 - max(0, r) * m.S)); for (let i = P.length - 1; i >= 0; i--) g.lineTo(m.x0 + P[i][0] * m.S, m.y0 + max(0, P[i][1]) * m.S); g.closePath(); }
  limpia() { const g = this.g; g.clearRect(0, 0, this.W, this.H); g.fillStyle = 'rgba(9,11,16,.965)'; g.fillRect(0, 0, this.W, this.H); }
  flecha(x, y, dx, dy, col, w = 2.5) { const g = this.g, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, p = min(9, l * .45); g.strokeStyle = g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx - ux * p * .6, y + dy - uy * p * .6); g.stroke(); g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - ux * p - uy * p * .55, y + dy - uy * p + ux * p * .55); g.lineTo(x + dx - ux * p + uy * p * .55, y + dy - uy * p - ux * p * .55); g.closePath(); g.fill(); }
  rotulo(t, x, y, col, al = 'center') { const g = this.g; g.font = '600 15px system-ui,sans-serif'; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }

  // k de 0 a 1: el enfriamiento entero
  enfria(k) { this.limpia(); const g = this.g, m = this.marco(), piel = .3, enc = .07 * sm(.45, .8, k);
    const tp = 1 - sm(.04, .3, k), tc = 1 - sm(.3, .78, k), tens = sm(.78, .95, k);
    let cp = mezcla(FRIO, CALIENTE, tp), cc = mezcla(FRIO, CALIENTE, tc); cp = mezcla(cp, AZUL, tens * .7); cc = mezcla(cc, ROJO, tens * .65);
    this.silueta(m); g.fillStyle = rgb(cp); g.fill(); g.strokeStyle = 'rgba(220,235,240,.7)'; g.lineWidth = 1.5; g.stroke();
    this.silueta(m, enc, 1 - piel); g.fillStyle = rgb(cc); g.fill();
    if (k > .3 && k < .97) { g.setLineDash([5, 5]); g.strokeStyle = `rgba(255,255,255,${.6 * sm(.3, .4, k)})`; g.lineWidth = 1.2; this.silueta(m, 0, 1 - piel); g.stroke(); g.setLineDash([]); }
    // al encoger, el corazón tira de la piel hacia dentro
    const tira = sm(.45, .6, k) * (1 - tens * .9); if (tira > .01) for (let i = 0; i < 9; i++) { const a = PI * (.15 + .7 * i / 8), x = m.x0 - cos(a) * m.S * R * .9, y = m.y0 - sin(a) * m.S * R * .62; this.flecha(x, y, (m.x0 - x) * .22, (m.y0 - y) * .22, `rgba(255,255,255,${tira * .9})`); }
    if (tens > .01) { const a = tens;
      for (let i = 0; i < 12; i++) { const th = PI * 2 * i / 12 + .26, cx = m.x0 + cos(th) * m.S * R * .86, cy = m.y0 + sin(th) * m.S * R * .86, tx = -sin(th), ty = cos(th), d = m.S * .16; if (cos(th) > .55) continue;
        this.flecha(cx + tx * d * 1.6, cy + ty * d * 1.6, -tx * d, -ty * d, `rgba(120,175,255,${a})`); this.flecha(cx - tx * d * 1.6, cy - ty * d * 1.6, tx * d, ty * d, `rgba(120,175,255,${a})`); }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) this.flecha(m.x0 + dx * m.S * .12, m.y0 + dy * m.S * .12, dx * m.S * .3, dy * m.S * .3, `rgba(255,140,120,${a})`, 3);
      this.rotulo('piel apretada', m.x0, m.y0 - m.S * R * 1.25, `rgba(140,190,255,${a})`); this.rotulo('corazón estirado', m.x0 + m.S * 1.9, m.y0 + m.S * R * 1.05, `rgba(255,150,130,${a})`); }
    if (k < .45) { this.rotulo(k < .04 ? 'todo al rojo' : 'piel ya dura', m.x0, m.y0 - m.S * R * 1.25, 'rgba(255,220,190,.9)'); }
    return k < .04 ? 0 : k < .3 ? 1 : k < .78 ? 2 : 3; }

  // El martillo da en la cabeza: abre una grieta de nada y la piel apretada la cierra
  cabeza(t) { this.limpia(); t %= 4.2; const g = this.g, W = this.W, H = this.H, rr = min(W * .32, H * .3), cx = W / 2, cy = H * .55;
    g.fillStyle = rgb(mezcla(FRIO, AZUL, .7)); g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); g.fillStyle = rgb(mezcla(FRIO, ROJO, .65)); g.beginPath(); g.arc(cx, cy, rr * .7, 0, 7); g.fill(); g.strokeStyle = 'rgba(220,235,240,.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke();
    const baja = sm(0, .5, t) * (1 - sm(.7, 1.2, t)), y = cy - rr - 70 + baja * 62; g.fillStyle = '#8e959c'; g.fillRect(cx - 60, y - 46, 120, 40); g.fillStyle = '#9a6b3c'; g.fillRect(cx - 12, y - 120, 24, 74);
    const abre = sm(.5, .7, t) * (1 - sm(1.3, 2.4, t)), hondo = rr * .26 * abre; if (abre > .01) { g.strokeStyle = '#f4fbff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - 4, cy - rr); g.lineTo(cx + 3, cy - rr + hondo * .4); g.lineTo(cx - 2, cy - rr + hondo * .75); g.lineTo(cx + 1, cy - rr + hondo); g.stroke(); }
    const ap = sm(1.1, 1.5, t) * (1 - sm(3.4, 4, t)); if (ap > .01) for (const s of [-1, 1]) for (const k of [0, 1]) { const a = -PI / 2 + s * (.18 + k * .2), x = cx + cos(a) * rr * .87, yy = cy + sin(a) * rr * .87; this.flecha(x, yy, s * sin(a) * rr * .14, -s * cos(a) * rr * .14, `rgba(140,190,255,${ap})`); }
    if (t > 1.4) this.rotulo(t < 2.4 ? 'la piel aprieta y la cierra' : 'ni un rasguño', cx, cy + rr + 34, `rgba(180,210,255,${sm(1.4, 1.7, t)})`); }

  // La cola se parte: la grieta llega al corazón y corre hasta la cabeza
  cola(t) { this.limpia(); t %= 5.4; const g = this.g, m = this.marco(), xc = 3.3, piel = .3;
    if (!this.ramas.length) for (let i = 0; i < 70; i++) { const x = xc - random() * (xc + R * .9), y = (random() - .5) * 2, l = .15 + random() * .5, a = (random() - .5) * 1.3; this.ramas.push({ x, y, l, a }); }
    const fr = t < .6 ? xc : max(-R * 1.05, xc - (t - .6) / 2.2 * (xc + R * 1.05)), pum = sm(2.85, 3.1, t);
    this.silueta(m); g.fillStyle = rgb(mezcla(FRIO, AZUL, .7)); g.fill(); g.strokeStyle = 'rgba(220,235,240,.7)'; g.lineWidth = 1.5; g.stroke(); this.silueta(m, 0, 1 - piel); g.fillStyle = rgb(mezcla(FRIO, ROJO, .65)); g.fill();
    // lo que ya ha pasado, blanco
    g.save(); this.silueta(m); g.clip(); g.fillStyle = 'rgba(235,245,255,.82)'; g.fillRect(m.x0 + fr * m.S, 0, this.W, this.H); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.3;
    for (const b of this.ramas) if (b.x > fr) { const y = m.y0 + b.y * radio(b.x) * m.S; g.beginPath(); g.moveTo(m.x0 + b.x * m.S, y); g.lineTo(m.x0 + (b.x - cos(b.a) * b.l) * m.S, y + sin(b.a) * b.l * m.S * .5); g.stroke(); }
    if (t > .6 && fr > -R) { const x = m.x0 + fr * m.S, gr = g.createRadialGradient(x, m.y0, 0, x, m.y0, m.S * .5); gr.addColorStop(0, 'rgba(200,230,255,.95)'); gr.addColorStop(1, 'rgba(200,230,255,0)'); g.fillStyle = gr; g.fillRect(x - m.S * .5, m.y0 - m.S * .5, m.S, m.S); }
    g.restore();
    // el corte
    const xs = m.x0 + xc * m.S; g.strokeStyle = '#ffd34d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xs - 8, m.y0 - 26); g.lineTo(xs + 4, m.y0 + 26); g.stroke();
    if (t > 2.85) { g.fillStyle = `rgba(230,245,255,${1 - sm(3.6, 5.2, t)})`; for (let i = 0; i < 140; i++) { const a = i * 2.39996, d = (t - 2.85) * m.S * (.5 + (i * 7919 % 100) / 60); g.fillRect(m.x0 + cos(a) * d, m.y0 + sin(a) * d * .8, 2.5, 2.5); } }
    this.rotulo(t < .6 ? 'se parte la cola' : t < 2.85 ? 'la grieta entra en lo estirado y corre sola' : 'toda la tensión, suelta de golpe', this.W / 2, m.y0 + m.S * R * 1.55, 'rgba(230,240,255,.92)'); return pum; }

  // La ventanilla de un coche: vidrio templado, se hace granitos
  coche(t) { this.limpia(); t %= 5; const g = this.g, W = this.W, H = this.H, w = min(W * .7, 420), h = w * .55, x0 = W / 2 - w / 2, y0 = H * .5 - h / 2;
    if (!this.celdas.length) for (let i = 0; i < 18; i++) for (let j = 0; j < 11; j++) this.celdas.push([i / 18 + (random() - .5) * .02, j / 11 + (random() - .5) * .03, random()]);
    g.save(); g.beginPath(); g.moveTo(x0 + w * .22, y0); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y0 + h); g.lineTo(x0, y0 + h); g.closePath(); g.fillStyle = 'rgba(120,160,190,.28)'; g.fill(); g.strokeStyle = '#c9d4da'; g.lineWidth = 6; g.stroke(); g.clip();
    const ox = x0 + w * .7, oy = y0 + h * .6, r = sm(.8, 1.6, t) * w * 1.3; g.strokeStyle = 'rgba(240,250,255,.85)'; g.lineWidth = 1;
    for (const [u, v, z] of this.celdas) { const x = x0 + u * w, y = y0 + v * h; if (Math.hypot(x - ox, y - oy) > r) continue; const caida = sm(2.6 + z * .8, 3.8 + z, t) * h * 1.2; g.strokeRect(x, y + caida, w / 18, h / 11); }
    g.restore(); if (t > .6 && t < 1.2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ox, oy, 5, 0, 7); g.fill(); }
    this.rotulo(t < 2.6 ? 'un golpe en la esquina' : 'granitos, no cuchillos', W / 2, y0 + h + 34, 'rgba(230,240,255,.92)'); }
}
