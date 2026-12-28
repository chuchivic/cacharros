# Cómo funciona `pasta.js`

La losa es una rejilla de 1024 × 768 puntos (0,6 mm cada uno). Cada punto guarda la altura de la pintura, en milímetros, y su color como pigmento (absorción en ocho bandas y dispersión), del motor explicado en [`mancha/js/pintura.md`](../../mancha/js/pintura.md).

`dureza` va de 0 (cremoso) a 1 (espeso). Cada paso de la espátula hace cuatro cosas:

1. **Arrastra**, solo por debajo de 0,5. La pasta de alrededor se mueve con un flujo sin divergencia (sale de una función de corriente), que no crea ni gasta pintura. Es lo que la hace parecer líquida, y alisa los surcos; el óleo espeso solo se mueve donde se toca.
2. **Raspa**, a pasos cortos: si son largos queda un rizado como de pana. Debajo del filo cabe una capa fina, menos cuanto más se aprieta. Lo que sobra sube a la hoja o se empuja por delante; donde falta, la hoja lo pone. `plano` reparte: de canto (0) carga, plana (1) extiende. Además cambia un poco de color con lo que pisa: de ahí salen las vetas y los verdes.
3. **Acomoda** lo que lleva la hoja, una rejilla de 48 × 32 casillas con altura y color. Lo que entra por la punta empuja hacia el mango hasta llenar cada casilla (`lleno`); al extender, el montón baja hacia la punta. Llena del todo, ya no carga más.
4. **Cede.** Si una cuesta pasa de `CEDE`, cae al punto de al lado: unos 38 grados en cremoso y 71 en espeso.

La pintura total, contando la de la hoja, no cambia; lo comprueba `pruebas/pasta.test.mjs`. El pincel de `pintura.js` no se usa porque sus cerdas tienen un tope de carga y en un pegote gordo la perderían.

`recoge()` devuelve solo los rectángulos que han cambiado, ya en color. `obrero.js` no recibe otro encargo hasta acabar el anterior: si va lento, la pintura llega algo tarde, pero no se acumula cola ni se pierden fotogramas.
