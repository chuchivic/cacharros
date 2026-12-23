# Nadie

Una cabeza de una persona que no existe copia tu cara por la cámara. Todo se calcula en el aparato: la página no puede conectar con ningún otro servidor (lo impide su política de seguridad).

**Estado: fase 2 de 3.** Captura, ojos y boca. Falta la piel definitiva, el giro, los materiales y la grabación de vídeo.

- `?debug`: puntos, valores de cada gesto, retardo e imágenes por segundo.
- `?calidad=0…5`: fija la calidad (0 es la mejor). Sin él, se ajusta sola.
- `?gpu`, `?cpu`: fuerza el rastreo en la GPU o en dos trabajadores de CPU. Sin ellos, la primera vez se mide cuál va mejor en ese aparato y se recuerda. `?sinworker`: rastreo en el hilo principal.
- `?persona=ella`: empieza con la otra persona. También se cambia con el botón «Otra persona», que se queda con tu calibración.
- `?prueba`: minuto y medio de gestos guiados. Graba los puntos de la cara (ni imagen ni voz) en un archivo que solo sale del aparato si lo compartes.

Un toque enseña el menú; arrastrar (o las flechas) mueve la luz.

## Cómo funciona

`captura.js` recorta un cuadrado que sigue a la cara → `rastreador.worker.js` saca 478 puntos → `gesto.js` quita la postura, resta tu cara neutra y busca qué músculos explican la diferencia; lo que no explican se conserva punto a punto → `vida.js` interpola, completa parpadeos y pone lo que el cuerpo hace solo → `carne.js` mueve la malla → `escena.js` la dibuja.

Dos cosas de MediaPipe que cambian mucho el resultado:

- Con `numFaces: 1` suaviza por su cuenta y se come parte del movimiento de las cejas. Con `numFaces: 2` entrega los puntos sin filtrar.
- Con una imagen apaisada coloca mal los puntos al inclinar la cabeza. Con un recorte cuadrado el error baja a la mitad.

## Medidas

El mismo MediaPipe mide la cara real y la cabeza en gris que la imita (`pruebas/comparar.html`, `pruebas/informe.py`). «Malla» compara la geometría directamente, sin pasar por la imagen. Correlación en 715 imágenes de gestos:

| | visto en la imagen | malla |
|---|---|---|
| Distancia entre labios | 0,98 | 1,00 |
| Anchura de la boca | 0,97 | 1,00 |
| Comisuras | 0,80–0,81 | 0,99 |
| Párpados | 0,94–0,95 | 0,97 |
| Cejas | 0,76–0,88 | 0,91–0,94 |
| Mirada, horizontal / vertical | 0,78 / 0,75 | — |
| Giro, cabeceo / ladeo | 0,95–0,96 / 0,99 | — |

Sin desfase en ninguna. En 215 imágenes de habla: distancia entre labios 0,88 (malla 0,95), anchura de la boca 0,51 (malla 0,99), cejas que apenas se mueven y no se pueden comparar bien, y mirada horizontal 0,76 con dos imágenes de desfase.

La mirada de esa tabla es la que mide `gesto.js`. Después, `vida.js` decide: o te mira a ti, o mira a un punto concreto; no sigue el temblor del iris.

`pruebas/tiempo.mjs` sigue parpadeos y cierres de labios hasta el dibujo: 35 de 37 parpadeos se cierran del todo, y también los 171 cierres de labios que detecta MediaPipe. No comprueba si MediaPipe se salta alguno.

Límites conocidos: con la barbilla en alto el iris no da una medida fiable, así que se supone que sigues mirando a la cámara; y al girar la cabeza la cámara solo ve en torno al 60 % del giro del ojo. Con la boca muy abierta o en morritos mandan las formas musculares y el ajuste punto a punto se retira, porque arruga la piel.

`pruebas/mirada.html` hace mirar a la cabeza a ángulos conocidos. MediaPipe ve poco más de la mitad del movimiento horizontal y una quinta parte del vertical; `gesto.js` lo corrige.

## Qué no se captura

Mofletes inflados y nariz arrugada (MediaPipe devuelve siempre 0), la lengua y la profundidad de los labios al sacarlos.

## Fuentes y licencias

- Cabeza, expresiones, ojos y dientes: [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit), MIT (`modelo/LICENSE-ICT-FaceKit`). La identidad sale de una semilla (`herramientas/modelo.py`).
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) 0.10.21, Apache 2.0. [three.js](https://threejs.org), MIT. Bricolage Grotesque, OFL. Copias y licencias en `vendor/`.
- La interpretación grabada (`modelo/interpretacion.bin`) contiene solo gestos ya resueltos, sin imágenes. Procede de [sample-videos](https://github.com/intel-iot-devkit/sample-videos) de Intel (CC BY 4.0) y de *Tears of Steel*, © Blender Foundation, mango.blender.org (CC BY 3.0), adaptadas aquí. Los vídeos no están en el repo.

## Otra persona

`js/personas.js` guarda lo que distingue a cada cara: tono, labios, iris, cejas y pestañas. La forma está en `modelo/ella/posicion.bin`, que crea `herramientas/modelo.py`: azar otra vez, llevado con la corrección mínima hacia proporciones más femeninas y de persona adulta. Las 53 expresiones son las mismas. `herramientas/oclusion.html?quien=ella` crea su oclusión y `PERSONA=ella node pruebas/tiempo.mjs` la mide: 35 de 37 parpadeos y 171 de 171 cierres de labios, igual que la primera.
