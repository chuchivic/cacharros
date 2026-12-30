# La ducha

Por qué es tan difícil acertar con la temperatura. Se gira el grifo, no pasa nada, se gira más y quema; se corrige de más y hiela. Hasta que se cae la pared y se ve por dónde viene el agua.

**Pruébalo:** https://chuchivic.github.io/cacharros/ducha/

## Cómo va

1. **La pelea.** Se gira el grifo en redondo, o arrastrando de lado desde cualquier sitio. Al señor del bigote le llega lo que pediste hace cuatro segundos.
2. **La tubería.** Tras quemarse y helarse una vez cada cosa (o a los 26 segundos), los azulejos se caen del grifo a la alcachofa. Detrás se ven las franjas de agua viajando: cada una es un giro de antes. Amarillo es a gusto.
3. **A gusto.** Se consigue cuando la piel y toda el agua que falta por llegar están entre 35,5 y 40,5 grados. Entonces canta y sale la explicación, que es el final para `siguiente.js`.
4. **La cadena.** No se dice: si luego se pierde y se vuelve a conseguir, alguien tira de la cadena. Quema sin haber tocado nada y, si no se toca, se arregla sola.

Quien acierta a la primera también ve caerse la pared. Con teclado, las flechas derecha e izquierda; también vale la rueda del ratón.

## Cómo funciona

- `js/tuberia.js`: el recorrido de la tubería, en metros. Lo usan la cuenta y el dibujo.
- `js/fisica.js`: el agua dentro de la tubería. No sabe nada de la pantalla.
- `js/escena.js`: la pared, el grifo, el agua, el vapor, las pompas y la cámara, con [three.js](../vendor/three-0.180.0/). Todo está hecho por código.
- `js/persona.js`: el señor. Se le da la temperatura de la piel y él se apaña.
- `js/sonido.js`: todo calculado. Canta «La donna è mobile», de Verdi (1851).
- `js/main.js`: el dedo, las fases y las frases.

### La física

**El retraso no está escrito en ningún sitio.** La tubería son 256 trozos de agua en fila, cada uno con su temperatura. Avanzan a la velocidad que da el caudal, y por la alcachofa sale el último.

| Qué | Cuánto |
|---|---|
| Tubería | 5,15 m, de 13 mm por dentro |
| Caudal | 12 litros por minuto, a 1,5 m/s |
| Lo que tarda el agua | 3,4 s |
| Lo que tarda el calor | 4,1 s |
| Fría y caliente | 12 y 60 grados |

- El calor llega más tarde que el agua porque el cobre se queda con parte del frente. Los dos se calculan.
- La caliente viene con el doble de presión. Por eso el punto bueno está al 37 % del mando, y el centro ya da 44 grados.
- Con la cadena baja la presión de la fría: sale más caliente y con menos caudal, así que además tarda más.
- La piel tarda medio segundo en enterarse.

### Lo que no se ve a primera vista

- Los colores del tubo son los datos de la cuenta, sin retocar, y las burbujas van a la velocidad del agua.
- El amarillo es también el color más claro, para que se distinga aunque no se vean bien los rojos y los azules.
- La tubería se pinta más gorda de lo que es y como si fuera de cristal; la cuenta es con cobre.
- El tubo no se dibuja hasta que cae el primer azulejo, porque se vería por las juntas.
- «Ya viene…» sale solo con la pared abierta, cuando lo que entra está bien y el mando lleva medio segundo quieto.
- La ventana, la toalla y el váter solo caben en pantallas anchas (la ventana, si además hay alto); en el móvil, la cadena se oye.
- Con «reducir movimiento» el señor se menea menos y los azulejos desaparecen casi en el sitio.

## Pruebas

- `node ducha/pruebas/fisica.mjs`: la tubería y varios jugadores de mentira. Los impacientes van del rojo al azul sin acabar; el que mueve poco y espera lo consigue. Si se toca la física, la tabla de arriba y los «cuatro segundos» de la explicación salen de aquí.
- `node ducha/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, partidas enteras con capturas y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `ducha.haz(segundos)`).
