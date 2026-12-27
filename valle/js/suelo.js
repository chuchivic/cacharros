// El material del terreno: prado, bosque lejano, roca, orilla, hojarasca, escarcha y nieve, todo a pinceladas.
import { AL_CENTRO, SUELO } from './glsl.js';
import { CABANA } from './terreno.js';
import { EJE } from './cabana.js';

export const TERRENO = {
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec4 n;layout(location=2) in vec4 m;out vec3 vP;out vec3 vN;out vec4 vM;
void main(){
  vec3 P=p;vec4 cv=cieloVisto(P);float r=textureLod(uRuido,P.xz/23.,0.).g*.55+textureLod(uRuido,P.xz/140.,0.).r*.45;
  float lej=length(P.xz),e=manto(P.y,r,cv.g,1.)*smoothstep(mRio.x-.05,mRio.x+.7,P.y);if(lej<150.)e*=abierto(P);P.y+=e*mNieve.y*(1.-.6*m.x)*(.75+.5*textureLod(uRuido,P.xz/9.,0.).g);
  vP=P;vN=mix(n.xyz,vec3(0,1,0),e*mNieve.y*.7*smoothstep(400.,60.,lej));vM=m;gl_Position=vVP*vec4(P,1.);
}`,
  fs: `in vec3 vP;in vec3 vN;in vec4 vM;out vec4 o;${AL_CENTRO}${SUELO}
const vec2 CASA=vec2(${CABANA.map((v) => v.toFixed(2))}),CASAU=vec2(${EJE.U[0]},${EJE.U[2]}),CASAV=vec2(${EJE.V[0]},${EJE.V[2]});
void main(){
  if(vPlano.x>.5&&vP.y<vPlano.y-.03)discard;
  vec2 uv=proy(vP);float dist=length(vP-vOjo.xyz);vec3 N=normalize(vN);float pend=1.-N.y;
  Trazo t=trazo(uv,pend>.22?0.:1.,1.),g=trazo(uv+.37,0.,.5);
  vec3 P=alCentro(vP,uv,t.d*.9+g.d*.25,46.);float duda=t.id-.5,lejos=smoothstep(180.,620.,dist),muy=smoothstep(900.,2600.,dist);P=mix(P,vP,muy);
  float r1=mix(textureLod(uRuido,P.xz/23.,0.).g,textureLod(uRuido,P.xz/370.+.1,0.).g,smoothstep(260.,1400.,dist)),r2=mix(textureLod(uRuido,P.xz/140.,0.).r,textureLod(uRuido,P.xz/900.+.4,0.).r,muy),r3=textureLod(uRuido,P.xz/610.,0.).g;
  float al=P.y,sobre=al-mRio.x;vec4 cv=cieloVisto(P);
  // --- pigmento
  vec3 c=colorPrado(P,vM);c=mix(c,dia(F_alto,(r2-.5)*20.).rgb,smoothstep(60.,330.,al+(r2-.5)*160.));
  float copaS=smoothstep(.08,.35,vM.y+(t.id-.5)*.3);
  vec3 abeto=mix(dia(F_abeto,0.).rgb,dia(F_abetoLuz,0.).rgb,.10+.35*t.cerda);vec4 mo=dia(F_monte,((g.id-.5)*30.+(t.id-.5)*12.)*mix(1.,.45,smoothstep(700.,2200.,dist)));
  vec3 copa=mix(mo.rgb*(.75+.5*t.cerda),abeto,smoothstep(.30,.80,r3*.6+r1*.35+smoothstep(80.,420.,al)*.40+duda*.30));
  c=mix(c,mix(dia(F_sotobosque,0.).rgb*(.8+.4*r1),copa,lejos),copaS);
  float roca=smoothstep(.27,.47,pend+(r1-.5)*.16+duda*.10)*smoothstep(16.,60.,al);roca=max(roca,smoothstep(430.,700.,al+(r2-.5)*300.)*smoothstep(.10,.26,pend+duda*.08));
  vec3 cr=dia(F_roca,0.).rgb*(.72+.5*r1+.22*(t.cerda-.5));cr=mix(cr,cr*vec3(1.12,.98,.86),r2);c=mix(c,cr,roca);
  c=mix(c,vec3(.235,.165,.100)*(.8+.45*r1),vM.x*.86);
  float gr=smoothstep(.95,.30,sobre+(r1-.5)*.5)*step(.35,vM.z)*(1.-lejos);c=mix(c,mix(vec3(.23,.21,.18),vec3(.36,.33,.28),t.id)*(.75+.5*r1),gr*.9);
  float hj=hojarasca(P);if(hj>0.){vec3 h=dia(F_cerezo,(t.id-.5)*40.).rgb*(.7+.5*t.cerda);h=mix(h,vec3(.17,.105,.07),mNieve2.z*.8);c=mix(c,h,sat(hj*1.5-.6*t.id)*.85*(1.-.7*mNieve2.z));}
  c*=mix(.45,1.,smoothstep(.0,.26,sobre));                     // mojado junto al agua
  c*=mix(vec3(1.),vec3(.72,.74,.78),mClima.x*.7);
  c=mix(c,vec3(.62,.68,.74),mNieve2.y*.5*smoothstep(.25,.75,r1+duda*.4)*(1.-roca*.6));
  // --- nieve
  float ni=manto(al-roca*pend*60.,r1*.55+r2*.45+duda*.16,cv.g,1.);
  ni*=smoothstep(.02,.55,sobre+duda*.1)*(1.-.35*vM.x*smoothstep(.2,.9,r1+duda*.3)*smoothstep(.40,.12,mNieve.y))*(1.-roca*smoothstep(.36,.58,pend+(r1-.5)*.3+duda*.14)*.95)*(1.-.55*copaS*lejos*smoothstep(.25,.65,mix(t.cerda,t.id,muy)));
  if(dist<170.)ni*=mix(.10,1.,smoothstep(.15,.85,abierto(vP)+duda*.25));
  // --- luz
  float s=solRelieve(P,duda*3.2*lejos)*sombraNube(P);if(dist<190.&&s>0.)s*=sombraCerca(P+N*.09,2.2);
  float ao=mix(.62,1.,cv.r*cv.r)*mix(1.,.62,copaS*(1.-lejos));ao*=1.-.42*exp(-dot(P.xz-ARBOL,P.xz-ARBOL)/5.);
  vec3 L=ilumina(c,N,s,ao,duda);
  // ventisqueros: ondas suaves que el sol bajo descubre
  vec2 q1=P.xz/19.+.2,q2=P.xz/5.3;float e1=.035,b0=textureLod(uRuido,q1,0.).g+textureLod(uRuido,q2,0.).r*.22,bx=textureLod(uRuido,q1+vec2(e1,0.),0.).g+textureLod(uRuido,q2+vec2(e1*3.6,0.),0.).r*.22,bz=textureLod(uRuido,q1+vec2(0.,e1),0.).g+textureLod(uRuido,q2+vec2(0.,e1*3.6),0.).r*.22;
  vec3 Nn=normalize(mix(N,vec3(0,1,0),.12)+vec3(b0-bx,0.,b0-bz)*.30*smoothstep(300.,40.,dist));vec3 bl=nevado(Nn,s,ao*1.02,duda*.34);
  bl+=mLuzC.rgb*s*.22*step(.993,azar2(floor(vP.xz*(dist<40.?26.:9.))))*smoothstep(90.,20.,dist);
  L=mix(L,bl,smoothstep(.30,.62,ni+(t.cerda-.5)*.14));
  if(mVentana.x>.004&&dist<130.){vec2 w=P.xz-CASA,k=vec2(dot(w,CASAU),dot(w,CASAV)-3.1);float z=max(k.y,0.);
    float f=(exp(-pow((k.x+2.55)/(1.1+.45*z),2.))+exp(-pow((k.x-1.75)/(1.1+.45*z),2.)))*step(-.1,k.y)*exp(-z*.34)*smoothstep(-.1,.7,k.y);
    L+=mix(c,vec3(.80,.85,.93),smoothstep(.30,.62,ni))*vec3(1.75,.80,.26)*f*mVentana.x*.62;}
  float blanda=1.-.55*smoothstep(.30,.62,ni);L*=1.+(duda*.13+(t.cerda-.5)*.10+(g.id-.5)*.06)*blanda;
  o=vec4(aire(L,vP),1.);
}`,
};
