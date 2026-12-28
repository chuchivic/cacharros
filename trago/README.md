# Trago

El móvil es un vaso lleno. Si lo inclinas, el líquido va hacia el borde; si lo agitas, salpica y hace espuma; si lo vuelcas, se derrama.

https://chuchivic.github.io/cacharros/trago/

Hay seis líquidos y se cambia deslizando el dedo: agua con hielo, cerveza, miel, mercurio, lava, y aceite con agua. Se rellena manteniendo un dedo pulsado y se remueve metiéndolo. Para beber, se inclina hacia uno. El reto es caminar diez pasos sin derramar una gota. En un ordenador el vaso se arrastra con el ratón.

## Privacidad

La cámara es opcional y solo sirve para saber si el vaso está cerca de la boca. Las imágenes se procesan en el aparato y no se guardan. El modelo y sus archivos están en `vendor/`. La política de seguridad de `index.html` impide que la página y su Worker conecten con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

## Cómo funciona

- `js/fluido.js`: el líquido. Partículas y rejilla (FLIP), presión por gradiente conjugado con multimalla, viscosidad implícita, tensión superficial por curvatura y dos fases con densidades distintas. Una segunda proyección mantiene el volumen sin añadir energía. También lo usa [Añil](../anil/): si lo cambias, prueba las dos.
- `js/liquidos.js`: densidad, viscosidad y tensión de cada líquido, con valores reales. La única trampa grande es la tensión del mercurio, multiplicada por cinco para que las bolas se vean.
- `js/vaso.js`: lo que vive en el vaso (hielo, burbujas, espuma, costra) y lo que se le hace (volcar, llenar, beber, meter el dedo).
- `js/gotas.js`: gotas que resbalan por el cristal y se juntan.
- `js/dibujo.js` y `js/sombras.js`: de las partículas a una superficie con refracción, reflejos y grosor, en WebGL 2.
- `js/sensor.js`: el acelerómetro da la gravedad y los empujones en una sola medida, que es justo lo que siente el líquido. También cuenta los pasos.
- `js/boca.js` y `js/rastreador.worker.js`: distancia a la boca a partir del iris.
- `js/sonido.js`: todo el sonido, generado con lo que pasa en el fluido.
- `js/calidad.js`: ajusta por separado la finura del fluido y la nitidez del dibujo.

La simulación es plana. La profundidad (la superficie ovalada, el vaso que se vuelca hacia delante) se reconstruye al dibujar a partir de la inclinación.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Muestra el seguimiento, el retardo, el temblor y los fps |
| `?liquido=1` a `6` | Empieza con ese líquido |
| `?n=40` | Fija las celdas de ancho del fluido (28 a 68) |
| `?dpr=1` | Fija la nitidez del dibujo |
| `?ventana` | No pide pantalla completa |
| `?sinworker` | Modelo de cara en el hilo principal |

## Medidas

Tomadas con `pruebas/medir.cjs` en Chromium, en un servidor sin GPU, con sensor y cámara simulados. En un móvil serán distintas: míralas con `?debug`.

| | |
|---|---|
| Del giro de la mano a la fuerza en el líquido | 24 ms (95 %: 42 ms), con el sensor a 60 Hz |
| Del giro de la mano a que el líquido se mueva | 43 ms |
| Temblor de la gravedad, vaso quieto | 0,03° (0,16° sin filtro) |
| Temblor de la superficie, aceite quieto | menos de 0,5 px en 90 fotogramas |
| Error de la superficie respecto a la horizontal | menos de 1° |
| Cálculo del fluido, 40 celdas, agitando | 4 a 9 ms por fotograma (95 %: hasta 12 ms) |
| Cámara: de la captura al dato | 82 ms (95 %: 100 ms) |

## Pruebas

Con Playwright instalado y `python3 -m http.server 8123` en la raíz del repositorio:

```
node trago/pruebas/flujo.cjs               # permisos, inclinar, volcar, llenar, beber, reto, giro de pantalla, ratón, sonido
node trago/pruebas/flujo.cjs beber reto    # solo algunas; se pueden lanzar en paralelo
node trago/pruebas/medir.cjs               # retardo, temblor, coste del fluido, cámara y calidad automática
node trago/pruebas/captura.cjs salida.png  # la imagen de la portada
```

## Lo que viene de fuera

Cada carpeta de `vendor/` incluye sus licencias.

| Carpeta | Qué es | Licencia |
|---|---|---|
| `mediapipe/` | MediaPipe Tasks Vision 0.10.21 y el modelo Face Landmarker (float16, versión 1) | Apache 2.0 |
| `fuente/` | League Gothic y Figtree | OFL 1.1 |
