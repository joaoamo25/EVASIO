import{V as J,H as q,I as ee,J as te,aP as ve,ax as ge,W as ae,K as C,q as oe,m as re,F as ne,ad as se,aQ as ie,aF as be}from"./index-InUpFK6Y.js";import{P as ye,l as xe,C as ce}from"./monta-Bw2u2xGR.js";const Pe=`
attribute vec4 mapa;
varying vec3 P,N;
varying vec4 M;
void main(){P=position;N=normal;M=mapa;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}`,we=`
varying vec3 P,N;
varying vec4 M;            // x = metros além da borda da pista (até 250), y e z = mascara() da ficha, w = altura acima da pista
uniform sampler2D chip,weather;
uniform float damp,nivel;
uniform vec3 corA,corB,corC,rochaA,rochaB,praia;
`,Me=`
vec3 corChao(vec3 p,vec3 n,vec4 m,float perto){
  vec4 g=texture2D(fields,p.xz*.0061),f=texture2D(fields,p.xz*.043),t=texture2D(fields,p.xz*.31);
  vec3 c=mix(corA,corB,smoothstep(.34,.68,g.r*.6+f.g*.4));
  c=mix(c,corC,smoothstep(.55,.80,g.b*.62+f.r*.3+.1*t.a));
  c*=.70+.36*f.b+.30*t.g;
  // Encosta íngreme vira rocha, com estratos na horizontal.
  float ing=smoothstep(.24,.50,1.-n.y+.16*(f.a-.5));
  vec2 v=vec2(p.x*.031+p.z*.027,p.y*.11);
  vec4 e=texture2D(fields,v),h=texture2D(chip,v*3.1);
  vec3 r=mix(rochaA,rochaB,smoothstep(.3,.72,e.r*.55+e.b*.35+.12*sin(p.y*1.3+e.g*7.)))*(.72+.5*h.b);
  c=mix(c,r,ing);
  return c;
}
`,Ae=`
void main(){
  if(P.y<nivel-9.)discard;
  // No reflexo a câmera olha de baixo do asfalto: chão abaixo do nível da pista taparia tudo.
  if(passId>.5&&passId<1.5&&(M.x<1.5||M.w<-.05))discard;
  vec3 n=normalize(N);
  float dist=length(cameraPosition-P),perto=1.-smoothstep(12.,60.,dist);
  vec3 c=corChao(P,n,M,perto);
  vec4 brita=texture2D(chip,P.xz*.57+P.y*.2);
  c*=1.+(brita.b-.47)*.85*perto;
  if(nivel> -900.){
    float molhado=1.-smoothstep(nivel+.05,nivel+1.3+brita.r*.4,P.y);
    c=mix(c,praia,smoothstep(3.2,1.1,P.y-nivel));
    c*=1.-.38*molhado;
  }
  c*=1.-.24*damp;
  n=normalize(n+vec3(brita.r-.5,0.,brita.g-.5)*(.5*perto));
  gl_FragColor=vec4(aerial(iluminado(c,n,P,1.),P),1.);
}`,ze=`
varying vec3 P;
varying float F;
uniform vec3 raso;
void main(){
  vec3 dir=normalize(P-cameraPosition);
  vec3 c=lake(dir,cameraPosition);
  float f=max(0.,F),t=clock;
  vec4 a=texture2D(fields,P.xz*.021+vec2(t*.006,-t*.004)),b=texture2D(fields,P.xz*.13-vec2(t*.013,t*.009));
  vec3 luz=bounce*1.05+keyLight*.55+luzDeRua(vec3(0.,1.,0.),P);
  float fres=pow(1.-sat(-dir.y),4.);
  vec3 tr=raso*luz*(.82+.3*a.g);
  c=mix(tr,c,sat(smoothstep(.6,6.5,f)*.75+fres*.55));
  // Três frentes de onda andando pra praia, cada uma com sua franja.
  float onda=f+(a.r-.5)*1.5,frente=0.;
  float fase=fract(onda*.34+t*.085);
  frente=smoothstep(.80,.97,fase)*(1.-smoothstep(.97,1.,fase))*smoothstep(4.6,1.2,f)*smoothstep(.02,.4,f);
  float beira=smoothstep(.62,.0,f+(b.r-.5)*.5+.22*sin(t*.7+a.b*9.));
  float espuma=sat(frente*smoothstep(.30,.62,b.g+.25*a.b)*1.1+beira*smoothstep(.28,.6,b.b+.2*b.r));
  c=mix(c,vec3(.93,.96,.97)*luz*.95,espuma*.88);
  float alfa=max(smoothstep(.0,1.5,f)*.93+.05,espuma*.9)*smoothstep(0.,.06,f+.06);
  gl_FragColor=vec4(aerial(c,P),alfa);
}`,v=32;function De(fe,p){const{u:le,scene:me}=fe,U=p.perto??new ye(p.alcance),S=p.mesa??4.5,K=p.rampa??26,N=p.casa??160,Q=p.raio??1150,de=p.niveis??3,L=!!p.mar,R={corA:[.2,.25,.1],corB:[.31,.33,.14],corC:[.36,.31,.19],rochaA:[.25,.24,.23],rochaB:[.52,.48,.43],praia:[.8,.7,.52],raso:[.16,.56,.58],...p.cores},E={...le,nivel:{value:L?0:-1e3}};for(const e in R)E[e]={value:new J(...R[e])};const B=new q({name:"Chão",vertexShader:Pe,fragmentShader:te+we+xe+(p.glsl??Me)+Ae,uniforms:E,side:ee}),O=L?new q({name:"Água rasa",side:ee,uniforms:E,...ve,vertexShader:"attribute float fundo;varying vec3 P;varying float F;void main(){P=position;F=fundo;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);}",fragmentShader:te+ge+ze}):null,I=new ae;I.name="Terreno",me.add(I);function G(e,o,t=U.acha(e,o)){if(t&&t.borda<0)return t.y-.42;const n=p.altura(e,o,t);if(!t||t.borda>=S+K)return n;const d=re(S,S+K,t.borda),h=t.y-.1-.32*(1-re(.2,1.2,t.borda));return h+(n-h)*d}ie((e,o)=>{const t=be(e),n=oe(e,o);return Math.abs(o)<=t+S?n.y-.05:G(n.x,n.z,{d:e,l:o,dist:Math.abs(o),borda:Math.abs(o)-t,y:n.y})});const i=v+1,V=[];for(let e=0;e<v;e++)for(let o=0;o<v;o++){const t=e*i+o;V.push(t,t+i,t+1,t+1,t+i,t+i+1)}const g=[];for(let e=0;e<v;e++)g.push(e);for(let e=0;e<v;e++)g.push(e*i+v);for(let e=v;e>0;e--)g.push(v*i+e);for(let e=v;e>0;e--)g.push(e*i);const z=i*i;for(let e=0;e<g.length;e++){const o=g[e],t=g[(e+1)%g.length],n=z+e,d=z+(e+1)%g.length;V.push(o,t,n,t,d,n)}const he=new C(new Uint16Array(V),1),w=new Float32Array((i+2)*(i+2));function pe(e,o,t){const n=t/v,d=z+g.length,h=new Float32Array(d*3),x=new Float32Array(d*3),r=new Float32Array(d*4),c=L?new Float32Array(z):null;let s=0,M=1/0;const P=i+2,D=[];for(let l=-1;l<=i;l++)for(let a=-1;a<=i;a++,s++){const m=e+a*n,f=o+l*n,u=U.acha(m,f),A=G(m,f,u);if(w[s]=A,A<M&&(M=A),a>=0&&l>=0&&a<i&&l<i){const _=p.mascara?.(m,f,u,A);D.push(u?Math.min(250,u.borda):250,_?.[0]??0,_?.[1]??0,u?A-u.y:0)}}s=0;const b=new J;for(let l=0;l<i;l++)for(let a=0;a<i;a++,s++){const m=(l+1)*P+a+1;h[s*3]=e+a*n,h[s*3+1]=w[m],h[s*3+2]=o+l*n,b.set(w[m-1]-w[m+1],2*n,w[m-P]-w[m+P]).normalize().toArray(x,s*3);for(let f=0;f<4;f++)r[s*4+f]=D[s*4+f];c&&(c[s]=-w[m])}for(const l of g){for(let a=0;a<3;a++)h[s*3+a]=h[l*3+a],x[s*3+a]=x[l*3+a];h[s*3+1]-=n*.55;for(let a=0;a<4;a++)r[s*4+a]=r[l*4+a];s++}const k=new ne;k.setAttribute("position",new C(h,3)),k.setAttribute("normal",new C(x,3)),k.setAttribute("mapa",new C(r,4)),k.setIndex(he),k.computeBoundingSphere();const T=new ae,W=new se(k,B);if(W.layers.set(p.camada??ce.SOLIDO),W.renderOrder=8,T.add(W),L&&M<.05){const l=[];for(let a=0;a<v;a++)for(let m=0;m<v;m++){const f=a*i+m,u=[f,f+1,f+i,f+i+1],A=Math.max(...u.map(H=>c[H])),_=Math.min(...u.map(H=>c[H]));A>-.05&&_<9&&l.push(f,f+i,f+1,f+1,f+i,f+i+1)}if(l.length){const a=new ne,m=h.slice(0,z*3);for(let u=0;u<z;u++)m[u*3+1]=.03;a.setAttribute("position",new C(m,3)),a.setAttribute("fundo",new C(c,1)),a.setIndex(l),a.computeBoundingSphere();const f=new se(a,O);f.layers.set(ce.LONGE),f.renderOrder=60,T.add(f)}}return T.traverse(l=>{l.matrixAutoUpdate=l.matrixWorldAutoUpdate=!1}),T}const y=new Map,F=[];let X=1/0,Y=1/0;const j=N*2**(de-1);function ue(e,o){const t=new Map,n=(r,c,s)=>{const M=Math.max(0,r-e,e-r-s),P=Math.max(0,c-o,o-c-s),D=Math.hypot(M,P);if(!(D>Q))if(s>N&&D<s*.62){const b=s/2;n(r,c,b),n(r+b,c,b),n(r,c+b,b),n(r+b,c+b,b)}else t.set(r+","+c+","+s,[r,c,s,D])},d=Math.ceil(Q/j)+1,h=Math.floor(e/j),x=Math.floor(o/j);for(let r=-d;r<=d;r++)for(let c=-d;c<=d;c++)n((h+r)*j,(x+c)*j,j);F.length=0;for(const[r,c]of t)y.has(r)||F.push([r,...c]);return F.sort((r,c)=>r[4]-c[4]),t}let Z=new Map;const $=e=>{const o=y.get(e);o.removeFromParent();for(const t of o.children)t.geometry.dispose();y.delete(e)};return{raiz:I,material:B,materiais:O?[B,O]:[B],altura:G,perto:U,noChao(e,o,t=new J){return oe(e,o,0,t),t.y=G(t.x,t.z),t},update({camera:e,forca:o}){const{x:t,z:n}=e.position,d=Math.hypot(t-X,n-Y);(d>N*.18||o)&&(X=t,Y=n,Z=ue(t,n));let x=o||!y.size||d>N*2?1/0:1;for(;F.length&&x-- >0;){const[r,c,s,M]=F.shift();if(y.has(r))continue;const P=pe(c,s,M);y.set(r,P),I.add(P)}if(!F.length)for(const r of[...y.keys()])Z.has(r)||$(r)},solta(){for(const e of[...y.keys()])$(e);I.removeFromParent(),B.dispose(),O?.dispose(),ie(null)}}}export{De as c};
