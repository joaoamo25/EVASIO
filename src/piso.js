// Em que o pneu está pisando. Cada roda pergunta por si: duas rodas na areia e duas no asfalto puxam o carro para a
// areia, como na vida. d = metros ao longo da estrada, l = metros de lado (negativo é a esquerda).
//
// Quem diz o chão é o mapa: campo `piso` da ficha dele (route.js), com tipo, aderência e aspereza. Aqui mora só o que
// cada tipo de chão faz com o pneu. Dois campos opcionais na ficha do mapa:
//   fora:'areia'          o que tem depois da borda da pista (praia: areia; campo: grama)
//   em:(d,l)=>'cascalho'  chão que muda de lugar pra lugar; devolva undefined para ficar com o do mapa
import {forma} from './fichas.js'
import {noise,pave,piso as doMapa} from './route.js'

// seco/molhado: parte da aderência do asfalto seco. pico: quantas vezes mais ângulo o pneu precisa para dar o máximo.
// desliza: quanto ele ainda segura depois de soltar. rola: resistência ao rolamento.
// solto: 1 para chão que o pneu cava (terra, areia, grama), onde vale o multiplicador "terra" da ficha do carro.
const tipo=(nome,seco,molhado,pico,desliza,rola,solto=0)=>({nome,seco,molhado,pico,rola,solto,desliza,...forma(desliza)})
export const PISOS={
  asfalto:tipo('asfalto',1,.82,1,.80,.013),
  // Asfalto encharcado de propósito: chova ou não.
  molhado:tipo('asfalto molhado',.80,.80,1.08,.76,.016),
  terra:tipo('terra batida',.80,.65,2.0,.93,.030,1),
  cascalho:tipo('cascalho',.71,.65,2.3,.94,.042,1),
  areia:tipo('areia fofa',.50,.54,2.6,.96,.20,1),
  grama:tipo('grama',.50,.36,1.8,.88,.085,1)
}
// Terra não é toda igual: o meio do trilho é batido, a borda e alguns trechos juntam cascalho solto.
const trilho=(d,l)=>(l<0?-l:l)>pave(d)-1.35+.7*noise(d*.043,l<0?17:61)||noise(d*.021,8)>.62?'cascalho':'terra'

let lido=null,dentro=PISOS.asfalto,na=null,manual=null
// Areia batida de praia não é a areia fofa da beira: se a ficha do mapa deu a aderência, vale a dela.
function le(){
  lido=doMapa
  const base=PISOS[lido.tipo]??PISOS.asfalto,mu=lido.tipo!=='asfalto'&&lido.aderencia===1?base.seco:lido.aderencia??base.seco // 1 é o valor de quem não disse
  dentro=mu===base.seco?base:{...base,seco:mu,molhado:mu*base.molhado/base.seco,rola:lido.tipo==='areia'?.05:base.rola}
  na=lido.em??(lido.tipo==='terra'?trilho:null)
}
const acha=nome=>{const p=PISOS[nome];return p&&nome===lido.tipo?dentro:p??dentro}
export function superficie(d,l){
  if(manual)return PISOS[manual(d,l)]??PISOS.asfalto
  if(doMapa!==lido)le()
  if(lido.fora&&(l<0?-l:l)>pave(d))return acha(lido.fora)
  return na?acha(na(d,l)):dentro
}
// O nome do chão em qualquer ponto da estrada: 'asfalto', 'terra', 'areia'...
export function piso(d,l){
  const p=superficie(d,l)
  for(const k in PISOS)if(PISOS[k].nome===p.nome)return k
  return 'asfalto'
}
// Para teste: usaPiso('areia') ou usaPiso((d,l)=>'terra') passa por cima do mapa, usaPiso() devolve ao mapa.
export function usaPiso(m){
  if(m!=null&&typeof m!=='function'&&!PISOS[m])throw Error('Piso desconhecido: '+m)
  manual=m==null?null:typeof m==='function'?m:m==='terra'?trilho:()=>m
}

// Aderência do ponto, já com a chuva: 1 é o asfalto seco. "terra" vem da ficha do carro.
export function agarra(p,molha,terra=1){
  return (p.seco+(p.molhado-p.seco)*molha)*(1+(terra-1)*p.solto)
}
// Estrada úmida depois da chuva ainda segura bem; com água caindo é que some aderência. Túnel é seco.
export const agua=(s,tunel=s.lamps||0)=>s.wetness*(.62+.38*(s.rain||0))*(1-.6*tunel)
