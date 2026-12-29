# Qué hay debajo

Una sábana tapa algo en un desván. La palpas con el dedo, se ciñe a lo que hay debajo, adivinas y tiras de ella.

**Pruébalo:** https://chuchivic.github.io/cacharros/debajo/

## Cómo se juega

- El dedo aprieta la sábana y la forma se queda marcada un par de segundos. Al elegir uno de los cuatro dibujos, ese mismo dedo tira de ella.
- También hay pistas de oído y de tacto: metal, madera, cristal o blando suenan distinto, los bordes vibran, y algunas cosas hacen tictac, suenan o se mecen.
- Son seis por partida. Al final salen juntas, con los fallos y los segundos que has palpado.
- Con teclado: `1` a `4` para elegir, espacio para tirar.
- Hay tres bromas: dos cosas que parecen una, un gato que se marcha y una sábana sin nada debajo. En la primera partida salen las tres; después, cada una la mitad de las veces.

## Cómo funciona

- `js/formas.js`: las piezas (torno, tubo, masa, caja y placa). De cada una salen a la vez **la distancia a su superficie**, con la que choca la tela, y **la malla** que se ve al destapar. Por eso son la misma forma.
- `js/cosas.js`: las cosas, hechas con esas piezas, y las seis rondas con sus parecidos.
- `js/sabana.js`: la sábana (abajo).
- `js/prepara.js`: calcula distancias y mallas en otro hilo, y adelanta la siguiente mientras juegas.
- `js/escena.js`: el desván, la luz y la cámara, con [three.js](../vendor/three-0.180.0/). El fondo se pinta una vez y se difumina.
- `js/sonido.js`: todo sintetizado, sobre el sonido de Tela.
- `js/main.js`: el dedo, las rondas, las bromas y el final. Guarda en `localStorage` `debajo.partidas` y `debajo.vistas`, para no repetir cosas.

### La sábana

`Sabana` amplía la `Tela` de [`../tela/js/fisica.js`](../tela/js/fisica.js) sin tocarla. Añade:

- **Choque con formas de verdad.** Cada cosa lleva una rejilla de distancias. Chocan los puntos de la tela y también el centro de cada celda, para que un asa no se cuele entre los hilos.
- **Casa.** Cada punto recuerda dónde descansó y un tirón flojo lo devuelve allí. Sin eso, a fuerza de palpar la sábana acaba en el suelo.
- **Ceñir** (`palpa`). Lo apretado va hacia la superficie más cercana sin resbalar por ella, y los hilos se acortan o dan de sí para que no queden pliegues. Se olvida en unos dos segundos.
- **El borde no sube.** A lo que cuelga le cuesta diez veces más moverse, pero pesa igual.
- **`afina`.** La malla que se ve tiene el doble de puntos por lado, redondeados, y se aparta de la cosa si la roza.

## Lo que no se ve a primera vista

- Las cosas están giradas para que tapadas se confundan. Si cambias `giro`, míralas tapadas y palpadas.
- La cosa no se dibuja hasta que eliges, así que ni se transparenta ni la delata su sombra.
- El revés de la tela deja pasar algo de luz. Si no, un pliegue que se cruza parece un agujero.
- Si el aparato va justo, la siguiente sábana lleva menos puntos.
- El fantasma son tres bolas: una cabeza con cuerpo y dos manos. La sábana va sujeta por la coronilla.

## Pruebas y taller

- `node pruebas/descansa.mjs [cosas]`: con cada cosa, que lo que choca es lo que se ve, que la sábana la tapa, descansa sin atravesarla, se ciñe al palpar y sale entera al tirar. Tarda cerca de un minuto.
- `?quieta` no arranca el bucle y `__debajo.avanza(n)` lo mueve a mano; `?cosas=tetera,gato` elige qué toca.
- `taller/ver.html` enseña las cosas destapadas (`?ids=…&yaw=…`) y el desván (`?desvan`).
- `taller/dibujos.html` hace `img/dibujos.webp`: hay que repetirlo si cambia la forma de una cosa.
- `node taller/muebles.mjs` tapa los muebles del fondo y guarda `datos/muebles.bin`.
