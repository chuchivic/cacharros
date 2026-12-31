# Cómo funciona `pasta.js`

La losa es una rejilla de 1024 × 768 puntos (0,6 mm cada uno). Cada punto guarda la altura de la pintura, en milímetros, y su color como pigmento (absorción en ocho bandas y dispersión), del motor explicado en [`mancha/js/pintura.md`](../../mancha/js/pintura.md).

`dureza` va de 0 (cremoso) a 1 (espeso). Cada paso de la espátula hace cuatro cosas:

1. **Arrastra**, solo por debajo de 0,5. La pasta de alrededor se mueve con un flujo sin divergencia (sale de una función de corriente), que no crea ni gasta pintura. Es lo que la hace parecer líquida, y alisa los surcos; el óleo espeso solo se mueve donde se toca.
2. **Raspa**, Debajo del filo cabe una capa fina, menos cuanto más se aprieta. Lo que sobra sube a la hoja o se empuja por delante; donde falta, la hoja lo pone. Cuánto carga y cuánto extiende lo dice `postura` (abajo). Además cambia un poco de color con lo que pisa: de ahí salen las vetas y los verdes.
3. **Acomoda** lo que lleva la hoja, una rejilla de 48 × 32 casillas con altura y color. Lo que entra por la punta empuja hacia el mango hasta llenar cada casilla (`lleno`); al extender, el montón baja hacia la punta. Llena del todo, ya no carga más.
4. **Cede.** Si una cuesta pasa de `CEDE`, cae al punto de al lado: unos 38 grados en cremoso y 71 en espeso.

Después, `sinGrano` quita los puntos sueltos que quedan más altos o más bajos que sus cuatro vecinos; surcos y crestas, que son líneas, no los toca.

## La inclinación de la hoja

`arrastra` recibe `alza` (cuánto se levanta la hoja de la losa) y `sube` (hacia dónde sube), y `postura` lo compara en cada paso con la dirección del movimiento:

- **Contra la cuesta**, la hoja es una pala: el filo entra por debajo y la pasta sube.
- **A favor**, la pisa: casi no carga, y debajo queda una cuña (`cuna`), más alta cuanto más lejos del filo.
- **De lado**, algo menos que empujando.
- Casi tumbada extiende vaya hacia donde vaya; muy de pie, empuja más de lo que carga.

El dedo no manda `alza` y trabaja igual en todas las direcciones.

## Los peines

Con `puas` y `diente`, `arrastra` usa `peina` en vez de `raspa`. Cada púa baja la pintura hasta el fondo del surco y aparta lo que sobra a los huecos de los lados, un poco hacia delante. Un peine ni carga ni suelta, y no mueve la pasta de alrededor.

## Al despegar

`hilos.js` decide y dibuja; aquí están las tres operaciones que mueven la pintura. `saca` se la lleva al aire desde la losa y la hoja, `tira` levanta el pico con la pasta del anillo de alrededor y `cae` la devuelve: una parte a la losa, tendida hacia donde cayó el hilo, y otra a la punta de la hoja.

## Que vaya fluida

A mano rápida, la primera versión tardaba 200 o 300 ms en las gafas. Lo que lo arregla:

- **Pasos según la velocidad**: despacio, cortos y finos; deprisa, más largos.
- **`prisa`**: si una tanda pasa de 16 ms, `obrero.js` alarga los pasos, hasta 2,4 veces, y los vuelve a acortar cuando va holgado.
- **Cada empujón va a un solo punto**, al azar entre los cuatro vecinos. Repartirlo costaba el cuádruple; el grano que deja lo quita `sinGrano`.
- **Losetas de 32 × 32** para saber qué recolorear, y donde no hay pintura se copia el mármol.
- **La hoja** se manda como mucho 30 veces por segundo.

La pintura total, contando la de la hoja y la de los hilos, no cambia; lo comprueba `pruebas/pasta.test.mjs`. El pincel de `pintura.js` no se usa porque sus cerdas tienen un tope de carga y en un pegote gordo la perderían.

`recoge()` devuelve solo los rectángulos que han cambiado, ya en color. `obrero.js` no recibe otro encargo hasta acabar el anterior: si va lento, la pintura llega algo tarde, pero no se acumula cola ni se pierden fotogramas.
