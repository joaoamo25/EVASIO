// Desafiar um amigo: monta o texto e entrega do jeito que o aparelho deixar.
export function desafio({escapou,tempo,finos,km,carro,mapa}){
  const feito=escapou?`Escapei da polícia em ${tempo} no mapa ${mapa}, de ${carro}, com ${finos} ${finos===1?'fino':'finos'}.`:`Cheguei a ${km} km no mapa ${mapa}, de ${carro}, antes de a polícia me pegar.`
  return `${feito} Duvido você ${escapou?'fazer melhor':'escapar'}. Jogo EVASIO, do @joao.escala1p1`
}
// Endereço que vale a pena mandar: o oficial, se a página disser qual é; nunca um arquivo do disco nem um quadro.
export function endereco(){
  const oficial=document.querySelector('link[rel=canonical]')?.href
  if(oficial)return oficial
  let topo=true
  try{topo=window.top===window}catch{topo=false}
  return topo&&/^https?:$/.test(location.protocol)&&!/^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname)?location.href.split(/[?#]/)[0]:''
}
async function copia(tudo){
  try{await navigator.clipboard.writeText(tudo);return true}catch{}
  // Dentro de um quadro ou aberto do disco o jeito novo costuma ser negado; o antigo ainda passa.
  const foco=document.activeElement,t=document.createElement('textarea')
  t.value=tudo;t.readOnly=true;t.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px'
  document.body.append(t);t.select();t.setSelectionRange(0,tudo.length)
  let deu=false
  try{deu=document.execCommand('copy')}catch{}
  t.remove();foco?.focus?.({preventScroll:true})
  return deu
}
// 'enviou', 'desistiu', 'copiou' ou 'mostra' (nada deu certo: a tela mostra o texto).
export async function compartilha(texto){
  const url=endereco()
  if(typeof navigator.share==='function')try{await navigator.share(url?{text:texto,url}:{text:texto});return 'enviou'}
  catch(e){if(e?.name==='AbortError')return 'desistiu'}
  return await copia(url?texto+' '+url:texto)?'copiou':'mostra'
}
