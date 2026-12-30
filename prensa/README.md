# La prensa

Prueba, fuera de la portada y de las listas: <https://chuchivic.github.io/cacharros/prensa/>. Una prensa hidráulica, un dedo que baja y una apuesta: ¿se aplasta, estalla o aguanta?

## Cómo se juega

- **Bajar.** Se arrastra hacia abajo desde cualquier sitio, o se deja el dedo quieto. Al soltar, sube. Con teclado, flecha abajo o espacio.
- **Mirar antes.** Cada cosa tiene dos versiones casi iguales por fuera: lata vacía o llena, sandía de verdad o de playa, pato de goma o de plastilina. Un toque la golpea, y el sonido y cómo se mueve son la pista.
- **Apostar.** Sin apuesta la prensa se para al rozar. La primera lata es libre, para aprender.
- **La vitrina.** Seis huecos, uno por versión. Las latas y la plastilina se guardan tal como quedaron.

La primera visita va siempre en el mismo orden: lata vacía, sandía, pato de goma y otra lata, esta vez llena. Después salen tres cosas al azar, con ventaja para lo que falta en la vitrina.

## Archivos

- `js/fisica.js`: el motor (abajo).
- `js/cosas.js`: las formas y `VERSIONES`, donde se ajusta todo: cuánto cede, cuándo revienta, qué se lee en la aguja.
- `js/trozos.js`: los pedazos de sandía, las gotas y las manchas.
- `js/piel.js`: los materiales, dibujados en el sombreador (rayas, grietas, etiqueta, ojos).
- `js/escena.js`: el taller, la prensa, la vitrina y la cámara.
- `js/sonido.js`: todo el sonido, calculado.
- `js/main.js`: la partida, los gestos y la memoria (`localStorage`, clave `prensa`).

## Cómo funciona el motor

Cada cosa es una cáscara cerrada de puntos unidos por aristas (XPBD, diez pasos por cuadro). Tres reglas la distinguen:

- **Lo que lleva dentro.** El agua no se comprime y empuja las paredes; el aire sí, y puede escaparse por el pito.
- **La memoria.** Tira de los puntos hacia la forma de reposo. La goma vuelve; la plastilina la va olvidando.
- **La chapa.** Pasado un límite, la arista se queda doblada: de ahí las arrugas de la lata.

La prensa no es un cuerpo físico: va donde dice el dedo, más despacio cuanto más empuja lo de abajo. La fuerza que mueve la aguja es la que el motor mide de verdad.

El desenlace no está escrito. Estalla si se comprime más de `revienta`; si no, se suelta y se mide cuánto ha recuperado.

## Lo que no se ve

- El pato de goma es un tentetieso (`tieso`): sin eso se quedaba de morros al soltarlo.
- El zumo es rosa claro a propósito. En rojo oscuro, la pared parecía otra cosa.
- Con movimiento reducido no hay cámara lenta, ni sacudida, ni gotas en el cristal.
- Si va por debajo de 42 cuadros por segundo, baja la nitidez y luego simplifica las sombras.

## Pruebas

- `node prensa/pruebas/fisica.mjs`: las seis versiones sin pantalla.
- `node prensa/pruebas/fotos.cjs carpeta [dedo|raton]`: gestos de verdad y fotos, con el repo servido en el 8000.
- `?cosas=goma,llena` elige lo que sale, `?fps` enseña el rendimiento y `?para` detiene el reloj, que se adelanta con `prensa.haz(segundos)`.
