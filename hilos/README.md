# Hilos

Una marioneta que cuelga de tus dedos, vista por la cámara. Cada yema tira de un hilo: el corazón, de la cabeza; el pulgar y el meñique, de las manos; el índice y el anular, de las rodillas. La muñeca lleva e inclina el cuerpo entero.

https://chuchivic.github.io/cacharros/hilos/

**Versión de prueba (fases 1 y 2).** Hay mano con el ángulo de cada articulación, calibración, una marioneta de madera con hilos y física, ayuda al equilibrio y manejo sin cámara. Faltan el teatrillo, los tres personajes, la segunda mano, los objetos, el público, los retos, el sonido y el vídeo.

## Privacidad

Todo se procesa en el aparato y ninguna imagen sale de él ni se guarda. El modelo está en `vendor/`, y la política de seguridad de `index.html` impide que la página conecte con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes. En el navegador solo se guardan la calibración y el nivel de ayuda.

## Cómo se maneja

- **Con cámara:** mano en alto, dorso hacia la cámara y dedos colgando. Tras calibrar con la mano abierta y cerrada, alterna índice y anular mientras llevas la mano hacia un lado.
- **Con teclado:** A S D F G son del pulgar al meñique, las flechas mueven la mano y Q y E la inclinan.
- **Con ratón o dedos:** arrastra un hilo hacia arriba, o el fondo para mover la mano entera. Valen varios dedos a la vez.

## Cómo funciona

- `js/rastreador.js` y `js/rastreador.worker.js`: los 21 puntos con MediaPipe, en su propio hilo. Vienen de [Cuenco](../cuenco/).
- `js/mano.js`: de los puntos a los hilos. El modelo acierta mucho en la imagen y poco en la profundidad, así que el ángulo no se saca de esta: se sabe cuánto mide cada falange y se mira cuánto de ella queda a lo largo de la palma. Con los tres ángulos se calcula cuánto ha subido la yema. Después se resta lo que cada dedo arrastra a sus vecinos, y esa proporción se afina mientras juegas.
- `js/filtro.js`: un filtro de Kalman por dedo. Quieto, promedia; en un gesto rápido, sigue a la medida y se adelanta para compensar el retardo.
- `js/fisica.js`: sólidos, juntas con topes, hilos que solo tiran y suelo con roce, a 600 pasos por segundo.
- `js/marioneta.js`: el cuerpo, los hilos y la ayuda al equilibrio. No hay animaciones grabadas.
- `js/guante.js` y `js/escena.js`: el recorte de la mano y el dibujo con three.js.
- `js/sincamara.js`: teclado, ratón y dedos.
- `js/depura.js`: el panel de `?debug`.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Vídeo con los puntos, los 15 ángulos, los hilos, el retardo y el temblor. «Medir mi mano» calcula el temblor y el arrastre de la tuya |
| `?nivel=0` a `2` | Fija la calidad; sin él, baja sola si el aparato no llega |
| `?dpr=1` | Fija la nitidez |

## Medidas

Con una mano 3D sintética pasada por el modelo de verdad a 30 fotogramas por segundo. Un hilo va de 0 (suelto) a 1 (arriba del todo).

| | |
|---|---|
| Temblor en reposo | 0,001 a 0,004 sin filtrar; 0,001 filtrado |
| Temblor con los dedos a medio doblar | hasta 0,016 sin filtrar; hasta 0,013 filtrado |
| Error del ángulo | 10° en el nudillo, 16° hasta la media, 21° hasta la punta |
| Calibración | unos 6 s desde que se ve la mano |
| Retardo del cálculo, con 45 ms de modelo | 58 ms sin predicción; de 10 a 24 ms en gestos normales y de 32 a 46 ms en los muy rápidos |

El retardo de la propia cámara y el de la pantalla van aparte.

Cuánto se mueve un hilo cuando solo se dobla el dedo de al lado:

| Caso | Resultado |
|---|---|
| Mano sintética con dedos independientes | 0,017 de media y 0,09 el peor, con el dedo ya doblado |
| La misma, contando el momento de doblarlo | el pulgar da picos de hasta 0,31; el resto, de hasta 0,18 |
| Con arrastre supuesto, anular → meñique | 0,62 sin compensar, 0,26 compensado, 0,15 cuando ya ha aprendido; picos de 0,48 y 0,38 |
| Con arrastre supuesto, meñique → anular | 0,79 sin compensar, 0,51 compensado y sin mejora al aprender; picos de 0,65 |

El arrastre supuesto es del 55 % del anular al meñique y del 60 % al revés. Es una estimación, no una medida de manos reales.

Con toda la cadena y un guion de 1,3 rodillas por segundo durante 8 s, la marioneta da 8 pasos buenos con ayuda y 9 sin ella, y cruza 1,5 veces su altura sin caerse. Con 10 lecturas por segundo y 160 ms de retardo tampoco se cae.

## Lo que no va fino

- El meñique todavía se lleva al anular.
- Si giras la mano 40° hacia un lado, el pulgar se mueve solo. Con el pulgar apuntando a la cámara no se puede leer y su hilo se afloja.
- Si se tapa un dedo estirado, su hilo puede dar un tirón breve (hasta 0,75) antes de aflojarse.
- El pulgar llega arriba del todo a mitad de recorrido.

## Pruebas

Necesitan Node y Playwright; `clips.cjs`, también ffmpeg. Cada una levanta su propio servidor.

- `node pruebas/graba.cjs datos` y `node pruebas/mide.mjs datos`: la mano sintética por el modelo, y los números de arriba.
- `node pruebas/fisica.mjs` y `node pruebas/titiritero.js`: la física y la marioneta, sin navegador.
- `node pruebas/tuberia.cjs datos '{"retardo":45}'`: de los puntos grabados a los pasos.
- `node pruebas/clips.cjs clips quieta calibra uno andar` y `node pruebas/camara.cjs clips capturas`: el recorrido completo con una cámara fingida.
- `node pruebas/entrada.cjs`: teclado, ratón, dedos y cámara denegada.
- `node pruebas/foto.cjs` y `node pruebas/fotocam.cjs`: capturas.
- `node pruebas/real.cjs salida.json carpeta 25`: fotogramas de una mano real.

Con manos reales solo se ha probado un vídeo de lengua de signos de `tfjs-models` y unas fotos de muestra de MediaPipe, ambos de Google y Apache 2.0. No están en el repo.

## Licencias

- MediaPipe Tasks Vision y el modelo Hand Landmarker, de Google: Apache 2.0 (`vendor/mediapipe/LICENSE`).
- three.js: MIT (`vendor/three/LICENSE`).
- Londrina Solid y Alegreya Sans: SIL Open Font License (`vendor/fuentes/`).
- La mano 3D de las pruebas, de `@webxr-input-profiles/assets`: MIT (`pruebas/mano3d/LICENSE.md`).
