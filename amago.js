/* El amago: lo que se puede arrastrar cede un poco dos veces, para, y al rato repite. Es la pista, sin flechas ni carteles.
   Amago(elemento, pon, {de, puede}). pon(g) mueve la cosa: g va de 0 a 1 y siempre acaba en 0. Cada experiencia pone ahí su gesto.
   de: lo que, al tocarse, dice que ya se ha entendido (si falta, el elemento). puede: si ahora tiene sentido amagar.
   Espera a que lleve un rato a la vista sin que nadie toque, lo hace tres veces como mucho y, en cuanto se usa, no vuelve.
   La contraventana de Blanco lleva el suyo, con el mismo compás, en ventana.js. */
window.Amago=(()=>{
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches,ESPERA=3500;
const onda=t=>t<600?Math.sin(Math.PI*t/600):t<1e3?.5*Math.sin(Math.PI*(t-600)/400):0;
return(el,pon,{de=[el],puede=()=>true}={})=>{if(calma)return;
 let T=0,pid=0,veces=0,ve=false,dedo=null;const oye=new AbortController,op={capture:true,passive:true,signal:oye.signal};
 const corta=()=>{clearTimeout(T);if(pid){cancelAnimationFrame(pid);pid=0;pon(0)}};
 const espera=()=>{clearTimeout(T);if(ve&&!pid&&dedo==null&&veces<3)T=setTimeout(amaga,ESPERA)};
 const amaga=()=>{if(!puede())return espera();veces++;let t0;pid=requestAnimationFrame(function f(t){t0??=t;if(t-t0<1e3){pon(onda(t-t0));pid=requestAnimationFrame(f)}else{pid=0;pon(0);espera()}})};
 const o=new IntersectionObserver(e=>{ve=e.at(-1).isIntersecting;if(ve)espera();else{corta();veces=0}},{threshold:.5});o.observe(el);
 const fin=()=>{corta();o.disconnect();oye.abort()};
 for(const d of de){d.addEventListener('pointerdown',e=>{corta();dedo=e.pointerId},op);d.addEventListener('keydown',e=>{if(e.key!=='Tab'&&e.key!=='Shift')fin()},op);for(const n of['input','click'])d.addEventListener(n,fin,op)}
 /* si el dedo solo bajaba la página, el navegador cancela el gesto y no cuenta */
 addEventListener('pointerup',e=>{if(e.pointerId===dedo)fin()},op);addEventListener('pointercancel',e=>{if(e.pointerId===dedo){dedo=null;espera()}},op);
 addEventListener('scroll',espera,op)}})();
