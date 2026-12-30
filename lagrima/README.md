# La lágrima

Una gota de vidrio fundido que cae al agua se queda con una tensión enorme dentro. La cabeza aguanta el martillo y la maza; un pellizco en la cola la hace polvo en 45 millonésimas de segundo. Es la lágrima de Batavia, o del príncipe Ruperto.

https://cacharros.eu/lagrima/

**Versión de prueba.** No sale en la portada ni en la lista. Le faltan probarla en un móvil de verdad, compartir, contar visitas y la foto.

## Cómo se toca

- **La gota**: un toque la suelta y, ya fría, otro la saca.
- **En el taco**: decide lo que hay bajo el dedo. En la cabeza, el martillo (al tercer golpe, la maza); en la cola, los alicates.
- **Después de romperse**: arrastrar de lado rebobina y adelanta; arriba y abajo da la vuelta alrededor. Al soltar, sigue desde ahí. Un toque la repite.
- **¿Por qué?**: un filtro polarizado sobre dos lágrimas, una enfriada en agua y otra despacio, y cuatro dibujos.
- Con teclado: espacio o Intro, C, R y flechas.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/lagrima.js` | La forma y el vidrio: refracción, calor, tensión en colores y grieta |
| `js/rotura.js` | La rotura en función del tiempo: el frente, las esquirlas y el polvo |
| `js/post.js` | El acabado: resplandor, desenfoque, onda de choque, color separado y grano |
| `js/escena.js` | El taller, las herramientas y la caja de luz |
| `js/agua.js` | Burbujas, salpicadura y vapor |
| `js/corte.js` | Los dibujos de «¿Por qué?» |
| `js/sonido.js` | Todo el sonido, calculado |
| `js/main.js` | Las fases, el dedo y la cámara |

## Cómo funciona la rotura

Todo sale de un solo número, `tau`, los segundos de película. **Nada se acumula de un cuadro a otro**, y por eso se puede rebobinar. Si se añade algo, tiene que calcularse también a partir de `tau`.

1. **El frente** va de la cola a la cabeza. La velocidad en pantalla cambia (más lenta donde es fino, según `radio ** .4`), pero el cronómetro no engaña: cuenta 1.500 m/s sobre 6,8 cm, y el rótulo dice cuánto se está frenando en cada momento.
2. **La cámara** lo persigue a una distancia proporcional al grosor. Por eso el hilo llena la pantalla y la cabeza va creciendo al fondo.
3. **Las esquirlas** se reparten una vez, en `prepara`. Allí se calcula dónde y cuándo cae cada una; el vuelo, con aire y un rebote, lo resuelve la tarjeta gráfica con una fórmula.
4. **El tiempo de las esquirlas** (`debris`) va diez veces más lento hasta `TA` y entonces vuelve de golpe.

## El vidrio

- **Coordenadas en radios.** La grieta y los colores se dibujan en `aQ`: a lo largo, medido en radios, y a lo ancho. Así el dibujo es igual de fino en el hilo que en la cabeza.
- **Astillas por capas.** El rayo entra en el vidrio y se cruza con siete capas, como una cebolla (cinco en móvil). En cada una hay celdas con su borde y su brillo.
- **Colores.** Cada color de la luz se anula a un retardo distinto; la tensión sube el retardo. Donde ha pasado la grieta ya no hay tensión, y el color se va.
- **Lo que refleja** es un cubo pintado una vez desde donde está la lágrima, con unas luces de más que solo ve él (la capa 1).

## Lo que no es exacto

La luz blanca del frente y el resplandor de la cabeza antes de estallar son para que se vea: una grieta no brilla así. La onda de choque es adorno. El reparto de la tensión es aproximado, no una simulación. Las esquirlas vuelan bastante más despacio que las de verdad.

## Lo que no se ve

- El sombreador que se agrieta tarda mucho en compilarse. Va aparte (`GRIETA`) y se prepara de fondo mientras cae la gota.
- La calidad baja sola si va lenta: primero el suavizado y luego la resolución. Nunca a mitad de la rotura.
- Con movimiento reducido no hay sacudidas, onda ni estallido radial, y el fogonazo es más suave.

## Pruebas

- `node lagrima/pruebas/gestos.cjs http://localhost:8000 carpeta [dedo|raton|vivo]`: gestos de verdad y fotos. `vivo` mide los cuadros por segundo. Necesita Playwright; `CHROME` elige el navegador.
- `?para` detiene el reloj, que se adelanta con `lagrima.haz(segundos, dibuja)`. `lagrima.ve(tau)` salta a un instante. `?yunque` empieza en el taco, `?semilla=7` repite la misma lágrima y `?fps` enseña el rendimiento.

## Licencia

Three.js 0.180, en `vendor/` (MIT). Las texturas, los modelos y el sonido son propios y se calculan.
