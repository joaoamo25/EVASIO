// Horizonte do mapa: uma imagem com recorte transparente enrolada em volta do mundo. As cores do céu vão na ficha (clima.paleta).
import {carregaImagem} from './imagem.js'
//   repete: quantas vezes a imagem dá a volta   base: ângulo em graus onde encosta no chão   altura: quanto sobe, em graus
//   giro: gira a imagem, em graus               tom: multiplica a cor   nevoa: 0 a 1 de neblina na frente
//   luz: brilho das janelas à noite (o que passa de meio tom na imagem)
export async function poeHorizonte(ctx,caminho,{repete=3,base=-1.2,altura,giro=0,tom=[1,1,1],nevoa=.18,luz=0}={}){
  const t=await carregaImagem(caminho,{repete:'x'}),u=ctx.u,g=Math.PI/180
  // Sem altura dada, a imagem fica na proporção dela.
  const alto=altura?altura*g:t.image.height/t.image.width*2*Math.PI/repete
  u.aretes.value=t
  u.horizonteUV.value.set(repete,giro*g/(2*Math.PI),base*g,1/alto)
  u.horizonteTom.value.set(...tom,nevoa)
  u.horizonteLuz.value=luz
  return {solta(){t.dispose()}}
}
