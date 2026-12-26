# A deshora (en obras, sin enlazar)

Cada pincelada lleva su propia hora. No mueves una luz: pintas tiempo. Eliges una hora en una tira con las 24 y pintas con ella. (La primera versión cambiaba la hora arrastrando a los lados: no se entendía y a veces no respondía.) La misma mesa puede tener media sombra de las ocho y media de las once.

## La experiencia completa

Una casa abierta, como de muñecas. Dos personas viven en ella y casi no coinciden: una trabaja de día y la otra de noche.

1. **Juegas.** La tarde en el tejado y la madrugada en la cocina.
2. **Aparece alguien.** A las siete hay una persona desayunando. Si pintas otra hora, ya no está.
3. **Aparece otra,** cuando la primera se ha ido.
4. **Lo que se dejan.** Una nota, medio café, un plato tapado. Cada cosa solo existe a su hora.
5. **Haces trampa.** Media cama de noche y media de mañana: por primera vez están juntas. No se ven, pero una estira el brazo y la otra se mueve.
6. **El final.** A las 7:10 coinciden de verdad, en la escalera. La casa entera se pone a esa hora, pincelada a pincelada. Se cruzan, se paran y se van. La casa queda vacía, en la hora real del reloj de quien mira.

## La prueba: una cocina, sin personas (hecha)

Está en `index.html`; cómo funciona y cómo se rehace, en [README.md](README.md). Falta lo importante: que la toque gente y ver si mezclar horas engancha.

Lo que ha salido por el camino y sirve para lo que sigue:

- **La historia ya cabe en los objetos.** El abrigo azul es de quien trabaja de día (cuelga de 19:20 a 7:12) y el amarillo, de quien trabaja de noche (de 7:06 a 18:40). Cada uno tiene su taza. Uno deja una nota y el otro, un plato tapado. Juntar las tres parejas es el final de esta prueba.
- **Las cosas de una pareja tienen que estar separadas** al menos un radio de pincel, o al pintar una se borra la otra.
- **Las cosas pequeñas, algo mayores de lo que son.** La vajilla está a 1,4 y el gato a 1,3. El reloj mide medio metro.
- **La hora se coge donde empieza el trazo.** Así se puede llevar una hora de un sitio a otro.
- **El color va por pincelada, no por imagen.** Una fila de 39 horas por pincelada: 1,5 MB por formato, y da igual cuántas cosas haya.

## Lo siguiente, si engancha

1. Las personas. Son lo difícil: `cuarto.c` solo sabe hacer formas blandas, y una cara a medio modelar da miedo. Empezar de espaldas o dormidas.
2. Más cuartos: dormitorio (media cama de noche y media de mañana), escalera y tejado. Cada uno es otra pareja de ficheros en `pintura/`.
3. El final de las 7:10 en la escalera.
