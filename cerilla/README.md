# Cerilla (prueba, sin enlazar)

Una cerilla encendida entre dos dedos, pintada al óleo en 3D. Es la prueba de lo más difícil de la idea completa: que una llama hecha de pinceladas se mueva como fuego.

- **Toca** (o el botón, o Espacio) para encenderla, soplarla y sacar otra.
- **Arrastra de lado** y la llama se queda atrás. **Hacia abajo**, la tumbas y se consume antes. También con las flechas.
- Si la dejas, dura unos 25 segundos.

## Por dentro

- `js/fuego.js`: la llama. Una simulación pequeña del aire, con el gas que suelta la madera, el hollín y el calor (64 × 104 casillas). De ahí salen solos el borde azul, la zona oscura junto a la madera, el cuerpo amarillo y la punta. Encima van las pinceladas, cada una agarrada a una capa de la llama.
- `js/pintor.js`: el dibujo, en WebGL2. Sale de `pim-pam/js/pintor.js`, sin lo del ping-pong. Aquí solo alumbra la llama, partida en tres alturas, y los dedos dejan pasar algo de esa luz.
- `js/obra.js`: la cerilla, la mano, el humo, las chispas y los gestos.
- `datos/`: las pinceladas de la mano, la cerilla y el fondo. Las hace el taller; no se editan a mano.

Está inventado, a favor de que se vea bonito: el fondo (en una habitación a oscuras no se vería), la luz azul cuando se apaga, y que las pinceladas suban mucho más despacio que el gas de verdad.

## Volver a hacer la pintura

Hacen falta Python con numpy, scipy y numba, y los datos de MakeHuman (CC0).

```
python3 taller/mano.py <makehuman/makehuman/data> /tmp/pinza.npz
python3 taller/pinceladas.py /tmp/pinza.npz
```

## Falta, si gusta

El raspado a cámara lenta, la habitación que aparece con la luz, el humo que se lleva el cuadro y el sonido.
