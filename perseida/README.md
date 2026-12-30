# Perseida

Julio de 1479. El cometa Swift-Tuttle pasa cerca del Sol y suelta polvo. Tú vas sentado en una de esas piedrecitas, del tamaño de una lenteja, aunque a tu escala es una roca de metro y pico. Los años corren en el reloj hasta la noche del 12 de agosto de 2026, la Tierra se te cruza delante y entras en la atmósfera a 59 km/s. Ardes un segundo y medio, contado a cámara lenta, y te apagas. Abajo, en una era sobre un pueblo, una niña te ha visto y pide un deseo. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![Mirando atrás al entrar: las otras Perseidas salen todas de un mismo punto](docs/atras.jpg)

No hay que hacer nada hasta el final; conviene mirar alrededor, también hacia atrás. En la era siguen cayendo estrellas fugaces: **se señalan con el mando mientras duran** y cada una es un deseo.

![La era, el pueblo y la niña](docs/era.jpg)

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás (texturas de la Tierra, mallas y sonido) se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje entero, dos ritmos, la era con las estrellas que se señalan y el sonido | Hecha. Probada en pantalla, con capturas en un navegador sin ventana; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, vibración, volumen y si se acierta a señalar | Pendiente |

Los fps, el mareo, la vibración, el volumen y lo fácil que es señalar una estrella **no están comprobados en el dispositivo**. En pantalla, el viaje se dibuja con entre 7 y 17 llamadas.

**Abrirlo:** https://cacharros.eu/perseida/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Mirar | Mover la cabeza | Arrastrar |
| Pedir un deseo (en la era) | Señalar una estrella fugaz con cualquiera de los mandos | Tocarla, o mirarla y pulsar Espacio |
| Repetir al final | Gatillo | Espacio o un toque |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / sonido / salir | | R / M / Esc |

El reloj de la muñeca izquierda dice el año, luego la distancia o la altura y la velocidad, y en la era la hora y los deseos.

| Ritmo | Hasta la era | La vista |
|---|---|---|
| A tope | 56 s | No gira nunca. Al arder se cierra un poco |
| Con calma | 82 s | La aproximación y la entrada van más despacio, y al arder se cierra más |

Luego, la era: casi un minuto, o menos si se piden cinco deseos.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?modo=tope` o `calma` entra directamente en pantalla · `?u=40` empieza en ese segundo del viaje · `?escala=0.8` resolución en las gafas.

## El viaje

Segundos a tope (`T` en `js/viaje.js`).

| Segundos | Qué pasa |
|---|---|
| 0 - 5 | Junto al núcleo del cometa, con sus chorros de gas, la coma y las colas hacia el lado contrario al Sol |
| 5 - 15 | Los años corren de 1479 a 2026 y el cometa se va. Alrededor, otros granos brillan al girar |
| 15 - 34 | La Tierra crece desde un puntito: media de día y media de noche, con las luces de las ciudades. El Sol se pone tras ella a unos 130 km |
| 34 - 52 | La entrada, a cámara lenta: a 112 km empieza a brillar, a 100 km está al rojo, suelta chispas y deja la estela. Otras Perseidas se encienden a tu lado |
| 52 - 55 | Se acaba la piedra: un fogonazo suave y oscuridad |
| 55 - 112 | La era: la estela que dejaste sigue en el cielo, la niña la señala y caen más |

**Lo que es cierto:** la velocidad (59 km/s), la altura a la que brillan y se apagan (de unos 110 a 80 km), que duran alrededor de un segundo, el cometa y los años en que pasó, que salen todas de un punto de Perseo porque viajan en paralelo, que la luz del aire a unos 95 km es verde, que entran por el lado de la Tierra donde está amaneciendo y que los meteoros grandes dejan un rastro verde que el viento retuerce durante unos minutos. La noche del 12 al 13 de agosto de 2026 hubo luna nueva. **Lo que no:** el tamaño (tú eres diminuto), los continentes, que se vean las demás tan cerca y que en la era caiga una cada pocos segundos.

## Cómo está hecho

- Quien mira está siempre en el origen y no gira: lo que se mueve es el mundo.
- `js/viaje.js`: el guion, sin gráficos (se mide desde Node). La distancia que queda baja deprisa al principio, de modo que la Tierra dobla su tamaño cada segundo, y al final va a velocidad fija. De ahí salen la altura, el calor y lo que queda de piedra.
- `js/tierra.js`: el cielo, en un solo sombreador. La Tierra no es una malla: el sombreador corta el rayo con una esfera de radio 1 (en radios terrestres) y se dibuja igual a tres millones de km que a 80. Lleva el color de día con nubes y las luces de noche, que se pintan al cargar; la atmósfera según lo cerca que pasa el rayo de la superficie; el airglow verde; el Sol, y la Vía Láctea. De cerca, los pueblos los pone el sombreador, en km sobre el plano del punto de llegada, y `fwidth` los suaviza para que no parpadeen. Las estrellas son puntos que se apagan detrás de la Tierra y, en la era, bajo el horizonte.
- `js/mota.js`: la piedra (una esfera abollada con la parte de arriba llana para sentarse), el resplandor de delante, la estela, las chispas y el aire que se enciende. Las chispas y el aire no guardan estado: cada una sabe dónde está por la hora y su número.
- `js/cometa.js`: el núcleo y sus chorros, la coma y las colas, que son láminas que siempre dan la cara. Se dibuja a 1.600 m y se encoge para alejarse.
- `js/enjambre.js`: los otros granos y las otras Perseidas.
- `js/era.js`: el terreno (la era está al borde de la loma para que se vea el pueblo), el pueblo, la silla, la niña, el farol, el rastro que queda en el cielo y las Perseidas que se señalan. Al llegar, el cielo gira para que Perseo salga por el noreste.
- `js/jugador.js`, `js/manos.js`, `js/obra.js`, `js/fps.js`: la cabeza y el fundido, las manos con el reloj y los rayos de los mandos, las mallas de color liso y el medidor. `js/sonido.js`: todo el sonido, sintetizado.

**Contra el mareo:** la vista nunca gira ni se inclina sola, la piedra está a la vista hasta que se gasta, en la entrada la visión se cierra con el calor (más con calma) y el final es un fundido suave, sin parpadeos.

**Rendimiento:** el cielo sólo lee texturas donde hacen falta (la Vía Láctea dentro de su banda y la Tierra donde se ve), y todo lo que brilla se suma sin escribir profundidad.

## Licencia

Three.js (MIT) y Barlow Condensed (SIL Open Font License 1.1), incluidos en `vendor/`. Nada más viene de fuera.
