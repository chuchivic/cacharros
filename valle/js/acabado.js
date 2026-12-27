// El acabado: halo de luz, última mano de pincel, tono, papel y viñeta.
import { TRIANGULO } from './glsl.js';
const PLANO = `out vec2 uv;\n${TRIANGULO.replace('LEJOS', '0.')}`;

/** Halo: baja a la mitad cinco veces y vuelve a subir. */
export const BAJA = {
  vs: PLANO,
  fs: `precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec4 paso;
void main(){vec2 e=paso.xy;vec3 c=texture(uA,uv).rgb*4.;c+=texture(uA,uv+e).rgb+texture(uA,uv-e).rgb+texture(uA,uv+vec2(e.x,-e.y)).rgb+texture(uA,uv+vec2(-e.x,e.y)).rgb;c/=8.;
  if(paso.z>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(paso.z,paso.z+.9,m);c=min(c,vec3(6.));}o=vec4(c,1.);}`,
};
export const SUBE = {
  vs: PLANO,
  fs: `precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uA,uB;uniform vec4 paso;
void main(){vec2 e=paso.xy;vec3 c=texture(uA,uv+vec2(-2.*e.x,0.)).rgb+texture(uA,uv+vec2(2.*e.x,0.)).rgb+texture(uA,uv+vec2(0.,2.*e.y)).rgb+texture(uA,uv-vec2(0.,2.*e.y)).rgb;
  c+=2.*(texture(uA,uv+e).rgb+texture(uA,uv-e).rgb+texture(uA,uv+vec2(e.x,-e.y)).rgb+texture(uA,uv+vec2(-e.x,e.y)).rgb);o=vec4(c/12.*paso.z+texture(uB,uv).rgb,1.);}`,
};

export const ACABADO = {
  vs: PLANO,
  fs: `in vec2 uv;out vec4 o;uniform sampler2D uEscena,uBrillo;uniform vec4 lienzo,mano;
vec3 tono(vec3 c){                                              // deja los medios como se pintaron y recoge las luces sin quemarlas
  const float a=.56;vec3 h=a+(1.-a)*(1.-exp(-(c-a)/(1.-a)));return mix(c,h,step(a,c));
}
void main(){
  // última mano: cada pincelada del lienzo toma un poco del color de su centro, y así los bordes quedan pintados y no recortados
  vec2 q=gl_FragCoord.xy/lienzo.y*1.1;vec4 a=textureLod(uTrazos,vec3(q*1.55,0.),0.),b=textureLod(uTrazos,vec3(q*.8+.43,1.),0.);
  vec2 da=(a.xy*2.-1.),db=(b.xy*2.-1.),esc=vec2(lienzo.y/lienzo.x,1.);
  vec2 u=uv+(da*mano.x+db*mano.y)*esc;
  vec3 c=textureLod(uEscena,u,0.).rgb,c0=textureLod(uEscena,uv,0.).rgb;
  float dif=dot(abs(c-c0),vec3(.4));c=mix(c0,c,mano.z);
  vec3 br=textureLod(uBrillo,uv,0.).rgb;c+=br*.16;
  c*=mGrado.x;
  float l=dot(c,vec3(.25,.62,.13));c=mix(vec3(l),c,mGrado.y);
  c*=1.+((a.w-.5)*.030+(b.w-.5)*.024+(a.z-.5)*.016)*mano.w;
  vec2 v=uv-.5;c*=1.-dot(v,v)*.34;
  c=tono(max(c,0.));
  c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  float pa=textureLod(uRuido,gl_FragCoord.xy/lienzo.y*3.4,0.).b*.6+textureLod(uRuido,gl_FragCoord.xy/lienzo.y*4.22,0.).a*.4;c+=(pa-.5)*.016*mano.w;
  c+=(azar2(gl_FragCoord.xy+17.)-.5)/255.;o=vec4(c,1.);
}`,
};
