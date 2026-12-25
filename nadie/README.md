# Nadie

Un bicho de plastilina copia tu cara por la cámara. También hay dos personas que no existen. Todo se calcula en el aparato: la política de seguridad de la página impide que conecte con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

- `?debug`: puntos, valores de cada gesto, retardo e imágenes por segundo.
- `?calidad=0…5`: fija la calidad (0 es la mejor). Sin él, se ajusta sola.
- `?gpu`, `?cpu`: fuerza el rastreo en la GPU o en dos trabajadores de CPU. Sin ellos, la primera vez se mide cuál va mejor en ese aparato y se recuerda. `?sinworker`: rastreo en el hilo principal.
- `?persona=bicho`, `?persona=`, `?persona=ella`: con quién empieza. También se cambia con el botón «Otra cara», que se queda con tu calibración.
- `?color=mostaza`, `chicle` o `menta`: color de la plastilina.
- `?materia=porcelana`, `?materia=bronce`: material de las personas.
- `?giro=0`: solo el espejo, como el botón «Sin sorpresas». `?giro=ya`: el giro empieza a los pocos segundos y se repite mucho, para probarlo.
- `?prueba`: minuto y medio de gestos guiados. Graba los puntos de la cara (ni imagen ni voz) en un archivo que solo sale del aparato si lo compartes.

Un toque enseña el menú. Arrastrar (o las flechas) mueve la luz; si arrastras sobre el bicho, lo estiras, y si lo tocas, se queda tu huella. Las primeras veces lo enseña él: la luz se mueve sola y algo le tira de la nariz, hasta que lo haces tú.

## Cómo funciona

`captura.js` recorta un cuadrado que sigue a la cara → `rastreador.worker.js` saca 478 puntos → `gesto.js` quita la postura, resta tu cara neutra y busca qué músculos explican la diferencia; lo que no explican se conserva punto a punto → `vida.js` interpola, completa parpadeos y pone lo que el cuerpo hace solo → `carne.js` mueve la malla → `escena.js` la dibuja.

- **El bicho** (`bicho.js`). No copia la cara punto a punto: mide lo que se han movido comisuras, labios y cejas y lo exagera. El cuerpo se esculpe al cargar fundiendo esferas; la boca es una rendija que se abre y aparta la plastilina de alrededor. `huellas.js` dibuja las huellas, que cambian un poco entre tomas. Se anima a unas doce posturas por segundo, veinticuatro si te mueves deprisa, y los parpadeos y cierres de labios no esperan turno. Entre posturas no se dibuja nada.
- **Piel.** `poros.js` hornea al cargar, en la tarjeta gráfica, poros, manchas, capilares, venas, lunares, pelo afeitado y dos juegos de arrugas. `difusion.js` calcula la luz sobre la piel desplegada y la difunde (el rojo lejos, el azul casi nada); en orejas y nariz mide además cuánta carne atraviesa. `piel.js` lo junta: las arrugas dependen de lo que se ha movido la cara, y el color, de cuánto se estira o se aprieta la malla en cada punto.
- **Porcelana y bronce.** La misma geometría. Las grietas se abren donde la cara tira de ellas; el bronce brilla donde se toca y cría cardenillo en los huecos. Los ojos no cambian.
- **El giro** (`giro.js`). Un minuto de espejo exacto desde que te ve. Después, cada medio minuto o más, como mucho una cosa: te sostiene la mirada cuando la apartas, tarda en dejar de sonreír o, si llevas rato quieto, asoma una sonrisa leve. Los párpados y el cierre de los labios son siempre los tuyos. Si te vas ocho segundos, el minuto vuelve a empezar. Con el bicho es distinto: mientras miras a otro lado o cierras los ojos, alguien le ha cambiado un detalle.
- **Grabar** (`grabar.js`). Hasta 30 segundos. El micrófono se abre al empezar y se cierra al parar; la voz se retrasa lo mismo que la cara para que casen.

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

`node pruebas/giro.mjs` repite la interpretación grabada ocho minutos con giro y sin él: en el primer minuto la diferencia es cero, después las dos caras difieren el 2,8 % del tiempo, y párpados y labios no difieren nunca.

`node pruebas/bicho.mjs` comprueba que animar a saltos no se come nada: en cuatro minutos se ven cerrados los 80 parpadeos y los 137 cierres de labios, y los cambios ocurren siempre sin que mires.

`pruebas/mirada.html` hace mirar a la cabeza a ángulos conocidos. MediaPipe ve poco más de la mitad del movimiento horizontal y una quinta parte del vertical; `gesto.js` lo corrige.

## Qué no se captura

Mofletes inflados y nariz arrugada (MediaPipe devuelve siempre 0), la lengua y la profundidad de los labios al sacarlos.

## Fuentes y licencias

- Cabeza, expresiones, ojos y dientes: [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit), MIT (`modelo/LICENSE-ICT-FaceKit`). La identidad sale de una semilla (`herramientas/modelo.py`).
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) 0.10.21, Apache 2.0. [three.js](https://threejs.org), MIT. Bricolage Grotesque, OFL. Copias y licencias en `vendor/`.
- La interpretación grabada (`modelo/interpretacion.bin`) contiene solo gestos ya resueltos, sin imágenes. Procede de [sample-videos](https://github.com/intel-iot-devkit/sample-videos) de Intel (CC BY 4.0) y de *Tears of Steel*, © Blender Foundation, mango.blender.org (CC BY 3.0), adaptadas aquí. Los vídeos no están en el repo.

## Otra persona

`js/personas.js` guarda lo que distingue a cada cara: tono, labios, iris, cejas y pestañas. La forma está en `modelo/ella/posicion.bin`, que crea `herramientas/modelo.py`: azar otra vez, llevado con la corrección mínima hacia proporciones más femeninas y de persona adulta. Las 53 expresiones son las mismas. `herramientas/oclusion.html?quien=ella` crea su oclusión y `PERSONA=ella node pruebas/tiempo.mjs` la mide: 35 de 37 parpadeos y 171 de 171 cierres de labios, igual que la primera.
