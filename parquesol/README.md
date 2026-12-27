# Parquesol, a pie

Un paseo por Parquesol (Valladolid) a tamaño real, en realidad virtual para Meta Quest 2 desde el navegador de las gafas (WebXR). También se recorre en el ordenador y en el móvil.

Web estática, sin compilación. Three.js va incluido en `vendor/three` (licencia MIT).

## Estado

Segunda versión: misma geografía, con modelos y luz más realistas. Se puede andar por todo el barrio (1,2 x 2 km), viajar con el plano, hacerse gigante y cambiar entre mediodía, atardecer y noche.

**Sin comprobar en las gafas:** fps, comodidad, volumen y tamaño de los textos. Las pruebas usan un emulador, que no dice nada de eso.

### Qué es real y qué no

| Real | Inventado |
|---|---|
| Relieve, calles, aceras aproximadas y sus nombres | Fachadas, colores de los edificios y balcones |
| Contorno de los edificios y casi todas las alturas (OpenStreetMap; faltan las de algunos, puestas a ojo) | Comercios y rótulos |
| Color de tejados y suelo, y la mayoría de los árboles (sacados de la ortofoto) | Coches, bancos, setos y farolas: están donde es lógico, no donde están de verdad |
| Sombras de los edificios a esas horas de un día de abril; la del reloj de sol cae en su hora solar | El detalle del reloj, del estadio y de la cúpula de la piscina |

**Abrirlo:** https://chuchivic.github.io/cacharros/parquesol/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Andar | Palanca izquierda; pulsada, corre. Los pasos reales también valen | WASD o flechas; Mayús corre. En el móvil, deslizar desde abajo a la izquierda |
| Saltar a un sitio | Gatillo derecho, o palanca derecha hacia delante: señalar y soltar | |
| Girar | Palanca derecha a los lados, de 30 en 30 grados | Arrastrar |
| Plano | X, Y o gatillo izquierdo; se señala con la derecha y se aprieta el gatillo | M |
| Gigante | B | G |
| Ir a otra experiencia | Mantener B o Y · sin mandos, un dedo en la otra muñeca | |
| Cambiar la hora | A | H |
| Sin mandos | Pinza derecha, saltar; pinza izquierda, plano | |

Sentado también vale: si la cabeza está por debajo de 1,35 m, se sube la vista a la altura de alguien de pie. Al andar con la palanca se oscurecen los bordes, para marear menos.

Parámetros: `?fps` (medidor; en las gafas, en la muñeca izquierda), `?escala=0.8` (menos resolución en las gafas, si va justo), `?sombras=0` (sin las sombras nítidas, por si son ellas las que pesan), `?hora=tarde`, `?en=x,z,giro`.

## Cómo está hecho

- `herramientas/prepara.py` convierte los datos abiertos en lo que lee la web (`datos/`). Sistema local en metros: x al este, z al sur, origen en el reloj de sol.
  - `suelo.png` guarda distancias, no dibujos: cada canal dice a cuántos metros está el borde de la calzada, la acera o el camino. Así los bordes salen nítidos con un metro por píxel.
  - `luz.png` guarda, para cada metro y para dos posiciones del sol, por debajo de qué altura hay sombra. Con una sola lectura tienen sombra el suelo, las fachadas, los coches y los árboles, sin calcular nada en las gafas.
  - `choque.png`: metros hasta la pared más cercana.
- `js/horas.js`: las tres horas y la luz común. `js/terreno.js`: suelo, horizonte de 16 km y cielo. `js/edificios.js` y `js/texturas.js`: fachadas pintadas al arrancar; de cerca los huecos se hunden de verdad en el muro. `js/cosas.js`: lo repetido, con instancias alrededor de quien mira. `js/arboles.js`: árboles, setos y hierba; la copa de lejos es un retrato del árbol de cerca, hecho al arrancar. `js/coches.js`: carrocerías cosidas por secciones. `js/hitos.js`: reloj, estadio, cúpula y piscinas. `js/jugador.js`, `js/plano.js`, `js/sonido.js`.
- `js/sombra.js`: a menos de 42 m, sombras de 4 cm de detalle. Como el sol no se mueve, el mapa sólo se rehace cada 5 m andados o al cambiar la hora. Más lejos, y para el gigante, valen las de `luz.png`.
- Medido con el emulador: unas 140 llamadas de dibujo y 300.000 triángulos por fotograma, sumando los dos ojos, en el parque del Reloj.

## Datos

Calles y edificios © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. MDT y ortofoto PNOA © Instituto Geográfico Nacional, CC BY 4.0. La ortofoto del barrio no se versiona: de ella sólo salen colores y árboles. La de los alrededores va reducida en `datos/lejos.jpg`.
