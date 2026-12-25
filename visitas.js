// Cuenta la visita en GoatCounter sin cargar código de fuera. Lo usan las demos con cámara: su política de seguridad
// solo deja salir hacia https://cacharros.goatcounter.com/count. Se envía lo que hay en `datos` y nada más.
(() => {
  if (location !== parent.location || !/^https?:$/.test(location.protocol) || /(localhost$|^127\.|^10\.|^172\.(1[6-9]|2\d|3[01])\.|^192\.168\.|^0\.0\.0\.0$)/.test(location.hostname)) return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch { /* sin memoria: se cuenta igual */ }   // lo activa abrir la portada con #toggle-goatcounter
  const cuenta = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', cuenta);
    const datos = { p: location.pathname, t: document.title, r: document.referrer, s: screen.width, q: location.search, b: navigator.webdriver ? 153 : 0, rnd: Math.random().toString(36).slice(2, 7) };
    navigator.sendBeacon?.('https://cacharros.goatcounter.com/count?' + new URLSearchParams(datos));
  };
  document.addEventListener('visibilitychange', cuenta); cuenta();
})();
