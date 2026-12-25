# Ciento veinte ceros

Cuántas partidas de ajedrez son posibles, dibujadas a tinta hasta que no queda papel.

**Prototipo.** De momento solo está el zoom: del árbol real de 197.281 partidas a la página negra. Faltan el tablero, las estrellas, la vuelta por el hilo rojo, la lámina y el sonido. No está enlazado en la portada.

- `?partida=d2d4-g8f6-c2c4-e7e6` cambia la partida que va en rojo.
- `?medidor` enseña fotogramas por segundo, resolución y trazos. `?dpr=1` fija la resolución; si no, baja sola cuando faltan fotogramas.

## Por dentro

Lo que se ve es una función pura del scroll, `vista(t)`, así que hacia atrás salen los mismos píxeles que hacia delante.

- **Las cuatro primeras jugadas** se dibujan todas: 206.603 curvas en la tarjeta gráfica, una por jugada. Cada partida tiene su punto del disco, calculado de antemano.
- **Desde la quinta**, cada trazo representa muchas partidas. Son 252.477 trazos que crecen unos de otros en una red que se repite sin costura hacia fuera. Se dibujan una vez en una textura que guarda cuándo le llega la tinta a cada punto, y cada fotograma solo compara. Cada téxel lo pisa algún trazo: el negro es acumulación, no un fundido.

`herramientas/arbol.mjs` y `herramientas/red.mjs` calculan `datos/` · `js/partidas.js` recuento y número de cada partida (con chess.js) · `js/red.js` lee la red · `js/lienzo.js` WebGL 2 · `js/guion.js` zoom y frases · `js/main.js` scroll y calidad.

## Pruebas

```
node pruebas/partidas.mjs       # recuentos con chess.js, datos, cifras de las frases, zoom sin saltos, red sin huecos
node pruebas/zoom.cjs           # en Chromium: ida y vuelta idénticas, página negra, teclado, movimiento reducido (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2) y la tipografía Old Standard TT (OFL).
