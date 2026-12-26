// Garagem: a lista de carros e de mapas, o que fica guardado no aparelho e a troca do carro do jogador.
// Trocar nome, cor ou número é aqui, e só aqui. Nada nesta página toca na tela.
import {abrePacote} from './asset.js'
import {resumo} from './mapas/index.js'
import {lerCarro,dono} from './motor.js'
import {fichas} from './fichas.js'

// Tintas da casa, com nome de prancheta. `fosco`: 1 acetinado, 2 perolado.
const T={
  prata:{nome:'Prata',hex:'#aeb6bd'},ardosia:{nome:'Ardósia',hex:'#5b6670'},nanquim:{nome:'Nanquim',hex:'#14171b'},papel:{nome:'Papel',hex:'#dcdad2',fosco:2},
  cota:{nome:'Cota',hex:'#e0a800'},planta:{nome:'Planta',hex:'#1a4383'},rubro:{nome:'Rubro',hex:'#a31a12'},
  grafite:{nome:'Grafite',hex:'#4b545c'},carvao:{nome:'Carvão',hex:'#2b3138'},tangerina:{nome:'Tangerina',hex:'#c2410c'},mata:{nome:'Mata',hex:'#17493a'},
  areia:{nome:'Areia',hex:'#b59d78',fosco:1},ceu:{nome:'Céu',hex:'#5d93b5'},vinho:{nome:'Vinho',hex:'#5c1424',fosco:2}
}
const duas=(tinta,segunda)=>({...tinta,segunda})
// O carro de verdade (motor, peso, pneu, câmbio) mora em fichas.js. As barras da tela, de 0 a 10, saem de lá.
export const CARROS=[
  {id:'s',nome:'ESCALA S',curto:'S',linha:'Cupê de motor traseiro. Equilibrado, aceita erro.',mapa:'praia',cores:[T.ardosia,T.prata,T.nanquim,T.papel,T.cota,T.planta,T.rubro]},
  {id:'shibuya',nome:'ESCALA SHIBUYA',curto:'SHIBUYA',linha:'Kit largo e asa alta. Anda muito, amassa fácil.',mapa:'toquio',cores:[duas(T.tangerina,'#15181c'),duas(T.nanquim,'#a31a12'),duas(T.papel,'#1a4383'),duas(T.cota,'#15181c'),duas(T.vinho,'#0f1114')]},
  {id:'touge',nome:'ESCALA TOUGE',curto:'TOUGE',linha:'Solta a traseira e segura no pé. Nasceu pra descer serra.',mapa:'campo',cores:[T.carvao,T.papel,T.ceu,T.rubro,T.cota]},
  {id:'perua',nome:'ESCALA PERUA',curto:'PERUA',linha:'Perua de família com motor de corrida. Pesada e dura.',mapa:'novayork',cores:[T.grafite,T.nanquim,T.mata,T.papel,T.rubro]},
  {id:'rali80',nome:'ESCALA RALI 80',curto:'RALI 80',linha:'Quadradão de rali dos anos 80. Aguenta tudo.',mapa:'outback',cores:[T.papel,T.rubro,T.planta,T.mata,T.cota]},
  {id:'cunha',nome:'ESCALA CUNHA',curto:'CUNHA',linha:'Curto e baixo, em forma de cunha. Vira num sopro.',mapa:'outback',cores:[T.rubro,T.papel,T.mata,T.cota,T.planta]},
  {id:'central',nome:'ESCALA CENTRAL',curto:'CENTRAL',linha:'Motor no meio. Preciso na curva e o mais frágil.',mapa:'toquio',cores:[T.rubro,T.prata,T.nanquim,T.cota,T.planta]},
  {id:'sedan_rali',nome:'ESCALA SEDÃ',curto:'SEDÃ',linha:'Sedã de rali com asa. Faz tudo bem.',mapa:'toquio',cores:[T.planta,T.papel,T.grafite,T.rubro,T.nanquim]}
]
// Do mais fácil ao mais difícil. Cada um abre quando o jogador escapa do anterior.
export const MAPAS=[
  {id:'praia',arte:'praia',nome:'Praia',lugar:'Havaí',linha:'Avenida larga, mar de um lado, vulcão no fundo.'},
  {id:'campo',arte:'dolomitas',nome:'Dolomitas',lugar:'Itália',linha:'Serra italiana, curva atrás de curva.'},
  {id:'outback',arte:'outback',nome:'Outback',lugar:'Austrália',linha:'Terra vermelha, poeira e pouca aderência.'},
  {id:'novayork',arte:'nova_york',nome:'Nova York',lugar:'Estados Unidos',linha:'Avenida cheia, esquina e viaduto.'},
  {id:'toquio',arte:'toquio',nome:'Tóquio',lugar:'Japão',linha:'Neon, chuva e espaço nenhum.'}
].filter(m=>resumo(m.id)) // mapa que ainda não tem pasta não aparece
export const achaCarro=id=>CARROS.find(c=>c.id===id)||CARROS[0]
export const achaMapa=id=>MAPAS.find(m=>m.id===id)||MAPAS[0]

// Três barras: quanto anda (potência por quilo e máxima), quanto agarra (asfalto e terra) e quanto apanha.
export function barras({power,weight,speed,mu,terra,dano}){
  const nota=x=>Math.max(1,Math.min(10,Math.round(x)))
  return {velocidade:nota(9*(.5*power/weight/.292+.5*speed/311)),aderencia:nota(8*mu*(.6+.4*terra)),resistencia:nota(6+(1-dano)/.075)}
}
for(const c of CARROS)c.barras=barras(fichas[c.id])

// ---- o que fica no aparelho. Dentro de um quadro sem permissão o navegador nega: aí vale só enquanto a página está aberta.
const CHAVE='fuga-garagem'
export class Guardado{
  constructor(){
    this.d={carro:'s',mapa:MAPAS[0].id,cores:{},feitos:{},treino:false,corridas:0}
    try{
      const v=JSON.parse(localStorage.getItem(CHAVE))
      if(v&&typeof v==='object'){
        if(CARROS.some(c=>c.id===v.carro))this.d.carro=v.carro
        if(MAPAS.some(m=>m.id===v.mapa))this.d.mapa=v.mapa
        for(const c of CARROS)if(c.cores[v.cores?.[c.id]])this.d.cores[c.id]=v.cores[c.id]
        for(const m of MAPAS){const f=v.feitos?.[m.id];if(f&&Number.isFinite(f.fugas))this.d.feitos[m.id]={fugas:Math.max(0,f.fugas|0),melhor:Number.isFinite(f.melhor)?Math.max(0,f.melhor):0}}
        this.d.treino=v.treino===true
        this.d.corridas=Number.isFinite(v.corridas)?v.corridas|0:0
      }
    }catch{}
    if(!this.aberto(this.d.mapa))this.d.treino=true
  }
  salva(){try{localStorage.setItem(CHAVE,JSON.stringify(this.d))}catch{}}
  get carro(){return achaCarro(this.d.carro)}
  get mapa(){return achaMapa(this.d.mapa)}
  cor(id=this.d.carro){const c=achaCarro(id);return c.cores[this.d.cores[id]??0]||c.cores[0]}
  fugas(id){return this.d.feitos[id]?.fugas||0}
  melhor(id){return this.d.feitos[id]?.melhor||0}
  aberto(id){const i=MAPAS.findIndex(m=>m.id===id);return i<=0||this.fugas(MAPAS[i-1].id)>0||this.fugas(id)>0}
  // Devolve o que aconteceu: {recorde, abriu: mapa recém-aberto}
  escapou(id,tempo){
    const i=MAPAS.findIndex(m=>m.id===id),prox=MAPAS[i+1],fechado=prox&&!this.aberto(prox.id)
    const f=this.d.feitos[id]??={fugas:0,melhor:0},recorde=!f.melhor||tempo<f.melhor
    f.fugas++
    if(recorde)f.melhor=tempo
    this.salva()
    return {recorde,abriu:fechado?prox:null}
  }
}

// ---- arquivos dos carros: um por modelo, compactado, baixado só quando alguém escolhe
const baixados=new Map()
async function abre(id){
  const {cheio,leve}=await abrePacote('./carros/'+id+'.bin'),nome=achaCarro(id).nome
  return {cheio:lerCarro(cheio(),{own:'escala',label:nome}),leve:leve?lerCarro(leve(),{lite:true,own:'escala',label:nome}):null}
}
export function baixaCarro(id){
  if(!baixados.has(id)){
    const p=abre(id)
    p.catch(()=>baixados.delete(id))
    baixados.set(id,p)
  }
  const p=baixados.get(id)
  baixados.delete(id);baixados.set(id,p) // o mais recente por último
  return p
}

// ---- o primeiro carro: o que ficou escolhido da última vez entra direto no carregamento do jogo.
export function primeiro(guardado){
  const vai=(async()=>{
    const id=guardado.d.carro
    try{const c=await baixaCarro(id);return {id,cheio:c.cheio,leve:c.leve??(await baixaCarro('s')).leve}}
    catch(e){if(id==='s')throw e;console.warn(e);guardado.d.carro='s';return {id:'s',...await baixaCarro('s')}}
  })()
  dono.abre=()=>vai
  return async game=>{const {id}=await vai;game.vestido=id;pares.set(id,game.garage.get(0));const c=guardado.cor(id);pinta(game.car,c);pinta(game.reflector,c)}
}
// ---- veste o carro escolhido no jogo. O desenhista original guarda um par por número; o nosso é sempre o 0.
const pares=new Map()
// Uma troca de cada vez: duas ao mesmo tempo montavam o mesmo carro em dobro e um deles ficava na memória.
let fila=Promise.resolve()
export const vestir=(...a)=>fila=fila.catch(()=>{}).then(()=>troca(...a))
async function troca(game,id,cor){
  let {cheio,leve}=await baixaCarro(id)
  leve??=game.ownLite??(await baixaCarro('s')).leve
  if(game.vestido!==id){
    game.data[0]=cheio
    game.ownLite=leve
    const par=pares.get(id)
    if(par)game.garage.set(0,par)
    else game.garage.delete(0)
    await game.changeCar(0,cor.hex)
    pares.set(id,game.garage.get(0))
    game.vestido=id
    arruma(game,id)
  }
  pinta(game.car,cor);pinta(game.reflector,cor)
  game.force=true
}
// Celular tem pouca memória de vídeo: ficam os três últimos carros, o resto sai.
export function arruma(game,...ficam){
  for(const id of [...baixados.keys()].slice(0,-3)){
    if(ficam.includes(id)||id===game.vestido)continue
    const par=pares.get(id)
    pares.delete(id)
    baixados.get(id).then(({cheio,leve})=>{
      for(const d of [cheio,leve])if(d&&d!==game.ownLite){d.body.dispose();d.wheel.dispose()}
    }).catch(()=>{})
    baixados.delete(id)
    if(par)for(const m of [par.car,par.reflector]){m.removeFromParent();m.material.dispose()}
  }
}
export function pinta(motor,cor){
  motor.setPaint(cor.hex)
  motor.setDesign([0,cor.fosco||0,0]) // rodas na cor em que cada carro foi desenhado
  motor.params.segunda?.value.copy(motor.tinta(cor.segunda||'#0b0c0e'))
}
