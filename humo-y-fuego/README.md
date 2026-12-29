# Humo y fuego

Seis sitios a oscuras que se ven por donde los alumbra el fuego: una hoguera en un pinar, una vela sobre un bodegón, una chimenea al atardecer, explosiones en el desierto, dos fuegos en la playa y una cerilla en una pared con el retrato de un gato. Dinámica de fluidos 2D (fluidos estables de Stam), con sonido. Sin herramientas: lo que hay bajo el dedo decide.

- En el aire, arrastrar sopla. Desde la llama, te llevas el fuego.
- En la hoguera, el caldero cuelga de una rama: se coge o se empuja y se balancea. No sale en los demás sitios.
- En la explosión, un toque provoca otra; la cerilla gastada se enciende tocándola.
- Abajo, a la vista, los seis sitios. En Ajustes: el aire, quitar el caldero y dibujar paredes.
- Teclado: ← y → soplan, 1 a 6 cambian de sitio, R empieza otra vez y Espacio pausa.

**Pruébalo:** https://chuchivic.github.io/cacharros/humo-y-fuego/

## Archivos

Sin compilación. Necesita WebGL 2.

- `js/fluido.js`: la simulación (temperatura y humo en una rejilla) y qué arde en cada sitio (`SCENES`). Las posiciones van en fracciones de la pantalla.
- `js/sitios.js`: los seis sitios pintados (`SITIOS`), con las mismas fracciones que `SCENES`, y sus valores de luz.
- `js/pantalla.js`: el sombreador que junta sitio, humo y llama, y las chispas.
- `js/juego.js`: lo que se toca, el caldero y el bucle.
- `js/sonido.js`: rugido, chasquidos, soplido y explosión, hechos con ruido filtrado.
- `js/mandos.js`: panel de ajustes.

## Lo que no se ve a primera vista

- **Cada sitio se pinta dos veces**: el color, a plena luz, y el `alcance`, cuánto le llega la luz del fuego a cada punto (0, el cielo o lo que brilla solo; 1, lo que está al lado). En `pinta`, `capa(alcance, dibujo)` hace las dos a la vez, de atrás adelante.
- **La luz** sale de la temperatura: cada bloque caliente cuenta como una lámpara y se suma en una rejilla muy gruesa. `fuerza` la ajusta por sitio; una llama enorme se comprime para que no lo queme todo.
- **La llama** se dibuja a partir de una rejilla pequeña: se suaviza con una lectura bicúbica y dos ruidos que suben le muerden el borde (`detalle`; casi cero en la vela).
- **La escena acaba donde empieza la barra**: el lienzo mide la pantalla menos `--barra`.
- **El caldero** es un péndulo: la cadena tira pero no empuja, así que se afloja si sube. El aire que sopla a sus lados lo mueve, y es sólido para el fluido.
- El fuego se adelanta 50 pasos al entrar para que se llegue con él ya prendido.
