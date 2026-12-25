/* Taller: esculpe la pared de la cueva, la pinta a pinceladas y deja las texturas en ../roca/.
   node taller/pared.mjs bulto-ancha|bulto-alta|manos-ancha|manos-alta [salida]     (necesita ImageMagick: convert)
   1. La roca es un relieve: bultos, grietas y, entre ellos, el cuerpo de un bisonte. El bisonte solo está en la altura, nunca en el color:
      de frente no se puede ver.
   2. Encima van las pinceladas, de grandes a pequeñas, siguiendo la forma. Cada punto recuerda el centro de la suya: de ahí toma la luz (js/pared.js). */
import fs from'node:fs';import path from'node:path';import{execFileSync}from'node:child_process';
const AQUI=path.dirname(new URL(import.meta.url).pathname),modo=process.argv[2]||'bulto-ancha',SAL=process.argv[3]||AQUI+'/../roca';
/* bis: dónde cae el bisonte (x, y y tamaño, en puntos). Los mismos números están en js/pared.js */
const E={'bulto-ancha':{W:1600,H:1000,bis:[360,135,590],s:3},'bulto-alta':{W:1000,H:1800,bis:[140,600,480],s:8},
  /* la sala de las manos: aquí no hay bisonte, y la roca se calma en el centro, que es donde se apoyan. Más clara, para que se lea el ocre */
  'manos-ancha':{W:1600,H:1000,bis:[245,30,840],s:21,sin:true},'manos-alta':{W:1000,H:1800,bis:[-85,470,800],s:34,sin:true}}[modo],ancha=E.W>E.H,{W,H}=E;
const lim=(v,a,b)=>v<a?a:v>b?b:v,mez=(a,b,t)=>a+(b-a)*t,sua=(a,b,v)=>{v=lim((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const azar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pic=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+E.s*1013|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const ruido=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mez(mez(pic(i,j),pic(i+1,j),a),mez(pic(i,j+1),pic(i+1,j+1),a),b)*2-1};
const nube=(x,y,n=5)=>{let s=0,k=.5;for(let i=0;i<n;i++){s+=ruido(x,y)*k;x=x*2.03+17.1;y=y*2.03+9.2;k*=.5}return s};

/* ---- la roca, a media resolución; alturas en miles de puntos ---- */
const w=W/2,h=H/2,[bx,by,bk]=E.bis,N=w*h,Z=new Float32Array(N);
/* curva cerrada y suave por unos puntos */
const curva=P=>P.flatMap((_,i)=>{const n=P.length,[a,b,c,d]=[P[(i+n-1)%n],P[i],P[(i+1)%n],P[(i+2)%n]];return Array.from({length:8},(_,q)=>{const t=q/8;return[0,1].map(e=>.5*(2*b[e]+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t*t+(3*b[e]-a[e]-3*c[e]+d[e])*t**3))})});
const borra=(A,r)=>{for(let k=0;k<3;k++)for(const[n,m,p,q]of[[h,w,w,1],[w,h,1,w]]){const T=new Float32Array(m);for(let j=0;j<n;j++){let s=0;const o=j*p;for(let i=-r;i<=r;i++)s+=A[o+lim(i,0,m-1)*q];for(let i=0;i<m;i++){T[i]=s/(2*r+1);s+=A[o+Math.min(m-1,i+r+1)*q]-A[o+Math.max(0,i-r)*q]}for(let i=0;i<m;i++)A[o+i*q]=T[i]}}return A};
/* hincha una silueta como un cojín, sin escalón en el borde: un borde brusco se vería también de frente */
const hincha=(P,alto,blando=4)=>{const C=curva(P.map(([x,y])=>[(bx+x*bk)/2,(by+y*bk)/2])),M=new Uint8Array(N),A=new Float32Array(N);let x0=w,x1=0,y0=h,y1=0;for(const[x,y]of C){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  x0=Math.max(1,x0|0);y0=Math.max(1,y0|0);x1=Math.min(w-2,x1+1|0);y1=Math.min(h-2,y1+1|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let d=false;for(let i=0,j=C.length-1;i<C.length;j=i++)if((C[i][1]>y)!==(C[j][1]>y)&&x<(C[j][0]-C[i][0])*(y-C[i][1])/(C[j][1]-C[i][1])+C[i][0])d=!d;M[y*w+x]=d}
  for(let k=0;k<900;k++)for(let y=y0;y<=y1;y++)for(let x=x0+((y+k)&1);x<=x1;x+=2){const i=y*w+x;if(M[i])A[i]+=1.93*((A[i-1]+A[i+1]+A[i-w]+A[i+w]+1)/4-A[i])}
  let m=0;for(const v of A)m=Math.max(m,v);for(let i=0;i<N;i++)A[i]=Math.pow(Math.max(0,A[i])/m,.62)*alto*bk/1000;return borra(A,blando)};
const junta=(a,b,k=.012)=>{const t=lim(.5+.5*(a-b)/k,0,1);return mez(b,a,t)+k*t*(1-t)};
const CUERPO=[[.30,.30],[.38,.15],[.50,.06],[.63,.055],[.80,.15],[1.02,.225],[1.22,.225],[1.36,.30],[1.42,.44],[1.38,.58],[1.24,.65],[1.02,.66],[.80,.72],[.60,.745],[.42,.72],[.30,.62],[.24,.47]];
const CABEZA=[[.31,.25],[.20,.27],[.11,.36],[.055,.48],[.025,.585],[.055,.655],[.13,.655],[.175,.76],[.235,.79],[.285,.70],[.35,.58],[.38,.42]];
const PATAS=[[[.46,.66],[.64,.66],[.60,.80],[.575,.88],[.585,.965],[.505,.965],[.515,.86],[.485,.78]],[[.33,.62],[.47,.66],[.43,.80],[.40,.92],[.335,.93],[.355,.80]],
  [[1.16,.52],[1.40,.48],[1.36,.66],[1.30,.76],[1.325,.86],[1.33,.965],[1.25,.965],[1.245,.86],[1.215,.76],[1.16,.66]],[[1.02,.58],[1.17,.58],[1.13,.74],[1.095,.80],[1.11,.92],[1.045,.925],[1.035,.80]]];
const bis=E.sin?new Float32Array(N):hincha(CUERPO,.12);if(!E.sin){const c=hincha(CABEZA,.125,3),p=PATAS.map((q,i)=>hincha(q,i%2?.05:.075,3)),
  /* el hombro y la grupa, que son lo que más abulta */
  ho=hincha([[.40,.24],[.52,.11],[.66,.14],[.74,.34],[.68,.56],[.52,.64],[.40,.52]],.075,8),gr=hincha([[1.10,.32],[1.24,.27],[1.36,.36],[1.36,.52],[1.24,.60],[1.12,.50]],.055,8);
  for(let i=0;i<N;i++){let v=bis[i]+ho[i]*.8+gr[i]*.8;for(const q of p)v=Math.max(v,junta(v,q[i],.006));bis[i]=Math.max(junta(v,c[i]*1.12,.008),0)}}
{const r=azar(E.s*77),bultos=Array.from({length:ancha?15:20},()=>[r()*W,r()*H,60+r()*150,50+r()*90,r()*3.14,.03+r()*.05]);
  const grietas=[];for(let k=0;k<(ancha?9:12);k++){let x=r()*W,y=r()*H,a=r()*6.28;const g=[];for(let i=0;i<60+r()*90;i++){g.push([x/2,y/2]);a+=(r()-.5)*.7;x+=Math.cos(a)*7;y+=Math.sin(a)*7}grietas.push(g)}
  const G=new Float32Array(N);for(const g of grietas)g.forEach(([x,y],n)=>{const R=1.1+1.5*Math.sin(n/g.length*3.14);for(let j=y-4|0;j<y+5;j++)for(let i=x-4|0;i<x+5;i++)if(i>=0&&j>=0&&i<w&&j<h)G[j*w+i]=Math.max(G[j*w+i],1-Math.hypot(i-x,j-y)/(R+1))});
  borra(G,1);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,X=x*2/1000,Y=y*2/1000,ax=X+.05*nube(X*3+4,Y*3,3),ay=Y+.05*nube(X*3,Y*3+8,3);
    /* cerca del bisonte la roca se calma un poco, para que mande su forma */
    const cx=(x*2-bx)/bk-.74,cy=(y*2-by)/bk-.5,lejos=sua(.62,1.1,Math.hypot(cx*.72,cy*1.05));
    let v=.10*nube(ax*2.1,ay*2.1,3)*mez(.2,1,lejos)+.030*nube(ax*8,ay*8,3)*mez(.3,1,lejos);
    for(const[u,t,p,q,g,al]of bultos){const c=Math.cos(g),s=Math.sin(g),e=ax*1000-u,f=ay*1000-t,d=Math.max(0,Math.hypot((e*c+f*s)/p,(f*c-e*s)/q)+.35*nube(ax*6+u,ay*6,3));if(d<1)v+=al*1.3*Math.pow(1-d*d,1.25)*lejos}
    Z[i]=v+bis[i]-.02*G[i]*mez(.35,1,lejos)}}
borra(Z,1);let zm=1e9,zM=-1e9;for(const v of Z){zm=Math.min(zm,v);zM=Math.max(zM,v)}for(let i=0;i<N;i++)Z[i]-=zm;const ALTO=.5;
const alt=(x,y)=>{x=lim(x/2,0,w-1.001);y=lim(y/2,0,h-1.001);const i=x|0,j=y|0,u=x-i,v=y-j,n=j*w+i;return mez(mez(Z[n],Z[n+1],u),mez(Z[n+w],Z[n+w+1],u),v)*1000};
const cuesta=(x,y,e=5)=>[(alt(x+e,y)-alt(x-e,y))/(2*e),(alt(x,y+e)-alt(x,y-e))/(2*e)];

/* ---- las pinceladas ---- */
const n=W*H,COL=new Float32Array(n*3),REL=new Float32Array(n),CX=new Int16Array(n),CY=new Int16Array(n),r=azar(E.s);
/* caliza: crema, ocre, gris y algún velo rojizo. No depende del bisonte */
const roca=(x,y)=>{const X=x/1000,Y=y/1000,a=nube(X*2.6+3,Y*2.6,4),b=nube(X*4+20,Y*1.6+5,4),c=nube(X*1.7+40,Y*2.4,4),q=[.60,.50,.385].map((v,i)=>v+a*[.16,.17,.17][i]);
  const o=sua(.05,.45,b)*.75,g=sua(.08,.4,c)*.7;return q.map((v,i)=>{const z=mez(mez(v,[.60,.38,.20][i],o),[.47,.46,.43][i],g);return E.sin?mez(z,[.76,.69,.57][i],.62):z})};
const VT=new Float32Array(n).fill(-1);let total=0;
/* apuntes de la pincelada en curso: a qué distancia del centro cae cada punto, en qué lado y en qué tramo */
const Td=new Float32Array(n),Te=new Float32Array(n),Tt=new Float32Array(n),Tq=new Int32Array(n);
const trazo=(x,y,R,largo,k)=>{const g0=cuesta(x,y),P=[[x,y]];
  const rumbo=(x,y,a0)=>{const g=cuesta(x,y,8),m=Math.hypot(...g),t=nube(x/420+9,y/420,2)*3.2+.5;let ux=Math.cos(t)*.26,uy=Math.sin(t)*.26;const s=ux*-g[1]+uy*g[0]<0?-1:1;ux+=-g[1]*s;uy+=g[0]*s;let a=Math.atan2(uy,ux);if(a0!=null&&Math.cos(a-a0)<0)a+=Math.PI;return a};
  const a0=rumbo(x,y);for(const s of[0,Math.PI]){let X=x,Y=y,a=a0+s;for(let d=0;d<largo/2;d+=3){X+=Math.cos(a)*3;Y+=Math.sin(a)*3;const g=cuesta(X,Y);if(Math.hypot(g[0]-g0[0],g[1]-g0[1])>k)break;const b=rumbo(X,Y,a);a+=Math.atan2(Math.sin(b-a),Math.cos(b-a))*.25;s?P.unshift([X,Y]):P.push([X,Y])}}
  const L=P.length;if(L<3)return;total++;const c=roca(x,y),j=(r()-.5)*.11,tj=(r()-.5)*.035,sem=r()*1000,seco=.25+r()*.5,mx=P[L>>1][0]|0,my=P[L>>1][1]|0,T=[];
  for(let i=0;i<L;i++){const[px,py]=P[i],A=P[Math.max(0,i-1)],B=P[Math.min(L-1,i+1)],m=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/m,ny=(B[0]-A[0])/m,t=i/(L-1),Q=R*Math.min(1,.55+2.4*Math.min(t,1-t));
    for(let Y=Math.max(0,py-Q|0);Y<=Math.min(H-1,py+Q);Y++)for(let X=Math.max(0,px-Q|0);X<=Math.min(W-1,px+Q);X++){const D=(X-px)**2+(Y-py)**2;if(D>Q*Q)continue;const p=Y*W+X;if(Tq[p]!==total){Tq[p]=total;T.push(p)}else if(D>=Td[p])continue;Td[p]=D;Te[p]=((X-px)*nx+(Y-py)*ny)/Q;Tt[p]=t}}
  for(const p of T){const e=Te[p],t=Tt[p],cer=ruido(e*R*.42+sem,t*3+sem),fino=ruido(e*R*.9+sem*2,t*5);if(t>.68&&cer*.5+.5<(t-.68)/.32*seco*1.5)continue;
    const luz=j+cer*.035+fino*.02;for(let b=0;b<3;b++)COL[p*3+b]=lim(c[b]+luz+tj*(1-b),.03,.97);
    REL[p]=lim(.36+.26*cer+.14*fino+.30*sua(.72,.95,Math.abs(e))+.18*sua(.8,1,t),0,1);CX[p]=lim(mx-p%W,-127,127);CY[p]=lim(my-(p/W|0),-127,127);VT[p]=1}};
const capa=(paso,R,largo,k,si)=>{const S=[];for(let y=0;y<H+paso;y+=paso)for(let x=0;x<W+paso;x+=paso)S.push([x+(r()-.5)*paso*1.3,y+(r()-.5)*paso*1.3]);for(let i=S.length-1;i>0;i--){const j=r()*(i+1)|0;[S[i],S[j]]=[S[j],S[i]]}
  for(const[x,y]of S){const X=lim(x,2,W-3),Y=lim(y,2,H-3);if(!si||si(X,Y))trazo(X,Y,R*(.75+r()*.5),largo*(.6+r()*.7),k)}};
const dobla=(x,y,e)=>{const a=cuesta(x-e,y),b=cuesta(x+e,y),c=cuesta(x,y-e),d=cuesta(x,y+e);return Math.hypot(b[0]-a[0],d[1]-c[1],b[1]-a[1])};
capa(19,23,150,9);capa(16,15,110,.42);capa(11,9,70,.32,(x,y)=>dobla(x,y,9)>.22+r()*.35);capa(7,5.5,42,.34,(x,y)=>dobla(x,y,6)>.45+r()*.4);

/* ---- a la carpeta ---- */
const TMP=fs.mkdtempSync('/tmp/pared-'),sale=(nom,W,H,f,...o)=>{const b=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++){const v=f(i);b[i*3]=v[0];b[i*3+1]=v[1];b[i*3+2]=v[2]}fs.writeFileSync(TMP+'/o.ppm',Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),b]));execFileSync('convert',[TMP+'/o.ppm',...o,`${SAL}/${modo}-${nom}.webp`])};
const SIN=['-define','webp:lossless=true','-define','webp:exact=true'];fs.mkdirSync(SAL,{recursive:true});
sale('color',W,H,i=>[0,1,2].map(b=>Math.round(COL[i*3+b]*255)),'-quality','80');
sale('oleo',W,H,i=>Array(3).fill(Math.round(REL[i]*255)),'-quality','80');
sale('trazo',W,H,i=>[CX[i]+128,CY[i]+128,0],...SIN);
sale('altura',w,h,i=>{const v=Math.round(lim(Z[i]/ALTO,0,1)*65535);return[v>>8,v&255,0]},...SIN);
fs.rmSync(TMP,{recursive:true});console.log(modo,total,'pinceladas; altura',(zM-zm).toFixed(3),'; sin pintar',VT.reduce((s,v)=>s+(v<0),0));
