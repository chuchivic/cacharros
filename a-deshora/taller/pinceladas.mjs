/* Taller, segunda parte: convierte las horas calculadas por cuarto.c en pinceladas, las mismas para todas las horas.
   node taller/pinceladas.mjs ancha|alta CARPETA [salida]      CARPETA tiene los .ppm y .txt de cuarto.c   (necesita ImageMagick: convert)
   Se pinta como un cuadro: primero brocha gorda y luego trazo fino solo donde lo de debajo no se parece, mirando varias horas a la vez.
   Así hay trazo pequeño donde alguna vez hay un gato, aunque ahora no esté. Salen, en pintura/:
   FORMATO-trazos  de qué pincelada es cada punto (rojo·256 + verde)
   FORMATO-horas   el color de cada pincelada a cada hora: una fila de horas por pincelada, en COL columnas
   FORMATO-sitio   dónde empieza y dónde acaba cada una (dos puntos por pincelada: principio y final, en dos bytes por eje… ver abajo)
   FORMATO-oleo    el relieve de la pintura
   FORMATO.js      las horas, el reloj y dónde está cada cosa a cada hora */
import fs from'node:fs';import os from'node:os';import path from'node:path';import{execFileSync}from'node:child_process';
const AQUI=path.dirname(new URL(import.meta.url).pathname),modo=process.argv[2]||'ancha',DE=process.argv[3],SAL=process.argv[4]||AQUI+'/../pintura',COL=40;
const lim=(v,a,b)=>v<a?a:v>b?b:v,mez=(a,b,t)=>a+(b-a)*t,sua=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const azar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},r=azar(modo==='alta'?8:3);
const pic=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const ruido=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mez(mez(pic(i,j),pic(i+1,j),a),mez(pic(i,j+1),pic(i+1,j+1),a),b)*2-1};

const HORAS=fs.readdirSync(DE).filter(f=>f.endsWith('.ppm')).map(f=>f.slice(0,-4)).sort((a,b)=>a-b);
let W,H,n;const lee=h=>{const b=fs.readFileSync(`${DE}/${h}.ppm`),c=/^P6 (\d+) (\d+) 255\n/.exec(b.subarray(0,30).toString('latin1'));W=+c[1];H=+c[2];n=W*H;return b.subarray(c[0].length)};
/* las horas que guían el pincel: entre todas enseñan todas las cosas y las luces que más mandan */
const GUIA=[1.5,6.5,7.17,8.5,10.5,13,16,18.5,20,22].map(h=>HORAS.reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a)),G=GUIA.length;
const borra=(A,q)=>{/* tres canales, dos pasadas de media móvil */const B=new Float32Array(n*3);for(let y=0;y<H;y++)for(let c=0;c<3;c++){let s=0;const o=y*W*3+c;for(let i=-q;i<=q;i++)s+=A[o+lim(i,0,W-1)*3];for(let x=0;x<W;x++){B[o+x*3]=s/(2*q+1);s+=A[o+Math.min(W-1,x+q+1)*3]-A[o+Math.max(0,x-q)*3]}}
  const C=new Float32Array(n*3),S=new Float32Array(W*3);for(let i=-q;i<=q;i++){const o=lim(i,0,H-1)*W*3;for(let x=0;x<W*3;x++)S[x]+=B[o+x]}for(let y=0;y<H;y++){const a=Math.min(H-1,y+q+1)*W*3,b=Math.max(0,y-q)*W*3,o=y*W*3;for(let x=0;x<W*3;x++){C[o+x]=S[x]/(2*q+1);S[x]+=B[a+x]-B[b+x]}}return C};
const REF=GUIA.map(h=>borra(lee(h),1)),LIE=REF.map(()=>new Float32Array(n*3));
/* de día un salto de color se ve igual que de noche: a las horas oscuras se les da más peso */
const PESO=GUIA.map((h,g)=>{let s=0;for(let i=0;i<n*3;i+=97)s+=REF[g][i];return lim(118/(s/(n*3/97)),.9,2)});
/* hacia dónde va el pincel: a lo largo de los bordes; donde no hay, un vaivén suave */
const TX=new Float32Array(n),TY=new Float32Array(n),TC=new Float32Array(n);
{const xx=new Float32Array(n*3);REF.forEach((A,g)=>{for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;for(let c=0;c<3;c++){const a=(A[(i+1)*3+c]-A[(i-1)*3+c])*PESO[g],b=(A[(i+W)*3+c]-A[(i-W)*3+c])*PESO[g];xx[i*3]+=a*a;xx[i*3+1]+=a*b;xx[i*3+2]+=b*b}}});
  const T=borra(borra(xx,3),3);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let a=T[i*3],b=T[i*3+1],c=T[i*3+2];const t=ruido(x/300+3,y/300)*2.2+(y>H*.8?0:.9),k=90;/* vaivén */const dx=Math.cos(t),dy=Math.sin(t);a+=k*dy*dy;c+=k*dx*dx;b-=k*dx*dy;const an=.5*Math.atan2(2*b,a-c)+Math.PI/2;TX[i]=Math.cos(an);TY[i]=Math.sin(an);TC[i]=Math.sqrt(a+c)}}

/* en la mesa, el perchero y donde se pone el gato se mira más de cerca */
const CERCA=new Float32Array(n).fill(1);for(const h of HORAS)for(const l of fs.readFileSync(`${DE}/${h}.txt`,'utf8').trim().split('\n')){const[q,,,,x0,y0,x1,y1]=l.split(' ');if(q==='reloj')continue;const k=/taza|nota|plato/.test(q)?2.6:1.5;for(let y=Math.max(0,y0*H-4|0);y<Math.min(H,y1*H+4);y++)for(let x=Math.max(0,x0*W-4|0);x<Math.min(W,x1*W+4);x++)CERCA[y*W+x]=Math.max(k,CERCA[y*W+x])}
const ID=new Int32Array(n).fill(-1),REL=new Float32Array(n),TR=[];
const Td=new Float32Array(n),Te=new Float32Array(n),Tt=new Float32Array(n),Tq=new Int32Array(n).fill(-1),col=new Float32Array(G*3);
const lejos=(B,i,j)=>{let m=0;for(let g=0;g<G;g++){const A=B[g],d=(Math.abs(A[i*3]-A[j*3])+Math.abs(A[i*3+1]-A[j*3+1])+Math.abs(A[i*3+2]-A[j*3+2]))*PESO[g];if(d>m)m=d}return m/3};
const falla=i=>{let m=0;for(let g=0;g<G;g++){const A=REF[g],B=LIE[g],d=(Math.abs(A[i*3]-B[i*3])+Math.abs(A[i*3+1]-B[i*3+1])+Math.abs(A[i*3+2]-B[i*3+2]))*PESO[g];if(d>m)m=d}return m/3*CERCA[i]};
const trazo=(B,x,y,R,largo,tol)=>{const s0=(y|0)*W+(x|0),P=[[x,y]];
  for(const s of[1,-1]){let X=x,Y=y,ux=TX[s0]*s,uy=TY[s0]*s;const paso=Math.max(1,R*.35);for(let d=0;d<largo/2;d+=paso){X+=ux*paso;Y+=uy*paso;if(X<0||Y<0||X>=W||Y>=H)break;const i=(Y|0)*W+(X|0);if(lejos(B,s0,i)>tol)break;let a=TX[i],b=TY[i];if(a*ux+b*uy<0){a=-a;b=-b}ux=mez(ux,a,.4);uy=mez(uy,b,.4);const m=Math.hypot(ux,uy)||1;ux/=m;uy/=m;s>0?P.push([X,Y]):P.unshift([X,Y])}}
  const L=P.length,id=TR.length,T=[],sem=r()*1000,seco=.2+r()*.45,j=(r()-.5)*(R>8?.055:R>4?.040:.022);for(let g=0;g<G;g++)for(let c=0;c<3;c++)col[g*3+c]=B[g][s0*3+c];
  if(r()<.5)P.reverse();
  for(let i=0;i<L;i++){const[px,py]=P[i],A=P[Math.max(0,i-1)],C=P[Math.min(L-1,i+1)],m=Math.hypot(C[0]-A[0],C[1]-A[1])||1,nx=-(C[1]-A[1])/m,ny=(C[0]-A[0])/m,t=L>1?i/(L-1):.5,Q=R*(L>2?Math.min(1,.62+2*Math.min(t,1-t)):1);
    for(let Y=Math.max(0,Math.ceil(py-Q));Y<=Math.min(H-1,py+Q);Y++)for(let X=Math.max(0,Math.ceil(px-Q));X<=Math.min(W-1,px+Q);X++){const D=(X-px)**2+(Y-py)**2;if(D>Q*Q)continue;const p=Y*W+X;if(Tq[p]!==id){Tq[p]=id;T.push(p)}else if(D>=Td[p])continue;Td[p]=D;Te[p]=((X-px)*nx+(Y-py)*ny)/Q;Tt[p]=t}}
  if(!T.length)return;
  for(const p of T){const e=Te[p],t=Tt[p],cer=ruido(e*Math.max(1.6,R*.42)+sem,t*3+sem),fino=ruido(e*R*.9+sem*2,t*5);if(R>3&&t>.74&&cer*.5+.5<(t-.74)/.26*seco*1.4)continue;
    ID[p]=id;REL[p]=lim(.40+.24*cer+.13*fino+.28*sua(.70,.95,Math.abs(e))+.14*sua(.8,1,t),0,1);for(let g=0;g<G;g++){const A=LIE[g];for(let c=0;c<3;c++)A[p*3+c]=col[g*3+c]}}
  TR.push([P[0][0],P[0][1],P[L-1][0],P[L-1][1],j])};
const capa=(R,largo,paso,tol,umbral)=>{const B=R>3?REF.map(A=>borra(A,Math.max(1,R*.4|0))):REF,S=[];for(let y=0;y<H;y+=paso)for(let x=0;x<W;x+=paso){let bx=Math.min(W-1,x+r()*paso|0),by=Math.min(H-1,y+r()*paso|0);
    if(umbral){let s=0,k=0,m=0;for(let Y=y|0;Y<Math.min(H,y+paso);Y++)for(let X=x|0;X<Math.min(W,x+paso);X++){const e=falla(Y*W+X);s+=e;k++;if(e>m){m=e;bx=X;by=Y}}if(s/k<umbral*(R<1.5&&CERCA[(y|0)*W+(x|0)]===1?2:1))continue}S.push([bx,by])}
  for(let i=S.length-1;i>0;i--){const j=r()*(i+1)|0;[S[i],S[j]]=[S[j],S[i]]}for(const[x,y]of S)trazo(B,x,y,R*(.8+r()*.4),largo*(.6+r()*.7),tol);console.log(modo,'brocha',R,S.length)};
capa(17,120,15,40);capa(10,72,9,26,9);capa(6,46,6,24,10);capa(3.4,28,4,24,11);capa(2,15,3,24,13);capa(1.4,9,3,18,19);

/* ---- se quedan las que se ven, ordenadas por sitio, y su color es la media de lo que tapan ---- */
const VE=new Int32Array(TR.length);for(const i of ID)if(i>=0)VE[i]++;const mor=(x,y)=>{let m=0;for(let b=0;b<9;b++)m|=((x>>b&1)<<2*b)|((y>>b&1)<<2*b+1);return m};
const V=[...TR.keys()].filter(i=>VE[i]>0).sort((a,b)=>mor((TR[a][0]+TR[a][2])/2/W*511|0,(TR[a][1]+TR[a][3])/2/H*511|0)-mor((TR[b][0]+TR[b][2])/2/W*511|0,(TR[b][1]+TR[b][3])/2/H*511|0)),N=V.length;if(N>65535)throw N+' pinceladas: no caben en dos bytes';
const NU=new Int32Array(TR.length).fill(-1);V.forEach((v,i)=>NU[v]=i);for(let p=0;p<n;p++)ID[p]=NU[ID[p]];
const K=HORAS.length,TAB=new Uint8Array(N*K*3);HORAS.forEach((h,k)=>{const A=lee(h),S=new Float64Array(N*3);for(let p=0;p<n;p++){const i=ID[p]*3;S[i]+=A[p*3];S[i+1]+=A[p*3+1];S[i+2]+=A[p*3+2]}
  V.forEach((v,i)=>{const m=1/VE[v],a=S[i*3]*m,b=S[i*3+1]*m,c=S[i*3+2]*m,l=.3*a+.55*b+.15*c,j=1+TR[v][4];/* un poco más de color: la media lo apaga */for(const[q,x]of[a,b,c].entries())TAB[(i*K+k)*3+q]=lim(Math.round((l+(x-l)*1.07)*j/4)*4,0,255)/* de cuatro en cuatro: no se nota y pesa la mitad */})});

/* ---- a la carpeta ---- */
const TMP=fs.mkdtempSync(os.tmpdir()+'/pinceladas-'),sale=(nom,W,H,b,...o)=>{fs.writeFileSync(TMP+'/o.ppm',Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),b]));execFileSync('convert',[TMP+'/o.ppm',...o,`${SAL}/${modo}-${nom}.webp`]);console.log(nom,W,H,fs.statSync(`${SAL}/${modo}-${nom}.webp`).size>>10,'KB')};
const SIN=['-define','webp:lossless=true','-define','webp:method=6'];fs.mkdirSync(SAL,{recursive:true});
{const b=Buffer.alloc(n*3);for(let p=0;p<n;p++){b[p*3]=ID[p]>>8;b[p*3+1]=ID[p]&255}sale('trazos',W,H,b,...SIN)}
{const b=Buffer.alloc(n*3);for(let p=0;p<n;p++)b[p*3]=b[p*3+1]=b[p*3+2]=Math.round(REL[p]*255);sale('oleo',W,H,b,'-quality','72')}
{const al=Math.ceil(N/COL),b=Buffer.alloc(al*COL*K*3);for(let i=0;i<N;i++)for(let k=0;k<K;k++)for(let c=0;c<3;c++)b[((i/COL|0)*COL*K+(i%COL)*K+k)*3+c]=TAB[(i*K+k)*3+c];sale('horas',COL*K,al,b,...SIN)}
/* sitio: 256 columnas de dos puntos. Primer punto: x, y del principio y, en el azul, lo que falta de los dos (4 bits cada uno). Segundo: lo mismo del final */
{const al=Math.ceil(N/256),b=Buffer.alloc(al*512*3);V.forEach((v,i)=>{for(const e of[0,1]){const X=lim(Math.round(TR[v][e*2]/W*4095),0,4095),Y=lim(Math.round(TR[v][e*2+1]/H*4095),0,4095),o=((i>>8)*512+(i&255)*2+e)*3;b[o]=X>>4;b[o+1]=Y>>4;b[o+2]=(X&15)<<4|Y&15}});sale('sitio',512,al,b,...SIN)}
/* qué hay en cada sitio y a qué horas */
const CO=[];let reloj;HORAS.forEach((h,k)=>{for(const l of fs.readFileSync(`${DE}/${h}.txt`,'utf8').trim().split('\n')){const[q,,...m]=l.split(' '),[x,y,x0,y0,x1,y1]=m.map(Number);if(q==='reloj'){reloj??=[(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2].map(v=>+v.toFixed(4));continue}
  const a=CO.find(c=>c.q===q&&Math.hypot(c.x-x,c.y-y)<.04&&Math.abs(c.c[2]-c.c[0]-x1+x0)<.05&&Math.abs(c.c[3]-c.c[1]-y1+y0)<.05);if(a)a.h.push(k);else CO.push({q,x,y,c:[x0,y0,x1,y1],h:[k]})}});
fs.writeFileSync(`${SAL}/${modo}.js`,`/* lo escribe taller/pinceladas.mjs */\n(window.COCINA??={}).${modo}=${JSON.stringify({W,H,N,COL,horas:HORAS.map(Number),reloj,cosas:CO})};\n`);
fs.rmSync(TMP,{recursive:true});console.log(modo,N,'pinceladas de',TR.length,'; cosas:',CO.map(c=>c.q+' '+HORAS[c.h[0]]+'-'+HORAS[c.h.at(-1)]).join(', '));
if(process.env.VER)for(const h of process.env.VER.split(' ')){const k=HORAS.indexOf(h),b=Buffer.alloc(n*3);for(let p=0;p<n;p++)for(let c=0;c<3;c++)b[p*3+c]=lim(TAB[(ID[p]*K+k)*3+c]*(.9+.22*REL[p]),0,255);fs.writeFileSync(`${DE}/../p-${modo}-${h}.ppm`,Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),b]))}
