# No despiertes al monstruo

Se roban tesoros arrastrándolos hasta el saco sin despertar al monstruo. Solo (60 s, plantarse o seguir) o en grupo (tras cada tesoro se pasa el móvil; pierde quien lo despierte).

- `index.html`, `estilo.css`: pantalla, paneles de inicio, turno y final.
- `js/juego.js`: todo lo demás. Dibujos en lienzo y sonidos con Web Audio, sin archivos de fuera.
- `pruebas/pagina.cjs`: juega una partida en un navegador sin ventana y saca la captura.

## Lo que no se ve a primera vista

- **Ruido**: suma lo que se arrastra deprisa (según el objeto), los choques y el micrófono. Lo sumado entra poco a poco, así siempre se ven los avisos (ronquido raro, se rasca, un ojo) antes de despertar. Cada tesoro robado lo vuelve más sensible.
- **Micrófono**: solo se mide el volumen; no se graba ni se envía. Calibra 2 s el ruido de la sala y no escucha mientras suena el propio juego. Sin permiso se juega solo con el tacto.
- **Récord**: `localStorage`, `cacharros.monstruo.record`.
- Vibra solo donde hay `navigator.vibrate` (iPhone no).

## Prueba de estilo

`prueba/` es un ensayo en 3D (three.js de `vendor/`): ojo, pelo por capas y farolillo que sigue al dedo. No está en la lista ni cambia el juego.
