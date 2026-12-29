const $ = id => document.getElementById(id);
const Shell = {
  sheet: matchMedia('(max-aspect-ratio:1/1)'), // de pie: la grúa y el cañón se arriman
  // el lienzo ocupa toda la pantalla; los ajustes se abren encima
  layout(onResize) {
    const stage = $('stage'), tg = $('toggle'), panel = $('panel');
    const fit = () => onResize(stage.clientWidth, stage.clientHeight);
    const abre = si => { panel.hidden = !si; tg.setAttribute('aria-expanded', si); tg.textContent = si ? 'Cerrar' : 'Ajustes'; };
    addEventListener('resize', fit);
    tg.addEventListener('click', () => abre(panel.hidden));
    addEventListener('keydown', e => { if (e.key == 'Escape' && !panel.hidden) { abre(false); tg.focus(); } });
    stage.addEventListener('pointerdown', () => abre(false));
    fit();
  },
  // grupo de botones con uno pulsado
  pick(id, attr, value, onPick) {
    const box = $(id);
    const set = v => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] == v));
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { set(b.dataset[attr]); onPick(b.dataset[attr]); } });
    set(value);
    return set;
  },
  range(id, fmt, on) {
    const inp = $(id), out = $(id + 'O');
    const f = () => { if (out) out.textContent = fmt(+inp.value); on(+inp.value); };
    inp.addEventListener('input', f); f();
    return v => { inp.value = v; f(); };
  },
  check(id, on) { const c = $(id); c.addEventListener('change', () => on(c.checked)); on(c.checked); },
  snap(fn) { try { window.claude?.hot?.snapshot?.(fn); } catch (e) {} },
  start(fn) { const h = window.claude?.hot; h?.ready ? h.ready(d => fn(d || {})) : fn(h?.data ?? {}); },
  dpr(max = 2) { return Math.min(devicePixelRatio || 1, max); }
};
