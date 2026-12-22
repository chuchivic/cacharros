// Nombres de calles, comercios y vecinos
export const CALLES_H = ['calle del Rey', 'calle de Reina Victoria', 'calle de Las Pozas', 'calle de San Antón', 'calle del Calvario'];
export const CALLES_V = ['calle de Grimaldi', 'calle de Juan de Leyva', 'calle de Joaquín Costa', 'calle del Patriarca', 'calle de Medinaceli', 'cuesta de Juan de Toledo', 'calle de la Iglesia'];
export const BARES = ['Bar Abantos', 'Café del Arriero', 'Taberna La Fragua', 'Mesón El Cimborrio', 'Bar Los Pizarreros', 'Café Miranda', 'Casa Teodora', 'La Cueva del Cantero', 'Bar Romeral', 'Café La Parrilla'];
// tipo: qué se compra · quien: oficio de quien atiende
export const TIENDAS = [
  { nombre: 'Panadería Sagrario', tipo: 'pan', quien: 'panadería', abre: 7.5, partida: true },
  { nombre: 'Ultramarinos Peña', tipo: 'comida', quien: 'ultramarinos', partida: false, abre: 9 },
  { nombre: 'Supermercado El Tejar', tipo: 'comida', quien: 'supermercado', partida: false, abre: 9 },
  { nombre: 'Frutería Dos Hermanas', tipo: 'comida', quien: 'frutería', partida: true, abre: 9 },
  { nombre: 'Farmacia Robles', tipo: 'farmacia', quien: 'farmacia', partida: false, abre: 9.5 },
  { nombre: 'Librería Montano', tipo: 'libros', quien: 'librería', partida: true, abre: 10 },
  { nombre: 'Carnicería Olalla', tipo: 'comida', quien: 'carnicería', partida: true, abre: 9 },
  { nombre: 'Ferretería El Clavo', tipo: 'ferreteria', quien: 'ferretería', partida: true, abre: 9.5 },
  { nombre: 'Flores Araceli', tipo: 'flores', quien: 'floristería', partida: true, abre: 10 },
  { nombre: 'Peluquería Trenzas', tipo: 'peluqueria', quien: 'peluquería', partida: true, abre: 10 },
  { nombre: 'Correos', tipo: 'correos', quien: 'correos', partida: false, abre: 8.5 },
  { nombre: 'Juguetes Tin Tan', tipo: 'juguetes', quien: 'juguetería', partida: true, abre: 10 },
  { nombre: 'Zapatería Horma', tipo: 'zapatos', quien: 'zapatería', partida: true, abre: 10 },
  { nombre: 'Cerámica Barro Vivo', tipo: 'ceramica', quien: 'cerámica', partida: true, abre: 10 },
  { nombre: 'Pastelería Bizcochos Real', tipo: 'pan', quien: 'pastelería', partida: true, abre: 9 },
  { nombre: 'Ropa La Hebra', tipo: 'ropa', quien: 'mercería', partida: true, abre: 10 },
];
export const ELLAS = 'Adela Aitana Alba Alicia Amparo Ana Ángela Araceli Aurora Beatriz Berta Blanca Camila Candela Carla Carmen Carolina Celia Clara Claudia Concha Cristina Daniela Diana Elena Elisa Elvira Emma Encarna Esther Eva Fátima Gala Gloria Inés Irene Isabel Jimena Josefa Juana Julia Laia Laura Leire Leonor Lola Lorena Lourdes Lucía Luisa Magdalena Manuela Mar Marina Marta Matilde Mercedes Milagros Miriam Mónica Natalia Nerea Noa Nuria Olga Olivia Paloma Patricia Paula Pilar Raquel Remedios Rita Rocío Rosa Rosario Sagrario Sandra Sara Silvia Sofía Sonia Susana Teresa Valeria Vera Victoria Violeta Virginia Yolanda Zoe'.split(' ');
export const ELLOS = 'Abel Adrián Agustín Alberto Alejandro Alfonso Álvaro Andrés Ángel Antonio Arturo Benito Bruno Carlos César Cosme Cristóbal Daniel Darío David Diego Eduardo Elías Emilio Enrique Ernesto Esteban Eugenio Fausto Federico Felipe Félix Fermín Fernando Francisco Gabriel Gonzalo Gregorio Guillermo Héctor Hugo Ignacio Iker Ismael Iván Jacinto Jaime Javier Jesús Joaquín Jorge José Juan Julián Julio Leandro Leo Lorenzo Lucas Luis Manuel Marcos Mariano Mario Martín Mateo Miguel Moisés Nicolás Óscar Pablo Pascual Pedro Rafael Ramón Raúl Ricardo Roberto Rodrigo Rubén Salvador Samuel Santiago Saúl Sebastián Sergio Simón Tomás Vicente Víctor Yago'.split(' ');
export const APELLIDOS = 'Aguado Alonso Arribas Barrio Bermejo Blasco Bravo Cabrera Calvo Cano Castaño Cobos Cuesta Díaz Domínguez Elvira Escudero Esteban Ferrer Fuentes Galán García Gil Gómez González Guerra Herranz Herrero Hidalgo Ibáñez Iglesias Jiménez Lara León López Lozano Luengo Manzano Marín Martín Mateos Merino Molina Montero Mora Moreno Muñoz Navarro Nieto Olmos Ortega Palacios Pardo Pascual Peña Pinto Preciado Prieto Quesada Ramos Redondo Reyes Rivas Robledo Romero Rubio Sacristán Salas Sanz Segovia Serrano Soler Soto Tapia Torres Ureña Valle Vega Velasco Vidal Villar Yagüe Zamora'.split(' ');
