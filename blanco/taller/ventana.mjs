/* Taller: pinta la escena de «Abrir la ventana» con pintura.js y deja las texturas en ../escena/.
   node taller/ventana.mjs ancha|alta [salida]     (necesita ImageMagick: convert)
   1. Un trazador de rayos sencillo calcula las luces de la escena, de noche (vela) y de día (sol por la ventana).
   2. El pincel la pinta dos veces con las mismas pinceladas. De noche hay negro y tierra en la paleta; de día, ninguno. */
import fs from 'node:fs';import vm from 'node:vm';import{execFileSync}from'node:child_process';import path from'node:path';
const AQUI=path.dirname(new URL(import.meta.url).pathname);
globalThis.window=globalThis;vm.runInThisContext(fs.readFileSync(AQUI+'/../pintura.js','utf8'));
const{Superficie,Pincel,mezcla,lineal,azar,lim,mez}=Pintura;
const modo=process.argv[2]||'ancha',SAL=process.argv[3]||AQUI+'/../escena';
const E={ancha:{W:1600,H:1000,cam:[-.25,2.05,7.4],mira:[-.42,1.12,0],f:1.62,v:[-2.85,-1.0,.62,2.95],luz:[-4.3,.05,.42,2.75],s:[-1.95,1.12,-1],jarra:[1.28,1.0],limon:[.28,1.5],esc:1},
  alta:{W:960,H:1700,cam:[.05,2.7,8.6],mira:[-.02,1.42,0],f:1.55,v:[-1.25,.5,1.66,3.85],luz:[-2.5,.42,.5,4.0],s:[-.62,1.75,-1],jarra:[.62,1.12],limon:[-.38,1.62],esc:1.12}}[modo];
const{W,H}=E,[vx0,vx1,vy0,vy1]=E.v,[sx0,sx1,sy0,sy1]=E.luz; /* luz: el hueco por el que entra el sol, algo mayor que el pintado */

/* ---- escena ---- */
const v3={s:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],d:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],n:a=>{const l=Math.hypot(...a);return[a[0]/l,a[1]/l,a[2]/l]},m:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],a:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],x:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
const K=E.esc,LA=.40*K,lg=[Math.cos(.5),Math.sin(.5)],LM=[E.limon[0],.735*LA+.012,E.limon[1]],JP=[E.jarra[0],.0,E.jarra[1]];
const rl=u=>Math.max(Math.abs(u)<1?.735*Math.pow(1-u*u,.56):0,u>.8&&u<1.17?.17*Math.sqrt(Math.max(0,1-((u-.95)/.22)**2)):0,u<-.86&&u>-1.07?.12*Math.sqrt(Math.max(0,1-((u+.96)/.11)**2)):0);
const PJ=[[-.05,.2],[0,.25],[.12,.36],[.38,.47],[.66,.42],[.9,.26],[1.06,.215],[1.2,.25],[1.27,.29],[1.4,.29]];
const rj=y=>{y=lim(y,0,1.3);let i=1;while(i<PJ.length-3&&PJ[i+1][0]<y)i++;const[a,b,c,d]=[PJ[i-1],PJ[i],PJ[i+1],PJ[i+2]],t=lim((y-b[0])/(c[0]-b[0]),0,1);return.5*(2*b[1]+(c[1]-a[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t*t+(3*b[1]-a[1]-3*c[1]+d[1])*t**3)};
const FZ=2.42,cresta=(x,c,w)=>{const t=(x-c)/w;return Math.exp(-t*t)};
const pliegues=(x,y,z)=>y>-.05?1.7*(.034*cresta(x*.8+z*.6,1.98,.10)+.03*cresta(x*.92-z*.35,-1.05,.12)+.028*cresta(x*.5+z*.86,.92,.08)+.024*cresta(x*.98-z*.2,-2.2,.14)+.026*cresta(x*.9-z*.45,.95,.1)+.008*Math.sin(x*5+z*3))
  :.05*Math.sin(x*4.6+.9*Math.sin(x*1.7)+y*.5)+.03*Math.sin(x*9.7+1.3)*Math.min(1,-y);
const dPano=p=>{const dy=p[1]+.03-(p[2]<FZ?pliegues(p[0],0,p[2]):0),dz=p[2]-FZ-(p[1]<0?pliegues(p[0],p[1]-.06,p[2]):0),a=dy+.09,b=dz+.09;return(Math.min(Math.max(a,b),0)+Math.hypot(Math.max(a,0),Math.max(b,0))-.09)*.8};
const dLimon=p=>{const q=v3.s(p,LM),u=(q[0]*lg[0]+q[2]*lg[1])/LA,w=(-q[0]*lg[1]+q[2]*lg[0])/LA,r=Math.hypot(w,q[1]/LA);const e=Math.max(Math.abs(u)-1.17,0);return Math.max((r-rl(lim(u,-1.06,1.16)))*.55,e)*LA};
const dJarra=p=>{const x=(p[0]-JP[0])/K,y=p[1]/K,z=(p[2]-JP[2])/K,r=Math.hypot(x,z);let d=Math.max((r-rj(y))*.75,y-1.27);d=Math.max(d,-Math.max((r-rj(y)+.04),1.02-y));
  const hx=x*.94+z*.34,hz=-x*.34+z*.94,q=Math.hypot(hx-.40,(y-.83)*.82)-.255,h=Math.max(Math.hypot(q,hz)-.048,.0-(hx-.26));return Math.min(d,h*.9)*K};
const mapa=p=>{const a=dPano(p),b=dLimon(p),c=dJarra(p),w=p[2];let d=a,id=1;if(b<d){d=b;id=2}if(c<d){d=c;id=3}if(w<d){d=w;id=0}return[d,id]};
const marcha=(o,d,max,sin)=>{let t=sin?.03:3;for(let i=0;i<150;i++){const p=[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],m=sin?[Math.min(dPano(p),dLimon(p),dJarra(p)),0]:mapa(p);if(m[0]<.0012)return[t,m[1],p];t+=m[0];if(t>max)break}return null};
const normal=(p,id)=>{const f=[()=>0,dPano,dLimon,dJarra][id];if(!id)return[0,0,1];const e=.004,g=[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return f(a)-f(b)});return v3.n(g)};
const oc=(p,n)=>{let s=0,k=1;for(let i=1;i<6;i++){const r=.07*i,d=mapa(v3.a(p,v3.m(n,r)))[0];s+=(r-d)*k;k*=.72}return lim(1-1.5*s,0,1)};
const SOL=v3.n(E.s),VELA=[2.3,1.75,4.3];

/* lo que se ve fuera: cielo, mar, arena y una rama */
const fuera=(x,y)=>{const u=(x-vx0)/(vx1-vx0),v=(y-vy0)/(vy1-vy0),h=.47,r=azar((x*15|0)*31+(y*42|0)*7)();
  if(v>h){const t=(v-h)/(1-h),n=[[.18,.40,.20,.09],[.34,.46,.17,.12],[.50,.40,.22,.08],[.80,.72,.20,.09],[.94,.76,.16,.11],[.66,.17,.26,.04]].reduce((a,c)=>Math.max(a,1-Math.hypot((u-c[0])/c[2],(t-c[1])/c[3])),0);if(n>0)return t<.36+.05*Math.sin(u*20)&&t>.2?[.80,.80,.90]:n>.12?[.98,.95,.91]:[.88,.88,.93];return [mez(.80,.36,t),mez(.87,.60,t),mez(.90,.90,t)]}
  if(v>.17){const t=(h-v)/(h-.17);if(r>.9-.22*t)return[.94,.96,.93];return r<.25?[.16,.42,.70]:[mez(.12,.22,t),mez(.36,.62,t),mez(.66,.68,t)]}
  return r>.5?[.95,.85,.66]:[.88,.75,.62]};
const mul=(a,b)=>[a[0]*b[0],a[1]*b[1],a[2]*b[2]];
const ALB=[[.60,.57,.53],[.90,.88,.84],[.93,.70,.05],[.62,.25,.12]];

/* objetivo a mitad de tamaño: noche, día, umbral de luz, identidad y dirección del trazo */
const w=W/2,h=H/2,NO=new Float32Array(w*h*3),DI=new Float32Array(w*h*3),TT=new Float32Array(w*h),ID=new Uint8Array(w*h),AN=new Float32Array(w*h),AL=new Float32Array(w*h*3),PZ=new Float32Array(w*h),NM=new Float32Array(w*h*3),OC=new Float32Array(w*h).fill(1),QX=new Uint16Array(w*h),QY=new Uint16Array(w*h);
const adel=v3.n(v3.s(E.mira,E.cam)),der=v3.n(v3.x(adel,[0,1,0])),arr=v3.x(der,adel),asp=W/H,zz=E.f*2;
const pant=p=>{const q=v3.s(p,E.cam),z=v3.d(q,adel);return[(v3.d(q,der)/z*zz/2*(asp>1?1:asp*1.6)/asp+.5)*W,(.5-v3.d(q,arr)/z*zz/2*(asp>1?1:asp*1.6))*H]};
const rayo=(X,Y)=>{const c=asp>1?1:asp*1.6;return v3.n(v3.a(adel,v3.a(v3.m(der,(X/W-.5)*2*asp/zz/c),v3.m(arr,(.5-Y/H)*2/zz/c))))};
const MARCO=.13;
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=j*w+i,d=rayo(i*2+1,j*2+1),g=marcha(E.cam,d,30);if(!g)continue;let[t,id,p]=g,N=normal(p,id),no,di,T=2,an=0;PZ[n]=t;NM.set(N,n*3);AL.set([.55,.52,.47],n*3);
  const enV=id===0&&p[0]>vx0&&p[0]<vx1&&p[1]>vy0&&p[1]<vy1,enM=id===0&&!enV&&p[0]>vx0-MARCO&&p[0]<vx1+MARCO&&p[1]>vy0-MARCO*1.25&&p[1]<vy1+MARCO;
  if(enV){di=fuera(p[0],p[1]);di=di.map(c=>c*c);no=di;id=4;an=p[1]>vy0+(vy1-vy0)*.47?-.35+Math.sin(p[0]*3)*.4:.03}
  else{
    const al=enM?[.72,.74,.74]:[...ALB[id]],a=oc(p,N);if(id===3&&p[1]/K>.78&&N[2]>-2){const e=.5+.5*Math.sin(p[1]*9);al[0]*=1+.1*e;}
    if(id===2){const q=v3.s(p,LM),u=(q[0]*lg[0]+q[2]*lg[1])/LA;if(u<-.93){al[0]=.45;al[1]=.5;al[2]=.12}}
    /* noche: una vela fuera de cuadro, a la derecha */
    AL.set(al,n*3);OC[n]=a;const lv=v3.s(VELA,p),dv=Math.hypot(...lv),Lv=v3.m(lv,1/dv);let k=Math.max(0,v3.d(N,Lv))*5/Math.pow(dv,2.25);if(k>.01&&marcha(v3.a(p,v3.m(N,.01)),Lv,dv,1))k*=.04;
    const hv=v3.n(v3.s(Lv,d)),bv=Math.pow(Math.max(0,v3.d(N,hv)),id===3?60:26)*(id===2?.28:id===3?.4:0)*Math.min(1,k*2);
    no=al.map((c,b)=>c*(k*[1.05,.66,.30][b]+[.017,.012,.009][b]*a)+bv*[1,.72,.38][b]);
    if(enM)no=no.map(c=>c*.45);
    /* día */
    const tz=p[2]/-SOL[2],x0=p[0]+SOL[0]*tz,y0=p[1]+SOL[1]*tz,nd=v3.d(N,SOL);let sol=0;
    if(id&&nd>0&&y0>sy0&&y0<sy1&&x0>sx0&&x0<sx1){if(!marcha(v3.a(p,v3.m(N,.012)),SOL,tz,1)){sol=nd;T=(sx1-x0)/(sx1-sx0)}}
    const cv=[(vx0+vx1)/2,(vy0+vy1)/2,0],l2=v3.s(cv,p),d2=Math.hypot(...l2),ci=id?Math.max(0,v3.d(N,v3.m(l2,1/d2))*1.15-.1)*2.5/(1+d2*d2*.33):0;
    const rebote=Math.max(0,-N[1]*.6+.35)*(id>1?1:.25)*Math.exp(-Math.max(0,p[1])*1.1),frente=.5+.5*N[2];
    let am=[.27*frente+.20*ci+.10,.27*frente+.27*ci+.115,.46*frente+.42*ci+.17];am=am.map(c=>c*(.42+.58*a));
    if(id===1){const q=Math.hypot(p[0]-LM[0]-.25,p[2]-LM[2]-.12);const y=Math.exp(-q*q*6.5)*.55;am[0]+=y*.42;am[1]+=y*.36;am[2]-=y*.42;
      const qj=Math.hypot(p[0]-JP[0]-.35,p[2]-JP[2]-.25),z=Math.exp(-qj*qj*3)*.3;am[0]+=z*.42;am[1]+=z*.06}
    if(id===1){am[0]*=.94;am[1]*=.90;am[2]*=1.16}
    if(id===2||id===3){am[0]+=rebote*.62;am[1]+=rebote*.52;am[2]+=rebote*(id===2?.10:.42)}
    if(id===2){am[0]+=.14;am[1]+=.06}
    if(id===3){const f=Math.max(0,-N[0]);am[2]+=.35*f*a+.05;am[0]+=.05;}
    if(id===0){const s=.5+.5*Math.sin(p[0]*1.1+p[1]*1.6+1),e=lim((p[0]-vx1)/3.2,-.3,1);am=[mez(.50,.40,e)+.05*s,mez(.50,.47,e)+.05*(1-s),mez(.72,.58,e)+.05*s];am=am.map((c,b)=>c*(.62+.38*a)*(b===2?1.02:1))}
    di=al.map((c,b)=>c*(am[b]*1.02+sol*[1.30,1.12,.80][b]*(id===1?1.35:1)));
    const hs=v3.n(v3.s(SOL,d)),bs=Math.pow(Math.max(0,v3.d(N,hs)),id===3?50:22)*(sol>0?1:0)*(id===2?.75:id===3?.8:0);
    const hc=v3.n(v3.s(v3.m(l2,1/d2),d)),bc=Math.pow(Math.max(0,v3.d(N,hc)),40)*(id===3?.5:id===2?.22:0);
    di=di.map((c,b)=>c+bs*[1,.97,.88][b]+bc*[.75,.86,1][b]);
    /* la fuga de luz a través del limón, por el lado contrario al sol */
    if(id===2)di=di.map((c,b)=>c+[.16,.09,0][b]*Math.max(0,v3.d(N,[-SOL[0],0,.4]))*a);
    if(enM){di=[.60,.66,.80].map((c,b)=>c*(.8+.25*Math.sin(p[1]*7+p[0]*5)*[.4,.2,.1][b]));an=p[0]>vx0&&p[0]<vx1?0:1.57;id=5}
    /* dirección del trazo: rodea la forma */
    else if(id===0)an=-.75+.55*Math.sin(p[0]*1.3+p[1]*.9);
    else{let tg;if(id===2)tg=v3.x(N,[-.3,0,1]),tg=[lg[0]+N[0]*-.4,-N[1]*.25*Math.sign(N[0]),lg[1]];else if(id===3)tg=v3.x([0,1,0],N);else tg=p[1]<-.06?[.12*Math.sin(p[0]*3),-1,0]:[1,0,-.28+.35*Math.sin(p[0]*1.4+p[2])];
      const A=pant(p),B=pant(v3.a(p,v3.m(v3.n(tg),.05)));an=Math.atan2(B[1]-A[1],B[0]-A[0])}}
  const ton=c=>{c=Math.max(0,c);return c/(1+c*.18)*1.06};
  for(let b=0;b<3;b++){NO[n*3+b]=Math.max(.012,no[b]);DI[n*3+b]=lim(id===4?di[b]:ton(di[b]),.01,1)}
  TT[n]=T;ID[n]=id;AN[n]=an}

/* cerca de un borde el pincel lo recorre, y no lo cruza: distancia y normal hacia dentro */
const BD=new Float32Array(w*h).fill(99),BX=new Float32Array(w*h),BY=new Float32Array(w*h),RB=17;
for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=j*w+i,id=ID[n];let sx=0,sy=0,m=99;for(let b=-RB;b<=RB;b+=2)for(let a=-RB;a<=RB;a+=2){const X=i+a,Y=j+b;if(X<0||Y<0||X>=w||Y>=h||ID[Y*w+X]===id)continue;const q=Math.hypot(a,b);if(q>RB)continue;m=Math.min(m,q);sx-=a/(q*q+1);sy-=b/(q*q+1)}
  if(m<99){const l=Math.hypot(sx,sy)||1;BD[n]=m*2;BX[n]=sx/l;BY[n]=sy/l;if(m<(id===2||id===3?11:7)){const t=Math.atan2(sx,-sy);let k=t-AN[n];k=Math.atan2(Math.sin(k),Math.cos(k));AN[n]=Math.abs(k)>1.57?t+Math.PI:t}}}
const TMP=fs.mkdtempSync('/tmp/ventana-');
const ppm=(f,W,H,buf,canales)=>fs.writeFileSync(f,Buffer.concat([Buffer.from(`P${canales===3?6:5}\n${W} ${H}\n255\n`),buf]));
const g8=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.min(1,v)**(1/2.4)-.055));
if(process.env.BOCETO){for(const[n,A]of[['noche',NO],['dia',DI]]){ppm(TMP+'/o.ppm',w,h,Buffer.from(Uint8Array.from(A,g8)),3);execFileSync('convert',[TMP+'/o.ppm',`${SAL}/boceto-${modo}-${n}.png`])}process.exit()}

/* ---- paletas: de noche negro y tierra; de día, ninguno de los dos ---- */
const lab=c=>{const q=[c[0]*.4124+c[1]*.3576+c[2]*.1805,c[0]*.2126+c[1]*.7152+c[2]*.0722,c[0]*.0193+c[1]*.1192+c[2]*.9505].map((v,i)=>{v/=[.9505,1,1.089][i];return v>.008856?Math.cbrt(v):7.787*v+16/116});return[116*q[1]-16,500*(q[0]-q[1]),200*(q[1]-q[2])]};
const galeria=(P,n,sem)=>{const r=azar(sem),L=[];for(let i=0;i<n;i++){const o={},k=1+(r()*3|0);for(let j=0;j<k;j++)o[P[r()*P.length|0]]=Math.pow(r(),2.2)+.004;if(r()<.75)o.blanco=(o.blanco||0)+Math.pow(r(),1.3)*3;const q=mezcla(o);L.push([lab(lineal(q)),q])}return L};
const GN=galeria(['negro','sombra','sombra','ocre','bermellon','blanco','amarillo'],16000,3),GD=galeria(['amarillo','ocre','bermellon','laca','ultramar','cobalto','viridiana','blanco'],26000,4),GT=galeria(['amarillo','ocre','ocre','bermellon','sombra','blanco','blanco'],14000,6);
const cache=new Map,busca=(G,c,s)=>{const l=lab(c),k=s+l.map(v=>Math.round(v/1.5)).join();let m=cache.get(k);if(m)return m;let b=1e9;for(const g of G){const d=(g[0][0]-l[0])**2+(g[0][1]-l[1])**2+(g[0][2]-l[2])**2;if(d<b){b=d;m=g[1]}}cache.set(k,m);return m};

/* ---- pinceladas ---- */
const falso={getContext:()=>null,addEventListener(){}};falso.getContext=t=>t==='2d'?{}:null;
const lienzo=f=>new Superficie(falso,W,H,{fondo:mezcla(f)});
const SN=lienzo({sombra:5,negro:3}),SD=lienzo({blanco:6,laca:.12,cobalto:.35,ocre:.25}),SA=lienzo({ocre:3,blanco:5,sombra:1});
const tinta=(A,x,y,R)=>{const o=[0,0,0];let s=0;const r=Math.max(0,Math.round(R/2*.45)),X=lim(x/2|0,0,w-1),Y=lim(y/2|0,0,h-1),id=ID[Y*w+X],e=Math.max(1,r/3|0);for(let j=-r;j<=r;j+=e)for(let i=-r;i<=r;i+=e){const a=X+i,b=Y+j;if(a<0||b<0||a>=w||b>=h||ID[b*w+a]!==id)continue;const n=(b*w+a)*3;o[0]+=A[n];o[1]+=A[n+1];o[2]+=A[n+2];s++}return o.map(v=>v/s)};
const visto=(S,x,y)=>{const n=((y|0)*W+(x|0))*4;return[0,1,2].map(b=>Math.pow(S.rgb[n+b]/255,2.2))};
const de=(a,b)=>{a=lab(a);b=lab(b);return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};
const r=azar(21),J=a=>(r()-.5)*2*a,pin=new Pincel;let total=0;
const capa=(R,paso,umbral,largo,carga)=>{for(const S of[SN,SD])S.colorea(0,0,W,H);
  const P=[];for(let y=-paso/2;y<H+paso;y+=paso)for(let x=-paso/2;x<W+paso;x+=paso)P.push([x+J(paso*.5),y+J(paso*.5),r()]);P.sort((a,b)=>a[2]-b[2]);
  for(const[x,y]of P){let X=lim(x,1,W-2),Y=lim(y,1,H-2),n=(Y/2|0)*w+(X/2|0);const id=ID[n];
    if(umbral&&BD[n]<R*.8){const e=R*.8-BD[n],a=X+BX[n]*e,b=Y+BY[n]*e;if(a>1&&b>1&&a<W-2&&b<H-2&&ID[(b/2|0)*w+(a/2|0)]===id){X=a;Y=b;n=(Y/2|0)*w+(X/2|0)}else if(R>9)continue}
    let cn=tinta(NO,X,Y,R),cd=tinta(DI,X,Y,R),ca=tinta(AL,X,Y,R);
    if(umbral&&de(cn,visto(SN,X,Y))*1.2+de(cd,visto(SD,X,Y))<umbral)continue;
    /* camino: sigue la forma mientras el color aguante */
    const lado=[[],[]];for(const s of[0,1]){let px=X,py=Y,an=AN[n]+J(id===0?.35:.14)+(s?Math.PI:0);for(let l=0;l<largo*R*(.6+r()*.5);l+=R*.5){px+=Math.cos(an)*R*.5;py+=Math.sin(an)*R*.5;if(px<-R||py<-R||px>W+R||py>H+R)break;
        const m=(lim(py/2|0,0,h-1))*w+lim(px/2|0,0,w-1);if(ID[m]!==id||umbral&&BD[m]<R*.55)break;const q=m*3;if(l>R*.4&&de(cd,[DI[q],DI[q+1],DI[q+2]])>(R>30?26:14))break;lado[s].push([px,py]);let k=AN[m]+(s?Math.PI:0)-an;k=Math.atan2(Math.sin(k),Math.cos(k));if(Math.abs(k)>1.6)k-=Math.sign(k)*Math.PI;an+=k*.5}}
    const cam=[...lado[1].reverse(),[X,Y],...lado[0]];if(cam.length<2)cam.push([X+Math.cos(AN[n])*R*.8,Y+Math.sin(AN[n])*R*.8]);
    /* color roto: de día cada toque se desvía hacia un vecino */
    const v=J(1),z=J(1),cl=1+J(.07);cd=[cd[0]*cl*(1+.10*v),cd[1]*cl*(1-.045*v+.05*z),cd[2]*cl*(1+.07*v-.09*z)].map(c=>lim(c,.01,1));cn=cn.map(c=>lim(c*(1+J(.1)),.01,1));ca=[ca[0]*cl*(1+.05*v),ca[1]*cl*(1+.04*z),ca[2]*cl*(1-.10*v)].map(c=>lim(c,.01,1));
    const qn=busca(GN,cn,'n'),qd=busca(GD,cd,'d'),luz=lab(cd)[0]/100,g=carga*(.72+.45*luz);
    const qa=busca(GT,ca,'a');
    for(let i=0;i<cam.length;i++){const[ax,ay]=cam[Math.max(0,i-1)],[bx,by]=cam[i],Q=R/2*.8;for(let t=0;t<=1;t+=.25){const cx=(ax+(bx-ax)*t)/2,cy=(ay+(by-ay)*t)/2;for(let j=Math.max(0,cy-Q|0);j<=Math.min(h-1,cy+Q);j++)for(let i2=Math.max(0,cx-Q|0);i2<=Math.min(w-1,cx+Q);i2++)if((i2-cx)**2+(j-cy)**2<Q*Q&&ID[j*w+i2]===id){QX[j*w+i2]=n%w;QY[j*w+i2]=n/w|0}}}
    for(const[S,q]of[[SN,qn],[SD,qd],[SA,qa]]){pin.moja(q,g,0);pin.baja(S,...cam[0],.55,R);for(let i=1;i<cam.length;i++)pin.mueve(...cam[i],.55+.25*Math.sin(i/cam.length*3.14));pin.sube()}
    total++}};
capa(44,38,0,3.2,.8);capa(24,23,13,3,.85);capa(13,12,13,3.2,.95);capa(7.5,7.5,15,3,1.05);capa(4.6,5,19,2.6,1.1);
for(const S of[SN,SD,SA])S.colorea(0,0,W,H);
/* ---- salida ---- */
for(const[n,S]of[['noche',SN],['dia',SD],['color',SA]]){const b=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++){b[i*3]=S.rgb[i*4];b[i*3+1]=S.rgb[i*4+1];b[i*3+2]=S.rgb[i*4+2]}ppm(TMP+'/o.ppm',W,H,b,3);execFileSync('convert',[TMP+'/o.ppm','-quality','88',`${SAL}/${modo}-${n}.webp`])}
ppm(TMP+'/o.pgm',W,H,Buffer.from(Uint8Array.from(SD.h,v=>lim(v/1.4,0,1)*255)),1);execFileSync('convert',[TMP+'/o.pgm','-quality','84',`${SAL}/${modo}-relieve.webp`]);
/* umbral: con cuánta ventana abierta le da el sol a cada punto (blanco: nunca) */
/* rojo: el umbral, extendido un poco fuera de la zona de sol para que el filtrado no invente bordes; verde: zona de sol */
const V=Float32Array.from(TT),sig=()=>{const o=Float32Array.from(V);for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const n=j*w+i;if(V[n]<=1)continue;let s=0,c=0;for(const d of[-1,1,-w,w,-w-1,-w+1,w-1,w+1])if(V[n+d]<=1){s+=V[n+d];c++}if(c)o[n]=s/c}V.set(o)};for(let i=0;i<14;i++)sig();
const bs=Buffer.alloc(w*h*3);for(let n=0;n<w*h;n++){bs[n*3]=V[n]>1?255:V[n]*255;bs[n*3+1]=TT[n]<=1?255:0}
ppm(TMP+'/o.ppm',w,h,bs,3);execFileSync('convert',[TMP+'/o.ppm','-channel','G','-blur','0x0.8','+channel',`${SAL}/${modo}-sol.png`]);
/* para iluminar en directo (cuarto.js): distancia y oclusión, normales, centro de la pincelada de cada punto y volumen de la jarra y el limón */
const sin=(n,b,W,H)=>{ppm(TMP+'/o.ppm',W,H,b,3);execFileSync('convert',[TMP+'/o.ppm','-define','webp:lossless=true','-define','webp:exact=true',`${SAL}/${modo}-${n}.webp`])};
const bz=Buffer.alloc(w*h*3),bn=Buffer.alloc(w*h*3),bq=Buffer.alloc(w*h*3);for(let n=0;n<w*h;n++){const d=Math.round(lim((PZ[n]-3)/12,0,1)*65535);bz[n*3]=d>>8;bz[n*3+1]=d&255;bz[n*3+2]=(OC[n]*31|0)*8+Math.min(ID[n],5);for(let b=0;b<3;b++)bn[n*3+b]=Math.round(NM[n*3+b]*127+128);bq[n*3]=QX[n]&255;bq[n*3+1]=QY[n]&255;bq[n*3+2]=(QX[n]>>8)|(QY[n]>>8)<<4}
sin('fondo',bz,w,h);sin('normal',bn,w,h);sin('trazo',bq,w,h);
const G=[80,40,50],O=[JP[0]-1.95,-.02,.35],T3=[3.0,1.5*K,2.1],bv=Buffer.alloc(800*200*3);for(let k=0;k<50;k++)for(let j=0;j<40;j++)for(let i=0;i<80;i++){const p=[O[0]+(i+.5)/80*T3[0],O[1]+(j+.5)/40*T3[1],O[2]+(k+.5)/50*T3[2]],d=Math.min(dLimon(p),dJarra(p)),q=((k/10|0)*40+j)*800+(k%10)*80+i;bv.fill(Math.round(lim((d+.1)/.6,0,1)*255),q*3,q*3+3)}
sin('volumen',bv,800,200);
const cc=asp>1?1:asp*1.6;fs.writeFileSync(`${SAL}/${modo}-camara.json`,JSON.stringify({cam:E.cam,adel,der:der.map(v=>v/zz/cc*2*asp),arr:arr.map(v=>v/zz/cc*2),caja:[O,T3],limon:LM,jarra:JP}));
const a=pant([vx0,vy1,0]),b=pant([vx1,vy0,0]);fs.writeFileSync(`${SAL}/${modo}.json`,JSON.stringify({w:W,h:H,hueco:[a[0]/W,a[1]/H,b[0]/W,b[1]/H].map(v=>+v.toFixed(4))}));
fs.rmSync(TMP,{recursive:true});console.log(modo,total,'pinceladas');
