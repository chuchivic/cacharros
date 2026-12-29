// La llegada: al entrar en Cacharros no hay portada, se está ya dentro de un cacharro en marcha. Debajo, el borde del cajón, del que sale el siguiente.
// Va en index.html, que decide si toca esto o el montón (clase «llega»). Cómo funciona, en «La llegada» del README.
(async () => {
const $ = s => document.querySelector(s), base = new URL('./', location), calma = matchMedia('(prefers-reduced-motion:reduce)').matches, espera = t => new Promise(r => setTimeout(r, t));
const QUIETO = 3000, MONTON = './?cajon=todo';
document.body.insertAdjacentHTML('beforeend', `<div id="escena" role="main"></div>
<section id="cajon" class="ya" aria-label="El cajón de cacharros">
  <div class="frente"><div id="asoma" aria-hidden="true"></div><div id="papel"><p role="status"></p><button id="mio" type="button"></button><button id="pasa" type="button">Pásalo</button></div><button id="otro" type="button"><span>Otro</span><i></i></button><a id="todos" href="${MONTON}">Todo el cajón</a></div>
  <div class="dentro"><h1 class="marca">Cacharros</h1><p id="nota" hidden></p><div id="cosa" aria-hidden="true"></div><p id="dice" role="status"></p><p id="nombre"></p></div>
</section>`);
document.querySelectorAll('body>main [id=otro]').forEach(e => e.removeAttribute('id'));   // el del montón no se usa aquí
const cajon = $('#cajon'), escena = $('#escena'), otro = $('#cajon #otro'), dice = otro.firstElementChild;
document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { if (i) m.remove(); else m.removeAttribute('media'); });
const color = c => { $('meta[name=theme-color]').content = c; }, pared = getComputedStyle(document.body).backgroundColor; color(pared);

// ── Qué hay y qué toca ──
const { lista, siguientes, abiertos, apunta, mios, quedate, nuevos, paquete, desenvuelto, hoy } = await import(new URL('elige.js?v=2', base)), L = lista(document, base), de = id => L.find(d => d.id === id);
// Aquí dentro caben los de casa sin gafas. Los demás solo salen de aquí si vienen en el paquete, y se abren en su página
const caben = L.filter(d => d.deCasa && !d.gafas), cabe = id => caben.some(d => d.id === id), novedades = new Set(nuevos(L).map(d => d.id));
// Recibe uno que se disfrute en un minuto y arranque solo, sin cámara: el más nuevo sin abrir
const primero = () => { const ya = abiertos(), l = [...caben].sort((a, b) => b.alta.localeCompare(a.alta)), reciben = l.filter(d => d.recibe && !d.camara && d.para === 'minuto');
  return (reciben.find(d => !ya.includes(d.id)) ?? reciben[Math.random() * reciben.length | 0]).id; };
// Después: lo nuevo desde tu última visita, el paquete de hoy y, a partir de ahí, siempre uno distinto. La cámara puede tocar desde el segundo, y nunca dos seguidas
let sacados = 0; const regalo = paquete(L, window.CON_GAFAS), envuelto = id => id === regalo.id && !regalo.abierto;
const siguiente = id => { const ya = abiertos(), nuevo = caben.find(d => novedades.has(d.id) && !ya.includes(d.id) && d.id !== id); if (nuevo) return nuevo.id;
  if (!regalo.abierto && regalo.id !== id && !ya.includes(regalo.id)) return regalo.id;
  const [parecido, distinto] = siguientes(caben.filter(d => !d.camara || d.id === id || sacados > 1 && !de(id).camara), id, true); return (distinto ?? parecido).id; };

// ── Cómo se ve cada cosa ──
const imagen = (id, como = '') => new Promise(ok => { const i = new Image; i.onload = () => ok(i); i.onerror = () => { if (i.dataset.otra) return ok(null); i.dataset.otra = 1; i.src = `portada/${id}.jpg`; }; i.src = `portada/recortes/${id}${como}.webp`; });
const objeto = async (id, alto, ancho, como) => { const i = await imagen(id, como); if (!i) return document.createElement('canvas');
  const f = de(id).forma; let [w, h] = Formas.mide(f, 100, i); const q = Math.min(alto / h, ancho / w), l = Formas.pinta(f, i, w *= q, h *= q, 2), b = Formas.brillo(f, w, 2);
  if (b) { const c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0, l.width, l.height); }
  l.style.width = w + 2 + 'px'; return l; };
const papelRegalo = (alto, ancho) => { let [w, h] = Formas.mide('paquete', 100); const q = Math.min(alto / h, ancho / w), l = Formas.pinta('paquete', hoy().etiqueta, w *= q, h *= q, 2); l.style.width = w + 2 + 'px'; return l; };
const pinta = async id => { const d = de(id), alto = Math.min(250, innerHeight * .3), ancho = innerWidth * .74, sorpresa = envuelto(id); $('#dice').textContent = d.frase; $('#nombre').textContent = d.nombre;
  $('#nota').hidden = !(sorpresa || novedades.has(id)); $('#nota').textContent = sorpresa ? 'El paquete de hoy' : 'Nuevo'; cajon.classList.toggle('envuelto', sorpresa); $('#cosa').replaceChildren(sorpresa ? papelRegalo(alto, ancho) : await objeto(id, alto, ancho)); };
const chica = id => envuelto(id) ? papelRegalo(58, 84) : objeto(id, 62, 84, '-p');
// El paquete se rasga solo: las dos mitades se van y queda la cosa
const rasga = async id => { const papel = $('#cosa').firstElementChild; desenvuelto(regalo); await espera(calma ? 300 : 750); const cosa = await objeto(id, Math.min(250, innerHeight * .3), innerWidth * .74), mitades = [0, 1].map(n => { const m = document.createElement('canvas'); m.width = papel.width; m.height = papel.height; m.getContext('2d').drawImage(papel, 0, 0); m.style.width = papel.style.width;
    m.style.clipPath = `polygon(${n ? '100% 0' : '0 0'},${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(z => `${50 + (z % 2 ? 3.5 : -3.5) + (z * 7 % 5 - 2)}% ${z * 12.5}%`).join(',')},${n ? '100% 100%' : '0 100%'})`; return m; });
  $('#cosa').replaceChildren(cosa, ...calma ? [] : mitades); cajon.classList.remove('envuelto'); if (calma) return;
  await Promise.all(mitades.map((m, n) => m.animate([{}, { transform: `translate(${n ? 14 : -14}%,-3%) rotate(${n ? 7 : -7}deg)`, offset: .3 }, { transform: `translate(${n ? 95 : -95}%,70vh) rotate(${n ? 65 : -65}deg)` }], { duration: 800, easing: 'ease-in', fill: 'forwards' }).finished)); mitades.forEach(m => m.remove()); };

// ── El cajón: abajo o arriba del todo ──
const borde = () => $('#cajon .frente').offsetHeight, sube = px => cajon.style.setProperty('--y', px + 'px'), arriba = () => sube(innerHeight + borde());
let ocupado = true, aqui = null, sigue = null, marco = null, reloj = 0, jugando = false, quiere = null;
// ¿Hay mandos del cacharro donde va a salir algo del cajón? Devuelve cuánto hay que subir para no taparlos
const estorba = (x0, x1, alto) => { try { const H = marco.clientHeight;
  return [...marco.contentDocument.querySelectorAll('button,input,select,summary,a,[role=slider],[data-aparta]')].reduce((m, e) => { if (!e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return m; const r = e.getBoundingClientRect(); return r.width && r.bottom > H - alto && r.top < H && r.top > H * .4 && r.right > x0 && r.left < x1 ? Math.max(m, H - r.top) : m; }, 0); } catch { return 0; } };
// El borde está siempre: esconderlo al jugar parecía un fallo. La cosa asoma por encima o, si ahí hay mandos, va dentro del borde
const descansa = () => { if (ocupado) return; jugando = false; cajon.classList.remove('hunde'); cajon.classList.toggle('guarda', estorba(0, 120, 44) > 0); sube(borde()); };
const juega = () => { clearTimeout(reloj); jugando = true; }, para = () => { clearTimeout(reloj); reloj = setTimeout(descansa, QUIETO); };

// ── Visitas: no se cuentan dentro de un marco, así que se cuentan desde aquí, con visitas.js. Solo si la página del cacharro lleva contador: la que promete no enviar nada, no envía nada ──
// El que recibe cuenta cuando se toca; los demás, al sacarlos. Volver atrás no cuenta otra vez
const contados = new Set;
const cuenta = v => { try { if (contados.has(aqui)) return; contados.add(aqui); const d = v.document, s = d.querySelector('[data-goatcounter]'); if (!s && !d.querySelector('script[src*="visitas.js"]')) return;
  window.Visita?.(JSON.parse(s?.dataset.goatcounterSettings || '{}').path || v.location.pathname, d.title); } catch { /* sin contar */ } };

// ── Meter un cacharro. Va en un marco de la misma web: se cambia sin salir de la página y el anterior se cierra del todo, sonido incluido ──
// Se esconden su «volver» y los botones de «Ahora, la vela»: eran otro «siguiente» encima del cajón, y esas escenas siguen en Ajustes
const TAPA = '.volver{visibility:hidden!important}h1 .volver{display:none!important}div#fin:has(>#next){display:none!important}';
const engancha = (f, contar) => { const v = f.contentWindow, d = v.document, dentro = v.location.pathname.startsWith(base.pathname) ? v.location.pathname.slice(base.pathname.length).split('/')[0] : '';
  if (v.location.href.split(/[?#]/)[0] === base.href) { location.assign(MONTON); return; }   // un enlace de dentro que iba a la portada
  if (de(dentro) && dentro !== aqui) { aqui = dentro; contar = true; acaba(false); apunta(dentro); titula(); }   // o a otro cacharro
  try { const h = new v.CSSStyleSheet; h.replaceSync(TAPA); d.adoptedStyleSheets = [...d.adoptedStyleSheets, h]; } catch { /* se verán, sin más */ }
  let dedos = 0; const o = { capture: true, passive: true }, toca = () => cuenta(v);
  if (contar) toca();
  v.addEventListener('pointerdown', () => { dedos++; toca(); juega(); }, o);
  for (const t of ['pointerup', 'pointercancel']) v.addEventListener(t, () => { dedos = 0; para(); }, o);
  v.addEventListener('pointermove', () => { if (dedos) juega(); }, o);
  for (const t of ['keydown', 'wheel']) v.addEventListener(t, () => { toca(); juega(); para(); }, o);
  color(d.querySelector('meta[name="theme-color"]')?.content || pared); };
const mete = (id, contar) => new Promise(ok => { marco?.remove(); const f = marco = document.createElement('iframe'); f.title = de(id).nombre; f.allow = 'camera; microphone; accelerometer; gyroscope; magnetometer; autoplay; fullscreen; web-share; clipboard-write; screen-wake-lock';
  let ya = false; const listo = () => { ya = true; ok(); };
  f.addEventListener('load', async () => { try { engancha(f, contar && !ya); } catch { /* si no se deja, se ve igual */ } if (ya) return; await espera(250); listo(); });
  setTimeout(listo, 12000); f.src = `${id}/`; escena.append(f); });
const titula = () => { document.title = `${de(aqui).nombre} · Cacharros`; };

// ── Dejar traído el siguiente: su página y lo que carga, sin ponerlo en marcha ──
const traido = new Set;
const trae = async id => { if (traido.has(id) || navigator.connection?.saveData) return; traido.add(id);
  const pide = u => fetch(u, { priority: 'low' }).then(r => r.ok ? r.text() : '').catch(() => ''), suya = new URL(`${id}/`, base), d = new DOMParser().parseFromString(await pide(suya), 'text/html');
  const mios = [...d.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')].map(e => new URL(e.getAttribute('src') || e.getAttribute('href'), suya)).filter(u => u.origin === location.origin);
  for (const u of mios) { const t = await pide(u); if (/vendor|\.css/.test(u.pathname)) continue; for (const m of t.matchAll(/from\s*['"](\.[^'"]+)['"]/g)) pide(new URL(m[1], u)); } };

// ── Con el cajón arriba del todo: se pone el cacharro detrás, la cosa crece y ya se está dentro ──
const entra = async (id, contar) => { const t = performance.now(); aqui = id; titula(); const sorpresa = envuelto(id); await Promise.all([mete(id, contar), sorpresa ? rasga(id).then(() => espera(500)) : espera(calma ? 0 : novedades.has(id) ? 1300 : 900)]); apunta(id);
  cajon.classList.add('entra'); await espera(calma ? 60 : 540);
  cajon.classList.add('ya', 'hunde'); sube(0); cajon.classList.remove('entra', 'guarda', 'acaba'); dice.textContent = 'Otro';
  sigue = siguiente(aqui); $('#asoma').replaceChildren(await chica(sigue)); await pinta(sigue); cajon.getBoundingClientRect(); cajon.classList.remove('ya'); ocupado = false; marco.contentWindow?.focus(); descansa(); if (acabado) acaba(true);
  Llegada.tardo = Math.round(performance.now() - t); setTimeout(() => { if (!ocupado && cabe(sigue)) trae(sigue); }, 2500);
  if (quiere) { const q = quiere; quiere = null; if (q !== aqui) va(q); } };
const va = async id => { ocupado = true; acabado = false; clearTimeout(reloj); cajon.classList.remove('acaba'); cajon.classList.add('hunde'); if (id !== sigue) await pinta(id); arriba(); await espera(calma ? 0 : 480);
  if (cabe(id)) return entra(id, true);
  apunta(id); if (envuelto(id)) await rasga(id); await espera(700); location.assign(de(id).url); };
const cambia = () => { if (ocupado) return; const id = sigue; sacados++; if (cabe(id)) history.pushState({ n: id }, '', `?n=${id}`); va(id); };
// «Atrás» vuelve al cacharro anterior
addEventListener('popstate', e => { const id = de(e.state?.n) && e.state.n; if (!id) return; if (ocupado) quiere = id; else if (id !== aqui) va(id); });

// ── Al acabar un cacharro (lo dice siguiente.js), el cajón da un saltito y deja compartir ese ──
let acabado = false;   // si avisa mientras el cajón aún se coloca, se guarda para después
const acaba = si => { acabado = si; if (!si || ocupado) return void cajon.classList.remove('acaba');
  papel(); $('#pasa').hidden = !marco.contentWindow.Comparte; cajon.style.setProperty('--alza', estorba(innerWidth - 210, innerWidth, 76) + 'px'); cajon.classList.add('acaba');
  if (!calma) $('#asoma').animate([{}, { translate: '0 -16px', offset: .3 }, { translate: '0 0', offset: .55 }, { translate: '0 -8px', offset: .75 }, {}], 900); };
$('#pasa').addEventListener('click', e => { const v = marco.contentWindow; v.focus(); v.Comparte?.(e.currentTarget); });
// «Quédatelo»: cae al cajón y espera en tu balda, en «Todo el cajón». Si ya es tuyo, se puede soltar
const papel = () => { const mio = mios().includes(aqui); $('#papel p').textContent = mio ? 'Está en tu balda' : '¿Te ha molado?'; $('#mio').textContent = mio ? 'Soltarlo' : 'Quédatelo'; };
$('#mio').addEventListener('click', async () => { const id = aqui, si = !mios().includes(id); quedate(id, si); papel(); if (!si || calma) return;
  const o = await objeto(id, 64, 84, '-p'); o.classList.add('cae'); o.addEventListener('animationend', () => o.remove()); $('#cajon .frente').append(o); });
window.Llegada = { acaba, cambia, tardo: 0 };

// ── Tirar del cajón: un toque o un tirón corto, otro; hasta arriba, el cajón entero ──
let dedo = null, tiro = 0, calla = -1e9;
const llega = px => px > innerHeight * .6;
otro.addEventListener('pointerdown', e => { if (ocupado || e.button) return; dedo = { id: e.pointerId, y: e.clientY, lejos: 0 }; otro.setPointerCapture(e.pointerId); cajon.classList.add('cogido'); clearTimeout(reloj); });
otro.addEventListener('pointermove', e => { if (e.pointerId !== dedo?.id) return; const s = Math.max(0, dedo.y - e.clientY); dedo.lejos = Math.max(dedo.lejos, s); tiro = s; sube(borde() + s); cajon.classList.toggle('hunde', s > 6); dice.textContent = llega(s) ? 'Suelta y sale todo' : 'Otro'; });
const suelta = e => { if (e.pointerId !== dedo?.id) return; const s = tiro, lejos = dedo.lejos; dedo = null; tiro = 0; cajon.classList.remove('cogido'); calla = performance.now();
  if (e.type === 'pointerup' && llega(s)) { ocupado = true; arriba(); setTimeout(() => location.assign(MONTON), calma ? 0 : 300); return; }
  if (e.type === 'pointerup' && (lejos < 8 || s > 50)) return cambia();
  dice.textContent = 'Otro'; descansa(); };
otro.addEventListener('pointerup', suelta); otro.addEventListener('pointercancel', suelta);
otro.addEventListener('click', () => { if (performance.now() - calla > 500) cambia(); });   // con teclado o lector de pantalla
addEventListener('pageshow', e => { if (e.persisted && ocupado) location.reload(); });
// La pista es la de siempre: el cajón cede un poco y vuelve
window.Amago?.(otro, g => { cajon.classList.toggle('cogido', g > 0); if (!ocupado && !dedo) sube(borde() + g * 22); }, { puede: () => !ocupado && !jugando && !dedo });

// ── Llegar. Al recargar o volver atrás, el mismo; ?n=oleaje elige ──
const pedido = new URLSearchParams(location.search).get('n'), vale = id => cabe(id) && id, este = vale(history.state?.n) || vale(pedido) || primero();
history.replaceState({ n: este }, ''); arriba(); pinta(este); entra(este, false);
})();
