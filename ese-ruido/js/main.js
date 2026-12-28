import { svg, texto, cara, cama, gato, linterna, ondas, cocina, casa } from './dibujos.js?v=1';
import * as S from './sonido.js?v=1';
const $ = s => document.querySelector(s), escena = $('#escena'), hoja = $('#hoja');
let paso = 0, limpia = [], volumen = 0;
const alToc = new Set();
// Cosas que duran lo que dura el paso
const luego = (f, ms) => { const t = setTimeout(f, ms); limpia.push(() => clearTimeout(t)); return t; };
const ops = (lista, clase = '') => `<div class="ops ${clase}">${lista.map(([id, t]) => `<button class="op" type="button" data-id="${id}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const alElegir = f => hoja.querySelectorAll('.op').forEach(b => b.onclick = () => { marca(b); f(b.dataset.id, b); });
const marca = b => hoja.querySelectorAll('.op').forEach(o => o.setAttribute('aria-pressed', o === b));
const di = t => { $('.dice').innerHTML = t; };
const boton = (g, f) => { g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.addEventListener('click', f); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); };

// ── El ruido: suena a su aire mientras no se descubra qué es ──
(function suena() {
  const golpe = () => { S.toc(volumen); escena.querySelectorAll('.suena, .cuarto').forEach(g => { g.classList.remove('toc'); g.getBoundingClientRect(); g.classList.add('toc'); }); alToc.forEach(f => f()); };
  setTimeout(() => { if (volumen && !document.hidden) { golpe(); if (Math.random() < .4) setTimeout(() => volumen && golpe(), 420); } suena(); }, 2100 + Math.random() * 900);
})();

const NOCHE = ['#171c4d', '#f4efff'], pasos = [];
const pon = (cielo, vol, titulo, monta) => pasos.push({ cielo, vol, titulo, monta });

// 0 · La casa
pon(NOCHE, 1, 'Las tres de la mañana', () => {
  escena.innerHTML = svg(casa({ luz: ['dorm'] }), 'Una casa a oscuras, abierta por la mitad. Alguien está despierto en la cama y algo suena en la planta baja.');
  hoja.insertAdjacentHTML('beforeend', '<p>Algo suena en casa. Vas a averiguar qué es, y de paso entenderás el pragmatismo, la idea del filósofo Charles S. Peirce.</p>');
});

// 1 · La idea, en una frase
pon(['#1c2159', '#f4efff'], 0, 'Una idea significa lo que notarías si fuera cierta', () => {
  const cuarto = `<rect x="20" y="60" width="360" height="280" rx="4" fill="#4d57a6"/><rect x="20" y="290" width="360" height="50" fill="#343b80"/><rect x="225" y="222" width="126" height="10" rx="3" fill="#b5694a"/><path d="M240 232v72M336 232v72" stroke="#8b4a3c" stroke-width="8"/><g class="vaso"><path d="M276 192h26l-4 30h-18z" fill="#cfe9ff" opacity=".9"/></g><g id="efectos"></g>`;
  escena.innerHTML = svg(cuarto, 'Una habitación con una mesa y un vaso');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite">Prueba con dos ideas. Elige una y mira qué cambia en la habitación.</p>' + ops([['gato', 'Hay un gato'], ['fantasma', 'Hay un fantasma que nunca se nota']]));
  alElegir(id => { const g = $('#efectos'), vaso = $('.vaso');
    if (id === 'gato') { vaso.setAttribute('transform', 'translate(98 508) rotate(-90)');
      const huella = (x, y, i) => `<g class="sale" style="animation-delay:${i * .12}s" fill="#ffc759"><ellipse cx="${x}" cy="${y}" rx="6" ry="4.500"/><circle cx="${x - 6}" cy="${y - 7}" r="2.300"/><circle cx="${x}" cy="${y - 9}" r="2.300"/><circle cx="${x + 6}" cy="${y - 7}" r="2.300"/></g>`;
      g.innerHTML = [[60, 326], [92, 312], [126, 326], [160, 312], [194, 326]].map(([x, y], i) => huella(x, y, i)).join('') + `<ellipse class="sale" style="animation-delay:.5s" cx="318" cy="324" rx="34" ry="7" fill="#cfe9ff" opacity=".7"/><g class="sale" style="animation-delay:.8s">${texto(110, 150, '«miau»', 34, 'fill="#ffc759" style="fill:#ffc759"')}</g>`;
      di('Huellas, un vaso en el suelo, un maullido. Decir «hay un gato» es esperar cosas así.');
    } else { vaso.removeAttribute('transform');
      g.innerHTML = [[110, 140], [128, 316], [318, 270]].map(([x, y], i) => `<g class="sale" style="animation-delay:${i * .2}s"><ellipse cx="${x}" cy="${y}" rx="52" ry="21" fill="#1c2159" stroke="#f4efff" stroke-width="2.500" stroke-dasharray="7 7"/>${texto(x, y + 6, 'nada', 19)}</g>`).join('');
      di('Con fantasma o sin él, la habitación es la misma. La frase suena a algo, pero no dice nada.'); } });
});

// 2 · De la duda a la creencia
pon(['#221f5e', '#f4efff'], 0, 'Dudar es perder un hábito', () => {
  const N = [['Hábito', 200, 72, cara(0, 2, 1.25, 'cerrados') + texto(28, -20, 'z', 20)], ['Sorpresa', 326, 192, texto(0, 7, '¡toc!', 24, 'style="fill:#ff7d68" font-weight="700"')], ['Duda', 200, 312, cara(0, 5, 1.2) + texto(29, -13, '?', 28, 'style="fill:#ff7d68" font-weight="700"')], ['Investigar', 74, 192, linterna(-19, 5, .58, -18)]];
  const D = ['Crees que en casa está todo en orden, y por eso duermes. Una creencia es eso: un hábito, una manera de actuar.', 'Pasa algo que no esperabas.', 'Ya no sabes qué hacer. La duda incomoda, y no se elige: te la trae el ruido.', 'Buscas hasta dejar de dudar. Ese es todo el trabajo de pensar.', 'Vuelves a dormir, pero con un hábito nuevo: la próxima vez sabrás qué hacer. Hasta la siguiente sorpresa.'];
  escena.innerHTML = svg(`<ellipse cx="200" cy="192" rx="126" ry="120" fill="none" stroke="#f4efff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>${N.map(([n, x, y, d], i) => `<circle cx="${x}" cy="${y}" r="43" fill="#221f5e"/><g class="nodo" data-i="${i}" aria-label="${n}"><g transform="translate(${x} ${y})"><circle class="aro" r="42"/>${d}</g>${texto(x, y + 64, n, 19, 'stroke="#221f5e" stroke-width="9" paint-order="stroke"')}</g>`).join('')}`, 'Un ciclo: hábito, sorpresa, duda, investigar y vuelta al hábito');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite"></p>');
  let i = 0, vueltas = 0, reloj;
  const va = n => { i = n; escena.querySelectorAll('.nodo').forEach((g, k) => g.classList.toggle('on', k === n)); di(D[n === 0 && vueltas ? 4 : n]); if (n === 1) S.toc(1); };
  const sigue = () => { reloj = luego(() => { if (i === 3) vueltas++; va((i + 1) % 4); if (vueltas < 1 || i) sigue(); }, 4600); };
  escena.querySelectorAll('.nodo').forEach(g => boton(g, () => { clearTimeout(reloj); const n = +g.dataset.i; if (n === 0 && i === 3) vueltas++; va(n); }));
  va(0); sigue();
});

// 3 · Qué quiere decir «duro»
pon(['#2a2263', '#f4efff'], 0, '¿Qué quiere decir «duro»?', () => {
  const O = {
    jabon: ['<rect x="80" y="170" width="240" height="150" rx="46" fill="#f3a9c0"/><rect x="104" y="192" width="192" height="106" rx="32" fill="none" stroke="#e08aa6" stroke-width="5"/>', 'El jabón se raya enseguida: blando.', 700],
    madera: ['<rect x="60" y="178" width="280" height="134" rx="8" fill="#b9764a"/><path d="M60 214c90-14 130 16 280 0M60 252c70 14 170-18 280 2M60 286c110-10 150 12 280-2" fill="none" stroke="#965a34" stroke-width="3"/>', 'La madera se raya, pero menos: es más dura que el jabón.', 1300],
    diamante: ['<path d="M130 160h140l54 58-124 112L76 218z" fill="#a9ecff"/><path d="M76 218h248M130 160l30 58 40 112 40-112 30-58M160 218l40-58 40 58" fill="none" stroke="#5cbfe0" stroke-width="3.500" stroke-linejoin="round"/>', 'El diamante no se deja rayar. Eso es lo que quiere decir «duro», y nada más.', 3600] };
  escena.innerHTML = svg(`<defs><clipPath id="lleno"><rect x="90" y="40" width="0" height="100"/></clipPath></defs>
    <text x="200" y="118" font-size="84" font-weight="700" text-anchor="middle" style="fill:none;stroke:#f4efff;stroke-width:2">duro</text><g clip-path="url(#lleno)"><text x="200" y="118" font-size="84" font-weight="700" text-anchor="middle" style="fill:#ffc759">duro</text></g>
    <g class="raya"><rect x="0" y="140" width="400" height="230" fill="transparent"/><g id="cosa"></g><g id="marcas" fill="none" stroke-linecap="round" stroke-linejoin="round"></g><g id="llave" aria-label="Rayar con la llave"><circle r="34" fill="transparent"/><g transform="rotate(38)"><path d="M0 0h58" stroke="#e7e9f8" stroke-width="9" stroke-linecap="round"/><path d="M8 4v13M20 4v9" stroke="#e7e9f8" stroke-width="7"/><circle class="aro" cx="76" cy="0" r="18" fill="none" stroke="#e7e9f8" stroke-width="9"/></g></g></g>`, 'Una llave y un objeto que se puede rayar');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite">Coge la llave y raya cada cosa. Peirce puso este mismo ejemplo.</p>' + ops([['jabon', 'Jabón'], ['madera', 'Madera'], ['diamante', 'Diamante']], 'tres'));
  const dib = $('#escena svg'), zona = $('.raya'), llave = $('#llave'), marcas = $('#marcas'), probadas = new Set();
  let cual, largo, ant = null, trazo, forma;
  const mueve = (x, y) => llave.setAttribute('transform', `translate(${x} ${y})`);
  const coge = id => { cual = id; largo = 0; $('#cosa').innerHTML = O[id][0]; marcas.innerHTML = ''; forma = $('#cosa').firstElementChild; mueve(290, 290); };
  const punto = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(dib.getScreenCTM().inverse());
  const dentro = p => forma.isPointInFill(Object.assign(dib.createSVGPoint(), { x: p.x, y: p.y }));
  const linea = (d, color, w) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('stroke', color); p.setAttribute('stroke-width', w); marcas.append(p); return p; };
  const raya = p => { mueve(p.x, p.y); if (!dentro(p)) { ant = trazo = null; return; }
    if (ant) { const l = Math.hypot(p.x - ant.x, p.y - ant.y); if (l < 2) return; largo += l; S.araña(Math.min(.3, l * .025), O[cual][2]);
      if (cual === 'diamante') { const a = Math.random() * 6.3, s = linea(`M${p.x} ${p.y}l${Math.cos(a) * 15} ${Math.sin(a) * 15}`, '#fff6d0', 2.5); setTimeout(() => s.remove(), 170); }
      else { trazo ??= linea(`M${ant.x} ${ant.y}`, cual === 'jabon' ? '#b9567a' : '#6d3d1f', cual === 'jabon' ? 9 : 3); trazo.setAttribute('d', trazo.getAttribute('d') + `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`); }
      if (largo > 170 && !probadas.has(cual)) { probadas.add(cual); $('#lleno rect').setAttribute('width', 220 * probadas.size / 3); }
      if (largo > 170) { const falta = 3 - probadas.size; di(O[cual][1] + (falta && cual !== 'diamante' ? ' Prueba otra cosa.' : falta ? ' Compáralo con lo demás.' : ' La palabra se ha llenado con lo que has comprobado.')); } }
    ant = p; };
  zona.addEventListener('pointerdown', e => { zona.setPointerCapture(e.pointerId); ant = trazo = null; raya(punto(e)); });
  zona.addEventListener('pointermove', e => { if (zona.hasPointerCapture(e.pointerId)) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) raya(punto(x)); });
  // Con el teclado, la llave raya sola
  llave.setAttribute('role', 'button'); llave.setAttribute('tabindex', '0');
  llave.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); ant = trazo = null; for (let i = 0; i <= 26; i++) luego(() => raya({ x: 150 + i * 4, y: 235 + Math.sin(i * 1.3) * 24 }), i * 22); });
  alElegir(coge); marca($('.op')); coge('jabon');
});

// 4 · Cuatro maneras de quedarse tranquilo
pon(['#33266b', '#f4efff'], .5, 'Cuatro maneras de quitarse una duda', () => {
  const M = {
    terco: ['No es nada', 'y punto', 'Te aferras a lo tuyo. Aguanta hasta que alguien igual de seguro te dice lo contrario.', '<g class="sale"><rect x="52" y="262" width="76" height="30" rx="14" fill="#f4efff"/></g>'],
    manda: ['Es el viento:', 'lo dice el jefe', 'Crees lo que te mandan. Aguanta hasta que ves que en otras casas mandan creer otra cosa.', `<g class="sale"><g transform="translate(338 176)">${cara(0, 0, 1.3)}<path d="M-25-12q25-20 50 0l-4-20h-42z" fill="#a8301f"/><path d="M-30-10h60" stroke="#ffc759" stroke-width="5"/></g></g>`],
    gusto: ['Las casas viejas', 'crujen', 'Suena razonable, y no miras. Pero a cada cual le suena razonable una cosa distinta.', ''],
    mira: ['¿Qué es?', 'Voy a mirar', 'Dejas que decida el ruido, no tú. Es la única de las cuatro que se corrige sola cuando se equivoca.', linterna(168, 300, 1.15, 4)] };
  escena.innerHTML = svg(`<rect x="0" y="352" width="400" height="6" fill="#f4efff" opacity=".5"/>${cama(24, 352, 1.65)}${ondas(320, 298, 1.05)}<g id="extra"></g><g id="globo"></g>`, 'Alguien en la cama oye un ruido y tiene una idea en un globo de pensamiento');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite">El ruido sigue. ¿Qué haces?</p>' + ops([['terco', 'Aferrarme a lo mío'], ['manda', 'Creer al que manda'], ['gusto', 'Lo que me suena bien'], ['mira', 'Investigar']]));
  let vivo = null, cuenta = 0;
  const oye = () => { if (!vivo || vivo === 'mira' || ++cuenta < 2) return; vivo = null; $('#globo').classList.add('rota'); S.rompe(); };
  alToc.add(oye); limpia.push(() => alToc.delete(oye));
  alElegir(id => { const [a, b, frase, extra] = M[id], g = $('#globo'); vivo = id; cuenta = 0; g.classList.remove('rota');
    const f = `<path d="M70 28h200a42 42 0 0 1 42 42v36a42 42 0 0 1-42 42H70a42 42 0 0 1-42-42V70a42 42 0 0 1 42-42z" fill="#ffc759"/><g style="color:#231b4a">${texto(170, 82, a, 25, 'font-weight="700"')}${texto(170, 114, b, 25, 'font-weight="700"')}</g>`;
    g.innerHTML = `<defs><clipPath id="ca"><path d="M0 0h176l-18 40 26 34-24 38 14 60H0z"/></clipPath><clipPath id="cb"><path d="M400 0H176l-18 40 26 34-24 38 14 60h226z"/></clipPath></defs><circle cx="86" cy="172" r="9" fill="#ffc759"/><circle cx="78" cy="200" r="6" fill="#ffc759"/><g class="sale"><g class="mitad a"><g clip-path="url(#ca)">${f}</g></g><g class="mitad b"><g clip-path="url(#cb)">${f}</g></g><g class="entero">${f}</g></g>`;
    $('#extra').innerHTML = extra; di(frase); });
});

// 5 · Investigar: suponer, prever, comprobar
let resuelto = false;
pon(['#3d2a72', '#f4efff'], 1, 'Averigua qué suena', () => {
  const H = {
    gato: ['salon', 'Quizá sea el gato.', 'Si es él, no estará en el sofá.', 'Está dormido en el sofá, y sigue sonando. No es él.'],
    ventana: ['ventana', 'Quizá la ventana dé golpes.', 'Si es ella, estará abierta.', 'Está bien cerrada, y sigue sonando. No es ella.'],
    fantasma: ['desvan', 'Quizá sea un fantasma que nunca se nota.', 'Si es él… no notarías nada distinto.', 'No hay nada que ir a mirar. Así no se puede investigar.'],
    grifo: ['cocina', 'Quizá gotee el grifo.', 'Si es él, al cerrarlo se callará.', 'Lo cierras. Silencio.'] };
  let hechas = resuelto ? ['gato', 'ventana', 'fantasma', 'grifo'] : [], abiertas = ['dorm'];
  const pinta = () => { escena.innerHTML = svg(casa({ luz: abiertas, ojos: resuelto ? 'cerrados' : 'abiertos', grifo: resuelto ? 'cerrado' : 'gotea', ruido: !resuelto }), 'La casa a oscuras; cada habitación se ilumina cuando vas a mirar'); };
  const enciende = id => { abiertas.push(id); $(`.cuarto[data-c=${id}]`).classList.add('luz'); };
  hoja.insertAdjacentHTML('beforeend', '<div id="caso"></div>'); const caso = $('#caso');
  const elige = antes => { caso.innerHTML = `<p style="margin-bottom:10px">${antes}</p>` + ops([['gato', 'El gato'], ['ventana', 'La ventana'], ['fantasma', 'Un fantasma'], ['grifo', 'El grifo']]);
    hoja.querySelectorAll('.op').forEach(b => { b.disabled = hechas.includes(b.dataset.id); }); alElegir(prueba); };
  const fin = () => { volumen = 0; caso.innerHTML = `<ol class="fases" aria-live="polite"><li><b>Supones<small>abducción</small></b><span>${H.grifo[1]}</span></li><li><b>Prevés<small>deducción</small></b><span>${H.grifo[2]}</span></li><li><b>Compruebas<small>inducción</small></b><span>${H.grifo[3]}</span></li></ol><p style="margin-top:8px">Así investiga cualquiera, también la ciencia.</p>`; };
  const prueba = id => { const [cuarto, a, b, c] = H[id];
    caso.innerHTML = `<ol class="fases" aria-live="polite"><li><b>Supones</b><span>${a}</span></li></ol><div class="ops una"><button class="op" type="button" style="text-align:center" hidden></button></div>`;
    const l = $('.fases'), ve = $('.ops .op');
    luego(() => { l.insertAdjacentHTML('beforeend', `<li><b>Prevés</b><span>${b}</span></li>`); ve.textContent = id === 'grifo' ? 'Cerrar el grifo' : 'Ir a mirar'; ve.hidden = false; }, 1100);
    ve.onclick = () => { enciende(cuarto); hechas.push(id);
      if (id === 'grifo') { resuelto = true; volumen = 0; luego(() => { pinta(); S.acierto(); fin(); }, 700); ve.hidden = true; return; }
      l.insertAdjacentHTML('beforeend', `<li><b>Compruebas</b><span>${c}</span></li>`); ve.textContent = 'Probar otra idea'; ve.onclick = () => elige('Descartar también es avanzar. ¿Qué más puede ser?'); }; };
  if (resuelto) { abiertas = ['dorm', 'cocina']; pinta(); fin(); } else { pinta(); elige('¿Qué crees que es?'); }
});

// 6 · La verdad
pon(['#5a3079', '#fff4ec'], 0, 'La verdad queda al final del camino', () => {
  let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647;
  const K = 9, lineas = Array.from({ length: 12 }, (_, i) => { const lado = (i - 5.5) / 5.5; return Array.from({ length: K + 1 }, (_, k) => { const q = 1 - k / K; return [24 + k * 34, 196 + (lado * 120 + (az() - .5) * 190 * (k ? 1 : .2)) * q ** 1.15 + (az() - .5) * 5]; }); });
  const curva = p => p.slice(1).reduce((d, [x, y], i) => { const [a, b] = p[i], m = (a + x) / 2; return d + `C${m} ${b} ${m} ${y} ${x} ${y}`; }, `M${p[0]}`);
  const alto = (p, x) => { const k = Math.min(K - 1, Math.max(0, Math.floor((x - 24) / 34))), u = Math.min(1, (x - 24 - k * 34) / 34); let a = 0, b = 1; for (let n = 0; n < 14; n++) { const t = (a + b) / 2, X = 1.5 * t * (1 - t) ** 2 + 1.5 * t * t * (1 - t) + t ** 3; X < u ? a = t : b = t; } return p[k][1] + (p[k + 1][1] - p[k][1]) * (3 * a * a - 2 * a ** 3); };
  const C = ['#ff9d8c', '#8fd3ff', '#c9a6ff', '#9be3b4'], tinta = i => i === 3 ? '#ffc759' : C[i % 4];
  escena.innerHTML = svg(`<defs><clipPath id="visto"><rect x="0" y="0" height="400" width="0"/></clipPath></defs><circle cx="362" cy="196" r="25" fill="none" stroke="#fff4ec" stroke-width="3" stroke-dasharray="6 7"/>${texto(350, 246, 'verdad', 21, 'font-weight="700"')}<g clip-path="url(#visto)" fill="none" stroke-linecap="round">${lineas.map((p, i) => `<path d="${curva(p)}" stroke="${tinta(i)}" stroke-width="${i === 3 ? 6 : 3}"/>`).join('')}</g><path id="hoy" d="M0 40V352" stroke="#fff4ec" stroke-width="2" stroke-dasharray="4 7"/>${texto(0, 376, 'hoy', 19, 'id="hoyt"')}${lineas.map((p, i) => `<circle class="punta" r="${i === 3 ? 9 : 6}" fill="${tinta(i)}"/>`).join('')}`, 'Doce caminos que empiezan separados, dan bandazos y se van juntando');
  hoja.insertAdjacentHTML('beforeend', '<p>Cada cual se equivoca a su manera y corrige. La verdad es aquello en lo que acabaríais coincidiendo todos si investigarais lo suficiente.</p><p>Hoy aún puedes equivocarte. Eres el camino amarillo.</p><div><input type="range" min="0" max="100" value="12" aria-label="Tiempo investigando"><div class="puntas"><span>una noche</span><span>lo que haga falta</span></div></div>');
  const r = hoja.querySelector('input'), puntas = escena.querySelectorAll('.punta');
  const mira = () => { const x = 30 + r.value * 2.98; $('#visto rect').setAttribute('width', x); $('#hoy').setAttribute('transform', `translate(${x})`); $('#hoyt').setAttribute('x', x); puntas.forEach((c, i) => { c.setAttribute('cx', x); c.setAttribute('cy', alto(lineas[i], x)); }); };
  r.oninput = mira; mira();
});

// 7 · Lo que no es
pon(['#ffc9a1', '#2b1a4a'], 0, 'No es «verdad es lo que me conviene»', () => {
  escena.innerHTML = svg(`<defs><clipPath id="cuarto"><rect x="24" y="40" width="352" height="312" rx="4"/></clipPath></defs><rect x="24" y="40" width="352" height="312" rx="4" fill="#8a76cf"/><g clip-path="url(#cuarto)"><g class="flota">${cama(40, 352, 1.75, 'cerrados')}</g>${cocina(302, 352, .95)}<g class="agua" transform="translate(0 0)"><path d="M-40 362q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V760H-40z" fill="#4fb4e6" opacity=".8"/></g></g>`, 'Alguien duerme mientras gotea un grifo');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite">Imagina que el grifo gotea y tienes mucho sueño.</p>' + ops([['no', 'Creer que no gotea'], ['si', 'Levantarme a cerrarlo']]));
  alElegir(id => { const no = id === 'no'; $('.agua').style.transform = `translateY(${no ? -150 : 0}px)`; $('.flota').style.transform = no ? 'translateY(-118px) rotate(-3deg)' : ''; if (no) S.toc(1);
    di(no ? 'Te conviene, y duermes. Al agua le da igual lo que te convenga.' : 'La creencia buena es la que aguanta cuando vas a mirar, aunque dé pereza.'); });
});

// 8 · Dos amigos
pon(['#ffdcae', '#2b1a4a'], 0, 'Dos amigos, dos preguntas', () => {
  const globo = (x, y, a, b, f, pico) => `<g class="sale" style="animation-delay:${x > 200 ? .5 : .1}s"><path d="M${pico} ${y + 88}l14 26 16-26z" fill="${f}"/><rect x="${x - 88}" y="${y}" width="176" height="92" rx="26" fill="${f}"/><g style="color:#fff">${texto(x, y + 41, a, 22, 'font-weight="700"')}${texto(x, y + 68, b, 22, 'font-weight="700"')}</g></g>`;
  const busto = (x, ropa, nombre, pelo, barba) => `<path d="M${x - 62} 342c0-74 24-92 62-92s62 18 62 92z" fill="${ropa}"/>${cara(x, 222, 2.1, 'abiertos', pelo)}<path d="M${x - 33} 228c4 ${barba} 62 ${barba} 66 0-8 12-20 8-33 8s-25 4-33-8z" fill="${pelo}"/>${texto(x, 372, nombre, 21, 'font-weight="700"')}`;
  escena.innerHTML = svg(`${busto(104, '#a03a5c', 'James', '#8a6a4a', 52)}${busto(296, '#28706c', 'Peirce', '#3b2a3a', 84)}${globo(104, 40, '¿Qué bien', 'me hace?', '#a03a5c', 90)}${globo(296, 40, '¿Lo vería', 'cualquiera?', '#28706c', 282)}`, 'William James pregunta qué bien me hace; Peirce pregunta si lo vería cualquiera');
  hoja.insertAdjacentHTML('beforeend', '<p>A William James le importaba también qué bien hace una creencia a quien la tiene. A Peirce, qué comprobaría cualquiera.</p><p>Para que no los confundieran, en 1905 llamó a lo suyo «pragmaticismo»: un nombre tan feo que nadie se lo robaría.</p>');
});

// 9 · El mapa
const DIA = ['#a9dcf2', '#1f1b4a'];
pon(DIA, 0, 'Todo junto, en una casa', () => {
  const P = [['Hábito', 120, 222, 82, 'Creer algo es tener una manera de actuar. Mientras funciona, ni la piensas.'], ['Duda', 280, 222, 66, 'Algo te sorprende, el hábito falla y necesitas otro.'], ['Investigar', 280, 340, 112, 'Supones, prevés qué notarías y lo compruebas.'], ['Creencia nueva', 120, 340, 140, 'Dejas de dudar y ganas un hábito mejor, hasta la próxima sorpresa.'], ['¿Qué notaría?', 200, 112, 128, 'La pregunta que vigila toda la casa. Si no hay nada que notar, la idea no dice nada.'], ['Verdad', 56, 62, 78, 'Adonde llegaríamos entre todos si siguiéramos investigando. Alumbra desde fuera: no depende de lo que tú quieras.']];
  const flecha = (d, g) => `<g transform="translate(${d}) rotate(${g})"><circle r="15" fill="#1f1b4a"/><path d="M-7 0H6M1-6l6 6-6 6" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  escena.innerHTML = svg(`<circle cx="56" cy="56" r="44" fill="#ffc759"/>${casa({ dia: true, ojos: 'cerrados', grifo: 'cerrado', ruido: false })}${flecha('200 168', 0)}${flecha('312 242', 90)}${flecha('200 300', 180)}${flecha('88 242', -90)}${P.map(([n, x, y, w], i) => `<g class="pieza" data-i="${i}" aria-label="${n}"><rect x="${x - w / 2 - 6}" y="${y - 26}" width="${w + 12}" height="44" fill="transparent"/><rect class="placa" x="${x - w / 2}" y="${y - 17}" width="${w}" height="27" rx="7"/>${texto(x, y + 2.500, n, 18, 'font-weight="700"')}</g>`).join('')}`, 'La casa de día: cada habitación es una pieza de la teoría');
  hoja.insertAdjacentHTML('beforeend', '<p class="dice" aria-live="polite">Toca cada cartel para recordar su pieza.</p>');
  escena.querySelectorAll('.pieza').forEach(g => boton(g, () => { escena.querySelectorAll('.pieza').forEach(o => o.classList.toggle('on', o === g)); di(P[g.dataset.i][4]); }));
});

// 10 a 12 · Tres casos nuevos
let aciertos = [];
const caso = (n, titulo, frase, dibujo, dice, resp) => pon(DIA, 0, titulo, () => {
  escena.innerHTML = svg(dibujo, dice);
  hoja.insertAdjacentHTML('beforeend', `<p>${frase}</p>` + ops(resp.map((r, i) => [i, r[0]]), 'una') + '<p class="porque" aria-live="polite"></p>');
  alElegir((i, b) => { const bien = resp[i][2]; aciertos[n] ??= !!bien; b.classList.add(bien ? 'bien' : 'mal'); hoja.querySelectorAll('.op').forEach(o => { o.hidden = o !== b; }); b.onclick = null; $('.porque').textContent = (bien ? 'Sí. ' : 'No. ') + resp[i][1]; if (bien) S.acierto(); });
});
const suelo = '<path d="M50 352h300" stroke="#1f1b4a" stroke-width="5" stroke-linecap="round"/>';
caso(0, 'El agua con energía', 'Una marca vende agua con «energía positiva». Avisa de que no se mide ni se nota de ninguna forma. ¿Qué diría Peirce?',
  `${suelo}<path d="M160 96h80v44c0 24 34 30 34 66v128a18 18 0 0 1-18 18H144a18 18 0 0 1-18-18V206c0-36 34-42 34-66z" fill="#4a9fe0"/><rect x="154" y="66" width="92" height="32" rx="6" fill="#1f1b4a"/><rect x="126" y="214" width="148" height="88" fill="#fff"/>${texto(200, 252, 'energía', 26, 'font-weight="700"')}${texto(200, 282, 'positiva', 26, 'font-weight="700"')}`, 'Una botella de agua que dice energía positiva',
  [['Que es mentira', 'Para ser mentira tendría que decir algo que se pudiera comprobar. Es el fantasma que nunca se nota.'], ['Que esa frase no dice nada', 'Si nada cambia con esa energía o sin ella, es el fantasma que nunca se nota.', 1], ['Que es verdad si te sienta bien', 'Eso es confundir la verdad con lo que conviene. Y si te sentara bien, ya se notaría algo.']]);
caso(1, 'La planta mustia', 'Tu planta se muere y piensas: «quizá la riego demasiado». ¿Qué toca ahora?',
  `${suelo}<path d="M136 262h128l-16 90h-96z" fill="#d2603f"/><rect x="126" y="244" width="148" height="26" rx="5" fill="#e87a55"/><path d="M200 244c0-70-6-110-40-130-30-16-54 6-56 40M200 200c6-44 34-62 60-54 26 8 32 30 30 54" fill="none" stroke="#5d7d3a" stroke-width="9" stroke-linecap="round"/><path d="M104 150c-26 12-32 44-18 66 22-12 32-40 18-66zM290 196c-20 16-20 42-4 58 18-14 20-38 4-58zM160 116c-6-26 10-46 32-50 6 24-8 46-32 50z" fill="#9a9440"/>`, 'Una planta caída en su maceta',
  [['Darlo por bueno: lo he pensado yo', 'Suponer es solo el primer paso. Aún no has preguntado nada a la planta.'], ['Pensar qué vería si fuera eso, y mirarlo', 'Supones, prevés y compruebas. Si es eso, la tierra estará empapada: mete el dedo.', 1], ['Buscar a quien más mande y creerle', 'Preguntar a quien sabe ayuda a tener ideas, pero la última palabra la tiene la planta.']]);
caso(2, 'Todos de acuerdo', 'Hoy todos los expertos coinciden en algo. ¿Eso lo convierte en verdad para siempre?',
  suelo + [[90, 250], [200, 226], [310, 250]].map(([x, y], i) => `<path d="M${x - 46} 352c0-62 18-76 46-76s46 14 46 76z" fill="${['#e0587a', '#2f8f8a', '#6a59b8'][i]}"/>${cara(x, y, 1.7, 'abiertos', ['#5a2440', '#d98a3a', '#2a2438'][i], ['#e9a583', '#f2c3a4', '#a9684a'][i])}<g transform="translate(${x} ${y - 88})"><rect x="-32" y="-28" width="64" height="48" rx="14" fill="#fff"/><path d="m-6 18 6 16 8-16z" fill="#fff"/><path d="m-13-5 9 9 17-18" fill="none" stroke="#1d6b4f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`).join(''), 'Tres personas que piensan lo mismo',
  [['Sí: coincidir es eso', 'Cuenta el acuerdo al que se llegaría investigando sin parar, no el de hoy. Hoy aún puede faltar algo por ver.'], ['No: es lo mejor que hay, y puede corregirse', 'Te fías y actúas, con la puerta abierta a la siguiente sorpresa.', 1], ['Da igual: cada cual tiene su verdad', 'Los caminos son muchos, pero el sitio al que van no depende de lo que opine nadie.']]);

// 13 · Final
pon(DIA, 0, 'Buenos días', () => {
  escena.innerHTML = svg(`<circle cx="56" cy="56" r="44" fill="#ffc759"/>${casa({ dia: true, ojos: 'abiertos', grifo: 'cerrado' })}`, 'La casa de día. Algo vuelve a sonar.');
  const n = aciertos.filter(Boolean).length;
  hoja.insertAdjacentHTML('beforeend', `<p>${n === 3 ? 'Tres de tres. ' : n ? `Has acertado ${n} de tres. ` : ''}${resuelto ? 'Has cerrado el grifo y has dormido' : 'Al final has dormido'}. Pero… ¿no acaba de sonar algo?</p><details><summary>Qué es de Peirce y qué no</summary><p>De Peirce: la creencia como hábito, la duda y las cuatro maneras de quitársela (<i>La fijación de la creencia</i>, 1877); la regla de los efectos, el ejemplo de «duro» y la verdad como acuerdo final (<i>Cómo esclarecer nuestras ideas</i>, 1878). El trío de suponer, prever y comprobar lo ordenó así más tarde.</p><p>De esta página: la casa, el gato, el fantasma y el grifo. Está simplificado: Peirce afinó estas ideas durante décadas, y su teoría de los signos se ha quedado fuera.</p></details><div id="fin"></div>`);
  luego(() => { S.toc(1); const g = $('.suena'); g?.classList.add('toc'); }, 2600);
});

function ir(n) {
  limpia.forEach(f => f()); limpia = []; paso = Math.max(0, Math.min(pasos.length - 1, n)); const p = pasos[paso], [cielo, tinta] = p.cielo;
  document.documentElement.style.setProperty('--cielo', cielo); document.documentElement.style.setProperty('--tinta', tinta); $('meta[name=theme-color]').content = cielo;
  document.body.classList.toggle('de-dia', paso > 6);
  volumen = resuelto && paso > 0 ? 0 : p.vol; if (paso === 4) volumen = p.vol;   // en las cuatro maneras el ruido hace falta siempre
  if (!paso) { resuelto = false; aciertos = []; }
  hoja.innerHTML = `<h2>${p.titulo}</h2>`; p.monta();
  $('#atras').style.visibility = paso ? '' : 'hidden'; $('#sigue').textContent = !paso ? 'Empezar' : paso === pasos.length - 1 ? 'Otra vez' : 'Seguir';
  $('#ventanas').innerHTML = pasos.map((_, i) => `<i class="${i <= paso ? 'on' : ''}"></i>`).join(''); $('#ventanas').setAttribute('aria-label', `Paso ${paso + 1} de ${pasos.length}`);
  scrollTo(0, 0);
}
$('#sigue').onclick = () => ir(paso === pasos.length - 1 ? 0 : paso + 1);
$('#atras').onclick = () => ir(paso - 1);
addEventListener('keydown', e => { S.despierta(); if (e.target.matches?.('input') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight' && paso < pasos.length - 1) ir(paso + 1); if (e.key === 'ArrowLeft' && paso) ir(paso - 1); });
for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, () => S.despierta(), { capture: true, passive: true });
$('#sonido').onclick = e => { const b = e.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); S.activa(si); };
ir(0);
