// Qué cacharro viene después. Lo usan los tres sitios que ofrecen uno: la llegada (portada/llegada.js), el montón (portada/portada.js) y el cajón del final (siguiente.js).
// Todo sale de la lista de index.html; aquí no se da de alta nada. Lo abierto se apunta en el navegador y no se envía.
const COMODIN = new Set(['juego', 'niños', 'el']);   // palabras de data-busca que no dicen de qué va
const CLAVE = 'cacharros.abiertos';
export const abiertos = () => { try { return [].concat(JSON.parse(localStorage.getItem(CLAVE)) ?? []); } catch { return []; } };
export const apunta = id => { const l = abiertos(); if (id && !l.includes(id)) try { localStorage.setItem(CLAVE, JSON.stringify([...l, id])); } catch { /* sin memoria también va */ } };
export const baraja = l => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };

// La lista, desde el documento de la portada. base: dónde está Cacharros
export const lista = (doc, base) => [...doc.querySelectorAll('#lista .grupo li')].map(li => {
  const a = li.querySelector('a'), url = new URL(a.getAttribute('href'), base), { busca = '', con = '', para = '', min = 0, alta = '', forma = 'foto', recibe = '' } = li.dataset;
  return { url: url.href, id: url.pathname.split('/').filter(Boolean).pop(), nombre: a.textContent, frase: li.querySelector('span')?.textContent || '', forma, para, min: +min, alta,
    grupo: li.closest('.grupo').querySelector('h3')?.textContent, palabras: busca.toLowerCase().split(/\s+/).filter(p => p && !COMODIN.has(p)),
    camara: /camara/.test(con), gafas: /gafas vr/.test(busca), deCasa: url.href.startsWith(new URL('./', base).href), recibe: recibe !== 'no' }; });
export const trae = async base => { const r = await fetch(new URL('index.html', base)); if (!r.ok) throw r.status; return lista(new DOMParser().parseFromString(await r.text(), 'text/html'), base); };

// En orden: uno del mismo rollo que `aqui`, uno que no tenga nada que ver y los demás barajados. Sin abrir; si ya no queda ninguno, vuelven los de antes.
// Nunca las de gafas, y la cámara no se propone de golpe: solo si ya se estaba en una
export const siguientes = (l, aqui) => {
  const yo = l.find(d => d.id === aqui), vistos = new Set(abiertos()), valen = l.filter(d => d.id !== aqui && !d.gafas && (!d.camara || yo?.camara)), nuevos = valen.filter(d => !vistos.has(d.id)), quedan = baraja(nuevos.length ? nuevos : valen);
  const juntas = d => yo ? d.palabras.filter(p => yo.palabras.includes(p)).length : 0;
  const cerca = d => yo ? 4 * juntas(d) + 3 * (d.grupo === yo.grupo) + 2 * (d.camara && yo.camara) + (d.para === yo.para) : 0;
  const parecido = [...quedan].sort((a, b) => cerca(b) - cerca(a))[0], resto = quedan.filter(d => d !== parecido);
  const distinto = resto.find(d => !d.camara && d.grupo !== yo?.grupo && !juntas(d)) ?? resto[0];
  return [parecido, distinto, ...resto.filter(d => d !== distinto)].filter(Boolean); };
