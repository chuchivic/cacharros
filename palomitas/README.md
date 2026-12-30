# Palomitas

Una cazuela, un puñado de maíz y fuego. El dedo es el fuego: se mantiene, revientan, y hay que soltar cuando dejan de sonar.

**Pruébalo:** https://chuchivic.github.io/cacharros/palomitas/

## Cómo se juega

- **Mantener el dedo en la cazuela** enciende el fuego. **Moverlo** la menea, y así se queman menos. Al soltar se apaga, pero la chapa tarda en enfriarse.
- **«Más maíz»** echa otros 150 granos. Con dos puñados se llena el cubo; con tres o más salta la tapa y se desborda.
- **«Al cubo»** la vuelca. Se cuentan las buenas, las quemadas, las que no han abierto y las que han acabado por la cocina. El mejor cubo se guarda en `localStorage` (`palomitas.record`).
- **Lo suelto** se empuja con el dedo, y con un toque se come.
- Con teclado: espacio, fuego; flechas, menear; `M`, más maíz; `Intro`, al cubo u otra vez.

## Cómo funciona

- `js/fisica.js`: las bolas, los choques, la tapa y los dos recipientes. No sabe nada de cocinar ni de la pantalla.
- `js/cocina.js`: el calor, cuándo revienta cada grano, el tueste, volcar y contar.
- `js/granos.js`: la forma y el color de los granos.
- `js/escena.js`: la cocina, la llama, el vapor y la cámara, con [three.js](../vendor/three-0.180.0/).
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las frases, la cámara lenta y la calidad que baja sola.

### La física

Cada grano es una bola, hasta 1.300. Se resuelve por posiciones (PBD), seis pasos por cuadro, con rozamiento y giro.

- **Reventar es crecer.** El radio se triplica en unas cuatro centésimas y la bola recibe un salto hacia arriba. Lo que tenga al lado sale empujado porque ya no cabe: no hay ninguna explosión escrita.
- **Los granos se van al fondo solos**, porque caben entre las palomitas. Por eso las últimas siguen reventando debajo del montón.
- **Los recipientes** son un perfil girado (`CAZUELA`, `CUBO`). El choque se calcula en su propio sistema, así que la cazuela se puede mover y volcar con todo dentro.
- **La tapa** es un cuerpo más, con altura y dos inclinaciones. La levantan los golpes y el montón. Si sube demasiado, se va.
- **Dormir.** Lo que lleva medio segundo quieto no se calcula hasta que algo lo toca. Dentro de la cazuela caliente no se duerme nadie.

### El calor

- Cada grano se calienta a su ritmo (`prisa`) y abre hacia los 172 grados (`umbral`). De ahí sale la curva de verdad: alguna suelta, el tableteo y el final espaciado.
- Uno de cada treinta no abre nunca.
- Lo que toca el fondo se tuesta; lo de encima, la mitad de deprisa o menos. Un puñado pide unos 11 segundos de fuego. Tres o cuatro de más ya queman unas cuarenta.
- Una palomita que cae en el quemador encendido también se quema.

### Lo que no se ve a primera vista

- Al volcar, lo que cae hacia el cubo se junta un poco (`guia`). Es ayuda, no física.
- La cazuela vuelca siempre por encima del borde del cubo, asa incluida. Después el cubo se adelanta y ella baja recta al fogón: juntos no caben, porque se tocarían.
- La sombra entre palomitas sale de los choques: cada una sabe por qué lado la tapan sus vecinas (`ox`, `oy`, `oz`, `oa`).
- La sombra en la mesa la echan bolas sencillas en vez de la forma entera.
- Las paredes de la mesa son los bordes de la pantalla. Por eso, en un móvil, el desbordamiento sube más.
- La primera palomita se abre a cámara lenta. La salida de la tapa, también. Con «reducir movimiento», no.

## Pruebas

- `node palomitas/pruebas/fisica.mjs`: partidas enteras sin pantalla: un puñado, dos, tarde, olvidada, pronto e inundación. Unos segundos.
- `node palomitas/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `palomitas.haz(segundos)`).
