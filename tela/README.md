# Tela

Siete tejidos que puedes coger, arrugar, rasgar y recortar con los dedos: algodón, lino, seda, terciopelo, vaquero, punto y gasa.

**Pruébalo:** https://chuchivic.github.io/cacharros/tela/

## Cómo se toca

- **Coger**: con uno o varios dedos. Con una mano cuesta romperla; tira con dos y se rasga.
- **Acariciar**: la tela se hunde y se alisa. El terciopelo guarda la huella.
- **Cortar**: traza la línea con las tijeras.
- **Alfiler**: toca para clavarlo y toca otra vez para quitarlo.
- **Arriba**: soplar (mantén pulsado), lupa para ver los hilos, sonido y tela nueva.
- La etiqueta **Tela** abre los ajustes: viento, gravedad, aguante, hilos, malla e inclinación del móvil.
- Toca otra vez la misma muestra para cambiar el color.
- Arrastra el fondo para girar. Con ratón, la rueda acerca y el botón derecho gira.

La dirección guarda lo que ves: `#cortina/gasa/3` abre la cortina de gasa en su tercer color.

## Escenas

- **Tendedero**: si tiras de la sábana, saltan las pinzas.
- **Cortina**: las anillas corren por la barra. Al abrirla entra el sol y la habitación se aclara.
- **Bandera**: ondea con el viento.
- **Mesa**: vista desde arriba, para arrugarla con los dedos.
- **Fantasma**: una sábana que cae sobre una bola.

## Cómo funciona

Sin compilación y sin dependencias. Todo se dibuja con código: no hay fotos ni sonidos grabados.

- `js/fisica.js`: puntos unidos por hilos (XPBD, 600 pasos por segundo). Rasgar no borra trozos: abre aristas de la rejilla y parte los puntos en dos, así que el roto sigue el hilo. Las tijeras mueven los puntos hasta la línea para que el corte salga liso.
- `js/materiales.js`: peso, caída, sesgo, aguante y aspecto de cada tejido.
- `js/escenas.js`: cómo se monta y se sujeta cada tela, y el viento.
- `js/dibujo.js`: WebGL 2. Sombras, brillo alargado del satén, pelo del terciopelo, luz a través de la tela y flecos.
- `js/texturas.js`: teje las tramas, las arrugas y las sombras de la parra.
- `js/sonido.js`: ruido filtrado.

## Qué es truco

- Los hilos se ven más gordos que los de verdad; a su tamaño no se verían en una pantalla.
- Las arrugas más finas son dibujo, pero salen donde la física dice que la tela se encoge.
- El viento por sí solo nunca la rompe, y sobre la mesa una sola mano tampoco.

## Opciones

- `?nivel=0` a `5` fija la calidad. Sin él baja sola si el aparato no llega.
- `?quieta` no arranca el bucle; lo usan las capturas.

`node pruebas/fisica.mjs` comprueba que ningún tejido se estira ni explota, que un tirón fuerte rasga y uno flojo no, y que un corte separa la pieza.
