// La línea única de un cacharro: enlace de volver, compartir, el siguiente al acabar y el contador de visitas.
// <script src="../cacharro.js" defer></script>
// Lo que se le ponga se lo pasa a quien toque:
//   data-final="#fin"      tiene un final: el siguiente sale al verse ese elemento, y no por tiempo (siguiente.js)
//   data-dentro="main"     es una página que se lee: el siguiente va ahí dentro, al final (siguiente.js)
//   data-en="#fin"         además, un botón de compartir ahí; con data-icono, solo el dibujo (compartir.js, que explica las demás)
//   data-sin-visitas       no cuenta la visita
// Si la página ya tiene su <a class="volver">, se respeta. La plantilla está en plantilla/.
(() => {
  const yo = document.currentScript, base = new URL('./', yo.src), datos = { ...yo.dataset };
  const pon = f => { const s = document.createElement('script'); s.src = new URL(f, base); s.async = false; Object.assign(s.dataset, datos); document.head.append(s); };
  if (!document.querySelector('.volver')) {
    if (!document.querySelector('link[href*="volver.css"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('volver.css', base).href }));
    document.body.prepend(Object.assign(document.createElement('a'), { className: 'volver suelto', href: base.href, textContent: 'Cacharros' }));
  }
  if (!('sinVisitas' in datos)) pon('visitas.js');
  pon('compartir.js'); pon('siguiente.js');
})();
