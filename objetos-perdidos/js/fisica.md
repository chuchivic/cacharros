# La física

Cuerpos rígidos, pocos y pequeños. Sin motor externo: hacen falta doce cosas sobre una mesa, y esto son 120 líneas que se prueban desde Node.

- **Formas.** Cada cosa es un puñado de esferas, cápsulas, cilindros y cajas, con una función que dice a qué distancia está un punto y hacia dónde se sale (`distancia`). Las mismas formas sirven para saber si la mano llega y para que los dedos se paren en la superficie.
- **Contactos.** De las formas salen bolitas de apoyo (esquinas, bordes, centros), y se mira cada bolita contra las formas de lo demás. Una esfera o una cápsula ruedan porque su bolita es de su tamaño.
- **Reparto.** Impulsos en cadena, ocho vueltas, con rozamiento y rebote. El solape se corrige empujando despacio.
- **Pasos.** Entre dos y ocho por fotograma, según lo rápido que vaya lo más rápido: nada avanza más de un centímetro sin mirar.
- **Dormir.** Lo que lleva un tercio de segundo parado deja de calcularse, hasta que lo toca algo que se mueve o le quitan lo de debajo (`avisa`).
- **En la mano.** Lo que se lleva no obedece a la física: empuja a lo demás y no atraviesa la mesa ni las baldas (`separa`).
