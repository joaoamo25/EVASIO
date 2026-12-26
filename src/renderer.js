import * as T from 'three'
import {handheld,SurfaceImages} from './surface-images.js'
import {prepareCoachView,beginCoachView} from './coach-lod.js'
import {collectLamps} from './lamp-field.js'
import {PhotoLens} from './lens.js'
import {orbitCamera} from './orbit.js'
import {impactView} from './incident.js'
import {BarrierMeshes} from './rail-repair.js'
import {LightRig,makeSky,common,surfaceFiles,fetchMaps,snapShadow} from './light.js'
import {loadCockpit} from './longe.js'
import {loadLampGlass} from './lamp-glass.js'
import {ondaData} from './onda.js'
import {efeitos} from './clima.js'
import {profiles,renderPixelCap,screenScale,effectPlan,reflectionSchedule} from './fidelity.js'
import {reflectionBand} from './reflection-band.js'
import {ownCar,vehicleData,Motor,lineup} from './motor.js'
import {ContactTrails} from './contact-trails.js'
import {Leaves} from './leaves.js'
import {Rainfall} from './weather.js'
import {Halos} from './halos.js'
import {CrashFX} from './crash-fx.js'
import {SunCache} from './sun-cache.js'
import {Optics} from './optics.js'
import {outputExtent} from './reconstruct.js'
import {Rival} from './rival.js'
import {fleetKey,fetchFleet} from './fleet.js'
import {dress,pulse,sirens} from './viatura.js'
import {setCoat} from './patina.js'
import {Glance} from './glance.js'
import {CHUNK,roadPoint,heading,curve,grade,bank,clamp,smooth,blend,forests,mix,piso,serra} from './route.js'

const V=T.Vector3, M=T.Matrix4
// O three que o mapa recebe em ctx.T. É uma lista, e não o T inteiro, porque passar o T inteiro obriga o jogo a levar
// a biblioteca toda no primeiro download (210 KB a mais). Faltou algo? No mapa, use import * as T from 'three'.
const pecasDoMapa={
  Mesh:T.Mesh,Group:T.Group,Object3D:T.Object3D,InstancedMesh:T.InstancedMesh,BufferGeometry:T.BufferGeometry,
  InstancedBufferGeometry:T.InstancedBufferGeometry,BufferAttribute:T.BufferAttribute,InstancedBufferAttribute:T.InstancedBufferAttribute,
  Float32BufferAttribute:T.Float32BufferAttribute,PlaneGeometry:T.PlaneGeometry,BoxGeometry:T.BoxGeometry,CylinderGeometry:T.CylinderGeometry,
  ShaderMaterial:T.ShaderMaterial,MeshBasicMaterial:T.MeshBasicMaterial,Vector2:T.Vector2,Vector3:T.Vector3,Vector4:T.Vector4,Matrix4:T.Matrix4,
  Quaternion:T.Quaternion,Euler:T.Euler,Color:T.Color,Sphere:T.Sphere,Box3:T.Box3,Texture:T.Texture,DataTexture:T.DataTexture,
  CanvasTexture:T.CanvasTexture,DoubleSide:T.DoubleSide,FrontSide:T.FrontSide,BackSide:T.BackSide,RepeatWrapping:T.RepeatWrapping,
  ClampToEdgeWrapping:T.ClampToEdgeWrapping
}
const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
function target(width,height,depth=false,mips=false,samples=0){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null,
    samples
  })
}
// Contorno liso: quatro amostras por ponto na borda dos objetos, da qualidade Alta pra cima.
const contorno=view=>profiles.indexOf(view)>=3?4:0
function release(g){
  g.removeFromParent()
  g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})
}
export class Renderer {
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    // Transform dynamic objects once, then reuse the results for every
    // shadow, paint, glass and asphalt pass in the same frame.
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    this.camera.layers.enable(1)
    this.camera.layers.enable(2)
    this.camera.layers.enable(3)
    this.camera.layers.enable(4)
    this.camera.layers.enable(5)
    this.camera.layers.enable(6)
    this.camera.layers.enable(7)
    this.camera.layers.enable(9) // Opaque foreground depth, main camera only
    this.stage=new T.Group()
    this.scene.add(this.stage)
    this.chunks=new Map()
    this.barriers=new BarrierMeshes()
    this.scale=1
    this.adaptive=false
    this.mirrorScale=.712
    this.frame=0
    this.roadFrame=this.paintFrame=-5
    this.probeMark=-Infinity
    this.nextFace=0
    this.lightMark=-Infinity
    this.camIndex=0
    this.look=new Glance()
    this.view=profiles[0]
    this.data={}
    this.garage=new Map()
    this.partners=new Map()
    this.models=new Map()
    this.position=0
    this.lens=new PhotoLens()
  }
  // mapa = ficha escolhida em mapas/index.js. O mundo dele entra por mapa.monta(ctx); aqui fica o que todo mapa usa.
  async prepare(mapa,index=0,redraw){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const images=this.images=new SurfaceImages(this.handheld,index,this.r.capabilities.maxTextureSize,redraw)
    let count=0
    const notify=this.notify=()=>this.report?.(Math.min(1,++count/(surfaceFiles.length+(mapa.passos??26))))
    mapa.aquece?.()
    const [maps,data,lite,windTable,doMapa]=await Promise.all([
      fetchMaps(surfaceFiles,notify,images),
      vehicleData(0).then(v=>{notify();return v}),
      Promise.all([fetchFleet(vehicleData),ownCar(true)]).then(([fleet,own])=>{this.ownLite=own;return fleet}),
      ondaData().then(t=>{notify();return t}),
      fetchMaps(mapa.imagens??[],notify,images)
    ])
    maps.onda={value:windTable}
    this.trafficData=lite
    this.rival=new Rival(this.scene,lite)
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)
    this.preloadMaps=Object.keys(maps)
    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.sky=makeSky(this.u)
    this.scene.add(this.sky)
    this.trails=new ContactTrails(this.scene,this.u)
    this.leaves=new Leaves(this.scene,this.u)
    this.precipitation=new Rainfall(this.scene,this.u)
    this.halos=new Halos(this.scene)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    const [cockpit,lampGlass]=await Promise.all([loadCockpit(this.u),loadLampGlass(this.u)])
    this.lampGlass=lampGlass
    this.cockpit=cockpit
    this.scene.add(lampGlass.root,cockpit.root)
    await this.carregaMundo(mapa,doMapa)
    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.mirrorTex=target(720,405,false,true)
    this.mirrorCamera=new T.PerspectiveCamera()
    this.mirrorCamera.layers.enable(3)
    this.mirrorCamera.layers.enable(4)
    this.mirrorCamera.layers.enable(5)
    this.mirrorCamera.layers.enable(8)
    // The hill silhouettes baked into the sky are sufficient in shallow puddles.
    this.u.mirrorMap.value=this.mirrorTex.texture
    // Três cubos em rodízio: dois na tela, se misturando, e um sendo feito. Nenhum carro vê um cubo pela metade.
    this.cubos=[0,1,2].map(()=>new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}))
    this.sonda={agora:0,face:0,voltas:0,onde:new T.Vector3(),antes:-1}
    this.cubeCam=new T.CubeCamera(.11,1300,this.cubos[2])
    this.u.probe.value=this.cubos[0].texture
    this.u.probeAntes.value=this.cubos[1].texture
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    this.data[0]=data
    await this.changeCar(0)
    this.setupPost()
    this.resize()
    this.stream(0,true)
    notify()
  }
  // Monta o mundo da ficha em volta do carro. Contrato em src/mapas/COMO_FAZER.md.
  async carregaMundo(mapa,imagens){
    imagens??=await fetchMaps(mapa.imagens??[],this.notify,this.images)
    const u=this.u,rig=this.rig
    for(const k in imagens){
      // aretes é o horizonte do céu: já existe vazio, só troca a imagem.
      if(k in u)u[k].value=imagens[k].value
      else u[k]=imagens[k]
    }
    this.doMapa=imagens
    this.nucleo??=this.preloadMaps
    this.preloadMaps=[...this.nucleo,...Object.keys(imagens)]
    rig.paleta=mapa.clima?.paleta??null
    u.poeira.value.set(...piso.corPoeira,piso.poeira)
    this.mapa=mapa
    this.nevoa=mapa.clima?.nevoa??0
    this.mundo=await mapa.monta({T:pecasDoMapa,u,rig,renderer:this,r:this.r,scene:this.scene,stage:this.stage,imagens:this.images,
      view:this.view,celular:this.handheld,avisa:this.notify})
    this.mundo.configura?.(this.view)
    u.sight.value=this.view.sight*(mapa.clima?.visao??1)
    this.index=undefined
    this.force=true
  }
  soltaMundo(){
    for(const [k,g] of this.chunks){this.chunks.delete(k);release(g)}
    const antes={...this.u}
    this.mundo?.solta?.()
    this.mundo=null
    this.rig.limpaMapa()
    for(const k in this.doMapa){
      const t=this.doMapa[k].value
      t.dispose()
      this.images.items=this.images.items.filter(item=>item.texture!==t)
      if(k!=='aretes')delete this.u[k]
    }
    // Carro montado neste mapa ainda aponta pras texturas dele. O aquecimento do próximo não pode subir de novo o que saiu.
    this.fora??=new WeakSet()
    for(const k in antes)if(!(k in this.u)&&antes[k].value?.isTexture)this.fora.add(antes[k].value)
    this.barriers=new BarrierMeshes()
    this.lightMark=this.probeMark=-Infinity
    this.crashes.reset();this.trails.reset();this.leaves.reset()
  }
  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }
  async changeCar(id,tint=lineup[id].tint){
    if(!this.data[id])await this.model(id)
    prepareCoachView(this.data[id])
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[id]])
      this.car.removeFromParent()
      this.reflector.removeFromParent()
    }
    // Keep at most one pair per model. Disposing the last owner of the
    // full paint program used to make the driver relink the whole glass
    // and wheel shader during the first frame of every garage change.
    // CrashFX still owns and detaches the per-run deformed shell.
    let pair=this.garage.get(id)
    if(!pair){
      const car=new Motor(this.data[id],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      car.renderOrder=-40
      // Match the exact shell projection, but run no paint, light or
      // cabin shader behind the outer skin. The bias accommodates independent
      // depth rounding in the colour program. Dented cars bypass this pass.
      const z=new T.Mesh(car.shell.geometry,new T.ShaderMaterial({
        side:T.DoubleSide,colorWrite:false,uniforms:car.params,
        polygonOffset:true,polygonOffsetFactor:.23,polygonOffsetUnits:8,
        vertexShader:car.material.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      }))
      z.layers.set(9);z.visible=false;z.renderOrder=-35
      z.name='Shell depth'
      car.shell.add(z)
      car.cover=z
      // The puddle pass only needs a lighter silhouette.
      const reflector=new Motor(id===0?this.ownLite:this.trafficData[id],this.u,common,tint)
      reflector.traverse(o=>o.layers.set(8))
      reflector.renderOrder=-38
      pair={car,reflector}
      this.garage.set(id,pair)
    }
    this.car=pair.car
    this.reflector=pair.reflector
    this.car.setPaint(tint)
    this.reflector.setPaint(tint)
    this.scene.add(this.car,this.reflector)
    this.trails.reset()
    this.force=true
  }
  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view){
      this.view=view
      if(this.mainTarget.samples!==contorno(view)){this.mainTarget.dispose();this.mainTarget.samples=contorno(view)}
      this.u.sight.value=view.sight*(this.mapa.clima?.visao??1)
      this.mundo.configura?.(view)
      this.index=undefined
      this.force=true
    }
    if(!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.adaptive=adaptive
    const {paint,atlas}=effectPlan(view,scale,adaptive)
    const size=view===profiles[1]?paint:Math.min(512,Math.round(paint*1.25/32)*32) // cenário no vidro: um quarto a mais que o do lago
    this.sunCache.resolution=atlas
    if(this.cubos[0].width!==size){
      for(const c of this.cubos)c.setSize(size,size)
      this.sonda.face=0;this.sonda.troca=true
      this.probeMark=-Infinity
    }
    this.scale=scale
    this.mirrorScale=mirrorScale
    this.resize()
  }
  resize(exportPixels=0){
    this.width=Math.max(2,this.canvas.clientWidth);this.height=Math.max(2,this.canvas.clientHeight)
    const ratio=this.width/this.height
    const factor=exportPixels?Math.min(4096/Math.max(this.width,this.height),Math.sqrt(exportPixels/(this.width*this.height))):
      screenScale(this.width,this.height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(this.width*factor)),h=Math.max(2,Math.round(this.height*factor))
    this.camera.aspect=ratio
    this.camera.updateProjectionMatrix()
    const reconstruct=this.reconstruct!==false&&this.adaptive&&this.view!==profiles[1]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,this.width,this.height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    const {detail:density}=effectPlan(this.view,this.scale,this.adaptive,exportPixels)
    this.optics.resize(w,h,density,outW,outH)
    // Resolve subpixel rails and wires while stopped. During a drive the
    // temporal resolve and the dynamic resolution budget share this work.
    const ms=exportPixels?Math.max(.748,this.mirrorScale):this.mirrorScale
    this.mirrorTex.setSize(Math.max(144,Math.round(ms*w)),Math.max(108,Math.round(ms*h)))
    // A resolution change needs a fresh road mirror. It leaves the actual
    // positions of the sun, probe and vehicle unchanged. Preserve those
    // maps rather than rebuilding the entire cube on the first throttle.
    this.mirrorMark=-Infinity
    this.optics.valid=false
  }
  stream(d,jump=false){
    const c=Math.floor(d/CHUNK)
    if(this.index===c&&!jump)return
    this.index=c
    this.mundo.aquece?.(c)
    const {road,rear}=this.view
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=this.mundo.trecho(i)
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
    }
    this.mundo.trechos?.(this.chunks,c,road)
  }
  visible(d,back,ahead){
    for(const [i,g] of this.chunks){
      const offset=i*CHUNK-d
      g.visible=offset<ahead&&offset+CHUNK> -back
      const {panel,farCount,works,worksCount,bankDepth}=g.userData
      if(bankDepth)bankDepth.visible=g.visible&&offset>=-223&&offset<203
      const far=offset>71*this.view.verge||offset< -153*this.view.verge
      if(g.visible&&panel)panel.drawRange.count=far?farCount:Infinity
      if(g.visible&&works){
        const {contour,worksFull}=g.userData
        const distant=contour&&this.adaptive&&this.longRails!==false&&Math.abs(offset)>230&&
          works.boundingSphere.distanceToPoint(this.camera.position)>Math.max(156,this.mainTarget.height*.225)
        works.drawRange.start=distant?worksFull:0
        works.drawRange.count=distant?contour:far?worksCount:worksFull
      }
    }
  }
  setupPost(){
    this.mainTarget=target(1,1,true,false,contorno(this.view))
    this.optics=new Optics(this.mainTarget,this.u)
    this.motion=true
  }
  updateCar(s,shutter=false){
    const {d,l,vel}=s
    const a=heading(d)+(s.yaw||0)
    this.car.position.copy(roadPoint(d,l,-.00117*l*l+.009))
    this.car.rotation.set(Math.atan(grade(d)),-a,Math.atan(bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=Math.max(this.u.noite.value,this.u.farol.value,this.u.under.value,s.lamps||0,this.u.dusk.value*.62,this.u.rainCloud.value*.895)
    this.car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(this.car.params,s)
    this.car.updateAero?.(s)
    this.car.updateMatrixWorld()
    const buddy=this.reflector
    buddy.position.copy(this.car.position)
    buddy.quaternion.copy(this.car.quaternion)
    buddy.params.paintRGB.value.copy(this.car.params.paintRGB.value)
    buddy.params.coachFinish.value.copy(this.car.params.coachFinish.value)
    buddy.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    buddy.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(this.car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
    u.forest.value=serra?blend(d,forests,76):this.nevoa
  }
  // A second driver has the same bodywork and deformation mesh as the
  // local car. Both can select the same model: their paint, wheel frames,
  // glass and damage must still be independent. Reuse prepared geometry.
  partner(t){
    const id=t.id
    if(!this.data[id]){
      if(!t.requested){
        t.requested=true
        this.model(id).catch(()=>{}) // retain the small model on a failed transfer
      }
      return null
    }
    if(!this.partners.has(id)){
      const own={...this.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
      const car=new Motor(this.data[id],own,common,t.tint,this.data[0])
      car.params.surfaceTag.value=.78
      this.partners.set(id,car)
    }
    return this.partners.get(id)
  }
  updateTraffic(s,orbit,shutter=false){
    const cars=this.trafficPool,lights=this.u.cars.value,axes=this.u.axes.value
    const list=s.nearby??[]
    const back=this.look.enabled||this.incident?278:this.camIndex===4?146:26
    const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
    for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
      if(car.data.lite)this.standby[car.data.variant??t.id].push(car)
      car.removeFromParent()
      cars.delete(t)
    }
    let count=0
    for(const t of list){
      if(!visible(t))continue
      let car=cars.get(t)
      const partner=t.remote?this.partner(t):null
      if(partner&&car?.data.lite&&!car.panelDamage){
        car.removeFromParent()
        this.standby[t.id].push(car)
        car=null
      }
      if(!car){
        const index=fleetKey(t)
        car=partner||this.standby[index].pop()||new Motor(this.trafficData[index],this.u,common,t.tint)
        car.setPaint(t.tint)
        car.traverse(o=>o.layers.set(5))
        this.scene.add(car)
        cars.set(t,car)
      }
      const a=heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
      roadPoint(t.d,t.l,-.00117*t.l*t.l+.009,car.position)
      car.rotation.set(Math.atan(grade(t.d))*t.sign,-a,Math.atan(bank(t.d))*t.sign,'YXZ')
      if(!car.data.lite){
        car.params.playerPos.value.copy(car.position)
        car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
        car.params.odometer.value=t.d
        setCoat(car.params,s)
        car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
      }
      car.poseTraffic(t,this.u.lampsOn.value,shutter)
      if(t.cop&&!car.police)dress(car,car.data.variant)
      pulse(car,t,s,t.wrecked&&t.wreckTime>2.5)
      car.updateMatrixWorld()
      if(count<lights.length){
        this.localCars[count]=car
        lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
        axes[count].set(Math.sin(a),0,-Math.cos(a))
        count++
      }
    }
    this.localCars.length=count
    while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
  }
  positionCamera(s,orbit){
    const {d,l,vel}=s
    const cam=this.camera,aspect=cam.aspect
    const v=defaultViews[this.camIndex]
    const glance=this.look.enabled&&!orbit
    const cutaway=!orbit&&!glance&&impactView(s)
    this.incident=!!cutaway
    if(cutaway)orbit=cutaway
    const seated=orbit?.seat?orbit:null
    const driving=!!seated||this.camIndex===4&&!orbit&&!this.look.rear
    cam.near=driving?.077:.222
    const g=grade(d)
    const a=heading(d)
    const speed=smooth(2,70,Math.abs(vel))
    const relAspect=clamp(1.57/aspect,1,2.4)
    if(cam.view?.enabled)cam.clearViewOffset()
    if(orbit&&!seated){
      orbitCamera(cam,s,this.car.position,orbit)
    }else if(glance&&!driving){
      this.look.position(cam,s,this.car.position,this.camIndex)
    }else{
      const look=this.camIndex>=2
      const lead=heading(d+12+speed*8)-a
      const rot=a+(s.camYaw??s.yaw??0)*(look?.87:.42)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=v.y+(!look?(relAspect-1)*.52:0)
      const da=rot+(look?.04:.196)*lead
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-g*z+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(Math.atan(g)-v.tilt+(s.pitch||0)*.32,-da,(s.camRoll||0)+bank(d)*.48,'YXZ')
    }
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.u.eyePos.value.copy(cam.position)
    this.car.visible=!driving&&(!!orbit||glance||this.camIndex<3)
    this.cockpit.root.visible=driving
    if(driving)this.cockpit.update(s,cam,this.car,seated,glance?this.look.angle:0)
  }
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const center=roadPoint(plan.anchor+28,0,3.8)
      const dir=u.sun.value.clone()
      dir.y=Math.max(mix(.537,.354,u.dusk.value),dir.y)
      c.position.copy(center).addScaledVector(dir,116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    this.visible(plan.anchor,77,162)
    // Camada 10: vulto simples que só existe pra fazer sombra.
    c.layers.set(0);c.layers.enable(10)
    this.r.render(this.scene,c)
    if(this.mundo.folhaSombra){
      // Folhagem recortada tem o próprio material de profundidade.
      c.layers.set(3)
      this.mundo.passe?.(3)
      this.scene.overrideMaterial=this.mundo.folhaSombra
      this.r.autoClear=false
      this.r.render(this.scene,c)
      this.r.autoClear=true
    }
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    if(plan.complete(u))this.lightMark=plan.anchor
  }
  // Uma captura inteira sai do mesmo ponto da estrada, um pouco à frente: quando ela aparece o carro já chegou lá.
  // Enquanto as faces da próxima são feitas, a atual entra por cima da anterior na mesma proporção. Sem salto e sem emenda.
  reflections(d,quantas=1,passo=0){
    const S=this.sonda,u=this.u,cube=this.cubeCam,inteira=this.force||S.troca||Math.abs(d-S.antes)>60
    u.passId.value=2
    this.visible(d,106,144)
    this.mundo.passe?.(2)
    if(inteira){S.face=0;S.troca=false}
    const FACES=S.voltas%3?[2,5,0,4,1]:[2,5,0,4,1,3] // a de baixo só vê asfalto: uma volta em três basta
    for(let i=inteira?6:quantas;i>0;i--){
      const alvo=this.cubos[(S.agora+2)%3]
      if(!S.face){
        const s=this.estado.s,frente=inteira?0:Math.min(14,Math.max(0,passo)*FACES.length/quantas*1.8)
        if(frente>.05)roadPoint(s.d+frente,s.l,1.75,S.onde);else{S.onde.copy(this.car.position);S.onde.y+=1.35}
        cube.position.copy(S.onde);cube.updateMatrixWorld()
        S.ordem=inteira?[2,5,0,4,1,3]:FACES
        if(cube.coordinateSystem!==this.r.coordinateSystem){cube.coordinateSystem=this.r.coordinateSystem;cube.updateCoordinateSystem();cube.updateMatrixWorld()}
      }
      const ultima=S.face===S.ordem.length-1
      alvo.texture.generateMipmaps=ultima
      this.r.setRenderTarget(alvo,S.ordem[S.face])
      this.r.render(this.scene,cube.children[S.ordem[S.face]])
      if(!ultima){S.face++;continue}
      S.face=0;S.voltas++
      S.agora=(S.agora+2)%3
      u.probeAntes.value=u.probe.value;u.probeAntesOnde.value.copy(u.probeOnde.value)
      u.probe.value=alvo.texture;u.probeOnde.value.set(S.onde.x,S.onde.y,S.onde.z,0)
      if(inteira){u.probeAntes.value=alvo.texture;u.probeAntesOnde.value.copy(u.probeOnde.value);u.probeOnde.value.w=1;break}
    }
    if(S.face)u.probeOnde.value.w=Math.max(u.probeOnde.value.w,S.face/S.ordem.length)
    S.antes=d
    this.probeMark=d
    u.passId.value=0
  }
  mirror(d){
    const u=this.u,cam=this.camera,c=this.mirrorCamera
    const dir=new V(Math.sin(heading(d)),0,-Math.cos(heading(d)))
    const lateral=new V(-dir.z,0,dir.x)
    const normal=new V(0,1,0).addScaledVector(dir,-grade(d)).addScaledVector(lateral,-bank(d)).normalize()
    const plane=roadPoint(d)
    const h=cam.position.clone().sub(plane).dot(normal)
    c.position.copy(cam.position).addScaledVector(normal,-2*h)
    c.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
    c.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=cam.near;c.far=cam.far
    c.view=cam.view
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    this.visible(d,this.look.enabled||this.incident?267:this.cockpit.root.visible?155:79,267)
    this.mundo.passe?.(1)
    const target=this.mirrorTex
    const rows=this.adaptive&&this.reflectionCrop!==false&&!this.look.enabled&&!this.incident?
      reflectionBand(this.chunks,u.mirrorVP.value,target.height):target.height
    target.scissor.set(0,0,target.width,rows)
    target.scissorTest=rows!==target.height
    this.r.setRenderTarget(target)
    this.r.render(this.scene,c)
    u.passId.value=0
  }
  // Reuse the same simulation instant, shadow map, mirrors and world
  // transforms for subsequent samples at rest or in Photo.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.luzes(this.camera,this.car,this.rig.clima,this.efeitos.passos)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    this.stream(d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,time)
    const nivel=this.efeitos=efeitos(this.view,this.handheld)
    this.u.reflexos.value=nivel.reflexos
    this.u.lataria.value=nivel.lataria
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    const estado=this.estado??={}
    Object.assign(estado,{s,d,tempo:time,camera:this.camera,view:this.view,forca:this.force,orbita:!!orbit})
    this.mundo.comeca?.(estado)
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.cabinDepth!==false&&this.adaptive&&!still&&!orbit
    this.positionCamera(s,orbit)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    this.updateTraffic(s,orbit,shutter)
    sirens(this.u,s)
    this.rival.update(s,orbit,this.look.rear)
    this.precipitation.update(s,this.camera,this.mainTarget.height)
    this.leaves.update(s,this.camera.position)
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.halos.update(nivel.passos>0,this.car,this.car.visible,this.localCars,this.u.lampOutput.value,this.camera,this.u.farol.value)
    this.scene.updateMatrixWorld()
    const around=!!orbit||this.look.enabled||this.incident
    estado.emVolta=around
    estado.cabine=this.cockpit.root.visible
    this.mundo.update(estado)
    const request=this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    estado.corte=this.force||this.prevView!==this.camIndex
    this.mundo.agua?.(estado)
    // Puddles keep their world-space projection between refreshes.
    // Always refresh on cuts and every time the viewpoint changes abruptly.
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    const skip=this.scale<.932&&!reframe&&!orbit&&time>0
    const moving=this.adaptive&&skip&&this.scale<.842&&this.interleave!==false
    const schedule=reflectionSchedule(this.frame,skip,moving,!!request,
      Math.abs(this.mirrorMark-d),Math.abs(s.yaw-this.mirrorYaw),Math.abs(this.probeMark-d),
      this.frame-this.roadFrame,this.frame-this.paintFrame)
    // Andando, o reflexo do carro anda todo quadro; em tela de 30 quadros, duas faces por vez. Aparelho apertado: quadro sim, quadro não.
    const passo=Math.max(0,d-(this.dAntes??d)),dt=Math.max(0,time-(this.tAntes??time))
    this.dAntes=d;this.tAntes=time
    const leve=this.view===profiles[1],apertado=leve||this.scale<.6
    if(this.force||this.sonda.troca||reframe&&!moving)this.reflections(d,6)
    else if((passo>.002||schedule&2)&&(!apertado||this.frame%2)){
      this.reflections(d,!apertado&&dt>.026?2:1,passo*(apertado?2:1))
      this.paintFrame=this.frame
    }else if(!this.sonda.face)this.u.probeOnde.value.w=Math.min(1,this.u.probeOnde.value.w+.2)
    if(reframe||(schedule&1)&&this.u.damp.value>.001){
      this.roadFrame=this.frame
      this.mirror(d)
      this.mirrorMark=d
      this.mirrorYaw=s.yaw
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.visible(d,165,102)
      this.mundo.passe?.(1)
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      // Auto's zero is a request for the adaptive atlas, not unlit trim.
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,moving?Math.min(2048,sunWidth):sunWidth,!!orbit,reframe,moving)
    }
    this.mundo.passe?.(0)
    this.optics.luzes(this.camera,this.car,this.rig.clima,this.efeitos.passos)
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens)
    this.prevView=this.camIndex
    this.force=false
    this.visible(d,around?this.view.back:74,this.view.ahead)
    this.r.setRenderTarget(this.mainTarget)
    // No Leve, dirigindo, a cena usa o mesmo carro simples do reflexo (14 mil triângulos no lugar de 118 mil).
    // Amassou, volta o completo: é ele que mostra a batida.
    const simples=this.view===profiles[1]&&!around&&!still&&this.camIndex<2&&this.car.visible&&!this.car.panelDamage?.damaged
    if(simples){this.car.visible=false;this.camera.layers.enable(8)}
    const restore=simples?null:beginCoachView(this.car,this.camera,!around&&this.camIndex<2&&!still,this.crashes.player)
    const cover=this.car.cover
    if(cover){
      cover.geometry=this.car.shell.geometry
      cover.visible=!!(this.bodyDepth!==false&&restore)
    }
    const combined=this.mergeStrips!==false&&this.adaptive&&!around&&!still
    if(combined)this.mundo.antes?.(this.camera)
    try{
      this.r.render(this.scene,this.camera)
    }finally{
      if(combined)this.mundo.depois?.()
      restore?.()
      if(cover)cover.visible=false
      if(simples){this.car.visible=true;this.camera.layers.disable(8)}
    }
    this.optics.finish(this.r)
    this.frame++
  }
}
