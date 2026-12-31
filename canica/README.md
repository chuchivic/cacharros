# Canica

Vas sentado dentro de una canica de cristal, en lo alto de una estantería, y a tu lado hay un gato. Te mira, te toca y te tira. Lo que queda es rodar: el escritorio, un tubo de cartón, un embudo de plástico, la escalera (que es un xilófono y toca el Himno a la alegría), un salto por el pasaplatos, la cocina, un embudo de metal, una manguera por debajo de la mesa y, al final, debajo del sofá, con todo lo que se pierde ahí. Y el gato te encuentra. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![La escalera](docs/escalera.jpg)

La casa está cien veces más grande que tú: un metro de aquí es un centímetro de la casa. Son 2,5 km de canal y 430 metros de bajada, hasta 40 m/s: dos minutos a tope y casi cuatro con calma.

Web estática, sin compilación. Three.js va incluido en `vendor/three` (licencia MIT). Las letras son Bagel Fat One y Nunito Sans (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, la casa, el gato, las texturas y el sonido, se genera en el momento: no hay modelos ni grabaciones de fuera.

## Estado

Hecha y probada con emulador, con mandos y con manos. **Falta probarla en las gafas**: los fps, el mareo, sobre todo en los dos embudos y en el salto, la vibración, el volumen, cuánto hay que echarse y si la zarpa pasa demasiado cerca.

**Abrirla:** https://cacharros.eu/canica/

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Subir la canica por un lado del canal | Echar el cuerpo, empujar el cristal con la mano (con mando o sin él) o la palanca | A y D, las flechas o arrastrar el dedo |
| Mirar | Mirar | Arrastrar con el ratón |
| Que el gato no se lo piense tanto, y repetir al acabar | Gatillo o pellizco | Espacio o un toque |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y, o un dedo en la muñeca izquierda | |
| Empezar otra vez / sonido / salir | | R / M / Esc |

Hay treinta canicas pegadas con plastilina a los lados. Si subes por ese lado las sueltas, y al final llegan rodando a donde estás. No hay puntos ni se pierde: sin tocar nada también se llega.

Parámetros: `?fps` medidor · `?modo=tope` o `calma` entra directamente en pantalla · `?s=900` empieza en ese metro del recorrido · `?escala=0.8` resolución en las gafas.

## Cómo está hecho

- `js/ruta.js`: la curva (una B-spline cúbica, sin tirones), de qué es cada pieza, los embudos, el peralte y dónde está cada canica y cada lámina. `js/viaje.js`: la física y el guion. Ninguno de los dos usa gráficos, así que el viaje se mide desde Node.
- **La física**: hacia delante, la gravedad en la cuesta menos el rozamiento, que crece con el cuadrado de la velocidad. Hacia los lados, un péndulo dentro del canal: en las curvas la canica se sube sola por fuera, y tú empujas. **Lo que no es cierto:** en los embudos hay un freno de más para que no apriete la curva, y nadie se queda parado aunque le falte cuesta.
- **Los embudos**: se entra por la derecha y se baja girando a la izquierda. El canal pasa por encima del borde (`embudo()` en `js/ruta.js` pone la altura y `CUELGA` en `js/riel.js` hasta dónde asoma) y la canica cae a la pared ya de lado. La boca es un círculo que se va volviendo tubo (`#garganta`), oscuro por dentro, y se cae casi de cabeza.
- `js/vuelo.js`: **la cámara en pantalla**. La cabina entera va con la canica: rumbo, cuesta, ladeo y, en los embudos, la peonza: la vista no sigue a la canica, sino que gira despacio y siempre a la derecha, así que el agujero cruza por delante, se va por detrás y vuelve. Al caer mira al agujero y se abre el ángulo; la cabeza flota en las bajadas y se hunde en los golpes. Con «reducir movimiento» no hay peonza, traqueteo ni cambio de ángulo. A los 2,5 segundos de soltar el ratón, la vista vuelve al frente. En las gafas no se usa.
- `js/mundo.js`: la luz. No hay mapas de sombras: cada punto mira si su rayo hacia el sol sale por el hueco de una de las cuatro ventanas. Las sombras de los suelos y las mesas se pintan una vez al cargar en una sola lámina (`Sombras`, en `js/casa.js`). También están ahí las materias: madera, cartón, tela, metal, baldosa…
- `js/sirena.js`: la sirena de debajo del sofá, copiada a ojo de fotos de un juguete de verdad.
- `js/riel.js` (canal, embudos, xilófono y postes), `js/casa.js` (las habitaciones), `js/canica.js` (la tuya, las otras y el dominó), `js/gato.js` y `esculpe`, en `js/obra.js`, que lo modela fundiendo bultos.
- `js/jugador.js`, `js/manos.js`, `js/sonido.js`, `js/fps.js`: lo que dicen sus nombres.

**Contra el mareo, en las gafas:** la vista no gira ni se inclina nunca sola; en los embudos das vueltas mirando siempre al mismo lado, como en una noria. El cojín y la barandilla no se mueven. Se avanza siempre hacia delante, con curvas de hasta 20 m/s² a tope y 6 con calma. La vista se cierra con la velocidad, y más en los embudos. Las hebras de color del cristal se borran al correr, para que no parpadeen. La física de «Con calma» es la misma, a poco más de la mitad de velocidad.

**Contra los parpadeos:** nada comparte plano con nada: lo que se apoya se hunde un poco y los tramos del canal no se tocan. Se comprueba pintando la misma vista con el plano cercano un poco movido y comparando.
