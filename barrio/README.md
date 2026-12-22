# Barrio

San Lorenzo de El Escorial en miniatura, viva y generada por código. Unos 300 vecinos con nombre, casa, oficio, amistades y horario. Si alguien camina es porque va a algún sitio.

**Ábrela:** https://chuchivic.github.io/cacharros/barrio/

## Qué puedes hacer

- **Seguir a alguien.** Tócalo y verás quién es, adónde va, qué piensa y el diario de su día.
- **Abrir un edificio.** Tócalo: se va el tejado y las plantas se separan como bandejas.
- **Mover el tiempo.** Un día dura cuatro minutos. Toca la línea de horas para saltar a una; si ya ha pasado, va a la de mañana.
- **Provocar algo.** Lluvia, nevada, apagón, fiesta o un tranvía averiado. La tarjeta de arriba a la izquierda lleva la cuenta de a quién le cambió el día.
- **Cambiar de ciudad.** Desde la casita del menú. La semilla va en la dirección: `?semilla=granito` da siempre el mismo pueblo y la misma gente.

Arrastra para moverte, rueda o pellizco para acercarte, botón derecho o dos dedos para girar. Con teclado: flechas, `+`, `-`, `Q`, `E`, espacio y Escape.

## Qué es simulación

- Cada vecino decide según la hora, sus obligaciones, el hambre, el sueño, el tiempo que hace y a quién conoce. Busca camino por aceras y pasos de peatones, y elige entre ir a pie, en tranvía, en coche o en bici.
- Los diarios y los pensamientos se rellenan con hechos apuntados: hora, lugar, compañía y causa.
- Una ventana encendida es alguien despierto en ese cuarto. Una chimenea que humea es alguien cocinando. La ropa tendida la ha tendido alguien.
- El tráfico respeta semáforos, distancias y turnos en los cruces. Los viajeros del tranvía son viajeros.
- La misma semilla, sin tocar nada, da siempre la misma historia.

## Qué es truco

- El tiempo va comprimido 360 veces, así que cruzar el pueblo puede llevar dos horas de reloj. Al seguir a alguien se frena a la cuarta parte.
- Las frases son plantillas. Nadie razona ni hay un modelo de lenguaje detrás.
- Dentro de los edificios la gente puede cruzar los muebles, y las escaleras son un salto entre plantas.
- Brazos, bailes y gestos son animación según lo que hace cada cual.
- Vencejos, cigüeña, pinar, sombras de nubes y corriente del agua son decorado.
- El parecido es libre. Están el Monasterio, la Lonja, el Coliseo, Abantos y la Silla de Felipe II, pero ni el tranvía ni el arroyo existen así, y las calles se inventan con la semilla.

## Comprobaciones

`node barrio/tools/semana.mjs` simula cuatro semanas enteras, las vigila paso a paso y escribe [INFORME.md](INFORME.md). `node barrio/tools/actividad.mjs` dibuja la gráfica. Ni hace falta navegador ni instalar nada.

## Por dentro

- `sim/`: la ciudad, la gente y el tráfico. No sabe nada de gráficos.
- `vista/`: maqueta, luz, cámara, interfaz y sonido.
- `lib/`: three.js 0.180, con su licencia.

No se compila. Sirve la carpeta (`python3 -m http.server`) y ábrela. Con `?calidad=0` a `4` se fija la calidad; si no, se ajusta sola.
