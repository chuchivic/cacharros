# Globo de agua

<https://chuchivic.github.io/cacharros/globo/>. Llenas un globo, lo balanceas y lo pinchas a cámara lenta para apagar las velas de la mesa. El agua sigue hacia donde iba, así que importa cuándo lo pinchas.

## Cómo se juega

- **Llenar.** Se mantiene el dedo. Cuanto más lleno, más agua, pero revienta entre 3,1 y 4 litros, cada vez en un punto distinto. Antes cruje y tiembla.
- **Balancear y pinchar.** Se arrastra el globo y se suelta. Un toque lo pincha por donde tocas.
- **Llevar el tiempo.** Mientras cae, arrastrar a los lados lo adelanta o lo atrasa. Un toque lo acelera.
- **Ganar.** Hay seis mesas y se cuentan los globos. Las velas apagadas siguen apagadas para el siguiente. Las bajas caen con salpicaduras; las altas piden puntería; la azul no se puede apagar. Los récords van en `localStorage`, clave `globo`.

## Archivos

- `js/goma.js`: el globo antes de pincharlo.
- `js/agua.js`: el agua.
- `js/rompe.js`: el reventón. Junta los dos, abre la goma, saca las gotas y decide qué velas se apagan.
- `js/obrero.js`: calcula el reventón en otro hilo.
- `js/luz.js` y `js/pinta.js`: la luz y el dibujo.
- `js/mesas.js`: dónde va cada vela. Aquí se añaden mesas.
- `js/sonido.js`: el sonido, calculado. Sin tonos en el agua, que suenan a campanilla.
- `js/main.js`: la partida, los gestos, el tiempo y la cámara.

## Cómo funcionan los motores

**La goma** es una cáscara de 642 puntos unidos por muelles que solo tiran, con un volumen dentro que no cambia. De ahí salen el temblor y el peso al balancearlo.

**El agua** son unas 3.000 partículas que pasan su velocidad a una rejilla y la recogen de vuelta (MLS-MPM), con la presión de un fluido casi incompresible. Al pinchar se llena de partículas la forma exacta que tenía el globo.

**Está grabado.** El otro hilo calcula un segundo de agua en unos dos, y manda un cuadro cada 1 a 5 milésimas. Lo que se ve es esa grabación, que empieza casi parada; por eso el dedo puede ir hacia atrás. Si el aparato va lento, la imagen espera al cálculo.

**Las gotas** que saltan al chocar son más pequeñas que la rejilla. Cada una es un tiro parabólico: se guarda de dónde sale y su sitio se calcula en cada instante.

**El dibujo** se hace en la pantalla, no con una malla: bolitas, su profundidad alisada sin pasar de un borde a otro y, de ahí, reflejos y refracción. En los primeros instantes se añade la forma lisa del globo. El charco se suma visto desde arriba en una textura, y la mesa lo usa para brillar.

No usa WebGPU, para que funcione en cualquier móvil.

**Pasos cortos.** La goma no aguanta pasos de más de 1/60 de segundo: saca picos. Si el aparato va más lento, se dan varios por imagen.

## Pruebas

- `node globo/pruebas/agua.mjs [mesa]`: que cada mesa se pueda ganar, sin pantalla.
- `node globo/pruebas/fotos.cjs carpeta [dedo|raton]`: gestos de verdad y fotos, con el repo servido en el 8000.
- `?mesa=3` empieza en esa, `?fps` enseña el rendimiento y `?para` detiene el reloj, que se adelanta con `globo.haz(segundos)`.
