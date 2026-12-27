# Enviado

Eres un «ok». Estás sentado dentro de tu bocadillo, en la pantalla de un móvil gigante. Baja un pulgar, pulsa enviar y sales disparado: circuitos, tejados, fibra óptica, el fondo del mar, un centro de datos y un satélite. Sales en otro móvil, el de tu madre, que está sentada en el mismo sofá, a un metro de quien te envió. Lo lee, tarda, escribe... y contesta. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal. Es hermana de «No te muevas» y «Viernes, 15:00».

![Dentro de la fibra](docs/fibra.jpg)

De la espera a la respuesta pasan 95 segundos; en la realidad son 92 milisegundos, y nueve minutos más hasta que contesta. Con el gatillo sales de vuelta con la respuesta, y así puedes seguir.

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT). Las letras son Varela Round, Tilt Neon y Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, sonido y música, se genera en el momento. La interfaz del móvil es inventada.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje completo de ida y de vuelta, tres cruces, dos velocidades, sonido y música | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, cuánto hay que inclinarse, volumen, vibración | Pendiente |

Los fps, el mareo, la vibración, el volumen y cuánto hay que inclinarse **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/enviado/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Elegir camino en los cruces | Inclinar el cuerpo (o la palanca) | A y D, o flechas |
| Mirar | Mirar | Arrastrar |
| Adelantar la espera, o volver con la respuesta | Gatillo | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / música / salir | | R / M / Esc |

Los mandos sólo hacen falta para el gatillo y para ver las manos. El reloj de la muñeca izquierda da los milisegundos que llevas de viaje, los km/s de la señal y por dónde vas; en los cruces dice hacia dónde estás eligiendo. Si no eliges, el camino se elige solo: la izquierda a la ida y la derecha a la vuelta. Todos llegan.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?t=40` empieza en ese segundo del viaje · `?vuelta=1` empieza por la respuesta · `?modo=tope` o `calma` entra directamente en pantalla · `?musica=0` · `?escala=0.8` resolución en las gafas.

## El recorrido

Segundos a tope desde que pulsan enviar; con calma, el doble.

| Sitio | Segundos | Cruce | En la realidad |
|---|---|---|---|
| La pantalla y los circuitos | 0 - 16 | batería o galería | 8 ms: lo que tarda el móvil en prepararlo |
| Los tejados, hasta la antena | 16 - 27 | | 11 ms: esperar turno en la red |
| La fibra | 27 - 42 | | 600 km a 200.000 km/s: 3 ms |
| El fondo del mar | 42 - 54 | ballenas o naufragio | 6.600 km a 200.000 km/s: 33 ms |
| El centro de datos | 54 - 64 | urgente o «luego lo leo» | 2 ms |
| El satélite | 64 - 73 | | 8.100 km a 300.000 km/s: 27 ms |
| Los tejados y el otro móvil | 73 - 77 | | 8 ms |

**Lo que es cierto:** la luz va a unos 200.000 km/s dentro de la fibra y a 300.000 en el vacío, y por eso la vuelta por satélite, con unos bajos, a 550 km, gana al cable aunque el camino sea más largo. **Lo que es aproximado:** las distancias y los tiempos de espera son de un viaje posible, no de uno medido. **Lo que no es cierto:** un mensaje normal va por cable a la ida y a la vuelta.

## Cómo está hecho

- El asiento está siempre en el origen: lo que se mueve es el mundo, también en el código.
- `js/ruta.js`: velocidades, giros, cruces y a qué segundo pasa cada mensaje. Se escribe en segundos y de ahí salen los metros. `js/viaje.js`: la espera, qué rama se elige y cuánto tarda en contestar quien lo lee. Ninguno de los dos usa gráficos, así que el viaje se mide desde Node.
- `js/mundo.js`: la luz de cada tramo y lo común a los sombreadores. `js/obra.js`: las mallas y el material de neón.
- `js/pintura.js`: los textos, los gatos y los rótulos, en una sola lámina. `js/mensajes.js`: los mensajes que se leen (una llamada de dibujo para todos), los 1.300 del gentío, el audio y la cadena.
- `js/bocadillo.js` es tu asiento. Las escenas: `pantalla.js`, `circuito.js`, `aire.js` (tejados y espacio), `fibra.js` (con el mar), `datos.js` y `salon.js`.
- `js/sonido.js`: la música crece con el viaje, se duerme bajo el agua y se calla al llegar.
- `js/jugador.js`, `js/manos.js`, `js/fps.js`: lo que dicen sus nombres.

**Contra el mareo:** la vista nunca gira ni se inclina sola, el bocadillo está siempre a la vista, los giros son desplazamientos con las esquinas redondeadas (hasta 22 m/s²; con calma, 5) y «Con calma» va a la mitad y cierra la visión.

**Contra los destellos:** lo pintado se estira con la velocidad (`veta`), lo que pasa a tu altura se atenúa (`uLado`) y ningún arco va a más de tres por segundo. Lo comprueba `pruebas/recorrido.mjs`, que mide el brillo de cada zona de la vista en todos los fotogramas. Es una medida en pantalla, no un certificado médico.
