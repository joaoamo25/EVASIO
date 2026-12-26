// Entra antes dos testes (npm test). Duas pontes entre os testes da base e o jeito da FUGA:
// folha de estilo importada pelo código vira módulo vazio, e modelo que hoje mora dentro de um pacote
// (public/pacote) é lido como se ainda fosse arquivo solto em public/models.
import {registerHooks} from 'node:module'
const ponte=new URL('./arquivos.mjs',import.meta.url).href,direta=new URL('./arquivos-sync.mjs',import.meta.url).href
const troca={'node:fs/promises':ponte,'node:fs':direta}
registerHooks({
  resolve(nome,contexto,segue){
    if(troca[nome]&&/\/tests\/[^/]+\.test\.js$/.test(contexto.parentURL||''))return {url:troca[nome],shortCircuit:true}
    return segue(nome,contexto)
  },
  load(url,contexto,segue){return url.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:segue(url,contexto)}
})
