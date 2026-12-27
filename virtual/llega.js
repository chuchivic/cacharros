// Va en la cabecera, antes que los módulos: al venir de otra experiencia, el navegador avisa nada más cargar de que se puede seguir dentro.
window.concedida = new Promise((ok) => navigator.xr?.addEventListener('sessiongranted', () => ok(true)));
