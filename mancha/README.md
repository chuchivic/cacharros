# Mancha

Un Coloroid (también conocido como Flood-It) pintado al óleo, en el que los colores se mezclan de verdad.

**Pruébalo:** https://chuchivic.github.io/cacharros/mancha/

- **La regla**: tu mancha empieza arriba a la izquierda y es la mezcla de los dos últimos tubos que has tocado. Al cambiar de color se come las casillas de ese color que la tocan. Hay que cubrir el tablero antes de quedarse sin movimientos.
- **Tres tubos, seis colores**: amarillo, rojo y azul, y sus mezclas naranja, verde y violeta. Nunca se llega a todos a la vez, así que hay que pensar una jugada por delante. La gota de debajo de cada tubo enseña lo que saldría.
- **Se aprende jugando**: la primera vez, `js/demo.js` juega tres pasos en una tela de 4×4; luego queda tras el «?».
- **Los tubos** se calculan punto a punto (`js/tubo.js`): aluminio, etiqueta, rosca y chorro.
- **Los tubos se gastan**: la cola de cada uno se va enrollando según se usa. La raya de color de la mesa dice cuánto llevas cubierto.
- **El límite** es lo que tarda un resolutor que planifica, más cuatro (`MARGEN`, en `js/juego.js`). De media, unos 23 movimientos.
- **Un tablero al día**, igual para todos, y los que se quieran después. `?n=` lleva el número del tablero, así que al compartir se manda el mismo.
- **Sin depender del color**: cada uno tiene su pincelada (tumbada, de pie, en redondo, al bies, en abanico y en uve).

Sin compilación. `js/juego.js` son las reglas; `js/cuadro.js`, la pintura y las proporciones de cada mezcla; `js/sonido.js`, el sonido (sintetizado); `js/main.js`, la pantalla. `js/pintura.js` es una copia del motor de [Aprender a mirar](https://github.com/chuchivic/aprender-a-mirar) (Kubelka-Munk, con relieve).

Pruebas de las reglas: `node --test mancha/pruebas/juego.test.mjs`
