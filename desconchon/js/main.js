import { TUBOS, PARED, IGUAL, MATRIZ, css, dista, falla, deAhora } from './color.js';
import { Pared } from './pared.js';
import { Mesa } from './mesa.js';
import * as suena from './sonido.js';
const $ = s => document.querySelector(s), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pared = new Pared($('#pared')); let mesa = new Mesa($('#losa'));
let luz = 'dia', viejos = false, ocupado = false, parche = null, secando = null, turno = 0, bienCon = '', fin = false;
const frase = t => { $('#frase').textContent = t; }, espera = ms => new Promise(r => setTimeout(r, calma ? Math.min(ms, 1200) : ms));

// ── Los tubos: cada toque, una gota; si se mantiene, sigue cayendo ──
const tubos = TUBOS.map((t, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = i < deAhora ? 'tubo' : 'tubo viejo'; b.setAttribute('aria-label', `Echar una gota de ${t.nombre.toLowerCase()}`);
  b.innerHTML = `<svg viewBox="0 0 48 74" aria-hidden="true"><path d="M5 3h38v6l-2 1.500q1 28-5 44l-6 5H18l-6-5Q6 38 7 10.500L5 9z" fill="url(#metal)"/><path d="M5 6h38" stroke="#5b655f"/><path d="M7 17h34q0 17-3.500 29h-27Q7 34 7 17z" fill="var(--c)"/><path d="M12 17q0 17 3 29h3.500q-2.500-13-2.500-29z" fill="#fff" opacity=".22"/><path d="M20 59h8v7h-8z" fill="#98a19b"/><path d="M20 61.500h8M20 64h8" stroke="#5b655f"/><path d="M21 66h6q2 5-3 7-5-2-3-7z" fill="var(--c)"/></svg><span>${t.nombre}</span>`;
  let id = 0; const echa = () => { if (ocupado || fin) return; mesa.echa(i); suena.gota(); marcaSuelta(); }, para = () => { clearTimeout(id); id = 0; };
  b.addEventListener('pointerdown', e => { if (e.button) return; para(); echa(); const sigue = () => { echa(); id = setTimeout(sigue, 150); }; id = setTimeout(sigue, 420); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, para);
  b.addEventListener('click', e => { if (!e.detail) echa(); }); b.addEventListener('contextmenu', e => e.preventDefault());
  b.hidden = i >= deAhora; $('#tubos').append(b); return b;
});
const tine = () => tubos.forEach((b, i) => b.style.setProperty('--c', css(TUBOS[i].k, luz === 'lampara' ? 'lampara' : 'dia')));
const marcaSuelta = () => { $('#limpia').hidden = !mesa.total; };
$('#limpia').onclick = () => { if (ocupado) return; mesa.limpia(); marcaSuelta(); };

// ── Remover ──
const arrastra = (el, baja, mueve, sube) => { let id = null; el.addEventListener('pointerdown', e => { if (id != null || e.button || !baja(e)) return; id = e.pointerId; el.setPointerCapture(id); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) for (const c of e.getCoalescedEvents?.() || [e]) mueve(c); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; sube(e); } }); };
arrastra($('#losa'), e => { if (ocupado || !mesa.total) return false; mesa.baja(...mesa.punto(e)); return true; }, e => suena.frota(mesa.mueve(...mesa.punto(e))), () => mesa.sube());
const palito = $('#palito'); window.Amago?.(palito, g => { palito.style.transform = `translate(${-26 * g}%,${8 * g}%) rotate(${-9 * g}deg)`; }, { de: [$('#losa')], puede: () => mesa.vetas > .2 });

// ── Tapar ──
arrastra($('#pared'), e => {
  if (ocupado || fin) return false; if (!mesa.total) { frase('Echa antes unas gotas en la losa.'); return false; }
  clearTimeout(secando); const [x, y] = pared.punto(e); pared.baja(x, y, mesa.cerdas()); return true;
}, e => { const [x, y] = pared.punto(e), d = Math.hypot(x - pared.ux, y - pared.uy); pared.mueve(x, y); suena.frota(d, true); }, () => { pared.sube(); if (pared.cubierto > .82) { const q = mesa.color, v = mesa.vetas > .22; secando = setTimeout(() => seca(q, v), 650); } });

async function seca(q, vetas) {
  if (ocupado) return; ocupado = true; const n = calma ? 1 : 14; for (let i = 1; i <= n; i++) { pared.seca(q, i === n ? 1 : .2, vetas); await espera(55); }
  parche = vetas ? null : q; bienCon = ''; if (vetas) { ocupado = false; suena.mal(); return frase('Tiene vetas. Remueve bien antes de pintar.'); } juzga();
}
const llave = () => luz === 'lampara' ? 'lampara' : 'dia';
async function juzga() {
  const l = llave(), d = dista(parche, PARED, l), mio = ++turno;
  if (d >= IGUAL) { ocupado = false; suena.mal(); const f = falla(parche, PARED, l), otra = bienCon && bienCon !== l; bienCon = '';
    if (!viejos && l === 'lampara') return aparecen();
    return frase(otra ? `${l === 'dia' ? 'De día' : 'Con la bombilla'} se vuelve a notar: queda ${f}.` : d < 6 ? `Casi. Un pelo ${f}.` : `Se nota: ha quedado ${f}.`); }
  ocupado = true; suena.bien(); if (bienCon && bienCon !== l) return acaba(); bienCon = l; await espera(500); frase('Ni rastro.'); await espera(2300); if (mio !== turno) return;
  if (viejos) { await alumbra(l === 'dia' ? 'lampara' : 'dia'); frase(luz === 'dia' ? 'Ya es de día. ¿Y ahora?' : 'Otra vez la bombilla. ¿Y ahora?'); await espera(1500); return juzga(); }
  await alumbra('noche'); frase('Se ha hecho de noche. Enciende la luz.'); $('#llave').classList.add('llama'); ocupado = false;
}
async function aparecen() {
  ocupado = true; frase('Ahí está otra vez.'); await espera(2600); frase('De día eran iguales. Quien pintó esta pared usó otros tubos.'); await espera(2600);
  viejos = true; tubos.forEach(b => { b.hidden = false; }); $('#tubos').classList.add('seis'); mesa.limpia(); marcaSuelta(); frase('Prueba con los suyos: que no se note ni de noche ni de día.'); ocupado = false;
}

// ── La luz ──
async function alumbra(l) {
  const ms = calma ? 0 : l === 'lampara' && luz === 'noche' ? 160 : 1500, lienzos = [pared.S, mesa.S]; if (ms) lienzos.forEach(s => s.funde(ms));
  luz = l; document.body.dataset.luz = l; for (const s of lienzos) { s.M = MATRIZ[llave()]; s.todo(); }
  pared.S.luz = l === 'lampara' ? [.12, -.75, .6] : [-.72, -.3, .62]; tine(); const b = $('#llave'); b.setAttribute('aria-pressed', l === 'lampara'); await espera(ms);
}
$('#llave').onclick = async () => {
  if (ocupado) return; suena.clic(); $('#llave').classList.remove('llama'); clearTimeout(secando);
  if (luz === 'noche') { ocupado = true; await alumbra('lampara'); await espera(900); return juzga(); }
  if (!viejos) { document.body.classList.toggle('encendida'); return; }   // de día la bombilla no cambia nada
  ocupado = true; const l = luz === 'dia' ? 'lampara' : 'dia'; await alumbra(l); ocupado = false; frase(l === 'dia' ? 'Así se ve de día.' : 'Así se ve con la bombilla.');
};

// ── Fin y vuelta a empezar ──
async function acaba() { fin = true; suena.final(); frase(''); await espera(700); $('#trabajo').style.minHeight = $('#trabajo').offsetHeight + 'px'; $('#util').hidden = true; $('#fin').hidden = false; $('#fin').className = 'gana'; }
$('#otra').onclick = async () => { $('#fin').hidden = true; $('#fin').className = ''; $('#util').hidden = false; $('#trabajo').style.minHeight = ''; fin = false; viejos = false; ocupado = false; bienCon = ''; parche = null; turno++; tubos.forEach((b, i) => { b.hidden = i >= deAhora; }); $('#tubos').classList.remove('seis'); document.body.classList.remove('encendida');
  mesa.limpia(); marcaSuelta(); if (luz !== 'dia') await alumbra('dia'); pared.S.funde(500); pared.salta(); frase(INICIO); };
const INICIO = 'Mezcla el color de la pared y tapa el desconchón.'; frase(INICIO); document.body.dataset.luz = 'dia'; tine(); marcaSuelta();

const mide = () => { pared.S.mide(); mesa.S.mide(); }; new ResizeObserver(mide).observe($('#pared')); new ResizeObserver(mide).observe($('#losa')); mide();
$('#sonido').onclick = ev => { const b = ev.currentTarget, si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', si); suena.activa(si); };
for (const n of ['pointerup', 'keydown']) addEventListener(n, suena.despierta, { once: true, capture: true });
// Con teclado: Enter sobre la losa remueve y sobre la pared pinta
for (const [s, f] of [['#losa', () => { if (!mesa.total) return; mesa.vetas = .08; const { W, H } = mesa.S; mesa.baja(W * .3, H / 2); for (let a = 0; a < 26; a++) mesa.mueve(W * .47 + Math.cos(a / 2) * W * .2, H / 2 + Math.sin(a / 2) * H * .28); mesa.sube(); }],
  ['#pared', () => { if (!mesa.total) return frase('Echa antes unas gotas en la losa.'); pared.pasado.fill(1); const q = mesa.color, v = mesa.vetas > .22; seca(q, v); }]]) $(s).addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); if (!ocupado && !fin) f(); } });
(function vuelta() { requestAnimationFrame(vuelta); pared.S.pinta(); mesa.S.pinta(); })();
