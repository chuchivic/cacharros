/* Las manos de la pared: su forma, su relieve y el ocre que se sopla alrededor. Medidas en manos: 1 es del dedo corazón a la muñeca,
   con el cero en mitad de la palma y los dedos hacia arriba. */
'use strict';
const Mano=(()=>{
/* cada dedo es una fila de círculos [x, y, radio]; la palma, cuatro huesos que van a la muñeca, y el brazo se pierde hacia abajo */
const HUESOS=[[[-.115,.02,.058],[-.165,-.13,.046],[-.200,-.245,.043],[-.232,-.360,.033]],[[-.030,-.02,.058],[-.050,-.19,.048],[-.060,-.32,.045],[-.068,-.455,.034]],[[.060,.0,.056],[.092,-.155,.046],[.116,-.27,.042],[.138,-.385,.032]],[[.138,.07,.052],[.202,-.045,.040],[.246,-.125,.037],[.288,-.205,.029]],
  [[-.085,.30,.085],[-.190,.18,.064],[-.285,.080,.050],[-.352,-.010,.037]],[[-.115,.02,.062],[-.085,.22,.095],[-.045,.42,.092]],[[-.030,-.01,.062],[-.015,.20,.100],[.0,.42,.092]],[[.060,.01,.062],[.060,.20,.098],[.03,.42,.092]],[[.135,.08,.056],[.115,.24,.088],[.055,.42,.088]],[[.0,.42,.120],[.0,.62,.112],[.004,.95,.140],[.01,1.4,.175]]];
const puntos=HUESOS.map(H=>{const P=[];for(let i=0;i<H.length-1;i++){const[a,b]=[H[i],H[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.012);for(let j=0;j<n;j++){const t=j/n;P.push([mez(a[0],b[0],t),mez(a[1],b[1],t),mez(a[2],b[2],t)])}}P.push(H.at(-1));return P});
const forma=(c,f=1,mas=0,hasta=9)=>{c.beginPath();for(const P of puntos)for(const[x,y,r]of P)if(y<hasta){const R=r*f+mas;c.moveTo(x+R,y);c.arc(x,y,R,0,6.2832)}c.fill()};
/* rojo, la altura; verde, la silueta. Va de x -.5 a .5 y de y -.6 a 1.4 */
let rel=null;const relieve=()=>{if(rel)return rel;const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,512,1024);x.setTransform(512,0,0,512,256,307);x.globalCompositeOperation='lighten';
  for(let i=0;i<16;i++){const v=i/16,f=Math.sqrt(1-v*v);for(const P of puntos)for(const[a,b,r]of P){x.fillStyle=`rgb(${Math.round(Math.min(1,(v*.93+.07)*r*7.2)*255)},${i?0:255},0)`;x.beginPath();x.arc(a,b,r*f,0,6.2832);x.fill()}}return rel=c};
const azar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* borla de polvo, para no hacer un degradado cada vez */
const borla={};const polvo=k=>borla[k]||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,k);g.addColorStop(.45,k+'88');g.addColorStop(1,k+'00');x.fillStyle=g;x.fillRect(0,0,64,64);return c})();
/* El velo de una mano: el ocre que le ha caído alrededor. Cada soplido son unas borlas y unas gotas, siempre las mismas para la misma semilla,
   así que para guardarla bastan la semilla y dónde se sopló. */
const LADO=2.3;
class Velo{
  constructor(k,s,negra){this.k=k;this.n=Math.ceil(k*LADO);this.c=document.createElement('canvas');this.c.width=this.c.height=this.n;this.x=this.c.getContext('2d');this.r=azar(s);this.tinta=negra?'#0000ff':'#00ff00';this.base()}
  base(){this.x.setTransform(this.k,0,0,this.k,this.n/2,this.n/2)}
  sopla(X,Y){const{x,r}=this,g=()=>(r()+r()+r()-1.5)*.8;for(let i=0;i<3;i++){const R=.10+r()*.13;x.globalAlpha=.13+.13*r();x.drawImage(polvo(this.tinta),X*.97+g()*.17-R,Y*.97+g()*.17-R,R*2,R*2)}
    /* y un poco más pegado al borde, que es lo que dibuja los dedos, aunque se sople desde lejos */
    const cerca=1/Math.max(1,Math.hypot(X/.42,(Y+.06)/.52));for(let i=0;i<2;i++){const R=.05+r()*.06,f=(.58+r()*.37)*cerca;x.globalAlpha=.22;x.drawImage(polvo(this.tinta),X*f+g()*.10-R,Y*f+g()*.10-R,R*2,R*2)}
    x.fillStyle=this.tinta;for(let i=0;i<15;i++){const R=.0022+r()*r()*.0085;x.globalAlpha=.35+.5*r();x.beginPath();x.arc(X+g()*.34,Y+g()*.34,R,0,6.2832);x.fill()}}
  /* la mano tapa: donde está, no cae nada */
  tapa(){const x=this.x;x.globalCompositeOperation='destination-out';x.globalAlpha=.55;forma(x,1,.004);x.globalAlpha=1;forma(x,1,-.004);x.globalCompositeOperation='source-over'}
  /* h: x, y en puntos del lienzo de la pared, giro y lado */
  pon(c,x,y,a,l,f=1){c.save();c.globalAlpha=f;c.globalCompositeOperation='lighter';c.translate(x,y);c.rotate(a);c.scale(l,1);c.drawImage(this.c,-this.n/2,-this.n/2);c.restore()}
}
/* soplar todo alrededor: la vuelta a la mano, por el borde */
const vuelta=a=>[.40*Math.cos(a)-.03,.50*Math.sin(a)-.06];
return{relieve,Velo,vuelta,azar}})();
