# Doce campanadas

Nochevieja, 23:59. Estás en la azotea, en una silla de camping atada a un cohete de feria, y alguien enciende la mecha antes de tiempo. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![Por las calles](docs/calle.jpg)

El cohete sale torcido y se mete por las calles: balcones, guirnaldas, un salón con la tele puesta y la plaza llena. Cada campanada es un acelerón, enciende otro tramo de ciudad y trae una uva. En la duodécima se sube pegado a un rascacielos, el cohete revienta y se cae despacio hasta la mesa de la familia. Dura 60 segundos a tope y 90 con calma.

Al trepar por el rascacielos asoma un cerdito de peluche de 54 metros, sentado en su plaza. Se enciende con la duodécima campanada, te sigue con la cabeza mientras caes y acaba presidiendo la cena.

![El cerdito, desde el cielo](docs/cerdito.jpg)

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, campanas y música, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje completo, dos velocidades, uvas, sonido y música | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, vibración, volumen | Pendiente |

Los fps, el mareo, la vibración y el volumen **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/doce-campanadas/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Comerse la uva de cada campanada | Llevarse la mano a la boca, cualquiera de las dos | Espacio o un toque |
| Mirar | Mover la cabeza | Arrastrar |
| Repetir al final | Gatillo | Espacio o un toque |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / música / salir | | R / M / Esc |

No hay que conducir nada. Si se deja pasar una uva, queda pendiente. El reloj de la muñeca izquierda da la hora y los km/h.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?modo=tope` o `calma` entra directamente en pantalla · `?u=12` empieza en ese segundo de vuelo · `?musica=0` sin música (las campanas siguen) · `?escala=0.8` resolución en las gafas.

## Cómo está hecho

- `js/ritmo.js`: la partitura. A qué hora suena cada campanada y qué velocidad lleva.
- `js/pista.js`: el trazado. `js/plano.js`: qué edificios hay y qué se cruza por el camino. `js/viaje.js`: fases, uvas y avisos de lo que pasa. Ninguno usa gráficos, así que el viaje se mide desde Node.
- `js/mundo.js`: la luz de la noche. La ciudad se enciende por un frente que cada campanada empuja calle adelante.
- `js/ciudad.js`: unos 2.300 edificios en cinco llamadas, con las ventanas pintadas en el sombreador.
- `js/calle.js`, `js/hogar.js`, `js/gente.js`, `js/silla.js`, `js/particulas.js`, `js/sonido.js`: lo que dicen sus nombres.
- `js/cerdito.js`: el peluche gigante, modelado a mano a partir de uno de verdad. Una malla de 20.000 triángulos en una llamada; ojos, hocico y costuras los pinta el sombreador sobre la tela. Su sitio y su plaza están en `CERDITO`, en `js/plano.js`.
- `js/jugador.js`: la cabeza, el recentrado y la viñeta.

**Contra el mareo:** la vista nunca gira ni se inclina sola, las curvas son desplazamientos de lado, la silla se ve en todo momento y el modo «Con calma» va a la mitad y cierra la visión al correr. La caída final dura lo mismo en los dos modos.

**Contra los destellos:** nada grande pasa ni parpadea más de tres veces por segundo. Lo que se repite se coloca por tiempo, no por metros, y al correr se difumina en rayas de luz. `pruebas/destellos.mjs` lo mide sobre las imágenes, con el viaje entero mirando al frente y a los dos lados. Es una comprobación propia, no una certificación contra la epilepsia fotosensible.

Con el emulador: hasta unas 46 llamadas de dibujo y 195.000 triángulos con los dos ojos.
