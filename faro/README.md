# Faro

Estás solo en la sala alta de un faro, en una roca en mitad del mar, al anochecer y con temporal. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), con vista de escritorio para probar sin ellas.

Web estática, sin compilación. Three.js r188 va incluido en `vendor/three` (licencia MIT). Texturas, mallas, luz y sonido son propios: no hay imágenes, modelos ni grabaciones de terceros. Lo único ajeno, además de Three.js, es la letra del cuaderno: *La Belle Aurore*, © 2010 Kimberly Geswein, con licencia SIL OFL 1.1, tomada del repositorio de Google Fonts (`vendor/fuentes`, con su licencia).

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Sala a escala, mar, dos modos, entrada en VR | Hecha. Probada en las gafas; faltan los fps |
| 2 | Impacto de ola: imagen, sonido y vibración | Hecha. Falta la prueba en las gafas |
| 3 | Lluvia en los cristales, relámpagos, truenos, ventana que se abre | Hecha. En las gafas se ve bien; falta probar fps, ventana, vibración y comodidad |
| 4 | Objetos, radio, cuaderno, barco, calma y temporal | Hecha. Falta la prueba en las gafas |
| 5 | Rendimiento y pulido | Hecho todo lo que se puede hacer sin las gafas: menos triángulos, sin tirones por compilar, sesión larga, golpe de mar rehecho (con el visto bueno), noche que cae, manos que se desvanecen y dan sombra, y espuma sin bordes cortados. No se cierra hasta probarla en las gafas: fps, comodidad, vibración y sonido |

Los fps, la comodidad, el volumen, la vibración y si se llega bien a todo sentado **no están comprobados en el dispositivo**.

**Abrirlo:** https://chuchivic.github.io/cacharros/faro/, en el navegador de las gafas o en cualquiera con WebGL2.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Mirar | La cabeza | Arrastrar |
| Moverse | Pasos reales. De pie, palanca hacia delante para señalar y soltar para ir | WASD o flechas |
| Girar | Palanca a los lados, de 30 en 30 grados | Arrastrar |
| Abrir la ventana | Coger la manilla con el agarre o el gatillo y tirar; abierta, también por el canto. Suelta, la mueve el viento | V |
| Coger la taza o el cuaderno | Agarre, y soltar para dejarlo. Se posa en la mesa, la silla, la cama, las repisas o el suelo | |
| Pasar las hojas | Gatillo sobre la página y llevarla al otro lado | E y Z |
| Quinqué | Gatillo o agarre en la ruedecilla de la mecha | Q |
| Dial de la radio | Cogerlo y girar la muñeca | J y K |
| Volumen de la radio | El mando pequeño de la derecha, igual; un toque la apaga o la enciende | P |
| Tocar el cristal | Acercar la mano: deja huella | |
| Volver al sitio | A o X, o el botón Meta mantenido | R |
| Ir a otra experiencia | Mantener B o Y, coger el objeto y sujetarlo. Sin mandos, el índice derecho en la muñeca izquierda | |
| Cambiar de modo | Al entrar | 1 y 2 |
| Llamar a la ola grande (para probar) | `?grande=5` en la dirección | O |
| Llamar a un relámpago (para probar) | `?rayo=5` en la dirección | L |
| Llamar al barco (para probar) | `?barco=5` en la dirección | B |
| Llamar a la voz de la radio (para probar) | `?voz=5` en la dirección | X |
| Pasar a la calma, o al temporal (para probar) | `?calma=5` en la dirección | C |

**Sin mandos.** Si las gafas siguen las manos, los guantes las copian: el puño hace de agarre y la pinza de gatillo. Así no hay vibración, ni teletransporte, ni giro.

La vista nunca se mueve sola. Teletransporte, giros y recentrado pasan siempre por un fundido corto.

**Altura.** Se usa la altura real de los ojos sobre el suelo real. Sentado, el asiento virtual se ajusta a esa altura. Si la medida es imposible para el modo (por ejemplo, entrar de pie en el modo sentado), se acota: de 0,95 a 1,42 m sentado y de 1,25 a 2,05 m de pie.

### Parámetros de la URL

- `?fps`: panel de rendimiento. En las gafas, una placa sobre la muñeca izquierda. Al salir de la VR queda en la página una tabla por situaciones (sentado, cara al cristal, ventana abierta...) y por minutos; con el servidor de desarrollo se guarda además en `medidas/`, fuera del repositorio. «Tarde» es el tanto por ciento de fotogramas que han durado más de vez y media lo debido.
- `?hz=90`: frecuencia que se pide a las gafas. Sin él, 72.
- `?escala=0.8`: resolución de dibujo en las gafas. `?tex=512`: texturas más ligeras.
- `?grande=5`: la primera ola grande asoma a los 5 segundos y golpea unos 28 después. Sin él, asoma entre los 50 y los 80, y luego cada dos a cuatro minutos.
- `?rayo=5`: el primer relámpago cae a los 5 segundos. Sin él, entre los 25 y los 45, y luego uno o dos por minuto.
- `?barco=5`: el barco asoma a los 5 segundos de entrar. Sin él, entre los 4 y los 9 minutos, una sola vez por sesión; tarda casi cuatro en cruzar.
- `?voz=5`: la primera voz de la radio, a los 5 segundos de entrar. Sin él, entre los 3 y los 7 minutos, y luego cada 4 a 10. Con la radio apagada, o mientras pasa el barco, no habla nadie.
- `?calma=5`: empieza a amainar a los 5 segundos de entrar y tarda algo más de un minuto. Sin él, la primera calma llega a los 5 o 7 minutos. La tecla C hace el cambio en 14 segundos.
- `?noche=20`: se entra con veinte minutos de anochecer ya pasados (de 0 a 30; con `?noche=30`, noche cerrada). Sin él, la noche empieza a caer al entrar y tarda media hora.
- `?modo=sentado` o `?modo=pie`: entra directamente en pantalla. `?t=40`: congela el tiempo.

## Cómo está hecho

- `js/geometria.js` construye mallas sin dependencias, para que Node y el navegador generen los mismos vértices. `js/sala.js` son las medidas y los muebles.
- **Luz horneada.** `herramientas/hornear.mjs` calcula por vértice cuatro valores: qué parte de la llama se ve, su luz rebotada, el cielo por la ventana norte y el cielo por las demás. Así se puede apagar el quinqué, balancearlo o meter un relámpago sin recalcular nada. **Al cambiar cualquier geometría de `js/sala.js` hay que repetirlo**; con `96` detrás va más rápido y sirve de borrador. Si no coincide, la consola avisa.
- `js/texturas.js` pinta los materiales en la tarjeta gráfica al arrancar, en dos texturas en matriz: la sala entera sale en una llamada de dibujo.
- **La orilla.** El mar y la roca calculan el agua y la espuma con las mismas funciones (`aguaEn` y `espumaDe`, en `js/mar.js`): en la línea del agua, la roca lleva la espuma que el mar tiene en ese punto y la deshace hacia arriba, así que no se ve dónde se cortan las dos mallas. El borde de la roca y de los islotes baja ocho metros, para que no queden flotando en el seno de una ola.
- `js/mar.js`: nueve olas de Gerstner en el sombreador de vértices, sobre una rejilla polar más fina junto a la roca. Va en 24 sectores por 4 anillos, y sólo se dibujan los trozos que asoman por alguna ventana.
- **El golpe.** `js/oleada.js` lleva una copia en JS de las olas largas y de la ola grande, y avisa una sola vez cuando una cresta llega a la roca, con su fuerza de 0 a 1. De ese aviso sale todo:
  - `js/efectos.js`: rociada (jirones estirados hacia donde salen, que se deshacen en gotas; también los que el viento arranca del labio de la ola grande) y polvo, en cartelitos instanciados que se mueven en el sombreador; lámpara como péndulo, taza, café y reflejos en los vidrios.
  - `js/sonido.js`: síntesis con Web Audio, cada fuente en su sitio con HRTF. El aviso le llega un tercio de segundo antes: así descuenta lo que tarda el audio en salir y crea los nodos repartidos entre fotogramas, sin tirones.
  - `js/lluvia.js` y `js/cristal.js`: a los 0,75 s, cuando suena la rociada contra el cristal, los golpes fuertes lo salpican y la ola grande lo tapa con una lámina de agua que adelgaza, se abre en regueros y lo deja limpio de vaho. Dura siete segundos y medio.
  - `js/vibra.js`: qué toca cada mano (aire, mesa, pared, cristal o mecanismo) y con qué fuerza vibra el mando.
- **El tiempo que hace.** `js/temporal.js` lleva las rachas de viento, la lluvia y los relámpagos, igual que la oleada lleva los golpes. Cada rayo cae a una distancia de 0,8 a 8 km y su trueno llega cuando toca, a 343 m/s: de 2 a 23 segundos después. Los mandos vibran al llegar el sonido, no con el destello. Nunca hay más de tres destellos por segundo, por quien es sensible a los parpadeos.
- **Lluvia en los vidrios** (`js/lluvia.js`). Hasta 200 gotas gordas simuladas en JS, que crecen, se juntan, resbalan y dejan rastro, sobre un rocío menudo que pinta el sombreador del vidrio. Los rastros se guardan en una textura de 1024 × 1024 que borra el vaho y el rocío, y se cierra sola en medio minuto. Un segundo canal guarda las huellas de la mano, que duran minuto y medio.
- **La ventana** (`js/ventana.js`). La hoja sigue a la mano; suelta, la empuja el viento. De su apertura salen el filtro de lo que suena fuera, el aire que mueve la llama, la lámpara y las hojas del cuaderno (`js/cuaderno.js`), y las gotas que se cuelan. Con ella abierta, la cabeza puede asomarse sin que la vista se funda a negro.
- **Coger cosas** (`js/agarre.js`). Ventana, taza, cuaderno, hojas, radio y quinqué se apuntan en una lista y dicen por dónde los cogería cada mano; gana lo más cercano. El guante se queda pegado a lo que sujeta aunque la mano real no siga su camino exacto. `js/manos.js` da lo mismo con mandos que con dedos. Si las gafas dejan de ver los dedos, el guante se queda donde estaba y se deshace en medio segundo; al volver, aparece igual.
- **Lo suelto** (`js/sueltos.js`). Sin motor de física: cae recto, se endereza y se posa en lo que tenga debajo. No atraviesa la mesa ni la radio. Si acaba donde no se alcanza, vuelve a su sitio cuando nadie mira. El café busca la horizontal y se derrama. La taza, el cuaderno y las manos dan sombra en lo que tienen debajo, todas en una llamada; la de las manos (palma, dedos y pulgar) se corta en el canto de la mesa.
- **La huella** (`js/huellas.js`). Diecinueve puntos de la mano contra cada vidrio: el guante no lo atraviesa, se abre contra él, limpia por donde pasa y empaña alrededor.
- **El cuaderno** (`js/cuaderno.js`, texto en `js/diario.js`). Doce páginas escritas en un lienzo al arrancar. Cada hoja es un ángulo que mueven la mano, su peso o el viento.
- **La radio** (`js/radio.js`, y `#receptor` en `js/sonido.js`). Estática con cuatro portadoras que silban al pasar, el chasquido de cada rayo y una voz sintetizada con sílabas al azar: no dice nada en ningún idioma.
- **Temporal y calma.** `js/temporal.js` lleva también el clima: de 4 a 9 minutos de temporal, y luego de 3 a 8 de calma, con más de un minuto para pasar de uno a otra. En calma bajan las olas, los golpes, la lluvia y el viento, y no hay relámpagos ni olas grandes. Los vidrios tardan más en secarse.
- **La noche** (`js/noche.js`). En media hora desde que se entra, la claridad de fuera baja hasta el 1,3 %: quedan el quinqué, el haz y los relámpagos. Cae al ritmo con que la nota el ojo, como mucho seis centésimas de nivel (de 255) por segundo. El haz y los rayos alumbran de noche lo mismo que al principio. Según oscurece, el haz deja ver más mar a los lados y más cerca, pero en ningún punto más luz de la que había al entrar. Al salir y volver a entrar, empieza otra vez.
- **El barco** (`js/barco.js`). Tres luces a 310 m que cruzan de oeste a este. No responde a nada.
- La ola grande es una cresta aparte que viaja a 15 m/s. De lejos es una raya; al pisar fondo, a unos 45 m, se levanta tres metros por encima de los ojos de quien está sentado y tapa el horizonte. Es una pared oscura con la espuma sólo en el labio, que se derrumba en hilos y rompe contra la roca. Cerca de la torre el agua tiene un tope de altura por debajo del suelo de la sala (`topeDe`).
- **Lo que no se ve no se dibuja** (`js/vista.js`). La sala, el mar y la roca van en trozos (`Tramos`), cada uno con el volumen que ocupa. Los de fuera se dibujan sólo si alguno de los dos ojos los ve por el hueco de una ventana; los de dentro, si caen en la vista. Los trozos seguidos salen en una sola llamada.
- **Carga.** Los sombreadores de las texturas se compilan a la vez mientras se levanta la sala, y todos los de la escena antes de poder entrar: ninguno se compila a media sesión.
- `js/jugador.js`: los dos modos, la altura, el recentrado, el teletransporte y la vista de escritorio.

De [oleaje](https://github.com/chuchivic/oleaje) vienen la formulación de las olas, el plegado de las crestas que da la espuma, la fase calculada en JS con doble precisión y las reglas de GLSL (sólo literales `float`, nada de hashes con `sin()`). Su síntesis de tormenta es la referencia del sonido.

Medido con el emulador en 960 posturas, sumando los dos ojos: 116.000 triángulos de mediana y 207.000 en la peor (162.000 en la peor sentado), con 70 llamadas como mucho. Antes de la fase 5 eran 219.000, 259.000, 242.000 y 76. En media hora simulada no crecen la memoria, los nodos de audio ni el tiempo por fotograma. Los fps de las gafas están por medir, y de ellos depende si hay que simplificar los vidrios o el mar.
