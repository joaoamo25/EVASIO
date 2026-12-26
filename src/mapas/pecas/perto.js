// Dado um ponto do mundo, qual é o metro da estrada mais perto? Serve pro terreno abrir caminho pra pista.
import {LENGTH,altitude,bank,clamp,curve,heading,pave,roadPoint} from '../../route.js'
import {Vector3} from 'three'

const p=new Vector3()
// Grade fina pra perto da pista, grade larga pra longe: terreno distante não custa caro.
class Grade{
  constructor(casa,passo,aneis){
    Object.assign(this,{casa,passo,aneis,casas:new Map(),xs:[],zs:[]})
    let i=0
    for(let d=-1200;d<=LENGTH+1200;d+=passo,i++){
      roadPoint(d,0,0,p)
      this.xs.push(p.x);this.zs.push(p.z)
      const k=(Math.floor(p.x/casa)+4096)*8192+Math.floor(p.z/casa)+4096
      if(!this.casas.has(k))this.casas.set(k,[])
      this.casas.get(k).push(i)
    }
  }
  acha(x,z){
    const {casa,aneis,casas,xs,zs}=this,cx=Math.floor(x/casa)+4096,cz=Math.floor(z/casa)+4096
    let melhor=Infinity,qual=-1
    for(let r=0;r<=aneis;r++){
      // Achou em um anel: olha só mais um, porque a casa vizinha pode ter ponto mais perto.
      if(qual>=0&&Math.sqrt(melhor)<(r-1)*casa)break
      for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j+=Math.abs(i)===r||r===0?1:2*r){
        const c=casas.get((cx+i)*8192+cz+j)
        if(c)for(const k of c){
          const dx=xs[k]-x,dz=zs[k]-z,q=dx*dx+dz*dz
          if(q<melhor){melhor=q;qual=k}
        }
      }
    }
    this.r2=melhor
    return qual<0?NaN:-1200+qual*this.passo
  }
}
export class Perto{
  // alcance: até que distância da estrada vale a pena procurar, em metros. Passou disso, acha() devolve null.
  constructor(alcance=1600){
    this.alcance=alcance
    this.fina=new Grade(64,8,3)
    this.larga=new Grade(320,40,Math.ceil(alcance/320)+1)
    this.saida={d:0,l:0,dist:0,borda:0,y:0}
  }
  // Devolve {d, l, dist, borda (metros além do fim do piso, negativo = em cima), y (altura da pista ali)} ou null.
  // O objeto é reaproveitado a cada chamada: copie o que quiser guardar.
  acha(x,z){
    let d=this.fina.acha(x,z),passo=8
    if(!(this.fina.r2<160*160)){
      d=this.larga.acha(x,z);passo=40
      if(!(this.larga.r2<this.alcance*this.alcance))return null
    }
    let l=0
    for(let i=0;i<3;i++){
      roadPoint(d,0,0,p)
      const a=heading(d),c=Math.cos(a),s=Math.sin(a),dx=x-p.x,dz=z-p.z
      l=c*dx+s*dz
      d+=clamp((s*dx-c*dz)/Math.max(.35,1-l*curve(d)),-passo,passo)
    }
    const o=this.saida
    o.d=d;o.l=l;o.dist=Math.abs(l);o.borda=o.dist-pave(d)
    o.y=altitude(d)+bank(d)*clamp(l,-pave(d)-4,pave(d)+4)
    return o
  }
}
