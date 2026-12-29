# No despiertes al monstruo

Se roban tesoros arrastrándolos hasta el saco sin despertar al monstruo. Solo (60 s, plantarse o seguir) o en grupo (tras cada tesoro se pasa el móvil; pierde quien lo despierte).

- `index.html`, `estilo.css`: pantalla, paneles de inicio, turno y final.
- `js/juego.js`: la partida, el micrófono, los sonidos (Web Audio), los tesoros, el saco y las ondas de ruido, en un lienzo transparente.
- `js/cueva.js`: detrás, la cueva en 3D con three.js (`vendor/`): pelo por capas, ojos, monedas y farolillo. Baja la calidad si el móvil va lento. Sin WebGL, `juego.js` pinta un monstruo plano.
- `pruebas/pagina.cjs`: juega una partida en un navegador sin ventana y saca la captura.

## Lo que no se ve a primera vista

- **Ruido**: suma lo que se arrastra deprisa (según el objeto), los choques y el micrófono. Lo sumado entra poco a poco, así siempre se ven los avisos (ronquido raro, se rasca, un ojo) antes de despertar. Cada tesoro robado lo vuelve más sensible.
- **Micrófono**: solo se mide el volumen; no se graba ni se envía. Calibra 2 s el ruido de la sala y no escucha mientras suena el propio juego. Sin permiso se juega solo con el tacto.
- **Récord**: `localStorage`, `cacharros.monstruo.record`.
- Vibra solo donde hay `navigator.vibrate` (iPhone no).
