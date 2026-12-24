/* Taller: la hoja de la contraventana, con las mismas pinceladas de noche y de día. node taller/hoja.mjs */
import fs from 'node:fs';import vm from 'node:vm';import{execFileSync}from'node:child_process';import path from'node:path';
const A=path.dirname(new URL(import.meta.url).pathname);globalThis.window=globalThis;vm.runInThisContext(fs.readFileSync(A+'/../pintura.js','utf8'));
const{Superficie,Pincel,mezcla,azar}=Pintura,W=640,H=800,r=azar(8),J=a=>(r()-.5)*2*a,cv={getContext:()=>null,addEventListener(){}};cv.getContext=t=>t==='2d'?{}:null;
const N=new Superficie(cv,W,H,{fondo:mezcla({sombra:5,negro:4})}),D=new Superficie(cv,W,H,{fondo:mezcla({viridiana:2,cobalto:2,blanco:5})}),p=new Pincel;
const pon=(n,d,R,l,c)=>{for(const[S,o]of[[N,n],[D,d]]){p.moja(mezcla(o),l,0);p.baja(S,...c[0],.6,R);for(const q of c.slice(1))p.mueve(...q,.7);p.sube()}};
const T=4,a=W/T;
for(let k=0;k<3;k++)for(let t=0;t<T;t++)for(let i=0;i<22;i++){const R=17-k*4,x=t*a+R+4+r()*(a-2*R-8),y=r()*H,l=120+r()*220,v=r();
  pon({sombra:4,negro:1.5+v*3,viridiana:.8+v,ocre:(1-v)*.8},{viridiana:1.5+v,cobalto:1.6+J(1),blanco:3.2+(1-v)*3,laca:r()<.3?.5:.05,amarillo:r()<.25?.5:0},R,.8,[0,.25,.5,.75,1].map(q=>[x+J(1.5),Math.min(H-5,Math.max(5,y+l*(q-.5)))]))}
/* juntas, travesaños y herrajes */
for(let t=1;t<T;t++)for(let i=0;i<5;i++)pon({negro:5,sombra:1},{ultramar:3,laca:1,viridiana:1,blanco:.8},4,.8,[0,.5,1].map(q=>[t*a+J(1),i*165+q*175]));
for(const y of[120,H-120]){for(let i=0;i<14;i++){const x=r()*W;pon({sombra:4,ocre:.8,negro:1.5},{viridiana:1.2,cobalto:1.2,blanco:4.6,laca:.1},15,.95,[0,.5,1].map(q=>[Math.min(W-14,Math.max(14,x+(q-.5)*260)),y+J(22)]))}
  pon({negro:6},{ultramar:3,laca:1.2,blanco:.5},5,.9,[[4,y+42],[W/2,y+44],[W-4,y+42]]);pon({ocre:2,sombra:3,blanco:.3},{blanco:9,cobalto:.5,viridiana:.2},5,1.1,[[4,y-37],[W/2,y-39],[W-4,y-37]])}
/* tirador */
for(let i=0;i<4;i++)pon({negro:4,sombra:2},{ultramar:3,laca:1.4,blanco:1},9-i,1,[[W-72,H/2-58],[W-46,H/2-30],[W-44,H/2+30],[W-72,H/2+58]]);
pon({ocre:4,blanco:2,bermellon:.3},{blanco:9,amarillo:.5},4,1.3,[[W-66,H/2-48],[W-51,H/2-26],[W-50,H/2+6]]);
for(const S of[N,D])S.colorea(0,0,W,H);
const sal=(f,b,c,q)=>{fs.writeFileSync('/tmp/hoja.pnm',Buffer.concat([Buffer.from(`P${c===3?6:5}\n${W} ${H}\n255\n`),b]));execFileSync('convert',['/tmp/hoja.pnm','-quality',q,A+'/../escena/'+f])};
for(const[n,S]of[['noche',N],['dia',D]]){const b=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++)for(let k=0;k<3;k++)b[i*3+k]=S.rgb[i*4+k];sal('hoja-'+n+'.webp',b,3,'86')}
sal('hoja-relieve.webp',Buffer.from(Uint8Array.from(D.h,v=>Math.min(1,v/1.4)*255)),1,'84');
