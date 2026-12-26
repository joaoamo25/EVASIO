import{aS as Ya,F as wa,G as da,H as va,I as Ua,J as Ma,V as S,aV as Qa,a0 as la,o as aa,i as za,j as Ja,t as Da,m as $a,af as Ca,q as V,K as ea,ad as ga,aW as ia,C as k,aF as _,aX as Ka,p as qa,ar as ae,h as ee,ak as te,W as Aa,ai as sa,Y as Oa,X as ha,r as pa,E as Pa,Q as La,M as Ta,aO as oe,aI as re,aP as se,$ as ie,B as ne,aH as Va,a1 as ce,aY as le,aU as de,R as Ea,aT as Ia}from"./index-InUpFK6Y.js";import{g as fe,r as ue}from"./asfalto-0eILjXp3.js";const oa={SOLIDO:0,PISO:1,SEM_SOMBRA:4,LONGE:6,SO_SOMBRA:10},E={LISO:0,CONCRETO:1,CALCADA:2,METAL:3,TERRA:4,TIJOLO:5,MADEIRA:6,FOLHA:7,LUZ:8,VIDRO:9},H=(l,a,t)=>new S(l,a,t);class ja{pos=[];cor=[];tipo=[];uv=[];idx=[];nor=[];ponto(a,t,o=0,i=0,s=0,h=0){return this.pos.push(a.x,a.y,a.z),this.cor.push(...t),this.tipo.push(o,i),this.uv.push(s,h),this.pos.length/3-1}face(a,t,o,i,s,h=0,c=0){const y=a.distanceTo(t),p=t.distanceTo(o),u=this.ponto(a,s,h,c,0,0);return this.ponto(t,s,h,c,y,0),this.ponto(o,s,h,c,y,p),this.ponto(i,s,h,c,0,p),this.idx.push(u,u+1,u+2,u,u+2,u+3),this}caixa(a,t,o,i,s,h,c,{giro:y=0,t:p=0,luz:u=0,topo:w=1,fundo:M=!1}={}){const P=Math.cos(y),d=Math.sin(y),v=(b,g,R)=>{const O=g?w:1,I=b*i*.5*O,q=R*h*.5*O;return H(a+I*P+q*d,t+g*s,o-I*d+q*P)},m=v(-1,0,1),e=v(1,0,1),f=v(1,0,-1),n=v(-1,0,-1),x=v(-1,1,1),z=v(1,1,1),r=v(1,1,-1),A=v(-1,1,-1);return this.face(m,e,z,x,c,p,u).face(e,f,r,z,c,p,u).face(f,n,A,r,c,p,u).face(n,m,x,A,c,p,u).face(x,z,r,A,c,p,u),M&&this.face(n,f,e,m,c,p,u),this}tubo(a,t,o,i,s,{lados:h=6,t:c=0,luz:y=0,tampa:p=!0}={}){const u=t.clone().sub(a).normalize(),M=(Math.abs(u.y)>.9?H(1,0,0):H(0,1,0)).cross(u).normalize(),P=u.clone().cross(M),d=(v,m,e)=>{const f=e/h*Math.PI*2;return v.clone().addScaledVector(M,Math.cos(f)*m).addScaledVector(P,Math.sin(f)*m)};for(let v=0;v<h;v++)if(this.face(d(a,o,v),d(a,o,v+1),d(t,i,v+1),d(t,i,v),s,c,y),p&&i>.001){const m=this.ponto(t,s,c,y);this.idx.push(m,this.ponto(d(t,i,v),s,c,y),this.ponto(d(t,i,v+1),s,c,y))}return this}bolota(a,t,o,i,s,h,c,y,{t:p=0,aspero:u=.22,detalhe:w=1,sombra:M=.45}={}){const P=new Ya(1,w).attributes.position,d=new Map;for(let v=0;v<P.count;v+=3){const m=[];for(let f=0;f<3;f++){const n=H().fromBufferAttribute(P,v+f),x=[n.x,n.y,n.z].map(A=>A.toFixed(3)).join();d.has(x)||d.set(x,1-u+y()*u*2);const z=d.get(x),r=1-M*Math.max(0,.5-n.y*.5);m.push([H(a+n.x*i*z,t+n.y*s*z,o+n.z*h*z),c.map(A=>A*r)])}const e=this.ponto(m[0][0],m[0][1],p);this.ponto(m[1][0],m[1][1],p),this.ponto(m[2][0],m[2][1],p),this.idx.push(e,e+1,e+2)}return this}folhagem(a,t,o,i,s,h,c,y,p,u){const w=H(),M=H(),P=H(),d=H();for(let v=0;v<c;v++){const m=u()*6.283,e=u()*2-1,f=Math.sqrt(1-e*e),n=.55+.45*Math.sqrt(u());d.set(Math.cos(m)*f,e,Math.sin(m)*f),w.set(u()-.5,(u()-.5)*.7,u()-.5).normalize(),M.copy(d).addScaledVector(P.set(u()-.5,u()-.5,u()-.5),1.1).cross(w).normalize(),w.cross(M).normalize();const x=y*(.7+u()*.6)*.5,z=(.62+.38*(e*.5+.5)*n)*(.85+u()*.3),r=p.map(g=>g*z),A=.01+u()*.98,b=this.pos.length/3;for(const[g,R]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const O=H(a+d.x*i*n,t+d.y*s*n,o+d.z*h*n).addScaledVector(w,g*x).addScaledVector(M,R*x);this.ponto(O,r,10,A,g*.5+.5,R*.5+.5),this.nor[this.pos.length/3-1]=[d.x,d.y+.35,d.z]}this.idx.push(b,b+1,b+2,b,b+2,b+3)}return this}get vazia(){return!this.idx.length}geometria(a=!1){let t=new wa;t.setAttribute("position",new da(this.pos,3)),t.setAttribute("cor",new da(this.cor,3)),t.setAttribute("tipo",new da(this.tipo,2)),t.setAttribute("uv",new da(this.uv,2)),t.setIndex(this.idx),a&&(t=me(t)),t.computeVertexNormals();for(const o in this.nor)t.attributes.normal.setXYZ(o,...H(...this.nor[o]).normalize().toArray());return t.computeBoundingSphere(),t}}function me(l){const a=l.attributes.position,t=new Map,o=new Int32Array(a.count);for(let i=0;i<a.count;i++){const s=[a.getX(i),a.getY(i),a.getZ(i)].map(h=>h.toFixed(3)).join();t.has(s)||t.set(s,i),o[i]=t.get(s)}return l.setIndex(Array.from(l.index.array,i=>o[i])),l}const _a=`
attribute vec3 cor;
attribute vec2 tipo;
varying vec3 P,N,Cor;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
uniform float clock,vento;
#ifdef USE_INSTANCING
  attribute vec4 tinta; // rgb multiplica a cor, a é um número sorteado por objeto
#endif
void main(){
  vec4 p=vec4(position,1.);
  N=normal;Cor=cor;Uv=uv;Tipo=tipo;Tinta=vec4(1.,1.,1.,.5);
  #ifdef USE_INSTANCING
    // Escala diferente por eixo: a normal divide pela escala ao quadrado.
    vec3 e=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    N=mat3(instanceMatrix)*(normal/e);
    p=instanceMatrix*p;Tinta=tinta;
    if(vento>0.&&(tipo.x>9.5||tipo.x>6.5&&tipo.x<7.5)){
      float a=clock*1.7+instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;
      p.xz+=vento*position.y*position.y*.0022*vec2(sin(a)+.4*sin(a*2.7+position.x),cos(a*.83)*.6);
    }
  #endif
  P=(modelMatrix*p).xyz;
  N=mat3(modelMatrix)*N;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`,Ba=`
varying vec3 P,N,Cor;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
uniform sampler2D chip,weather;
uniform float damp,lampsOn;
`,Wa=`
vec3 iluminado(vec3 albedo,vec3 n,vec3 p,float recebe){
  float nl=sat(dot(n,sun));
  return albedo*(ambientLight(n,p)+keyLight*(nl*.92+.08)*mix(1.,surfaceLight(p,n),recebe));
}
`,ve=`
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=max(dist,.001);
  if(dot(n,V)<0.&&Tipo.x<9.5)n=-n;
  int m=int(Tipo.x+.5);
  vec3 c=Cor*Tinta.rgb;
  float brilho=Tipo.y;
  if(m==10){
    // Cartão de folhas: em cada casa uma folha torta. Longe demais pra ver folha, sobra a mancha.
    vec2 g=Uv*5.,id=floor(g);
    float s=hash21(id+Tipo.y*71.),a=s*6.283,aa=length(fwidth(g));
    vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(fract(g)-.5-.22*(vec2(fract(s*7.1),fract(s*13.7))-.5));
    float r=length((Uv-.5)*2.),folha=length(q*vec2(1.,2.1))-.47;
    if(folha>mix(0.,.22,smoothstep(.4,1.3,aa))||r>.86+.22*(s-.5))discard;
    c*=.78+.44*fract(s*31.);
    c*=1.-.25*smoothstep(.05,.0,abs(q.y))*(1.-smoothstep(.1,.5,aa));
    brilho=0.;m=7;
  }
  float perto=1.-smoothstep(18.,70.,dist),gloss=0.;
  // Textura em metros na face mais voltada pro olho.
  vec3 e=abs(n);
  vec2 q=e.y>max(e.x,e.z)?P.xz:e.x>e.z?P.zy:P.xy;
  if(m!=8){
    vec4 g=texture2D(chip,q*.62),f=texture2D(fields,q*.071);
    float grao=(g.b-.47)*perto;
    if(m==0)c*=1.+grao*.10;
    else if(m==1){
      float escorre=texture2D(fields,q*vec2(.21,.024)).g;
      c*=(.80+.34*f.r)*(1.+grao*.55)*(1.-.30*smoothstep(.52,.86,escorre)*(1.-e.y));
      gloss=.10*damp;
    }else if(m==2){
      vec2 j=abs(fract(Uv/vec2(1.5,1.5))-.5);
      float aa=clamp(fwidth(Uv.x)+fwidth(Uv.y),.001,.4);
      float junta=1.-smoothstep(.485-aa*.4,.493+aa*.1,max(j.x,j.y));
      c*=mix(.62,1.,mix(junta,1.,smoothstep(.12,.4,aa)))*(.84+.28*f.b)*(1.+grao*.5);
      c*=1.-.24*damp;gloss=.22*damp;
    }else if(m==3){c*=.9+.2*f.g;gloss=.62;}
    else if(m==4)c*=(.62+.76*f.g)*(1.+grao*1.1)*(1.-.2*damp);
    else if(m==5){
      vec2 t=q/vec2(.235,.075);t.x+=.5*mod(floor(t.y),2.);
      vec2 b=abs(fract(t)-.5);
      float aa=clamp(fwidth(t.y),.0,1.);
      float massa=smoothstep(.40,.47,max(b.y,b.x-.03))*(1.-smoothstep(.25,.8,aa));
      c*=(.80+.42*hash21(floor(t)))*(1.+grao*.4);
      c=mix(c,vec3(.44,.42,.39)*(.8+.4*f.r),massa*.7);
    }else if(m==6)c*=.72+.5*texture2D(fields,q*vec2(.09,1.3)).b;
    else if(m==7){
      c*=.70+.62*f.b+.35*(texture2D(fields,q*.31).r-.5)*perto;
      c*=1.+.9*pow(sat(dot(-V,sun)),6.)*keyLight; // folha contra a luz
    }else if(m==9)gloss=.9;
  }
  vec3 cor=iluminado(c,n,P,1.);
  if(gloss>.01){
    float f=pow(1.-sat(dot(n,V)),4.);
    vec3 r=reflect(-V,n);
    cor=mix(cor,mist*(.55+.45*sat(r.y)),gloss*(.10+.55*f));
    cor+=gloss*(keyLight*surfaceLight(P,n)*pow(sat(dot(normalize(V+sun),n)),90.)+.55*sirenGloss(n,V,P));
  }
  cor+=c*brilho;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`;function Ga(l,{vento:a=0,extra:t=""}={}){return new va({name:"Mapa",vertexShader:_a,fragmentShader:Ma+Ba+Wa+t+ve,uniforms:{...l,vento:{value:a}},side:Ua})}function Ha(l,a,{uniforms:t={},vertex:o=_a,...i}={}){return new va({vertexShader:o,fragmentShader:Ma+Ba+Wa+a,uniforms:{...l,vento:{value:0},...t},...i})}function De(l,a){return l.updateMatrixWorld(!0),l.traverse(t=>{t.matrixAutoUpdate=t.matrixWorldAutoUpdate=!1}),l}const he=`
invariant gl_Position;
attribute vec3 tone;
attribute float meia;
varying vec3 P,N,tunel;
varying vec2 coord;
varying float W;
void main(){
  P=position;N=normal;coord=uv;tunel=tone;W=meia;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`,pe=`
varying vec3 P,N,tunel;
varying vec2 coord;
varying float W;
uniform sampler2D chip,weather,mirrorMap;
uniform mat4 mirrorVP;
uniform float damp,rain;
uniform vec4 linhas[8];   // x = lugar em metros, y = meia largura, z = período (0 = contínua), w = trecho pintado do período
uniform vec4 corLinhas[8];
uniform vec4 bordaCor;    // a = distância da linha de borda até o fim do piso (0 = sem linha)
uniform vec3 pisoA,pisoB;
`,xe=`
vec2 rings(vec2 p,float t){
  vec2 id=floor(p);
  float phase=hash21(id)*12.584+t,life=fract(phase),r0=hash21(id+floor(phase)*5.97);
  vec2 q=fract(p)-vec2(r0,fract(133.71*r0))*.3-.35;
  float r=length(q),x=(r-.34*life)*27.;
  float curve=sin(x*2.35)*max(0.,1.-abs(x*.318));
  return q*inversesqrt(dot(q,q)+.001)*curve*(1.-smoothstep(.41,1.,life))*smoothstep(.0,.11,life);
}
vec4 pintura(float gasto){
  float fw=max(.002,fwidth(coord.x)),fd=max(.004,fwidth(coord.y));
  vec4 r=vec4(0.);
  for(int i=0;i<8;i++){
    vec4 q=linhas[i];
    if(q.y<=0.)break;
    float a=1.-smoothstep(q.y-fw*.5,q.y+fw*.5,abs(coord.x-q.x));
    a*=min(1.,2.*q.y/fw);
    if(q.z>0.){
      float s=abs(mod(coord.y+5.,q.z)-q.z*.5);
      a*=mix(1.-smoothstep(q.w*.5-fd*.5,q.w*.5+fd*.5,s),q.w/q.z,smoothstep(.5,2.,fd/q.z*4.));
    }
    if(a>r.a)r=vec4(corLinhas[i].rgb,a);
  }
  if(bordaCor.a>0.){
    float a=1.-smoothstep(.055-fw*.5,.055+fw*.5,abs(abs(coord.x)-W+bordaCor.a));
    a*=min(1.,.11/fw);
    if(a>r.a)r=vec4(bordaCor.rgb,a);
  }
  r.a*=gasto;
  return r;
}
void main(){
  vec3 norm=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  // lane: distância do eixo como se a pista tivesse a largura da serra. O desgaste da borda cai no lugar certo.
  float lane=max(0.,abs(coord.x)-W+4.25),d=coord.y;
  vec2 uv=coord;
  if(passId>1.5){
    vec4 chipTex=texture2D(chip,uv*.213);
    vec3 c=(pisoA+(chipTex.b-.5)*.2)*(1.-texture2D(weather,uv*vec2(.087,.071)).g*.378*damp);
    vec4 t=pintura(.8);c=mix(c,t.rgb,t.a);
    c*=bounce*.974+keyLight*.379*surfaceLight(P,norm)+luzDeRua(norm,P);
    gl_FragColor=vec4(aerial(c,P),1.);
    return;
  }
  vec4 rock=texture2D(chip,uv*.359),grit=texture2D(chip,uv*vec2(.129,.166)+.418);
  vec4 top=texture2D(weather,uv*vec2(.087,.071)),shape=texture2D(fields,uv*vec2(.044,.018));
  float fine=(rock.b-.5)*.8+(grit.b-.5)*.58,large=(top.r-.5)*.55+(shape.z-.5)*.45,grain=large+fine;
  float shoulder=smoothstep(3.63,4.52,lane+.19*grain),sideGutter=smoothstep(3.85,4.334,lane+grain*.07);
  float laneWear=.5+.5*sin(abs(coord.x)*3.59+.3+shape.x*.49);
  float wear=smoothstep(.03,1.,laneWear)*smoothstep(.19,.62,abs(coord.x))*(1.-shoulder);
  float inside=max(tunel.r,max(tunel.g,tunel.b));
  float wet=damp*(1.-inside*.442);
  float water=top.g*.95+shape.y*.39+.074*fine+.083*shoulder-wear*.053;
  float puddle=smoothstep(.643,.783,water+.029*rain)*wet;
  float moisture=wet*sat(.28+water*.56+fine*.06+laneWear*.035);
  float rough=sat(.643-.31*moisture-.321*puddle);
  float shading=staticShadow(P+norm*.046+sun*.036)*(1.-inside);
  vec3 amb=bounce*(.847+.306*norm.y+.055*norm.x)*mix(1.,.377,inside)+luzDeRua(norm,P);
  float lampPhase=.5-.5*cos(d*.7853981634);
  amb+=tunel*(.264+.511*lampPhase)*.8;
  vec3 base=mix(pisoA,pisoB,sideGutter);
  base+=large*.159+fine*.285;
  base*=1.-.091*wear-.19*moisture-.16*puddle;
  base*=1.-noite*moisture*.42-noite*puddle*.22;
  base-=top.a*.131;
  vec4 tinta=pintura(smoothstep(-.44,-.16,fine+.41*large-top.a*.57));
  base=mix(base,tinta.rgb*.93+grain*.25,tinta.a*.86);
  float occlusion=1.-.44*smoothstep(3.96,4.588,lane)-.109*shoulder;
  float ao;
  // Farol quebrado escurece, mas nunca apaga a estrada de quem está fugindo.
  vec4 lampadas=max(lampOutput[0],vec4(.55,.55,0.,0.)*noite);
  vec3 artificial=localLight(P,playerPos,playerDir,brakePower,max(inside,lampsOn),grain,lampadas,ao);
  artificial*=1.-.14*noite;
  if(farol>.001)artificial+=farolLuz(norm,P)*(farol*.82*(1.-inside)*mix(lampadas.x,lampadas.y,.5));
  vec3 giroPiso=sireneLuz(norm,P);
  if(crashLight.w>0.){
    vec3 q=crashLight.xyz-P;
    artificial+=vec3(1.,.317,.059)*crashLight.w*.63/(.31+dot(q,q));
  }
  for(int i=0;i<6;i++){
    vec4 car=cars[i];vec3 dp=car.xyz-P;
    if(dot(dp,dp)<1089.){
      float a;
      artificial+=localLight(P,car.xyz,axes[i],car.w,max(inside,lampsOn),grain,lampOutput[i+1],a);
      ao*=a;
    }
  }
  vec2 bump=(rock.rg-.5)*.87+(grit.rg-.5)*.36+(top.br-.5)*.21;
  if(rain>.025&&inside<.88&&dist<24.&&puddle>.02){
    vec2 pulses=rings(uv*1.911,clock*2.37)+rings(uv*2.746-.318,clock*3.13)*.759;
    float strength=rain*puddle*(1.-inside)*(1.-smoothstep(6.,24.,dist));
    bump+=pulses*strength*.783;
    artificial+=vec3(.247,.279,.326)*abs(pulses.x+pulses.y)*strength;
  }
  vec3 nr=normalize(norm+vec3(bump.x,0.,bump.y)*(.273-.208*puddle));
  float nH=sat(dot(nr,normalize(v+sun))),fres=pow(1.-sat(dot(norm,v)),3.16);
  vec4 clip=mirrorVP*vec4(P,1.);
  vec2 uvRefl=clip.xy/clip.w*.5+.5,texels=uvRefl*vec2(textureSize(mirrorMap,0));
  vec2 du=dFdx(texels),dv=dFdy(texels);
  float lod=min(3.,.5*log2(max(1.,max(dot(du,du),dot(dv,dv)))))+.29+rough*2.33;
  float distortion=mix(.061,.007,puddle)*(.4+.6*(1.-smoothstep(6.,150.,dist)));
  uvRefl+=(bump*distortion+((top.rb-.5)*.0035+(grit.rg-.5)*.0011)*puddle)*vec2(.694,1.278);
  vec3 env=textureLod(mirrorMap,clamp(uvRefl,.002,.998),lod).rgb;
  float valid=smoothstep(0.,.04,min(min(uvRefl.x,uvRefl.y),min(1.-uvRefl.x,1.-uvRefl.y)));
  float reflectivity=(.033+fres*.316)*moisture+(.31+.36*fres)*puddle+.036*fres;
  reflectivity*=(1.-tinta.a*.34)*smoothstep(0.,.135,damp)*valid*(1.-.61*shoulder)*(1.-smoothstep(75.,201.,dist));
  vec3 c=base*(amb+keyLight*(.32+.41*max(0.,dot(norm,sun)))*shading*shading+artificial*mix(.84,1.24,noite)+giroPiso*1.25)*occlusion;
  c=mix(c,env*(1.+.55*noite),reflectivity);
  vec3 luzes=vec3(0.);
  if(reflexos>0&&noite+farol>.2&&damp>.03&&dist<90.){
    vec3 lamina=normalize(norm+vec3(bump.x,0.,bump.y)*mix(.050,.012,puddle));
    float filme=(sat(moisture*1.35)*.72+puddle*.75)*(1.-.45*shoulder)*(1.-inside*.6)*(.62+.76*smoothstep(-.35,.45,fine+.4*large));
    luzes=riscos(P,lamina,v,dist,coord.x,d,filme,mix(.030,.0032,sat(puddle*1.2)),inside);
  }
  float spec=.107*pow(nH,53.)+moisture*.287*pow(nH,284.)+puddle*1.91*pow(nH,1441.);
  c+=keyLight*(spec+.267*pow(nH,114.)*smoothstep(.601,.891,rock.b+.204*grit.b-.163*wear)*(1.-.86*puddle))*shading;
  if(inside>.01){
    vec3 R=reflect(-v,nr);
    float h=max(.062,R.y);
    vec3 ray=R*(6.28/h);
    float rs=d+dot(ray,playerDir),rx=coord.x+dot(ray.xz,vec2(-playerDir.z,playerDir.x));
    float bar=exp(-abs(abs(rx)-2.42)*.94-max(0.,abs(mod(rs,8.)-4.)-1.12)*.81);
    c+=tunel*bar*(.048+.205*puddle)*smoothstep(.06,.434,h);
  }
  c+=artificial*mix(.21+moisture*.31+fine*.14,.030+.13*max(0.,fine+.22)*(1.-.6*puddle),noite);
  c=c*ao+luzes*(.35+.65*ao);
  gl_FragColor=vec4(aerial(c,P),1.);
}`,ge=`
void main(){
  vec3 norm=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  float lane=max(0.,abs(coord.x)-W+4.25),d=coord.y;
  vec4 larga=texture2D(fields,coord*vec2(.061,.012)),media=texture2D(fields,coord*vec2(.33,.071)+.3);
  float perto=1.-smoothstep(14.,52.,dist);
  vec4 pedra=texture2D(chip,coord*.71),areia=texture2D(chip,coord*.223+.4);
  // Trilho a cada 1,75 m, com o desvio de quem passou antes.
  float x=coord.x+(larga.r-.5)*.55;
  float trilho=smoothstep(.25,.92,.5+.5*cos((abs(x)-1.12)*3.59))*smoothstep(.2,.6,abs(x))*(1.-smoothstep(3.2,3.9,lane));
  float solto=(1.-trilho)*smoothstep(.36,.7,media.g*.6+larga.b*.5);
  float borda=smoothstep(3.4,4.4,lane+media.r*.5);
  vec3 c=mix(pisoA,pisoB,sat(larga.g*.8+media.b*.5-.2));
  c*=.80+.42*media.r+(areia.b-.47)*.34*perto;
  c=mix(c,c*vec3(.80,.78,.77),trilho*.62);
  c=mix(c,pisoB*(.72+.75*pedra.b),solto*.55+borda*.35);
  c*=1.-.42*damp*(.6+.4*trilho);
  // Costela de vaca: ondinha atravessada onde o carro freia e acelera.
  float costela=sin(d*7.4+media.r*3.)*smoothstep(.45,.75,larga.a)*trilho*(1.-smoothstep(9.,34.,dist));
  vec2 bump=(pedra.rg-.5)*(.45+.75*solto)*perto+(media.ra-.5)*.5+vec2(0.,costela*.22);
  vec3 n=normalize(norm+vec3(bump.x,0.,bump.y)*.62);
  float ao,grain=media.r-.5;
  vec3 farois=localLight(P,playerPos,playerDir,brakePower,lampsOn,grain,lampOutput[0],ao);
  if(crashLight.w>0.){vec3 q=crashLight.xyz-P;farois+=vec3(1.,.317,.059)*crashLight.w*.63/(.31+dot(q,q));}
  for(int i=0;i<6;i++){
    vec4 car=cars[i];vec3 dp=car.xyz-P;
    if(dot(dp,dp)<1089.){float a;farois+=localLight(P,car.xyz,axes[i],car.w,lampsOn,grain,lampOutput[i+1],a);ao*=a;}
  }
  farois*=1.-.14*noite;
  if(farol>.001)farois+=farolLuz(n,P)*farol*.82;
  float sh=surfaceLight(P,norm);
  vec3 luz=bounce*(.847+.306*n.y+.055*n.x)+luzDeRua(n,P)+sireneLuz(n,P)+keyLight*(.16+.92*sat(dot(n,sun)))*sh;
  vec3 cor=c*(luz+farois*(.72+.16*costela));
  cor+=keyLight*sh*.05*pow(sat(dot(n,normalize(v+sun))),18.);
  gl_FragColor=vec4(aerial(cor*ao,P),1.);
}`,ra=[.86,.84,.78],ye=[.9,.66,.14],ya={branca:ra,amarela:ye};function be({centro:l="tracejada",corCentro:a="branca",periodo:t=9,pinta:o=3.42}){const i=[],s=c=>Array.isArray(c)?c:ya[c]||ra,h=c=>{const y=[...c].sort((p,u)=>p-u);for(let p=1;p<y.length;p++)i.push([(y[p]+y[p-1])/2,.055,t,o,ra])};if(h(ia.ida),h(ia.volta),ia.volta.length){const c=Math.max(...ia.volta),y=Math.min(...ia.ida),p=(c+y)/2;l==="dupla"?i.push([p-.13,.055,0,0,s(a)],[p+.13,.055,0,0,s(a)]):l==="continua"?i.push([p,.06,0,0,s(a)]):l==="tracejada"&&i.push([p,.055,t,o,s(a)])}return i}const ba=[.47,.455,.42],na=[.6,.585,.55],ta=[.44,.455,.47],we=[.3,.25,.185],Ce={acostamento:({larg:l=3,cor:a=we}={})=>[[.33,-.03],[l,-.1,a,E.TERRA],[l+1.6,-.75,a,E.TERRA]],guia:({altura:l=.14}={})=>[[.1,-.05],[.1,l,na,E.CONCRETO],[.3,l+.01,na,E.CONCRETO],[.32,-.2,ba,E.CONCRETO]],calcada:({larg:l=3.6,altura:a=.14,cor:t=[.43,.42,.4]}={})=>[[.1,-.05],[.1,a,na,E.CONCRETO],[.32,a+.01,na,E.CONCRETO],[l,a+.05,t,E.CALCADA],[l+.02,-.6,ba,E.CONCRETO]],mureta:({altura:l=.86,cor:a=na}={})=>[[.3,-.05],[.36,.1,a,E.CONCRETO],[.52,.33,a,E.CONCRETO],[.6,l,a,E.CONCRETO],[.8,l,a,E.CONCRETO],[.88,.33,a,E.CONCRETO],[1.04,-.1,a,E.CONCRETO]],grade:()=>[[.46,.46],[.4,.52,ta,E.METAL],[.46,.6,ta,E.METAL],[.46,.65,ta,E.METAL],[.4,.73,ta,E.METAL],[.46,.8,ta,E.METAL],[.5,.8,ta,E.METAL]]},xa=new S,Ra=new S;function Me(l,a,t,o,i,{passo:s=4,base:h=0}={}){let c;for(let y=a;y<=t+.001;y+=s){const p=_(y),u=i.map(([w,M])=>V(y,o*(p+w),M+h).clone());if(c)for(let w=1;w<i.length;w++){const[,,M=ba,P=0]=i[w],d=[c[w-1],u[w-1],u[w],c[w]];o<0&&d.reverse();const v=d[0].distanceTo(d[3]),m=[];for(const[e,f]of d.entries()){const n=e===1||e===2,x=o>0?e>1:e<2;m.push(l.ponto(f,M,P,0,i[w-1][0]+(x?v:0),n?y:y-s))}l.idx.push(m[0],m[2],m[1],m[0],m[3],m[2])}c=u}return l}function qe(l,a={}){const{u:t}=l,o=(a.piso??Qa.tipo)!=="asfalto",i=a.linhas??be(a),s=[],h=[];for(let d=0;d<8;d++){const[v=0,m=0,e=0,f=0,n=ra]=i[d]??[];s.push(new la(v,m,e,f)),h.push(new la(...Array.isArray(n)?n:ya[n]||ra,1))}i.length>8&&console.warn("Pista: só cabem 8 linhas pintadas");const c=a.borda===null?null:ya[a.borda??"branca"]||a.borda,y=new va({name:o?"Terra":"Asfalto",vertexShader:he,side:Ua,fragmentShader:Ma+pe+fe+(o?ge:ue+xe),uniforms:{...t,linhas:{value:s},corLinhas:{value:h},bordaCor:{value:new la(...c||ra,c?a.recuoBorda??.313:0)},pisoA:{value:new S(...a.corA??(o?[.46,.29,.19]:[.321,.317,.318]))},pisoB:{value:new S(...a.corB??(o?[.52,.37,.25]:[.373,.347,.309]))}}}),p=a.materialLateral??Ga(t),u=Ka,w=Math.max(7,2*Math.ceil(u/1.5)+1),M=Array.from({length:w},(d,v)=>{const m=v/(w-1)*2-1;return Math.sign(m)*(1-(1-Math.abs(m))**1.25)}),P=(d,v)=>typeof d=="function"?d(v):d;return{material:y,lateral:p,materiais:[y,p],noTrecho(d,v){const m=d*k,e=m+k,f=k/2+1,n=w*f,x=new Float32Array(n*3),z=new Float32Array(n*3),r=new Float32Array(n*2),A=new Float32Array(n*3),b=new Float32Array(n),g=new Uint16Array((w-1)*(f-1)*6),R=new S;let O=0,I=0;for(let C=0;C<f;C++){const D=m+C*2,F=_(D),N=aa(D),B=za(D),W=Ja(D,Da,3),$=W?$a(-3,4,Math.min(D-W[0],W[1]-D)):0,X=$?Ca[Da.indexOf(W)%Ca.length]:null;for(let Y=0;Y<w;Y++,O++){const K=M[Y]*(F+.335);if(V(D,K,-.00117*K*K,R).toArray(x,O*3),V(D-1,K,0,xa),V(D+1,K,0,Ra).sub(xa),xa.set(Math.cos(N),B-.00234*K,Math.sin(N)).cross(Ra).normalize().toArray(z,O*3),r[O*2]=K,r[O*2+1]=D,b[O]=F,X)for(let G=0;G<3;G++)A[O*3+G]=X[G]*$;if(C&&Y){const G=O;g[I++]=G-w-1,g[I++]=G-w,g[I++]=G-1,g[I++]=G-w,g[I++]=G,g[I++]=G-1}}}const q=new wa;q.setAttribute("position",new ea(x,3)),q.setAttribute("normal",new ea(z,3)),q.setAttribute("uv",new ea(r,2)),q.setAttribute("tone",new ea(A,3)),q.setAttribute("meia",new ea(b,1)),q.setIndex(new ea(g,1)),q.computeBoundingSphere();const T=new ga(q,y);T.name="road",T.userData.own=!0,T.layers.set(1),T.renderOrder=-3,v.userData.asphalt=x,v.add(T);const L=new ja;for(const[C,D]of[[-1,a.esquerda],[1,a.direita]])for(const F of P(D,m)??[])Me(L,m,e,C,F,{passo:a.passo??4});if(a.detalhe?.(L,m,e),!L.vazia){const C=new ga(L.geometria(),p);C.name="borda",C.userData.own=!0,v.add(C)}},solta(){y.dispose(),p.dispose()}}}function Oe(l,a,t,o){for(let i=Math.ceil(l/t);i*t<a;i++)o(i*t,i)}const J=new S;class ka{constructor(a,t,o){Object.assign(this,{casa:a,passo:t,aneis:o,casas:new Map,xs:[],zs:[]});let i=0;for(let s=-1200;s<=te+1200;s+=t,i++){V(s,0,0,J),this.xs.push(J.x),this.zs.push(J.z);const h=(Math.floor(J.x/a)+4096)*8192+Math.floor(J.z/a)+4096;this.casas.has(h)||this.casas.set(h,[]),this.casas.get(h).push(i)}}acha(a,t){const{casa:o,aneis:i,casas:s,xs:h,zs:c}=this,y=Math.floor(a/o)+4096,p=Math.floor(t/o)+4096;let u=1/0,w=-1;for(let M=0;M<=i&&!(w>=0&&Math.sqrt(u)<(M-1)*o);M++)for(let P=-M;P<=M;P++)for(let d=-M;d<=M;d+=Math.abs(P)===M||M===0?1:2*M){const v=s.get((y+P)*8192+p+d);if(v)for(const m of v){const e=h[m]-a,f=c[m]-t,n=e*e+f*f;n<u&&(u=n,w=m)}}return this.r2=u,w<0?NaN:-1200+w*this.passo}}class Ee{constructor(a=1600){this.alcance=a,this.fina=new ka(64,8,3),this.larga=new ka(320,40,Math.ceil(a/320)+1),this.saida={d:0,l:0,dist:0,borda:0,y:0}}acha(a,t){let o=this.fina.acha(a,t),i=8;if(!(this.fina.r2<25600)&&(o=this.larga.acha(a,t),i=40,!(this.larga.r2<this.alcance*this.alcance)))return null;let s=0;for(let c=0;c<3;c++){V(o,0,0,J);const y=aa(o),p=Math.cos(y),u=Math.sin(y),w=a-J.x,M=t-J.z;s=p*w+u*M,o+=qa((u*w-p*M)/Math.max(.35,1-s*ae(o)),-i,i)}const h=this.saida;return h.d=o,h.l=s,h.dist=Math.abs(s),h.borda=h.dist-_(o),h.y=ee(o)+za(o)*qa(s,-_(o)-4,_(o)+4),h}}const ze=new Ta,Sa=new La;new S(0,1,0);const Z=new S,Fa=new S,Na=new Pa;function Ie(l,{tipos:a,semeia:t,chao:o,semente:i=7919,frente:s=0,tras:h=60}){const c=new Aa;c.name="Espalhados",l.scene.add(c);const y=Object.keys(a),p={},u=s||Math.max(...y.flatMap(e=>a[e].niveis.map(f=>f.ate))),w=(e,f,n,x,z)=>{const r=new wa;for(const g in e.attributes)r.setAttribute(g,e.attributes[g]);r.setIndex(e.index);const A=new sa(new Float32Array(n*4),4).setUsage(Oa);r.setAttribute("tinta",A);const b=new ha(r,f,n);return b.instanceMatrix.setUsage(Oa),b.frustumCulled=!1,b.layers.set(x),b.count=0,b.name=z,b.matrixAutoUpdate=b.matrixWorldAutoUpdate=!1,c.add(b),{o:b,tinta:A,n:0,max:n}};for(const e of y){const f=a[e],n=f.max??600;p[e]=f.niveis.map((x,z)=>({ate2:x.ate*x.ate,cena:w(x.geo,x.mat,n,x.camada??(z?oa.SEM_SOMBRA:oa.SOLIDO),e+" "+z),vulto:x.sombra?w(x.sombra,x.mat,n,oa.SO_SOMBRA,e+" sombra "+z):null}))}const M=new Map;function P(e){const f=[],n=pa(i+e*7349);return t(e,n,(z,r)=>{if(!p[z])throw Error("Espalhador: tipo "+z+" não existe");r.d!=null?V(r.d,r.l??0,0,Z):Z.set(r.x,0,r.z);const A=r.y??(o?o.altura(Z.x,Z.z):Z.y),b=r.escala??1,g=r.giro??n()*6.283;Na.set(r.tomba??0,r.d!=null&&r.giro!=null?g-aa(r.d):g,0,"YXZ"),Sa.setFromEuler(Na),Fa.set(b*(r.larg??1),b,b*(r.larg??1)),Z.y=A-(r.afunda??.08*b);const R=new Float32Array(16);ze.compose(Z,Sa,Fa).toArray(R);const O=r.tinta??[1,1,1];f.push({nome:z,x:Z.x,z:Z.z,mat:R,tinta:[O[0],O[1],O[2],n()]})},e*k),f}let d=1/0,v=1/0,m;return{raiz:c,materiais:[...new Set(y.flatMap(e=>a[e].niveis.map(f=>f.mat)))],refaz(){M.clear(),d=1/0},update({camera:e,d:f,emVolta:n,forca:x,view:z}){const{x:r,z:A}=e.position;if(!x&&m===n&&Math.hypot(r-d,A-v)<9)return;d=r,v=A,m=n;const b=Math.floor(f/k),g=Math.ceil(u/k)+1,R=Math.min(1,z.density/.87);for(const T of M.keys())(T<b-g-1||T>b+g+1)&&M.delete(T);for(const T of y)for(const L of p[T])L.cena.n=0,L.vulto&&(L.vulto.n=0);const O=aa(f),I=Math.sin(O),q=-Math.cos(O);for(let T=b-(n?g:Math.ceil(h/k)+1);T<=b+g;T++){M.has(T)||M.set(T,P(T));for(const L of M.get(T)){const C=L.x-r,D=L.z-A,F=C*C+D*D;if(!(!n&&C*I+D*q<-h)&&!(R<1&&F>3600&&L.tinta[3]>R)){for(const N of p[L.nome])if(F<N.ate2){for(const B of N.vulto&&F<14400?[N.cena,N.vulto]:[N.cena])B.n<B.max&&(B.o.instanceMatrix.array.set(L.mat,B.n*16),B.tinta.array.set(L.tinta,B.n*4),B.n++);break}}}}for(const T of y)for(const L of p[T])for(const C of L.vulto?[L.cena,L.vulto]:[L.cena]){C.o.count=C.n,C.o.visible=C.n>0;for(const D of[C.o.instanceMatrix,C.tinta])D.clearUpdateRanges(),D.addUpdateRange(0,C.n*D.itemSize),D.needsUpdate=!0}},solta(){c.removeFromParent(),c.traverse(e=>{e.isInstancedMesh&&(e.geometry.dispose(),e.dispose())});for(const e of y)for(const f of a[e].niveis)f.geo.dispose(),f.sombra?.dispose(),f.mat.dispose()}}}const U=128,Q=2;function Re(l,{fontes:a,forca:t}){const o=l.u,i=new Uint8Array(U*U*4),s=new Float32Array(U*U*5),h=new ie(i,U,U);h.magFilter=h.minFilter=ne,h.needsUpdate=!0,o.luzes.value=h;const c=new Map;let y=1/0,p=1/0;return{refaz(){c.clear(),y=1/0},update({d:u,s:w}){if(V(u,w.l,0,ca),o.luzesArea.value.w=typeof t=="function"?t(u):t??Math.max(o.noite.value,o.farol.value),o.posteCor.value.w=0,Math.abs(ca.x-y)<14&&Math.abs(ca.z-p)<14)return;y=Math.round(ca.x/Q)*Q,p=Math.round(ca.z/Q)*Q;const M=y-U,P=p-U,d=Math.floor(u/k),v=[];for(const e of c.keys())Math.abs(e-d)>4&&c.delete(e);for(let e=d-2;e<=d+2;e++)c.has(e)||c.set(e,a(e)),v.push(...c.get(e));s.fill(0);let m=1/0;for(const e of v)m=Math.min(m,e.y);m===1/0&&(m=0);for(const e of v){const f=(e.x-M)/Q-.5,n=(e.z-P)/Q-.5,x=e.raio/Q;for(let z=Math.max(0,Math.ceil(n-x));z<=Math.min(U-1,n+x);z++)for(let r=Math.max(0,Math.ceil(f-x));r<=Math.min(U-1,f+x);r++){const A=1-((r-f)**2+(z-n)**2)/(x*x);if(A<=0)continue;const b=A*A*(e.forca??1),g=(z*U+r)*5;s[g]+=e.cor[0]*b,s[g+1]+=e.cor[1]*b,s[g+2]+=e.cor[2]*b,s[g+3]+=(e.y-m)*b,s[g+4]+=b}}for(let e=0;e<U*U;e++){const f=e*5,n=e*4,x=s[f+4];for(let z=0;z<3;z++)i[n+z]=Math.min(255,Math.sqrt(s[f+z]/3)*255);i[n+3]=x?Math.min(255,s[f+3]/x/64*255):0}h.needsUpdate=!0,o.luzesArea.value.x=M,o.luzesArea.value.y=P,o.luzesArea.value.z=1/(U*Q),o.luzesBase.value=m},solta(){h.dispose()}}}const ca=new S;function ke(l,a={}){const{cada:t=38,lado:o="alternado",recuo:i=.9,altura:s=8,braco:h=2.3,cor:c=[1,.72,.4],forca:y=1,raio:p=17,corPoste:u=[.17,.18,.19],aceso:w=1,onde:M}=a,P=new ja,d=(L,C,D)=>new S(L,C,D);P.tubo(d(0,0,0),d(0,.7,0),.14,.12,u,{t:E.METAL}).tubo(d(0,.7,0),d(0,s-.5,0),.085,.055,u,{t:E.METAL}),P.tubo(d(0,s-.5,0),d(-.5,s-.05,0),.05,.045,u,{t:E.METAL}).tubo(d(-.5,s-.05,0),d(-h,s+.1,0),.045,.04,u,{t:E.METAL}),P.caixa(-h-.25,s+.02,0,.8,.12,.26,u,{t:E.METAL,fundo:!0}),P.caixa(-h-.28,s-.02,0,.62,.05,.2,c.map(L=>Math.min(1,L*.4+.6)),{t:E.LUZ,luz:1.5*w,fundo:!0});const v=(a.modelo??P).geometria(),m=Ga(l.u),e=90;v.setAttribute("tinta",new sa(new Float32Array(e*4).fill(1),4));const f=new ha(v,m,e);f.frustumCulled=!1,f.count=0,f.name="Postes";const n=oe(),x=new sa(new Float32Array(e*3),3);n.setAttribute("lugar",x);const z=new ga(n,new va({...se,blendDst:re,uniforms:{...l.u,corHalo:{value:new S(...c)},forca:{value:.34*w}},vertexShader:"attribute vec3 lugar;varying vec2 q;varying float f;uniform float rainCloud;void main(){q=position.xy;vec4 p=viewMatrix*vec4(lugar,1.);float r=length(p.xyz);f=(1.-smoothstep(150.,330.,r))*smoothstep(2.,9.,r);p.xy+=position.xy*(1.5+r*.012+1.6*rainCloud);p.xyz*=.985;gl_Position=projectionMatrix*p;}",fragmentShader:"varying vec2 q;varying float f;uniform vec3 corHalo;uniform float forca;void main(){float r=dot(q,q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(corHalo,forca*f*(a*a*a*.55+pow(a,18.)));}"}));z.frustumCulled=!1,z.renderOrder=190,z.layers.set(oa.SEM_SOMBRA);const r=new Aa;r.name="Postes de luz",r.add(f,z),l.scene.add(r);const A=L=>o==="ambos"?[-1,1]:o==="direita"?[1]:o==="esquerda"?[-1]:[L%2?1:-1],b=new S,g=new La,R=new S(1,1,1),O=new Pa,I=new Ta,q=(L,C,D)=>V(L,C*(_(L)+i-h-.28),s,D);let T;return{raiz:r,materiais:[m,z.material],fontes(L){const C=[];if(w)for(let D=Math.ceil(L*k/t);D*t<(L+1)*k;D++){const F=D*t;if(!(F<-40||M&&!M(F)))for(const N of A(D))q(F,N,b),C.push({x:b.x,y:b.y,z:b.z,raio:p,cor:c,forca:y})}return C},update({d:L,forca:C}){const D=l.u.postes.value,F=o==="ambos"&&w&&!(M&&!M(L));D.set(t,_(L)+i-h-.28,s,F?(D.w||.9*y)*Math.max(l.u.noite.value,l.u.farol.value):0),l.u.posteCor.value.set(...c,0);const N=Math.ceil((L-120)/t),B=Math.floor((L+700)/t);if(N===T&&!C)return;T=N;let W=0;for(let $=N;$<=B;$++){const X=$*t;if(!(M&&!M(X)))for(const Y of A($)){if(W>=e)break;V(X,Y*(_(X)+i),-.05,b),O.set(0,-aa(X)+(Y<0?Math.PI:0),0),g.setFromEuler(O),f.setMatrixAt(W,I.compose(b,g,R)),q(X,Y,b),x.setXYZ(W,b.x,b.y-.05,b.z),W++}}f.count=W,n.instanceCount=w?W:0,f.instanceMatrix.needsUpdate=x.needsUpdate=!0},solta(){r.removeFromParent(),v.dispose(),m.dispose(),n.dispose(),z.material.dispose(),f.dispose()}}}const Ae=`
attribute vec4 dado;   // x = fachada (0 a 3), y = vitrine (0 a 3, -1 sem), z = fração de janelas acesas, w = sorteio
attribute vec3 tinta;
varying vec3 P,N,Cor,Q;
varying vec2 Uv,Tipo;
varying vec4 Tinta;
flat varying vec4 Dado; // flat: o sorteio tem que ser idêntico em todo o prédio
flat varying vec3 Medida,L;
void main(){
  Medida=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  L=normal;Q=position*Medida;Dado=dado;
  N=mat3(instanceMatrix)*(normal/(Medida*Medida));
  Cor=tinta;Tinta=vec4(1.);Tipo=vec2(0.);Uv=uv;
  P=(instanceMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`,Pe=`
varying vec3 Q;
flat varying vec4 Dado;
flat varying vec3 Medida,L;
uniform float acende,vitrineAlta,brilhoJanela,brilhoVitrine;
uniform vec4 andares;    // andares desenhados em cada uma das 4 fachadas
uniform vec4 vidro;      // 0 a 1: quanto cada fachada reflete o céu
uniform float peDireito; // metros por andar
#ifdef ATLAS
uniform sampler2D fachada;
#endif
#ifdef ATLAS_LUZ
uniform sampler2D fachadaLuz;
#endif
#ifdef VITRINE
uniform sampler2D vitrine;
#endif
#ifdef VITRINE_LUZ
uniform sampler2D vitrineLuz;
#endif
vec4 cela(sampler2D t,vec2 uv,vec2 canto,vec2 tam,vec2 dx,vec2 dy){
  return textureGrad(t,canto+(.004+.992*fract(uv))*tam,dx*tam,dy*tam);
}
void main(){
  vec3 n=normalize(N),V=cameraPosition-P;
  float dist=length(V);V/=dist;
  if(dot(n,V)<0.)n=-n;
  int f=int(Dado.x+.5);
  float cima=step(.5,abs(L.y)),h=Q.y;
  // Largura da face em que estamos e posição nela, em metros, a partir da quina.
  float deLado=step(.5,abs(L.x));
  float larg=mix(Medida.x,Medida.z,deLado);
  float x=mix(Q.x*sign(L.z+.001),-Q.z*sign(L.x+.001),deLado)+larg*.5;
  vec3 c,luz=vec3(0.);
  float espelho=vidro[f];
  float terreo=Dado.y>-.5?vitrineAlta:0.;
  if(cima>.5){
    c=vec3(.20,.20,.20)*(.8+.5*texture2D(fields,P.xz*.07).g);
    espelho=0.;
  }else if(h<terreo){
    // Vão de loja com largura igual à altura, ajustado pra caber inteiro na face.
    float n0=max(1.,floor(larg/vitrineAlta+.35)),vao=floor(x/larg*n0);
    vec2 uv=vec2(x/larg*n0,h/vitrineAlta),dx=dFdx(uv),dy=dFdy(uv);
    float sorte=hash21(vec2(vao+Dado.w*91.,Dado.w*37.+deLado));
    float qual=floor(mod(Dado.y+floor(sorte*2.6)+vao,4.));
    #ifdef VITRINE
      vec2 canto=vec2(qual*.25,0.),tam=vec2(.25,1.);
      c=cela(vitrine,uv,canto,tam,dx,dy).rgb;
      #ifdef VITRINE_LUZ
        luz=cela(vitrineLuz,uv,canto,tam,dx,dy).rgb;
      #else
        luz=c*smoothstep(.55,.9,max(c.r,max(c.g,c.b)));
      #endif
    #else
      vec2 g=fract(uv);
      float v=step(.07,g.x)*step(g.x,.93)*step(.10,g.y)*step(g.y,.72);
      c=mix(vec3(.16,.15,.15),vec3(.12,.13,.14),v);
      luz=mix(vec3(1.,.74,.42),vec3(.72,.88,1.),step(.6,sorte))*v*(.55+.45*g.y);
      float faixa=step(.78,g.y)*step(g.y,.94)*step(.1,g.x)*step(g.x,.9);
      luz=mix(luz,vec3(sorte,fract(sorte*7.3),fract(sorte*3.7))*.9+.1,faixa);
    #endif
    luz*=brilhoVitrine*step(.16,sorte);
    espelho=.3;
  }else{
    float alto=andares[f]*peDireito;
    float y=h-terreo,n0=max(1.,floor(larg/alto*2.+.5))*.5;
    vec2 uv=vec2(x/larg*n0,y/alto),dx=dFdx(uv),dy=dFdy(uv);
    uv.x+=floor(Dado.w*4.)*.25;
    // Cada janela tem o seu sorteio: a luz do atlas não repete igual de andar em andar.
    vec2 id=vec2(floor(uv.x*6.),floor(uv.y*andares[f]))+Dado.w*53.;
    float acesa=step(hash21(id),Dado.z);
    #ifdef ATLAS
      vec2 canto=vec2(mod(float(f),2.)*.5,.5-floor(float(f)*.5)*.5),tam=vec2(.5);
      c=cela(fachada,uv,canto,tam,dx,dy).rgb;
      #ifdef ATLAS_LUZ
        vec3 m=cela(fachadaLuz,uv,canto,tam,dx,dy).rgb;
        luz=m*acesa*1.35;
        // Janela que o desenho mostra acesa e o sorteio apagou volta a ser vidro escuro.
        c=mix(c,vec3(.10,.115,.135)*(.6+max(c.r,c.b)),smoothstep(.12,.4,max(m.r,m.b))*(1.-acesa));
      #endif
      c*=Cor;
    #else
      vec2 g=fract(uv*vec2(4.,andares[f])),a=clamp(fwidth(uv)*vec2(4.,andares[f]),.0,1.);
      vec2 r=smoothstep(vec2(.16)-a*.5,vec2(.16)+a*.5,g)*(1.-smoothstep(vec2(.84,.78)-a*.5,vec2(.84,.78)+a*.5,g));
      float v=mix(r.x*r.y,.42,smoothstep(.45,1.,max(a.x,a.y)));
      vec4 s=texture2D(fields,vec2(x,h)*.05+Dado.w);
      c=mix(Cor*(.72+.5*s.g),vec3(.09,.11,.14),v);
      float dura=hash21(floor(uv*vec2(4.,andares[f]))+Dado.w*53.);
      luz=mix(vec3(1.,.72,.38),vec3(.75,.86,1.),step(.72,fract(dura*9.)))*v*step(dura,Dado.z)*(.35+.65*fract(dura*31.));
      espelho=max(espelho,v*.7);
    #endif
    luz*=brilhoJanela;
  }
  // Sujeira que escorre e escurecida no pé e no encontro com a calçada.
  c*=.82+.26*texture2D(fields,vec2(x*.09,h*.017)+Dado.w).b;
  c*=.62+.38*smoothstep(0.,2.4,h);
  vec3 cor=iluminado(c,n,P,1.);
  float fr=pow(1.-sat(dot(n,V)),3.);
  vec3 R=reflect(-V,n);
  vec3 ceu=mix(mist,bounce*1.5,sat(R.y*1.6))+brilhoCeu.rgb*.6;
  cor=mix(cor,ceu,espelho*(.16+.6*fr)*sat(.4+R.y*1.2));
  cor+=espelho*(keyLight*pow(sat(dot(R,sun)),220.)*1.4*surfaceLight(P,n)+.4*sirenGloss(n,V,P));
  cor+=luz*acende;
  gl_FragColor=vec4(aerial(cor,P),1.);
}`,Za=new Ta,fa=new La,ua=new Pa,j=new S,ma=new S;function Se(l,a){const{predios:t,imagens:o={},andares:i=[4,4,4,4],vidro:s=[.05,.1,.6,.1],vitrineAlta:h=4.6,peDireito:c=3.3,alcance:y=900,max:p=900,semente:u=5501}=a,w={acende:{value:1},brilhoJanela:{value:a.brilhoJanela??1},brilhoVitrine:{value:a.brilhoVitrine??1},vitrineAlta:{value:h},peDireito:{value:c},andares:{value:new la(...i)},vidro:{value:new la(...s)}},M={};for(const[r,A]of[["fachada","ATLAS"],["fachadaLuz","ATLAS_LUZ"],["vitrine","VITRINE"],["vitrineLuz","VITRINE_LUZ"]])o[r]&&(w[r]={value:o[r]},M[A]=1);const P=Ha(l.u,Pe,{uniforms:w,vertex:Ae,defines:M});P.name="Fachadas";const d=new Va(1,1,1).translate(0,.5,0),v=new sa(new Float32Array(p*4),4),m=new sa(new Float32Array(p*3),3);d.setAttribute("dado",v),d.setAttribute("tinta",m);const e=new ha(d,P,p);e.count=0,e.frustumCulled=!1,e.name="Prédios",e.layers.set(oa.SOLIDO),l.scene.add(e);const f=new Map;let n,x;function z(r){const A=[],b=pa(u+r*6151);return t(r,b,g=>{const R=g.prof??18,O=g.base??-1.2;let I=g.giro??0;if(g.d!=null){V(g.d,0,0,j);const T=j.y+Math.min(0,g.lado*za(g.d)*_(g.d));V(g.d,g.lado*(_(g.d)+(g.recuo??4)+R/2),0,j),j.y=T,I=I-aa(g.d)+(g.lado>0?-Math.PI/2:Math.PI/2)}else j.set(g.x,0,g.z);ua.set(0,I,0),fa.setFromEuler(ua),j.y+=O,ma.set(g.larg??20,g.alt??30,R);const q=new Float32Array(16);Za.compose(j,fa,ma).toArray(q),A.push([q,g.fachada??0,g.vitrine??-1,g.luz??.4,g.sorte??b(),...g.tinta??[1,1,1]])},r*k),A}return{raiz:e,materiais:[P],refaz(){f.clear(),n=null},update({d:r,emVolta:A,forca:b}){w.acende.value=typeof a.acende=="function"?a.acende(r):a.acende??Math.max(l.u.noite.value,l.u.farol.value);const g=Math.floor(r/k);if(g===n&&A===x&&!b)return;n=g,x=A;const R=Math.ceil(y/k),O=A?6:2;for(const q of f.keys())(q<g-8||q>g+R+2)&&f.delete(q);let I=0;for(let q=g-O;q<=g+R;q++){f.has(q)||f.set(q,z(q));for(const T of f.get(q)){if(I>=p)break;e.instanceMatrix.array.set(T[0],I*16),v.setXYZW(I,T[1],T[2],T[3],T[4]),m.setXYZ(I,T[5],T[6],T[7]),I++}}e.count=I,e.instanceMatrix.needsUpdate=v.needsUpdate=m.needsUpdate=!0},solta(){e.removeFromParent(),d.dispose(),P.dispose(),e.dispose();for(const r of Object.values(o))r.dispose()}}}function Fe(l,a,{de:t=-160,ate:o=1e9,quadra:i=120,rua:s=16,lados:h=[-1,1],lote:c=[14,26],alt:y=[18,60],prof:p=[14,22],recuo:u=3.8,semente:w=31,fachadas:M=[0,1,2,3],vitrine:P=!0,luz:d=[.25,.6],tinta:v}={}){for(let m=Math.ceil(l*k/i);m*i<(l+1)*k;m++)for(const e of h){const f=m*i+s/2,n=(m+1)*i-s/2,x=pa(w+m*977+(e>0?13:0));if(n<t||f>o)continue;let z=f;for(;z<n-6;){let r=c[0]+x()*(c[1]-c[0]);n-z-r<c[0]*.7&&(r=n-z);const A=M[Math.floor(x()*M.length)],b=y[0]+(y[1]-y[0])*x()**1.7;a({d:z+r/2,lado:e,recuo:u,larg:r-.05,alt:b,prof:p[0]+x()*(p[1]-p[0]),fachada:A,vitrine:P?Math.floor(x()*4):-1,luz:d[0]+x()*(d[1]-d[0]),tinta:v?v(x):[.86+x()*.22,.86+x()*.2,.86+x()*.18]}),z+=r}}}function Ne(l,{imagem:a,colunas:t=1,linhas:o=1,semeia:i,brilho:s=1.25,alcance:h=620,max:c=260,semente:y=911,cores:p,raio:u=11,forca:w=.8}){const M=new Va(1,1,.16),P=new sa(new Float32Array(c*4),4);M.setAttribute("dado",P);const d=Ha(l.u,`
    varying vec4 Dado;varying vec3 L;uniform sampler2D imagem;uniform vec2 grade;uniform float brilho;
    void main(){
      vec3 n=normalize(N),V=normalize(cameraPosition-P);if(dot(n,V)<0.)n=-n;
      vec3 c=vec3(.05,.05,.055),luz=vec3(0.);
      if(abs(L.z)>.5){
        vec2 id=vec2(mod(Dado.x,grade.x),grade.y-1.-floor(Dado.x/grade.x));
        c=texture2D(imagem,(id+.006+.988*Uv)/grade).rgb;
        float v=max(c.r,max(c.g,c.b));
        luz=c*(.35+.65*smoothstep(.12,.7,v))*brilho*Dado.y;
      }
      gl_FragColor=vec4(aerial(iluminado(c*.5,n,P,0.)+luz,P),1.);
    }`,{uniforms:{imagem:{value:a},grade:{value:new ce(t,o)},brilho:{value:s}},vertex:`attribute vec4 dado;varying vec3 P,N,Cor,L;varying vec2 Uv,Tipo;varying vec4 Tinta,Dado;
    void main(){L=normal;Uv=uv;Dado=dado;Cor=vec3(1.);Tinta=vec4(1.);Tipo=vec2(0.);N=mat3(instanceMatrix)*normal;P=(instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`});d.name="Letreiros";const v=new ha(M,d,c);v.frustumCulled=!1,v.count=0,v.name="Letreiros",v.layers.set(oa.SEM_SOMBRA),l.scene.add(v);const m=new Map;let e;const f=n=>{if(!m.has(n)){const x=[],z=pa(y+n*4093);i(n,z,r=>{const A=r.lado*(_(r.d)+(r.recuo??3.6));V(r.d,A,r.y??6,j),ua.set(0,-aa(r.d)+(r.lado>0?-Math.PI/2:Math.PI/2)+(r.giro??0)*Math.PI/180*r.lado,0),fa.setFromEuler(ua),ma.set(r.larg??1.2,r.alt??4.8,1);const b=new Float32Array(16);Za.compose(j,fa,ma).toArray(b),V(r.d,r.lado*(_(r.d)+(r.recuo??3.6)-1.5),r.y??6,j),x.push({m:b,cela:r.cela??0,brilho:r.brilho??1,x:j.x,y:j.y,z:j.z})},n*k),m.set(n,x)}return m.get(n)};return{raiz:v,materiais:[d],fontes:n=>f(n).map(x=>({x:x.x,y:x.y,z:x.z,raio:u,cor:p?.[x.cela]??[.9,.6,.8],forca:w*x.brilho})),update({d:n,forca:x}){const z=Math.floor(n/k);if(z===e&&!x)return;e=z;for(const A of m.keys())Math.abs(A-z)>h/k+3&&m.delete(A);let r=0;for(let A=z-1;A<=z+Math.ceil(h/k);A++)for(const b of f(A)){if(r>=c)break;v.instanceMatrix.array.set(b.m,r*16),P.setXYZW(r,b.cela,b.brilho,0,0),r++}v.count=r,v.instanceMatrix.needsUpdate=P.needsUpdate=!0},solta(){v.removeFromParent(),M.dispose(),d.dispose(),v.dispose(),a.dispose()}}}async function Xa(l,{repete:a=!1,nitidez:t=4}={}){const o=await new le().loadAsync(de(l.startsWith("./")?l:"./arte/"+l));return o.wrapS=a===!0||a==="x"?Ea:Ia,o.wrapT=a===!0?Ea:Ia,o.anisotropy=t,o.name=l,o}const Ue=async l=>Object.fromEntries(await Promise.all(Object.entries(l).filter(([,a])=>a).map(async([a,t])=>[a,await Xa(t)])));async function Ve(l,a,{repete:t=3,base:o=-1.2,altura:i,giro:s=0,tom:h=[1,1,1],nevoa:c=.18,luz:y=0}={}){const p=await Xa(a,{repete:"x"}),u=l.u,w=Math.PI/180,M=i?i*w:p.image.height/p.image.width*2*Math.PI/t;return u.aretes.value=p,u.horizonteUV.value.set(t,s*w/(2*Math.PI),o*w,1/M),u.horizonteTom.value.set(...h,c),u.horizonteLuz.value=y,{solta(){p.dispose()}}}function je(l,a,t={}){const o=a.filter(Boolean),i=s=>h=>{for(const c of o)c[s]?.(h)};return{pecas:o,raizes:o.map(s=>s.raiz).filter(Boolean),materiais:o.flatMap(s=>s.semObjeto??[]),trecho(s){const h=new Aa;h.name="Trecho "+s;for(const c of o)c.noTrecho?.(s,h);return h},configura:i("configura"),comeca:i("comeca"),update:i("update"),agua:i("agua"),solta(){for(const s of o)s.solta?.()},...t}}export{E as A,oa as C,ja as M,Ee as P,Ga as a,qe as b,Ue as c,ke as d,Ie as e,Re as f,je as g,De as h,Oe as i,Xa as j,Se as k,Wa as l,Ha as m,Ne as n,Ce as o,Ve as p,Fe as q,Ba as v};
