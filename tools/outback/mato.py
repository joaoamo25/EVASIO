# Pinta o mato do Outback no Blender (Cycles): capim, arbusto, copa e árvore de longe. Tudo gerado por conta, sem material de fora.
# uv run --with bpy python tools/outback/mato.py <pasta de saída> [celas, ex: 0-7,12]
# Sai uma figura de 512 px por cela; cola.py junta no atlas. Os esqueletos das árvores vão pra src/mapas/outback/arvores.js,
# pra árvore de perto (3D) ter o mesmo desenho da de longe (figura).
import bpy,sys,json,math,random,os
from mathutils import Vector as V
saida=sys.argv[1]; os.makedirs(saida,exist_ok=True)
quais=set()
for p in (sys.argv[2] if len(sys.argv)>2 else '0-31').split(','):
    a,_,b=p.partition('-'); quais|=set(range(int(a),int(b or a)+1))
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=40; S.cycles.use_denoising=False; S.cycles.max_bounces=5
S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=512
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
S.view_settings.view_transform='Standard'
S.cycles.pixel_filter_type='BLACKMAN_HARRIS'; S.cycles.filter_width=1.2
# Luz de céu: clara em cima, escura embaixo. A cor do sol quem põe é o jogo.
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links
g=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB')
l.new(g.outputs['Generated'],s.inputs[0]); l.new(s.outputs[2],r.inputs[0])
r.color_ramp.elements[0].color=(.10,.09,.08,1); r.color_ramp.elements[0].position=.0
r.color_ramp.elements[1].color=(1.35,1.35,1.35,1); r.color_ramp.elements[1].position=.75
l.new(r.outputs[0],n['Background'].inputs[0])
sol=bpy.data.objects.new('sol',bpy.data.lights.new('sol','SUN')); sol.data.energy=1.5; sol.data.angle=.35
sol.rotation_euler=(math.radians(38),0,math.radians(25)); S.collection.objects.link(sol)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); cam.data.type='ORTHO'; S.collection.objects.link(cam); S.camera=cam
mat=bpy.data.materials.new('folha'); mat.use_nodes=True; n=mat.node_tree.nodes; l=mat.node_tree.links; n.clear()
cor=n.new('ShaderNodeVertexColor'); cor.layer_name='cor'
d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTranslucent'); m=n.new('ShaderNodeMixShader'); o=n.new('ShaderNodeOutputMaterial')
m.inputs[0].default_value=.32
for b in (d,t): l.new(cor.outputs[0],b.inputs[0])
l.new(d.outputs[0],m.inputs[1]); l.new(t.outputs[0],m.inputs[2]); l.new(m.outputs[0],o.inputs[0])

class Malha:
    def __init__(s): s.v=[];s.f=[];s.c=[]
    def fita(s,pts,larg,cores,torce=0):
        # Fita que afina: folha ou haste. pts na ordem, larg por ponto.
        base=len(s.v); lado=None
        for i,p in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
            if d.length<1e-6: d=V((0,0,1))
            if lado is None:
                lado=d.cross(V((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-.3,.3)))); lado.normalize()
            s.v+= [p-lado*larg[i]*.5,p+lado*larg[i]*.5]; s.c+=[cores[i],cores[i]]
        for i in range(len(pts)-1): s.f.append((base+i*2,base+i*2+1,base+i*2+3,base+i*2+2))
    def tubo(s,a,b,r0,r1,c,n=7):
        d=(b-a); 
        if d.length<1e-5: return
        d.normalize(); u=d.cross(V((0,1,.01)) if abs(d.y)<.9 else V((1,0,0))).normalized(); w=d.cross(u); base=len(s.v)
        for p,q in ((a,r0),(b,r1)):
            for i in range(n):
                g=i/n*math.tau; s.v.append(p+(u*math.cos(g)+w*math.sin(g))*q); s.c.append(c(p) if callable(c) else c)
        for i in range(n): j=(i+1)%n; s.f.append((base+i,base+j,base+n+j,base+n+i))
    def folha(s,p,d,comp,larg,c):
        # Losango comprido, dobrado no meio.
        m=p+d*comp*.45; f=p+d*comp+V((0,0,-comp*.10))
        lado=d.cross(V((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-1,1))))
        if lado.length<1e-4: lado=V((1,0,0))
        lado.normalize(); b=len(s.v)
        s.v+=[p,m-lado*larg*.5,f,m+lado*larg*.5]; s.c+=[c]*4; s.f.append((b,b+1,b+2,b+3))
    def objeto(s):
        me=bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in s.v],[],s.f); me.materials.append(mat)
        a=me.color_attributes.new('cor','FLOAT_COLOR','POINT')
        a.data.foreach_set('color',[x for c in s.c for x in (*c,1)])
        o=bpy.data.objects.new('m',me); S.collection.objects.link(o); return o
R=random.Random(1)
def mist(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def vari(c,q=.18):
    k=1+R.uniform(-q,q); return tuple(max(0,x*k*(1+R.uniform(-q*.3,q*.3))) for x in c)
def fotografa(i,m,larg,base=0,alt=None):
    if i not in quais: return
    ob=m.objeto(); alt=alt or larg
    cam.data.ortho_scale=larg; cam.location=(0,-60,base+larg*.5-.0); cam.rotation_euler=(math.radians(90),0,0); cam.data.clip_end=200
    S.render.filepath=f'{saida}/c{i:02d}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ob); print('cela',i,len(m.f),flush=True)

# ---- 0 a 3: spinifex, a almofada de agulha. Figura de 1,3 m de lado.
def spinifex(k):
    global R; R=random.Random(100+k); m=Malha()
    seco=[.35,.6,.15,.8][k]; n=[2300,1700,2600,1500][k]; raio=[.52,.44,.56,.40][k]
    tufos=[V((R.gauss(0,.13),R.gauss(0,.11),0)) for _ in range(9)]
    for _ in range(n):
        o=R.choice(tufos)+V((R.gauss(0,.03),R.gauss(0,.03),0)); a=R.uniform(0,math.tau); h=R.betavariate(1.5,1.15)
        e=h*1.45; d=V((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)+.12)).normalized()
        c=raio*R.uniform(.55,1.05)*(.80+.35*math.sin(e)); q=V((0,0,-1))*c*.20*R.random()
        ponta=vari(mist((.40,.38,.17),(.74,.60,.30),min(1,max(0,seco+R.uniform(-.35,.35)))),.2); pe=vari(mist((.13,.15,.07),(.36,.27,.14),R.random()*.8),.2)
        pts=[o+d*c*t+q*t*t for t in (0,.35,.7,1)]
        m.fita(pts,[.0075,.0065,.0045,.001],[pe,mist(pe,ponta,.55),ponta,vari(ponta,.1)])
    if k==3:
        for _ in range(9): # hastes de semente
            o=R.choice(tufos); a=R.uniform(0,math.tau); d=V((math.cos(a)*.24,math.sin(a)*.24,1)).normalized(); c=raio*R.uniform(1.5,2.2)
            pts=[o+d*c*t+V((math.cos(a),math.sin(a),-.3))*.09*t*t for t in (0,.4,.75,1)]; cc=vari((.80,.64,.36),.1)
            m.fita(pts,[.004,.0035,.003,.002],[cc]*4)
            for j in range(9):
                p=pts[2].lerp(pts[3],j/8); m.folha(p,(d+V((R.uniform(-.6,.6),R.uniform(-.6,.6),.3))).normalized(),.035,.007,vari((.86,.72,.45),.12))
    fotografa(k,m,1.3)
# ---- 4 a 7: capim seco alto, com pendão. 1,5 m de lado.
def capim(k):
    global R; R=random.Random(200+k); m=Malha(); n=[620,480,760,380][k]; al=[1.12,.95,.80,1.25][k]
    for _ in range(n):
        o=V((R.gauss(0,.10+.04*(k%3)),R.gauss(0,.10),0)); a=R.uniform(0,math.tau); ab=abs(R.gauss(0,.33)); d=V((math.cos(a)*ab,math.sin(a)*ab,1)).normalized()
        c=al*R.uniform(.30,.88); cai=R.uniform(.05,.42)*c; pts=[o+d*c*t+V((math.cos(a),math.sin(a),-.75))*cai*t**2.4 for t in (0,.3,.6,.82,1)]
        pe=vari((.34,.25,.12),.2); co=vari(mist((.66,.50,.25),(.86,.72,.44),R.random()),.14)
        if R.random()<.16: co=vari((.36,.37,.17),.2)
        m.fita(pts,[.0075,.008,.006,.0045,.001],[pe,mist(pe,co,.6),co,co,vari(co,.1)])
        if R.random()<.27 and c>al*.45:
            f=pts[-1]; dd=(pts[-1]-pts[-2]).normalized()
            for j in range(22):
                p=pts[-2].lerp(f,j/21)+V((R.gauss(0,.006),R.gauss(0,.006),0)); m.folha(p,(dd+V((R.uniform(-.55,.55),R.uniform(-.55,.55),R.uniform(-.2,.5)))).normalized(),R.uniform(.02,.045),.007,vari((.90,.78,.54),.12))
    fotografa(4+k,m,1.5)
# ---- 8 a 13: arbustos. 8-10 cinza azulado (sal), 11-13 acácia verde-oliva. 15 e 14 secos.
def galhos(m,o,d,c,r,nivel,cor,abre=.55,pontas=None,sobe=.15):
    f=o+d*c+V((0,0,sobe*c*.3)); meio=o.lerp(f,.5)+V((R.gauss(0,.05),R.gauss(0,.05),R.gauss(0,.03)))*c
    m.tubo(o,meio,r,r*.8,cor,5); m.tubo(meio,f,r*.8,r*.6,cor,5)
    if pontas is not None: pontas.append((meio,d,nivel)); pontas.append((f,d,nivel))
    if nivel<=0: return
    for _ in range(R.choice((2,3,3))):
        dd=(d+V((R.gauss(0,abre),R.gauss(0,abre),R.gauss(sobe,abre*.6)))).normalized()
        galhos(m,o.lerp(f,R.uniform(.45,1)),dd,c*R.uniform(.55,.82),r*.58,nivel-1,cor,abre,pontas,sobe)
def arbusto(k):
    global R; R=random.Random(330+k); m=Malha(); sal=k<3; pontas=[]
    nb=[9,7,11,6,5,7][k]
    for _ in range(nb):
        a=R.uniform(0,math.tau); e=R.uniform(.25,1.3) if sal else R.uniform(.7,1.4)
        d=V((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); galhos(m,V((R.gauss(0,.04),R.gauss(0,.04),0)),d,R.uniform(.24,.36),.012 if sal else .017,3,vari((.33,.26,.20),.1),.5,pontas)
    A,B=((.38,.38,.26),(.66,.62,.45)) if sal else ((.19,.20,.065),(.46,.43,.16))
    if k==1: B=(.66,.62,.42)
    por=26 if sal else 30
    for p,d,nv in pontas:
        if nv>2: continue
        for _ in range(por if nv<2 else por//3):
            q=p+V((R.gauss(0,.055),R.gauss(0,.055),R.gauss(0,.05))); dd=(d*.5+V((R.gauss(0,.7),R.gauss(0,.7),R.gauss(.2,.6)))).normalized()
            m.folha(q,dd,R.uniform(.022,.04) if sal else R.uniform(.05,.09),R.uniform(.012,.02) if sal else R.uniform(.009,.014),vari(mist(A,B,R.random()),.16))
    fotografa(8+k,m,1.9)
def seco(k):
    global R; R=random.Random(440+k); m=Malha(); c=vari((.44,.36,.30),.05)
    for _ in range(6 if k==0 else 4):
        a=R.uniform(0,math.tau); e=R.uniform(.5,1.35); d=V((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
        galhos(m,V((0,0,0)),d,R.uniform(.34,.46),.017,4,c,.55,None,.08)
    fotografa(14+k,m,1.9)

# ---- árvores: esqueleto (galhos e tufos de folha) usado aqui e no jogo
def arvore(k):
    global R; R=random.Random([511,527,533,547,559,563,571][k]); G=[];F=[]
    tipo='gum' if k<4 else 'mulga' if k<6 else 'morta'
    def ramo(o,d,c,r,nivel,maxn):
        # Galho em pedaços, torto, procurando a luz. Afina sem degrau até a ponta.
        p=o; dd=d.copy(); nseg=5 if nivel==0 else 4 if nivel==1 else 3; vira=V((R.gauss(0,1),R.gauss(0,1),0))*.10; r1=r
        for i in range(nseg):
            dd=(dd+vira*(1 if i<nseg/2 else -1)+V((R.gauss(0,.07),R.gauss(0,.07),R.gauss(.05,.05)))).normalized(); q=p+dd*c/nseg
            r0=r1; r1=r*(1-.36*(i+1)/nseg)
            G.append((p-dd*r0*.25,q+dd*r1*.25,r0*(1.25 if nivel==0 and i==0 else 1),r1)); p=q
            if tipo!='morta' and nivel>=maxn-1 and i and R.random()<(.9 if nivel==maxn else .55): tufo(p+V((0,0,.1)),dd,nivel,maxn)
        if nivel>=maxn:
            if tipo!='morta': tufo(p,dd,nivel,maxn)
            return
        nf=2 if nivel==0 else R.choice((2,2,3)) if tipo=='gum' else R.choice((2,3,3))
        eixo=R.uniform(0,math.tau)
        for j in range(nf):
            a=eixo+j*math.tau/nf+R.gauss(0,.35); ab=R.uniform(.42,.88) if tipo=='gum' else R.uniform(.45,.85)
            if j==0: ab*=.45
            lado=V((math.cos(a),math.sin(a),0)); nd=(dd*math.cos(ab)+lado*math.sin(ab)+V((0,0,.16))).normalized()
            ramo(p,nd,c*(R.uniform(.78,.96) if j==0 else R.uniform(.60,.85)),r1*(.86 if j==0 else .66),nivel+1,maxn)
    def tufo(p,d,nivel,maxn):
        if tipo=='gum':
            for _ in range(R.choice((2,3,3))): F.append((p+V((R.gauss(0,.36),R.gauss(0,.36),R.gauss(-.05,.32))),R.uniform(.72,1.15)))
        else:
            for _ in range(R.choice((1,2,2))): F.append((p+V((R.gauss(0,.34),R.gauss(0,.34),R.gauss(-.25,.38))),R.uniform(.85,1.3)))
    if k==0: # três troncos altos, como a do cartão
        for a,ab,c,r in ((2.9,.40,2.3,.15),(.25,.42,2.7,.17),(4.6,.14,2.9,.12)): ramo(V((math.cos(a)*.12,math.sin(a)*.12,-.2)),V((math.cos(a)*ab,math.sin(a)*ab,1)).normalized(),c,r,0,3)
    elif k==1: ramo(V((0,0,-.2)),V((.20,.05,1)).normalized(),2.7,.23,0,4)
    elif k==2:
        for a,ab,c,r in ((0,.42,2.0,.13),(3.3,.30,2.4,.15)): ramo(V((math.cos(a)*.1,0,-.2)),V((math.cos(a)*ab,.1,1)).normalized(),c,r,0,3)
    elif k==3: ramo(V((0,0,-.2)),V((-.10,.1,1)).normalized(),1.8,.13,0,3)
    elif k==4: ramo(V((0,0,-.2)),V((.06,0,1)).normalized(),1.9,.14,0,3)
    elif k==5:
        for a in (0.4,2.4,4.5): ramo(V((math.cos(a)*.1,math.sin(a)*.1,-.2)),V((math.cos(a)*.36,math.sin(a)*.36,1)).normalized(),1.25,.08,0,3)
    else: ramo(V((0,0,-.2)),V((.12,0,1)).normalized(),1.7,.17,0,4)
    return tipo,G,F
casca={'gum':((.80,.74,.66),(.42,.33,.26)),'mulga':((.21,.16,.13),(.16,.12,.10)),'morta':((.40,.33,.28),(.30,.24,.20))}
verde={'gum':((.20,.205,.075),(.50,.46,.20)),'mulga':((.17,.17,.075),(.38,.35,.16))}
def pinta_arvore(k):
    global R; tipo,G,F=arvore(k); m=Malha(); claro,pe=casca[tipo]
    for a,b,r0,r1 in G: m.tubo(a,b,r0,r1,lambda p:mist(pe,claro,min(1,max(0,p.z/1.5))),8)
    R=random.Random(9000+k); A,B=verde.get(tipo,((0,0,0),(0,0,0)))
    for p,t in F:
        for _ in range(95 if tipo=='gum' else 85):
            q=p+V((R.gauss(0,.25),R.gauss(0,.25),R.gauss(0,.19)))*t
            dd=V((R.gauss(0,.5),R.gauss(0,.5),R.gauss(-.55,.5))).normalized() if tipo=='gum' else V((R.gauss(0,.35),R.gauss(0,.35),-1)).normalized()
            m.folha(q,dd,R.uniform(.12,.20),R.uniform(.022,.034),vari(mist(A,B,R.random()),.14))
    alto=max(max(b.z for _,b,_,_ in G),max([p.z+.45*t for p,t in F] or [0])); lado=max([abs(p.x)+.5*t for p,t in F] or [abs(b.x) for _,b,_,_ in G])
    larg=max(alto*1.03,lado*2.06); print('árvore',k,tipo,'alto',round(alto,2),'larg',round(larg,2),'galhos',len(G),'tufos',len(F))
    fotografa(16+k,m,larg)
    r=lambda x:round(x,3)
    return {'tipo':tipo,'lado':r(larg),'galhos':[[r(v) for v in (a.x,a.z,-a.y,b.x,b.z,-b.y,r0,r1)] for a,b,r0,r1 in G],'tufos':[[r(p.x),r(p.z),r(-p.y),r(t)] for p,t in F]}
# ---- 24 a 28: ramos de folha pra copa de perto. 1,1 m de lado, centrados.
def ramo_folha(k):
    global R; R=random.Random(700+k); m=Malha(); gum=k<3; pares=[]
    A,B=verde['gum' if gum else 'mulga']; ca=(.44,.34,.24) if gum else (.22,.17,.13)
    c0=V((0,0,.55))
    for _ in range([13,10,15,13,11][k]):
        a=R.uniform(0,math.tau); e=R.uniform(-.5,1.1); d=V((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); c=R.uniform(.22,.44)
        p=c0+V((R.gauss(0,.05),R.gauss(0,.05),R.gauss(0,.05))); f=p+d*c+V((0,0,-.10*c)); m.tubo(p,f,.005,.002,ca,4)
        for j in range(R.randint(12,20)):
            q=p.lerp(f,R.uniform(.25,1.05)); dd=V((R.gauss(0,.5),R.gauss(0,.5),R.gauss(-.75,.4))).normalized() if gum else V((R.gauss(0,.28),R.gauss(0,.28),-1)).normalized()
            if gum: m.folha(q,dd,R.uniform(.10,.17),R.uniform(.018,.028),vari(mist(A,B,R.random()),.16))
            else:
                L=R.uniform(.16,.34); m.fita([q,q+dd*L*.5,q+dd*L+V((R.gauss(0,.02),R.gauss(0,.02),0))],[.007,.007,.002],[vari(mist(A,B,R.random()),.16)]*3)
    fotografa(24+k,m,1.12)
for k in range(4):
    if k in quais: spinifex(k)
    if k+4 in quais: capim(k)
for k in range(6):
    if k+8 in quais: arbusto(k)
for k in range(2):
    if k+14 in quais: seco(k)
if quais&set(range(16,23)):
    A=[pinta_arvore(k) for k in range(7)]
    json.dump(A,open(f'{saida}/arvores.json','w'),separators=(',',':'))
for k in range(5):
    if k+24 in quais: ramo_folha(k)
