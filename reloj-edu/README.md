# Reloj Edu

Un Viceroy de cuarzo en 3D, recreado a partir de dos fotos. Se ve por delante, por detrás y por dentro, y anda de verdad: un motor simulado da media vuelta por segundo y todo lo demás son engranajes.

**Pruébalo:** https://chuchivic.github.io/cacharros/reloj-edu/

- **Un segundo**: del temblor del cuarzo al salto de la aguja, miles de veces más despacio y con una barra para ir adelante y atrás.
- **Desmontar**: las piezas salen por capas, cada una con su nombre.
- **Medianoche**: sin la esfera de en medio, para ver cómo dos dedos empujan el día y la fecha.
- **Medir un rato**: gira el aro interior, arrastrándolo o con la corona de las 2.
- **Gastar la pila**: el reloj no se entera hasta el final. Luego salta de dos en dos, tiembla y se para.
- Toca cualquier pieza para saber qué hace. Quítala y mira qué deja de moverse. Arrastra la corona de las 3 para cambiar la hora.

Es la pareja de [Tictac](../tictac/), que hace lo mismo con un reloj mecánico.

## Qué es real

**Copiado de las fotos**: los textos de la esfera y del aro, los colores, las agujas, los índices, las dos coronas y la correa NATO. Las proporciones se midieron sobre la foto enderezada.

**Deducido**: los textos `18`, `WE`, `10` y `31`, que en la foto tapa una aguja; que es de cuarzo, por la distribución de las esferillas; y el pulsador de las 4, que apenas asoma.

**Inventado**: el movimiento. No se sabe qué calibre lleva el original, así que este funciona como los de su clase, pero ni los dientes ni la colocación son los suyos. El fondo tampoco sale en las fotos.

## Las cuentas

32.768 vibraciones por segundo, divididas entre dos quince veces, dan un impulso por segundo.

| Engrane | Dientes | Vuelta del eje |
|---|---|---|
| Rotor → intermedia | 8 / 48 | 12 s |
| Intermedia → segundos | 10 / 50 | 60 s |
| Segundos → tercera | 8 / 60 | 7 min 30 s |
| Tercera → centro | 8 / 64 | 60 min |
| Cañón → minutería → horas | 12 / 36 · 10 / 40 | 12 h |
| Horas → arrastres y 24 horas | 24 / 48 | 24 h |

## Pruebas

```
node pruebas/calibre.mjs
```

Comprueba las relaciones, que los dientes de los diez engranes no se atraviesen (menos de 2 µm), que ninguna rueda choque con su vecina, que el día y la fecha avancen un solo diente a las 0:00 y que el motor dé media vuelta exacta. Con los valores elegidos, necesita al menos 1,19 V.

## Por dentro

`js/calibre.js` dientes, posiciones y calendario · `js/motor.js` motor paso a paso y pila · `js/hora.js` qué hora lleva cada rueda · `js/piezas.js` modelos · `js/letras.js` todo lo impreso · `js/textos.js` fichas. El dentado, las formas, los metales y el plató (`perfiles.js`, `formas.js`, `materiales.js`, `estudio.js`) vienen de Tictac.

Sin compilación. Three.js 0.180 (MIT) y las tipografías Michroma y Titillium Web (OFL) van incluidas en `lib/` y `fuentes/`.

Recreación no oficial. Viceroy es una marca de su propietario.
