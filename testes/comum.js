// abre o Chromium da máquina com vídeo por software. pagina({largura,altura,cel,erros}) devolve {b,p}
const {chromium}=require('playwright')
exports.porta=process.env.PORTA||5304
exports.pagina=async({largura=960,altura=540,cel=false,antes,args=[]}={})=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...args]})
  const ctx=await b.newContext(cel?{viewport:{width:largura,height:altura},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:largura,height:altura}})
  const p=await ctx.newPage(),erros=[]
  p.on('pageerror',e=>{erros.push(e.message);console.log('ERRO',(e.stack||e.message).slice(0,700))})
  let n=0;p.on('console',m=>{if(m.type()==='error'&&n++<5)console.log('C',m.text().slice(0,900))})
  if(antes)await p.addInitScript(antes)
  return {b,ctx,p,erros}
}
