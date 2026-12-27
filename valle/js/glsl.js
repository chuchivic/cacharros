// Lo que comparten todos los materiales. Un solo viento, una sola nieve, una sola luz y un solo aire.
import { OJO, ABANICO, CERCA, ARBOL } from './terreno.js';
import { FILA, NFILAS } from './calendario.js';
import { ACIMUT, LATITUD } from './tiempo.js';

export const MUNDO = ['mTiempo', 'mSol', 'mLuna', 'mLuz', 'mLuzC', 'mSombraC', 'mSueloC', 'mCenit', 'mMedio', 'mHoriz', 'mHalo', 'mAire', 'mNieblaC', 'mNiebla', 'mNubeL', 'mNubeS', 'mNube', 'mTor',
  'mViento', 'mVientoF', 'mNieve', 'mNieve2', 'mRio', 'mRioC', 'mHierba', 'mClima', 'mVida', 'mVentana', 'mSacude', 'mGrado', 'mResol', 'mSombraVP:mat4'];
export const VISTA = ['vVP:mat4', 'vInv:mat4', 'vOjo', 'vPlano', 'vRes'];

const v3 = (a) => `vec3(${a.map((n) => n.toFixed(4)).join(',')})`, n = (x) => (Number.isInteger(x) ? x + '.' : String(x));
const PREC = 'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;precision highp sampler3D;\n';

export const cabecera = (mundo, vista) => PREC + mundo.glsl + vista.glsl + `
#define PI 3.14159265
#define OJO0 ${v3(OJO)}
#define ARBOL vec2(${ARBOL.map((x) => x.toFixed(2)).join(',')})
uniform sampler2D uRuido, uCalendario, uAltura; uniform sampler2DArray uTrazos, uHorizonte; uniform sampler2DShadow uSombra, uTecho;
${Object.entries(FILA).map(([k, i]) => `#define F_${k} ${i}.`).join('\n')}
float sat(float x){return clamp(x,0.,1.);} vec3 sat(vec3 x){return clamp(x,0.,1.);}
float azar1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float azar2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 azar3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 dia(float fila,float desfase){return textureLod(uCalendario,vec2((mTiempo.x+desfase)/365.,(fila+.5)/${NFILAS}.),0.);}

// ---------- Viento: lo leen las ramas, la hierba, las hojas, el humo, la lluvia y la nieve. xz = empuje, y = racha (0..1) ----------
vec3 viento(vec2 p){
  vec2 d=mViento.xy,q=p-mVientoF.xy,r=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)));
  float racha=smoothstep(.40,.92,textureLod(uRuido,r*vec2(1./150.,1./330.),0.).r*.68+textureLod(uRuido,r*vec2(1./52.,1./96.)+.37,0.).g*.42);
  float k=mViento.z*(.42+1.15*racha*mViento.w); return vec3(d.x*k,racha,d.y*k);
}

// ---------- Nieve: hay donde el suelo pasa de la cota. al = altura, r = ruido, solana = lo que le da el sol de invierno, cielo = cielo que ve ----------
float manto(float al,float r,float solana,float cielo){
  float lejos=smoothstep(30.,420.,al),a=al+(r-.5)*2.*mix(17.,150.,lejos)*mNieve.z-(solana-.5)*mix(9.,90.,lejos)*mNieve.z-(1.-cielo)*22.;
  return smoothstep(0.,mix(15.,48.,lejos),a-mNieve.x)*smoothstep(.12,.42,cielo);
}

// ---------- Luz ---------- (al dibujar el mapa de sombras no hace falta ninguna)
#ifdef SOMBRA
#define solRelieve(P) 0.
#define sombraNube(P) 0.
#define sombraCerca(P,a) 0.
#define ilumina(a,N,s,ao,n) (a)
#define nevado(N,s,ao,n) vec3(1.)
#define aire(c,P) (c)
#define cieloVisto(P) vec4(1.)
#define abierto(P) 1.
#else
vec2 uvAbanico(vec3 P){float r=length(P.xz);return vec2((degrees(atan(P.x,-P.z))+${n(ABANICO.giro)})/${n(2 * ABANICO.giro)},log(max(r,${n(ABANICO.r0)})/${n(ABANICO.r0)})/${Math.log(ABANICO.r1 / ABANICO.r0).toFixed(5)});}
float horizonteEn(vec2 uv,vec3 L){float a=mod(atan(L.x,-L.z)/(2.*PI)*16.,16.),i=floor(a),j=mod(i+1.,16.);vec4 A=textureLod(uHorizonte,vec3(uv,floor(i*.25)),0.),B=textureLod(uHorizonte,vec3(uv,floor(j*.25)),0.);return mix(A[int(mod(i,4.))],B[int(mod(j,4.))],a-i)*60.;}
/** 1 si el relieve deja ver el sol (o la luna) desde P. */
float solRelieve(vec3 P,float d){return smoothstep(-1.4,1.8,degrees(asin(clamp(mLuz.y,-1.,1.)))-horizonteEn(uvAbanico(P),mLuz.xyz)+d);}
float solRelieve(vec3 P){return solRelieve(P,0.);}
vec4 cieloVisto(vec3 P){return textureLod(uHorizonte,vec3(uvAbanico(P),4.),0.);}
// textureGrad y no textureLod: en Direct3D es la única que también vale en los vértices
float luzEn(vec3 c){return textureGrad(uSombra,c,vec2(0.),vec2(0.));}
/** Sombra del primer término (árbol, cabaña, puente). */
float sombraCerca(vec3 P,float ancho){
  vec4 q=mSombraVP*vec4(P,1.);vec3 c=q.xyz*.5+.5;vec2 b=min(c.xy,1.-c.xy);float dentro=smoothstep(0.,.04,min(b.x,b.y))*step(c.z,1.);if(dentro<=0.)return 1.;
  float e=ancho/2048.,s=luzEn(c)*2.+luzEn(c+vec3(e,.4*e,0.))+luzEn(c+vec3(-.4*e,e,0.))+luzEn(c+vec3(-e,-.4*e,0.))+luzEn(c+vec3(.4*e,-e,0.));
  return mix(1.,s/6.,dentro);
}
/** 1 si no hay nada encima de P (ni alero, ni puente, ni ramas): la nieve sólo se posa en lo que mira al cielo. */
float techoEn(vec3 c){return textureGrad(uTecho,c,vec2(0.),vec2(0.));}
float abierto(vec3 P){
  vec3 c=vec3((P.xz-vec2(${n(CERCA.x0)},${n(CERCA.z0)}))/${n(CERCA.lado)},1.-(P.y+5.3)/45.);vec2 b=min(c.xy,1.-c.xy);if(min(b.x,b.y)<.01)return 1.;float e=.50/${n(CERCA.lado)};
  return (techoEn(c)*2.+techoEn(c+vec3(e,.4*e,0.))+techoEn(c+vec3(-.4*e,e,0.))+techoEn(c+vec3(-e,-.4*e,0.))+techoEn(c+vec3(.4*e,-e,0.)))/6.;
}
/** Sombra de las nubes que pasan. */
float sombraNube(vec3 P){vec2 q=P.xz+mLuz.xz/max(mLuz.y,.25)*900.-mNube.yw;float n=textureLod(uRuido,q/5200.,0.).r*.7+textureLod(uRuido,q/1500.,0.).g*.3;return 1.-mix(.26,.62,smoothstep(60.,460.,length(P.xz)))*smoothstep(1.-mNubeL.w*.92-.12,1.-mNubeL.w*.92+.16,n)*smoothstep(.12,.4,mNubeL.w);}
float rampa(float x){return smoothstep(-.06,.36,x)*.62+smoothstep(.34,.95,x)*.38;}
vec3 ambiente(vec3 N){return mix(mSueloC.rgb,mSombraC.rgb,N.y*.5+.5)*(.80+.24*dot(N,vec3(-.62,.55,.56)))+mResol.rgb*pow(sat(dot(N,vec3(mSol.x,.14,mSol.z))*.5+.5),2.2);}
/** Color a la luz: a = pigmento, s = cuánto sol directo le llega, ao = cuánto cielo ve, n = duda de la pincelada (-.5..5). */
vec3 deNoche(vec3 a){return mix(a,dot(a,vec3(.36,.54,.10))*vec3(.90,1.,1.14)+.018,mSombraC.w*.40);}
vec3 ilumina(vec3 a,vec3 N,float s,float ao,float n){a=deNoche(a);return a*(ambiente(N)*ao+mLuzC.rgb*rampa(dot(N,mLuz.xyz)+n*.26)*s);}

/** La nieve: recoge mucho cielo y poco sol, para que se le vea la forma. */
vec3 nevado(vec3 N,float s,float ao,float n){return vec3(.80,.85,.93)*(ambiente(N)*mix(ao,1.,.25)*1.04+mLuzC.rgb*rampa(dot(N,mLuz.xyz)+n*.22)*s*.50);}

/** Recoge las luces altas sin perder el tono: ni flores ni nieve se queman. */
vec3 templa(vec3 L,float a){float l=dot(L,vec3(.3,.5,.2)),k=max(l-a,0.);return L*(l-k+k/(1.+k*1.9))/max(l,1e-3);}

// ---------- Cielo ----------
vec3 cieloBase(vec3 d){
  float e=max(d.y,0.),s=dot(d,mSol.xyz),baja=smoothstep(-15.,-3.,mSol.w)*(1.-smoothstep(12.,34.,mSol.w));
  vec3 c=mix(mHoriz.rgb,mMedio.rgb,smoothstep(.015,.24,e));c=mix(c,mCenit.rgb,smoothstep(.14,.62,e));
  float ancho=pow(sat(s*.5+.5),7.),banda=exp(-e*5.5);
  c=mix(c,mHalo.rgb,sat(ancho*banda*.78*baja*mHalo.w));
  c+=mHalo.rgb*mHalo.w*(pow(sat(s),22.)*.30+pow(sat(s),160.)*.42)*smoothstep(-7.,1.,mSol.w);
  return c;
}
// ---------- Aire: bruma de la distancia y niebla baja del valle ----------
vec3 aire(vec3 c,vec3 P){
  vec3 v=P-vOjo.xyz;float d=length(v);vec3 u=v/d;float s=pow(sat(dot(u,mSol.xyz)*.5+.5),8.)*smoothstep(-9.,3.,mSol.w)*mHalo.w;
  float b=1.-exp(-d*mAire.w*(1.+2.2*mClima.w));
  vec3 lejos=mix(mAire.rgb,mHoriz.rgb,smoothstep(1500.,7000.,d)*.55);lejos=mix(lejos,mHalo.rgb,s*.55);
  c=mix(c,lejos,b);
  if(mTor.x>.002){float hondo=max(0.,min(-P.z,mTor.y+5000.)-max(mTor.y,0.));c=mix(c,mNubeS.rgb*vec3(.47,.52,.61),(1.-exp(-hondo/1700.))*mTor.x*.90);}
  if(mNieblaC.w>.0005){
    float H=mNiebla.y,y0=vOjo.y,y1=max(P.y,-1.),dy=y1-y0;vec2 q=(vOjo.xz+v.xz*.86)+mNiebla.zw,q2=(vOjo.xz+v.xz*.45)+mNiebla.zw*1.3;
    float n=textureLod(uRuido,q/420.,0.).r*.6+textureLod(uRuido,q2/170.,0.).g*.4;
    float k=abs(dy)<.05?exp(-y0/H):(exp(-y0/H)-exp(-y1/H))/(dy/H);
    float tau=mNieblaC.w*d*abs(k)*(.30+1.35*n);
    c=mix(c,mix(mNieblaC.rgb,mHalo.rgb,s*.65),1.-exp(-tau));
  }
  return c;
}

#endif
// ---------- Pincelada: proyectada desde la cámara en reposo, así que está pegada a las cosas y mide siempre lo mismo en el cuadro ----------
vec2 proy(vec3 P){vec3 q=P-OJO0;return q.xy/max(-q.z,1.5);}
const float TRAZO=3.0;                                          // repeticiones por unidad de proyección: un texel, más o menos un píxel a 1080
struct Trazo{vec2 d;float id;float cerda;};
Trazo trazo(vec2 uv,float capa,float esc){vec4 t=texture(uTrazos,vec3(uv*TRAZO*esc,capa));Trazo r;r.d=(t.xy*2.-1.)*(${(40 / 512).toFixed(6)}/TRAZO/esc);r.id=t.z;r.cerda=t.w;return r;}
`;

/** Sólo para fragmentos: lleva un punto de la superficie al centro de su pincelada. */
export const AL_CENTRO = `
vec3 alCentro(vec3 P,vec2 uv,vec2 d,float tope){
  vec2 a=dFdx(uv),b=dFdy(uv);float D=a.x*b.y-a.y*b.x;if(abs(D)<1e-14)return P;
  vec2 s=vec2(b.y*d.x-b.x*d.y,-a.y*d.x+a.x*d.y)/D;float l=length(s);s*=min(1.,tope/max(l,1e-3));return P+dFdx(P)*s.x+dFdy(P)*s.y;
}
`;

// ---------- Suelo: lo usan el terreno y las raíces de la hierba, para que casen ----------
export const SUELO = `
/** Color del prado en P. m = camino, bosque, ribera, variación. */
vec3 colorPrado(vec3 P,vec4 m){
  float a=textureLod(uRuido,P.xz/61.,0.).r,b=textureLod(uRuido,P.xz/17.+.3,0.).g,ds=(a-.5)*16.;
  vec3 c=mix(dia(F_prado,ds).rgb,dia(F_pradoLuz,ds).rgb*.74,.14+.44*b*b);
  c=mix(c,dia(F_pradoSeco,ds).rgb*.86,smoothstep(.62,.95,a)*.55);c=mix(c,dia(F_ribera,0.).rgb,m.z*m.z*.6);
  return c;
}
/** Hojarasca bajo el árbol: de octubre hasta que la tapa la nieve, y otra vez al fundirse. */
float hojarasca(vec3 P){float r=length(P.xz-ARBOL-mViento.xy*2.6);float d=mTiempo.x;float cae=smoothstep(286.,322.,d)+(1.-smoothstep(62.,104.,d));return cae*smoothstep(12.5,3.,r+(textureLod(uRuido,P.xz/7.,0.).g-.5)*6.);}
`;

export const TRIANGULO = 'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,LEJOS,1.);}';
export const POLO = (() => { const l = (LATITUD * Math.PI) / 180, a = ((180 - ACIMUT.centro) * Math.PI) / 180; return [Math.sin(a) * Math.cos(l), Math.sin(l), -Math.cos(a) * Math.cos(l)]; })();
