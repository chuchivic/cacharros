# Cuenco

Pones la mano delante de la cámara y te cae agua encima. Se acumula en la palma, chorrea por los bordes y se escapa entre los dedos. Si los juntas, aguanta; si los abres, se va.

https://chuchivic.github.io/cacharros/cuenco/

**Versión de prueba (fases 1 y 2).** Hay mano, volumen y agua de grifo con cuatro caudales. Faltan las sombras y cáusticas sobre la piel, la lluvia, la jarra y la gota gigante, los cubitos, el sonido, el reto y el vídeo.

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él ni se guarda. El modelo de seguimiento está en `vendor/`, y la política de seguridad de `index.html` impide que la página y su Worker conecten con otros servidores.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos de cada mano con MediaPipe, en su propio hilo. Vienen de [Brasa](../brasa/).
- `js/plano.js`: hacia dónde mira la palma y a qué distancia está. Con una cámara la profundidad solo se puede estimar, así que se busca la inclinación más probable juntando el escorzo de la palma, lo que dice el modelo, la gravedad y el fotograma anterior.
- `js/ayuda.js`: un cuenco y una mano plana vistos de frente son casi la misma imagen. Con los dedos juntos, los bordes y las yemas suben hacia quien mira; al presentar la palma, se da por nivelada. Cada punto se mueve solo a lo largo de su rayo de visión, así que en la imagen no cambia nada.
- `js/mano.js`: de los puntos a un sólido de 48 cápsulas cónicas. La palma se hunde y los bordes suben al ahuecarla. Entre dos dedos pegados se cierra el hueco; al separarlos, es un hueco de verdad.
- `js/mundo.js`: pasa la mano al sistema de la gravedad, calcula la velocidad de cada cápsula, centra la rejilla en ella y mueve el chorro. Limita la velocidad a 2,6 m/s; si el seguimiento salta más de 8 cm, la mano reaparece quieta en vez de barrer el agua.
- `js/fluido.js` y `js/fluido.wgsl.js`: el agua. FLIP con rejilla en WebGPU, a partir de [Oleaje realista](../oleaje-realista/). Aquí las unidades son centímetros y segundos, las paredes son la mano y los bordes de la rejilla están abiertos: lo que sale sigue cayendo.
- `js/cinta.js`: guarda los últimos fotogramas y enseña siempre uno cuya mano ya se conoce. Hay algo más de retardo, a cambio de que agua, volumen e imagen vayan juntos.
- `js/dibujo.js` y `js/dibujo.wgsl.js`: la superficie del agua en espacio de pantalla. Refracta el vídeo hasta la piel que hay debajo y la mano la tapa.
- `js/sensor.js`: la gravedad, con el sensor de inclinación si das permiso.
- `js/sintetica.js` y `js/demo.js`: la mano de mentira para verlo sin cámara y para las pruebas.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Volumen de la mano, puntos, partículas, tiempos y retardo |
| `?nivel=0` a `4` | Fija el tamaño de celda: 5, 4,3, 3,7, 3,2 o 2,8 mm |
| `?dpr=1` | Fija la nitidez del dibujo |

Sin `nivel`, la página mide lo que tarda el aparato y elige. Si no llega a 30 fotogramas por segundo, baja primero la nitidez y después agranda las celdas.

## Pruebas

Necesitan `python3 -m http.server 8123` en la raíz del repo y Playwright.

- `node cuenco/pruebas/banco.cjs salida.json '[["cuenco",{"nivel":0}]]'`: cuánta agua retiene cada postura.
- `node cuenco/pruebas/encaje.cjs carpeta foto.jpg sintetica:cuenco:1`: si el volumen encaja con la mano de una foto.
- `node cuenco/pruebas/foto.cjs salida.png '{"guion":"cuenco","seg":2}'`: capturas.
- `node cuenco/pruebas/camara.cjs video.mjpeg salida.png`: el recorrido entero con una cámara simulada.

## Medidas

Agua sobre una mano sintética, con un grifo de 60 ml/s abierto durante 1,7 s (102 ml) y celdas de 5 mm:

| Postura | Máximo | A los 4,5 s |
|---|---|---|
| Mano abierta y plana | 12 ml | 2 ml |
| Cuenco, dedos juntos | 60 ml | 37 ml |
| Cuenco con los dedos separados | 18 ml | 8 ml |
| Lleno, y a los 2,6 s se separan los dedos | 62 ml | 13 ml |
| Lleno, y se gira 150° | 61 ml | 0 ml |
| Lleno, y se sacude un segundo | 62 ml | 30 ml |
| Lleno, y se levanta 9 cm de golpe | 59 ml | 24 ml |

Con celdas de 4,3 mm el cuenco con los dedos separados se queda en 2 ml y el cuenco cerrado sigue perdiendo agua despacio: 24 ml a los 4,3 s, medido con una versión casi final de la mano.

Encaje del volumen con cuatro manos reales fotografiadas sobre fondo blanco, de la muñeca para arriba: solape (IoU) entre 0,89 y 0,92.

Con la imagen de una mano sintética pasada por el modelo de verdad, este se equivoca de media unos 40° en la inclinación de la palma, y sin corrección el cuenco no aguantaba nada. Con `plano.js` y `ayuda.js`, con los dedos juntos caben entre 5 y 22 ml en casi todas las vistas probadas, y con los dedos separados, 6 ml como mucho. Una mano real debería dar menos error, pero eso está por medir.

Todo está medido en Chromium con una GPU por software. **El rendimiento en un móvil, el sensor de inclinación y la cámara real no se han probado.** `?debug` da los datos de cada aparato.

## Límites

- La profundidad es una estimación: si la mano está de canto o muy cerca, el agua puede caer fuera de sitio.
- La inclinación con la que se presenta la palma se toma como nivelada. Si se presenta ya volcada, tarda en derramarse.
- Las celdas miden varios milímetros: las gotas y la película de agua sobre la piel son más gruesas que las reales.

## Licencias

- MediaPipe Tasks Vision y el modelo Hand Landmarker, de Google: Apache 2.0 (`vendor/mediapipe/LICENSE`).
- Figtree: SIL Open Font License (`vendor/fuente/LICENSE-Figtree`).
