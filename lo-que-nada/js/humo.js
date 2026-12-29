// La niebla en 3D que rodea al animal: un fluido de verdad en una caja que va con él.
// Todo en sombreadores de WebGL2, para que ande en cualquier móvil. La caja se guarda desplegada: cada capa de altura es una baldosa.
//   CUERPO  dónde está el animal y a qué velocidad va cada trozo      REMOLINO  cuánto gira cada punto
//   EMPUJA  lleva la velocidad, la gravedad, los remolinos, el animal  DIVERGE, PRESION, ENDEREZA  que no se cree ni se pierda niebla
//   MASA    lleva la niebla y su dibujo                                 TECHO     hasta dónde llega en cada columna, para no buscar de más
// Fuera de la caja sigue la rejilla en planta (MUEVE). Dentro, la niebla tiende poco a poco a lo que diría esa rejilla: por eso no hay costura.
import { TRI, programa, textura, marco, media } from './gl.js';
import { COMUN, CAPA, CAJA, FONDO } from './sombras.js';
import { NB } from './guion.js';
export const LADOS = [312, 156, 156];               // la caja en metros; de alto solo se calcula lo que pide cada escena
const TAM = [3.75, 3, 2.4, 2], GIROS = [5, 6, 8, 12];
const COM = COMUN + `uniform vec3 uSol;` + CAPA + CAJA + `precision highp sampler3D;uniform sampler3D uR;uniform float uT,dt;uniform vec2 uViento;uniform sampler2D uVel,uCu,uMa,uZ;` + FONDO + `
ivec3 celdai(){ivec2 f=ivec2(gl_FragCoord.xy),n=uNN.xz,t=f/n,c=f-t*n;return ivec3(c.x,t.x+t.y*uTT.x,c.y);}
vec3 celda(){ivec2 f=ivec2(gl_FragCoord.xy),n=uNN.xz,t=f/n,c=f-t*n;return vec3(c.x,t.x+t.y*uTT.x,c.y)+.5;}
float debe(vec3 p){vec4 M=capa(p.xz);float al,e=toca2(p,M,vec3(M.z,0,M.w),al);return mix(-1.6,clamp(e,-1.6,4.),smoothstep(0.,14.,M.y));}
`;
const F = {
  CUERPO: `uniform vec4 uPa[${NB}],uPb[${NB}],uVa[${NB}],uVb[${NB}];out vec4 o;void main(){vec3 p=uVO+celda()*uVC;float D=1e3,W=0.;vec3 V=vec3(0);for(int i=0;i<${NB};i++){vec3 a=uPa[i].xyz,e=uPb[i].xyz-a,q=p-a;float k=sat(dot(q,e)/max(dot(e,e),.01)),d=length(q-e*k)-mix(uPa[i].w,uPb[i].w,k);D=min(D,d);float w=exp(-max(d,-6.)*.7);W+=w;V+=w*mix(uVa[i].xyz,uVb[i].xyz,k);}o=vec4(V/max(W,1e-6),D);}`,
  REMOLINO: `out vec4 o;void main(){ivec3 q=celdai(),x=ivec3(1,0,0),y=x.yxy,z=x.yyx;vec3 a=c3(uVel,q+x).xyz-c3(uVel,q-x).xyz,b=c3(uVel,q+y).xyz-c3(uVel,q-y).xyz,c=c3(uVel,q+z).xyz-c3(uVel,q-z).xyz;vec3 w=vec3(b.z-c.y,c.x-a.z,a.y-b.x)*.5/uVC;o=vec4(w,length(w));}`,
  EMPUJA: `uniform sampler2D uRo;uniform vec3 uVA;uniform vec4 uSal;out vec4 o;void main(){vec3 q=celda(),p=uVO+q*uVC,u0=lee3(uVel,(p-uVA)/uVC).xyz,r=(p-u0*dt-uVA)/uVC;vec3 u=lee3(uVel,r).xyz;if(any(lessThan(r,vec3(0)))||any(greaterThan(r,vec3(uNN))))u=vec3(uViento.x,0,uViento.y)*.5;
 float e=lee3(uMa,(p-uVA)/uVC).x,eT=debe(p);u.y-=9.8*clamp(sat(e*.55+.6)-sat(eT*.55+.6),-.35,1.)*dt;
 vec3 x=vec3(1,0,0),y=x.yxy,z=x.yyx,Q=(p-uVA)/uVC;vec4 w=lee3(uRo,Q);vec3 g=vec3(lee3(uRo,Q+x).w-lee3(uRo,Q-x).w,lee3(uRo,Q+y).w-lee3(uRo,Q-y).w,lee3(uRo,Q+z).w-lee3(uRo,Q-z).w);u+=cross(g/(length(g)+.02),w.xyz)*uVC*.42*dt*step(.02,length(g));
 vec4 C=lee3(uCu,q);float k=smoothstep(1.3,-.2,C.w/uVC);
 // cerca de la piel, tirones desiguales: de ahí salen los jirones
 float ce=exp(-max(C.w,0.)/7.)*(1.-k);vec3 n=textureLod(uR,p/46.+vec3(0,uT*.05,0),0.).rgb-vec3(.5,.5,.6);vec3 rel=C.xyz-u;u+=(n.yxz*length(rel)*1.6+rel*.5)*ce*dt;
 if(uSal.w>0.){vec2 h=p.xz-uSal.xy;float d=length(h*vec2(.62,1.)),R=uSal.z,b=exp(-pow((d-R)/11.,2.))*(1.-smoothstep(30.,62.,p.y));float v=.55+.9*textureLod(uR,vec3(h/90.,.2),0.).g;u+=(vec3(h.x,0,h.y)/max(length(h),1.)*17.+vec3(0,60.*v,0)-u)*b*uSal.w*(1.-exp(-10.*dt));}
 u=mix(u,C.xyz,k);float zs=textureLod(uZ,aP(p.xz),0.).r;u*=smoothstep(zs-2.,zs+uVC,p.y);u*=exp(-.18*dt);vec3 bo=min(q,vec3(uNN)-q);u*=sat(min(bo.x,min(bo.y*4.,bo.z))/4.);o=vec4(clamp(u,-70.,70.),0);}`,
  DIVERGE: `uniform sampler2D uP;uniform ivec3 uPaso;out vec4 o;void main(){ivec3 q=celdai(),x=ivec3(1,0,0),y=x.yxy,z=x.yyx;o=vec4(c3(uP,q+uPaso).x*.85,(c3(uVel,q+x).x-c3(uVel,q-x).x+c3(uVel,q+y).y-c3(uVel,q-y).y+c3(uVel,q+z).z-c3(uVel,q-z).z)*.5,0,0);}`,
  PRESION: `uniform sampler2D uP;out vec4 o;vec2 c(vec3 q){vec3 n=vec3(uNN);if(q.x<0.||q.z<0.||q.x>n.x||q.y>n.y||q.z>n.z)return vec2(0);if(q.y<0.)q.y=.5;ivec3 i=ivec3(q);return texelFetch(uP,ivec2(i.y%uTT.x,i.y/uTT.x)*uNN.xz+i.xz,0).rg;}void main(){vec3 q=celda(),x=vec3(1,0,0),y=x.yxy,z=x.yyx;float d=c(q).y;o=vec4((c(q+x).x+c(q-x).x+c(q+y).x+c(q-y).x+c(q+z).x+c(q-z).x-d)/6.,d,0,0);}`,
  ENDEREZA: `uniform sampler2D uP;out vec4 o;void main(){ivec3 q=celdai(),x=ivec3(1,0,0),y=x.yxy,z=x.yyx;vec3 u=c3(uVel,q).xyz-.5*vec3(c3(uP,q+x).x-c3(uP,q-x).x,c3(uP,q+y).x-c3(uP,q-y).x,c3(uP,q+z).x-c3(uP,q-z).x);vec4 C=c3(uCu,q);u=mix(u,C.xyz,smoothstep(.8,-.4,C.w/uVC));o=vec4(u,0);}`,
  MASA: `uniform vec3 uVA;uniform float uPrisa,uNueva;uniform vec4 uSal,uTrazo,uDedo;out vec4 o;void main(){vec3 q=celda(),p=uVO+q*uVC,u=lee3(uVel,q).xyz,r=(p-u*dt-uVA)/uVC;float eT=debe(p);vec2 dM=capa(p.xz).zw;vec4 s=lee3(uMa,r);if(uNueva>.5||any(lessThan(r,vec3(0)))||any(greaterThan(r,vec3(uNN))))s=vec4(debe(p-u*dt),dM.x,0,dM.y);
 vec4 C=lee3(uCu,q);float e=s.x,sobra=sat((e-eT)*.6),alt=sat((p.y-uNivel-8.)/50.);
 e+=(eT-e)*(1.-exp(-(uPrisa*(eT<e?.55:1.)+sobra*alt*.30)*dt));
 // la piel sale empapada y se va secando de arriba abajo
 float pi=exp(-max(C.w,0.)/2.2);e-=pi*alt*.9*dt*step(-1.,e);
 if(uSal.w>0.){vec2 h=p.xz-uSal.xy;float d=length(h*vec2(.62,1.));e+=(max(e,3.8)-e)*sat(exp(-pow((d-uSal.z)/12.,2.))*(1.-smoothstep(uNivel-6.,uNivel+16.,p.y))*uSal.w*(textureLod(uR,vec3(h/70.,.7),0.).g*2.2-.2));}
 if(uDedo.z>0.){vec2 A=uTrazo.xy,B=uTrazo.zw,g=B-A,h=p.xz-A;float k=sat(dot(h,g)/max(dot(g,g),1e-4));vec2 d=h-g*k;float R=uDedo.w;e+=(min(e,-1.4)-e)*exp(-dot(d,d)/(R*R)*1.3)*(1.-exp(-9.*dt*uDedo.z));}
 vec3 di=s.yzw+(u-vec3(uViento.x,0,uViento.y)*.5)*dt;di+=(vec3(dM.x,0,dM.y)-di)*(1.-exp(-.16*dt));di*=min(1.,48./max(length(di),1.));o=vec4(clamp(e,-1.7,4.2),di);}`,
  TECHO: `in vec2 uv;out vec4 o;void main(){ivec2 c=ivec2(gl_FragCoord.xy);float h=-99.;for(int y=0;y<uNN.y;y++)if(texelFetch(uMa,ivec2(y%uTT.x,y/uTT.x)*uNN.xz+c,0).x>-1.05)h=float(y);o=vec4(h<0.?-99.:uVO.y+(h+2.)*uVC,0,0,1);}` };

export function humo(g, nivel, tri) {
  const p = {}; for (const k in F) p[k] = programa(g, TRI, COM + F[k]);
  let c, n, tx, tt, w, h, V, P, M, C, R, tT, fT, hecho = -1, v, m, k, O, nueva;
  function monta(q) {
    if (hecho >= 0) { for (const x of [...V, ...P, ...M, C, R]) { g.deleteTexture(x.t); g.deleteFramebuffer(x.f); } g.deleteTexture(tT); g.deleteFramebuffer(fT); }
    hecho = q; c = TAM[q]; n = LADOS.map(l => Math.round(l / c)); tx = Math.max(1, Math.round(Math.sqrt(n[1] * n[2] / n[0]))); tt = [tx, Math.ceil(n[1] / tx)]; w = n[0] * tx; h = n[2] * tt[1];
    const par = () => [0, 1].map(() => { const t = media(g, w, h); return { t, f: marco(g, [t]) }; }); V = par(); P = par(); M = par(); [C, R] = par(); tT = textura(g, n[0], n[2], g.RGBA16F, g.RGBA, g.HALF_FLOAT); fT = marco(g, [tT]); v = m = k = 0; O = [0, 0, 0]; nueva = 1; }
  monta(nivel); let nn = n;
  const pasa = (q, f, u) => { g.bindFramebuffer(g.FRAMEBUFFER, f); q.usa(u); tri(); };
  const yo = { peso: 0, baja(q) { nivel = q; },
    u: () => ({ uVol: M[m].t, uVT: tT, uVO: O, uVC: c, uNN: nn, uTT: tt, uVW: yo.peso }),
    // Escena nueva: se vacía, y es el momento de cambiar de tamaño si ha bajado la calidad
    limpia(alto) { if (hecho !== nivel) monta(nivel); nn = [n[0], Math.min(n[1], Math.ceil(alto / c)), n[2]]; nueva = 1; for (const x of [...V, ...P]) { g.bindFramebuffer(g.FRAMEBUFFER, x.f); g.clearBufferfv(g.COLOR, 0, [0, 0, 0, 0]); } },
    // centro: dónde debe estar la caja; b: las piezas del cuerpo, ahora y a qué velocidad; f: lo que pasa este cuadro
    paso(dt, centro, base, b, f) {
      const antes = nueva ? null : O; O = [0, 1, 2].map(i => i === 1 ? base : Math.round((centro[i] - LADOS[i] / 2) / c) * c);
      const u = { ...f, dt, uVO: O, uVA: antes || O, uVC: c, uNN: nn, uTT: tt, uVW: 1, uNueva: nueva }; g.disable(g.DEPTH_TEST); g.viewport(0, 0, w, n[2] * Math.ceil(nn[1] / tx));
      pasa(p.CUERPO, C.f, { ...u, uPa: b.A, uPb: b.B, uVa: b.VA, uVb: b.VB });
      pasa(p.REMOLINO, R.f, { ...u, uVel: V[v].t });
      pasa(p.EMPUJA, V[1 - v].f, { ...u, uVel: V[v].t, uCu: C.t, uMa: M[m].t, uRo: R.t }); v = 1 - v;
      // La presión arranca de la del cuadro anterior: así bastan la mitad de vueltas
      pasa(p.DIVERGE, P[1 - k].f, { ...u, uVel: V[v].t, uP: P[k].t, uPaso: O.map((q, i) => Math.round((q - u.uVA[i]) / c)) }); k = 1 - k; for (let i = 0; i < GIROS[hecho]; i++) { pasa(p.PRESION, P[1 - k].f, i ? { uP: P[k].t } : { ...u, uP: P[k].t }); k = 1 - k; }
      pasa(p.ENDEREZA, V[1 - v].f, { ...u, uVel: V[v].t, uCu: C.t, uP: P[k].t }); v = 1 - v;
      pasa(p.MASA, M[1 - m].f, { ...u, uVel: V[v].t, uCu: C.t, uMa: M[m].t }); m = 1 - m; nueva = 0;
      g.viewport(0, 0, n[0], n[2]); pasa(p.TECHO, fT, { ...u, uMa: M[m].t }); } };
  return yo;
}
