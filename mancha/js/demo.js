// La regla en tres jugadas, sobre una tela de 4×4 pintada con las mismas gotas del juego. Se puede saltar en cualquier momento.
// Colores: 0 amarillo, 1 rojo, 2 azul, 3 naranja, 4 verde, 5 violeta.
const TELA = [0, 3, 3, 4,
              3, 3, 5, 5,
              4, 5, 5, 2,
              4, 4, 2, 2];
// Cada paso: la suma que se enseña, lo que se dice, el color de la mancha y las casillas que ya son suyas
const PASOS = [
  { suma: [0], dice: 'Tu mancha empieza arriba a la izquierda. Es amarilla.', color: 0, mia: [0] },
  { suma: [0, 1, 3], dice: 'Aprietas el rojo. Con el amarillo de antes, naranja: te comes los naranjas que tocas.', color: 3, mia: [0, 1, 2, 4, 5] },
  { suma: [1, 2, 5], dice: 'Aprietas el azul. Con el rojo de antes, violeta. El amarillo ya no cuenta.', color: 5, mia: [0, 1, 2, 4, 5, 6, 7, 9, 10] },
  { suma: [], dice: 'Cubre toda la tela antes de quedarte sin pintura.', color: 5, mia: [0, 1, 2, 4, 5, 6, 7, 9, 10] }
];
export function demo({ gotas, suena, alCerrar }) {
  if (document.querySelector('#demo')) return;
  const d = document.createElement('dialog'); d.id = 'demo'; d.setAttribute('aria-label', 'Cómo se juega');
  d.innerHTML = `<div class="tela" aria-hidden="true">${TELA.map(c => `<span><img alt="" src="${gotas[c]}"></span>`).join('')}</div><div class="suma" aria-hidden="true"></div><p aria-live="polite"></p><button type="button" autofocus>Saltar</button>`;
  const celdas = [...d.querySelectorAll('.tela span')], suma = d.querySelector('.suma'), p = d.querySelector('p'), b = d.querySelector('button');
  const gota = c => `<img class="cae" alt="" src="${gotas[c]}">`;
  let paso = 0, reloj = 0, antes = [];
  const pinta = () => {
    const q = PASOS[paso], [x, y, z] = q.suma;
    suma.innerHTML = q.suma.length === 3 ? `${gota(x)}+${gota(y)}=${gota(z)}` : q.suma.length ? gota(x) : '';
    p.textContent = q.dice;
    celdas.forEach((s, i) => { const mia = q.mia.includes(i), im = s.firstChild; s.classList.toggle('mia', mia); if (mia) im.src = gotas[q.color]; else im.src = gotas[TELA[i]];
      s.classList.remove('come'); if (mia && !antes.includes(i) && paso) { void s.offsetWidth; s.classList.add('come'); } });
    if (paso && q.mia.length > antes.length && navigator.userActivation?.hasBeenActive) suena.pasta(q.mia.length - antes.length, true);
    antes = q.mia;
    if (paso === PASOS.length - 1) b.textContent = 'A pintar'; else reloj = setTimeout(() => { paso++; pinta(); }, paso ? 3600 : 2200);
  };
  // Tocar fuera del botón adelanta un paso
  d.onclick = ev => { if (ev.target === b) return d.close(); if (paso < PASOS.length - 1) { clearTimeout(reloj); paso++; pinta(); } };
  d.onclose = () => { clearTimeout(reloj); d.remove(); alCerrar(); };
  document.body.append(d); d.showModal(); pinta();
}
