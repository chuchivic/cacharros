// La pantalla como hueco: tamaño físico, sitio de la cámara y proyección asimétrica desde los ojos.
//
// Coordenadas: origen en el centro de la pantalla, x a la derecha, y arriba, z hacia ti, en centímetros.
// Los mundos se construyen en "unidades" (el lado corto de la pantalla mide siempre 10). Dividir la posición
// del ojo por la misma escala deja la imagen idéntica, así que un mundo sirve para un móvil y para un portátil.
const ua = navigator.userAgent;
export const esIPhone = /iPhone|iPod/.test(ua);
export const esIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const esIOS = esIPhone || esIPad;
export const esAndroid = /Android/.test(ua);
export const esTactil = esIOS || esAndroid || matchMedia('(pointer:coarse)').matches;
const guarda = (k, v) => { try { v == null ? localStorage.removeItem('hueco.' + k) : localStorage.setItem('hueco.' + k, JSON.stringify(v)); } catch {} };
const lee = k => { try { return JSON.parse(localStorage.getItem('hueco.' + k)); } catch { return null; } };
export const memoria = { guarda, lee };

export const TARJETA = { ancho: 8.56, alto: 5.398 };
export const EJE_COMODO = () => esIPhone || (esAndroid && Math.min(screen.width, screen.height) < 600) ? 34 : esTactil ? 42 : 55;

function pxPorCmSupuesto() {
  const corto = Math.min(screen.width, screen.height), dpr = devicePixelRatio || 1;
  let ppi;                                            // píxeles CSS por pulgada
  if (esIPhone) ppi = dpr >= 3 ? (corto <= 375 ? 156 : 153) : 163;
  else if (esIPad) ppi = corto <= 744 ? 163 : 132;
  else if (esAndroid) ppi = corto >= 600 ? 150 : 160;
  else ppi = dpr >= 2 ? 116 : 100;
  return ppi / 2.54;
}

export class Ventana {
  constructor() {
    this.pxCm = lee('pxCm') || pxPorCmSupuesto();
    this.calibrada = !!lee('pxCm');
    this.focal = lee('focal') || (esTactil ? .80 : .86);     // distancia focal / lado largo de la imagen
    this.lado = lee('lado') || 'arriba';                     // borde donde está la cámara con el aparato derecho
    this.medir();
  }
  calibrar(pxCm) { this.pxCm = pxCm; this.calibrada = true; guarda('pxCm', pxCm); this.medir(); }
  ponerFocal(f) { this.focal = f; guarda('focal', f); }
  ponerLado(l) { this.lado = l; guarda('lado', l); this.medir(); }
  medir() {
    this.w = Math.max(1, innerWidth); this.h = Math.max(1, innerHeight);
    this.ancho = this.w / this.pxCm; this.alto = this.h / this.pxCm;
    this.escala = Math.min(this.ancho, this.alto) / 10;      // cm por unidad
    this.W = this.ancho / this.escala; this.H = this.alto / this.escala;
    this.camara = this.#sitioCamara();
  }
  #sitioCamara() {
    const ang = esTactil ? (screen.orientation?.angle ?? ((window.orientation || 0) + 360) % 360) : 0;
    // borde natural → borde actual, según cuánto se ha girado el aparato
    const orden = ['arriba', 'derecha', 'abajo', 'izquierda'];
    const borde = orden[(orden.indexOf(this.lado) - Math.round(ang / 90) + 8) % 4];
    const apaisado = this.w > this.h, a = screen.width, b = screen.height;
    const sw = (esTactil ? (apaisado ? Math.max(a, b) : Math.min(a, b)) : a) / this.pxCm;
    const sh = (esTactil ? (apaisado ? Math.min(a, b) : Math.max(a, b)) : b) / this.pxCm;
    const marco = esTactil && Math.min(a, b) < 600 ? -.2 : .5;
    // ¿dónde cae el centro de la página dentro de la pantalla? Las barras del navegador lo desplazan.
    let dx = 0, dy = 0;
    if (!esTactil) {
      dx = (window.screenX + outerWidth / 2 - a / 2) / this.pxCm;
      dy = -(window.screenY + (outerHeight - innerHeight) + innerHeight / 2 - b / 2) / this.pxCm;
      if (!isFinite(dx) || Math.abs(dx) > sw) dx = 0; if (!isFinite(dy) || Math.abs(dy) > sh) dy = 0;
    } else {
      const barras = Math.max(0, sh - this.alto), arriba = esIPhone && !apaisado ? Math.min(barras, 54 / this.pxCm) : barras * .8;
      dy = -(arriba - barras / 2);
    }
    const c = { arriba: [0, sh/2 + marco], abajo: [0, -sh/2 - marco], izquierda: [-sw/2 - marco, 0], derecha: [sw/2 + marco, 0] }[borde];
    return { x: c[0] - dx, y: c[1] - dy, borde };
  }

  // Proyección de Kooima: el plano de recorte lateral pasa SIEMPRE por los cuatro bordes de la pantalla.
  proyectar(cam, e) {
    const n = Math.max(.4, e.z * .35), f = 400, k = n / e.z, w = this.W / 2, h = this.H / 2;
    const l = (-w - e.x) * k, r = (w - e.x) * k, b = (-h - e.y) * k, t = (h - e.y) * k;
    cam.position.set(e.x, e.y, e.z); cam.quaternion.identity(); cam.updateMatrixWorld(true);
    cam.projectionMatrix.set(2*n/(r-l), 0, (r+l)/(r-l), 0,  0, 2*n/(t-b), (t+b)/(t-b), 0,  0, 0, -(f+n)/(f-n), -2*f*n/(f-n),  0, 0, -1, 0);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  // Para lo que sale hacia fuera: cuánto puede asomar una bola (x,y,radio) sin que la corte el borde.
  // Devuelve la z máxima permitida, entre `dentro` y `z`.
  asomo(x, y, radio, z, e, dentro = -1.5, margen = .35) {
    const cabe = zz => {
      const k = e.z / (e.z - zz - radio);
      return Math.abs(e.x + (x - e.x) * k) + radio * k < this.W/2 - margen && Math.abs(e.y + (y - e.y) * k) + radio * k < this.H/2 - margen;
    };
    if (z + radio <= 0 || cabe(z)) return z;
    let a = Math.min(dentro, -radio), b = z; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; cabe(m) ? a = m : b = m; }
    return a;
  }
}
