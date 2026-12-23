import { calcula } from './clon.js';
self.onmessage = e => { let r = null; try { r = calcula(e.data); } catch (x) {} self.postMessage({ v: e.data.v, r }); };
