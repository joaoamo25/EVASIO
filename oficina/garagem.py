"""Garagem da FUGA: carros desenhados aqui, na oficina paramétrica da base (ver LICENCAS-TERCEIROS.txt).
    python garagem.py <modelo> [rapido] [leve]     modelos: s, shibuya, touge, perua
Formas próprias, inspiradas em famílias de carro. Sem logotipo nem nome de montadora."""
import sys, re, os
AQUI = os.path.dirname(os.path.abspath(__file__)); quem = sys.argv[1]; rapido = 'rapido' in sys.argv; so_leve = 'leve' in sys.argv
sys.argv = [sys.argv[0], '--', 'preview'] + (['quick'] if rapido else [])
F = open(AQUI + '/art/coachwork.py').read(); F = F[:F.index('only=sorted(')].replace('Path(__file__).resolve().parents[1]', 'Path(%r)' % AQUI)
def troca(a, b, n=1):
    global F; assert F.count(a) == n, (F.count(a), a[:90]); F = F.replace(a, b)
troca("    ('Accent', (.035,.034,.032),.7,.32),\n]", "    ('Accent', (.035,.034,.032),.7,.32),\n    ('Negro', (.018,.021,.023),0,.6), ('Couro', (.39,.357,.293),0,.6), ('Verde', (0,.2,.05),0,.5), ('Cromo do emblema', (.86,.87,.89),1,.18), ('Segunda cor', (.02,.02,.022),.3,.25),\n]\nNEGRO,COURO,VERDE,CROMO,SEGUNDA=19,20,21,22,23")
troca("ALLOY,RED,STEEL,ACCENT=range(len(MATS))", "ALLOY,RED,STEEL,ACCENT=range(19)")
troca("w=(.145,.147,.128)[car]\n    r=(.262,.273,.221)[car]", "w=E('pneu',(.145,.147,.128)[car])\n    r=E('aro',(.262,.273,.221)[car])")
troca("y0=(.426,.511,.346)[car]\n    z0=(.966,.936,.948)[car]", "y0,z0=E('espelho',((.426,.511,.346)[car],(.966,.936,.948)[car]))")
troca("cx=(.98,1.003,.951)[car]", "cx=E('espelho_x',(.98,1.003,.951)[car])")
troca("yh=(-.316,-.259,-.373)[car]; zh=(.727,.651,.684)[car]", "yh,zh=E('macaneta',((-.316,-.259,-.373)[car],(.727,.651,.684)[car]))", 2)
troca("q=(.34,.311,.284)[car]", "q=E('divisa',(.34,.311,.284)[car])", 2); troca("u=(.34,.311,.284)[car] if idx==0 else .998", "u=E('divisa',(.34,.311,.284)[car]) if idx==0 else .998")
troca("t0=(.125,.17,.11)[car]+.295*(1-u)**6+.17*u**7", "t0=E('vidro_base',(.125,.17,.11)[car])+E('vidro_cauda',.295)*(1-u)**6+.17*u**7")
troca("t1=(.857,.854,.892)[car]-.161*(1-u)**5-.064*u**7", "t1=(.857,.854,.892)[car]-E('vidro_ponta',.161)*(1-u)**5-.064*u**7", 2)
troca("        # Sample long parts of the cut as well as tight curves to keep the seam", "        cut=E('corte',cut)\n        # Sample long parts of the cut as well as tight curves to keep the seam")
troca("        # Side intake ahead of the rear tyre.", "        if E('duto','corsa') is None:continue\n        # Side intake ahead of the rear tyre.")
troca("    if not lod:\n        # Fill cap sits clear", "    if not lod and E('tanque',1):\n        # Fill cap sits clear")
troca("y=(.831,-.978,.696)[car]\n        z=(.651,.719,.638)[car]", "y,z=E('tanque_em',((.831,-.978,.696)[car],(.651,.719,.638)[car]))")
troca("            if car==2:\n                grid('14 · Side duct',[-1.,0.,1.]", "            if E('duto','corsa') is None:pass\n            elif car==2:\n                grid('14 · Side duct',[-1.,0.,1.]")
troca("    indices=inv.ravel()[np.concatenate(ai)].astype('<u4')", "    indices=inv.ravel()[np.concatenate(ai)].astype('<u4')\n    if group.name.startswith('Body'):v,indices=recorta(v,indices)")
troca("    emblem=[(-.017,.012)", "    return\n    emblem=[(-.017,.012)")
troca("legend('32 · Caliper  /  monogram','V'", "legend('32 · Caliper  /  monogram','E'")
troca("0.,'VELOCE'),(pi*centre,('SPORT','TRACK','TURBO')[car])", "0.,'ESCALA'),(pi*centre,('SPORT','TRACK','TURBO')[car])")
troca("return roof(mix(start+.049*u*u+.058*abs(u)**10,\n                                end-.034*u*u-.053*abs(u)**10,v),u*halfwidth,d)", "k_=E('vigia_arco',1.)\n                return roof(mix(start+k_*(.049*u*u+.058*abs(u)**10),end-k_*(.034*u*u+.053*abs(u)**10),v),u*halfwidth,d)")
troca("    count=7 if car==1 else 5\n", "    count=E('raios',7 if car==1 else 5)\n    fork=E('garfo',fork)\n"); troca("(SILVER,STEEL,GOLD)[car],rev=side<0", "E('cor_raio',(SILVER,STEEL,GOLD)[car]),rev=side<0")
troca("for a in seq(0,tau,5 if car!=1 else 7)[:-1]:\n            def simple", "for a in seq(0,tau,E('raios',5 if car!=1 else 7))[:-1]:\n            def simple")
# ganchos dos carros extras: folga da roda no arco, altura da soleira e do fundo
troca("+.026)", "+E('folga',.026))", 2); troca("R=r+.026", "R=r+E('folga',.026)"); troca("z+=slope*(.32+x*5)", "z+=slope*(.32+x*5)+E('soleira',0)"); troca("z=(.174 if h else .108+.01*u*u)+.021*t", "z=(.174 if h else .108+.01*u*u)+.021*t+E('soleira',0)"); troca("Vector((s*.48,end,.136))", "Vector((s*.48,end,.136+E('soleira',0)))")
exec(compile(F, 'coachwork.py', 'exec')); exec(compile(open(AQUI + '/kit.py').read(), 'kit.py', 'exec'))
_chassis, _capRows, _noseLine, _tailLine, _endInset, _lightRise, _top, _profiles, _glass = chassis, capRows, noseLine, tailLine, endInset, lightRise, top, profiles, glasshouseSections
def chassis(i):
    global car, wb, wr, wf, track, axles, tail, nose, hub, deckbase, coachSurface, width, waist, hood, shoulder, roll
    _chassis(i)
    if 'perfil' not in ESP: return
    wr, wf = E('rodas'); wb = E('entre'); axles = (-wb / 2 + E('desloca', -.068), wb / 2 + E('desloca', -.068)); tail, nose = E('pontas'); track = E('bitola'); hub = track - .151; deckbase = E('piso', .14); width, waist, hood, shoulder, roll = E('perfil')
def capRows(e):
    if 'junta' not in ESP: return _capRows(e)
    lo, hi = base(tail if e < 0 else nose), E('junta')[0 if e < 0 else 1]; return seq(lo, hi, N(30, 7)), seq(0, 1, N(7, 2))[1:]
def lightRise(x): return _lightRise(x) if 'perfil' not in ESP else E('sobe', 0.) * min(1, abs(x) / curve(tail, width)) ** 2
def tailLine(z, x): return _tailLine(z, x) if 'linha_t' not in ESP else curve(z, E('linha_t'))
def noseLine(z, x): return _noseLine(z, x) if 'linha_f' not in ESP else curve(z, E('linha_f'))
def endInset(e, x, z):
    if 'canto' not in ESP: return _endInset(e, x, z)
    y = tail if e < 0 else nose; q = clamp(abs(x) / sideX(y, z), 0, 1.04); a, b, c = E('canto')[0 if e < 0 else 1]; return (tailLine if e < 0 else noseLine)(z, x) + a * q * q + b * q ** 8 + c * q ** 16
def top(y, a):
    if 'perfil' not in ESP: return _top(y, a)
    W, B, H, rx, rz = curve(y, width), curve(y, waist), curve(y, hood), curve(y, roll), curve(y, shoulder); k = abs(a)
    if k <= .7:
        u = k / .7; f = smooth(E('vale', .42), 1, u); x = (W - rx) * u; z = mix(H, B + rz, f) - .026 * u * u * (1 - f)
        for (y0, y1, uc, larg, alt) in E('nervuras', []): z += alt * smooth(y0, y0 + .28, y) * smooth(y1, y1 - .16, y) * exp(-((u - uc) / larg) ** 2)
    else: t = (k - .7) / .3 * pi * .5; x = W - rx + rx * abs(sin(t)); z = B + rz * abs(cos(t))
    return x * sign(a), z
def glasshouseSections(): return E('cabine') or _glass()
def registration(): placa_mercosul(-1, E('placa_z', .455))
# ---------- peças comuns ----------
def risco_topo(pts, d=.0013, fecha=True):
    """linha de corte simétrica por cima (capô, tampa): pts (x, y) do lado direito até o centro"""
    P = curvepoints(pts, 6); L = [againstSkin(onTop(-x, y), d) for x, y in P]; R = [againstSkin(onTop(x, y), d) for x, y in P[::-1]]; risco('43 · Linha de corte', adensa(L + R[1:]))
def risco_ponta(e, pts, d=.0013, s=1): risco('26 · Linha de corte', [tuple(face(e, s * x, z, d)) for x, z in adensa(curvepoints(pts, 5), .025)])
def risco_lado(pts, s, d=.0015): risco('15 · Linha de corte', [onSide(s, y, z, d) for y, z in adensa(curvepoints(pts, 4), .023)])
def beiral(meia, avanco, z0, curva, secao, mat, nome='42 · Lâmina'):
    n = N(48, 14); grid(nome, seq(-1, 1, n), secao if not lod else [secao[0], secao[2], secao[4], secao[-1]], lambda u, p: (u * (meia + .015 * u ** 8), nose + avanco - (curva[0] * u * u + curva[1] * u ** 8 + curva[2] * u ** 16) + p[0], z0 + .018 * u * u + p[1]), mat, rev=True)
LAMINA = [(-.17, .014), (-.06, .0), (.016, 0), (.03, .009), (.033, .019), (.027, .027), (-.008, .036), (-.02, .05), (-.14, .06)]
def asa(meia, y0, z0, corda, perfil_mat, arco=.02, varre=.05, ataque=.05, pes=.5, base_z=.92, placa=None, pe_mat=None):
    """aerofólio alto com pés e placas nas pontas"""
    pf = [(0, 0), (.62, .018), (1, .025), (1, .001), (.42, -.017)] if lod else [(0, .002), (.016, .010), (.049, .016), (.147, .022), (.315, .024), (.54, .021), (.72, .018), (.868, .019), (.963, .024), (.99, .025), (1, .021), (.995, .015), (.969, .010), (.879, .005), (.71, -.004), (.49, -.014), (.291, -.019), (.168, -.019), (.068, -.015), (.023, -.01), (.004, -.004)]
    pt = lambda u, p: (meia * u, y0 + (.5 - p[0]) * corda + varre * u * u, z0 - arco * u * u + p[1] * 1.15 + ataque * p[0]); grid('23 · Asa', seq(-1, 1, N(36, 9)), pf, pt, perfil_mat, rev=True, closedV=True)
    for s in (-1, 1):
        o = placa or [(-.55, -.075), (-.58, .03), (-.5, .07), (.42, .035), (.52, -.02), (.40, -.07)]; plate('23 · Asa  /  placa', [(y0 + varre + a * corda, z0 - arco + b) for a, b in o], lambda y, z, d: (s * (meia + .006 + d), y, z), perfil_mat, .013, .003, rev=s > 0); t = (.5, 0)
        c = pt(pes / meia, (.45, -.012)); fy = y0 + .015; pe = [(fy - .075, base_z - .03), (fy - .07, base_z + .02), (c[1] - .035, c[2] - .004), (c[1] + .055, c[2] - .004), (fy + .055, base_z + .02), (fy + .095, base_z - .03)]; plate('23 · Asa  /  pé', pe, lambda y, z, d: (s * (pes + d + (z0 - z) * -.06), y, z), pe_mat or ALLOY, .014, .003, rev=s > 0)
        if not lod: plate('23 · Asa  /  sapata', rect(0, 0, .055, .21, .014, 3), lambda x, y, d: (s * (pes + .02) + x, fy + y, topheight(fy + y, pes) + .006 + d), PIANO, .03, .002)
def escape(x, z, rx, rz, s, qx=1., qz=1., mat=None, avanco=.02, miolo=2, curva=.10):
    """ponteira com boca enrolada; superelipse"""
    U = seq(0, tau, N(40, 12))[:-1]; y0 = min(face(-1, s * x, max(z + rz, .3)).y, tail + .10) - avanco; W = lambda a, p: (s * x + superp(cos(a), qx) * rx * p[0], y0 - p[1] + 0., z + superp(sin(a), qz) * rz * p[0]); mat = SILVER if mat is None else mat
    grid('25 · Escape  /  ponteira', U, [(1.04, -.16), (1.05, -.02), (1.04, -.004), (1., .002), (.95, .002), (.90, -.004), (.87, -.016)] if not lod else [(1.05, -.12), (1., .002), (.87, -.01)], W, mat, rev=s < 0 and False, closedU=True); turned('25 · Escape  /  garganta', U, [(.88, -.012), (.84, -.10), (0, -.11)], W, DARK)
    if not lod: grid('25 · Escape  /  brilho', U, [(1.005, .0015), (.975, .0032), (.945, .0015)], W, CHROME, closedU=True)
def difusor(meia, z0, z1, aletas, mat=None, avanco=.0):
    mat = PIANO if mat is None else mat; U = seq(-1, 1, N(41, 13)); pt = lambda u, v, d=0: (lambda q: (q[0], q[1] - .012 - avanco - .05 * (1 - v) * 0 + .16 * (1 - v) ** 2, mix(z0, z1, v)))(face(-1, u * meia, max(z1 - .01, .27), d)); grid('26 · Difusor', U, seq(0, 1, 7), pt, mat)
    for x in aletas:
        q = face(-1, x, max(z1 - .01, .27)); plate('26 · Difusor  /  aleta', [(q.y - .022 - avanco, z1 - .050), (q.y - .016 - avanco, z1 - .004), (q.y + .05, z1 - .002), (q.y + .34, z0 + .012), (q.y + .30, z0 - .010), (q.y + .055, z0 - .004), (q.y + .004, z0 + .030)], lambda y, z, d: (x + d, y, z), CARBON, .010, .0015, rev=True)
    if not lod: grid('26 · Difusor  /  fio', seq(-1, 1, 41), [(-.004, .004), (.0, .009), (.006, .008), (.010, .002)], lambda u, p: (lambda q: (q[0], q[1] - .012 - avanco, z1 + p[0]))(face(-1, u * meia, max(z1 - .01, .27), p[1])), PIANO)
def vidros(): glasshouse()
exec(compile(open(AQUI + '/modelos.py').read(), 'modelos.py', 'exec'))
exec(compile(open(AQUI + '/kit_extra.py').read(), 'kit_extra.py', 'exec')); exec(compile(open(AQUI + '/modelos_extra.py').read(), 'modelos_extra.py', 'exec'))
def build_(nome, low):
    global mats, col, lod, car
    lod = low; ESP.clear(); BURACOS.clear(); TINTAS.clear(); ESP.update(MODELO[nome]); chassis(E('base', 0)); mats = make_materials(car); root = collection(nome + (' L' if low else ''), scene.collection); col = body = collection('Body', root); shell(); MODELO[nome]['monta'](); brakeCalipers(); col = wheels = collection('Wheel master', root); c = car; car = E('estilo_roda', car); wheel(); car = c
    if os.environ.get('CONTA'):
        from collections import Counter
        q = Counter()
        for o in body.objects: o.data.calc_loop_triangles(); q[o.name.split('.')[0]] += len(o.data.loop_triangles)
        print(q.most_common(16))
    data = struct.pack('<4s6f', b'STR1', hub, wr, wf, -axles[0], -axles[1], -tail) + packet(body) + packet(wheels); p = ROOT / 'temp' / (nome + ('-lite' if low else '') + '.car'); p.parent.mkdir(exist_ok=True); p.write_bytes(data); print(p.name, round(len(data) / 1e6, 2), 'MB')
if not so_leve: build_(quem, False)
if so_leve or not rapido: build_(quem, True)
