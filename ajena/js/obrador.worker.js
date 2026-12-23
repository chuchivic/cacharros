// Construye la malla fuera de la página, para que no dé tirones
import { relojeria } from './relojeria.js';
self.onmessage = e => { const { id, prop, calidad, op } = e.data; try { const m = relojeria(prop, calidad, op); self.postMessage({ id, m }, [m.V.buffer, m.I.buffer]); } catch (x) { self.postMessage({ id, error: String(x?.message || x) }); } };
