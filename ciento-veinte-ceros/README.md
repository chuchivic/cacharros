# Ciento veinte ceros

Cuántas partidas de ajedrez son posibles, dibujadas a tinta hasta que no queda papel. Primero da vértigo; luego vuelve a la tuya.

**Pruébalo:** https://chuchivic.github.io/cacharros/ciento-veinte-ceros/

- **Juegas por los dos bandos**, dos jugadas blancas y dos negras: tocando, arrastrando o con el teclado. Con cada una aparecen todas las alternativas y la tuya queda en rojo, con su número exacto: 20, 400, 8.902 y 197.281.
- **El scroll aleja la vista** desde la punta de tu rama. Las ramas llenan el papel, los átomos salen como estrellas y no bastan, y todo se recoge por el hilo rojo hasta tu tablero.
- **Lámina** de 2400 × 3200 con tu árbol, para guardar o compartir.
- **Sonido** puesto: empieza con el primer toque o tecla: una plumilla que se multiplica hasta sonar a lluvia y se corta en el negro.
- **Teclado**: flechas, Intro y Escape en el tablero; ↓ ↑, Inicio y Fin en el recorrido. Con movimiento reducido se salta de parada en parada, sin viaje.

`?partida=d2d4-g8f6-c2c4-e7e6` empieza con una partida ya jugada. `?medidor` enseña fotogramas por segundo, resolución y trazos. `?dpr=1` fija la resolución; si no, baja sola cuando faltan fotogramas.

## Las cifras

Aquí una jugada es un movimiento de un bando. Los cuatro primeros recuentos se comprueban con chess.js; los de 13 y 15 jugadas son de [OEIS A048987](https://oeis.org/A048987). El uno con ciento veinte ceros es la estimación de Shannon (1950), un orden de magnitud. Los átomos (unos 10^80) y la arena (de 7,5 × 10^18 a 4 × 10^20 granos) también son estimaciones; con quince jugadas se pasa de las dos de arena. Las fuentes están en la propia página, en «De dónde salen las cifras».

## Por dentro

Lo que se ve es una función pura del scroll, así que hacia atrás salen los mismos píxeles que hacia delante.

- **Las cuatro primeras jugadas** se dibujan todas: 206.603 curvas en la tarjeta gráfica, una por jugada. Cada partida tiene su punto del disco, calculado de antemano.
- **Desde la quinta**, cada trazo representa muchas partidas. Son 252.477 trazos que crecen unos de otros en una red que se repite sin costura hacia fuera. Se dibujan una vez en una textura que guarda cuándo le llega la tinta a cada punto, y cada fotograma solo compara. Cada téxel lo pisa algún trazo: el negro es acumulación, no un fundido.

`herramientas/arbol.mjs` y `herramientas/red.mjs` calculan `datos/` · `js/partidas.js` recuento y número de cada partida (con chess.js) · `js/tablero.js` diagrama y jugadas · `js/red.js` lee la red · `js/lienzo.js` WebGL 2 · `js/guion.js` zoom, estrellas y frases · `js/sonido.js` síntesis · `js/lamina.js` la lámina · `js/main.js` partida, scroll y calidad.

## Pruebas

```
node pruebas/partidas.mjs       # recuentos con chess.js, datos, cifras de las frases, zoom sin saltos, red sin huecos
node pruebas/pagina.cjs         # en Chromium: jugar, pantallas, ida y vuelta idénticas, página negra, sonido, lámina (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2) y la tipografía Old Standard TT (OFL). Las piezas (`js/piezas.js`) son de [Cburnett y Rfc1394, en Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces/Standard) (CC BY-SA 3.0), en la versión de [cm-chessboard](https://github.com/shaack/cm-chessboard), con los colores cambiados.
