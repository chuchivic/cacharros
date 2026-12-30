// Calcula las voces aparte, para no parar la animación. Recibe con qué se planeó el bostezo y lo vuelve a planear igual: mismo número de azar, mismo bostezo.
import { planea, azar } from './gesto.js'; import { deUnaVez } from './voz.js';
onmessage = ({ data: { n, quien, semilla, amago, prisa, sr } }) => { const s = deUnaVez(planea(quien, azar(semilla), amago, prisa), sr); postMessage({ n, s }, [s.buffer]); };
