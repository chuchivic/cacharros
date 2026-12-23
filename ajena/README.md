# Ajena

Mira tu mano por la cámara: ya no es la tuya. Es de relojería y se mueve como tú, falange a falange.

https://chuchivic.github.io/cacharros/ajena/

**Versión de prueba (fases 1 y 2).** Hay seguimiento, calibración, la mano de relojería completa, borrado de la mano real, puño de latón, dos manos a la vez y modo sin cámara. Faltan las otras cuatro manos (hueso, madera, porcelana y raíces), los gestos (separarla en piezas, notas, chasquido), el sonido, la cámara lenta y la foto o el vídeo.

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él ni se guarda. El modelo está en `vendor/`, y la política de seguridad de `index.html` impide que la página conecte con otros servidores.

## Cómo se maneja

- **Con cámara:** enseña la palma abierta unos 3 s para que la mida. Después, la mano se transforma de la muñeca a las yemas. Si no puedes abrirla, a los 14 s sigue con proporciones medias.
- **Fondo:** si la mano no está en la imagen durante el primer segundo, o si la mueves un poco, aprende lo que hay detrás y el borrado queda limpio. Si no, lo rellena con un difuminado.
- **Sin cámara:** la mano hace gestos; se gira arrastrando y se acerca con la rueda o dos dedos.
- **Barra de abajo:** aparece al mover el ratón o tocar. Cambia de cámara, vuelve a medir o sale.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos con MediaPipe, en su propio hilo. Se dibuja siempre el mismo fotograma que se ha medido, así que mano e imagen no se separan.
- `js/esqueleto.js` y `js/ajuste.js`: la mano como mecanismo de 28 giros y posiciones, con huesos de longitud fija y topes humanos. En cada medida se busca la postura que mejor cae sobre los puntos (Levenberg–Marquardt). También decide si es la derecha o la izquierda: gana la que mejor explica la imagen.
- `js/filtro.js`: filtro de Kalman por punto. Quieto, promedia; en un gesto, sigue a la medida. Viene de [Hilos](../hilos/).
- `js/observador.js`: lo que el modelo no dice. Movimiento del aparato, luz, color de piel, ruido de la cámara y los dos cantos del antebrazo, para centrar el puño.
- `js/silueta.js` y `js/sombreado.js`: el recorte de la mano, el fondo aprendido, el relleno y el dibujo del metal, en WebGL 2 y sin librerías 3D.
- `js/piezas.js` y `js/relojeria.js`: las 263 piezas, hechas por código en otro hilo con tus proporciones.
- `js/montaje.js`: dónde va cada pieza, cuánto gira cada engranaje, los tendones que se tensan y el desmontaje cuando se pierde la mano.
- `js/sincamara.js`: los gestos sin cámara.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Los puntos del modelo (rosa), la mano ajustada (azul), los ángulos (con `!` si están en el tope), el error, el temblor, el retardo y los fotogramas por segundo |
| `?nivel=0` a `3` | Fija la calidad; sin él, baja sola si el aparato no llega |
| `?dpr=1` | Fija la nitidez |

## Medidas

Con una mano 3D sintética pasada por el modelo de verdad a 30 fotogramas por segundo y 1280×720, y un vídeo real de lengua de signos (`asl`). La unidad es el largo de la palma, de la muñeca al nudillo del corazón: un 1 % es algo menos de 1 mm. Cada casilla da la mediana y el percentil 95.

| Vídeo | Mano dibujada frente al modelo | Frente a la articulación verdadera | Lo mismo, sin el desfase fijo |
|---|---|---|---|
| Quieta | 0,7 · 1,6 % | 4,2 · 14,8 % | 1,3 · 2,4 % |
| Abanico | 0,8 · 1,8 % | 4,2 · 14,8 % | 1,5 · 2,9 % |
| Pinza | 0,8 · 2,8 % | 4,3 · 14,7 % | 1,6 · 5,6 % |
| Puño | 1,5 · 7,5 % | 6,0 · 17,4 % | 2,3 · 13,0 % |
| Puño visto por el dorso | 1,8 · 5,0 % | 6,9 · 21,3 % | 3,7 · 19,8 % |
| Contar con los dedos | 1,5 · 7,8 % | 5,5 · 14,2 % | 2,4 · 10,5 % |
| Giro completo | 1,3 · 4,6 % | 5,2 · 16,4 % | 2,5 · 8,8 % |
| Movimiento rápido | 1,5 · 7,9 % | 5,5 · 17,8 % | 3,2 · 15,0 % |
| Un dedo tapado | 1,4 · 4,2 % | 5,4 · 18,5 % | 2,4 · 9,1 % |
| Vídeo real | 1,9 · 6,1 % | — | — |

El desfase fijo existe porque el modelo no llama nudillo al mismo punto que la malla: la muñeca le cae un 18 % más allá y los nudillos, entre un 10 y un 13 %. Se aprende en tres de los vídeos (calibración, giro y puño) y se descuenta en todos, así que en esos tres la última columna sale algo favorecida.

| | |
|---|---|
| Ángulos fuera de los topes humanos | 0 en todos los vídeos |
| Temblor en reposo | 0,46 px sin filtrar, 0,14 px dibujado |
| Retardo que añade el filtro | de 0 a 14 ms: menos en los gestos rápidos |
| Ajuste de la postura | de 0,2 a 0,8 ms |
| Analizar la imagen (luz, fondo, brazo) | de 1,4 a 3,3 ms |

**Los fotogramas por segundo y el retardo total en un aparato de verdad están por medir.** Las pruebas se han hecho sin tarjeta gráfica, y ahí va a unos 5. `?debug` los enseña.

## Límites

- Si sujetas algo o te tapas la mano con un objeto, el objeto se borra en parte con ella.
- En los puños cerrados muy deprisa el modelo tarda uno o dos fotogramas en ver el cierre, y la mano dibujada también.
- Sin fondo aprendido, el relleno tapa bien una pared lisa y mal un fondo con mucho dibujo.
- Si las dos manos se cruzan, cuál va delante se decide por su tamaño: puede fallar si están a la misma distancia.
- Con manga larga del color del fondo, el puño puede no encontrar los cantos del brazo y quedar descentrado.
- El encaje mide las proporciones en una sola vista: si la palma no está de frente al calibrar, salen cortas.

## Pruebas

Necesitan Node y Playwright. Desde esta carpeta:

- `node pruebas/graba.cjs datos [guion…]`: pasa la mano 3D (o `--real carpeta fps`, imágenes de verdad) por el modelo y guarda lo que ve junto a la verdad.
- `node pruebas/mide.mjs datos`: las tablas de arriba.
- `node pruebas/replay.cjs salida.jpg datos '[["puno",0,60,2]]' 10,20`: pasa lo grabado por la página, fotograma a fotograma, y hace capturas. Con `limpia` en la consulta solo se ve el borrado; con `sinmedir`, se salta la calibración.
- `node pruebas/estudio.cjs salida.jpg '[{"pose":"garra","gui":75}]'`: la mano en un plató.
- `node pruebas/app.cjs carpeta video.webm`: la página entera con una cámara fingida.

La mano 3D de las pruebas está en [Hilos](../hilos/).

## Licencias

- MediaPipe y su modelo de manos: Apache 2.0, en `vendor/mediapipe/LICENSE`.
- earcut: ISC, en `vendor/earcut/LICENSE`.
- Libre Caslon Display y Barlow Semi Condensed: OFL, en `vendor/fuentes/`.
