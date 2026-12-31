# A toda plancha

Vas sentado en una tabla de planchar por una sábana gigante, y la plancha que llevas en la mano es el acelerador: seda, lana, algodón, lino y vapor. En lino se pasa la barrera del sonido, dentro de un túnel de tela que se va tostando. Con el vapor, la sábana te lanza: trece segundos de silencio sobre una colcha de retales, y a un montón de ropa limpia. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![En lino, a 1.235 km/h](docs/lino.jpg)

**Abrirla:** https://cacharros.eu/a-toda-plancha/

## Estado

Hecha y probada en pantalla y con emulador de Quest 2, con mandos y con manos. **Falta probarla en las gafas**: los fps a 90 y a 120, el mareo, la vibración, y el sonido, que no se ha escuchado.

Para medir: `?fps` deja elegir 72, 90 o 120 imágenes por segundo en la portada, las enseña en el cuadro y, al salir, da una tabla con las de cada posición. Sin `?fps` pide 90 y, si las gafas no llegan durante dos segundos y medio, baja sola a 72.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Más calor | Gatillo, o pellizco con la derecha | Espacio, W o un toque |
| Menos calor | Agarre, o pellizco con la izquierda | S |
| Rozar la tela | Alargar la mano a la pared: sisea y vibra | |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y, o un dedo en la muñeca izquierda | |
| Empezar otra vez / sonido / salir | | R / M / Esc |

| | Velocidad | La tela |
|---|---|---|
| Seda | 100 km/h | Campo abierto |
| Lana | 300 km/h | Cañón a cielo abierto |
| Algodón | 700 km/h | Baja el techo |
| Lino | 1.235 km/h | Un túnel a un metro de los hombros, tostado |
| Vapor | 2.000 km/h (el cuadro ya no lo dice) | Cinco segundos y al aire |

«Con calma» va a la mitad, con más sitio, menos contraste y la vista cerrada.

Parámetros: `?fps` medidor · `?modo=tope` o `calma` entra en pantalla · `?marcha=3` empieza en esa posición (0 a 4) · `?hz=120` · `?escala=0.8` resolución en las gafas.

## Cómo está hecho

- **Nadie se mueve.** Quien va sentado está siempre en el origen. `viaje.js` lleva lo recorrido (`s`) y el sombreador de `tela.js` da forma a dos mallas quietas, el suelo con las paredes y el techo. Así no se pierde precisión por lejos que se vaya, y el viaje no tiene fin.
- **La tela depende de la velocidad**, no del sitio: `perfil(v)` da el ancho, las paredes, el techo y el tueste. Lo que se nota no son los km/h, sino lo cerca que pasan las cosas.
- **Las estelas se alargan solas.** A 1.235 km/h y 90 Hz se avanzan 3,8 m por imagen, y un dibujo que se repita a menos del doble parece parado o va hacia atrás. `pasa()`, en `mundo.js`, elige el tamaño según lo que se avanza y pasa de uno a otro sin que se note.
- **A lo constante uno se acostumbra**: desde algodón, el túnel se abre un momento cada ocho segundos.
- `cosas.js`: la tabla, el cuadro, la plancha, las pinzas y las pelusas. `jugador.js`: la cabeza, la viñeta y las manos. `sonido.js`: todo sintetizado. `medidas.js`: los fps de cada posición. `ropa.js`: el montón del final, en herradura para no atravesar a quien llega, y los calcetines. `obra.js` viene de Viernes, 15:00.
- **La parada** no depende de la suerte: al posarse se fija dónde está la ropa, a 55 m, y se frena siempre igual hasta quedar dentro.

**Contra el mareo:** la vista no gira ni se inclina nunca, la tabla se ve siempre (tiembla ella, no la cabeza) y las curvas son desplazamientos de menos de 14 m/s² de lado. Hacia delante empuja hasta 55 m/s², más que ninguna otra: es a propósito.

**Contra los destellos:** nada cruza de lado a lado. Lo que pasa son motas en carriles estrechos, cada uno a su ritmo, y las pinzas no bajan de 0,35 s entre una y otra. Medido en pantalla a 90 imágenes por segundo, contando oscilaciones de más del 10 % de brillo: a tope (contraste 0,45), 1,3 por segundo en la peor zona de 20°, pero hasta 7,8 en algunas de 5° (entre el 1 y el 5 % de ellas); con calma se midió solo el contraste (0,25), a velocidad de «a tope», y pasa de 3 el 1 % como mucho. No es una garantía: por eso la portada avisa. El contraste está en `MODO`, en `viaje.js`; si se sube, hay que volver a medir.

`node pruebas/viaje.mjs` recorre el viaje a 72, 90 y 120 Hz y comprueba empujones, curvas, pinzas y holguras.
