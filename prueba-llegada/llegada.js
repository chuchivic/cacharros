// Prueba de llegada: no hay portada. Se entra en un cacharro en marcha y abajo asoma el cajón, del que sale el siguiente.
// Cómo funciona y qué se quiere saber, en README.md.
(async () => {
const RECIBEN = ['catapulta', 'humo-y-fuego', 'oleaje'];   // solo los que arrancan solos, sin permisos. El primero, el más nuevo
const $ = s => document.querySelector(s), raiz = document.documentElement, cajon = $('#cajon'), escena = $('#escena'), otro = $('#otro'), dice = otro.firstElementChild;
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches, espera = t => new Promise(r => setTimeout(r, t));
const QUIETO = 3000, CLAVE = 'cacharros.prueba-llegada';

// ── Qué son: sale de la lista de la portada ──
const doc = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html');
const D = Object.fromEntries(RECIBEN.map(id => { const a = doc.querySelector(`#lista a[href="${id}/"]`), li = a.closest('li'); return [id, { id, nombre: a.textContent, frase: li.querySelector('span').textContent, forma: li.dataset.forma || 'foto' }]; }));
const imagen = id => new Promise(ok => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `../portada/recortes/${id}.webp`; });
const objeto = async (id, alto, ancho = alto * 1.5) => { const i = await imagen(id); if (!i) return document.createElement('canvas');
  const f = D[id].forma; let [w, h] = Formas.mide(f, 100, i); const q = Math.min(alto / h, ancho / w), l = Formas.pinta(f, i, w *= q, h *= q, 2), b = Formas.brillo(f, w, 2);
  if (b) { const c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(b, 0, 0, l.width, l.height); }
  l.style.width = w + 2 + 'px'; return l; };

// ── El cajón: abajo, hundido o arriba del todo ──
const borde = () => $('.frente').offsetHeight, sube = px => cajon.style.setProperty('--y', px + 'px');
let abierto = true, ocupado = true, aqui = null, sigue = null, marco = null, reloj = 0, jugando = false;
const reserva = si => { raiz.classList.toggle('reserva', si); };
const reservado = () => raiz.classList.contains('reserva');

// ── ¿Hay mandos del cacharro donde va a salir algo del cajón? ──
const tapa = (x0, x1, alto) => { try { const v = marco.contentWindow, H = marco.clientHeight;
  return [...v.document.querySelectorAll('button,input,select,summary,a,[role=slider],[data-aparta]')].some(e => { if (!e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > H - alto && r.top < H && r.right > x0 && r.left < x1; }); } catch { return false; } };
const descansa = () => { if (ocupado) return; jugando = false; if (!reservado() && tapa(0, innerWidth, borde())) reserva(true);
  cajon.classList.remove('hunde'); cajon.classList.toggle('guarda', tapa(0, 120, reservado() ? 44 : 44 + borde())); sube(borde()); };   // si no cabe asomada, la cosa va dentro del borde
// Mientras se juega, el borde se va; donde está reservado, se queda y la cosa se mete en él
const juega = () => { clearTimeout(reloj); if (ocupado) return; jugando = true; if (reservado()) cajon.classList.add('guarda'); else { cajon.classList.add('hunde'); sube(0); } };
const para = () => { clearTimeout(reloj); reloj = setTimeout(descansa, QUIETO); };

// ── Meter un cacharro ──
// Va en un marco de la misma web: así se cambia sin salir de la página y el anterior se cierra del todo (sonido incluido)
// Se esconden también los botones de «Ahora, la vela»: eran otro «siguiente» encima del cajón, y esas escenas siguen en Ajustes. El final de verdad de Catapulta es otra cosa y se queda
const engancha = f => { const v = f.contentWindow, d = v.document;
  try { const h = new v.CSSStyleSheet; h.replaceSync('.volver{visibility:hidden!important}h1 .volver{display:none!important}.cajon-siguiente,div#fin:has(>#next){display:none!important}'); d.adoptedStyleSheets = [...d.adoptedStyleSheets, h]; } catch { /* se verán, sin más */ }
  let dedos = 0; const o = { capture: true, passive: true };
  v.addEventListener('pointerdown', () => { dedos++; juega(); }, o);
  for (const t of ['pointerup', 'pointercancel']) v.addEventListener(t, () => { dedos = 0; para(); }, o);
  v.addEventListener('pointermove', () => { if (dedos) juega(); }, o);
  for (const t of ['keydown', 'wheel']) v.addEventListener(t, () => { juega(); para(); }, o);
  $('meta[name="theme-color"]').content = d.querySelector('meta[name="theme-color"]')?.content || '#1d3fae'; };
const mete = id => new Promise(ok => { marco?.remove(); reserva(false); const f = marco = document.createElement('iframe'); f.title = D[id].nombre; f.allow = 'accelerometer; gyroscope; magnetometer; autoplay; fullscreen; web-share; clipboard-write';
  const listo = () => ok(f); f.addEventListener('load', async () => { try { engancha(f); } catch { /* si no se deja, se ve igual */ } if (ocupado && tapa(0, innerWidth, borde())) reserva(true); await espera(250); listo(); });
  setTimeout(listo, 12000); f.src = `../${id}/`; escena.append(f); });

// ── Dejar traído el siguiente: su página y lo que carga, sin ponerlo en marcha ──
const traido = new Set;
const trae = async id => { if (traido.has(id) || navigator.connection?.saveData) return; traido.add(id);
  const pide = u => fetch(u, { priority: 'low' }).then(r => r.ok ? r.text() : '').catch(() => ''), base = new URL(`../${id}/`, location), d = new DOMParser().parseFromString(await pide(base), 'text/html');
  const mios = [...d.querySelectorAll('script[src],link[rel=stylesheet],link[rel=modulepreload]')].map(e => new URL(e.getAttribute('src') || e.getAttribute('href'), base)).filter(u => u.origin === location.origin);
  for (const u of mios) { const t = await pide(u); if (/vendor|\.css/.test(u.pathname)) continue; for (const m of t.matchAll(/from\s*['"](\.[^'"]+)['"]/g)) pide(new URL(m[1], u)); } };

const siguiente = id => RECIBEN[(RECIBEN.indexOf(id) + 1) % RECIBEN.length];
const pinta = async id => { const d = D[id]; $('#frase').textContent = d.frase; $('#nombre').textContent = d.nombre; $('#cosa').replaceChildren(await objeto(id, Math.min(250, innerHeight * .3), innerWidth * .74)); };

// Con el cajón arriba del todo: se pone el cacharro detrás, la cosa crece y ya se está dentro
const entra = async id => { const t = performance.now(); aqui = id; await Promise.all([mete(id), espera(calma ? 0 : 900)]); try { localStorage.setItem(CLAVE, id); } catch { /* sin memoria también va */ }
  cajon.classList.add('entra'); await espera(calma ? 60 : 540);
  cajon.classList.add('ya', 'hunde'); sube(0); cajon.classList.remove('entra', 'guarda'); abierto = false; dice.textContent = 'Otro';
  sigue = siguiente(id); $('#asoma').replaceChildren(await objeto(sigue, 62, 84)); await pinta(sigue); cajon.getBoundingClientRect(); cajon.classList.remove('ya'); ocupado = false; marco.contentWindow?.focus(); descansa();
  Llegada.tardo = Math.round(performance.now() - t); setTimeout(trae, 2500, sigue); };
const cambia = async () => { if (ocupado) return; ocupado = true; clearTimeout(reloj); cajon.classList.add('hunde'); abierto = true; sube(innerHeight + borde()); await espera(calma ? 0 : 480); entra(sigue); };

// ── Tirar del cajón: un toque o un tirón corto, otro; hasta arriba, el cajón entero ──
let dedo = null, tiro = 0;
const TODO = .6, llega = px => px > innerHeight * TODO;
otro.addEventListener('pointerdown', e => { if (ocupado || e.button) return; dedo = { id: e.pointerId, y: e.clientY, lejos: 0 }; otro.setPointerCapture(e.pointerId); cajon.classList.add('cogido'); clearTimeout(reloj); });
otro.addEventListener('pointermove', e => { if (e.pointerId !== dedo?.id) return; const s = Math.max(0, dedo.y - e.clientY); dedo.lejos = Math.max(dedo.lejos, s); tiro = s; sube(borde() + s); cajon.classList.toggle('hunde', s > 6); dice.textContent = llega(s) ? 'Suelta y sale todo' : 'Otro'; });
const suelta = e => { if (e.pointerId !== dedo?.id) return; const s = tiro, lejos = dedo.lejos; dedo = null; tiro = 0; cajon.classList.remove('cogido'); calla = performance.now();
  if (e.type === 'pointerup' && llega(s)) { ocupado = true; sube(innerHeight + borde()); setTimeout(() => location.assign('../'), calma ? 0 : 300); return; }
  if (e.type === 'pointerup' && (lejos < 8 || s > 50)) return void cambia();
  dice.textContent = 'Otro'; descansa(); };
let calla = -1e9; otro.addEventListener('pointerup', suelta); otro.addEventListener('pointercancel', suelta);
otro.addEventListener('click', () => { if (performance.now() - calla > 500) cambia(); });   // con teclado o lector de pantalla
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

// La pista es la de siempre: el cajón cede un poco y vuelve
window.Amago?.(otro, g => { cajon.classList.toggle('cogido', g > 0); if (!ocupado && !dedo) sube(borde() + g * 22); }, { puede: () => !ocupado && !jugando && !dedo });

// ── Llegar: el más nuevo o, si ya se vio en la visita anterior, el siguiente. ?n=oleaje elige ──
window.Llegada = { cambia, tardo: 0 };
const pedido = new URLSearchParams(location.search).get('n'); let ultimo = null; try { ultimo = localStorage.getItem(CLAVE); } catch { /* da igual */ }
const primero = D[pedido] ? pedido : D[ultimo] ? siguiente(ultimo) : RECIBEN[0];
sube(innerHeight + borde()); pinta(primero); entra(primero);
})();
