# Remolino (prueba)

Remover óleo con una espátula sobre una losa de mármol, en realidad virtual. Es una prueba para decidir si va fluida y si da gusto: no está en la portada ni en el paso de una experiencia a otra.

**Pruébala:** https://chuchivic.github.io/cacharros/remolino/

- **Remover**: la espátula va en el mando; sin mandos, el índice. Cuanto más bajas la mano, más aprieta.
- **Cargar y extender**: el óleo se acumula en la hoja y se queda al levantarla. De canto rasca y carga; plana, lo extiende. El dedo carga mucho menos.
- **Despegar**: al levantar la espátula o el dedo, el óleo se estira en hilos que se afinan, se rompen y dejan picos en la losa y un resto en la hoja. Cremoso, hilos largos que caen en curva; espeso, cortos y con picos altos.
- **Dureza**: el tirador de la izquierda, de cremoso a espeso. Se coge con el gatillo o pellizcando.
- **Echar más**: coge un tubo con el gatillo (o pellizcando) y aprieta sobre la losa.
- **Limpiar**: la espátula en el trapo un momento, y queda limpia; si insistes (segundo y medio), se limpia la losa. En pantalla, un toque para cada cosa.
- **A o X** coloca la mesa delante.
- **Sin gafas**, lo mismo con el dedo o el ratón.

La tarjeta de la mesa enseña los fps, lo que tarda la pintura (media, en su hilo) y el peor fotograma del último segundo. Si va justa: `?sombra=0` quita la sombra que se echa la pintura y `?escala=0.8` baja la resolución.

## Archivos

- `js/pasta.js`: el movimiento de la pintura. Los pigmentos y la mezcla (Kubelka-Munk) son los del motor de Aprender a mirar, en `../mancha/js/pintura.js`, sin cambios.
- `js/obrero.js`: la pintura, en un hilo aparte. Solo devuelve los trozos que cambian.
- `js/losa.js`: la losa en relieve, con el brillo y la sombra calculados para cada ojo.
- `js/hilos.js`: los hilos al despegar: su forma, cuándo se rompen y cómo caen.
- `js/cosas.js`: tubos, espátula, trapo, lámpara, manos, el mando de la dureza y el pegote de la hoja (`Pegote`). `js/sonido.js`: el sonido, sintetizado.

Pruebas: `node --test remolino/pruebas/pasta.test.mjs`
