# Último aviso

Llegas tarde al avión, te sientas en un carrito de maletas y te traga la cinta de equipajes. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal. Es hermana de «Viernes, 15:00».

El viaje dura algo más de un minuto y medio (dos en el modo frenético, que da dos vueltas a la nave), siempre hacia delante: facturación, la boca de la cinta, los rayos X, un tobogán, una nave con cientos de cintas, un salto, el clasificador, una trampilla al aire libre, la pista de despegue y la puerta de embarque.

Web estática, sin compilación ni servidor propio. Three.js va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas y sonido, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Trazado completo en formas grises, velocidades, manejo y manotazos | Hecha |
| 2 | Las diez escenas con su aspecto final, y el modo frenético | Hecha |
| 3 | Segunda vuelta del frenético, sonido, música, vibración y remates | Hecha. Probada con emulador; **falta probarla en las gafas** |

Dos colores están reservados: el amarillo vivo, para las maletas que se apartan de un manotazo; el coral, para lo tuyo.

Los fps, el mareo, el volumen y la vibración **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/ultimo-aviso/, en el navegador de las gafas o en cualquiera con WebGL2.

## Modos

| | Velocidad | Maletas de frente | Dura |
|---|---|---|---|
| A tope | 200 km/h en la nave, 270 en la pista | 13 | 1 min 37 s |
| Frenético | Dos vueltas a la nave: 300 km/h en la primera y 320 en la segunda; más contenido en los saltos y entre las bandejas | 28 y 36 | 1 min 56 s |
| Con calma | La mitad, y con la vista más cerrada | 13 | 3 min |

Los tres usan el mismo trazado. El frenético cierra un poco la vista y es el que más puede marear: hacia delante aprieta como «a tope» (unos 7 m/s², y algo más de 8 al recobrarse de un golpe), pero las curvas de la catedral llegan a unos 12 m/s² de lado (a tope, 5).

En el frenético, la trampilla está tapada la primera vez: al acabar el clasificador se entra en un túnel a oscuras y se vuelve a caer en la nave, ahora con luz de alarma, los ríos de maletas al revés y más maletas de frente. A la segunda, se abre.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Girar | Inclinar el cuerpo (o la palanca) | A y D, o flechas |
| Frenar | Bajar las manos junto al carrito (o el agarre). Con una sola, además gira | S |
| Planear en los saltos | Abrir los brazos | W |
| Apartar maletas | Un manotazo con la mano de ese lado | Q y E |
| Adelantar la espera | Gatillo | Espacio |
| Repetir, al final | Tocar el botón «Nuevo aviso» (o el gatillo) | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / salir | | R / Esc |

La etiqueta de equipaje de la muñeca izquierda da la hora y los km/h. Las maletas que no se apartan rebotan y quitan algo de velocidad, igual que las bandejas del clasificador; la partida no se pierde nunca.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?s=900` empieza en ese metro de la cinta, y `?vuelta=2`, en la segunda del frenético · `?modo=tope`, `frenetico` o `calma` entra directamente en pantalla · `?escala=0.8` resolución en las gafas.

## El recorrido

Segundos y metros «a tope» y sin tropiezos; con calma, todo a la mitad de velocidad (tres minutos). El frenético salta del metro 1865 al 115 a los 53 segundos.

| Escena | Segundos | Empieza en el metro | Velocidad al acabar |
|---|---|---|---|
| Facturación | 0 - 14 | 0 | quieto |
| La boca | 14 - 18 | 0 | 30 km/h |
| Rayos X | 18 - 24 | 17 | 45 km/h |
| El tobogán | 24 - 34 | 80 | 160 km/h |
| La catedral | 34 - 48 | 360 | 200 km/h |
| El primer salto | 48 - 52 | 1115 | 215 km/h |
| El clasificador | 52 - 60 | 1340 | 200 km/h |
| La trampilla | 60 - 67 | 1790 | 208 km/h |
| La pista | 67 - 87 | 2182 | sube a 270 km/h y baja a 9 |
| La puerta | 87 - 97 | 3122 | parado |

## Cómo está hecho

- `js/pista.js`: el trazado. Se escribe como un guion en segundos y de ahí salen los metros; también dice dónde va cada cosa.
- `js/ritmo.js`: la velocidad del modo frenético y el túnel de vuelta. `js/viaje.js`: tiempos, velocidad y avisos de lo que pasa. `js/maletas.js`: cómo vienen las maletas, el manotazo y el rebote. Ninguno de los cuatro usa gráficos, así que el viaje se mide desde Node.
- `js/escenas.js` junta las escenas y mueve lo que se mueve. Cada una está en `js/escenas/`: `terminal.js` (facturación y la boca), `tripas.js` (rayos X y tobogán), `nave.js` (catedral, salto, clasificador y trampilla), `campo.js` (ladera, pista y aviones) y `sala.js`.
- `js/mundo.js`: la paleta, la luz de cada sitio y el cielo. `js/obra.js`: las piezas con que se hacen las mallas, las personas y los carteles. `js/cinta.js`: la goma y el asfalto. `js/panel.js`: el panel de lamas.
- `js/carrito.js`: el carrito, las manos y la etiqueta. `js/jugador.js`: la cabeza, el recentrado, la lectura del cuerpo y el teclado.
- `js/sonido.js`: el sonido de cada sitio, el de cada cosa que pasa y la música, todo calculado al empezar.
- `js/particulas.js`, `js/fps.js`: lo que dicen sus nombres.

**Contra el mareo:** la vista nunca gira ni se inclina sola; las curvas son desplazamientos de lado; el aro del carrito queda siempre a la vista y siempre derecho; la mayor frenada es de unos 7 m/s², también al chocar (hasta 9 en el frenético); marcos, pórticos y bandejas nunca pasan más de tres por segundo, y las juntas de la goma se apagan al correr. «Con calma» va a la mitad y cierra la visión.
