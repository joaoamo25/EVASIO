// Clarão das lâmpadas dos carros vistas de frente: farol de viatura no retrovisor, contramão, lanterna longe.
// Um desenho só para todas as lâmpadas da cena, com instâncias. Desligado na qualidade Leve e de dia.
import * as T from 'three'
import {quad,preserveTags} from './weather.js'

const LIMITE=16
const vertex=/*glsl*/`
  attribute vec4 lampada,rumo; // xyz posição e força; xyz para onde aponta e tipo (1 farol, 0 lanterna)
  varying vec2 uv0;
  varying vec3 cor;
  void main(){
    vec3 v=cameraPosition-lampada.xyz;
    float dist=length(v);
    v/=max(.01,dist);
    float frente=max(0.,dot(v,rumo.xyz));
    float farol=rumo.w;
    float k=lampada.w*mix(smoothstep(.55,1.,frente),frente*frente*frente*(.18+.82*pow(frente,14.)),farol);
    // Longe, a lente espalha mais do que a lâmpada mede.
    float raio=mix(.34+dist*.010,.58+dist*.022,farol)*(.55+.45*min(1.,k));
    k*=1.-smoothstep(170.,270.,dist);
    // Adianta o clarão para a frente da lataria sem mudar o tamanho na tela.
    vec3 p=lampada.xyz+v*min(.55,dist*.2);
    vec4 e=viewMatrix*vec4(p,1.);
    e.xy+=position.xy*raio*vec2(mix(1.,1.7,farol),1.);
    gl_Position=k<.01?vec4(3.,3.,3.,1.):projectionMatrix*e;
    uv0=position.xy;
    cor=mix(vec3(1.,.085,.035)*.55,vec3(1.,.955,.88)*.95,farol)*min(1.,k);
  }`
const fragment=/*glsl*/`
  varying vec2 uv0;
  varying vec3 cor;
  void main(){
    float r=dot(uv0,uv0);
    if(r>=1.)discard;
    float b=1.-r;
    float miolo=exp(-r*46.),aura=b*b*b*.20,fio=exp(-uv0.y*uv0.y*900.)*b*b*.22;
    gl_FragColor=vec4(cor*(miolo+aura+fio),1.);
  }`
const p=new T.Vector3(),olho=new T.Vector3()
export class Halos{
  constructor(scene){
    const g=this.g=quad()
    this.lampada=new T.InstancedBufferAttribute(new Float32Array(LIMITE*4),4).setUsage(T.DynamicDrawUsage)
    this.rumo=new T.InstancedBufferAttribute(new Float32Array(LIMITE*4),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('lampada',this.lampada);g.setAttribute('rumo',this.rumo)
    const m=this.mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
      ...preserveTags,blendSrc:T.OneFactor,blendDst:T.OneFactor,side:T.DoubleSide}))
    m.material.forceSinglePass=true
    m.name='Clarão das lâmpadas';m.frustumCulled=false;m.renderOrder=204;m.visible=false
    m.layers.set(7)
    scene.add(m)
  }
  por(car,saude,camera,forca,soFarol){
    const e=car.matrixWorld.elements
    olho.copy(camera.position).sub(p.set(e[12],e[13],e[14]))
    const frente=-(olho.x*e[8]+olho.y*e[9]+olho.z*e[10])>0
    if(soFarol&&!frente)return
    for(const lado of [-1,1]){
      if(this.n>=LIMITE)return
      const viva=frente?(lado<0?saude.x:saude.y):(lado<0?saude.z:saude.w)
      p.set(lado*.69,frente?.66:.80,frente?-2.12:2.2).applyMatrix4(car.matrixWorld)
      const s=frente?-1:1,i=this.n++
      this.lampada.setXYZW(i,p.x,p.y,p.z,forca*viva*(frente?1:.42+.5*car.params.brake.value))
      this.rumo.setXYZW(i,s*e[8],s*e[9],s*e[10],frente?1:0)
    }
  }
  update(ligado,hero,mostraHero,carros,saude,camera,forca){
    this.n=0
    if(ligado&&forca>.05){
      for(let i=0;i<carros.length;i++)this.por(carros[i],saude[i+1],camera,forca,false)
      if(mostraHero)this.por(hero,saude[0],camera,forca,true)
    }
    this.mesh.visible=this.n>0
    this.g.instanceCount=this.n
    if(this.n)this.lampada.needsUpdate=this.rumo.needsUpdate=true
  }
}
