# Pim, pam

Un punto de ping-pong de tres segundos contado en un minuto. Está en la **fase 1: la prueba de estilo**, solo con la pala, la pelota y la mano, y por eso todavía no sale en la portada.

Arrastra para girar, rueda o pellizco para acercarte. «Tiempo» recorre el golpe y «Pincel» cambia el grosor. Con teclado: flechas, `+`, `-` y Espacio.

## Cómo se pinta

- Cada pincelada está clavada en una superficie 3D y toma una sola luz, la de su centro, como en [Alguien estuvo aquí](../cueva/). Por eso las sombras avanzan a brochazos.
- Van en orden progresivo: las primeras cubren todo y cada una nueva cae en el hueco más grande. Así el pincel pasa de gordo a fino sin saltos. Lo decide la velocidad del tiempo: cuanto más despacio, más fino.
- En el contorno, la pincelada corre a lo largo del borde. Lo que se mueve deprisa se arrastra.
- La estela de la pelota es una única pincelada.

## Archivos

- `js/pintor.js`: el pintor, en WebGL2 y sin dependencias.
- `js/golpe.js`: el golpe, función pura del instante `t`. `ritmo(t)` es cuánto corre el tiempo.
- `js/prueba.js`: cámara, mandos y reloj.
- `datos/`: mallas y pinceladas. Las hace el taller, que necesita Python con numpy, scipy y numba, y una copia de [MakeHuman](https://github.com/makehumancommunity/makehuman):

```
python3 taller/mano.py ruta/makehuman/makehuman/data mano.npz
python3 taller/pinceladas.py mano.npz
```

## Qué es provisional

- El gesto del brazo es inventado. El real entra en la fase 3.
- La goma todavía no se hunde: es la fase 2.
- El contacto dura 1,5 ms (entre 1,3 y 1,8 según [este estudio](https://www.mdpi.com/2076-3417/9/1/158)).

## Material ajeno

- La mano parte de la malla base de MakeHuman (CC0).
- Las velocidades y el efecto salen, redondeados, de un punto real reconstruido en [TT4D](https://github.com/Nimsi123/tt4d) (Rahmanian y otros, 2026; CC BY-NC-SA 4.0): el último golpe del clip `32iAEvEyTmw_296410_297020`. Sus datos no están copiados aquí.
