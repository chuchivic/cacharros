# Cómo funciona `pasta.js`

La losa es una rejilla de 1024 × 768 puntos (0,6 mm cada uno). Cada punto guarda la altura de la pintura, en milímetros, y su color como pigmento (absorción en ocho bandas y dispersión), del motor explicado en [`mancha/js/pintura.md`](../../mancha/js/pintura.md).

Cada paso de la espátula hace tres cosas:

1. **Arrastra.** La pasta de alrededor se mueve con un flujo sin divergencia (sale de una función de corriente), que no crea ni gasta pintura. Solo con esto los colores no se mezclarían: al dar la vuelta, cada uno vuelve casi a su sitio.
2. **Raspa.** Debajo del filo cabe una capa fina, menos cuanto más se aprieta. El filo, en 48 columnas, carga parte de lo que sobra, lo va soltando donde falta y cambia un poco con lo que pisa: de ahí salen las vetas y los verdes. Lo que no le cabe lo empuja por delante.
3. **Cede.** Si una cuesta pasa de `CEDE`, cae al punto de al lado. Por eso los chorros aguantan de pie pero no hay agujas.

La pintura total, contando la del filo, no cambia; lo comprueba `pruebas/pasta.test.mjs`. El pincel de `pintura.js` no se usa porque sus cerdas tienen un tope de carga y en un pegote gordo la perderían.

`recoge()` devuelve solo los rectángulos que han cambiado, ya en color. `obrero.js` no recibe otro encargo hasta acabar el anterior: si va lento, la pintura llega algo tarde, pero no se acumula cola ni se pierden fotogramas.
