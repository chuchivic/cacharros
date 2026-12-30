# La prensa

<https://chuchivic.github.io/cacharros/prensa/>. Una prensa hidráulica, un dedo que baja y una apuesta: ¿se aplasta, estalla o aguanta?

## Cómo se juega

- **Bajar.** Se arrastra hacia abajo desde cualquier sitio, o se deja el dedo quieto. Al soltar, sube. Con teclado, flecha abajo o espacio.
- **Mirar antes.** Cada cosa tiene tres versiones casi iguales por fuera, una por final. Un toque la golpea, y el sonido y cómo se mueve son la pista.
- **Apostar.** Sin apuesta la prensa se para al rozar. La primera lata es libre, para aprender.
- **La vitrina.** Quince huecos, uno por versión. Lo que se aplasta se guarda tal como quedó.

| | Se aplasta | Estalla | Aguanta |
|---|---|---|---|
| Lata | Vacía | Llena | De broma: al soltar salen tres serpientes |
| Sandía | De plastilina | De verdad | De playa |
| Pato | De plastilina | De porcelana | De goma |
| Huevo | Duro | Crudo | De madera |
| Yunque | De cartón | De chocolate | De hierro: abolla la prensa |

La primera visita va siempre en el mismo orden: lata vacía, sandía, pato de goma y otra lata, esta vez llena. Después salen tres cosas distintas al azar, con ventaja para lo que falta en la vitrina y para lo que no salió en la tanda anterior.

## Archivos

- `js/fisica.js`: el motor (abajo).
- `js/cosas.js`: las formas y `VERSIONES`, donde se ajusta todo: cuánto cede, cuándo revienta, qué se lee en la aguja.
- `js/trozos.js`: los pedazos (la sandía, con pulpa; lo hueco, en añicos), las gotas, las manchas y las serpientes.
- `js/piel.js`: los materiales, dibujados en el sombreador (rayas, grietas, etiqueta, ojos). `uV` es el número de versión y `vDen` dice si se ve la cara de dentro de un trozo.
- `js/escena.js`: el taller, la prensa, la vitrina y la cámara.
- `js/sonido.js`: todo el sonido, calculado.
- `js/main.js`: la partida, los gestos y la memoria (`localStorage`, clave `prensa`).

## Cómo funciona el motor

Cada cosa es una cáscara cerrada de puntos unidos por aristas (XPBD, diez pasos por cuadro). Tres reglas la distinguen:

- **Lo que lleva dentro.** El agua no se comprime y empuja las paredes; el aire sí, y puede escaparse por el pito.
- **La memoria.** Tira de los puntos hacia la forma de reposo. La goma vuelve; la plastilina la va olvidando.
- **La chapa.** Pasado un límite, la arista se queda doblada: de ahí las arrugas de la lata.

La prensa no es un cuerpo físico: va donde dice el dedo, más despacio cuanto más empuja lo de abajo. La fuerza que mueve la aguja es la que el motor mide de verdad.

Lo duro (`DURA`) es lo mismo con la memoria al máximo: no se deforma. Si tiene `gana`, la prensa se para encima.

El desenlace no está escrito. Estalla si se comprime más de `revienta`; si no, se suelta y se mide cuánto ha recuperado.

## Lo que no se ve

- El pato de goma es un tentetieso (`tieso`): sin eso se quedaba de morros al soltarlo.
- El huevo gira al tocarlo, como en la cocina: el duro da vueltas limpias mucho rato; el crudo se tambalea y se para enseguida (`baila` y `tumbo`).
- El yunque de hierro nunca sale el último, para que se vea la marca en la plancha el resto de la tanda. Con la siguiente, la plancha vuelve nueva.
- Al olvidar su forma, la plastilina corre el centro de la memoria. Sin devolverlo a su sitio en cada paso, el huevo duro salía volando.
- El zumo es rosa claro a propósito. En rojo oscuro, la pared parecía otra cosa.
- Con movimiento reducido no hay cámara lenta, ni sacudida, ni gotas en el cristal.
- Si va por debajo de 42 cuadros por segundo, baja la nitidez y luego simplifica las sombras.

**Siempre al mismo paso.** Con pasos de más de 1/60 de segundo la lata vacía se arruga sola, y con pasos muy cortos vibra. Si el aparato va lento, el bucle da varios por imagen; en pantallas de 120, uno cada dos. Además, una lata quieta se duerme (`vela`, en `fisica.js`) hasta que la toca la prensa, el dedo o el cepillo.

## Pruebas

- `node prensa/pruebas/fisica.mjs`: las quince versiones, sin pantalla.
- `node prensa/pruebas/fotos.cjs carpeta [dedo|raton|nuevas|reparto]`: gestos de verdad y fotos, con el repo servido en el 8000.
- `?cosas=goma,llena` elige lo que sale, `?fps` enseña el rendimiento y `?para` detiene el reloj, que se adelanta con `prensa.haz(segundos)`.
