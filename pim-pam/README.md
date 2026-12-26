# Pim, pam

Un punto de ping-pong de tres segundos contado en 30, pintado al óleo en 3D. Al acabar, la cámara es tuya.

**Verlo:** https://chuchivic.github.io/cacharros/pim-pam/

`jugadores.html` enseña el movimiento sin pintar.

## Cámara libre

Empieza sola al terminar la película, o cuando arrastras o pulsas «Cámara libre». El punto se repite sin parar, con el tiempo frenado en el golpe.

| | Ratón y teclado | Dedos |
|---|---|---|
| Girar | Arrastrar, flechas | Un dedo |
| Acercarse | Rueda, `+` y `-` | Pellizcar |
| Desplazarse | Botón derecho, `W` `A` `S` `D`, `Q` y `E` | Dos dedos |
| Parar | Espacio | ▶ |

- Cuatro vistas: la grada, el golpe, la pelota (la cámara va con ella) y los ojos de quien devuelve.
- «Tiempo» recorre el punto, «Pincel» cambia el grosor y «Por dentro» corta la pala y la pelota por la mitad.
- Si el aparato no llega, baja la calidad sola. Con «reducir movimiento», la película va a planos fijos.

## La película

| En pantalla | En el punto | Qué pasa |
|---|---|---|
| 3 s | — | A oscuras: el peloteo solo se oye. La lámpara parpadea y se enciende. Sin sonido, poco más de un segundo |
| 1,5 s | 0,7 s | Bota y el rival golpea: pim |
| 3 s | 0,55 s | La cámara viaja pegada a la pelota, de una pala a la otra |
| 6 s | 0,1 s | El tiempo se frena. Las pinceladas de la sala se sueltan y las lámparas se apagan |
| 3,5 s | 1,6 ms | El golpe: la pala pasa casi plana por encima. El remolino gira azul, se congela y sale al revés, encendido. Es la única luz |
| 7,5 s | 0,3 s | La pelota sale dando vueltas y se lleva el fuego: el cometa cruza la mesa y la sala se repinta a su paso |
| 1,5 s | 1 s | El rival no llega. Vuelve la luz y quedan huellas de oro |
| 5 s | 2,7 s | Se apaga y se repite entero, a su velocidad y en un solo plano |

De pie, el móvil lleva otros planos al principio y al final.

## Cómo se pinta

- Cada pincelada está clavada en una superficie 3D y toma una sola luz, la de su centro, como en [Alguien estuvo aquí](../cueva/). Por eso las sombras avanzan a brochazos.
- Van en orden progresivo: las primeras cubren todo y cada una nueva cae en el hueco más grande. Así el pincel pasa de gordo a fino sin saltos. Lo decide la velocidad del tiempo: cuanto más despacio, más fino.
- En el contorno, la pincelada corre a lo largo del borde. Lo que se mueve deprisa se arrastra.
- La estela de la pelota es una única pincelada, y cada golpe empieza una nueva.
- Los dos jugadores son el mismo cuerpo, con 30.000 pinceladas colgadas de sus huesos. Cada uno lo tiñe de sus colores.
- Hay dos lámparas, una sobre cada mitad de la pista, y cada una da su sombra.
- El remolino está hecho con pinceladas de la propia sala: casi la mitad se suelta y vuela hasta el golpe. Gira en el sentido de la pelota, exagerado, y se para cuando ella se para. Solo sale con el tiempo frenado.
- El giro se lee en dos cosas: el brochazo rojo que la goma le deja a la pelota, que da vueltas con ella, y los hilos que la rodean, más largos cuanto más gira.
- El cometa son esas mismas pinceladas: parte se va detrás de la pelota y cada una cae en su sitio cuando la pelota pasa por allí. Las huellas de oro también son pinceladas de la mesa y del suelo.
- El remolino y la pelota encendida alumbran de verdad: tiñen la pelota, la pala, el brazo y el suelo.
- De cerca, el cuerpo se queda en penumbra para que manden la mano y la pelota.

## El contacto

- `golpe.js` lo simula a pasos de una millonésima de segundo: un muelle con amortiguador hacia dentro y otro a lo largo de la goma, que agarra hasta donde da el rozamiento.
- Es un topspin: la pala va muy tumbada, 52° pasada la vertical, y barre hacia delante y hacia arriba por encima de la pelota. Se sigue cerrando mientras roza.
- La pelota entra a 5,3 m/s con 32 vueltas por segundo. El giro se para a los 0,44 ms y sale al revés, con 117, a 23 m/s. En el contacto solo da una décima de vuelta: el giro se ve justo después.
- Las velocidades de entrada y salida son las del punto real, según el ajuste de `taller/punto.py` (los autores de TT4D estiman la salida en 20 m/s). El efecto de salida no: TT4D estima 55 vueltas por segundo, y aquí se usan las 117 que [Kidokoro y otros (2022)](https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi.dedup.....9a599a75e924c989a2c8cefc2f2c9f89) midieron de media en topspines de derecha. El vuelo sigue siendo el del punto real.
- El ángulo de la pala es una elección. Con un contacto en un solo punto, esa velocidad y ese giro pedirían una pala menos tumbada, de unos 30°. Para que cuadre con 52°, parte del empuje viene del borde del hoyo que la pelota hace en la goma, y ese empuje no da giro. Esa parte, las constantes del muelle y la velocidad de la pala (20,4 m/s) están ajustadas: no son medidas.
- Al tocar la pelota, la muñeca va doblada unos 31° hacia atrás y cae unos 24° hacia el meñique, con el codo a 40°. La pala sigue la línea del brazo y apunta hacia un lado. En siete jugadores de primer nivel, [Bańkosz y Winiarski (2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7238326/) miden 48° de muñeca de media, entre 6° y 89° según quién, y 44° de codo.
- La caída hacia el meñique es más de lo medido: en [otro estudio](https://pmc.ncbi.nlm.nih.gov/articles/PMC7459798/) son unos 15°. Es lo que hace falta para que una pala tan tumbada llegue a este brazo.
- El tronco también se inclina más que en ese estudio.
- Cómo se reparte el hundimiento entre la goma, la pelota y la madera, el temblor de después y el polvo están puestos a ojo.
- Los arcos que se abren desde el golpe son el sonido, a 343 m/s y en la misma escala de tiempo.
- «Su cerebro todavía no lo sabe» sale entre 3,5 y 12 ms después del golpe. Un toque en la muñeca tarda unos 20 ms en llegar a la corteza ([potenciales evocados](https://en.wikipedia.org/wiki/Somatosensory_evoked_potential)).

## Los jugadores

- Del punto real salen la pelota, cuándo y dónde le pega cada uno y por dónde anda. El cuerpo no: los datos vienen de un vídeo de una sola cámara, tiemblan y repiten fotogramas.
- El cuerpo lo calcula `taller/gesto.py`. Busca el movimiento más suave en el que la pala pasa por la pelota con su inclinación y su velocidad, los pies pisan sin resbalar y nada se atraviesa.
- Por el camino pasa por posturas medidas en jugadores de primer nivel: los ángulos y los tiempos del armado, el golpe y el final, de [Bańkosz y Winiarski (2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7238326/) y de [otro estudio suyo](https://pmc.ncbi.nlm.nih.gov/articles/PMC7459798/). No los clava: son una guía. El reparto exacto entre ellos está ajustado a ojo.
- El cuerpo elegido está guardado en `taller/cuerpo.npz`, y encima se calcula solo el brazo de la pala. Sin ese fichero sale un cuerpo parecido, pero no el mismo.
- El golpe sube desde el suelo: primero la cadera, luego los hombros y al final el brazo y la muñeca. La clavícula acompaña al brazo.
- La cabeza sigue la pelota, se queda quieta en el golpe y después sube la vista hacia la mesa. Es lo que [Shinkai y otros (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9152157/) vieron en jugadores expertos.
- En los golpes, la pala lleva la velocidad y la inclinación que pide la pelota; los datos no traen la pala. El agarre es el clásico, sacado de fotos: el índice va por el borde de una goma y el pulgar se apoya en la otra. En cada golpe la muñeca se carga hacia atrás y se suelta.
- El vuelo sigue las leyes del aire y del efecto, ajustado a la pelota vista: se aparta de ella unos 5 a 11 cm.
- Los datos acaban medio segundo después del golpe. Lo que pasa luego, los botes y cómo se recogen los dos, es inventado, y también los pasos de cada uno.

## Archivos

- `js/pintor.js`: el pintor, en WebGL2 y sin dependencias.
- `js/golpe.js`: el golpe, función pura del instante `t`. `ritmo(t)` es cuánto corre el tiempo.
- `js/punto.js`: el vuelo de la pelota, golpe a golpe y bote a bote. Lo hace el taller.
- `js/escena.js`: todo lo que hay en la pista en el instante `t`. Junto al golpe, la pala la lleva la simulación; el resto del tiempo, la mano.
- `js/cuerpos.js`: dónde está cada hueso en el instante `t`.
- `js/boceto.js`: el visor en gris de `jugadores.html`.
- `js/sonido.js`: el sonido, sintetizado.
- `js/obra.js`: el reloj, la película, la cámara libre, los mandos y las frases.
- `datos/`: mallas, pinceladas y movimiento. Los hace el taller, que necesita Python con numpy, scipy, numba y jax, Node, una copia de [MakeHuman](https://github.com/makehumancommunity/makehuman) y la muestra de TT4D:

```
python3 taller/mano.py ruta/makehuman/makehuman/data mano.npz
python3 taller/punto.py ruta/tt4d punto.npz js/punto.js
python3 taller/jugadores.py ruta/makehuman/makehuman/data mano_reposo.npz punto.npz
python3 taller/pinceladas.py mano.npz mano_cuerpo.npz
```

## Qué es provisional

- Cómo llega la pelota antes del primer bote también es inventado: los datos empiezan ahí.
- El contacto dura 1,6 ms (entre 1,3 y 1,8 según [este estudio](https://www.mdpi.com/2076-3417/9/1/158)).

## Material ajeno

- La mano y los cuerpos parten de la malla base de MakeHuman (CC0).
- El punto sale de [TT4D](https://github.com/Nimsi123/tt4d) (Rahmanian y otros, 2026), con licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es): los últimos golpes del clip `32iAEvEyTmw_296410_297020`. `js/punto.js` son datos suyos modificados, y `datos/jugadores.*` se calcula a partir de ellos, así que llevan esa misma licencia: se pueden compartir citando la fuente, sin uso comercial.
