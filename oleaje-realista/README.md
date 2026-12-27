# Oleaje realista

La versión con fluido 3D de [Oleaje](../oleaje/): las mismas escenas, rocas, cámara, luces, menú y sonido, pero el agua son cientos de miles de partículas que rompen, salpican y se derraman.

**Pruébalo:** https://chuchivic.github.io/cacharros/oleaje-realista/ (Chrome o Edge actualizados; sin WebGPU avisa y enseña el agua de Malla)

- **Rocas**: toda la cala es fluido. Las olas entran por los dos lados abiertos (el frente y la derecha) en diez trenes de longitudes y rumbos distintos, así que se cruzan, forman grupos de crestas cortas, rompen contra los farallones y caen en cascada entre las piedras. Siguen el mando de dirección hasta donde deja el acantilado: nunca vienen de tierra.
- **Piscina**: todo el vaso es fluido. Si la mueves de golpe, el agua se sale por el borde; lo derramado vuelve al vaso sin que se note, para que no se vacíe.
- **Mar abierto**: el fluido es una lámina de 2 m de fondo y unos 32 m de lado que cabalga sobre el oleaje de Malla, que sigue hasta el horizonte. En la superficie de una ola de aguas profundas la gravedad que siente el agua es perpendicular a la ola, así que en sus coordenadas el agua en calma es plana: se simula plana y al dibujar se le suma la ola. Por eso no hay costura. Las rompientes no salen solas: se eligen crestas altas y se empuja su capa de arriba (más con viento y mar de fondo); desde ahí, manda el fluido. «Ola gigante» es lo mismo a todo lo ancho.

## Cómo está hecho

| Fichero | Qué hace |
|---|---|
| `index.html` | La página de Malla con otro título; carga `../oleaje/estilo.css` y `../oleaje/oleaje.js` |
| `js/fluido.js` | El fluido en WebGPU (FLIP/APIC en rejilla MAC). Sólo calcula |
| `js/agua3d.js` | El puente con Oleaje: dominios de cada escena, olas de entrada, rompientes, y dibujo de las gotas |
| `docs/` | Medidas y notas del prototipo del que salió el fluido (la página ya no está). Ver [docs/LABORATORIO.md](docs/LABORATORIO.md) |

En cada fotograma el fluido devuelve la altura, la velocidad y la espuma de su superficie, y `agua3d.js` las escribe en la misma textura que llenaba la simulación de Malla. El material del agua, la roca mojada, las cáusticas, el detector de choques y el sonido no saben que ha cambiado nada. Lo que se despega de la superficie se dibuja aparte: cada partícula suelta son varias gotas y un velo de espuma.

En las rocas, el mar que rodea la cala dibuja los mismos trenes que entran en el fluido, en el mismo instante; por eso no se ve el borde. El mar de fondo largo aparece poco a poco al alejarse. En la franja de entrada, el agua se lleva hacia la ola que toca, lo que a la vez mete las olas y absorbe las que vuelven rebotadas.

## Estado

Hecho y comprobado (RTX 2060, 1600×1000, con sincronía vertical):

| Calidad | Mar abierto | Piscina | Rocas | fps |
|---|---|---|---|---|
| Ligera | 194.000 partículas | 154.000 | 165.000 | 60 |
| Normal | 549.000 | 365.000 | 348.000 | 56–60 (Rocas: 60) |
| Alta | 1.042.000 | 713.000 | 686.000 | 60 |

- En Normal, el paso del fluido cuesta entre 2 y 4 ms y la ola gigante se mantiene a 60 fps.
- El nivel medio del agua en la cala se queda a menos de 0,05 m del reposo en todo el recorrido de la ola, también con tormenta y con la serie de olas grandes. Por zonas de 8 m se aparta más: hasta 0,13 m con el mar de partida y 0,2 m durante la serie.
- Rocas, olas cruzadas (Normal, ajustes de partida), medido en el agua honda de la cala:

  | | Antes: 4 trenes, sólo por el frente | Ahora: 10 trenes, por dos lados |
  |---|---|---|
  | Rumbo medio (el mando pide 200°) | 265° | 226° |
  | Dispersión de rumbos | 34° | 46° |
  | Reparto de la pendiente (0 = crestas rectas, 1 = por igual en todas direcciones) | 0,68 | 0,85 |
  | Altura de ola significante | 1,36 m | 1,32 m |
- Si ni a media resolución se llega a 40 fps, la calidad baja sola un escalón.

Límites conocidos:

- No está probado en un móvil de verdad ni en una gráfica integrada, sólo en un tamaño de pantalla de móvil emulado. Las cifras son de una RTX 2060.
- En las rocas el rumbo principal se queda entre 210° y 275° aunque el mando pida otro: más allá, las olas saldrían del acantilado.
- El agua se ve con 1–3 fotogramas de retraso, porque la GPU se lee sin esperar.
- La superficie es una altura por punto: el interior de un tubo no se dibuja como superficie, sólo sus gotas.
- Al cargar una escena puede haber un tirón mientras se compilan los sombreadores.
