// Qué cacharro viene después y qué se recuerda. Lo usan la llegada (portada/llegada.js), el montón (portada/portada.js) y el cajón del final (siguiente.js).
// Todo sale de la lista de index.html; aquí no se da de alta nada. La memoria se queda en el navegador (localStorage, claves «cacharros.…») y no se envía.
// Si cambia lo que exporta, sube el ?v= en los tres: el navegador guarda cada archivo diez minutos y no debe mezclarlos.
const COMODIN = new Set(['juego', 'niños', 'el']);   // palabras de data-busca que no dicen de qué va
const lee = k => { try { return JSON.parse(localStorage.getItem('cacharros.' + k)); } catch { return null; } };
const guarda = (k, v) => { try { localStorage.setItem('cacharros.' + k, JSON.stringify(v)); } catch { /* sin memoria también va */ } };
export const abiertos = () => [].concat(lee('abiertos') ?? []);
export const apunta = id => { const l = abiertos(); if (id && !l.includes(id)) guarda('abiertos', [...l, id]); };

// ── «Quédatelo»: lo que has elegido va a tu balda. Lo último, al final ──
export const mios = () => [].concat(lee('mios') ?? []);
export const quedate = (id, si) => { guarda('mios', [...mios().filter(x => x !== id), ...si ? [id] : []]); if (si) try { sessionStorage.setItem('cacharros.recienmio', JSON.stringify(id)); } catch { /* cae sin animación */ } };

// ── Volver otro día: lo publicado desde la visita anterior es nuevo durante todo el día. La primera vez no hay nada nuevo ──
const dos = n => String(n).padStart(2, '0');
export const visita = () => { const f = new Date(), ahora = `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}T${dos(f.getHours())}:${dos(f.getMinutes())}`; let v = lee('visita');
  if (v?.ultima?.slice(0, 10) !== ahora.slice(0, 10)) guarda('visita', v = { ultima: ahora, antes: v?.ultima ?? null }); return v.antes; };
export const nuevos = l => { const antes = visita(), ya = abiertos(); return antes ? l.filter(d => d.alta > antes && !ya.includes(d.id)).sort((a, b) => b.alta.localeCompare(a.alta)) : []; };

// ── El paquete del día ──
// Solo de los que están en Cacharros. Es el mismo para todos, salvo que ya lo hayas abierto: entonces te toca el siguiente. data-dia le reserva una fecha (12-31) o un día de la semana (viernes).
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const hoy = () => { const f = new Date(), m = dos(f.getMonth() + 1), d = dos(f.getDate()); return { clave: `${f.getFullYear()}-${m}-${d}`, fecha: `${m}-${d}`, semana: llano(f.toLocaleDateString('es', { weekday: 'long' })), etiqueta: f.toLocaleDateString('es', { day: 'numeric', month: 'short' }), n: Math.round(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5) }; };
export const paquete = (lista, conGafas) => { const h = hoy(), p = lee('paquete'), ya = abiertos(); if (p?.dia === h.clave && lista.some(d => d.id === p.id)) return p;
  const todas = lista.filter(d => !d.camara && d.deCasa), l = todas.filter(d => conGafas || !d.gafas), vale = d => !ya.includes(d.id);   // sin gafas, una virtual solo llega si es su día
  const d = todas.find(d => d.dia.includes(h.fecha) && vale(d)) || todas.find(d => d.dia.includes(h.semana) && vale(d))
    || l.map((_, k) => l[(h.n * 17 + k * 7) % l.length]).find(vale) || l[h.n * 17 % l.length];   // 17 y 7: saltos para que no salgan en el orden de la lista
  const nuevo = { dia: h.clave, id: d.id, abierto: false }; guarda('paquete', nuevo); return nuevo; };
export const desenvuelto = p => { p.abierto = true; guarda('paquete', p); };
export const baraja = l => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

// La lista, desde el documento de la portada. base: dónde está Cacharros
export const lista = (doc, base) => [...doc.querySelectorAll('#lista .grupo li')].map(li => {
  const a = li.querySelector('a'), url = new URL(a.getAttribute('href'), base), { busca = '', con = '', para = '', min = 0, alta = '', forma = 'foto', recibe = '', dia = '' } = li.dataset;
  return { url: url.href, id: url.pathname.split('/').filter(Boolean).pop(), nombre: a.textContent, frase: li.querySelector('span')?.textContent || '', forma, para, min: +min, alta,
    grupo: li.closest('.grupo').querySelector('h3')?.textContent, palabras: busca.toLowerCase().split(/\s+/).filter(p => p && !COMODIN.has(p)),
    camara: /camara/.test(con), gafas: /gafas vr/.test(busca), deCasa: url.href.startsWith(new URL('./', base).href), recibe: recibe !== 'no', dia: dia.split(' ').filter(Boolean) }; });
export const trae = async base => { const r = await fetch(new URL('index.html', base)); if (!r.ok) throw r.status; return lista(new DOMParser().parseFromString(await r.text(), 'text/html'), base); };

// En orden: uno del mismo rollo que `aqui`, uno que no tenga nada que ver y los demás barajados. Sin abrir; si ya no queda ninguno, vuelven los de antes.
// Nunca las de gafas, y la cámara no se propone de golpe: solo si ya se estaba en una o si se pide (conCamara)
export const siguientes = (l, aqui, conCamara = false) => {
  const yo = l.find(d => d.id === aqui), vistos = new Set(abiertos()), valen = l.filter(d => d.id !== aqui && !d.gafas && (!d.camara || yo?.camara || conCamara)), nuevos = valen.filter(d => !vistos.has(d.id)), quedan = baraja(nuevos.length ? nuevos : valen);
  const juntas = d => yo ? d.palabras.filter(p => yo.palabras.includes(p)).length : 0;
  const cerca = d => yo ? 4 * juntas(d) + 3 * (d.grupo === yo.grupo) + 2 * (d.camara && yo.camara) + (d.para === yo.para) : 0;
  const parecido = [...quedan].sort((a, b) => cerca(b) - cerca(a))[0], resto = quedan.filter(d => d !== parecido);
  const distinto = resto.find(d => (!d.camara || conCamara) && d.grupo !== yo?.grupo && !juntas(d)) ?? resto[0];
  return [parecido, distinto, ...resto.filter(d => d !== distinto)].filter(Boolean); };
