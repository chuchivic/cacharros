# Cuenco

Pones la mano delante de la cámara y te cae agua encima. Se acumula en la palma, chorrea por los bordes y se escapa entre los dedos. Si los juntas, aguanta; si los abres, se va.

https://chuchivic.github.io/cacharros/cuenco/

Eliges de dónde viene el agua (grifo, lluvia, jarra o una gota gigante) y con un toque cambias el caudal. Puedes verla realista o hecha de cubitos, retarte a aguantar diez segundos y guardar un vídeo corto. Con la cámara trasera, el móvil va en una mano y el agua cae en la otra; con la frontal y el aparato apoyado, puedes hacer cuenco con las dos.

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él. Solo se guarda un vídeo si lo grabas, y se queda en el aparato hasta que lo compartas. El modelo de seguimiento está en `vendor/`, y la política de seguridad de `index.html` impide que la página y su Worker conecten con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos de cada mano con MediaPipe, en su propio hilo. Vienen de [Brasa](../brasa/).
- `js/plano.js`: hacia dónde mira la palma y a qué distancia está. Con una cámara la profundidad solo se puede estimar, así que se busca la inclinación más probable juntando el escorzo de la palma, lo que dice el modelo, la gravedad y el fotograma anterior.
- **Izquierda o derecha.** De eso depende hacia dónde mira la palma, y la etiqueta del modelo falla con la mano tumbada: en un móvil real tomó palmas por dorsos. En `js/rastreador.js` la etiqueta vota junto a otra pista (aquí casi siempre se enseña la palma) y los votos se acumulan, porque una mano que se sigue sin perderla no puede cambiar de lado.
- `js/ayuda.js`: un cuenco y una mano plana vistos de frente son casi la misma imagen. Con los dedos juntos, los bordes y las yemas suben hacia quien mira; al presentar la palma, se da por nivelada. Cada punto se mueve solo a lo largo de su rayo de visión, así que en la imagen no cambia nada.
- `js/mano.js`: de los puntos a un sólido de 48 cápsulas cónicas. La palma se hunde y los bordes suben al ahuecarla. Entre dos dedos pegados se cierra el hueco; al separarlos, es un hueco de verdad.
- `js/mundo.js`: pasa la mano al sistema de la gravedad, calcula la velocidad de cada cápsula, centra la rejilla en ella y mueve el chorro. Limita la velocidad a 2,6 m/s; si el seguimiento salta más de 8 cm, la mano reaparece quieta en vez de barrer el agua.
- `js/fluido.js` y `js/fluido.wgsl.js`: el agua. FLIP con rejilla en WebGPU, a partir de [Oleaje realista](../oleaje-realista/). Aquí las unidades son centímetros y segundos, las paredes son la mano y los bordes de la rejilla están abiertos: lo que sale sigue cayendo.
- `js/cinta.js`: guarda los últimos fotogramas y enseña siempre uno cuya mano ya se conoce. Hay algo más de retardo, a cambio de que agua, volumen e imagen vayan juntos.
- `js/dibujo.js` y `js/dibujo.wgsl.js`: la superficie del agua en espacio de pantalla. Refracta el vídeo hasta la piel que hay debajo y la mano la tapa.
- `js/gotas.js`: las gotas que cuelgan de las yemas. Son más pequeñas que una celda, así que se llevan aparte: la yema mojada las alimenta y, al caer, vuelven a la simulación.
- **La piel mojada** es otra pasada de `dibujo.wgsl.js` (`fs_pelicula`): recuerda dónde ha tocado el agua, pegado a cada hueso de la mano, la deja resbalar y la seca en unos segundos. La mojada se ve más oscura y brilla en dos capas: un velo que sigue la forma de la mano y, solo dentro de él, destellos en las rayas de la piel, que salen del propio vídeo. En una versión anterior cada raya reflejaba por su cuenta y, en un móvil real, la mano parecía envuelta en papel de aluminio.
- **La luz** también sale del vídeo: de qué lado viene, de qué color y cuánta. Con ella se calculan los brillos, la sombra y las cáusticas sobre la palma.
- **Los cubitos** son uno por partícula, sobre la misma simulación, con los colores de [Piscina de voxels](../piscina-voxels/).
- `js/sonido.js`: todo se genera a partir del caudal, los goteos y las sacudidas. No hay grabaciones.
- `js/reto.js` y `js/peli.js`: el reto y el vídeo de seis segundos.
- `muestra.mp4`: lo que se enseña si no hay WebGPU. Se genera con `pruebas/muestra.cjs`.
- `js/sensor.js`: la gravedad, con el sensor de inclinación si das permiso. Brave lo bloquea: entonces se arrastra el dedo hacia donde se quiera que caiga el agua.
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
| Cuenco, dedos juntos | 56 ml | 34 ml |
| Cuenco con los dedos separados | 17 ml | 3 ml |
| Mano abierta y plana | 19 ml | 2 ml |
| Lleno, y a los 2,6 s se separan los dedos | 58 ml | 11 ml |
| Lleno, y se gira 150° | 57 ml | 0,4 ml |
| Lleno, y se sacude un segundo | 60 ml | 27 ml |
| Lleno, y se levanta 9 cm de golpe | 59 ml | 36 ml |

Con celdas de 3,7 mm: 33 ml en cuenco, 4 ml con los dedos separados y 10 ml al separarlos.

Encaje del volumen con cuatro manos reales fotografiadas sobre fondo blanco, de la muñeca para arriba: solape (IoU) entre 0,90 y 0,93.

Con la imagen de una mano sintética pasada por el modelo de verdad, este se equivoca de media unos 40° en la inclinación de la palma, y sin corrección el cuenco no aguantaba nada. Con `plano.js` y `ayuda.js`, con los dedos juntos caben entre 5 y 22 ml en casi todas las vistas probadas, y con los dedos separados, 6 ml como mucho. Una mano real debería dar menos error, pero eso está por medir.

En un móvil Android (GPU Arm Valhall), la versión anterior a los cubitos y la piel mojada iba a 57–60 fotogramas por segundo con celdas de 4,3 mm, y la imagen llegaba con 99–108 ms de retardo. En una mano real en cuenco había 27 ml, y entre 7 y 10 con los dedos abiertos y el grifo corriendo. **Lo que cuestan en un móvil las novedades de dibujo está por medir**; si no llega a 30, la página baja sola la nitidez. El resto está medido en Chromium con una GPU por software.

## Límites

- Con la cámara trasera solo se sigue una mano; con la frontal, dos.
- La profundidad es una estimación: si la mano está de canto o muy cerca, el agua puede caer fuera de sitio.
- La inclinación con la que se presenta la palma se toma como nivelada. Si se presenta ya volcada, tarda en derramarse.
- Las celdas miden varios milímetros: las gotas y la película de agua sobre la piel son más gruesas que las reales.

## Licencias

- MediaPipe Tasks Vision y el modelo Hand Landmarker, de Google: Apache 2.0 (`vendor/mediapipe/LICENSE`).
- Figtree: SIL Open Font License (`vendor/fuente/LICENSE-Figtree`).
