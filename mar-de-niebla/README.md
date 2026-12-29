# Mar de niebla

Amanece sobre un valle tapado. Con el dedo se aparta la niebla y se ve a trozos el pueblo que hay debajo. En tres minutos y medio sale el sol, la niebla se levanta y se ve entero. «Otra mañana» cambia el pueblo, los campos y el bosque.

WebGL2 sin bibliotecas ni archivos de fuera: todo, también el sonido, se calcula al abrir.

| Archivo | Qué hace |
|---|---|
| `js/main.js` | Orden de cada cuadro, cámara, sol, dedo, ajustes, y el coche, el paseante y los grajos |
| `js/mundo.js` | El valle en números: relieve, campos, casas, árboles, caminos. No dibuja |
| `js/sombras.js` | Todos los sombreadores |
| `js/sonido.js` | Viento, campana, cencerros, perro y pájaros |
| `js/gl.js` | Programas, texturas y matrices |

## Cómo funciona la niebla

1. **Se mueve en planta** (`MUEVE`). Una rejilla de 320 × 320 sobre 2 km guarda el grosor de la niebla y su viento. Se comporta como agua lenta: baja por las cuestas, rodea lo que sobresale y vuelve poco a poco a su nivel. El dedo quita grosor y empuja. Otra textura guarda cuánto se ha arrastrado cada punto, y con ella se deforma el ruido: de ahí salen los remolinos.
2. **Hasta dónde llega el sol** (`PLANO`). Por cada punto se mira hacia el sol y se guarda la altura a la que la niebla de alrededor lo tapa. Así la luz dentro de la niebla cuesta una sola lectura.
3. **Se dibuja con volumen** (`NIEBLA`). Cada rayo avanza a pasos, a menos resolución que la pantalla. El techo es el grosor más un ruido en 3D; el borde se deshace con otros dos más finos. Cada cuadro se mezcla con los anteriores para quitar el grano.
4. **Se junta** (`COMPONE`) mirando la profundidad, para que la niebla no manche los bordes de los árboles.

## Lo que no se ve a primera vista

- **El valle se pinta una vez y se guarda**, sin luz: color a la sombra y color al sol por separado. Solo se repinta al mover la cámara o cuando el sol ha subido un poco. Por eso casi todo el gasto es la niebla.
- **Los árboles son láminas** dibujadas rama a rama al arrancar. Guardan hacia dónde mira cada rama, no el color, y así les da la luz del sol de cada hora. Funciona porque la cámara gira y se acerca, pero no cambia de sitio.
- **El sol** sale dentro del encuadre también en vertical: su rumbo depende de la forma de la pantalla.
- **Si nadie toca**, una racha de viento abre un claro sobre el pueblo, tres veces como mucho.
- **El sonido del valle** va tapado y se aclara al abrir la niebla sobre el pueblo.
- **Calidad**: cuatro niveles (`CAL`). Baja sola si no llega a 34 fps y nunca sube.

Pellizco o rueda acercan. Con dos dedos, o con el botón derecho, se mira alrededor. Con teclado: `+`, `-`, flechas y espacio (una racha).

## Para probar

- `?fps` enseña los fps, `?q=0` a `3` fija la calidad, `?hora=0.5` empieza a esa hora y `?semilla=7` elige la mañana.
- `?para` detiene el bucle y `niebla.foto(hora, segundos, trazos, [zoom, giro, cabeceo])` calcula una imagen de golpe. Con eso está hecha la portada.
