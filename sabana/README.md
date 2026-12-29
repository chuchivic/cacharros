# Sábana fantasma

Te ves en la cámara y te cae encima una sábana de verdad. Toma tu forma, se mueve contigo y eres un fantasma. Te la quitas y vuelve a caer.

**Pruébalo:** https://chuchivic.github.io/cacharros/sabana/

## Cómo se juega

- **Quitártela**: un manotazo rápido, o tirar de ella con el dedo. Con un tirón seco sale volando.
- **Soplar** al micro la infla y la levanta. Sin micro, el botón de Ajustes.
- **Cubo de agua**: se empapa, pesa más, se pega y se te transparenta la cara. Se seca en un minuto largo.
- **Noche** (en Ajustes): la linterna va donde pones el dedo.
- **Foto**: guarda o comparte lo que se ve, sin botones.
- Sin cámara juega un maniquí, que alarga la mano hacia donde señalas.

Nada sale del aparato: la detección va en el propio navegador y la política de seguridad de la página no deja enviar nada, salvo contar la visita.

## Archivos

- `js/vigia.worker.js`: MediaPipe en otro hilo. De cada imagen saca los 33 puntos del cuerpo y la silueta, convertida en distancia al borde. Si el navegador no puede con WebGL en un Worker, va en el hilo principal.
- `js/cuerpo.js`: pasa eso a un cuerpo en metros, filtra el temblor, se adelanta un poco al retraso y mide la luz de la habitación.
- `js/sabana.js`: la física (abajo).
- `js/maniqui.js`: el maniquí y su dormitorio.
- `js/dibujo.js`: WebGL 2, sin bibliotecas.
- `js/sonido.js`: sintetizado, sobre el de Tela.
- `js/main.js`: la historia (`espera`, `cae`, `puesta`, `fuera`), el dedo, los manotazos, el agua y los botones.

## La física

Es la tela de [Tela](../tela/js/fisica.js), sin tocarla: 600 pasos por segundo, con choque consigo misma. `Sabana` la hereda y cambia con qué choca:

- **Palos**: once cápsulas (cabeza, cuello, tronco, brazos y manos). Saben dónde estaban y dónde están, así que arrastran la tela al moverse.
- **Silueta inflada**: el recorte, con un grosor redondeado. Con eso la tela se apoya en el pelo y los hombros de cada cual.
- Si se te pierde un momento, el cuerpo aguanta donde estaba: solo te has ido si la detección mira varias veces sin verte. Contar solo el tiempo hacía que en un aparato lento la sábana te atravesara.
- Un manotazo fuerte quita el rozamiento durante un rato; si no, se quedaría enganchada en la cabeza.
- De cerca, si la cámara no ve los hombros, se ponen donde tocan según la cara.
- Mide 1,62 × 1,72 m de verdad. Lo que cambia es la cámara: el ancho de los hombros y el tamaño de la cara dicen cuántos metros se ven.

## El encuadre

Casi todo el mundo juega con la cámara de selfie y el móvil en la mano, así que solo se ven la cara y un trozo de hombro. Por eso:

- En el móvil se pide la cámara en 4:3 y con el menor zoom que tenga: es lo más ancho que da.
- `encuadra()` (en `cuerpo.js`) aleja la imagen hasta que quepan 84 cm de ancho, o hasta un 82 % del ancho de la pantalla. De lejos la llena, como siempre.
- Alrededor, la habitación sigue desenfocada (`camara()` en `dibujo.js`). Por arriba solo se usa pared, y si la cámara te corta el pelo, la coronilla se completa.

## El dibujo

- La malla es basta (de 30 a 58 puntos de lado) y se alisa en la tarjeta gráfica; las arrugas finas son dibujo, pero salen donde la tela se encoge.
- **Luz**: la imagen se reduce a 12 × 16 y se mira el color por cada lado, de dónde viene lo más claro y qué lado de ti está más iluminado. Si el fondo es más claro que tú, estás a contraluz y la tela deja pasar más.
- **Translúcida**: detrás se usa la propia cámara, desenfocada, menos donde estás tú.
- **Sombras**: un solo mapa, desde la luz de la habitación o desde la linterna. Cae sobre la tela, sobre ti (con el relieve de la silueta) y sobre la pared.
- **Ojos**: se recortan en pantalla sobre tus ojos, así que por el agujero se ven los de verdad.

## Pruebas y opciones

- `?nivel=0` a `4` fija la calidad. Sin él, empieza según el aparato y baja sola si no llega a 60 fotogramas.
- `?sinworker` y `?gpu` cambian dónde va la detección.
- `node sabana/pruebas/fisica.mjs`: cae, se queda, no se estira, no se mete dentro y sale de un manotazo.
- `node sabana/pruebas/pagina.cjs vídeo.mjpeg carpeta silencio.wav`: juega con un vídeo como si fuera la cámara y hace capturas. Chrome reproduce los `.mjpeg` a 30 por segundo. Con `RETRATO=1` el vídeo entra en vertical, como un selfie: es la prueba que más importa. Sin tarjeta gráfica todo va lento: conviene ralentizar el vídeo unas cinco veces. `gestos.cjs` prueba el tirón, la foto y la pantalla ancha.

## De fuera

`vendor/mediapipe/` (MediaPipe) y `vendor/modelo/pose_landmarker_lite.task` (su modelo de pose), de Google, con licencia Apache 2.0.
