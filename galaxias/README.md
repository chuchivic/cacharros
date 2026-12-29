# Choque de galaxias

Simulador 3D de colisiones de galaxias: decenas de miles de estrellas forman colas de marea, anillos y puentes cuando dos galaxias se cruzan, y se ven como en una astrofotografía.

**Pruébalo:** https://chuchivic.github.io/cacharros/galaxias/

- Escenas: Las Antenas, Los Ratones, Rueda de carro, Vía Láctea y Andrómeda, Satélite devorado y Grupo compacto. Abajo, el pie de la foto: cuál es y cuántos años lleva.
- Arrastra en el vacío para lanzar una galaxia nueva: una línea muestra por dónde irá. Si coges una galaxia, giras la vista; con dos dedos o la rueda, te acercas.
- Abajo, a la vista, los seis choques. En Ajustes: qué galaxia se lanza, la velocidad del tiempo, brillo, estelas de larga exposición y fricción entre halos.

Modelo simplificado (al estilo de Toomre & Toomre, 1972): cada galaxia tiene un halo que atrae a las demás y las estrellas se mueven bajo esa gravedad sin atraerse entre sí.

## Archivos

Sin compilación. three.js r128 (`../vendor/`).

- `js/motor.js`: la gravedad (`Galaxies`) y los seis choques (`SCENES`).
- `js/foto.js`: cómo se pasa de puntos a fotografía.
- `js/juego.js`: cámara, lanzar, panel y bucle.

## Lo que no se ve a primera vista

- **Las estrellas se suman sin tope** en una imagen de coma flotante y al final se estira con arcoseno hiperbólico conservando el color: se ven a la vez las colas tenues y los núcleos.
- **El polvo** son estrellas de la cara interior de los brazos que no brillan: se dibujan después, con los mismos vértices y un índice aparte, y le quitan luz a lo de detrás. Siguen la gravedad, así que las bandas oscuras se estiran con las colas. Con estelas no se dibuja.
- **El fondo** (nuestra galaxia, muy floja) se calcula por la dirección de la mirada y solo se repinta si la cámara se mueve.
- Las estrellas con puntas y las galaxias lejanas son adorno, en una esfera muy grande.
