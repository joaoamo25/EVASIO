// O mundo da base, peça por peça, atrás do contrato de mapa. Era o miolo do renderer.js.
import * as T from 'three'
import {boscoData} from '../../bosco.js'
import {loadCrinale,loadFunivia,loadObservatory,loadStella,loadTiming} from '../../longe.js'
import {habitatData,Nature} from '../../nature.js'
import {Riva} from '../../riva.js'
import {readRiva} from '../../riva-records.js'
import {signage} from '../../signage.js'
import {surfaceMaterials} from '../../surface.js'
import {Landscape} from '../../landscape.js'
import {corridor} from '../../road.js'
import {RoadBands} from '../../road-bands.js'
import {loadVillages} from '../../villages.js'
import {loadTunnels} from '../../tunnels.js'
import {loadForte} from '../../forte.js'
import {loadPorto} from '../../porto.js'
import {loadCascata} from '../../cascata.js'
import {loadSprigs} from '../../sprigs.js'
import {loadIvy} from '../../ivy.js'
import {falesiaData} from '../../falesia.js'
import {pietraData} from '../../pietra.js'
import {argineData} from '../../argine.js'
import {SoilView} from '../../soil-view.js'
import {loadSottobosco} from '../../sottobosco.js'
import {loadWings} from '../../wings.js'
import {loadBridges} from '../../bridges.js'
import {loadBasin} from '../../basin.js'
import {CHUNK} from '../../route.js'

export async function monta(ctx){
  const {u,scene,stage,imagens:images,r}=ctx
  const jaHavia=new Set(Object.values(u).map(x=>x.value)),nomes=new Set(Object.keys(u)),imagensAntes=new Set(images.items)
  const landscape=new Landscape()
  landscape.warm(0)
  const [habitat,loam]=await Promise.all([habitatData(),boscoData()])
  u.bosco={value:loam}
  u.signs={value:signage()}
  const soil=new SoilView(u)
  const [villages,bridges,basin,tunnels,funivia,stella,forte,wings,porto,ivy,sprigs,cascade,observatory,timing,understory,relief,strata,bankBeds,crinale,coast]=await Promise.all([
    loadVillages(u,r,images),loadBridges(u,images),loadBasin(u),
    loadTunnels(u,images),loadFunivia(u),loadStella(u,images),loadForte(u,images),loadWings(u),loadPorto(u),loadIvy(u),loadSprigs(u,habitat),loadCascata(u),loadObservatory(u),loadTiming(u),loadSottobosco(u),falesiaData(),pietraData(),argineData(),loadCrinale(u),readRiva()
  ].map(pending=>Promise.resolve(pending).then(result=>{ctx.avisa?.();return result})))
  basin.root.add(forte.root,wings.root,porto.root)
  basin.crossings=bridges.root
  const materials=surfaceMaterials(u)
  const nature=new Nature(habitat,u,landscape,relief,strata,bankBeds)
  const riva=new Riva(habitat,u,coast)
  const bands=new RoadBands(stage)
  // A ordem importa: em profundidade igual quem entra primeiro é desenhado primeiro.
  const raizes=[crinale.root,observatory.root,timing.root,villages.root,bridges.root,basin.root,tunnels.root,funivia.root,stella.root,riva.root,nature.root,ivy.root,sprigs.root,cascade.root,understory.root]
  scene.add(...raizes)
  return {
    villages,funivia,nature,basin,raizes:[nature.root,basin.root,sprigs.root,ivy.root],
    materiais:[materials.stream],
    folhaSombra:nature.depth,folhaExemplo:nature.sets[5],
    configura(view){nature.view=view;nature.density=view.density;landscape.configure(view)},
    aquece(c){landscape.warm(c)},
    trecho:i=>corridor(i*CHUNK,materials,landscape.get('road',i)),
    trechos(chunks,c,road){bands.sync(chunks,c,road)},
    comeca({d,tempo,s}){
      forte.update(d,tempo)
      cascade.update(d,nature.density)
      observatory.update(d,tempo)
      timing.update(s)
      porto.update(d,tempo)
      wings.update(d,tempo)
      villages.update(d)
      funivia.update(d,tempo)
      stella.update(d,tempo)
    },
    update({d,view,forca,emVolta,cabine,camera}){
      crinale.update(d,view,emVolta)
      bridges.update(d,view,emVolta)
      tunnels.update(d,view,emVolta)
      nature.populate(d,forca,emVolta,cabine,camera)
      soil.update(landscape,d)
      ivy.update(nature,d,emVolta)
      sprigs.update(nature,emVolta,forca)
      understory.update(nature,emVolta,forca,camera)
      riva.update(nature,emVolta,forca,camera)
    },
    agua({camera,corte,orbita,view}){basin.update(r,camera,corte,orbita,view)},
    passe(n){nature.selectPass(n)},
    antes(camera){bands.begin(camera)},
    depois(){bands.end()},
    solta(){
      landscape.worker?.terminate()
      basin.target.dispose()
      const feitas=new Set()
      for(const raiz of [...raizes,bands.root]){
        raiz.removeFromParent()
        raiz.traverse(o=>{
          o.geometry?.dispose();o.dispose?.() // instâncias têm buffers só delas
          for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
            if(feitas.has(m))continue
            feitas.add(m)
            // Atlas de vila, ponte e túnel vivem só nos materiais: saem junto. Textura do núcleo fica.
            for(const x of Object.values(m.uniforms??{})){
              const t=x?.value
              if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&!jaHavia.has(t))t.dispose()
            }
            m.dispose()
          }
        })
      }
      for(const m of Object.values(materials))m.dispose()
      // O que este mundo pendurou nas luzes e no banco de imagens também sai.
      for(const k of Object.keys(u))if(!nomes.has(k)){u[k].value?.isTexture&&u[k].value.dispose();delete u[k]}
      images.items=images.items.filter(item=>imagensAntes.has(item)||void item.texture.dispose())
    }
  }
}
