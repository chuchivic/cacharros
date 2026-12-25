# Pim, pam

Un punto de ping-pong de tres segundos contado en un minuto. Está en la **fase 2: el contacto**, que dura milésima y media y aquí ocupa veinte segundos. Faltan los jugadores, y por eso todavía no sale en la portada.

Arrastra para girar, rueda o pellizco para acercarte. «Tiempo» recorre el golpe, «Pincel» cambia el grosor y «Por dentro» corta la pala y la pelota por la mitad. El sonido entra apagado. Con teclado: flechas, `+`, `-` y Espacio.

## Cómo se pinta

- Cada pincelada está clavada en una superficie 3D y toma una sola luz, la de su centro, como en [Alguien estuvo aquí](../cueva/). Por eso las sombras avanzan a brochazos.
- Van en orden progresivo: las primeras cubren todo y cada una nueva cae en el hueco más grande. Así el pincel pasa de gordo a fino sin saltos. Lo decide la velocidad del tiempo: cuanto más despacio, más fino.
- En el contorno, la pincelada corre a lo largo del borde. Lo que se mueve deprisa se arrastra.
- La estela de la pelota es una única pincelada.

## El contacto

- `golpe.js` lo simula a pasos de una millonésima de segundo: un muelle con amortiguador hacia dentro y otro a lo largo de la goma, que agarra hasta donde da el rozamiento.
- La pelota entra a 9,3 m/s con 31 vueltas por segundo. El giro se para a los 0,27 ms y sale al revés, con 56, a 19,3 m/s.
- La entrada y la salida se parecen a las del punto real. Las constantes del muelle y la velocidad de la pala (17,9 m/s) están ajustadas para que cuadren: no son medidas.
- Cómo se reparte el hundimiento entre la goma, la pelota y la madera, el temblor de después y el polvo están puestos a ojo.
- Los arcos que se abren desde el golpe son el sonido, a 343 m/s y en la misma escala de tiempo.
- «Su cerebro todavía no lo sabe» sale entre 3,5 y 12 ms después del golpe. Un toque en la muñeca tarda unos 20 ms en llegar a la corteza ([potenciales evocados](https://en.wikipedia.org/wiki/Somatosensory_evoked_potential)).

## Archivos

- `js/pintor.js`: el pintor, en WebGL2 y sin dependencias.
- `js/golpe.js`: el golpe, función pura del instante `t`. `ritmo(t)` es cuánto corre el tiempo.
- `js/sonido.js`: el sonido, sintetizado.
- `js/prueba.js`: cámara, mandos y reloj.
- `datos/`: mallas y pinceladas. Las hace el taller, que necesita Python con numpy, scipy y numba, y una copia de [MakeHuman](https://github.com/makehumancommunity/makehuman):

```
python3 taller/mano.py ruta/makehuman/makehuman/data mano.npz
python3 taller/pinceladas.py mano.npz
```

## Qué es provisional

- El gesto del brazo es inventado. El real entra en la fase 3.
- El contacto dura 1,5 ms (entre 1,3 y 1,8 según [este estudio](https://www.mdpi.com/2076-3417/9/1/158)).

## Material ajeno

- La mano parte de la malla base de MakeHuman (CC0).
- Las velocidades y el efecto salen, redondeados, de un punto real reconstruido en [TT4D](https://github.com/Nimsi123/tt4d) (Rahmanian y otros, 2026; CC BY-NC-SA 4.0): el último golpe del clip `32iAEvEyTmw_296410_297020`. Sus datos no están copiados aquí.
