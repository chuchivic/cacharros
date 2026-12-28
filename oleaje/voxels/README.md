# Oleaje de voxels

El [Oleaje](../) hecho de cubitos: mar abierto, una costa con rocas y una piscina, con el mismo menú y three.js.

**Pruébalo:** https://chuchivic.github.io/cacharros/oleaje/voxels/

- **Mar abierto y rocas**: columnas de voxels que suben y bajan de cubo en cubo con las olas de `oleaje` (mar de fondo, mar de viento y aguas someras, con los mismos números). Cerca de la cámara los cubos son pequeños y se doblan de tamaño en seis niveles hasta el horizonte. Las olas que rompen en la roca sueltan cubitos.
- **Piscina**: miles de cubitos sueltos que se comportan como agua (fluido FLIP/PIC, en el procesador). El viento y la lluvia empujan los de arriba.
- **Sólo en la piscina**: terremoto, salto, remolino, géiser, inclinarla cogiéndola por el borde, cinco maneras de empezar (calma, presa, doble presa, gota gigante y torre), colores, gravedad, salpicadura y tamaño del voxel.
- **Versiones**: el selector «Malla · Voxels · Realista» lleva la escena y los ajustes a las otras versiones en la dirección. Los parámetros están en el [README principal](../../README.md#versiones-de-oleaje).
- **Teclado**: 1, 2 y 3 cambian de escena · O ola gigante · L lluvia · M sonido. En la piscina, WASD o flechas empujan · Espacio agita · Q terremoto · P pausa · R reinicia.

## Para que vaya fluido

- Las columnas las mueve y las colorea la tarjeta gráfica, y sólo se dibujan las losas que ve la cámara.
- En la piscina no se dibujan los cubitos rodeados de agua. Si un paso de la simulación tarda demasiado, se vuelve a llenar con menos cubitos.
- La calidad cambia el número de columnas y de cubitos (tabla `QUAL` de `js/base.js`). En el móvil empieza en Ligera, y la resolución baja sola si hace falta.
- El mar y las rocas necesitan WebGL 2. Sin él sólo está la piscina.

## Código

Sin compilación: `index.html` tiene la página y `js/` el resto, en scripts que se cargan en este orden.

| Archivo | Qué hace |
|---|---|
| `base.js` | Estado, calidades y arranque de three.js |
| `olas.js` | Las olas, el cielo, la luz y el terreno de `oleaje` |
| `sonido.js` | El sonido de `oleaje`, tal cual |
| `mar.js` | Columnas de voxels del agua y de la roca |
| `salpicaduras.js` | Cubitos que saltan, choques con la roca y lluvia |
| `fluido.js` | El fluido de la piscina |
| `piscina.js` | El vaso, sus cubitos, su movimiento y su luz |
| `main.js` | Escenas, dedos, teclado, menú y bucle |

`sonido.js` y las olas de `olas.js` son copias: si cambias la física o el sonido en `oleaje/oleaje.js`, cámbialos también aquí.
