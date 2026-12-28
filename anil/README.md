# Añil

Dobla un paño, átalo con gomas, pinzas y canicas, y húndelo en una tina de añil. Sale verde y se vuelve azul al aire. Lo que ates se queda blanco, y el dibujo no se conoce hasta abrirlo.

https://chuchivic.github.io/cacharros/anil/

## Cómo se toca

- **Doblar**: se tira de una esquina, o de cualquier punto, y el paño se dobla por la mitad del camino. Cerca de otra esquina, de un medio o de un doblez recto, se deja llevar.
- **Goma**: se traza por dónde pasa. **Pinza**: muerde el borde que se toque. **Canica**: se esconde donde se toque.
- **La tina**: el paño se baja y se sube arrastrándolo. Cuanto más rato y más baños, más azul; si solo entra la mitad, solo se tiñe la mitad.
- **Abrir**: el primer toque quita los atados y cada uno de los siguientes abre un doblez.
- **Teclado**: con el lienzo elegido, las flechas doblan por la mitad, mueven el atado (Intro lo pone) o suben y bajan el paño. Ctrl+Z deshace.

El mismo paño se puede volver a atar y teñir encima. Los cinco últimos salen tendidos en la portada: se guardan en `localStorage` (`anil.tendedero`), en pequeño, y no salen del aparato.

## Cómo funciona

- `js/pano.js`: los dobleces y el tinte. El paquete es una lista de trozos convexos; doblar los parte por una recta y refleja una mitad. De cada uno de los 512 × 512 puntos del paño se sabe qué capas tiene encima y debajo, lo lejos que está del canto y lo que aprieta cada atado. De ahí sale cuánto tarda en llegarle el tinte.
- `js/tina.js`: el agua. Usa `../trago/js/fluido.js` con el contorno del paquete como obstáculo. **Si cambias el fluido de Trago, prueba también Añil.**
- `js/dibujo.js` y `js/sombras.js`: WebGL 2.
- `js/sonido.js`: el agua suena como en Trago; lo demás son ruidos y notas cortas hechos aquí. De Trago vienen también el ajuste de calidad (`calidad.js`) y dos programas de `sombras.js`.
- `js/main.js`: las etapas, los gestos y los ejemplos.

## Qué es truco

- El añil de verdad sí sale verdoso de la tina y se vuelve azul con el oxígeno, y se oscurece a base de baños. Pero tarda minutos: aquí son segundos.
- El tinte no se simula fibra a fibra. Los picos de las gomas y los rayos de las canicas son ruido con forma de frunce, puesto donde aprieta el atado.
- El agua es un corte plano. El paño la aparta como un bulto, no como una tela.
- Los nombres de los azules son nuestros.

## Opciones y pruebas

`?n=40` fija la finura del agua y `?dpr=1`, la nitidez. Con Playwright y `python3 -m http.server 8123` en la raíz:

```
node anil/pruebas/flujo.cjs 390 844 dedo      # el recorrido entero con gestos; también «raton»
node anil/pruebas/captura.cjs carpeta         # las imágenes de la portada
```

## Lo que viene de fuera

Las letras Bagel Fat One y Zen Maru Gothic, en `fuente/`, con licencia OFL 1.1.
