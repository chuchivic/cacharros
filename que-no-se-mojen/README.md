# Que no se mojen

Eres un gigante sentado delante de un pueblo diminuto y se pone a llover: tu mano es el techo. En realidad virtual, tranquila y sin perder nunca. Tres minutos.

**Pruébala:** https://cacharros.eu/que-no-se-mojen/

![La plaza con la mano encima y los vecinos debajo](docs/plaza.jpg)

- **Tapar**: la lluvia se corta con la forma de la mano, dedos y huecos incluidos. Los vecinos corren a lo seco y se mueven contigo.
- **Llevar a alguien a casa**: baja la mano despacio y déjala quieta. Se suben hasta tres a los dedos, abren el paraguas y se bajan al acercarlos a su puerta, que es del color de su ropa.
- **Con brusquedad**, los de abajo huyen y los de arriba se agarran o bajan flotando con el paraguas. Nadie se cae ni se pierde.
- **Palma arriba**, el agua hace charco. Al inclinarla, se vierte.
- **Final**: escampa, salen todos y el señor del periódico te seca un dedo con su toalla y lo abraza. Si no acercas la mano, la agita. Luego se vuelve a nublar.
- **Con las manos o con los mandos** (el gatillo pone la palma arriba). **A o X** coloca la mesa delante; **B o Y mantenido**, o un dedo en la otra muñeca, saca [las otras experiencias](../virtual/README.md).
- **Sin gafas**: la mano sigue al ratón o al dedo. Pulsar, o esperar quieto, la baja; clic derecho, G o el botón la giran.

Para probar: `?ver` entra sin pasar por la portada, `?t=140` empieza en ese segundo, `?fps` enseña el medidor y `?escala=0.8` baja la resolución.

## Archivos

- `js/techo.js`: la mano vista desde arriba, en una rejilla de 4 mm. De ahí salen las gotas que se paran, quién está a cubierto, la sombra y lo seco del suelo.
- `js/mano.js`: la mano, modelada por programa sobre los 25 huesos de WebXR; el charco y lo que pasa al perderla de vista.
- `js/vecinos.js`: qué hace cada uno, solo números. `js/figuras.js`: cómo se dibujan.
- `js/guion.js`: la tarde, desde las primeras gotas hasta el sol. `js/pueblo.js`: casas, plaza y cielo. `js/lluvia.js`, `js/luz.js`, `js/sonido.js` (sintetizado).
- `js/entrada.js`: manos, mandos, ratón y dedo. `js/main.js` lo junta.

## Lo que no se ve a primera vista

- Todo se calcula en las medidas del pueblo (`puesto`), con el origen en el centro de la plaza: por eso la mesa se puede recolocar sin molestar a nadie.
- Quien va subido está cogido a un punto del dedo, sin física. Si las gafas pierden la mano, se queda donde estaba y se desvanece despacio, con sus pasajeros encima.
- Umbrales: quieta, menos de 3,2 cm/s; se agarran, a 0,42 m/s; susto, a 0,62 m/s.
- Si a los 26 segundos nadie se ha refugiado, la tarde espera hasta 40 segundos más.
- La manga se alarga solo en pantalla (`uManga`); en las gafas acaba en la muñeca.

Pruebas: `node --test que-no-se-mojen/pruebas/`. Simulan tardes enteras, también con una mano que no para.

**Falta en las gafas de verdad**: todo está probado con emulador. Quedan los 72 Hz, la altura de la mesa, los umbrales, cómo se pierde y vuelve la mano, la vibración y el sonido.

## Licencia

La tipografía es Averia Serif Libre (SIL OFL), con su licencia en `vendor/fuentes/`. three.js, en `../vendor/`, es MIT.
