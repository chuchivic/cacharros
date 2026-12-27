# Susto

Alguien está tan tranquilo. De pronto ve a quien le gusta, y el pulso le pasa de 60 a 180. Tú vas dentro, sentado en un glóbulo rojo como en un flotador, desde una vena del brazo hasta los capilares de la mejilla. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal. Es hermana de «No te muevas» y «Viernes, 15:00».

![Dentro del arco de la aorta](docs/arco.jpg)

**Inclínate para ir por dentro de la curva: por dentro se corre más.** Chocar no hace perder nada.

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, sonido y música, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | El viaje entero, tres modos, choques, sonido, música y la cara del final | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Ajustes después de probarla: comodidad, fps, cuánto hay que inclinarse, volumen | Pendiente |

Los fps, el mareo, la vibración, el volumen y la sensibilidad al inclinarse **no están comprobados en el dispositivo**. La música y los efectos sólo se han medido (niveles), no se han escuchado.

**Abrirlo:** https://chuchivic.github.io/cacharros/susto/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Ir a un lado | Inclinar el cuerpo a ese lado | Flechas izquierda y derecha, o A y D |
| Bajar y subir | Inclinarse hacia delante y hacia atrás | Flechas abajo y arriba, o S y W |
| Lo mismo, sin moverse | Palanca de cualquiera de los mandos | |
| Mirar | Mirar | Arrastrar |
| Repetir al final | Gatillo | Espacio |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y | |
| Empezar otra vez / música / salir | | R / M / Esc |

Los mandos no hacen falta. El reloj de la muñeca izquierda da las pulsaciones y por dónde vas.

| Modo | Dura | La vista |
|---|---|---|
| A tope | 88 s | No gira nunca: las curvas son desplazamientos |
| Con calma | 175 s | Igual, a la mitad de velocidad y con la visión más cerrada |
| Montaña rusa | 96 s | Gira a los lados con la curva (nunca se inclina) y se cierra al girar. **Es el que más marea** |

A eso se suman unos segundos de cara al final.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?t=40` empieza en ese segundo del viaje · `?modo=tope`, `calma` o `rusa` entra directamente en pantalla · `?musica=0` · `?escala=0.8` resolución en las gafas.

## El recorrido

Segundos a tope y por el centro.

| Sitio | Segundos | Qué pasa |
|---|---|---|
| Vena del brazo | 0 - 11 | Sin prisa, a 60 pulsaciones |
| El susto | 11 - 13 | El corazón se salta un latido y una ola dorada de adrenalina te adelanta |
| Vena cava | 13 - 31 | La primera caída, eses, remontadas y horquillas, a 180 |
| Aurícula y ventrículo derechos | 31 - 37 | Dos válvulas que se abren al llegar, y las cuerdas que las sujetan |
| Pulmones | 37 - 50 | Una espiral de vuelta y media entre burbujas de aire: de granate a rojo vivo |
| Aurícula y ventrículo izquierdos | 50 - 55 | Otras dos válvulas y el empujón más fuerte: 100 km/h |
| Aorta | 55 - 65 | Arriba, el arco y la caída |
| Cuello | 65 - 73 | Casi todo cuesta arriba |
| Mejilla | 73 - 85 | Capilares cada vez más estrechos y lentos |
| La piel | 85 - 88 | Se está poniendo colorado, y al otro lado alguien sonríe |

**Lo que es cierto:** el orden del recorrido, las cuatro válvulas (tres de tres hojas y la mitral de dos), que la sangre se vuelve roja en los pulmones, las cuerdas de los ventrículos y que en los capilares los glóbulos van en fila de a uno. **Lo que no:** el tamaño y la velocidad, y que de la aorta al cuello haya que bajar primero.

## Cómo está hecho

- El glóbulo está siempre en el origen: lo que se mueve es el mundo, también en el código.
- `js/ruta.js`: el trazado. Se escribe como una lista de direcciones, velocidades y anchos, y los tiempos se ajustan solos para que cada curva gaste la aceleración permitida. `js/viaje.js`: pulso, empujones, inclinarse, choques y avisos. Ninguno de los dos usa gráficos, así que el viaje se mide desde Node.
- `js/mundo.js`: la luz, lo común a los sombreadores y la `Via`, una textura con el trozo de tubo que se ve. Todo lo que hay dentro se dobla con ella en la tarjeta. De lejos el tubo se retuerce; al llegar ya está en su sitio.
- `js/tubo.js`: la pared, en una sola malla. Su dibujo va por segundos y no por metros: a más velocidad se estira y no parpadea.
- `js/sangre.js`: glóbulos rojos, blancos, plaquetas y polvillo. `js/corazon.js`: válvulas y cuerdas. `js/cara.js`: la piel y la cara, pintada en un plano lejano para que tenga profundidad.
- `js/asiento.js`, `js/manos.js`, `js/obra.js`, `js/fps.js`: lo que dicen sus nombres. `js/jugador.js`: la cabeza, el recentrado y `Cuerpo`, que mide el cuello y no los ojos para que mirar no incline.
- `js/sonido.js`: cada latido lleva colgado un tiempo de música, así que la música va al pulso.

**Contra el mareo:** en los dos primeros modos la vista no gira y de lado no se pasa de 12 m/s² (5 con calma), aunque uno se incline a lo loco; el asiento está siempre a la vista; los choques empujan sin tirones; y el latido son cambios suaves de luz y de anchura, nunca destellos. Como el límite de lado también cuenta para los latidos, el empujón de cada uno es más flojo en plena curva y más fuerte en recto.
