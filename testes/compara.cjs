// Fotografa sempre as mesmas cenas, pra comparar duas versões do jogo quadro a quadro.
// node testes/compara.cjs <pasta> [qualidade] ; depois: python3 testes/compara.py <pastaA> <pastaB>
const {chromium}=require(process.env.NODE_PATH&&require('fs').existsSync(process.env.NODE_PATH+'/playwright')?process.env.NODE_PATH+'/playwright':'playwright')
// metro, estilo, tempo
const cenas=[[60,'noite',1],[900,'noite',1],[2230,'noite',1],[3400,'noite',2],[4120,'noite',1],[4800,'noite',1],[900,'afternoon',0],[2230,'sunset',0],[4800,'afternoon',0]]
;(async()=>{
  const pasta=process.argv[2],Q=+(process.argv[3]??3);require('fs').mkdirSync(pasta,{recursive:true})
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERRO',(e.stack||e.message).slice(0,400)))
  await p.goto('http://127.0.0.1:'+(process.env.PORTA||5305)+(process.env.RAIZ||'')+'/?test=1&mapa='+(process.env.MAPA||'campo'),{waitUntil:'domcontentloaded'})
  await p.waitForFunction('window.ready',null,{timeout:80000});await p.addScriptTag({path:__dirname+'/piloto.js'})
  await p.evaluate(async Q=>{app.prefs.quality=Q;app.prefs.dynamic=false;app.still=true;app.quality();await app.completo;await app.game.images?.refresh?.()},Q)
  const so=(process.argv[4]||'').split(',').filter(Boolean).map(Number);let i=0
  for(const [ate,style,weather] of cenas){const n=i++;if(so.length&&!so.includes(n))continue;const t=Date.now()
    const g=await p.evaluate(({ate,style,weather})=>{const g=game,dr=g.draw;fotografa({ate,style,weather,seed:1111});return {gpu:(()=>{const t=performance.now();const gl=g.r.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return performance.now()-t})()}},{ate,style,weather})
    await p.screenshot({path:`${pasta}/${n}.png`,timeout:60000});console.log(n,ate,style,Date.now()-t,'ms')}
  await b.close()
})()
