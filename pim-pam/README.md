# Pim, pam

Un punto de ping-pong de tres segundos contado en un minuto. Está en la **fase 3**. El contacto ya está pintado (`index.html`) y los dos jugadores se mueven, de momento en gris (`jugadores.html`). Falta juntarlo todo, y por eso todavía no sale en la portada.

Arrastra para girar, rueda o pellizco para acercarte. «Tiempo» recorre el golpe, «Pincel» cambia el grosor y «Por dentro» corta la pala y la pelota por la mitad. El sonido entra apagado. Con teclado: flechas, `+`, `-` y Espacio.

## Cómo se pinta

- Cada pincelada está clavada en una superficie 3D y toma una sola luz, la de su centro, como en [Alguien estuvo aquí](../cueva/). Por eso las sombras avanzan a brochazos.
- Van en orden progresivo: las primeras cubren todo y cada una nueva cae en el hueco más grande. Así el pincel pasa de gordo a fino sin saltos. Lo decide la velocidad del tiempo: cuanto más despacio, más fino.
- En el contorno, la pincelada corre a lo largo del borde. Lo que se mueve deprisa se arrastra.
- La estela de la pelota es una única pincelada.

## El contacto

- `golpe.js` lo simula a pasos de una millonésima de segundo: un muelle con amortiguador hacia dentro y otro a lo largo de la goma, que agarra hasta donde da el rozamiento.
- La pelota entra a 5,3 m/s con 32 vueltas por segundo. El giro se para a los 0,28 ms y sale al revés, con 55, a 23 m/s.
- La entrada y la salida son las del punto real, según el ajuste de `taller/punto.py` (los autores de TT4D estiman la salida en 20 m/s). Todo el efecto se toma como liftado, aunque el real lleva algo de lateral. Las constantes del muelle y la velocidad de la pala (19,2 m/s) están ajustadas para que cuadren: no son medidas.
- Cómo se reparte el hundimiento entre la goma, la pelota y la madera, el temblor de después y el polvo están puestos a ojo.
- Los arcos que se abren desde el golpe son el sonido, a 343 m/s y en la misma escala de tiempo.
- «Su cerebro todavía no lo sabe» sale entre 3,5 y 12 ms después del golpe. Un toque en la muñeca tarda unos 20 ms en llegar a la corteza ([potenciales evocados](https://en.wikipedia.org/wiki/Somatosensory_evoked_potential)).

## Los jugadores

- El movimiento es el del punto: las rotaciones de 22 articulaciones por jugador, a 30 fotogramas por segundo, suavizadas y pasadas a 120.
- Los datos salen de un vídeo de una sola cámara, y la posición del cuerpo baila hasta medio metro. Está corregida: los pies casi no resbalan y la mano llega a la pelota en cada golpe.
- En los golpes, la pala lleva la velocidad y la inclinación que pide la pelota; los datos no traen la pala. El agarre es el clásico, sacado de fotos: la hoja sigue al antebrazo (unos 20°), el índice va por el borde de una goma y el pulgar se apoya en la otra. Entre golpe y golpe, la muñeca apenas se aparta de ahí.
- El vuelo sigue las leyes del aire y del efecto, ajustado a la pelota vista: se aparta de ella unos 5 a 11 cm.
- Los datos acaban medio segundo después del golpe. Lo que pasa luego, los botes y cómo se recogen los dos, es inventado.

## Archivos

- `js/pintor.js`: el pintor, en WebGL2 y sin dependencias.
- `js/golpe.js`: el golpe, función pura del instante `t`. `ritmo(t)` es cuánto corre el tiempo.
- `js/punto.js`: el vuelo de la pelota, golpe a golpe y bote a bote. Lo hace el taller.
- `js/cuerpos.js`: dónde está cada hueso en el instante `t`.
- `js/boceto.js`: el visor en gris de `jugadores.html`.
- `js/sonido.js`: el sonido, sintetizado.
- `js/prueba.js`: cámara, mandos y reloj.
- `datos/`: mallas, pinceladas y movimiento. Los hace el taller, que necesita Python con numpy, scipy y numba, Node, una copia de [MakeHuman](https://github.com/makehumancommunity/makehuman) y la muestra de TT4D:

```
python3 taller/mano.py ruta/makehuman/makehuman/data mano.npz
python3 taller/punto.py ruta/tt4d punto.npz js/punto.js
python3 taller/pinceladas.py mano.npz
python3 taller/jugadores.py ruta/makehuman/makehuman/data mano_reposo.npz ruta/tt4d punto.npz
```

## Qué es provisional

- En `index.html` el brazo sigue con un gesto inventado. El real está en `jugadores.html` y se junta en la fase 4.
- El contacto dura 1,5 ms (entre 1,3 y 1,8 según [este estudio](https://www.mdpi.com/2076-3417/9/1/158)).

## Material ajeno

- La mano y los cuerpos parten de la malla base de MakeHuman (CC0).
- El punto sale de [TT4D](https://github.com/Nimsi123/tt4d) (Rahmanian y otros, 2026), con licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es): los últimos golpes del clip `32iAEvEyTmw_296410_297020`. `js/punto.js` y `datos/jugadores.*` son datos suyos modificados, así que llevan esa misma licencia: se pueden compartir citando la fuente, sin uso comercial.
