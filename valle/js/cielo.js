// El cielo: degradado, sol, luna, estrellas y nubes. Las nubes se marchan a baja resolución y se pintan a pinceladas al ponerlas.
import { TRIANGULO, POLO } from './glsl.js';

const AZ = 64, E0 = -1, E1 = 46;                                // lo que abarca el lienzo de las nubes, en grados
export const NUBE_UV = `
vec2 uvNube(vec3 d){return vec2(degrees(atan(d.x,-d.z))/${(2 * AZ).toFixed(1)}+.5,(degrees(asin(clamp(d.y,-1.,1.)))-(${E0}.))/${(E1 - E0).toFixed(1)});}
`;

/** Ruido en volumen, una rodaja por pasada. r: algodón (perlin con worley), g y b: coliflor mediana y fina, a: perlin. */
export const RUIDO3 = {
  vs: `out vec2 uv;\n${TRIANGULO.replace('LEJOS', '0.')}`,
  fs: `precision highp float;precision highp int;in vec2 uv;out vec4 o;uniform float z;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec3 c){return vec3(pcg(uvec3(c)))/4294967295.;}
float worley(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float m=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c),d=g+h3(mod(i+g+n,n)+n*7.)-f;m=min(m,dot(d,d));}return 1.-min(1.,sqrt(m));}
float gr(vec3 c,vec3 f,float n){vec3 g=h3(mod(c+n,n)+n*3.+50.)*2.-1.;return dot(normalize(g+1e-4),f);}
float perlin(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0,1);
  return mix(mix(mix(gr(i,f,n),gr(i+e.yxx,f-e.yxx,n),u.x),mix(gr(i+e.xyx,f-e.xyx,n),gr(i+e.yyx,f-e.yyx,n),u.x),u.y),mix(mix(gr(i+e.xxy,f-e.xxy,n),gr(i+e.yxy,f-e.yxy,n),u.x),mix(gr(i+e.xyy,f-e.xyy,n),gr(i+e.yyy,f-e.yyy,n),u.x),u.y),u.z);}
void main(){vec3 p=vec3(uv,z);
  float pf=perlin(p,3.)*.57+perlin(p,6.)*.29+perlin(p,12.)*.14,w1=worley(p,4.)*.6+worley(p,8.)*.27+worley(p,16.)*.13,w2=worley(p,8.)*.62+worley(p,16.)*.38,w3=worley(p,16.)*.6+worley(p,30.)*.4;
  pf=clamp(pf*1.15+.5,0.,1.);float pw=clamp((pf-(1.-w1)*.62)/(1.-(1.-w1)*.62),0.,1.);o=vec4(pw,w2,w3,pf);}`,
};

export const NUBES = {
  vs: `out vec2 uv;\n${TRIANGULO.replace('LEJOS', '0.')}`,
  fs: `in vec2 uv;out vec4 o;uniform sampler3D uRuido3;uniform vec4 pasos;
const float BASE=1250.;
float techo;
float cobertura(vec2 p){
  vec2 q=p+mNube.yw;float n=textureLod(uRuido,q/26000.,0.).r*.66+textureLod(uRuido,q/11000.+.4,0.).g*.34;
  float c=smoothstep(1.-mNubeL.w*1.04,1.34-mNubeL.w*.98,n);
  c*=mix(smoothstep(2600.,8200.,length(p)),1.,smoothstep(.5,.8,mNubeL.w));       // cielo despejado arriba: las nubes, hacia el fondo
  float z=p.y+mTor.y;                                           // la tormenta ocupa diez kilómetros detrás de su frente
  float t=mTor.x*smoothstep(900.,-1500.,z+(n-.5)*1800.)*(1.-smoothstep(-7600.,-10000.,z+(n-.5)*2600.));
  return max(c,t*1.05);
}
float densidad(vec3 p,float cov,float fino){
  float h=(p.y-BASE)/(techo-BASE);if(h<0.||h>1.)return 0.;
  // la altura de cada nube la da lo ancha que es: así salen cúpulas y no columnas
  vec3 q=(p+vec3(mNube.y,mNube.z,mNube.w))/vec3(5600.,5000.,5600.);
  float d=cov*1.12-pow(h,1.25)*.98-.06;if(d<=-.05)return 0.;
  d=d*1.55-(1.-textureLod(uRuido3,q,0.).r)*.62;d*=smoothstep(0.,.05,h);if(d<=0.)return 0.;
  float e=textureLod(uRuido3,q*3.3+.13,0.).g*.64+textureLod(uRuido3,q*7.9,0.).b*.36;d-=(1.-e)*mix(.40,.26,h)*fino;
  return clamp(d*4.6,0.,1.);
}
/** La torre: una pared de nube de ocho kilómetros que viene de detrás de las montañas. F = distancia de su frente. */
float torre(vec3 p,float F,float fino){
  float h=(p.y-950.)/8200.;if(h<0.||h>1.)return 0.;float w=(-p.z-F)/10000.;
  float n=textureLod(uRuido,vec2(p.x,p.z*.5+F*.5)/30000.+.1,0.).r,m=textureLod(uRuido,vec2(p.x,p.z+F)/9000.+.3,0.).g;
  float alto=(.26+.74*exp(-pow((p.x-5200.)/9000.,2.)))*(.74+.36*n)*smoothstep(-.10,.40,w+.14*(m-.5))*(1.-.5*smoothstep(.8,1.05,w));
  vec3 q=p+vec3(0.,0.,F);float d=(alto-h)*2.7-(1.-textureLod(uRuido3,q/vec3(9500.,8200.,9500.),0.).r)*.72;d*=smoothstep(0.,.03,h);if(d<=0.)return 0.;
  float e=textureLod(uRuido3,q/3100.,0.).g*.62+textureLod(uRuido3,q/1250.,0.).b*.38;d-=(1.-e)*.46*fino;return clamp(d*3.6,0.,1.);
}
void main(){
  float az=radians((uv.x*2.-1.)*${AZ}.),el=radians(mix(${E0}.,${E1}.,uv.y));vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  techo=mix(1900.,3300.,mNube.x);
  float e=max(d.y,.012),t0=BASE/e,t1=min(techo/e,34000.);if(mNubeL.w+mTor.x<.02){o=vec4(0.);return;}
  int N=int(pasos.x);float dt=(t1-t0)/float(N);float T=1.;vec3 c=vec3(0.);float moja=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=t0+dt*moja;
  vec3 L=mLuzC.w>.001?mLuz.xyz:normalize(vec3(-.4,.8,-.3));L.y=max(L.y,.10);L=normalize(L);
  float contra=pow(sat(dot(d,mSol.xyz)*.5+.5),5.),cara=mix(1.,.34,smoothstep(.25,-.55,dot(d,L)));
  if(t0<t1)for(int i=0;i<N;i++){
    vec3 p=d*t;float cov=cobertura(p.xz);
    if(cov>.01){float ro=densidad(p,cov,1.);
      if(ro>.004){
        float s=0.;for(int k=1;k<=3;k++){vec3 q=p+L*(float(k)*float(k)*130.);s+=densidad(q,cov,.4)*float(k);}
        float h=sat((p.y-BASE)/(techo-BASE));
        float luz=exp(-s*.85*cara)*.86+.14*smoothstep(0.,.6,h);luz=mix(luz,smoothstep(.08,.74,luz),.75);luz*=mix(.55,1.,smoothstep(0.,.16,h));
        vec3 b=mix(mNubeS.rgb,mNubeL.rgb,luz*(1.-.72*mNubeS.w));b*=mix(1.,.40+.35*h,mNubeS.w*cov);
        b+=mHalo.rgb*mHalo.w*contra*exp(-s*1.6)*.45*(1.-mNubeS.w);
        b=mix(b,b*vec3(.52,.56,.64),mTor.x*smoothstep(900.,-1500.,p.z+mTor.y));b+=vec3(.75,.8,1.)*mTor.z*exp(-pow((degrees(az)-mTor.w)/13.,2.))*(.4+ro)*.5;
        float a=1.-exp(-ro*dt*.0105);b=mix(b,mix(mHoriz.rgb,mAire.rgb,.4),1.-exp(-t*.000034));
        c+=T*a*b;T*=1.-a;if(T<.012)break;
      }}
    t+=dt;
  }
  if(mTor.x>.002&&d.z<-.05&&d.y>.004&&T>.02){
    float F=mTor.y,iz=-1./d.z,ta=max(max(F,300.)*iz,950./d.y),tb=min((F+10000.)*iz,9150./d.y);
    if(tb>ta){int M=int(pasos.x*.75);float s=(tb-ta)/float(M),u=ta+s*moja;
      for(int i=0;i<M;i++){vec3 p=d*u;float ro=torre(p,F,1.);
        if(ro>.004){
          float so=0.;for(int k=1;k<=3;k++)so+=torre(p+L*float(k*k)*430.,F,.5)*float(k);
          float h=(p.y-950.)/8200.,luz=exp(-so*.75);luz=mix(luz,smoothstep(.05,.7,luz),.8)*smoothstep(-.05,.45,h);
          vec3 b=mix(mix(mNubeS.rgb*vec3(.40,.45,.56),mNubeS.rgb*.9,smoothstep(.05,.75,h)),mNubeL.rgb*1.04,luz);
          b+=mHalo.rgb*mHalo.w*contra*exp(-so*1.3)*.35;b+=vec3(.78,.82,1.)*mTor.z*exp(-pow((degrees(az)-mTor.w)/9.,2.))*exp(-pow((h-.32)/.24,2.))*(.35+ro)*.75;
          b=mix(b,mix(mHoriz.rgb,mAire.rgb,.5),1.-exp(-u*.0000125));float a=(1.-exp(-ro*s*.0052))*smoothstep(0.,.35,mTor.x);c+=T*a*b;T*=1.-a;if(T<.012)break;}
        u+=s;}}
  }
  float borde=smoothstep(0.,.03,d.y);o=vec4(c,1.-T)*borde;
}`,
};

export const CIELO = {
  vs: `out vec2 uv;\n${TRIANGULO.replace('LEJOS', '1.')}`,
  fs: `in vec2 uv;out vec4 o;uniform sampler2D uNubes;${NUBE_UV}
const vec3 POLO=vec3(${POLO.map((x) => x.toFixed(5)).join(',')});
vec3 gira(vec3 d,float a){float c=cos(a),s=sin(a);return d*c+cross(POLO,d)*s+POLO*dot(POLO,d)*(1.-c);}
float capaEstrellas(vec3 d,float N,float cuantas,float tam,float px){
  vec3 a=abs(d);vec2 q;float k;if(a.x>a.y&&a.x>a.z){q=d.yz/a.x;k=d.x>0.?1.:2.;}else if(a.y>a.z){q=d.xz/a.y;k=d.y>0.?3.:4.;}else{q=d.xy/a.z;k=d.z>0.?5.:6.;}
  q*=N;vec2 i=floor(q);vec3 h=azar3(vec3(i,k+N));if(h.z>cuantas)return 0.;
  float m=h.z/cuantas,l=length(q-i-(.2+.6*h.xy)),r=tam*(.55+.9*m*m*m)*N*px;
  float luz=.35+.65*m*m*m;luz*=.82+.18*sin(mTiempo.z*(1.1+2.*h.x)+h.y*40.);return luz*smoothstep(r,r*.35,l);
}
void main(){
  vec4 w=vInv*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(w.xyz/w.w-vOjo.xyz);
  vec2 p=d.xy/max(-d.z,.08);Trazo g=trazo(p+vec2(.17,.31),0.,.42),f=trazo(p+vec2(.41,.13),0.,.95);
  vec3 dp=normalize(vec3(p+g.d*.85,-1.)),df=normalize(vec3(p+f.d*.42+g.d*.06,-1.));if(d.z>-.08){dp=d;df=d;}
  vec3 c=cieloBase(dp);c*=1.+(g.id-.5)*.045+(g.cerda-.5)*.035;
  float noche=smoothstep(-6.,-15.,mSol.w);
  if(noche>0.){
    float giro=6.2831853*(mTiempo.y/24.+mTiempo.x/365.),px=vRes.z;vec3 e=gira(d,-giro);
    float n=capaEstrellas(e,62.,.40,1.05,px)*.85+capaEstrellas(e,38.,.45,1.25,px)+capaEstrellas(e,15.,.5,2.0,px)*1.3;
    // la Vía Láctea, una banda pintada
    vec3 ep=gira(normalize(mix(d,df,.55)),-giro),eje=normalize(vec3(.42,.35,-.84));float b=dot(ep,eje),lar=atan(ep.x,ep.z);float v=textureLod(uRuido,vec2(lar*.55,b*1.3),0.).r*.6+textureLod(uRuido,vec2(lar*1.7,b*3.6),0.).g*.4;
    float via=exp(-b*b*17.)*smoothstep(.18,.95,v)*(1.-.55*exp(-pow((b+.03)*13.,2.))*smoothstep(.3,.7,v));
    float claro=(1.-.85*mLuzC.w)*smoothstep(.02,.22,d.y);
    c+=(vec3(.86,.92,1.)*n*.95+mix(vec3(.15,.21,.42),vec3(.36,.42,.60),v)*via*.34)*noche*claro;
  }
  // el sol y la luna, dos redondeles de pincel
  float bs=acos(clamp(dot(d,mSol.xyz),-1.,1.))*57.29578,sale=smoothstep(-1.5,.5,mSol.w);
  c+=(mix(mHalo.rgb,vec3(1.),.45)*2.4)*smoothstep(1.02+(f.id-.5)*.10,.90,bs)*sale;c+=mHalo.rgb*exp(-bs*.55)*.55*sale*mHalo.w;
  float bl=acos(clamp(dot(d,mLuna.xyz),-1.,1.))*57.29578,hay=smoothstep(-2.,1.5,degrees(asin(mLuna.y)))*(1.-.82*smoothstep(-6.,6.,mSol.w));
  if(bl<9.){
    vec3 z=mLuna.xyz,x=normalize(cross(vec3(0,1,0),z)),y=cross(z,x);vec2 q=vec2(dot(d,x),dot(d,y))*57.29578/1.18;float r2=dot(q,q);
    if(r2<1.1){vec3 nn=vec3(q,sqrt(max(0.,1.-r2)));float a=mLuna.w*6.2831853;vec3 ls=vec3(-sin(a),0.,-cos(a));
      float mar=textureLod(uRuido,q*.12+.2,0.).g,ilu=smoothstep(-.05,.16,dot(nn,ls)+(f.id-.5)*.05);
      vec3 lu=mix(vec3(1.02,.98,.88),vec3(.74,.76,.80),smoothstep(.45,.8,mar)*.65);float dis=smoothstep(1.02,.94,sqrt(r2));c=mix(c,mix(c*1.12+.01,lu*1.25,ilu),dis*hay);}
    c+=vec3(.55,.66,.9)*exp(-bl*.62)*.34*hay*(.12+.88*(1.-cos(mLuna.w*6.2831853))*.5);
  }
  vec2 un=uvNube(df),ue=1.3/vec2(textureSize(uNubes,0));vec4 n=(textureLod(uNubes,un,0.)*2.+textureLod(uNubes,un+ue*vec2(1.,.5),0.)+textureLod(uNubes,un+ue*vec2(-.5,1.),0.)+textureLod(uNubes,un-ue*vec2(1.,.5),0.)+textureLod(uNubes,un+ue*vec2(.5,-1.),0.))/6.;n.rgb*=1.+(f.id-.5)*.05+(f.cerda-.5)*.05;c=c*(1.-n.a)+n.rgb;
  if(mTor.x>.002&&d.y>0.){                                      // cortinas de lluvia bajo la tormenta
    float iz=1./max(-d.z,.2),tA=max(mTor.y,0.)*iz,tB=min((mTor.y+5000.)*iz,1050./max(d.y,.01)),largo=max(tB-tA,0.);
    float v=textureLod(uRuido,vec2((dp.x*iz+dp.y*.22)*2.1+.3,.2),0.).g;c=mix(c,mNubeS.rgb*vec3(.50,.55,.64)*mix(.72,1.12,v)*mix(1.16,.58,smoothstep(.03,.44,dp.y+(v-.5)*.12)),(1.-exp(-largo*(.30+1.2*v)/1900.))*mTor.x*.95);}
  // junto al horizonte el cielo es ya aire del valle
  if(mNieblaC.w>.0005||mClima.w>0.)c=mix(c,mix(mNieblaC.rgb,mHalo.rgb,.35*pow(sat(dot(d,mSol.xyz)*.5+.5),8.)*mHalo.w),sat(mClima.w*.72+(1.-exp(-mNieblaC.w*mNiebla.y*exp(-vOjo.y/mNiebla.y)/max(d.y,.02)))));
  o=vec4(max(c,0.),1.);
}`,
};
