# Remolino (prueba)

Remover óleo con una espátula sobre una losa de mármol, en realidad virtual. Es una prueba para decidir si va fluida y si da gusto: no está en la portada ni en el paso de una experiencia a otra.

**Pruébala:** https://chuchivic.github.io/cacharros/remolino/

- **Remover**: la espátula va en el mando; sin mandos, el índice. Cuanto más bajas la mano, más aprieta.
- **Echar más**: coge un tubo con el gatillo (o pellizcando) y aprieta sobre la losa.
- **Limpiar**: medio segundo con la espátula en el trapo.
- **A o X** coloca la mesa delante.
- **Sin gafas**, lo mismo con el dedo o el ratón.

La tarjeta de la mesa enseña los fps, lo que tarda la pintura (media, en su hilo) y el peor fotograma del último segundo. Si va justa: `?sombra=0` quita la sombra que se echa la pintura y `?escala=0.8` baja la resolución.

## Archivos

- `js/pasta.js`: el movimiento de la pintura. Los pigmentos y la mezcla (Kubelka-Munk) son los del motor de Aprender a mirar, en `../mancha/js/pintura.js`, sin cambios.
- `js/obrero.js`: la pintura, en un hilo aparte. Solo devuelve los trozos que cambian.
- `js/losa.js`: la losa en relieve, con el brillo y la sombra calculados para cada ojo.
- `js/cosas.js`: tubos, espátula, trapo, lámpara y manos. `js/sonido.js`: el sonido, sintetizado.

Pruebas: `node --test remolino/pruebas/pasta.test.mjs`
