// Lista dos mapas e a troca de um pro outro. Leve de propósito: entra no download inicial.
// O conteúdo de cada mapa mora em src/mapas/<id>/ e só é baixado quando alguém escolhe. Ver COMO_FAZER.md.
import {tracaEstrada} from '../route.js'
import {defineClima} from '../climate.js'
import {climas} from '../clima.js'
import {defineRegras} from '../chase.js'

// Ordem = dificuldade. Mapa sem pasta ainda não aparece no menu.
const catalogo=[
  {id:'praia',nome:'Praia',ordem:1,lugar:'Havaí'},
  {id:'campo',nome:'Dolomitas',ordem:2,lugar:'Itália'},
  {id:'outback',nome:'Outback',ordem:3,lugar:'Austrália'},
  {id:'novayork',nome:'Nova York',ordem:4,lugar:'Estados Unidos'},
  {id:'toquio',nome:'Tóquio',ordem:5,lugar:'Japão'},
  {id:'teste',nome:'Pista de teste',ordem:99,lugar:'Só pra conferir o motor',oculto:true}
]
// O Vite troca esta chamada pela lista das pastas que existem. No Node (testes) ela não existe.
const fontes=import.meta.env?import.meta.glob('./*/index.js'):null
const existe=id=>!fontes||`./${id}/index.js` in fontes
const busca=id=>fontes?fontes[`./${id}/index.js`]():import(/* @vite-ignore */`./${id}/index.js`)

export const PADRAO='campo'
// Baixa o código do mapa sem mexer em nada. Se a rede falhar, falha aqui, com o mapa antigo ainda de pé.
export const adianta=id=>busca(id)
export const mapas=(todos=false)=>catalogo.filter(m=>existe(m.id)&&(todos||!m.oculto)).sort((a,b)=>a.ordem-b.ordem)
export const resumo=id=>catalogo.find(m=>m.id===id&&existe(id))

// Textos que falam da saída do mapa. A ficha troca o que quiser.
const textos={saida:'saída',frase:'Fuja antes de a polícia fechar a estrada.',fugiu:'A estrada fechou atrás de você.',fechou:'Fecharam a estrada.'}
export let mapaAtual=null

// Carrega a ficha e põe a estrada, o clima e as regras dela em vigor. Não desenha nada: serve no Node também.
export async function escolheMapa(id=PADRAO){
  const base=resumo(id)??resumo(PADRAO)
  const {default:ficha}=await busca(base.id)
  const mapa={...base,...ficha,id:base.id,textos:{...textos,...ficha.textos}}
  tracaEstrada(mapa.estrada?{nome:mapa.nome,chegada:mapa.textos.saida,...mapa.estrada}:null)
  defineClima(mapa.clima)
  defineRegras(mapa.regras)
  confere(mapa)
  return mapaAtual=mapa
}
// Erro de ficha aparece aqui, com o nome do campo, e não como tela preta lá na frente.
function confere(m){
  const e=m.estrada,r=m.regras||{}
  if(typeof m.monta!=='function')throw Error('Mapa '+m.id+': falta monta(ctx)')
  const c=m.clima?.estilo
  if(c&&!climas[c])throw Error('Mapa '+m.id+': clima.estilo "'+c+'" não existe. Use um destes: '+Object.keys(climas).join(', '))
  if(!e)return
  const total=e.comprimento??(e.trechos?e.trechos.reduce((a,t)=>a+t.m,0):Infinity)
  if(!(r.meta>0))throw Error('Mapa '+m.id+': regras.meta é obrigatória')
  if(total<r.meta+900)throw Error('Mapa '+m.id+': a estrada tem que passar 900 m da meta (tem '+Math.round(total)+', meta '+r.meta+')')
}
