// Cuenta la visita en GoatCounter sin cargar código de fuera. Lo usan la entrada de Cacharros, las demos con cámara y las que llevan cacharro.js.
// La entrada lo necesita así porque dentro lleva también las de cámara: su política de seguridad solo deja salir hacia
// https://cacharros.goatcounter.com/count, y no puede haber código de fuera en la página que las rodea. Se envía lo que hay en `datos` y nada más.
// Visita(ruta, título): para contar desde la llegada el cacharro que lleva dentro.
(() => {
  // Abrir la portada con #toggle-goatcounter deja de contar este navegador, o vuelve a contarlo
  if (location.hash === '#toggle-goatcounter') try { const no = localStorage.getItem('skipgc') !== 't'; no ? localStorage.setItem('skipgc', 't') : localStorage.removeItem('skipgc'); alert(no ? 'Tus visitas ya no se cuentan en este navegador.' : 'Tus visitas se cuentan en este navegador.'); } catch { /* sin memoria no se puede */ }
  if (location !== parent.location || !/^https?:$/.test(location.protocol) || /(localhost$|^127\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|^192\.168\.|^0\.0\.0\.0$)/.test(location.hostname)) return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch { /* sin memoria: se cuenta igual */ }
  const envia = (p, t) => {
    const datos = { p, t, r: document.referrer, s: screen.width, q: location.search, b: navigator.webdriver ? 153 : 0, rnd: Math.random().toString(36).slice(2, 7) };
    navigator.sendBeacon?.('https://cacharros.goatcounter.com/count?' + new URLSearchParams(datos));
  };
  window.Visita = envia;
  const cuenta = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', cuenta);
    envia(location.pathname, document.title);
  };
  document.addEventListener('visibilitychange', cuenta); cuenta();
})();
