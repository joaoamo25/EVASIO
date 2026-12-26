const a=`
uniform float timedRun;
uniform vec4 cars[6];
uniform vec4 lampOutput[7];
uniform vec3 axes[6];
uniform float brakePower,lampsOn;
uniform vec4 crashLight;
vec3 localLight(vec3 w,vec3 p,vec3 axis,float brake,float lamps,float grain,vec4 bulbs,out float ao){
  vec3 delta=w-p;
  vec2 q=vec2(dot(delta.xz,vec2(-axis.z,axis.x)),dot(delta.xz,axis.xz));
  float d=abs(q.x);
  float mask=1.-smoothstep(.73,1.5,length(max(abs(q)-vec2(.12,1.25),vec2(0))));
  float blob=(1.-smoothstep(.52,1.26,d))*(1.-smoothstep(1.43,2.52,abs(q.y)));
  float contact=(1.-smoothstep(.76,1.14,d))*(1.-smoothstep(1.742,2.351,abs(q.y)));
  ao=(1.-.91*blob)*(1.-.48*mask)*(1.-.697*contact);
  // Project the roof, haunches and the tyre contact patches onto the road.
  vec2 light=vec2(dot(sun.xz,vec2(-axis.z,axis.x)),dot(sun.xz,axis.xz));
  vec2 top=abs(q+light*2.166);
  vec2 belt=abs(q+light*1.418);
  float roof=(1.-smoothstep(.587,1.212,top.x))*(1.-smoothstep(.826,1.992,top.y));
  float flanks=(1.-smoothstep(.79,1.321,belt.x))*(1.-smoothstep(1.563,2.445,belt.y));
  ao*=1.-.507*(1.-under)*(1.-rainCloud)*max(roof,flanks);
  float rr=d-.724+grain*.08;
  float fall=exp(-abs(q.y+2.25)*1.46);
  float streak=exp(-abs(q.y+2.644)*.596-rr*rr*23.42);
  vec3 tail=vec3(1.,.049,.021)*(fall*exp(-rr*rr*4.)+.39*streak)*(.187+.591*brake);
  vec3 head=vec3(1.,.943,.788)*(.088+.56*lamps);
  float cone=smoothstep(1.1,3.8,q.y)*(1.-smoothstep(5.,34.,q.y))*exp(-rr*rr/(.27+q.y*q.y*.037));
  // Light from the far lamp fades into each cone as the beams overlap.
  float overlap=.215+.134*max(0.,q.y);
  float project=smoothstep(-overlap,overlap,q.x);
  float rear=smoothstep(-.446,.446,q.x);
  return tail*mix(bulbs.z,bulbs.w,rear)+head*cone*mix(bulbs.x,bulbs.y,project);
}
`,o=`
uniform int reflexos;
// Risco de luz no asfalto molhado: lóbulo GGX com pico 1 em volta da normal do piso. Em ângulo rasante
// ele estica sozinho na direção de quem olha, que é o que se vê num asfalto molhado de verdade.
float risco(vec3 p,vec3 n,vec3 v,vec3 luz,float a2){
  vec3 q=luz-p;
  float d2=dot(q,q);
  vec3 L=q*inversesqrt(d2),h=normalize(L+v);
  float nh=dot(n,h),k=a2/(nh*nh*(a2-1.)+1.);
  float vh=1.-sat(dot(v,h)),f=vh*vh;
  return k*k*(.05+.95*f*f*vh)*sat(dot(n,L)*22.)/(1.+d2*.0011);
}
// Lanterna ou farol de um carro. Escolhe a lâmpada mais perto do reflexo, uma conta só por carro.
vec3 riscoCarro(vec3 p,vec3 n,vec3 v,vec3 car,vec3 axis,float brake,vec4 bulbs,float a2){
  vec3 rel=p-car,lado=vec3(-axis.z,0.,axis.x),R=reflect(-v,n);
  float s=dot(rel,axis),ra=dot(R,axis);
  bool tras=s<-1.9;
  if(!tras&&s<1.7)return vec3(0.);
  float plano=tras?-2.18:1.95;
  float t=max(0.,(plano-s)/(abs(ra)>.02?ra:.02));
  float x=dot(rel+R*t,lado);
  x=(x<0.?-1.:1.)*clamp(abs(x),tras?.30:.55,.74);
  float viva=x<0.?(tras?bulbs.z:bulbs.x):(tras?bulbs.w:bulbs.y);
  float r=risco(p,n,v,car+axis*plano+lado*x+vec3(0.,tras?.80:.66,0.),a2)*viva;
  return tras?vec3(1.,.075,.035)*(r*(1.25+1.5*brake)):vec3(1.,.94,.84)*(r*2.9*max(lampsOn,.0));
}
// P no mundo, n normal do piso já com o miúdo do asfalto, v para o olho, x lateral e d ao longo da pista,
// filme quanto de água (0 a 1,3), a2 rugosidade ao quadrado (.03 úmido, .003 poça), dentro 1 no túnel.
vec3 riscos(vec3 P,vec3 n,vec3 v,float dist,float x,float d,float filme,float a2,float dentro){
  vec3 luz=riscoCarro(P,n,v,playerPos,playerDir,brakePower,lampOutput[0],a2);
  for(int i=0;i<4;i++){
    float w=sirens[i].w;
    if(w!=0.)luz+=sirenCor(w)*(risco(P,n,v,sirens[i].xyz,a2*1.6)*abs(w)*giro*3.4);
  }
  if(reflexos>1)for(int i=0;i<6;i++){
    vec3 q=cars[i].xyz-P;
    if(dot(q,q)<4900.)luz+=riscoCarro(P,n,v,cars[i].xyz,axes[i],cars[i].w,lampOutput[i+1],a2);
  }
  if(postes.w>0.){
    // Mesma conta no referencial da pista, para o poste mais perto do ponto refletido: custa um só.
    vec3 lado=vec3(-playerDir.z,0.,playerDir.x),vv=vec3(dot(v,lado),v.y,dot(v,playerDir));
    vec3 nn=vec3(dot(n,lado),n.y,dot(n,playerDir)),rr=reflect(-vv,nn);
    float alcance=postes.z/max(.035,rr.y);
    float px=x+rr.x*alcance<0.?-postes.y:postes.y;
    float pd=floor((d+rr.z*alcance)/postes.x+.5)*postes.x;
    // Lâmpada larga e a 7 m: o risco é mais gordo e mais fraco que o de um farol.
    luz+=posteCor.rgb*(postes.w*9.*risco(vec3(0.),nn,vv,vec3(px-x,postes.z,pd-d),a2*2.4+.004)*(1.-dentro));
  }
  luz*=filme*(1.-smoothstep(60.,90.,dist));
  return luz/(1.+.55*max(luz.r,max(luz.g,luz.b)));
}`;export{a as g,o as r};
