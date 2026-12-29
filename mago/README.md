# El mago

Una mesa puesta y un mantel, en un teatro pequeño. Tiras de golpe y la vajilla se queda; si dudas, se va todo al suelo.

**Pruébalo:** https://chuchivic.github.io/cacharros/mago/

## Cómo se juega

- Un solo gesto: se coge el borde del mantel, por delante o por un lado, y se tira. Con teclado, `↓`.
- Cuentan la velocidad y la dirección. Hacia abajo en la pantalla es hacia ti; hacia arriba, el mantel se levanta y lo tumba todo.
- Seis rondas: un vaso, la mesa para dos, siete copas llenas, diez platos con tazas, una tarta con velas y un gato dormido. Las dos primeras salen desde unos 2,6 m/s; las copas, la torre y la tarta piden unos 5.
- Si falla, se dice por qué (a cuánto has tirado, si ha sido hacia arriba) y se ve el trazo del dedo. A la tercera se puede saltar.

## Cómo funciona

- `js/solidos.js`: los cuerpos rígidos. Todo es un perfil de torno o una caja, con su distancia a la superficie, su masa y su inercia.
- `js/mantel.js`: el mantel y su rozamiento (abajo).
- `js/cosas.js`: perfiles, pesos, lo que aguanta cada cosa sin romperse y las seis mesas.
- `js/rotura.js`: los trozos, sacados del mismo perfil.
- `js/truco.js`: la partida sin dibujo: echar el mantel, la mano, los destrozos y cómo queda cada cosa. Lo usan el juego y las pruebas.
- `js/telas.js`, `js/figuras.js`, `js/escena.js`: los manteles pintados, las cosas y el teatro, con [three.js](../vendor/three-0.180.0/).
- `js/sonido.js`: todo sintetizado, sobre el sonido de Tela.
- `js/main.js`: el dedo, las rondas, la cámara lenta y el veredicto.

### El rozamiento

`Mantel` amplía la `Tela` de [`../tela/js/fisica.js`](../tela/js/fisica.js) sin tocarla. A 600 pasos por segundo:

1. **De la tela a las cosas.** Donde una cosa pisa la mesa se mira si hay mantel en medio (`cubre`). Si lo hay, su suelo se mueve a la velocidad del mantel, y el rozamiento tira de ella hacia allí. Ese empuje tiene un tope, que no depende de la velocidad: por eso un tirón rápido, que dura menos, apenas la mueve.
2. **De las cosas a la tela.** Lo que una cosa frena o pesa se le devuelve a los puntos que pisa (`arrastra`).
3. **La tela levantada** choca con las cosas (`empuja`): si la mano sube, las levanta y las tumba.

Nadie decide de antemano si sale: `estado` mira al final si cada cosa sigue en la mesa, entera y de pie.

### Lo que no se ve

- La mano coge un trozo ancho, como con dos manos. Con un pellizco, las esquinas se quedan atrás y barren la mesa.
- Desde 2,4 m/s (`RAPIDO`) la mano sigue sola con la fuerza que llevaba: en un móvil no hay pantalla para sacar un metro de mantel.
- Quieto, el mantel agarra mucho más que en marcha. Si no, lo que cuelga delante se lo lleva al suelo.
- Más allá de las tablas, el mantel cae al foso y no tapa nada.
- La física va siempre a los mismos pasos y sin azar, así que el mismo tirón da el mismo resultado. Si el aparato no llega, baja primero la resolución y después los puntos del mantel, en la ronda siguiente.

## Pruebas

- `node mago/pruebas/tiron.mjs`: en las seis rondas, el tirón seco deja la mesa puesta, uno casi igual también, y el lento y el que va hacia arriba la tiran. Unos 20 segundos.
- `node mago/pruebas/tabla.mjs 2,3`: qué pasa con cada velocidad y ángulo en esas rondas (de 0 a 5), para ajustar la dificultad.
- `mago/?ronda=4` empieza por esa ronda. `mago/?quieta` para el reloj, y `__mago.avanza(segundos)` y `__mago.tira(velocidad)` lo mueven a mano.
