// Versiones de Oleaje: la misma experiencia dibujada de varias maneras, Malla aquí y las otras en voxels/ y realista/.
// Pinta el selector en <nav id="versiones"> y lleva escena y ajustes de una a otra en la dirección.
// Los parámetros están explicados en ../README.md («Versiones de Oleaje»): si cambias uno, cámbialo en los dos sitios.
//
// En cada página:   const P = Versiones.leer();                 → lo que pide la dirección, ya validado (lo que falta no está)
//                   Versiones.montar('malla', () => ajustes);   → al terminar de cargar, para que los enlaces lleven los ajustes; a null no se escriben
//                   Versiones.cambia();                         → cada vez que cambie algo
//                   Versiones.texto(valor)                      → un ajuste tal como se escribe en la dirección
const Versiones = (() => {
  const LISTA = [
    { id: 'malla', nombre: 'Malla', carpeta: '' },
    { id: 'voxels', nombre: 'Voxels', carpeta: 'voxels/' },
    { id: 'realista', nombre: 'Realista', carpeta: 'realista/' }
  ];
  const uno = (...v) => t => v.includes(t) ? t : undefined;
  const num = (a, b) => t => t !== '' && isFinite(+t) ? Math.min(b, Math.max(a, +t)) : undefined;
  const PARAMS = {
    scene: uno('mar', 'piscina', 'rocas'), light: uno('dia', 'tarde', 'ocaso', 'tormenta'), mode: uno('cam', 'touch', 'move'),
    wind: num(0, 1.6), swell: num(0, 2), foam: num(0, 2), dir: num(0, 360),
    rain: t => t === '0' ? false : t === '1' ? true : undefined, sound: t => t === '0' ? false : t === '1' ? true : undefined,
    q: t => ['0', '1', '2'].includes(t) ? +t : undefined,
    cam: t => { const v = t.split(',').map(Number); return v.length == 3 && v.every(isFinite) ? v : undefined; }
  };
  const texto = v => typeof v == 'boolean' ? +v : typeof v == 'number' ? +v.toFixed(2) : Array.isArray(v) ? v.map(x => +x.toFixed(3)).join(',') : v;
  let actual = null, ajustes = null, enlaces = [], espera = 0;
  // la dirección de ahora con los ajustes al día; conserva los demás parámetros (los de pruebas)
  function busqueda() {
    if (!ajustes) return location.search; // aún cargando: se lleva lo que ya traía la dirección
    const q = new URLSearchParams(location.search), a = ajustes();
    for (const k in PARAMS) if (a[k] == null) q.delete(k); else q.set(k, texto(a[k]));
    return '?' + q.toString().replace(/%2C/g, ',');
  }
  const enlaza = () => enlaces.forEach(([a, v]) => { a.href = (actual == 'malla' ? './' : '../') + v.carpeta + busqueda(); });
  // las pestañas salen en cuanto carga este archivo, sin esperar al agua: si el agua tarda o falla, se puede pasar a otra versión
  function pinta(id) {
    if (actual) return;
    actual = id;
    const css = document.createElement('style');
    css.textContent = `#versiones{display:inline-flex;gap:2px;margin-top:8px;padding:3px;border-radius:11px;background:rgba(4,28,34,.62);pointer-events:auto;font-size:14px}
#versiones>*{display:grid;place-items:center;min-height:36px;padding:0 13px;border-radius:8px;color:#cfe6e8;text-decoration:none}
#versiones>a:hover{background:rgba(255,255,255,.1)}
#versiones>[aria-current]{background:var(--sup,#6fe0d6);color:var(--onsup,#03282d);font-weight:500}
#versiones>a:focus-visible{outline:2px solid #fff;outline-offset:1px}`;
    document.head.appendChild(css);
    const nav = document.getElementById('versiones'); nav.setAttribute('aria-label', 'Versión');
    LISTA.forEach(v => {
      const e = document.createElement(v.id == actual ? 'span' : 'a'); e.textContent = v.nombre; nav.appendChild(e);
      if (v.id == actual) e.setAttribute('aria-current', 'page'); else enlaces.push([e, v]);
    });
    // la cámara puede moverse sin avisar: el enlace se rehace justo antes de usarlo
    ['pointerdown', 'focusin', 'click'].forEach(t => nav.addEventListener(t, enlaza, true));
    enlaza();
  }
  const carpeta = location.pathname.match(/\/oleaje\/(?:(voxels|realista)\/)?(?:index\.html)?$/);
  if (carpeta) pinta(carpeta[1] || 'malla');
  return {
    texto,
    leer() {
      const q = new URLSearchParams(location.search), r = {};
      for (const k in PARAMS) { const v = q.has(k) ? PARAMS[k](q.get(k)) : undefined; if (v !== undefined) r[k] = v; }
      return r;
    },
    montar(id, fn) { ajustes = fn; pinta(id); enlaza(); },
    cambia() {
      if (!ajustes) return;
      clearTimeout(espera); // agrupa los cambios seguidos de un deslizador
      espera = setTimeout(() => { enlaza(); try { history.replaceState(history.state, '', busqueda()); } catch (e) {} }, 250);
    }
  };
})();
