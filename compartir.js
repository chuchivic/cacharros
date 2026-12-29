// Botón de compartir al final de cada experiencia, el mismo en todas:
// <script src="../compartir.js" defer data-en="#final"></script>
// data-en: dónde va (uno o varios selectores). data-como="despues": detrás de ese elemento en vez de dentro.
// data-frase: si lleva el atributo, con su línea de «¿Te ha gustado?». data-nombre: cómo se llama, si no vale el título.
// La frase que acompaña al enlace está en frases.js; data-texto la cambia y, si falta, vale la descripción de la página.
// data-corto: donde no cabe, solo «Compartir» y sin ocupar todo el ancho.
// data-icono: en las barras de mandos, solo el dibujo, del tamaño de un botón: se mete en una fila que ya esté
// y no le quita alto a la experiencia. data-en tiene que apuntar a esa fila, no al panel entero.
// En el móvil abre el menú del sistema; en el ordenador copia el enlace. No carga ni envía nada.
// Comparte(elemento): lo mismo desde otro sitio (el cajón del final). En ese elemento se dice «Copiado».
(() => {
const yo = document.currentScript.dataset, en = yo.en, despues = yo.como === 'despues', frase = 'frase' in yo, solo = 'icono' in yo, corto = solo || 'corto' in yo;
const nombre = () => yo.nombre || document.title.split(/\s[·|–—]\s/)[0];
const carpeta = location.pathname.replace(/[^/]*$/, '').split('/').filter(Boolean).pop();
// Las frases están en frases.js, junto a este archivo; si no llegan, vale la descripción de la página
if (!window.FRASES) { const f = document.createElement('script'); f.src = new URL('frases.js', document.currentScript.src); document.head.append(f); }
const texto = () => yo.texto || window.FRASES?.[carpeta] || document.querySelector('meta[name="description"]')?.content || '';
const icono = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M12 15V4M8 7.5 12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1"/></svg>';
const visto = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Copiado" style="display:block"><path d="m5 13 4 4 10-10"/></svg>';
// Los estilos, uno a uno: así valen también donde la política de seguridad no deja estilos sueltos. La letra y el color son los de cada página
const estilo = (el, v) => Object.assign(el.style, v);
async function manda(dice, dibujo = solo) {
  const u = new URL(location); u.searchParams.delete('giro'); const url = u.href, text = texto();
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: document.title, text, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text ? `${text}\n${url}` : url); const antes = dice.innerHTML; dice.innerHTML = dibujo ? visto : 'Copiado'; setTimeout(() => { dice.innerHTML = antes; }, 2200); } catch { prompt('Copia el enlace:', url); } }
window.Comparte = dice => manda(dice, false);
if (!en) return;   // sin data-en no hay botón: solo Comparte
const hazBloque = () => {
  const caja = document.createElement('div'), b = document.createElement('button'), dice = document.createElement('span');
  caja.className = 'comparte-fin keep';   // keep: los paneles plegables no lo esconden
  estilo(caja, { boxSizing: 'border-box', width: '100%', flex: '0 0 100%', gridColumn: '1 / -1', margin: frase ? '30px 0 8px' : '8px 0 0', padding: frase ? '22px 0 0' : '0', borderTop: frase ? '1px solid rgba(128,128,128,.45)' : '0', pointerEvents: 'auto', textAlign: 'left' });
  if (frase) { const p = document.createElement('p'); p.textContent = '¿Te ha gustado? Pásaselo a alguien.'; estilo(p, { margin: '0 0 12px', fontStyle: 'italic' }); caja.append(p); }
  b.type = 'button'; if (solo) dice.style.setProperty('display', 'block', 'important'); dice.textContent = corto ? 'Compartir' : 'Compartir ' + nombre(); b.innerHTML = icono; b.append(dice);
  estilo(b, { boxSizing: 'border-box', display: 'flex', width: '100%', minHeight: frase ? '56px' : '46px', margin: '0', padding: '8px 14px', alignItems: 'center', justifyContent: 'center', gap: '10px', border: '2px solid currentColor', borderRadius: '14px', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: frase ? '1.1rem' : '1rem', lineHeight: '1.2', cursor: 'pointer', touchAction: 'manipulation', boxShadow: 'none', textTransform: 'none', textDecoration: 'none', letterSpacing: '0' });
  // Lo que se toca aquí no llega a la demo: ni echa agua ni mueve la cámara
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup', 'dblclick']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
  b.addEventListener('click', e => { e.stopPropagation(); manda(dice); });
  if (corto) { estilo(caja, { width: 'auto', flex: 'none', margin: '0' }); estilo(b, { width: 'auto', minHeight: '44px', padding: '6px 12px' }); }
  if (solo) { const n = 'Compartir ' + nombre(); b.setAttribute('aria-label', n); b.title = n; dice.innerHTML = icono; b.replaceChildren(dice);
    estilo(caja, { gridColumn: 'auto', alignSelf: 'center', justifySelf: 'center' });
    estilo(b, { width: '44px', minWidth: '44px', height: '44px', padding: '0', border: '1px solid rgba(128,128,128,.4)', borderRadius: '12px', opacity: '.8' }); }
  caja.append(b); return caja; };
const pon = () => { for (const el of document.querySelectorAll(en)) {
  const ya = despues ? el.nextElementSibling : el.querySelector(':scope > .comparte-fin');
  if (ya?.classList.contains('comparte-fin')) continue;
  const caja = hazBloque(); despues ? el.after(caja) : el.append(caja);
  // Muchas barras salen más tarde: se acomoda cuando ya tienen tamaño
  new ResizeObserver(() => acomoda(caja)).observe(caja.parentElement); } };
// En una fila, el botón baja a la línea siguiente sin apretar lo demás; en una columna ocupa solo su alto
const acomoda = caja => { const p = caja.parentElement, c = getComputedStyle(p);
  if (!c.display.includes('flex') || corto) return;
  if (c.flexDirection.startsWith('column')) caja.style.flex = 'none';
  else if (c.flexWrap === 'nowrap') p.style.flexWrap = 'wrap'; };
// Algunos finales se montan sobre la marcha: se vuelve a mirar cuando cambia la página
let pendiente = 0; new MutationObserver(() => { pendiente ||= requestAnimationFrame(() => { pendiente = 0; pon(); }); }).observe(document.body, { childList: true, subtree: true });
pon();
})();
