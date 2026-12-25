/* Taller, primera parte: calcula la cocina a cada hora, con su sol, su luna, su lámpara y lo que hay en ella en ese momento.
   gcc -O3 -march=native -ffast-math -fopenmp taller/cuarto.c -o cuarto -lm
   ./cuarto ancha|alta CARPETA hora [hora…]      deja CARPETA/hora.ppm y CARPETA/hora.txt (qué cosas se ven y dónde)
   MU=8: muestras por punto. CHICO=.5: a media resolución, para probar.
   Es un trazador de caminos pequeño: la luz entra por las ventanas y rebota. El ruido se limpia después.
   Lo que se ve por la ventana no es lo que alumbra: es un telón pintado aparte (vista), para que no se queme. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define v(a,b,c) ((V){a,b,c})
static inline V mas(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V men(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V por(V a,float k){return v(a.x*k,a.y*k,a.z*k);}static inline V vv(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline float lon(V a){return sqrtf(dt(a,a));}static inline V nor(V a){return por(a,1/lon(a));}
static inline float lim(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float mez(float a,float b,float t){return a+(b-a)*t;}static inline V mv(V a,V b,float t){return mas(por(a,1-t),por(b,t));}
static inline float sua(float a,float b,float x){x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float azar(unsigned*s){*s=*s*747796405u+2891336453u;unsigned w=((*s>>((*s>>28)+4))^*s)*277803737u;return((w>>22)^w)*2.3283064e-10f;}
static float az2(int i,int j){unsigned h=i*374761393u+j*668265263u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffffff)/16777216.f;}
static float ruido(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mez(mez(az2(i,j),az2(i+1,j),a),mez(az2(i,j+1),az2(i+1,j+1),a),b);}

/* ---- la cocina: medio ancho, alto, fondo, cámara y dónde va cada cosa ---- */
typedef struct{int W,H;float hw,alto,fondo,cy,cz,y0,y1,wx0,wx1,wy0,wy1,ez0,ez1,mx0,mx1,mz0,mz1,perx,pery,rx,ry,lamy;V gato[6];float gir[6];}F;
static const F AN={1440,900,2.4,3.0,3.3,1.95,11,0,3.0,-1.55,.62,.98,2.32,1.0,2.1,-1.62,-.12,1.15,1.95,1.42,1.72,1.42,2.40,1.78,{{-.16,.98,-.10},{.62,0,1.45},{-.45,0,2.72},{1.55,0,1.75},{-1.98,.47,1.62},{-.62,.76,1.55}},{3.5,.4,-1.45,1.9,.5,.25}},
AL={1080,1396,1.45,3.75,3.0,2.35,10.5,0,3.75,-1.05,.36,.98,2.85,.9,1.9,-1.16,-.10,1.10,1.80,.93,1.82,.90,2.72,1.85,{{.05,.98,-.10},{.48,0,1.35},{-.32,0,2.62},{.98,0,1.75},{.36,.47,2.02},{-.34,.76,1.42}},{3.5,.4,-1.45,1.9,-.5,.15}};
static F f;static float T;static V SOL,csol,LUN,clun;static float elev;static int lampara;static V LAM;
#define RR .27f
enum{PARED,SUELO,TECHO,MARCO,MADERA,SILLA,ALFOM,PUERTA,RELOJ,PANT,GATO,AZUL,AMAR,TAZA,TAZB,NOTA,PLATO,TIESTO,HOJA,PERCHA,BOMB,CORTE};
typedef struct{int sdf,m;V c,h;float a,ca,sa;}P;static P L[90];static int n;
static void caja(int m,float x0,float x1,float y0,float y1,float z0,float z1){L[n++]=(P){0,m,v((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),v((x1-x0)/2,(y1-y0)/2,(z1-z0)/2),0,1,0};}
static void cajag(int m,V o,float a,float x0,float x1,float y0,float y1,float z0,float z1){float c=cosf(a),s=sinf(a);V q=v((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);L[n++]=(P){0,m,v(o.x+c*q.x+s*q.z,o.y+q.y,o.z-s*q.x+c*q.z),v((x1-x0)/2,(y1-y0)/2,(z1-z0)/2),a,c,s};}
static void bicho(int s,int m,V c,V h,float a){L[n++]=(P){s,m,c,h,a,cosf(a),sinf(a)};}

/* ---- formas blandas ---- */
static inline float smin(float a,float b,float k){float h=lim(.5f+.5f*(b-a)/k,0,1);return mez(b,a,h)-k*h*(1-h);}
static inline float bola(V p,V c,float r){return lon(men(p,c))-r;}
static inline float cap(V p,V a,V b,float r1,float r2){V pa=men(p,a),ba=men(b,a);float h=lim(dt(pa,ba)/dt(ba,ba),0,1);return lon(men(pa,por(ba,h)))-mez(r1,r2,h);}
static inline float cabeza(V p,V c,float g){V q=men(p,c);float co=cosf(g),s=sinf(g);q=v(co*q.x-s*q.z,q.y,s*q.x+co*q.z);q.x=fabsf(q.x);float d=lon(v(q.x,q.y*1.08f,q.z))-.066f;d=smin(d,bola(q,v(.012,-.018,.052),.027),.02);return smin(d,cap(q,v(.036,.040,-.005),v(.054,.105,-.008),.027,.004),.012);}
static float forma(int s,V p){float d;V q;switch(s){
  case 1:case 2:/* gato sentado; el 2, con la cola colgando */
    q=v(fabsf(p.x),p.y,p.z);d=cap(p,v(0,.11,-.04),v(0,.27,.025),.115,.066);d=smin(d,bola(q,v(.068,.075,-.01),.074),.04);d=smin(d,cap(q,v(.036,.22,.055),v(.036,.018,.085),.030,.022),.02);d=smin(d,cabeza(p,v(0,.365,.05),.18),.035);
    return smin(d,s==1?fminf(cap(p,v(0,.035,-.12),v(.13,.028,-.08),.024,.021),cap(p,v(.13,.028,-.08),v(.15,.024,.06),.021,.014)):fminf(cap(p,v(0,.035,-.12),v(.02,-.05,-.19),.024,.022),cap(p,v(.02,-.05,-.19),v(.07,-.30,-.19),.022,.015)),.02);
  case 3:{/* ovillo */float r=sqrtf(p.x*p.x*.72f+p.z*p.z);d=lon(v(r-.088f,(p.y-.070f)*1.10f,0))-.078f;d=smin(d,bola(p,v(-.02,.06,0),.075),.05);d=smin(d,cabeza(p,v(.13,.085,.085),-.7),.025);return smin(d,fminf(cap(p,v(-.17,.03,.05),v(-.05,.028,.165),.022,.022),cap(p,v(-.05,.028,.165),v(.07,.028,.175),.022,.014)),.015);}
  case 4:/* andando */q=v(fabsf(p.x),p.y,p.z);d=cap(p,v(0,.245,-.15),v(0,.255,.13),.078,.070);d=smin(d,cap(p,v(.04,.21,.13),v(.045,.02,.19),.032,.019),.02);d=smin(d,cap(p,v(-.04,.21,.12),v(-.045,.02,.07),.032,.019),.02);d=smin(d,cap(p,v(.04,.21,-.15),v(.045,.02,-.21),.042,.019),.02);d=smin(d,cap(p,v(-.04,.21,-.14),v(-.045,.02,-.08),.042,.019),.02);d=smin(d,cabeza(p,v(0,.345,.225),0),.05);
    return smin(d,fminf(cap(p,v(0,.28,-.21),v(0,.42,-.30),.022,.020),cap(p,v(0,.42,-.30),v(0,.55,-.27),.020,.013)),.02);
  case 5:{/* abrigo colgado: cuelga hacia -y */float t=lim(-p.y/.98f,0,1),w=mez(.115,.20,powf(t,.7f)),e=.055f+.02f*t,pl=.010f*sinf(p.x*58+t*3)*t;d=lon(v(p.x/w*e*1.3f,0,p.z-.02f+pl))-e;d=fmaxf(d*.55f,fmaxf(p.y+.0f-.02f*(1-fabsf(p.x)/.12f),-.98f-p.y));q=v(fabsf(p.x),p.y,p.z);return fminf(smin(d,cap(q,v(.13,-.07,.02),v(.215,-.60,.045),.052,.044),.025),cap(p,v(0,.03,0),v(0,-.02,.0),.02,.03));}
  case 6:{/* taza */float r=sqrtf(p.x*p.x+p.z*p.z);d=fmaxf(fmaxf(r-.052f,-p.y),p.y-.095f);d=fmaxf(d,-fmaxf(r-.042f,.012f-p.y));V a=v(p.x-.062f,p.y-.05f,p.z);float t=sqrtf(a.x*a.x+a.y*a.y)-.026f;return fminf(d,sqrtf(t*t+a.z*a.z)-.008f);}
  case 7:{/* plato tapado con otro */float r=sqrtf(p.x*p.x+p.z*p.z);return fminf(fmaxf(r-.15f,fabsf(p.y-.012f)-.012f),fmaxf(lon(v(p.x,(p.y-.02f)*1.6f,p.z))-.115f,-p.y+.02f))*.7f;}
  case 8:{/* pantalla */float r=sqrtf(p.x*p.x+p.z*p.z),w=mez(.24,.07,lim(p.y/.19f,0,1));return fmaxf(fmaxf(fabsf(r-w)*.75f-.006f,-p.y),p.y-.19f);}
  case 9:{float r=sqrtf(p.x*p.x+p.z*p.z);return fmaxf(fmaxf(r-mez(.085,.115,p.y/.2f),-p.y),p.y-.2f)*.9f;}
  case 10:{/* hojas */d=9;for(int i=0;i<11;i++){float a=i*2.4f,e=.25f+.055f*i,x=cosf(a)*(.20f-.008f*i),z=sinf(a)*(.17f-.008f*i);V b=v(x,e,z);d=fminf(d,cap(p,v(0,.02,0),b,.006,.004));V o=men(p,mas(b,v(x*.35f,.03,z*.35f)));V u=nor(v(x,.10,z));float l=dt(o,u);V t=men(o,por(u,l));d=fminf(d,(lon(v(l*.45f,lon(t),0))-.045f)*.7f);}return d;}
}return 9;}
static V aca(const P*o,V p){V q=men(p,o->c);return v(o->ca*q.x-o->sa*q.z,q.y,o->sa*q.x+o->ca*q.z);}static V alla(const P*o,V q){return v(o->ca*q.x+o->sa*q.z,q.y,-o->sa*q.x+o->ca*q.z);}
static const float ESC=1.32,GR=1.42;/* el gato y la vajilla, algo mayores de lo que son: si no, en un móvil no se ven */
static float mide(const P*o,V q){float e=o->m==GATO?ESC:o->m==TAZA||o->m==TAZB?GR:o->m==PLATO?1.1f:1;return forma(o->sdf,por(q,1/e))*e;}
/* h: medio tamaño de la caja que encierra la forma; su centro está subido h.y/… para gatos y cosas que apoyan */
static float toca(const P*o,V r,V d,float tm,V*N){V q=aca(o,r),e=aca(&(P){.c=v(0,0,0),.ca=o->ca,.sa=o->sa},d);V cc=v(0,0,0);if(o->sdf)cc.y=o->sdf==5?-.48f:o->sdf==2?.10f:o->h.y;V qq=men(q,cc);
  float t0=-1e9,t1=1e9;int eje=0;float si=1;const float*Q=&qq.x,*E=&e.x,*H=&o->h.x;for(int i=0;i<3;i++){float k=1/(fabsf(E[i])<1e-9f?1e-9f:E[i]),a=(-H[i]-Q[i])*k,b=(H[i]-Q[i])*k;if(a>b){float t=a;a=b;b=t;}if(a>t0){t0=a;eje=i;si=E[i]>0?-1:1;}if(b<t1)t1=b;}
  if(t0>t1||t1<1e-4f||t0>tm)return 1e9;
  if(!o->sdf){if(t0<1e-4f)return 1e9;if(N){V k=v(0,0,0);(&k.x)[eje]=si;*N=alla(o,k);}return t0;}
  float t=fmaxf(t0,0);for(int i=0;i<90&&t<t1&&t<tm;i++){V p=mas(q,por(e,t));float s=mide(o,p);if(s<.0007f){if(N){float h=.0015;V g=v(mide(o,v(p.x+h,p.y,p.z))-mide(o,v(p.x-h,p.y,p.z)),mide(o,v(p.x,p.y+h,p.z))-mide(o,v(p.x,p.y-h,p.z)),mide(o,v(p.x,p.y,p.z+h))-mide(o,v(p.x,p.y,p.z-h)));*N=nor(alla(o,g));}return t;}t+=fmaxf(s*.92f,.0008f);}return 1e9;}
/* las cajas de todo, en fila, para descartar muchas de golpe */
static float B[6][96] __attribute__((aligned(64)));static int n8;
static void encierra(){n8=(n+15)&~15;for(int i=0;i<96;i++)for(int k=0;k<6;k++)B[k][i]=k<3?1e8f:-1e8f;for(int i=0;i<n;i++){const P*o=L+i;V c=o->c,h=o->h;if(o->sdf)c.y+=o->sdf==5?-.48f:o->sdf==2?.10f:h.y;float cx=fabsf(o->ca)*h.x+fabsf(o->sa)*h.z,cz=fabsf(o->sa)*h.x+fabsf(o->ca)*h.z;B[0][i]=c.x-cx;B[3][i]=c.x+cx;B[1][i]=c.y-h.y;B[4][i]=c.y+h.y;B[2][i]=c.z-cz;B[5][i]=c.z+cz;}}
static inline void criba(V r,V d,float tm,float*restrict S){float ix=1/(fabsf(d.x)<1e-9f?1e-9f:d.x),iy=1/(fabsf(d.y)<1e-9f?1e-9f:d.y),iz=1/(fabsf(d.z)<1e-9f?1e-9f:d.z);
#pragma omp simd aligned(S:64)
  for(int i=0;i<n8;i++){float a=(B[0][i]-r.x)*ix,b=(B[3][i]-r.x)*ix,c=(B[1][i]-r.y)*iy,e=(B[4][i]-r.y)*iy,g=(B[2][i]-r.z)*iz,h=(B[5][i]-r.z)*iz;float t0=fmaxf(fmaxf(fminf(a,b),fminf(c,e)),fminf(g,h)),t1=fminf(fminf(fmaxf(a,b),fmaxf(c,e)),fmaxf(g,h));S[i]=(t0<=t1)&(t1>1e-4f)&(t0<tm)?t0:1e9f;}}
static int rayo(V r,V d,float tm,float*t,V*N){float S[96] __attribute__((aligned(64)));criba(r,d,tm,S);int k=-1;*t=tm;for(int i=0;i<n;i++)if(S[i]<*t){float a=toca(L+i,r,d,*t,NULL);if(a<*t){*t=a;k=i;}}if(k>=0&&N)toca(L+k,r,d,1e9,N);return k;}
static int libre(V r,V d,float tm){float S[96] __attribute__((aligned(64)));criba(r,d,tm,S);for(int i=0;i<n;i++)if(S[i]<1e8f&&toca(L+i,r,d,tm,NULL)<tm)return 0;return 1;}

static int entre(float a,float b){return a<b?T>=a&&T<b:T>=a||T<b;}
static void silla(V o,float a){cajag(SILLA,o,a,-.20,.20,.43,.47,-.20,.20);for(int i=0;i<4;i++){float x=i&1?.17:-.17,z=i&2?.17:-.17;cajag(SILLA,o,a,x-.02,x+.02,0,z<0?.98:.43,z-.02,z+.02);}cajag(SILLA,o,a,-.17,.17,.80,.94,-.185,-.155);cajag(SILLA,o,a,-.17,.17,.60,.67,-.185,-.155);}
static void monta(){n=0;float w=f.hw,A=f.alto,D=f.fondo,g=.28;
  caja(SUELO,-w-g,w+g,-.3,0,-g,D);caja(TECHO,-w-g,w+g,A,A+.4,-g,D);
  caja(PARED,-w-g,f.wx0,0,A,-g,0);caja(PARED,f.wx1,w+g,0,A,-g,0);caja(PARED,f.wx0,f.wx1,0,f.wy0,-g,0);caja(PARED,f.wx0,f.wx1,f.wy1,A,-g,0);
  caja(PARED,w,w+g,0,A,0,D);caja(PARED,-w-g,-w,0,A,0,f.ez0);caja(PARED,-w-g,-w,0,A,f.ez1,D);caja(PARED,-w-g,-w,0,f.wy0,f.ez0,f.ez1);caja(PARED,-w-g,-w,f.wy1,A,f.ez0,f.ez1);
  /* ventanas: marco, cruz y alféizar */
  float x0=f.wx0,x1=f.wx1,y0=f.wy0,y1=f.wy1,m=.045,cx=(x0+x1)/2,cy=y0+(y1-y0)*.66;
  caja(MARCO,x0,x0+m,y0,y1,-.22,-.16);caja(MARCO,x1-m,x1,y0,y1,-.22,-.16);caja(MARCO,x0,x1,y0,y0+m,-.22,-.16);caja(MARCO,x0,x1,y1-m,y1,-.22,-.16);caja(MARCO,cx-.035,cx+.035,y0,y1,-.215,-.165);caja(MARCO,x0,x1,cy-.018,cy+.018,-.21,-.17);caja(MARCO,x0-.06,x1+.06,y0-.05,y0,-.16,.07);
  float cz=(f.ez0+f.ez1)/2;caja(MARCO,-w-.2,-w-.14,y0,y1,cz-.03,cz+.03);caja(MARCO,-w-.2,-w-.14,cy-.018,cy+.018,f.ez0,f.ez1);caja(MARCO,-w-.1,-w+.05,y0-.05,y0,f.ez0-.05,f.ez1+.05);
  /* puerta, a la derecha */caja(MARCO,w-.03,w+.01,0,2.12,.82,.90);caja(MARCO,w-.03,w+.01,0,2.12,1.72,1.80);caja(MARCO,w-.03,w+.01,2.04,2.12,.82,1.80);caja(PUERTA,w-.012,w+.01,0,2.04,.90,1.72);
  /* mesa */float a=f.mx0,b=f.mx1,c=f.mz0,d=f.mz1;caja(MADERA,a,b,.715,.76,c,d);caja(MADERA,a+.06,b-.06,.64,.715,c+.06,d-.06);for(int i=0;i<4;i++){float x=i&1?b-.09:a+.09,z=i&2?d-.09:c+.09;caja(MADERA,x-.03,x+.03,0,.64,z-.03,z+.03);}
  int al=f.H>f.W;
  if(al){silla(entre(6.3,7.4)||entre(19.4,23.7)?v(.42,0,1.98):v(.10,0,1.62),entre(6.3,7.4)||entre(19.4,23.7)?-1.15:-1.5708);silla(entre(8,9.2)||entre(13,14.6)?v(-1.02,0,2.36):v(-1.04,0,1.98),3.1416+(entre(8,9.2)||entre(13,14.6)?.3:0));}
  else{silla(entre(6.3,7.4)||entre(19.4,23.6)?v(-1.98,0,1.62):v(-1.60,0,1.55),1.5708);silla(entre(8,9.2)?v(.42,0,1.72):v(.02,0,1.55),-1.5708+(entre(8,9.2)?.35:0));}
  /* alfombra, perchero, reloj, planta */
  if(al)caja(ALFOM,-.55,1.05,0,.014,2.15,2.85);else caja(ALFOM,-.75,1.45,0,.014,2.25,3.05);
  float px=f.perx,py=f.pery;caja(PERCHA,px-.42,px+.42,py-.045,py+.045,0,.025);for(int i=-1;i<2;i++)caja(PERCHA,px+i*.27-.012,px+i*.27+.012,py-.02,py+.01,.02,.085);
  L[n++]=(P){0,RELOJ,v(f.rx,f.ry,.025),v(RR,RR,.025),0,1,0};
  if(!al){bicho(9,TIESTO,v(f.wx1-.30-.0,f.wy0,-.05),v(.13,.11,.13),0);bicho(10,HOJA,v(f.wx1-.30,f.wy0+.18,-.03),v(.33,.45,.30),.3);}
  if(entre(19.33,7.2))bicho(5,AZUL,v(px-.27,py,.075),v(.30,.54,.14),0);if(entre(7.1,18.67))bicho(5,AMAR,v(px+.27,py,.075),v(.30,.54,.14),0);
  /* lo de la mesa */float mx=(a+b)/2,mz=(c+d)/2;
  if(entre(6.4,9.2))bicho(6,TAZA,v(a+(al?.47:.30),.76,mz-(al?.12:-.02)),v(.142,.078,.1),2.4);if(entre(13,17.4))bicho(6,TAZB,v(f.wx0+(al?.52:.80),f.wy0,-.015),v(.142,.078,.1),.6);if(entre(6.9,13.2))cajag(NOTA,v(mx+(al?.01:.02),.761,mz+.17),.3,-.12,.12,0,.006,-.12,.12);if(entre(18.2,20.4))bicho(7,PLATO,v(b-(al?.17:.19),.76,mz-(al?.02:0)),v(.17,.08,.17),0);
  /* lámpara */LAM=v(mx,f.lamy+.05,mz);bicho(8,PANT,v(mx,f.lamy,mz),v(.26,.1,.26),0);caja(PERCHA,mx-.006,mx+.006,f.lamy+.18,A,mz-.006,mz+.006);
  /* el gato: a cada hora en un sitio, y a algunas en ninguno */
  int k=entre(7.4,10.3)?0:entre(10.9,14.8)?1:entre(15.2,16.6)?2:entre(16.9,19.3)?3:entre(19.7,23.6)?4:entre(23.9,5.7)?5:-1;static const int po[]={2,3,4,1,3,1};
  if(k>=0){int s=po[k];V h=s==2?v(.30,.52,.36):s==3?v(.36,.16,.36):s==4?v(.18,.42,.50):v(.30,.33,.32);bicho(s,GATO,f.gato[k],h,f.gir[k]);}
  encierra();
}
static V color(const P*o,V p,V N){switch(o->m){
  case PARED:{if(p.z>f.fondo-.004f)return v(.10,.09,.095);float r=.94f+.12f*ruido(p.x*7+p.z*7,p.y*7);if(p.z<-.001f||p.x<-f.hw-.001f)return por(v(.72,.68,.60),r);if(p.y<.07f)return v(.16,.20,.21);if(p.y<1.08f){float u=(fabsf(N.z)>.5f?p.x:p.z)/.18f,w=(p.y-.07f)/.168f;float j=fmaxf(sua(.90,.98,fabsf(u-floorf(u)-.5f)*2),sua(.90,.98,fabsf(w-floorf(w)-.5f)*2));return por(mv(por(v(.110,.265,.345),.82f+.36f*az2(floorf(u),floorf(w))),v(.46,.52,.50),j*.55f),r);}if(p.y<1.115f)return v(.16,.20,.21);return por(v(.74,.64,.47),r);}
  case SUELO:{if(p.z>f.fondo-.004f)return v(.10,.09,.095);float s=.42f;int i=floorf((p.x+9)/s),j=floorf((p.z+9)/s);return por((i+j)&1?v(.33,.115,.075):v(.62,.53,.40),.84f+.3f*az2(i,j));}
  case TECHO:return p.z>f.fondo-.004f?v(.10,.09,.095):v(.72,.68,.60);
  case MARCO:return v(.70,.70,.64);case MADERA:return por(v(.40,.215,.10),.8f+.4f*ruido(p.x*3,p.z*26+p.y*20));case SILLA:return v(.10,.235,.20);
  case ALFOM:{V q=men(p,o->c);float b=fminf(o->h.x-fabsf(q.x),o->h.z-fabsf(q.z));if(b<.05f)return v(.60,.47,.28);if(b<.10f)return v(.10,.13,.24);float u=fabsf(fmodf(q.x*2.6f+40.5f,1)-.5f)+fabsf(fmodf(q.z*2.6f+40.5f,1)-.5f);return u<.22f?v(.62,.44,.22):v(.40,.075,.065);}
  case PUERTA:{float y=p.y,z=p.z;int h=(z>1.0f&&z<1.62f)&&((y>.2f&&y<.9f)||(y>1.05f&&y<1.9f));return h?v(.19,.27,.25):v(.24,.33,.30);}
  case RELOJ:{float r=hypotf(p.x-f.rx,p.y-f.ry);return r>RR?v(.74,.64,.47):r>RR-.032f?v(.12,.07,.045):v(.80,.77,.68);}
  case PANT:return N.y<-.2f||dt(N,men(p,v(LAM.x,p.y,LAM.z)))<0?v(.85,.80,.66):v(.12,.27,.23);
  case GATO:{V q=por(aca(o,p),1/ESC);float s=o->sdf;V c=v(.70,.285,.065);if((s==1||s==2)&&q.y<.31f&&q.z>.055f)c=v(.80,.72,.60);if(q.y<.035f&&s!=3&&s!=2)c=v(.80,.72,.60);float ra=sinf((s==3?atan2f(q.z,q.x)*7:s==4?q.z*46:q.y*46)+ruido(q.x*9,q.z*9)*2);if(ra>.55f)c=por(c,.66f);return c;}
  case AZUL:return v(.065,.155,.40);case AMAR:return v(.80,.46,.045);case TAZA:return v(.07,.17,.42);case TAZB:return v(.85,.55,.09);case NOTA:return v(.90,.88,.80);case PLATO:{V q=aca(o,p);return q.y<.034f?v(.82,.82,.80):q.y<.052f?v(.10,.22,.42):v(.60,.70,.74);}case TIESTO:return v(.52,.21,.11);case HOJA:return v(.10,.24,.075);case PERCHA:return v(.16,.085,.045);}return v(.5,.5,.5);}

/* ---- el cielo, a cada hora, y los tejados de enfrente ---- */
static V cielo(V d){float e=asinf(lim(d.y,-1,1))*57.3f,dia=sua(-7,12,elev),oro=expf(-powf((elev-1.5f)/6.5f,2)),h=lim(e/55,0,1);V a=mv(v(.0075,.0125,.034),v(.30,.52,.98),dia),b=mv(v(.018,.024,.050),v(.80,.92,1.05),dia);V c=mv(b,a,powf(h,.55f));float ha=dt(nor(v(d.x,0,d.z)),nor(v(SOL.x,0,SOL.z)));
  c=mas(c,por(v(1.15,.42,.13),oro*expf(-e/13)*(.35f+.65f*sua(-.6,1,ha))));c=mas(c,por(v(.32,.12,.22),oro*expf(-e/30)*.6f));if(elev>-1)c=mas(c,por(csol,.02f*expf(-(1-dt(d,SOL))*30)));
  if(e<9)c=por(vv(v(.52,.41,.32),mas(a,b)),.42f);
  return c;}
/* el telón: lo que se ve por la ventana, ya en color de pantalla. az y e, en grados algo exagerados para que quepa más cielo */
static V vista(float az,float e){float noche=1-sua(-9,1,elev),man=T<13,oro=man?expf(-powf((elev-1.f)/7.f,2)):expf(-powf((elev-2.f)/(elev>2?14.f:6.f),2)),h=lim(e/30,0,1);
  V alto_=mv(mv(v(.33,.56,.80),v(.36,.42,.62),oro),v(.045,.070,.165),noche),bajo=mv(mv(v(.78,.87,.88),man?v(.99,.77,.55):v(.98,.60,.36),oro),v(.115,.155,.300),noche),c=mv(bajo,alto_,powf(h,.75f));
  /* nubes: van pasando con las horas */
  float x=az*.045f+T*.55f,y=e*.13f,nu=ruido(x,y)*.55f+ruido(x*2.1f+7,y*2.2f)*.30f+ruido(x*4.3f,y*4.6f+3)*.15f;nu=sua(.50,.72,nu)*sua(3,11,e);V cn=mv(mv(v(.96,.96,.93),man?v(1.,.80,.70):v(.93,.52,.46),oro),v(.13,.165,.29),noche);c=mv(c,cn,nu*.85f);
  if(noche>.8f){float t=T<12?T+24:T,la=mez(-20,31,lim((t-21)/9,0,1)),le=16+8*sinf(3.14f*lim((t-21)/9,0,1)),r=hypotf(az-la,e-le);c=mas(c,por(v(.30,.34,.38),expf(-r*.30f)*.5f));if(r<1.75f)c=por(v(.96,.95,.84),.93f+.1f*ruido(az*1.3f,e*1.3f));else{int i=floorf(az*.9f),j=floorf(e*.9f);if(az2(i,j+50)>.955f&&nu<.3f&&hypotf(az*.9f-i-.5f,e*.9f-j-.5f)<.2f)c=v(.70,.74,.80);}}
  V luz=mv(mv(v(.98,.96,.92),man?v(.92,.72,.62):v(.90,.60,.48),oro),v(.125,.165,.33),noche);
  /* lejos: una línea de tejados y una torre, comidos por el aire */
  int i=floorf(az/4.1f+60);float al=4.2f+3.4f*az2(i,77);float tx=fabsf(az+8.5f);if(tx<1.7f)al=e>13?13+(1.7f-tx)*2.6f:14;if(e<al){c=mv(vv(v(.66,.62,.62),luz),bajo,.45f);if(tx<.55f&&e>9.8f&&e<12)c=por(c,.72f);}
  /* cerca: las casas de enfrente */
  float q=az/9.5f+40.3f;i=floorf(q);float u=q-i,te=.6f+4.8f*az2(i,3),pico=az2(i,8)>.42f?(1-fabsf(u-.5f)*2)*3.f:.5f;al=te+pico;
  if(fabsf(u-.24f-.4f*az2(i,21))<.045f&&e<te+pico+1.5f&&e>te)c=vv(v(.55,.33,.27),luz);
  if(e<al){static const V pa[4]={{.86,.72,.52},{.80,.50,.38},{.74,.74,.68},{.88,.80,.64}};c=vv(pa[(int)(az2(i,5)*3.99f)],luz);if(e>te)c=vv(v(.70,.36,.27),luz);
    else{float wx=u*3,wy=(te-e-.7f)/2.6f;int a=floorf(wx),b=floorf(wy);if(wy>0&&fabsf(wx-a-.5f)<.21f&&fabsf(wy-b-.5f)<.30f){float z=az2(i*7+a,b+11),en=T>17?T:T<9?T+24:0,ap=21+4.5f*az2(i+a*3,b+31);c=por(c,.52f);if(elev<4&&((en>18.4f&&en<ap&&z>.30f)||(en>29.4f+1.6f*z&&en<32&&z>.45f)))c=v(.99,.77,.40);}}
    if(u<.02f||u>.98f)c=por(c,.8f);}
  return c;}
static V fuera(V d){/* lo que llega por delante, donde falta la pared: casi nada */float dia=sua(-7,14,elev);return mv(v(.0045,.0062,.0125),v(.105,.100,.098),dia);}

static V luzde(V p,V N,unsigned*s,V*sol){V c=v(0,0,0);V o=mas(p,por(N,.0012));*sol=v(0,0,0);
  for(int k=0;k<2;k++){V D=k?LUN:SOL,co=k?clun:csol;if(co.x+co.y+co.z<1e-5f)continue;float b=k?.012f:.0085f;D=nor(mas(D,v((azar(s)-.5f)*b*2,(azar(s)-.5f)*b*2,(azar(s)-.5f)*b*2)));float q=dt(N,D);if(D.z>1e-5f){V e=mas(o,por(D,(f.fondo-o.z)/D.z));if(e.x>-f.hw&&e.x<f.hw&&e.y<f.alto)continue;}if(q>0&&libre(o,D,1e9))*sol=mas(*sol,por(co,q));}
  /* un punto de una de las ventanas */
  float A=(f.wx1-f.wx0)*(f.wy1-f.wy0),B=(f.ez1-f.ez0)*(f.wy1-f.wy0),pa=A/(A+B);int k=azar(s)>=pa;V w=k?v(-f.hw-.3f,mez(f.wy0,f.wy1,azar(s)),mez(f.ez0,f.ez1,azar(s))):v(mez(f.wx0,f.wx1,azar(s)),mez(f.wy0,f.wy1,azar(s)),-.3f);V d=men(w,o);float r2=dt(d,d),r=sqrtf(r2);d=por(d,1/r);float q=dt(N,d),qw=k?-d.x:-d.z;
  if(q>0&&qw>0&&libre(o,d,r))c=mas(c,por(cielo(d),q*qw*(A+B)/(r2*3.1416f)));
  if(lampara){V b=mas(LAM,por(nor(v(azar(s)-.5f,azar(s)-.5f,azar(s)-.5f)),.035f));d=men(b,o);r2=dt(d,d);r=sqrtf(r2);d=por(d,1/r);q=dt(N,d);if(q>0&&libre(o,d,r-.005f))c=mas(c,por(v(1.0,.66,.36),q*1.15f/(r2+.02f)));}
  return c;}
static V hemi(V N,unsigned*s){float a=6.2832f*azar(s),b=azar(s),r=sqrtf(b);V t=nor(fabsf(N.x)>.6f?v(N.y,-N.x,0):v(0,N.z,-N.y));V u=v(N.y*t.z-N.z*t.y,N.z*t.x-N.x*t.z,N.x*t.y-N.y*t.x);return nor(mas(mas(por(t,r*cosf(a)),por(u,r*sinf(a))),por(N,sqrtf(1-b))));}
static V camino(V p,V N,unsigned*s,V*sol){V c=luzde(p,N,s,sol),k=v(1,1,1);for(int b=0;b<3;b++){V d=hemi(N,s);float t;V M;int i=rayo(mas(p,por(N,.0012)),d,1e9,&t,&M);if(i<0){if(d.z>0)c=mas(c,vv(k,fuera(d)));break;}p=mas(p,por(d,t));N=dt(M,d)>0?por(M,-1):M;k=vv(k,color(L+i,p,N));V so,l=luzde(p,N,s,&so);l=mas(l,so);float m=fmaxf(l.x,fmaxf(l.y,l.z));if(m>1.3f)l=por(l,1.3f/m);c=mas(c,vv(k,l));}return c;}

/* ---- limpia el ruido sin pasar de un objeto a otro. Se compara con la media de alrededor, no con el propio punto: si no, los puntos negros se quedan ---- */
static void limpia(V*I,const V*N,const float*Z,const short*O,int W,int H){V*J=malloc(sizeof(V)*W*H);float*G=malloc(4*W*H);static const float k[]={.375,.25,.0625};
  for(int e=1;e<=16;e*=2){
#pragma omp parallel for schedule(dynamic,8)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;float s=0,w=0;if(O[i]>=0)for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){int X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;int j=Y*W+X;if(O[j]!=O[i]||dt(N[i],N[j])<.8f)continue;s+=I[j].x+I[j].y+I[j].z;w++;}G[i]=w>0?s/w:0;}
#pragma omp parallel for schedule(dynamic,8)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;if(O[i]<0){J[i]=I[i];continue;}V s=v(0,0,0);float w=0;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++){int X=x+a*e,Y=y+b*e;if(X<0||Y<0||X>=W||Y>=H)continue;int j=Y*W+X;if(O[j]<0)continue;float dn=dt(N[i],N[j]);if(dn<.8f)continue;float q=k[abs(a)]*k[abs(b)]*powf(dn,24)*expf(-fabsf(Z[i]-Z[j])/(.03f*e)-fabsf(G[i]-G[j])/((G[i]+G[j])*(e<3?.6f:.22f)+1e-4f));if(O[i]!=O[j])q*=.15f;s=mas(s,por(I[j],q));w+=q;}J[i]=w>0?por(s,1/w):I[i];}
    memcpy(I,J,sizeof(V)*W*H);}free(J);free(G);}
static float curva(float x){x=fmaxf(x,0);x=(x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f);return powf(lim(x,0,1),1/2.2f);}

int main(int c,char**a){f=a[1][1]=='l'?AL:AN;if(getenv("CHICO")){f.W*=atof(getenv("CHICO"));f.H*=atof(getenv("CHICO"));}int W=f.W,H=f.H,MU=getenv("MU")?atoi(getenv("MU")):8;V*I=malloc(sizeof(V)*W*H),*S=malloc(sizeof(V)*W*H),*N=malloc(sizeof(V)*W*H),*K=malloc(sizeof(V)*W*H);float*Z=malloc(4*W*H);short*O=malloc(2*W*H);
  for(int q=3;q<c;q++){T=atof(a[q]);
    /* el sol sale a las 6:54 por la izquierda y se pone a las 20:12 */
    float u=(T-6.9f)/13.3f,az=(-100+200*u)/57.3f;elev=T>4&&T<23?50*sinf(3.1416f*u):-40;if(elev<-40)elev=-40;float el=elev/57.3f;SOL=v(sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el));csol=por(mv(v(1.0,.36,.09),v(1.0,.90,.72),sua(0,26,elev)),elev<=0?0:1.15f*sua(-1,24,elev)+.34f*sua(0,2.5,elev));
    float t=T<12?T+24:T;u=lim((t-20)/10,0,1);az=mez(-52,40,u)/57.3f;el=(20+16*sinf(3.14f*u))/57.3f;LUN=v(sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el));clun=por(v(.36,.50,.85),.045f*sua(-4,-12,elev));
    lampara=entre(5.9,7.3)||entre(19.2,23.6);monta();
#pragma omp parallel for schedule(dynamic,4)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;unsigned s=i*7919u+q*104729u+1;azar(&s);V r=v(0,f.cy,f.cz),d=nor(men(v(((x+.5f)/W*2-1)*f.hw,mez(f.y1,f.y0,(y+.5f)/H),f.fondo),r));float t;V M;int k=rayo(r,d,1e9,&t,&M);O[i]=k;Z[i]=t;if(k<0){V q=mas(r,por(d,(-.28f-r.z)/d.z));if(q.x>-f.hw-.28f)I[i]=vista((q.x-(f.wx0+f.wx1)/2)*26,(q.y-f.wy0)*22-2.5f);else{q=mas(r,por(d,(-f.hw-.28f-r.x)/d.x));I[i]=vista(-62-(q.z-1.5f)*24,(q.y-f.wy0)*22-2.5f);}S[i]=v(0,0,0);N[i]=v(0,0,1);K[i]=v(1,1,1);continue;}
      V p=mas(r,por(d,t));if(dt(M,d)>0)M=por(M,-1);N[i]=M;K[i]=color(L+k,p,M);V g=v(0,0,0),so=v(0,0,0);for(int m=0;m<MU;m++){V o;g=mas(g,camino(p,M,&s,&o));so=mas(so,o);}I[i]=por(g,1.f/MU);S[i]=por(so,1.f/MU);
      /* de noche los ojos devuelven la poca luz que hay */
      if(L[k].m==GATO&&elev<-8&&!lampara&&L[k].sdf==1){V e=por(aca(L+k,p),1/ESC);V h=v(fabsf(e.x-.010f),e.y-.372f,e.z-.05f);if(h.z>.045f&&hypotf(h.x-.026f,h.y)<.0105f){O[i]=-2;I[i]=v(.80,.86,.36);K[i]=v(1,1,1);S[i]=v(0,0,0);}}}
    limpia(I,N,Z,O,W,H);
    double s=0;int cu=0;for(int i=0;i<W*H;i++)if(O[i]>=0){V g=vv(K[i],mas(I[i],S[i]));I[i]=g;s+=logf(.0015f+.3f*g.x+.55f*g.y+.15f*g.z);cu++;}s=exp(s/cu);
    /* la noche se queda oscura, pero se ve */
    float me=mez(.072,.185,sua(-10,16,elev));if(lampara)me=fmaxf(me,.095);float ex=me/s;
    /* la mañana y la tarde tienen su color, además del del sol */
    float ta=lampara?0:sua(15,19,T)*(T<20),ma=lampara?0:sua(7.2,7.6,T)*(1-sua(8.5,11.5,T));V ti=por(v(1+.12f*ta+.06f*ma,1-.03f*ta+.01f*ma,1-.26f*ta-.10f*ma),ex);
    char nom[300];sprintf(nom,"%s/%s.ppm",a[2],a[q]);FILE*o=fopen(nom,"wb");fprintf(o,"P6 %d %d 255\n",W,H);for(int i=0;i<W*H;i++){V g=vv(I[i],ti);{float m=fmaxf(g.x,fmaxf(g.y,g.z));if(m>.7f)g=por(g,(.7f+.7f*(1-expf(-(m-.7f)/.7f)))/m);}g=O[i]<0?v(lim(I[i].x,0,1),lim(I[i].y,0,1),lim(I[i].z,0,1)):v(curva(g.x),curva(g.y),curva(g.z));unsigned char b[3]={g.x*255+.5f,g.y*255+.5f,g.z*255+.5f};fwrite(b,1,3,o);}fclose(o);
    /* qué se ve y dónde: material, puntos y caja, en partes de 1 */
    sprintf(nom,"%s/%s.txt",a[2],a[q]);o=fopen(nom,"w");static const struct{int m;const char*s;}CO[]={{GATO,"gato"},{AZUL,"azul"},{AMAR,"amarillo"},{TAZA,"tazaA"},{TAZB,"tazaB"},{NOTA,"nota"},{PLATO,"plato"},{RELOJ,"reloj"}};
    for(int k=0;k<8;k++){int nn=0,x0=W,x1=0,y0=H,y1=0;double sx=0,sy=0;for(int i=0;i<W*H;i++)if(O[i]>=0&&L[O[i]].m==CO[k].m&&(CO[k].m!=RELOJ||K[i].y>.7f)){int x=i%W,y=i/W;nn++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}if(nn>12)fprintf(o,"%s %d %.4f %.4f %.4f %.4f %.4f %.4f\n",CO[k].s,nn,sx/nn/W,sy/nn/H,(float)x0/W,(float)y0/H,(x1+1.f)/W,(y1+1.f)/H);}fclose(o);fprintf(stderr,"%s exp %.2f\n",a[q],ex);}
}
