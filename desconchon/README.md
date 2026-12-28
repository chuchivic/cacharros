# El desconchón

A la pared le falta un trozo de pintura. Mezclas su color, lo tapas y, si aciertas, el parche desaparece. Luego se hace de noche.

**Pruébalo:** https://chuchivic.github.io/cacharros/desconchon/

Es una prueba con una sola pared: todavía no está en la portada. Si engancha, tendrá más.

- **Juzga el ojo**: no hay puntos ni porcentajes. El parche se ve o no se ve, y una frase dice hacia dónde se ha ido el color.
- **Sin modos**: tocar un tubo echa una gota, arrastrar en la losa remueve y arrastrar en la pared pinta. Sin remover, salen vetas.
- **La bombilla**: la pared lleva viridiana, ocre y blanco. De día se iguala con amarillo, azul y blanco, pero con una bombilla esas mezclas se separan (metamerismo). Entonces aparecen los tubos de quien la pintó.

Sin compilación. `js/color.js` mira las ocho bandas del motor con luz de día (D65) o de bombilla (iluminante A) y decide si se nota (`IGUAL`); `js/pared.js` es la pared; `js/mesa.js`, la losa, que cuenta las gotas para que la mezcla removida sea exacta; `js/main.js`, los pasos. El motor de óleo es el de Mancha (`../mancha/js/pintura.js`), que viene de Aprender a mirar.

Pruebas del color: `node --test desconchon/pruebas/color.test.mjs`
