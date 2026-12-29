# Vida artificial

Una gota de agua al microscopio: miles de partículas teñidas, con reglas sencillas de atracción y rechazo entre especies, que juntas forman células que se dividen, gusanos y criaturas que se persiguen. Arrastrar las remueve; si el dedo se queda quieto, se apartan. Abajo, a la vista, las criaturas (Células, Serpientes, Caza, Galaxias, Simbiosis y Aleatorio) y «Que muten», que cambia un poco las reglas; en Ajustes se editan una a una.

**Pruébalo:** https://chuchivic.github.io/cacharros/vida-artificial/

## Archivos

Sin compilación. Necesita WebGL 2.

- `js/vida.js`: la simulación (`Life`, con una rejilla para mirar solo a las vecinas) y las escenas (`PRESETS`).
- `js/lente.js`: el microscopio, todo lo que se ve.
- `js/juego.js`: el dedo, la matriz de reglas, los ajustes y el bucle.
- `js/mandos.js`: panel de ajustes.

## Lo que no se ve a primera vista

- **Las criaturas no existen en la simulación**: son partículas sueltas. Los cuerpos salen de dibujar cada una como una mancha borrosa en una textura pequeña (la densidad). Donde la densidad pasa de un umbral hay citoplasma; justo en el borde, membrana; por fuera, el halo claro de un contraste de fases. Encima va cada partícula como un gránulo.
- **Los colores son tintas**: la textura guarda lo que cada una le quita a la luz blanca, así que dos especies juntas oscurecen y mezclan, como en un portaobjetos.
- **Las estelas** no son un fundido de la pantalla: la densidad anterior se va borrando poco a poco, y los cuerpos que se mueven se estiran.
