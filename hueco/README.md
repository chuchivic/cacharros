# Hueco

La pantalla es un agujero en la pared. La cámara frontal sigue tu cabeza y la perspectiva se calcula desde tus ojos, así que puedes asomarte y ver lo que hay detrás de los bordes.

https://chuchivic.github.io/cacharros/hueco/

Hay cuatro mundos (Caja, Teatrillo, Acuario y Pozo) y se cambia deslizando el dedo. En cada uno hay un ratón que solo se ve asomándose mucho. Sin cámara funciona con el dedo o el ratón.

## Privacidad

Las imágenes se procesan en el aparato y no se guardan. El modelo y sus archivos están en `vendor/`. La política de seguridad de `index.html` impide que la página y su Worker conecten con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes.

## Cómo funciona

- `js/ventana.js`: medidas reales de la pantalla, posición de la cámara y proyección asimétrica. El plano de la pantalla es z = 0. Lo que sale hacia fuera se retrae antes de tocar un borde.
- `js/cara.js`: distancia a partir del iris, que mide 11,7 mm en casi todos los adultos.
- `js/filtro.js`: filtro de Kalman por eje y predicción hasta el momento en que se verá la imagen.
- `js/seguimiento.js` y `js/rastreador.worker.js`: cámara y modelo de cara, en un Worker. Si no se puede, en el hilo principal.
- `js/mundos/`: un archivo por mundo. `js/taller.js` tiene los materiales y utilidades comunes.
- `js/sonido.js`: todo el sonido, generado por código.
- `js/calidad.js`: baja o sube la resolución para mantener la fluidez.

## Opciones de la dirección

| Opción | Qué hace |
|---|---|
| `?debug` | Muestra el seguimiento, el retardo, el temblor y los fps |
| `?mundo=1` a `4` | Empieza en ese mundo |
| `?vista=x,y,z` | Punto de vista fijo, en centímetros desde el centro de la pantalla |
| `?ventana` | No pide pantalla completa |
| `?directo` | Entra sin el paso por la pared |
| `?sinajuste` | Se salta el ajuste con la tarjeta |
| `?gpu` | Modelo de cara en la GPU |
| `?sinworker` | Modelo de cara en el hilo principal |

## Medidas

Tomadas con `pruebas/medir.cjs` en Chromium, en un servidor sin GPU, con una cara simulada a 30 imágenes por segundo y sin dibujar la escena. En un móvil serán distintas: míralas con `?debug`.

| | |
|---|---|
| Modelo de cara, por imagen | 27 ms |
| De la captura al dato | 80 ms (95 %: 87-102 ms) |
| Retardo visible tras predecir | 0 ms en horizontal, 16 ms en vertical, 80 ms en profundidad |
| Temblor en reposo | 0,1 mm en horizontal, 0,2 mm en vertical, 0,5-0,9 mm en profundidad |

## Pruebas

Con Playwright instalado y `python3 -m http.server 8123` en la raíz del repositorio:

```
SINDIBUJO=1 node hueco/pruebas/medir.cjs   # retardo, temblor y fps del seguimiento
node hueco/pruebas/flujo.cjs               # permiso, dedo, giro, grabación, cara perdida
node hueco/pruebas/extra.cjs               # vídeo en lugar de cámara, Worker, conexiones, guiño, sonido
node hueco/pruebas/peso.cjs                # llamadas de dibujo y triángulos por mundo
```

## Lo que viene de fuera

Cada carpeta de `vendor/` incluye su licencia.

| Carpeta | Qué es | Licencia |
|---|---|---|
| `three/` | three.js r188, con `mergeGeometries` y `mergeVertices`, unido con esbuild | MIT |
| `mediapipe/` | MediaPipe Tasks Vision 0.10.21 y el modelo Face Landmarker (float16, versión 1) | Apache 2.0 |
| `fuente/` | Bricolage Grotesque | OFL 1.1 |

MediaPipe se queda en la 0.10.21 a propósito: la 1.5.0 envía datos de uso a Google y en estas pruebas no fue más rápida ni más estable.
