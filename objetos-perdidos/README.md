# Objetos perdidos

Trabajas en la ventanilla de objetos perdidos de una estación. Quien llega no habla: explica con gestos lo que ha perdido. Coges las cosas de los estantes, las agitas junto al oído, las abres y se las das. En realidad virtual, tranquila, sin puntos ni reloj. Unos siete minutos.

**Pruébala:** https://cacharros.eu/objetos-perdidos/

![La abuela pide su dentadura](docs/ventanilla.jpg)

- **Coger**: lo pequeño se pellizca y lo grande se rodea con la mano. Las cosas se inclinan y se encienden un poco antes de tocarlas, para saber qué vas a coger.
- **Probar**: los botes suenan distinto por dentro, la caja de música tiene manivela, la caracola se oye al acercarla, la matrioska y la maleta piden las dos manos, y las gafas enseñan lo que ha perdido quien tienes delante.
- **Dar**: se acerca a su mano, se deja en el tapete o se le lanza. Si no era eso, lo dice con la cara y te lo devuelve. Si pasa un rato sin acertar, mira hacia el estante; más tarde, lo señala.
- **Quién viene**: primero la abuela, luego cuatro al azar y siempre la misma al final.
- **De pie o sentado**: la cabeza se lleva siempre a la misma altura, así que todo queda a mano. Se puede dar un paso, asomarse o agacharse: la sala no se mueve.
- **A o X** (o el botón de Meta) centra. **B o Y mantenido**, o un dedo en la otra muñeca, saca [las otras experiencias](../virtual/README.md). Al acabar, el gatillo o un pellizco al aire abren otra vez.
- **Sin gafas**: apretar sobre una cosa la coge, arrastrar la lleva y un toque la prueba. Arrastrar el fondo mira alrededor.

Para probar: `?orden=abuela,nina,ultima` elige quién viene (abuela, calcetin, nina, miope, musico, friolero, pijama, buzo, mago, ultima), `?fps` enseña el medidor y `?escala=0.8` baja la resolución.

## Archivos

- `js/medidas.js`: dónde está todo, en metros. De ahí salen la sala, los choques y la luz.
- `js/manos.js`: dedos, mandos o ratón, convertidos en lo mismo. `js/mano.js`: el esqueleto y el guante.
- `js/agarre.js`: coger, llevar, pasar de mano, soltar y lanzar.
- `js/fisica.js`: los choques; explicada en [`js/fisica.md`](js/fisica.md).
- `js/cosas.js`: cada cosa y lo que hace en la mano.
- `js/cuerpo.js`: huesos, brazos y cara de la gente. `js/gente.js`: quién es cada uno y sus gestos. `js/guion.js`: qué pasa en la ventanilla y el final.
- `js/jugador.js`: la cabeza, el centrado y el manejo sin gafas. `js/sonido.js`: todo sintetizado.
- `js/mundo.js`, `js/sala.js`, `js/mallas.js`: sombreadores, sala y lectura de `datos/modelos.bin`.
- `taller/`: hace las formas y hornea la luz. Tras tocar una forma o una medida, desde la raíz del repositorio: `node --import ./objetos-perdidos/taller/three.mjs objetos-perdidos/taller/hornear.mjs`.

## Lo que no se ve a primera vista

- **Nada salta a la mano.** Al cogerla, se guarda la postura de la cosa respecto a la muñeca y se mueve con ella. Los dedos dibujados se paran donde tocan.
- **Cerrar y abrir no miden lo mismo.** Hay que abrir 18 mm más de lo que hizo falta para coger. Cada cosa tiene sus medidas (`fino`, `gordo`), y un puño que ya venía cerrado no coge nada.
- **Si las gafas pierden la mano**, la cosa se queda quieta en el aire medio segundo. Si la mano vuelve, sigue cogida.
- **Al lanzar** cuenta el tramo más rápido de la última décima de segundo, porque al abrir la mano ya se está frenando.
- **Lo que se cae vuelve solo a su sitio**: nunca hay que buscar nada por el suelo.
- **Al levantarse o sentarse**, la altura se reajusta con un fundido corto. Agacharse un momento no lo activa.
- El reloj de la pared y el despertador dan la hora de verdad.
- El final dibuja unas 30 llamadas y 290.000 triángulos entre los dos ojos.

Pruebas: `node --import ./objetos-perdidos/taller/three.mjs --test objetos-perdidos/pruebas/*.test.mjs`, desde la raíz.

## Falta en las gafas de verdad

Todo está probado con emulador, de pie y sentado, con manos y con mandos. Queda por saber:

- si coger, agitar y dar da gusto, que es lo que importa: los umbrales de la pinza y del puño, y lo que tarda en soltar;
- si aguanta 72 Hz en Quest 2 (`?fps`);
- cómo se lleva con los fallos reales al seguir las manos, sobre todo una encima de la otra;
- el sonido y la vibración, que nadie ha oído ni notado todavía;
- si los gestos se entienden sin ayuda.

## Licencia

La tipografía es Barlow Condensed (SIL OFL), con su licencia en `vendor/fuentes/`. three.js, en `../vendor/`, es MIT. Las formas, la luz y los sonidos se hacen aquí por programa.
