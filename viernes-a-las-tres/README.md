# Viernes, 15:00

Sales de trabajar un viernes a las tres por la fachada del rascacielos, sentado en tu silla de oficina, a casi 300 km/h. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![El primer salto](docs/salto.jpg)

Un viaje dura algo más de un minuto: la oficina, el edificio que se inclina, la bajada, un salto entre dos torres, la planta de reuniones por dentro, el último trampolín y el mar.

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, sonido y música, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje completo, dos velocidades, sonido y música | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, vibración | Pendiente |

Los fps, el mareo, la vibración y el volumen **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/viernes-a-las-tres/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Girar | Inclinar el cuerpo (o la palanca) | A y D, o flechas |
| Frenar | Bajar las manos junto a la silla (o el agarre). Con una sola, además gira | S |
| Planear en los saltos | Abrir los brazos | W |
| Adelantar la espera, o repetir al final | Gatillo | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Al flotar salen solas; a mitad, mantener B o Y (el viaje se para). Se coge el objeto y se sujeta | |
| Empezar otra vez / música / salir | | R / M / Esc |

Los mandos no hacen falta: con inclinarse basta. El reloj de la muñeca izquierda da la hora y los km/h.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?s=900` empieza en ese metro de la pista · `?modo=gas` o `calma` entra directamente en pantalla · `?musica=0` · `?escala=0.8` resolución en las gafas.

## Cómo está hecho

- `js/pista.js`: el trazado, un perfil de ángulos de bajada. Los saltos son parábolas. También dice dónde van pórticos, archivadores y góndolas.
- `js/viaje.js`: tiempos, velocidad y avisos de lo que pasa. Ni él ni la pista usan gráficos, así que el viaje se mide desde Node.
- `js/torre.js`: el cristal. Las oficinas que se ven debajo no existen: el sombreador cruza cada rayo con una caja por ventana. Las juntas se difuminan con la velocidad, para que no parpadeen.
- `js/ciudad.js`: unas 2.000 torres en una llamada, el suelo y el mar.
- `js/oficina.js`, `js/silla.js`, `js/particulas.js`, `js/sonido.js`: lo que dicen sus nombres.
- `js/jugador.js`: la cabeza, el recentrado y la lectura del cuerpo.

**Contra el mareo:** la vista nunca gira ni se inclina sola, el asiento va siempre derecho (sólo la base se adapta a la fachada), la silla se ve en todo momento y el modo «Con calma» va a la mitad y cierra la visión al correr.

Con el emulador: hasta unas 50 llamadas de dibujo y 190.000 triángulos con los dos ojos.
