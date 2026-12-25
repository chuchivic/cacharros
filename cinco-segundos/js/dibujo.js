// Dibujos del informe: minitableros con trozos, gráfica y la imagen para compartir.
import { xy, enlaces, ESTUDIO, num } from './nucleo.js';
import { pintaPieza } from './piezas.js';
const C = { claro: '#eef2e6', oscuro: '#8fae9b', negro: '#14261f', cinta: '#24387a', papel: '#f1f5ec', esmalte: '#a9c2b0', gris: '#5c6f65', ambar: '#ffb52e' };
const centro = (s) => { const [x, y] = xy(s); return [x + 0.5, 7.5 - y]; };
let serie = 0;

/** El contorno a lápiz que rodea un trozo: una línea gruesa con la misma línea, algo más fina, recortada dentro. */
export function trazoSvg(g, k = ++serie) {
  const d = enlaces(g).map(([a, b]) => `M${centro(a)}L${centro(b)}`).join('');
  return `<mask id="t${k}" maskUnits="userSpaceOnUse" x="-1" y="-1" width="10" height="10"><path d="${d}" stroke="#fff" stroke-width="1.02" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#000" stroke-width=".86" stroke-linecap="round" stroke-linejoin="round"/></mask><rect x="-1" y="-1" width="10" height="10" fill="${C.cinta}" mask="url(#t${k})"/>`;
}
export function miniSvg(ronda, dice) {
  let s = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${C.oscuro}"/>`;
  const bien = new Set(ronda.nota.aciertos);
  for (const [q, p] of ronda.verdad) { const [x, y] = centro(q); s += bien.has(q) ? `<use href="#${p}" x="${x - 0.46}" y="${y - 0.46}" width=".92" height=".92"/>` : `<circle cx="${x}" cy="${y}" r=".1" fill="${C.negro}" opacity=".5"/>`; }
  return `<svg viewBox="-.12 -.12 8.24 8.24" role="img" aria-label="${dice}"><rect x="-.1" y="-.1" width="8.2" height="8.2" fill="${C.negro}"/><rect width="8" height="8" fill="${C.claro}"/>${s}${ronda.trozos.map((t) => trazoSvg(t.casillas)).join('')}</svg>`;
}

/** Tú y los del estudio, de la posición real a la barajada. Eje: parte de las piezas acertadas. `W` es el ancho en píxeles, para que la letra no encoja. */
export function graficaSvg(r, W) {
  const L = W < 320 ? 13 : W < 480 ? 15 : 18, x0 = L * 8.85, x1 = W - L * 8.3, H = Math.min(360, W * 0.85), y = (v) => H - 14 - v * (H - 54), azar = (ESTUDIO.azar.de + ESTUDIO.azar.a) / 2 / 25, E = ESTUDIO, pc = (v) => `${Math.round(v * 100)} %`;
  // Las etiquetas de un mismo lado no se pisan: se separan lo justo y conservan el orden
  const separa = (l) => { l.sort((a, b) => a.y - b.y); for (let v = 0; v < 60; v++) for (let k = 1; k < l.length; k++) { const f = (l[k - 1].alto + l[k].alto) / 2 - (l[k].y - l[k - 1].y); if (f > 0) { l[k - 1].y -= f / 2; l[k].y += f / 2; } } const u = l.at(-1), baja = Math.max(0, u.y + u.alto / 2 - H); l.forEach((e) => { e.y -= baja; }); return l; };
  const eti = (l, x, ancla) => separa(l).map((e) => e.t.map((t, k) => `<text x="${x}" y="${e.y + L * 0.32 + (k - (e.t.length - 1) / 2) * L * 1.15}" text-anchor="${ancla}" font-size="${e.tu ? L + 3 : L}" font-weight="${e.tu ? 700 : 400}">${t}</text>`).join('')).join('');
  const linea = (a, b, c, g, extra = '') => `<path d="M${x0} ${y(a)}L${x1} ${y(b)}" stroke="${c}" stroke-width="${g}" ${extra}/>`, uno = L * 1.35;
  return `<svg viewBox="0 0 ${W} ${H + 4}" role="img" aria-label="Con posiciones reales, maestros ${E.maestros.dice}, principiantes ${pc(E.principiantes.real)}, tú ${pc(r.real.parte)}. Al azar, los del estudio ${E.azar.dice} y tú ${num(r.azar.piezas)}, un ${pc(r.azar.parte)}.">
<text x="${x0 + L * 1.7}" y="${L}" text-anchor="end" font-size="${L}" font-weight="700">De partida</text><text x="${x1 - L * 1.7}" y="${L}" text-anchor="start" font-size="${L}" font-weight="700">Al azar</text>
<path d="M${x0} ${y(1)}V${y(0)}M${x1} ${y(1)}V${y(0)}" stroke="${C.gris}" stroke-width="1"/>
${linea(E.maestros.real, azar, C.gris, 2)}${linea(E.principiantes.real, azar, C.gris, 2, 'stroke-dasharray="7 5"')}
<path d="M${x1} ${y(E.azar.a / 25)}V${y(E.azar.de / 25)}" stroke="${C.gris}" stroke-width="10"/><circle cx="${x0}" cy="${y(E.maestros.real)}" r="5" fill="${C.gris}"/><circle cx="${x0}" cy="${y(E.principiantes.real)}" r="5" fill="${C.papel}" stroke="${C.gris}" stroke-width="2"/>
${linea(r.real.parte, r.azar.parte, C.papel, 8)}${linea(r.real.parte, r.azar.parte, C.cinta, 4)}<circle cx="${x0}" cy="${y(r.real.parte)}" r="7" fill="${C.cinta}" stroke="${C.papel}" stroke-width="2"/><circle cx="${x1}" cy="${y(r.azar.parte)}" r="7" fill="${C.cinta}" stroke="${C.papel}" stroke-width="2"/>
${eti([{ y: y(E.maestros.real), alto: uno, t: [`Maestros ${E.maestros.dice}`] }, { y: y(E.principiantes.real), alto: uno, t: [`Novatos ${pc(E.principiantes.real)}`] }, { y: y(r.real.parte), alto: uno * 1.15, tu: 1, t: [`Tú ${pc(r.real.parte)}`] }], x0 - 13, 'end')}
${eti([{ y: y(azar), alto: uno * 1.9, t: ['Todos ellos', E.azar.dice] }, { y: y(r.azar.parte), alto: uno * 1.15, tu: 1, t: [`Tú ${pc(r.azar.parte)}`] }], x1 + 13, 'start')}</svg>`;
}

/** La imagen: 1080 × 1350, dibujada aquí mismo. */
export async function imagen(rondas, r) {
  await Promise.all(['500 80px Jost', '400 30px "Courier Prime"', '700 30px "Courier Prime"'].map((f) => document.fonts.load(f)));
  const l = document.createElement('canvas'), W = l.width = 1080, H = l.height = 1350, g = l.getContext('2d'), T = (t, x, y, f, c = C.negro, a = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y); };
  g.fillStyle = C.esmalte; g.fillRect(0, 0, W, H); g.fillStyle = C.papel; g.fillRect(40, 40, W - 80, H - 80);
  for (let k = 0; k <= 125; k++) { g.fillStyle = k % 5 ? '#2f8f6418' : '#2f8f6433'; if (k <= 100) g.fillRect(40 + k * 10, 40, 1, H - 80); g.fillRect(40, 40 + k * 10.16, W - 80, 1); }
  g.letterSpacing = '-4px'; T('Cinco segundos', 84, 176, '500 118px Jost'); g.letterSpacing = '0px';
  T('Es lo que tuve para memorizar cada tablero.', 90, 236, '400 34px "Courier Prime"', C.cinta);
  const lado = 432, mini = (ronda, X, Y) => {
    const c = lado / 8; g.fillStyle = C.negro; g.fillRect(X - 8, Y - 8, lado + 16, lado + 16);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? C.oscuro : C.claro; g.fillRect(X + x * c, Y + y * c, c, c); }
    const bien = new Set(ronda.nota.aciertos);
    for (const [q, p] of ronda.verdad) { const [x, y] = centro(q); if (bien.has(q)) pintaPieza(g, p, X + (x - 0.46) * c, Y + (y - 0.46) * c, c * 0.92); else { g.globalAlpha = 0.5; g.fillStyle = C.negro; g.beginPath(); g.arc(X + x * c, Y + y * c, c * 0.1, 0, 7); g.fill(); g.globalAlpha = 1; } }
    for (const t of ronda.trozos) { const o = document.createElement('canvas'); o.width = o.height = lado + 100; const q = o.getContext('2d'); q.translate(50, 50); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = C.cinta; const via = () => { q.beginPath(); for (const [a, b] of enlaces(t.casillas)) { const [x, y] = centro(a), [u, v] = centro(b); q.moveTo(x * c, y * c); q.lineTo(u * c, v * c); } q.stroke(); }; q.lineWidth = c * 1.02; via(); q.globalCompositeOperation = 'destination-out'; q.lineWidth = c * 0.86; via(); g.drawImage(o, X - 50, Y - 50); }
  };
  const mejor = (tipo) => rondas.filter((x) => x.tipo === tipo).sort((a, b) => b.nota.aciertos.length - a.nota.aciertos.length)[0];
  [['real', 'De una partida', r.real], ['azar', 'Al azar', r.azar]].forEach(([tipo, dice, v], k) => {
    const X = 92 + k * 464; mini(mejor(tipo), X, 318);
    g.letterSpacing = '-8px'; T(num(v.piezas), X - 8, 990, '500 230px Jost', k ? C.gris : C.cinta); g.letterSpacing = '0px';
    T(dice, X, 1048, '700 38px "Courier Prime"'); T(`de ${num(v.total)} piezas`, X, 1094, '400 32px "Courier Prime"');
  });
  T(r.efecto === 'si' ? 'La misma memoria, sin nada que reconocer.' : 'Con tan pocas rondas pesa mucho la suerte.', 90, 1184, '700 36px "Courier Prime"', C.cinta);
  T('Hazlo tú: chuchivic.github.io/cacharros/cinco-segundos', 90, 1244, '400 27px "Courier Prime"');
  return new Promise((f) => l.toBlob(f, 'image/png'));
}
