# ¿De qué color es lo blanco?

Un bodegón con un limón, una jarra y un paño blanco, pintado a lo largo de un día. Entras de noche con una llama y acabas abriendo la ventana. **En obras:** faltan las secciones de la tarde y el final.

1. **La llama** (Savoldo). Mueves una vela y aparece el volumen. Luego haces redondo un limón con dos pinceles, claro y oscuro.
2. **El foco** (La Tour y Caravaggio). Colocas un solo rayo de luz y comparas lo que dejas a oscuras.
3. **La bisagra** (Velázquez). Te acercas a unos lazos hasta que son manchas. Después, tres manchas tuyas se convierten en un paño.
4. **El relamido** (Cabanel). Un pincel suave funde el limón. Hay que saber parar.
5. **La ventana** (Monet). Entra el día y las sombras dejan de ser negras.

Ratón, dedo, lápiz con presión o teclado (flechas y Espacio). Lo que pintas no sale del aparato.

## Archivos

- `pintura.js`: el motor de óleo. Cada punto guarda color y grosor; los pigmentos se mezclan como pintura y no como luz. Lo comparte con «El color inocente».
- `mano.js`: pintar con dedo, ratón, lápiz o teclado en cualquier lienzo.
- `cuarto.js`: la habitación con una luz que se mueve.
- `noche.js` y `ventana.js`: las secciones.
- `limon.js` y `limon.html`: el limón de muestra y la primera prueba del pincel.
- `taller/`: los programas que pintan `escena/`. No hacen falta para ver la página. `node taller/ventana.mjs ancha`, `node taller/ventana.mjs alta` y `node taller/hoja.mjs` (necesitan ImageMagick).

La página no se compila. El bodegón es un modelo propio, no una obra real. Las obras son del [Metropolitan Museum of Art](https://www.metmuseum.org/), con el enlace a cada ficha en su pie.
