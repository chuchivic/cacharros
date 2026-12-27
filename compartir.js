// Botón de compartir, el mismo en todas las demos: <script src="../compartir.js" defer></script>
// En el móvil abre el menú del sistema; en el ordenador copia el enlace. No carga ni envía nada.
// Va en una esquina: data-sitio="ad" (arriba a la derecha, lo normal), "ai", "bd" o "bi". data-x y data-y lo separan más del borde, en píxeles.
(() => {
const yo = document.currentScript.dataset, sitio = yo.sitio || 'ad';
const b = document.createElement('button'), aviso = document.createElement('span');
b.type = 'button'; b.id = 'manda-cacharro'; b.title = 'Compartir'; b.setAttribute('aria-label', 'Compartir este cacharro');
b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 7.5 12 3.5l4 4M7 11H6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1"/></svg>';
// Los estilos, uno a uno: así valen también donde la política de seguridad no deja estilos sueltos
const estilo = (el, v) => Object.assign(el.style, v);
const borde = (lado, px) => `calc(env(safe-area-inset-${lado}) + ${px}px)`;
const vert = sitio[0] === 'b' ? 'bottom' : 'top', horiz = sitio[1] === 'i' ? 'left' : 'right';
estilo(b, { position: 'fixed', zIndex: '40', [vert]: borde(vert, 8 + +(yo.y || 0)), [horiz]: borde(horiz, 8 + +(yo.x || 0)), width: '36px', height: '36px', margin: '0', padding: '0', display: 'grid', placeItems: 'center', border: '0', borderRadius: '50%', background: 'rgba(10,12,20,.42)', color: '#fff', opacity: '.75', cursor: 'pointer', touchAction: 'manipulation', minWidth: '0', minHeight: '0', boxShadow: 'none', transition: 'opacity .4s' });
estilo(aviso, { position: 'absolute', [horiz]: '0', [vert]: '42px', whiteSpace: 'nowrap', padding: '6px 10px', borderRadius: '7px', background: '#fff', color: '#14245f', font: '600 14px/1.2 system-ui,sans-serif', pointerEvents: 'none' });
aviso.setAttribute('role', 'status'); aviso.hidden = true; b.append(aviso);
let vuelta; const di = t => { aviso.textContent = t; aviso.hidden = false; clearTimeout(vuelta); vuelta = setTimeout(() => { aviso.hidden = true; }, 2200); };
// Lo que se toca aquí no llega a la demo: ni echa agua ni mueve la cámara
for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup', 'dblclick']) b.addEventListener(t, e => e.stopPropagation(), { passive: true });
b.addEventListener('click', async e => { e.stopPropagation();
  const u = new URL(location); u.searchParams.delete('giro'); const url = u.href, title = document.title;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); di('Enlace copiado'); } catch { prompt('Copia el enlace:', url); } });
document.body.append(b);
// Las demos que esconden sus mandos cuando te quedas mirando (clase quieto o quieta) también esconden esto
const mira = () => { const q = [document.documentElement, document.body].some(el => el.classList.contains('quieto') || el.classList.contains('quieta')); estilo(b, { opacity: q ? '0' : '.75', pointerEvents: q ? 'none' : 'auto' }); };
for (const el of [document.documentElement, document.body]) new MutationObserver(mira).observe(el, { attributes: true, attributeFilter: ['class'] });
mira();
})();
