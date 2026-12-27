# No te muevas

La Tierra gira a 1.250 km/h a la altura de Valladolid. Tú te quedas quieto en el sillón y ella sigue sin ti: te atraviesan la pared, los salones de los vecinos, los campos, el Atlántico y medio mundo, hasta que vuelves a tu casa por el otro lado. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal. Es hermana de «Viernes, 15:00».

![El sillón sobre el Atlántico](docs/mar.jpg)

**Cuanto más quieto estés, más deprisa pasa el mundo.** Moverse lo frena. Mirar alrededor no cuenta como moverse.

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, sonido y música, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | La vuelta al mundo completa, dos velocidades, sonido y música | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, cuánto hay que estar quieto, volumen | Pendiente |

Los fps, el mareo, la vibración, el volumen y la sensibilidad al movimiento **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/no-te-muevas/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Que corra el mundo | Estarse quieto | No tocar las flechas |
| Frenarlo | Mover el cuerpo o los brazos (o el agarre del mando) | Flechas, o A, S, D, W |
| Mirar | Mirar | Arrastrar |
| Adelantar la espera, o repetir al final | Gatillo | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / música / salir | | R / M / Esc |

Los mandos no hacen falta. El reloj de la muñeca izquierda da la hora (siempre las 15:00), los km/h y por dónde vas.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?t=40` empieza en ese segundo del viaje · `?modo=tope` o `calma` entra directamente en pantalla · `?musica=0` · `?escala=0.8` resolución en las gafas.

## El recorrido

Segundos a tope y sin moverse; con calma, el doble. La velocidad es de verdad; lo que está abreviado es la Tierra, que aquí mide 19 km.

| Sitio | Segundos | Velocidad |
|---|---|---|
| Tu casa y nueve vecinos | 0 - 14 | sube a 36 km/h |
| El edificio de enfrente y la calle | 14 - 22 | 185 km/h |
| Castilla, y un cerro por dentro | 22 - 33 | 620 km/h |
| Portugal | 33 - 36 | 760 km/h |
| El Atlántico y un carguero por dentro | 36 - 50 | 1.250 km/h: a los 45, la barrera del sonido |
| Nueva York | 50 - 57 | 1.030 km/h |
| Utah | 57 - 64 | 1.230 km/h |
| El Pacífico y la línea de cambio de fecha | 64 - 71 | 1.250 km/h |
| La Muralla China, Samarcanda, Estambul y Roma | 71 - 89 | baja a 580 km/h |
| Zaragoza, Valladolid y los vecinos del otro lado | 89 - 116 | hasta parar en tu salón, que ya es lunes |

**Lo que es cierto:** todos esos sitios están cerca del paralelo de Valladolid (entre 39,7 y 41,9 grados, menos la costa y el desierto, que van a ojo). El suelo gira ahí a unos 1.248 km/h, algo más que el sonido a 15 °C (1.225). Quien no girase con él vería el sol siempre en el mismo sitio, e iría hacia el oeste, así que al cruzar la línea de cambio de fecha pasaría al día siguiente. **Lo que no:** no hace viento.

## Cómo está hecho

- El sillón está siempre en el origen: lo que se mueve es el mundo, también en el código.
- `js/ruta.js`: velocidades, zonas y alturas. Se escribe en segundos y de ahí salen los metros. `js/viaje.js`: tiempos, lo quieto que se está y avisos de lo que pasa. Ninguno de los dos usa gráficos, así que el viaje se mide desde Node.
- `js/tierra.js`: todo el suelo y el mar, en una sola malla que calcula qué sitio del mundo le toca a cada punto.
- `js/casa.js`: tu salón, los vecinos y las paredes que se abren. `js/lugares.js`: lo demás, de Valladolid a Valladolid.
- `js/mundo.js`: la luz y lo común a los sombreadores. `veta()` estira las texturas según la velocidad: de cerca son estelas y no parpadean.
- `js/sillon.js`, `js/manos.js`, `js/particulas.js`, `js/obra.js`, `js/fps.js`: lo que dicen sus nombres.
- `js/sonido.js`: al pasar la velocidad del sonido se calla todo lo de fuera y quedan el reloj, el gato y tu pulso.
- `js/jugador.js`: la cabeza, el recentrado y `Quietud`, que mide el cuello y no los ojos para que mirar no cuente.

**Contra el mareo:** se va siempre en línea recta y a la misma altura, la vista nunca gira sola, el sillón y la alfombra están siempre a la vista, moverse frena, paredes y arcos nunca pasan más de tres por segundo y «Con calma» va a la mitad y cierra la visión.
