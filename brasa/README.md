# Brasa

Un dragón del tamaño de una nuez que vive en la palma de tu mano, visto por la cámara. WebGL 2, sin compilación y sin más peticiones a otros servidores que la del contador de visitas.

Para verlo en local: `python3 -m http.server` en esta carpeta y abrir `http://localhost:8000` (la cámara sólo funciona en `localhost` o con HTTPS). La primera vez descarga unos 17 MB: el modelo que sigue la mano.

Con `?debug` se ven los puntos de la mano, el retardo, el temblor, los fotogramas por segundo y el estado de ánimo.

## Privacidad

Las imágenes se analizan en el propio aparato y no salen de él. La política de seguridad de `index.html` (`connect-src`) impide que la página hable con otros servidores. La única excepción es el contador de visitas ([`visitas.js`](../visitas.js)), que recibe la dirección y el título de la página, de dónde vienes y el ancho de la pantalla, nunca imágenes. Lo único que se guarda es la memoria de Brasa, en `localStorage`.

## Qué entiende

| Con la cámara | Con el dedo o el ratón | Qué pasa |
|---|---|---|
| Arropar el huevo entre las manos y abrirlas | Mantener pulsada la palma y soltar | Nace |
| Un dedo de la otra mano | Pasar el dedo por encima | Lo olisquea, se deja acariciar o rascar la barbilla |
| Mano quieta | No hacer nada | Se enrosca y se duerme |
| Mano inclinada o brusca | Rueda, o arrastrar deprisa | Se agarra, o huye y tarda en volver |
| Puño y abrir de golpe | Mantener pulsada la palma y soltar | Chispas y, con confianza, llamarada |
| Juntar las yemas y abrirlas | Mantener pulsadas las yemas | Bola de fuego que se puede lanzar |
| Cerrar el puño despacio | – | Se apaga y queda humo |
| Dedos juntos y estirados | Tocar las yemas | Trepa por ellos |
| La otra mano abierta | Tocar fuera de la mano | Salta de una a otra |

## Cómo está hecho

- `tracker.js`, `tracker-worker.js`: seguimiento en un hilo aparte, mano en centímetros y suavizado.
- `hand.js`: rasgos y gestos, suelo de la palma y la mano aproximada que tapa y recibe sombra.
- `mind.js`: confianza, energía, miedo y curiosidad; decide qué hace.
- `dragon.js`, `sdf.js`, `materials.js`, `egg.js`: cuerpo, esqueleto, patas que pisan de verdad, piel y huevo. No hay modelos ni animaciones grabadas.
- `fire.js`, `sound.js`: fuego y sonidos generados por código.
- `scene.js`: luz y grano copiados del vídeo, sombras, mezcla y calidad automática.
- `puppet.js`, `pointer.js`: la mano de mentira para jugar sin cámara.

## De otros

- [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) (tasks-vision 0.10.21), de Google: Apache 2.0, en `vendor/mediapipe/LICENSE`.
- [three.js](https://threejs.org) r180: MIT, en `vendor/three/LICENSE`.
- Letras Caprasimo y Figtree: SIL Open Font License, en `vendor/fonts/`.
