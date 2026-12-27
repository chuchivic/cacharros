// Va en la cabecera, antes que los módulos: al venir de otra experiencia, el navegador avisa nada más cargar de que se puede seguir dentro.
window.concedida = new Promise((ok) => navigator.xr?.addEventListener('sessiongranted', () => ok(true)));
// En el navegador de unas gafas no sale el aviso de «es de realidad virtual».
if (/OculusBrowser|Quest|Pico|VisionOS|Wolvic|Mobile VR/i.test(navigator.userAgent)) document.documentElement.classList.add('en-visor');
