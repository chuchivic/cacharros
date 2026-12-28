# Ajena

Mira tu mano por la cámara: ya no es la tuya. Es de relojería, de hueso, de madera, de porcelana o de raíces, y se mueve como tú, falange a falange.

https://chuchivic.github.io/cacharros/ajena/

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él, salvo la foto o el vídeo que decidas enviar o guardar. El modelo está en `vendor/`, y la política de seguridad de `index.html` impide que la página conecte con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

## Cómo se maneja

- **Con cámara:** enseña la palma abierta unos 3 s para que la mida. No hace falta estirar los dedos del todo. Después, la mano se transforma de la muñeca a las yemas. Si no puedes abrirla, a los 14 s sigue con proporciones medias.
- **Cambiar de mano:** cierra el puño y ábrelo. Relojería, hueso, madera, porcelana, raíces y vuelta a empezar; cada mano cambia por su cuenta.
- **Porcelana:** se agrieta donde más la doblas y deja ver una luz dentro. Al soltar se cierra, y las roturas grandes quedan cosidas con oro alrededor de un minuto.
- **Raíces:** quieta, echa hojas y luego flores; al moverla se caen.
- **Notas:** toca cada yema con el pulgar. Suenan distinto según el material, y la mano izquierda, más grave.
- **En piezas:** junta pulgar e índice y tira. Al soltar se vuelve a montar. Si pellizcas encima de la otra mano, se abre la otra.
- **Chasquido o palmada:** chispas, polvo, astillas, esquirlas u hojas.
- **Foto, vídeo y cámara lenta:** en la barra de abajo. El vídeo dura 10 s como mucho. La cámara lenta graba 3 s, los repite a la cuarta parte y te da el vídeo.
- **Huesos:** toca uno, en la pantalla o con el índice de la otra mano, y dice su nombre.
- **Fondo:** deja la mano fuera de la imagen alrededor de un segundo y aprenderá lo que hay detrás, también tu cara. Si no lo ha visto nunca, copia trozos parecidos de alrededor.
- **Sin cámara:** la mano hace gestos; se gira arrastrando, se acerca con la rueda o dos dedos, se abre en piezas al mantener pulsado y suelta chispas con un toque.
- **Lista de gestos:** arriba a la izquierda, siempre a la vista con cámara y sin ella. Cambia con la mano puesta y marca lo que ya has probado. «Ocultar» la pliega y «¿Qué puedo hacer?» la devuelve.
- **Barra de abajo:** aparece al mover el ratón o tocar. En «Más» se cambia de cámara, se vuelve a medir, se quita el sonido o se sale.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos con MediaPipe, en su propio hilo. Sigue una sola mano, que cuesta la mitad, y mira de vez en cuando si hay otra. Se dibuja siempre el mismo fotograma que se ha medido, así que mano e imagen no se separan.
- `js/esqueleto.js` y `js/ajuste.js`: la mano como mecanismo de 28 giros y posiciones, con huesos de longitud fija y topes humanos. En cada medida se busca la postura que mejor cae sobre los puntos (Levenberg–Marquardt). También decide si es la derecha o la izquierda: gana la que mejor explica la imagen.
- `js/filtro.js`: filtro de Kalman por punto. Quieto, promedia; en un gesto, sigue a la medida. Viene de [Hilos](../hilos/).
- `js/flujo.js` y `js/flujo.worker.js`: cuánto se mueve cada zona de la imagen, en otro hilo y a la vez que se busca la mano. Así el fondo aprendido sigue por separado a la pared y a la cabeza.
- `js/observador.js`: lo que el modelo no dice. Luz, color de piel, ruido de la cámara y los dos cantos del antebrazo, para centrar el puño.
- `js/silueta.js` y `js/sombreado.js`: el recorte de la mano, el fondo aprendido, el relleno y el dibujo del metal, en WebGL 2 y sin librerías 3D.
- `js/clon.js` y `js/clon.worker.js`: de dónde copiar el fondo que tapa la mano, por zonas y en otro hilo.
- `js/piezas.js` y `js/relojeria.js`: las 263 piezas de la mano de relojería, hechas por código en otro hilo con tus proporciones.
- `js/bulto.js`, `js/hueso.js`, `js/madera.js`, `js/porcelana.js` y `js/raices.js`: las demás, esculpidas como volúmenes y convertidas en malla. La de hueso tiene los 27 huesos, el radio, el cúbito, ligamentos y tendones; sale de unas vendas. La de madera, de un puño torneado.
- `js/vida.js`: lo que cada mano recuerda. Cuánto se ha doblado cada articulación de porcelana, y qué hojas han brotado o van cayendo.
- `js/gestos.js`: toques, pellizco, chasquido y palmada, sacados de los puntos del modelo. Cuando el pulgar toca una yema, el ajuste también las junta en la mano dibujada.
- `js/particulas.js`: lo que salta.
- `js/lenta.js`: la cámara lenta. Guarda el vídeo ya sin tu mano y las posturas, y vuelve a calcular la mano en cada instante.
- `js/toma.js`: foto y vídeo.
- `js/tipos.js`: la lista de manos y su orden.
- `js/sonido.js`: clics, roces y crujidos calculados al momento con lo que gira cada articulación. Si no te mueves, no suena.
- `js/montaje.js`: dónde va cada pieza, cuánto gira cada engranaje, los tendones que se tensan y el desmontaje cuando se pierde la mano.
- `js/sincamara.js`: los gestos sin cámara.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Los puntos del modelo (rosa), la mano ajustada (azul), los ángulos (con `!` si están en el tope), el error, el temblor, el retardo y los fotogramas por segundo |
| `?nivel=0` a `3` | Fija la calidad; sin él, baja y sube sola según llegue el aparato |
| `?dpr=1` | Fija la nitidez |
| `?mano=hueso` | Con qué mano se empieza: `relojeria`, `hueso`, `madera`, `porcelana` o `raices` |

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

Cuánto tarda en medir la mano al empezar, con la palma hacia la cámara, en vertical y a 30 medidas por segundo:

| Vídeo | Antes | Ahora |
|---|---|---|
| Dedos algo vencidos hacia la cámara, como se enseña la mano sin pensar (`floja`) | nunca: a los 14 s seguía con proporciones medias | 3,0 s |
| Dedos estirados del todo (`calibra`) | no le bastaban los 4 s del vídeo | 3,1 s |

Falta probarlo con una mano de verdad en un móvil.

Los gestos, con vídeos sintéticos pasados por el modelo (`node pruebas/gestos.mjs datos 30`):

| | A 30 medidas por segundo | A 12 |
|---|---|---|
| Yema con yema, de frente | 4 de 4 | 4 de 4 |
| Yema con yema, por el dorso | 2 de 4 | 2 de 4 |
| Pellizcar, tirar y soltar | 1 de 1 | 1 de 1 |
| Chasquido | 2 de 2 | 1 de 2 |
| Palmada | 2 de 2 | 2 de 2 |
| Chasquidos o palmadas donde no los hay (22 vídeos) | 0 | 0 |
| Toques sueltos en los vídeos que no los buscaban (20) | 8 | 3 |

Entre las yemas dibujadas quedan 0,21 palmas cuando se tocan de verdad: el grueso de un dedo.

El borrado se mide con dos vídeos sintéticos en los que se conoce lo que tapa la mano. La diferencia media va de 0 a 255; «se nota» es la parte borrada que se aparta más de 30.

| Vídeo | Versión anterior | Esta |
|---|---|---|
| Mano delante de una cara, con cámara y cabeza en movimiento | 48,6 · se nota el 52 % | 20,5 · se nota el 23 % |
| Mano sobre un suelo de madera | 3,7 · 0 % | 3,8 · 0 % |

Al repetir la medida con las cinco manos, el de la cara ha dado 23,5 y el 25 %, lo mismo que la versión publicada justo antes.

Con la mano ya delante al encender la cámara no hay forma de saber qué tapa. Ahí se compara lo publicado antes con el relleno actual, que elige el color que manda a cada lado en vez de promediarlos:

| Vídeo | Antes | Ahora |
|---|---|---|
| Mano al borde de la cara | 35,6 · se nota el 48 % | 34,4 · se nota el 41 % |
| Mano tapando la cara entera | 39,5 · se nota el 43 % | 41,4 · se nota el 44 % |

En un móvil Android (Brave), cámara frontal, 720×1280 y con la batería al 2 %, **con la versión anterior a la actual**: de 5 a 17 medidas por segundo, 109–213 ms de retardo y un error del 2,7 al 3,6 % de la palma. Las peores cifras salían al cambiar de mano. Desde entonces se dibuja menos entre medida y medida cuando el modelo va lento; **falta medirlo en el móvil**.

## Límites

- Visto por el dorso, el pulgar queda tapado y no se oyen el anular ni el meñique.
- Con la mano en cuenco, el pulgar roza el índice y puede sonar una nota o abrirse la mano sin querer.
- En la palmada el modelo confunde las dos manos unas décimas de segundo y puede asomar un trozo de la tuya.
- Los gestos solo se han probado con manos sintéticas y un vídeo de lengua de signos.
- Si sujetas algo o te tapas la mano con un objeto, el objeto se borra en parte con ella.
- En los puños cerrados muy deprisa el modelo tarda uno o dos fotogramas en ver el cierre, y la mano dibujada también.
- Si la mano ya tapa la cara al encender la cámara, no hay forma de saber lo que hay detrás hasta que la apartes.
- Si la cabeza se mueve mucho mientras la tapas, lo que hay detrás se deforma un poco, sobre todo pelo y gafas. Y si cambias de gesto o hablas, detrás sigue el anterior.
- Sin fondo aprendido, el relleno sigue bien paredes, suelos y vetas, y peor los objetos sueltos: junto a un color fuerte puede quedar una mancha. Con la mano de hueso se ve más, porque deja huecos.
- Los huesos tienen la forma y el sitio de los de verdad, pero simplificados: no es un atlas.
- La segunda mano tarda alrededor de un segundo en transformarse, o hasta 3,5 s si la primera no para de moverse.
- Si las dos manos se cruzan, cuál va delante se decide por su tamaño: puede fallar si están a la misma distancia.
- Con manga larga del color del fondo, el puño puede no encontrar los cantos del brazo y quedar descentrado.
- El encaje mide las proporciones en una sola vista: si la palma no está de frente al calibrar, salen cortas.

## Pruebas

Necesitan Node y Playwright. Desde esta carpeta:

- `node pruebas/graba.cjs datos [guion…]`: pasa la mano 3D (o `--real carpeta fps`, imágenes de verdad) por el modelo y guarda lo que ve junto a la verdad.
- `node pruebas/mide.mjs datos`: las tablas de arriba.
- `node pruebas/replay.cjs salida.jpg datos '[["puno",0,60,2]]' 10,20`: pasa lo grabado por la página, fotograma a fotograma, y hace capturas. Con `limpia` en la consulta solo se ve el borrado; con `sinmedir`, se salta la calibración.
- `node pruebas/replay.cjs salida.jpg datos '[["floja",0,150]]' 30,80,140 390 844`: que la palma, sin estirar del todo, se deje medir. Se graba con `Q='w=720&h=1280&selfi'`.
- `node pruebas/borrado.cjs salida.jpg datos cara`: la tabla del borrado. El vídeo se graba con `Q='w=720&h=1280&selfi' node pruebas/graba.cjs datos cara`.
  Con `lado` en lugar de `cara`, la mano al borde de la cara y ya puesta desde el principio.
- `node pruebas/lado.cjs carpeta nombre`: si la mano dibujada es la derecha o la izquierda que toca, también al cambiar de una a otra.
- `node pruebas/ritmo.cjs video.webm 4`: medidas por segundo y retardo, con el procesador cuatro veces más lento.
- `node pruebas/estudio.cjs salida.jpg '[{"pose":"garra","gui":75}]'`: la mano en un plató. Con `Q=mano=hueso` delante, otra mano.
- `node pruebas/app.cjs carpeta video.webm`: la página entera con una cámara fingida.
- `node pruebas/gestos.mjs datos 30`: qué gestos se detectan en cada vídeo. Los de dos manos (`palmada`, `juntas`) se graban con `Q=dos`.
- `node pruebas/toma.cjs carpeta video.webm`: foto, vídeo y cámara lenta, y guarda lo que sale. Con `-` en lugar del vídeo, sin cámara.
- `node pruebas/placas.mjs` y `node pruebas/tallas.mjs`: que ninguna talla de mano rompa las piezas.
- `node pruebas/nombra.cjs carpeta datos`: toca todos los huesos y comprueba lo que dicen.
- `node pruebas/relevo.cjs datos`: que buscar la segunda mano no mueva la primera.
- `node pruebas/sonido.cjs`: que los sonidos suenen, no saturen y acaben.

La mano 3D de las pruebas está en [Hilos](../hilos/).

## Licencias

- MediaPipe y su modelo de manos: Apache 2.0, en `vendor/mediapipe/LICENSE`.
- earcut: ISC, en `vendor/earcut/LICENSE`.
- Libre Caslon Display y Barlow Semi Condensed: OFL, en `vendor/fuentes/`.
