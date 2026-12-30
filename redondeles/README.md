# Los redondeles de luz

<https://chuchivic.github.io/cacharros/redondeles/>. Debajo de un árbol, las manchas de sol son redondas aunque los huecos entre las hojas no lo sean. Cada una es una foto del Sol.

Es una prueba: no está en la portada.

## Cómo va

1. **El árbol.** El suelo lleno de manchas. Pasar el dedo levanta aire.
2. **El cartón.** Se recorta un agujero con el dedo, de cualquier forma. Un toque corta la estrella de puntos.
3. **Subirlo.** Arrastrando hacia arriba, la mancha deja de parecerse al agujero y acaba redonda.
4. **El Sol.** Se arrastra la Luna por encima, desde cualquier sitio de la pantalla, y la mancha se muerde igual. Después, debajo del árbol, todas.
5. **Otro Sol.** Se dibuja el Sol que se quiera y sale repetido en cada mancha.

Con teclado: Intro sigue (corta la estrella y, al final, pone un corazón) y las flechas suben el cartón o mueven la Luna.

## Archivos

- `js/sol.js`: el Sol como 64 puntos repartidos por su forma. No sabe nada de dibujos.
- `js/luz.js`: la cuenta de la luz y las tres capas de hojas.
- `js/escena.js`: el suelo, el sombrero, el libro, las hojas caídas, el cartón y la cámara. Todo hecho con código.
- `js/lente.js`: la mirilla con el Sol y la Luna.
- `js/sonido.js`: calculado. Al taparse el Sol se callan los pájaros y cantan los grillos, como en los eclipses.
- `js/main.js`: las fases (`arbol`, `corta`, `sube`, `luna`, `todo`, `fin`, `dibuja`), los gestos y las frases.

Usa [three.js](../vendor/three-0.180.0/).

## Cómo funciona la luz

Los redondeles no están dibujados en ningún sitio. Para cada punto de la escena se lanzan 64 rayos, uno a cada trozo de Sol, y se mira cuántos pasan entre las hojas, a 10, 11,6 y 13 metros, y por el cartón. Lo redondo, las medias lunas y los corazones salen de esa cuenta.

- **Dos pasadas.** Primero se guarda cuánto sol llega a cada punto, con menos resolución. Luego se dibuja la escena normal de three.js y su sol se multiplica por eso (`alSol`).
- **Pocos rayos sin grano.** Cada rayo lee las hojas ya emborronadas (mipmaps), tanto como se separa del rayo de al lado.
- **La forma del Sol.** Al cambiarla, cada punto va al centro del trozo que le toca (Lloyd), así que se recolocan todos dentro de lo que queda.
- **Si va lento**, baja sola la resolución de la primera pasada.
- **El suelo va en trozos.** Con dos triángulos de 18 metros la precisión no da y las sombras se descolocan.

### Lo que es de verdad

- El tamaño del Sol en el cielo (0,53 grados), las alturas y, por tanto, el tamaño de las manchas: 14 cm con el cartón a 12 metros.
- Las manchas salen del revés de izquierda a derecha. De arriba abajo no, porque se mira hacia el Sol y el suelo está tumbado.
- La Luna es algo menor que el Sol (0,93), como en los eclipses anulares: por eso puede quedar un anillo.

### Lo que no lo es

- **El brillo.** Una mancha que viene de tan alto es mucho más débil: se sube su luz, como si se acostumbrara el ojo (`uGana`).
- **El cartón crece** al subir, cuando ya no se ve, para que su sombra tape bien lo de alrededor.
- El agujero se ajusta siempre a 5 cm, se dibuje como se dibuje.

## Pruebas

- `node redondeles/pruebas/sol.mjs`: los números, contra las fórmulas.
- `node redondeles/pruebas/fotos.cjs carpeta [dedo|raton]`: partidas enteras con gestos de verdad y fotos, con el repo servido en el 8000.
- En la dirección: `?fps` enseña el rendimiento, `?para` detiene el reloj (se adelanta con `redondeles.haz(segundos)`), `?semilla=3` cambia de copa, y `?puntos=96` y `?gana=20` cambian los rayos y el brillo.
