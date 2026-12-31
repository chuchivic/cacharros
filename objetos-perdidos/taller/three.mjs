// Para usar los módulos desde Node: «three» es el de vendor. node --import ./objetos-perdidos/taller/three.mjs …
import { registerHooks } from 'node:module';
const three = new URL('../../vendor/three-0.180.0/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: three, shortCircuit: true } : n(s, c)) });
