// O que se mexe ou brilha solto: vapor de bueiro, painel luminoso e a luz no teto dos táxis do trânsito.
import * as T from 'three'
import {CHUNK,altitude,heading,roadPoint} from '../../route.js'
import {common,skyFunctions} from '../../light.js'
import {preserveTags,quad} from '../../weather.js'
import {CAMADA,materialProprio} from '../pecas/base.js'
import {PONTE} from './tracado.js'

// Vapor: cada bueiro solta uma fila de nuvens que crescem, tombam com o vento e somem.
export function criaVapor(ctx,planta,{alcance=3,porBoca=9,max=170}={}){
  const g=quad(),boca=new T.InstancedBufferAttribute(new Float32Array(max*4),4),sorte=new T.InstancedBufferAttribute(new Float32Array(max*2),2)
  g.setAttribute('boca',boca);g.setAttribute('sorte',sorte)
  const mat=materialProprio(ctx.u,/*glsl*/`
    varying vec4 F;varying vec3 B;
    void main(){
      vec2 q=Uv;float r=dot(q,q);if(r>1.)discard;
      vec3 a=texture2D(fields,q*.17+F.xy+vec2(0.,-clock*.018)).rgb,b=texture2D(fields,q*.41-F.yx+vec2(clock*.013,0.)).rgb;
      float d=smoothstep(.30,.72,a.r*.55+b.g*.5+.10*(1.-r))*pow(1.-r,1.15);
      vec3 luz=bounce*.95+mist*.28+luzDeRua(vec3(0.,1.,0.),B)*1.15+sireneLuz(vec3(0.,1.,0.),B)*1.1+farolLuz(-normalize(P-cameraPosition),P)*farol*.30;
      vec3 c=vec3(.80,.83,.87)*luz*(.80+.35*b.b);
      gl_FragColor=vec4(aerial(c,P),d*F.z*exp(-length(P-cameraPosition)*.0035));
    }`,{vertex:/*glsl*/`
    attribute vec4 boca;attribute vec2 sorte;uniform float clock;
    varying vec3 P,N,Cor,B;varying vec2 Uv,Tipo;varying vec4 Tinta,F;
    void main(){
      float t=fract(clock*.105*(.85+.3*sorte.y)+sorte.x),a=sorte.y*6.283,g=.35+t*2.5;
      vec3 c=boca.xyz+boca.w*vec3(.9*t*t+.35*sin(a+t*3.),.25+5.2*pow(t,.8),.5*t*t+.35*cos(a+t*4.));
      B=vec3(c.x,boca.y+1.,c.z);
      vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      float s=sin(a+t*1.4),k=cos(a+t*1.4);vec2 q=mat2(k,s,-s,k)*position.xy;
      P=c+(R*position.x+U*position.y*1.15)*g*boca.w;
      Uv=q;Tipo=vec2(0.);Tinta=vec4(1.);Cor=vec3(1.);N=vec3(0.,1.,0.);
      float olho=length(P-cameraPosition);
      F=vec4(sorte.x*3.7,sorte.y*5.1,smoothstep(0.,.10,t)*pow(1.-t,1.5)*.62*smoothstep(1.5,6.,olho),t);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
    }`,...preserveTags})
  mat.name='Vapor'
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=180;mesh.layers.set(CAMADA.LONGE);mesh.name='Vapor';ctx.scene.add(mesh)
  let ultimo
  return {raiz:mesh,materiais:[mat],
    update({d,forca}){
      const c=Math.floor(d/CHUNK);if(c===ultimo&&!forca)return
      ultimo=c;let n=0
      for(let i=c+alcance;i>=c-1;i--)for(const o of planta.baldes.get(i)?.vapor??[])for(let k=0;k<porBoca&&n<max;k++,n++){
        boca.setXYZW(n,o.x,o.y,o.z,o.escala??1);const h=Math.abs(Math.sin(o.x*12.9+o.z*7.7+k*3.1)*43758.5)%1;sorte.setXY(n,k/porBoca+h*.06,h)
      }
      g.instanceCount=n;mesh.visible=n>0;boca.needsUpdate=sorte.needsUpdate=true
    },
    solta(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}

// Painéis: caixa com a arte na frente, moldura escura e brilho próprio. A luz que eles jogam na rua vai na planta.
export function criaPaineis(ctx,planta,imagem,{alcance=9,max=60}={}){
  const g=new T.BoxGeometry(1,1,1),dado=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('dado',dado)
  const mat=materialProprio(ctx.u,/*glsl*/`
    varying vec4 Dado;varying vec3 L;uniform sampler2D imagem;
    void main(){
      vec3 n=normalize(N),V=normalize(cameraPosition-P);if(dot(n,V)<0.)n=-n;
      vec3 c=vec3(.06,.062,.07),luz=vec3(0.);
      if(L.z>.5){
        vec2 m=vec2(.10)/Dado.yz,q=(Uv-m)/(1.-2.*m);
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
          vec2 id=vec2(mod(Dado.x,3.),1.-floor(Dado.x/3.));
          c=texture2D(imagem,(id+.004+.992*q)/vec2(3.,2.)).rgb;
          // De perto aparece a malha de pontos do painel.
          float d=length(cameraPosition-P);vec2 g=abs(fract(q*Dado.yz*9.)-.5);
          luz=c*Dado.w*mix(1.,1.18-1.1*smoothstep(.30,.5,max(g.x,g.y)),(1.-smoothstep(9.,30.,d))*.6);
        }
      }
      // Luz atravessa a névoa melhor que parede.
      gl_FragColor=vec4(aerial(iluminado(c*.4,n,P,0.),P)+luz*exp(-length(cameraPosition-P)*.0016),1.);
    }`,{uniforms:{imagem:{value:imagem}},vertex:`attribute vec4 dado;varying vec3 P,N,Cor,L;varying vec2 Uv,Tipo;varying vec4 Tinta,Dado;
    void main(){L=normal;Uv=uv;Dado=dado;Cor=vec3(1.);Tinta=vec4(1.);Tipo=vec2(0.);N=mat3(instanceMatrix)*normal;P=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`})
  mat.name='Painéis'
  const mesh=new T.InstancedMesh(g,mat,max);mesh.frustumCulled=false;mesh.count=0;mesh.name='Painéis';mesh.layers.set(CAMADA.SEM_SOMBRA);ctx.scene.add(mesh)
  const mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler()
  let ultimo
  return {raiz:mesh,materiais:[mat],
    update({d,forca}){
      const c=Math.floor(d/CHUNK);if(c===ultimo&&!forca)return
      ultimo=c;let n=0
      for(let i=c-1;i<=c+alcance;i++)for(const o of planta.baldes.get(i)?.paineis??[]){
        if(n>=max)break
        e.set(0,o.giro,0);mx.compose(p.set(o.x,o.y,o.z),q.setFromEuler(e),s.set(o.larg,o.alt,o.fundo??.35)).toArray(mesh.instanceMatrix.array,n*16);dado.setXYZW(n,o.cela,o.larg,o.alt,o.brilho??1);n++
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=dado.needsUpdate=true
    },
    solta(){mesh.removeFromParent();g.dispose();mat.dispose();mesh.dispose();imagem.dispose()}}
}

// Todo carro amarelo do trânsito ganha a caixinha de luz no teto e vira táxi.
export function criaTaxis(ctx,geo,mat,max=24){
  geo.setAttribute('tinta',new T.InstancedBufferAttribute(new Float32Array(max*4).fill(1),4))
  const mesh=new T.InstancedMesh(geo,mat,max);mesh.frustumCulled=false;mesh.count=0;mesh.name='Táxis';mesh.layers.set(CAMADA.SEM_SOMBRA);ctx.scene.add(mesh)
  const mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),um=new T.Vector3(1,1,1),e=new T.Euler(),altos=new Map()
  const teto=v=>{if(!altos.has(v)){const g=ctx.renderer.trafficData[v]?.body;let y=0;if(g){const a=g.attributes.position;for(let i=0;i<a.count;i++)if(Math.abs(a.getX(i))<.2&&Math.abs(a.getZ(i)-.2)<.7)y=Math.max(y,a.getY(i))}altos.set(v,y||1.4)}return altos.get(v)}
  return {raiz:mesh,teto,
    update({d,s}){
      let n=0
      for(const t of s.traffic??[]){
        if(t.cop||!t.active||t.tint!==2||t.wrecked||Math.abs(t.d-d)>260||n>=max)continue
        roadPoint(t.d,t.l,-.00117*t.l*t.l+.009+teto(t.variant??t.id)-.01,p)
        e.set(0,-heading(t.d)-t.yaw,0);mesh.setMatrixAt(n++,mx.compose(p,q.setFromEuler(e),um))
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true
    },
    solta(){mesh.removeFromParent();mesh.dispose();geo.dispose()}}
}

// O rio embaixo da ponte: espelha o céu e as janelas do horizonte em riscos tremidos. Um retângulo só, que passa por baixo da outra margem.
export function criaRio(ctx,planta){
  const g=new T.BufferGeometry(),p=[]
  for(const [t,l] of [[PONTE-26,-5500],[PONTE+5800,-5500],[PONTE+5800,5500],[PONTE-26,5500]]){const [x,z]=planta.no(5,t,l);p.push(x,.35,z)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex([0,1,2,0,2,3])
  const mat=new T.ShaderMaterial({name:'Rio',uniforms:ctx.u,side:T.DoubleSide,
    vertexShader:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`,
    fragmentShader:common+skyFunctions+/*glsl*/`varying vec3 P;
    void main(){
      vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
      float t=clock,longe=smoothstep(120.,900.,dist);
      vec2 a=texture2D(fields,P.xz*.011+vec2(t*.0045,-t*.003)).rg-.5,b=texture2D(fields,P.xz*vec2(.052,.047)-vec2(t*.011,t*.007)).gb-.5,c=texture2D(fields,P.xz*.19+vec2(-t*.02,t*.016)).rb-.5;
      vec2 o=(a*.10+b*.13+c*.10*(1.-longe))*mix(1.,.55,longe);
      vec3 n=normalize(vec3(o.x,1.,o.y)),R=reflect(-V,n);R.y=abs(R.y)+.004;
      float f=.05+.95*pow(1.-sat(dot(n,V)),4.2);
      vec3 ceu=atmosphere(normalize(R)),fundo=vec3(.030,.050,.062)+bounce*.05;
      // Risco de janela acesa: o mesmo horizonte lido três vezes mais alto, esticado na vertical.
      vec3 r1=atmosphere(normalize(vec3(R.x,R.y*.45+.012,R.z))),r2=atmosphere(normalize(vec3(R.x+o.y*.3,R.y*.75+.05,R.z)));
      vec3 cor=mix(fundo,min(ceu,(ceu+r1+r2)*.36),f)+max(vec3(0.),max(r1,r2)-.42)*vec3(1.,.86,.62)*f*.8;
      cor*=.90+.35*(b.x+c.y);
      vec3 nevoa=aerial(cor,P);
      gl_FragColor=vec4(mix(cor,nevoa,.42),1.);
    }`})
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.name='Rio';mesh.layers.set(CAMADA.LONGE);mesh.visible=false;ctx.scene.add(mesh)
  return {raiz:mesh,materiais:[mat],update({d}){mesh.visible=d>PONTE-420},solta(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}

// Halos soltos (cabo e torre da ponte): cartão que olha pra câmera e some de perto. Uma chamada só.
export function criaBrilhos(ctx,planta,{alcance=9,max=260}={}){
  const g=quad(),lugar=new T.InstancedBufferAttribute(new Float32Array(max*4),4),cor=new T.InstancedBufferAttribute(new Float32Array(max*3),3);g.setAttribute('lugar',lugar);g.setAttribute('cor',cor)
  const mat=new T.ShaderMaterial({...preserveTags,blendDst:T.OneFactor,uniforms:ctx.u,
    vertexShader:`attribute vec4 lugar;attribute vec3 cor;varying vec2 q;varying vec4 c;void main(){q=position.xy;vec4 p=viewMatrix*vec4(lugar.xyz,1.);float r=length(p.xyz);c=vec4(cor,(1.-smoothstep(420.,760.,r))*smoothstep(4.,16.,r));p.xy+=position.xy*(lugar.w*.55+r*.011);p.xyz*=.985;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 q;varying vec4 c;void main(){float r=dot(q,q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c.rgb,c.a*(a*a*a*.26+pow(a,16.)*.8));}`})
  mat.name='Brilhos'
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=191;mesh.layers.set(CAMADA.SEM_SOMBRA);mesh.name='Brilhos';ctx.scene.add(mesh)
  let ultimo
  return {raiz:mesh,materiais:[mat],
    update({d,forca}){
      const c=Math.floor(d/CHUNK);if(c===ultimo&&!forca)return
      ultimo=c;let n=0
      for(let i=c-1;i<=c+alcance;i++)for(const o of planta.baldes.get(i)?.brilhos??[])if(n<max){lugar.setXYZW(n,o.x,o.y,o.z,o.r);cor.setXYZ(n++,...o.cor)}
      g.instanceCount=n;mesh.visible=n>0;lugar.needsUpdate=cor.needsUpdate=true
    },
    solta(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}
