# Una semana en Barrio

Generado por `tools/semana.mjs`: cuatro semanas completas, 403.200 pasos de 6 segundos simulados. En cada paso se comprueba a cada vecino.

## Coherencia

| | 1563, semana tranquila | 1563, un suceso al día | granito, un suceso al día | cigüeña, semana tranquila |
|---|---:|---:|---:|---:|
| Vecinos | 298 | 298 | 300 | 294 |
| Noches con todo el mundo en su cama a las 4:00 | 7 de 7 | 7 de 7 | 7 de 7 | 7 de 7 |
| Atraviesan una pared | 0 | 0 | 0 | 0 |
| Salen del mapa | 0 | 0 | 0 | 0 |
| Saltos de posición | 0 | 0 | 0 | 0 |
| Pisan el agua | 0 | 0 | 0 | 0 |
| Pasos por la calzada fuera del paso de peatones | 3 | 1 | 14 | 24 |
| Mayor espera a pie sin moverse (min) | 37 | 55 | 54 | 41 |
| Viaje más largo (min) | 185 | 214 | 211 | 177 |
| Veces sin ruta posible | 0 | 0 | 0 | 0 |
| Excepciones en la lógica | 0 | 0 | 0 | 0 |

Repetición: la semilla 1563 simulada dos veces en procesos distintos da la misma huella a los dos días (`f2fa089c00d21ceb` y `f2fa089c00d21ceb`): idéntica.

## Vida

| | 1563, semana tranquila | 1563, un suceso al día | granito, un suceso al día | cigüeña, semana tranquila |
|---|---:|---:|---:|---:|
| Viajes | 25.210 | 23.832 | 24.737 | 24.698 |
| A pie | 23.501 | 22.304 | 23.394 | 23.035 |
| En tranvía | 1.133 | 1.078 | 880 | 1.187 |
| En coche | 394 | 328 | 364 | 358 |
| En bici | 182 | 122 | 99 | 118 |
| Llegadas tarde | 487 de 2.624 | 507 de 2.611 | 486 de 2.670 | 469 de 2.585 |
| Quedadas entre amigos | 494 | 457 | 484 | 495 |
| Plantones | 28 | 85 | 37 | 46 |
| Parejas que se conocieron | 548 | 711 | 644 | 517 |

## Qué hace la gente a cada hora

Media de los días laborables de la semana tranquila en la ciudad 1563.

![Reparto de los vecinos por actividad a lo largo del día](actividad.svg)

| Hora | Durmiendo | En casa | Trabajando | En el colegio | Ocio y recados | En la calle | Sobre ruedas |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0:00 | 270 | 13 | 2 | 0 | 7 | 5 | 1 |
| 2:00 | 298 | 0 | 0 | 0 | 0 | 0 | 0 |
| 4:00 | 298 | 0 | 0 | 0 | 0 | 0 | 0 |
| 6:00 | 265 | 29 | 0 | 0 | 0 | 4 | 0 |
| 8:00 | 23 | 122 | 26 | 3 | 7 | 107 | 11 |
| 10:00 | 7 | 15 | 114 | 56 | 39 | 58 | 9 |
| 12:00 | 6 | 20 | 121 | 56 | 32 | 55 | 9 |
| 14:00 | 0 | 34 | 81 | 17 | 53 | 100 | 12 |
| 16:00 | 0 | 117 | 53 | 0 | 31 | 89 | 9 |
| 18:00 | 0 | 31 | 57 | 0 | 76 | 124 | 10 |
| 20:00 | 0 | 45 | 44 | 0 | 81 | 117 | 11 |
| 22:00 | 30 | 142 | 24 | 0 | 21 | 72 | 10 |

## Qué cambió con cada suceso

- **Lluvia**, ciudad 1563, jueves, 150 min: 24 parejas se conocieron, 125 se resguardaron, 256 paraguas, 85 corrieron sin paraguas, 10 dejaron la terraza, 7 coladas salvadas, 19 coladas empapadas.
  - Camila ha dejado la terraza de la Taberna La Fragua
  - A Celia le ha pillado sin paraguas
  - Lourdes ha llegado con la ropa chorreando
- **Apagón**, ciudad 1563, viernes, 99 min: 7 dejaron de esperar, 22 bajaron al portal, 34 encendieron velas.
  - Emma se ha quedado a oscuras en el teatro
  - Alba se ha quedado a oscuras en el teatro
  - Mercedes ha bajado al portal a preguntar
- **Nevada**, ciudad 1563, sábado, 260 min: 49 parejas se conocieron, 37 llegaron tarde, 80 se resguardaron, 14 dejaron la terraza, 8 muñecos de nieve, 59 resbalones, 77 jugaron con la nieve.
  - Pedro ha dejado la terraza del Café del Arriero
  - Eugenio y Susana se han conocido en el portal de calle Floridablanca
  - Simón ha resbalado en la nieve
- **Fiesta**, ciudad 1563, domingo, 330 min: 49 parejas se conocieron, 1 llegó tarde, 3 se durmieron, 88 en la fiesta.
  - Joaquín y Ángel se han conocido en la plaza de la Constitución
  - Ramón y Raúl se han conocido en la plaza de la Constitución
  - Clara y Sonia se han conocido en la plaza de la Constitución
- **Tranvía averiado**, ciudad 1563, lunes, 85 min: 3 llegaron tarde, 3 se bajaron del tranvía, 3 dejaron de esperar.
  - Clara se ha bajado del tranvía en mitad de la calle
  - Violeta se ha cansado de esperar el tranvía
  - Samuel lo ha arreglado en 85 minutos
- **Lluvia**, ciudad 1563, martes, 150 min: 19 parejas se conocieron, 58 se resguardaron, 360 paraguas, 33 corrieron sin paraguas, 15 dejaron la terraza, 7 coladas salvadas, 15 coladas empapadas.
  - Emilio ha dejado la terraza del Café La Parrilla
  - Mónica se ha resguardado bajo la marquesina de Plaza
  - Sandra y Ana se han conocido en el portal de calle Floridablanca
- **Fiesta**, ciudad 1563, martes, 330 min: 38 parejas se conocieron, 1 llegó tarde, 1 se durmió, 75 en la fiesta.
  - Camila y Samuel se han conocido en la plaza de la Constitución
  - Beatriz y Victoria se han conocido en la plaza de la Constitución
  - Raúl y Beatriz se han conocido en la plaza de la Constitución
- **Tranvía averiado**, ciudad granito, jueves, 68 min: 1 se bajó del tranvía.
  - Joaquín se ha bajado del tranvía en mitad de la calle
  - Pedro lo ha arreglado en 68 minutos
- **Lluvia**, ciudad granito, viernes, 150 min: 21 parejas se conocieron, 54 llegaron tarde, 84 se resguardaron, 249 paraguas, 42 corrieron sin paraguas, 2 coladas salvadas, 1 colada empapada.
  - A Benito le ha pillado sin paraguas
  - Virginia se ha resguardado en el portal de camino del Monte
  - Adela se ha resguardado bajo los soportales del Ayuntamiento
- **Fiesta**, ciudad granito, sábado, 330 min: 41 parejas se conocieron, 106 en la fiesta.
  - Teresa y Juan se han conocido en la plaza de la Constitución
  - Andrés y Teresa se han conocido en la plaza de la Constitución
  - Andrés y Claudia se han conocido en la plaza de la Constitución
- **Apagón**, ciudad granito, domingo, 77 min: 1 pareja se conoció, 3 se bajaron del tranvía, 3 dejaron de esperar, 50 bajaron al portal, 70 encendieron velas.
  - Alberto se ha cansado de esperar el tranvía
  - A Jorge se le ha apagado la tele
  - Berta se ha quedado a oscuras en el teatro
- **Nevada**, ciudad granito, lunes, 260 min: 24 parejas se conocieron, 5 llegaron tarde, 27 se resguardaron, 9 dejaron la terraza, 8 muñecos de nieve, 28 resbalones, 38 jugaron con la nieve.
  - Cristóbal ha dejado la terraza del Café Miranda
  - Inés, Mateo y Javier han hecho un muñeco de nieve
  - Moisés se ha resguardado en el portal de el parque
- **Lluvia**, ciudad granito, miércoles, 150 min: 36 parejas se conocieron, 4 llegaron tarde, 130 se resguardaron, 285 paraguas, 86 corrieron sin paraguas, 25 dejaron la terraza, 5 coladas salvadas, 19 coladas empapadas.
  - Moisés ha dejado la terraza del Bar Los Pizarreros
  - A Yolanda le ha pillado sin paraguas
  - Federico se ha resguardado en el portal de calle Floridablanca

## Lo que se apuntó

Los primeros ejemplos de cada aviso, sin filtrar:

- Ciudad 1563, semana tranquila. camina por la calzada (3): d3 18:54 Andrés Escudero (210) est=sigue act=conadulto 41.38,-25.18 · d3 18:54 Andrés Escudero (210) est=sigue act=conadulto 41.38,-25.34
- Ciudad 1563, un suceso al día. camina por la calzada (1): d4 19:05 Josefa Escudero (209) est=sigue act=conadulto -16.37,26.72
- Ciudad granito, un suceso al día. camina por la calzada (14): d3 20:37 Jaime Preciado (158) est=sigue act=conadulto -31.49,-15.68 · d5 17:56 Rosa Rivas (112) est=sigue act=conadulto 11.66,20.84
- Ciudad cigüeña, semana tranquila. camina por la calzada (24): d3 07:52 Alejandro Calvo (74) est=sigue act=conadulto 43.39,12.14 · d3 07:52 Ana Villar (114) est=sigue act=conadulto 41.35,12.14
