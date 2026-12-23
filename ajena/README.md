# Ajena

Mira tu mano por la cámara: ya no es la tuya. Es de relojería, de hueso o de madera, y se mueve como tú, falange a falange.

https://chuchivic.github.io/cacharros/ajena/

**Versión de prueba.** Hay seguimiento, calibración, tres manos (relojería, hueso y madera), cambio de una a otra con el puño, nombres de los huesos, sonido, borrado de la mano real, dos manos a la vez y modo sin cámara. Faltan porcelana y raíces, los gestos (separarla en piezas, notas, chasquido), la cámara lenta y la foto o el vídeo.

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él ni se guarda. El modelo está en `vendor/`, y la política de seguridad de `index.html` impide que la página conecte con otros servidores.

## Cómo se maneja

- **Con cámara:** enseña la palma abierta unos 3 s para que la mida. Después, la mano se transforma de la muñeca a las yemas. Si no puedes abrirla, a los 14 s sigue con proporciones medias.
- **Cambiar de mano:** cierra el puño y ábrelo. Relojería, hueso, madera y vuelta a empezar; cada mano cambia por su cuenta.
- **Huesos:** toca uno, en la pantalla o con el índice de la otra mano, y dice su nombre.
- **Fondo:** deja la mano fuera de la imagen alrededor de un segundo y aprenderá lo que hay detrás, también tu cara. Si no lo ha visto nunca, copia trozos parecidos de alrededor.
- **Sin cámara:** la mano hace gestos; se gira arrastrando y se acerca con la rueda o dos dedos.
- **Barra de abajo:** aparece al mover el ratón o tocar. Cambia de cámara, vuelve a medir, quita el sonido o sale.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos con MediaPipe, en su propio hilo. Sigue una sola mano, que cuesta la mitad, y mira de vez en cuando si hay otra. Se dibuja siempre el mismo fotograma que se ha medido, así que mano e imagen no se separan.
- `js/esqueleto.js` y `js/ajuste.js`: la mano como mecanismo de 28 giros y posiciones, con huesos de longitud fija y topes humanos. En cada medida se busca la postura que mejor cae sobre los puntos (Levenberg–Marquardt). También decide si es la derecha o la izquierda: gana la que mejor explica la imagen.
- `js/filtro.js`: filtro de Kalman por punto. Quieto, promedia; en un gesto, sigue a la medida. Viene de [Hilos](../hilos/).
- `js/flujo.js` y `js/flujo.worker.js`: cuánto se mueve cada zona de la imagen, en otro hilo y a la vez que se busca la mano. Así el fondo aprendido sigue por separado a la pared y a la cabeza.
- `js/observador.js`: lo que el modelo no dice. Luz, color de piel, ruido de la cámara y los dos cantos del antebrazo, para centrar el puño.
- `js/silueta.js` y `js/sombreado.js`: el recorte de la mano, el fondo aprendido, el relleno y el dibujo del metal, en WebGL 2 y sin librerías 3D.
- `js/clon.js` y `js/clon.worker.js`: de dónde copiar el fondo que tapa la mano, por zonas y en otro hilo.
- `js/piezas.js` y `js/relojeria.js`: las 263 piezas de la mano de relojería, hechas por código en otro hilo con tus proporciones.
- `js/bulto.js`, `js/hueso.js` y `js/madera.js`: las otras dos, esculpidas como volúmenes y convertidas en malla. La de hueso tiene los 27 huesos, el radio, el cúbito, ligamentos y tendones; sale de unas vendas. La de madera, de un puño torneado.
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
| `?mano=hueso` | Con qué mano se empieza: `relojeria`, `hueso` o `madera` |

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

El borrado se mide con dos vídeos sintéticos en los que se conoce lo que tapa la mano. La diferencia media va de 0 a 255; «se nota» es la parte borrada que se aparta más de 30.

| Vídeo | Versión anterior | Esta |
|---|---|---|
| Mano delante de una cara, con cámara y cabeza en movimiento | 48,6 · se nota el 52 % | 20,5 · se nota el 23 % |
| Mano sobre un suelo de madera | 3,7 · 0 % | 3,8 · 0 % |

En un móvil Android (Brave), **con la versión anterior** y la cámara frontal: 11–19 medidas por segundo, 22–41 fotogramas dibujados, 111–133 ms de retardo y un error del 2,5 al 4,4 % de la palma. En el ordenador de pruebas, sin tarjeta gráfica, esta versión da entre 1,3 y 1,6 veces más medidas por segundo. **Aún no se ha medido en un móvil.**

## Límites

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
- `node pruebas/borrado.cjs salida.jpg datos cara`: la tabla del borrado. El vídeo se graba con `Q='w=720&h=1280&selfi' node pruebas/graba.cjs datos cara`.
- `node pruebas/ritmo.cjs video.webm 4`: medidas por segundo y retardo, con el procesador cuatro veces más lento.
- `node pruebas/estudio.cjs salida.jpg '[{"pose":"garra","gui":75}]'`: la mano en un plató. Con `Q=mano=hueso` delante, otra mano.
- `node pruebas/app.cjs carpeta video.webm`: la página entera con una cámara fingida.
- `node pruebas/placas.mjs` y `node pruebas/tallas.mjs`: que ninguna talla de mano rompa las piezas.
- `node pruebas/nombra.cjs carpeta datos`: toca todos los huesos y comprueba lo que dicen.
- `node pruebas/relevo.cjs datos`: que buscar la segunda mano no mueva la primera.
- `node pruebas/sonido.cjs`: que los sonidos suenen, no saturen y acaben.

La mano 3D de las pruebas está en [Hilos](../hilos/).

## Licencias

- MediaPipe y su modelo de manos: Apache 2.0, en `vendor/mediapipe/LICENSE`.
- earcut: ISC, en `vendor/earcut/LICENSE`.
- Libre Caslon Display y Barlow Semi Condensed: OFL, en `vendor/fuentes/`.
