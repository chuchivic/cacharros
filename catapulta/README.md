# Catapulta de sábana

Las cuatro de la tarde, doce vecinos durmiendo y una sábana atada en la azotea: se tensa, se suelta y se les despierta a naranjazos.

**Pruébalo:** https://chuchivic.github.io/cacharros/catapulta/

## Cómo se juega

- Tira de la sábana hacia abajo y suelta. Cuanto más bajas, más lejos; hacia un lado, sale por el otro.
- Los puntos rosas enseñan el tiro entero las dos primeras siestas; después, tres cuartos.
- Con teclado: flechas para tensar y apuntar, espacio para lanzar, `1` a `4` para elegir.
- Las parabólicas son las dianas. En todo el centro, te devuelven lo que has lanzado y tienes otro tiro.
- También despiertan un golpe en la persiana, el butano al caer y la campana, que llama a tres.
- Hay nueve tiros. La naranja es la normal; el balón rebota cuesta abajo; la sandía revienta y despierta a los de alrededor; la cacerola hace ruido en cada bote.
- A partir de la tercera siesta hay aire y se mece alguna parabólica, una más cada vez, hasta seis.

## Cómo funciona

- `js/sabana.js`: la tela, 15 × 13 puntos y 8 pasos por fotograma. La idea es la de [`../tela/`](../tela/), pero sin rasgar.
- `js/vuelo.js`: tiro, rebotes y choques, sin dibujo. Aquí están el alcance (`V0`, `V1`), la altura del tiro (`ALZA`) y lo que hace cada cosa (`COSAS`).
- `js/pueblo.js`: el pueblo, con [three.js](../vendor/three-0.180.0/). Cada número de siesta da siempre el mismo.
- `js/sonido.js`: todo sintetizado. Suena desde el primer toque.
- `js/main.js`: la mano, el recuento, la cámara y el final. Lo guardado va en `localStorage`, clave `catapulta`.

`?quieta` no arranca el bucle; `Catapulta.avanza(1/60)` y `Catapulta.dibuja(1/60)` lo mueven a mano para las pruebas.

## Qué es truco

La sábana no empuja de verdad: envuelve lo que lleva, y la velocidad sale del tirón. Así el mismo gesto da siempre el mismo tiro y se puede aprender. La diana cuenta un poco más grande de lo que se ve, y al soltar vale donde estaba el dedo un instante antes, porque al levantarlo siempre se mueve. Las azoteas tienen caída hacia delante para que las cosas rueden.

## Si se lleva a Quest 2

- La tela ya va con pocos puntos (195). `new Sabana({ cols: 11, rows: 9 })` la deja en 99.
- El pueblo es una sola malla. Lo que más pesa es la sombra de 2048: allí, calcular la del pueblo una vez y dejar aparte la de la sábana.
- `sabana.js` y `vuelo.js` no saben nada de la pantalla. Habría que cambiar la mano (agarrar la tela y tirar), el acercamiento de la cámara, que allí marearía, y los letreros, que son HTML.
