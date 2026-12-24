/* Lo que comparten el telar (caso.js) y el estudio (color.js): la hebra, las telas y el gesto de tirar. */
{
const $=s=>document.querySelector(s),{PIG,mezcla,css,lab,azar,lim,mez}=Pintura;
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches,suave=t=>t*t*(3-2*t);

/* El tubo naranja es un cadmio oscuro, algo rojizo: con ultramar da un gris más limpio que el cadmio claro. */
PIG.naranja=mezcla({naranja:.75,bermellon:.25});
/* El gris de toda la página: lana y pintura salen de esta mezcla. */
const GRIS=mezcla({naranja:.37,ultramar:.63,blanco:1.3}),GRISCSS=css(GRIS),GL=lab(GRIS);
const NEUTRO=mezcla({blanco:9,negro:.2,sombra:.1}),NEUTROCSS='#d6d6d4';

/* ---- lana ---- */
/* pts: puntos seguidos; g: grosor; des: cuánto se ha deslizado. El color base nunca cambia. */
function hebra(c,pts,g,des=0){
  c.save();c.lineJoin='round';c.lineCap='butt';c.strokeStyle=GRISCSS;c.lineWidth=g;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
  const paso=g*.42;let resto=((des%(paso*2))+paso*2)%(paso*2),n=0;c.lineCap='round';
  for(let i=1;i<pts.length;i++){const[ax,ay]=pts[i-1],[bx,by]=pts[i],l=Math.hypot(bx-ax,by-ay);if(!l)continue;const tx=(bx-ax)/l,ty=(by-ay)/l;
    for(;resto<l;resto+=paso,n++){const x=ax+tx*resto,y=ay+ty*resto,k=g*.47,q=(u,v)=>[x+tx*u-ty*v,y+ty*u+tx*v];
      for(const[d,col,w]of[[0,'rgba(0,0,0,.17)',.09],[g*.16,'rgba(255,255,255,.15)',.1]]){c.strokeStyle=col;c.lineWidth=g*w;c.beginPath();c.moveTo(...q(d-g*.42,-k));c.bezierCurveTo(...q(d-g*.1,-k*.7),...q(d+g*.1,k*.7),...q(d+g*.42,k));c.stroke()}
      c.strokeStyle=GRISCSS;c.globalAlpha=.6;c.lineWidth=Math.max(.5,g*.018);for(let m=0;m<6;m++){const s=m&1?1:-1,j=(n*7+m*5)%11/11,u0=(m/6-.5)*paso;c.beginPath();c.moveTo(...q(u0,s*k));c.quadraticCurveTo(...q(u0+g*.12*j,s*g*.56),...q(u0+g*(.1+.22*j),s*g*(.53+.1*j)));c.stroke()}c.globalAlpha=1}
    resto-=l}
  c.restore()}
const curva=(a,b,c,d,n=40)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k])});
function ajusta(cv){const d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return[c,w,h]}
function anima(de,a,ms,f,fin){if(calma){f(a);fin&&fin();return()=>{}}let t0,vivo=true;requestAnimationFrame(function p(t){if(!vivo)return;t0??=t;const u=lim((t-t0)/ms,0,1);f(mez(de,a,suave(u)));u<1?requestAnimationFrame(p):fin&&fin()});return()=>{vivo=false}}

const tejido=(q,s)=>{const p=document.createElement('canvas');p.width=p.height=96;const c=p.getContext('2d'),r=azar(s);c.fillStyle=css(q);c.fillRect(0,0,96,96);
  for(let y=0;y<96;y+=3)for(let x=0;x<96;x+=3){const e=((x+y)/3)&1;c.fillStyle=e?`rgba(255,255,255,${.03+r()*.06})`:`rgba(0,0,0,${.04+r()*.08})`;c.fillRect(x,y,3,3)}return p};
const alVer=(el,f)=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:'500px'});o.observe(el)};
window.Taller={GRIS,GRISCSS,GL,NEUTRO,NEUTROCSS,hebra,curva,ajusta,anima,tejido,alVer,calma,$};
}
