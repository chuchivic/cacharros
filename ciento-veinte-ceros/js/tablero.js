// El diagrama impreso: casillas negras rayadas con buril, doble filete y piezas de imprenta. El mismo dibujo sirve para la página y para la lámina.
import { PIEZAS } from './piezas.js';
import { jugadas, uci } from './partidas.js';
const T = '#110e0d', P = '#f3ecdc', R = '#c21a13', C = 40, M = 12, LADO = 8 * C + 2 * M;
const NOMBRE = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' }, cas = (c, f) => 'abcdefgh'[c] + (8 - f), xy = (n) => [n.charCodeAt(0) - 97, 8 - +n[1]];
const rayas = (() => { let d = ''; for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) if ((f + c) % 2) for (let k = 3.2; k < 2 * C; k += 4.45) { const a = Math.min(k, C), b = Math.max(0, k - C); d += `M${(c * C + b).toFixed(1)} ${(f * C + a).toFixed(1)}L${(c * C + a).toFixed(1)} ${(f * C + b).toFixed(1)}`; } return d; })();
const pieza = (p, c, f) => `<g data-c="${cas(c, f)}" transform="translate(${c * C} ${f * C})">${PIEZAS[p.color + p.type]}</g>`;
/** Un trazo de pluma de casilla a casilla, algo curvo. */
const trazo = (m, i, mia) => { const [a, b] = xy(m.from), [c, d] = xy(m.to), x = a * C + C / 2, y = b * C + C / 2, u = c * C + C / 2, v = d * C + C / 2, k = ((i % 3) - 1) * 0.09 + 0.05; return `<path class="${mia ? 'mia' : ''}" pathLength="1" d="M${x} ${y}Q${(x + u) / 2 - (v - y) * k} ${(y + v) / 2 + (u - x) * k} ${u} ${v}" fill="none" stroke="${mia ? R : T}" stroke-width="${mia ? 4 : 1.7}" stroke-linecap="round"/>`; };
export function dibujo(chess, { ultima, tam = 0 } = {}) {
  const b = chess.board(), marca = ultima ? [ultima.from, ultima.to].map((n) => { const [c, f] = xy(n); return `<rect x="${c * C + 1.5}" y="${f * C + 1.5}" width="${C - 3}" height="${C - 3}" fill="none" stroke="${R}" stroke-width="2"/>`; }).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LADO} ${LADO}"${tam ? ` width="${tam}" height="${tam}"` : ''} aria-hidden="true"><rect width="${LADO}" height="${LADO}" fill="${P}"/><rect x="1" y="1" width="${LADO - 2}" height="${LADO - 2}" fill="none" stroke="${T}" stroke-width="2"/><rect x="${M - 3.5}" y="${M - 3.5}" width="${8 * C + 7}" height="${8 * C + 7}" fill="none" stroke="${T}" stroke-width=".9"/><g transform="translate(${M} ${M})"><path d="${rayas}" stroke="${T}" stroke-width="1.05" fill="none"/>${marca}<g class="trazos"></g><g class="piezas">${b.flatMap((r, f) => r.map((p, c) => (p ? pieza(p, c, f) : ''))).join('')}</g></g></svg>`;
}

/** Tablero jugable: tocar pieza y casilla, arrastrar, o flechas e Intro. */
export function crearTablero(el, alMover) {
  const papel = el.querySelector('.papel'), red = el.querySelector('.casillas'), B = {}; let j, legales = [], sel = null, viva = false, foco = 'e2', arr = null;
  for (let f = 0; f < 8; f++) for (let c = 0; c < 8; c++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = cas(c, f); b.tabIndex = -1; red.append(b); B[b.dataset.c] = b; }
  const destinos = (c) => legales.filter((m) => m.from === c);
  function marca() { for (const [n, b] of Object.entries(B)) { const p = j.get(n), va = sel && destinos(sel).some((m) => m.to === n); b.className = (n === sel ? 'sel ' : '') + (va ? (p ? 'toma' : 'va') : '') + (viva && destinos(n).length ? ' mueve' : ''); b.tabIndex = n === foco ? 0 : -1; b.setAttribute('aria-label', n + (p ? `, ${NOMBRE[p.type]} ${p.color === 'w' ? 'blanc' : 'negr'}${'qnprkb'.includes(p.type) && p.type !== 'q' && p.type !== 'r' ? 'o' : 'a'}` : ', vacía') + (va ? ', puedes mover aquí' : '')); if (n === sel) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); } }
  function elige(n) { if (!viva) return; const m = sel && destinos(sel).find((x) => x.to === n); if (m) { sel = null; alMover(m); return; } sel = destinos(n).length && sel !== n ? n : null; marca(); }
  const bajo = (e) => { const r = red.getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / r.width * 8), f = Math.floor((e.clientY - r.top) / r.height * 8); return c >= 0 && c < 8 && f >= 0 && f < 8 ? cas(c, f) : null; };
  red.addEventListener('pointerdown', (e) => { if (!viva || e.button) return; const n = bajo(e); if (!n) return; e.preventDefault(); foco = n; B[n].focus({ preventScroll: true, focusVisible: false }); const m = sel && destinos(sel).some((x) => x.to === n); arr = { n, x: e.clientX, y: e.clientY, va: false, ya: sel === n, toca: m || !destinos(n).length }; if (!arr.toca) { sel = n; marca(); } red.setPointerCapture(e.pointerId); });
  red.addEventListener('pointermove', (e) => { if (!arr || arr.toca) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (!arr.va && Math.hypot(dx, dy) < 6) return; arr.va = true; const g = papel.querySelector(`[data-c="${arr.n}"]`), k = LADO / papel.getBoundingClientRect().width, [c, f] = xy(arr.n); g.parentNode.append(g); g.setAttribute('transform', `translate(${c * C + dx * k} ${f * C + dy * k})`); });
  const suelta = (e) => { if (!arr) return; const a = arr; arr = null; const n = e.type === 'pointerup' ? bajo(e) : null; if (a.va) { const m = n && destinos(a.n).find((x) => x.to === n); if (m) { sel = null; alMover(m); } else pinta(); } else if (a.toca) { if (n) elige(n); } else if (a.ya) { sel = null; marca(); } };
  red.addEventListener('pointerup', suelta); red.addEventListener('pointercancel', suelta);
  red.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const [c, f] = xy(foco); foco = cas(Math.min(7, Math.max(0, c + d[0])), Math.min(7, Math.max(0, f + d[1]))); marca(); B[foco].focus({ preventScroll: true }); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elige(foco); } else if (e.key === 'Escape') { sel = null; marca(); } });
  let ult = null; const pinta = () => { papel.innerHTML = dibujo(j, { ultima: ult }); marca(); };
  return {
    pon(chess, ultima, activa) { j = chess; ult = ultima; viva = activa; legales = activa ? jugadas(chess) : []; sel = null; red.inert = !activa; pinta(); },
    /** Todas las que se podían hacer, como trazos sobre el diagrama. */
    alternativas(lista, mia) { const g = papel.querySelector('.trazos'); g.innerHTML = lista.filter((m) => uci(m) !== uci(mia)).map((m, i) => trazo(m, i)).join('') + trazo(mia, 0, true); },
  };
}
