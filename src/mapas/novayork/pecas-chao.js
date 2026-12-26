// Calçada, vagas, ruas que cruzam e faixas de pedestre: tudo com o mesmo espelho d'água do asfalto da pista.
import * as T from 'three'
import {common} from '../../light.js'
import {luzGLSL} from '../pecas/base.js'
import {COTA} from './tracado.js'
import {CALCADA,RUA} from './planta.js'

const vertice=/*glsl*/`
attribute float tipo;
varying vec3 P,N;
varying float K;
void main(){P=position;N=normal;K=tipo;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`
const topo=/*glsl*/`
varying vec3 P,N;
varying float K;      // 0 asfalto, 1 calçada, 2 meio-fio, 3 tinta branca
uniform sampler2D chip,weather,mirrorMap;
uniform mat4 mirrorVP;
uniform float damp;
`
const fragmento=/*glsl*/`
void main(){
  vec3 n=normalize(N),v=cameraPosition-P;
  float dist=length(v);v/=dist;
  vec2 q=P.xz;
  vec4 rock=texture2D(chip,q*.359),top=texture2D(weather,q*vec2(.087,.071)),larga=texture2D(fields,q*.021),med=texture2D(fields,q*.13);
  float perto=1.-smoothstep(16.,70.,dist),grao=(rock.b-.5)*perto,agua=top.g*.75+larga.g*.55;
  float alfa=1.,junta=0.;
  vec3 c;
  bool calcada=K>.5&&K<1.5;
  if(K<.5){
    c=vec3(.215,.217,.225)*(.80+.4*larga.b)+grao*.12;
    // Remendo de asfalto mais novo, em retângulos.
    vec2 g=floor(q/vec2(5.3,7.1));float s=hash21(g);
    c*=s<.2?.80:1.;
  }else if(calcada){
    // Placas de 1,5 m, cada uma com o seu tom, junta escura, chiclete pisado.
    vec2 g=q/1.52,j=abs(fract(g)-.5);float s=hash21(floor(g)),aa=clamp(fwidth(g.x)+fwidth(g.y),.001,.5);
    junta=smoothstep(.485-aa*.5,.496,max(j.x,j.y))*(1.-smoothstep(.10,.4,aa));
    c=vec3(.335,.328,.318)*(.82+.24*s+.18*med.b)+grao*.13;
    vec2 cg=q*3.1;float pinta=smoothstep(.045,.02,length(fract(cg)-.5-.36*(vec2(hash21(floor(cg)),hash21(floor(cg)+7.))-.5)))*step(.80,hash21(floor(cg)+3.));
    c*=1.-.55*junta-.35*pinta*perto;
    agua=top.g*.62+larga.g*.50+med.r*.16+junta*.12-.02;
  }else if(K<2.5){c=vec3(.36,.355,.345)*(.8+.35*med.b)+grao*.12;c*=.75+.25*step(.02,fract((q.x+q.y)/2.4));}
  else{
    c=vec3(.70,.70,.68)*(.85+.3*med.b);
    alfa=smoothstep(.30,.52,rock.b*.55+top.r*.35+med.g*.30)*.84;
  }
  float poca=smoothstep(.655,.775,agua)*damp*smoothstep(.75,.95,n.y);
  float umido=damp*clamp(.42+.5*agua+.2*grao,0.,1.);
  c*=1.-.34*umido-.26*poca;
  vec2 bump=(rock.rg-.5)*.9+(top.br-.5)*.25;
  vec3 nr=normalize(n+vec3(bump.x,0.,bump.y)*mix(.16,.015,poca));
  vec3 cor=iluminado(c,normalize(n+vec3(bump.x,0.,bump.y)*.25*perto),P,0.);
  float fres=pow(1.-sat(dot(n,v)),3.2);
  if(n.y>.5){
    if(passId<.5){
      vec4 clip=mirrorVP*vec4(P,1.);
      vec2 r=clip.xy/clip.w*.5+.5,tx=r*vec2(textureSize(mirrorMap,0)),du=dFdx(tx),dv=dFdy(tx);
      float lod=min(4.5,.5*log2(max(1.,max(dot(du,du),dot(dv,dv)))))+mix(2.6,.5,poca);
      r+=bump*mix(.034,.004,poca)*(.35+.65*(1.-smoothstep(6.,90.,dist)));
      vec3 env=textureLod(mirrorMap,clamp(r,.002,.998),lod).rgb;
      float ok=smoothstep(0.,.03,min(min(r.x,r.y),min(1.-r.x,1.-r.y)))*step(0.,clip.w);
      float f=((.05+.40*fres)*umido+(.26+.40*fres)*poca)*ok*(1.-.6*junta)*(1.-smoothstep(110.,240.,dist));
      if(K>2.5)f*=.55;
      cor=mix(cor,env*(1.+.35*noite),f);
    }
    cor+=umido*(.25+.75*poca)*sirenGloss(nr,v,P)*.8;
  }
  gl_FragColor=vec4(aerial(cor,P),alfa);
}`

export function criaChao(ctx,planta){
  const un={...ctx.u}
  const mat=new T.ShaderMaterial({name:'Calçada',vertexShader:vertice,fragmentShader:common+topo+luzGLSL+fragmento,uniforms:un,side:T.DoubleSide})
  const tinta=new T.ShaderMaterial({name:'Faixa',vertexShader:vertice,fragmentShader:common+topo+luzGLSL+fragmento,uniforms:un,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  const monta=(faces,m,ordem)=>{
    const pos=[],nor=[],tp=[],idx=[]
    for(const f of faces){
      const k=pos.length/3
      for(const p of f.p){pos.push(p[0],p[2]??f.y,p[1]);nor.push(...(f.n??[0,1,0]));tp.push(f.tipo)}
      idx.push(k,k+1,k+2);if(f.p.length>3)idx.push(k,k+2,k+3)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('tipo',new T.Float32BufferAttribute(tp,1))
    g.setIndex(idx);g.computeBoundingSphere()
    const o=new T.Mesh(g,m);o.userData.own=true;o.name=m.name;o.layers.set(1);o.renderOrder=ordem
    return o
  }
  // Altura da pista de cimento abaulado: a tinta tem que acompanhar.
  const abaulado=p=>{const q=planta.perto.acha(p[0],p[1]);return q&&q.borda<0?COTA-.00117*q.l*q.l+.006:RUA+.008}
  return {
    materiais:[mat,tinta],semObjeto:[mat,tinta],
    noTrecho(i,grupo){
      const b=planta.baldes.get(i);if(!b)return
      const faces=b.chao.slice()
      for(const {a,b:c} of b.guias){
        const dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1,n=[-dz/l,0,dx/l],e=[n[0]*.16,n[2]*.16]
        faces.push({tipo:2,n,p:[[a[0],a[1],RUA-.06],[c[0],c[1],RUA-.06],[c[0],c[1],CALCADA+.004],[a[0],a[1],CALCADA+.004]]})
        faces.push({tipo:2,p:[[a[0],a[1],CALCADA+.004],[c[0],c[1],CALCADA+.004],[c[0]-e[0],c[1]-e[1],CALCADA+.004],[a[0]-e[0],a[1]-e[1],CALCADA+.004]]})
      }
      if(faces.length){
        const o=monta(faces,mat,-2);grupo.add(o)
        // O reflexo só é calculado até onde o piso alcança na tela: conta a calçada também.
        const pista=grupo.userData.asphalt
        if(pista){
          const p=o.geometry.attributes.position.array,extra=[]
          for(let k=0;k<p.length;k+=3){const q=planta.perto.acha(p[k],p[k+2]);if(q&&q.borda<14)extra.push(p[k],p[k+1],p[k+2])}
          const j=new Float32Array(pista.length+extra.length);j.set(pista);j.set(extra,pista.length);grupo.userData.asphalt=j
        }
      }
      if(b.pintura.length)grupo.add(monta(b.pintura.map(f=>({tipo:3,p:f.p.map(p=>[p[0],p[1],abaulado(p)])})),tinta,-1))
    },
    solta(){mat.dispose();tinta.dispose()}
  }
}
