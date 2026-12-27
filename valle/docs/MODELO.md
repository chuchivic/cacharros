# Cómo se calcula el valle

Todo sale de dos números: `dia` (0 a 365; 0 es el 1 de enero) y `hora` (0 a 24, hora solar: el sol está en lo más alto a las 12).

```
estado(dia, hora)  →  todo lo que hay que saber del valle en ese instante     js/tiempo.js
```

Es una función pura: no guarda memoria, no usa el azar y no mira el reloj. Por eso da lo mismo llegar a una fecha desde delante, desde atrás o de golpe. Los dos ejes dan la vuelta: `estado(365, h) = estado(0, h)` y `estado(d, 24) = estado(d, 0)`.

## Las tres formas de depender de la fecha

| Forma | Para qué | Por qué no salta |
|---|---|---|
| `lazo` | Valores que cambian todo el año: caudal, color del prado, cota de nieve | Curva cerrada que pasa por las fechas clave sin esquinas ni pasarse |
| `ventana` | Cosas que empiezan y acaban: luciérnagas, pájaros, tormenta | Sube, se mantiene y baja con rampas suaves |
| `loma` | Episodios: chubascos y nevadas | Un bulto redondo que vale cero en los bordes |

## Elemento por elemento

| Elemento | De qué depende | Cómo |
|---|---|---|
| **Sol** | día y hora | Declinación del día y ángulo horario para una latitud de 46°. De ahí salen la altura, la duración del día (8,6 h en diciembre, 15,8 h en junio) y las sombras |
| **Luna** | día y hora | Fase según el día; sale y se pone según la fase |
| **Luz directa** | altura del sol y de la luna | Pasa del sol a la luna cuando las dos están apagadas |
| **Paleta** | estación y altura del sol | 4 estaciones × 6 momentos, elegidos a mano y mezclados en OKLab. Manda la altura del sol, no la hora |
| **Hoja del árbol** | día | Cada hoja lleva escritos su día de brote, su adelanto de color, el día en que se suelta, cuánto tarda en caer y dónde acaba. Su posición es función de `dia − día en que se suelta` |
| **Flores del árbol** | día | Igual que las hojas: día de apertura y día de caída propios |
| **Bosque y prado** | día | `calendario.js`: una fila de color por planta y una columna por día. Cada árbol la lee con su propio desfase |
| **Nieve en el suelo** | día | Una sola cota de altura, que baja en otoño y sube en primavera. Al cuajar es pareja; al fundirse va por corros |
| **Dónde se posa** | forma del terreno | Solo en lo que mira al cielo, y nunca bajo las ramas ni el alero: un mapa hecho desde arriba dice qué suelo está tapado |
| **Nieve en ramas y tejado** | día | Curvas propias, porque el tejado se deshiela antes |
| **Río** | día | Nivel, caudal, color y turbiedad: crece con el deshielo y baja en agosto |
| **Hielo** | día | De 0 a 1; el umbral es la distancia a la orilla, así que se hiela desde los bordes |
| **Hierba** | día | Altura, espigas y color. Se peina con el viento |
| **Nubes** | día y hora | Cantidad, altura y oscuridad. Su sitio da una vuelta cerrada al año y otra al día |
| **Tormenta** | día y hora | Finales de julio y principios de agosto. La distancia del frente depende de la hora: asoma tras las montañas a mediodía, llega hacia las 17:30 y al anochecer ya ha pasado |
| **Lluvia y nevadas** | día y hora | Cuatro chubascos y seis nevadas fijos en el calendario |
| **Niebla** | día y salida del sol | Se forma antes de amanecer y se levanta a media mañana; más densa en otoño |
| **Viento** | día, hora y tormenta | Un único campo `viento(x, z)` que leen ramas, hierba, hojas, humo, lluvia, nieve y nubes |
| **Humo** | temperatura y hora | Más con frío y a las horas de estar en casa |
| **Ventanas** | sol y hora | Se encienden al caer la luz o con la tormenta encima, y se apagan a medianoche |
| **Pájaros, grullas, luciérnagas, grillos** | día, sol y lluvia | Ventanas del calendario; callan o se esconden si llueve |
| **Reflejo del agua** | todo lo anterior | La escena de ese instante pintada otra vez desde el otro lado del agua |
| **Sonido** | el mismo estado | Cada volumen sale de `estado`: caudal, viento, lluvia, manto de nieve, grillos |

## Lo único que no depende de la fecha

La clase `Reloj` (`js/mundo.js`) guarda el movimiento ambiental: el vaivén, el correr del agua, por dónde van las gotas y los copos. No cambia qué hay ni cuánto, solo dónde está cada cosa en ese segundo. Las pruebas lo congelan con `reloj.fija(t)` para comparar cuadros.

Hay dos agitaciones más, que se pasan solas y dejan el valle como estaba: sacudir el árbol y el revuelo de hojas mientras se arrastra la fecha.

## Licencias

No todo es exacto; esto se ha torcido a propósito:

- **El sol se pone siempre dentro del cuadro.** El acimut se estrecha a un 72 % alrededor de la puesta. La altura y la duración del día no se tocan.
- **Doce lunas justas al año**, en vez de 12,4, para que el 31 de diciembre enlace con el 1 de enero.
- **Todos los años son iguales**, de 365 días y con el mismo tiempo en las mismas fechas.
- **Los colores son una paleta**, no física de la luz.

## Orden de cada cuadro

`js/pintor.js`: sombras → nubes → reflejo del río → escena → halo → acabado. Ninguna pasada lee nada del cuadro anterior.
