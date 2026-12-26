# Peças dos carros extras (rali80, cunha, central, sedan_rali), por cima de coachwork.py, kit.py e garagem.py.
_sideX, _wheel, _lightRise0 = sideX, wheel, lightRise
def sideX(y, z):
    f = E('lado'); return f(y, z) if f else _sideX(y, z)
def wheel():
    f = E('roda'); return f() if f else _wheel()
def bacia(a, b, c, d, t): return smooth(a, b, t) * smooth(d, c, t)
# ---------- roda ----------
def roda_raios(n, linhas, cor, boca=.0, furo=5, tampa=None, prof=.0, sulco=0., borda=None, dupla=0., talao=None):
    """roda de raio reto. linhas: (raio, meia largura, altura da face). dupla: afastamento de cada par de raios.
    sulco: rebaixo no meio do raio. prof: quanto o aro engole os raios"""
    w, r = E('pneu', .145), E('aro', .262); o = (0, 0, 0); tyre(w, r); rotor(r); borda = SILVER if borda is None else borda; tampa = ALLOY if tampa is None else tampa
    if lod:
        lathe('33 · Metallic lip', o, 'x', [(w - .074, r * .93), (w - .001, r), (w + .002, r * .911), (w - .024 - prof * .5, r * .87)], borda, 14); lathe('33 · Centre cap', o, 'x', [(linhas[0][2] - .012, linhas[0][0] * 1.35), (linhas[0][2] + .004, .004)], tampa, 12); lathe('33 · Fundo', o, 'x', [(w - .003, r * .965), (w - .070, r * .90), (.046, r * .72)], DARK, 14)
    else:
        lathe('33 · Inner barrel', o, 'x', [(-w * .871, r * .98), (-w * .87, r - .017), (w * .60, r - .024), (w * .947, r - .016)], cor if borda == cor else ALLOY, 52, rev=True)
        lathe('33 · Machined lip', o, 'x', [(w * .87, r - .002), (w * .943, r + .006), (w * .993, r + .005), (w, r + .002), (w, r - .004), (w * .989, r - .007), (w * .971, r - .013), (w * .938, r - .018), (w * .938 - prof, r - .022)], borda, 64)
    L = [linhas[0], linhas[len(linhas) // 2], linhas[-1]] if lod else linhas; f = []; g = []
    for k in range(n):
        for dl in ((-1, 1) if dupla else (0,)):
            a = tau * k / n + dl * dupla * .5
            def P(row, h, a=a):
                d, m, x = row; u, dx = h; t = u * m; return x + dx, d * cos(a) - t * sin(a), d * sin(a) + t * cos(a)
            q = [(-1, -.004), (1, -.004)] if lod else [(-1., -.034), (-1., -.005), (-.90, -.0015), (-.80, 0.), (-.34, -sulco * .15), (-.24, -sulco), (.24, -sulco), (.34, -sulco * .15), (.80, 0.), (.90, -.0015), (1., -.005), (1., -.034)]
            f.append(grid('Raio', L, q, P, cor, rev=False))
    if not lod: merge('33 · Raios', f)
    if lod: return
    a0, x0 = linhas[0][0], linhas[0][2]
    lathe('34 · Cubo', o, 'x', [(x0 - .05, a0 * 1.28), (x0 - .006, a0 * 1.26), (x0 - .001, a0 * 1.18), (x0 - .001, a0 * .86), (x0 - .010, a0 * .80), (x0 - .010, .001)], cor, 40)
    lathe('34 · Tampa do cubo', o, 'x', [(x0 - .012, .030), (x0 + .002, .029), (x0 + .006, .025), (x0 + .006, .001)], tampa, 28)
    p = []
    for a in seq(pi / furo, tau + pi / furo, furo)[:-1]:
        y, z = a0 * 1.02 * cos(a), a0 * 1.02 * sin(a); lathe('34 · Assento', (0, y, z), 'x', [(x0 - .004, .0125), (x0 + .0008, .0118), (x0 + .0008, .0001)], DARK, 12); p.append(lathe('Porca', (0, y, z), 'x', [(x0 - .002, .0085), (x0 + .008, .008), (x0 + .010, .006), (x0 + .010, .001)], STEEL, 6))
    merge('34 · Porcas', p); v = (w * .892, (r - .018) * cos(.39), (r - .018) * sin(.39)); lathe('34 · Bico', v, 'x', [(-.012, .0045), (.011, .0045), (.015, .003), (.016, .0002)], DARK, 8)
def parabarro(s, y, z0, z1, x0, x1, mat, tomba=.05):
    """para-barro de borracha atrás da roda"""
    q = rect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, .018, 3 if not lod else 1); plate('61 · Para-barro', q, lambda x, z, d: (s * x, y - tomba * (1 - (z - z0) / (z1 - z0)) + d, z), mat, .007, 0, rev=s > 0)
    if not lod:
        for x in seq(x0 + .03, x1 - .03, 3): lathe('61 · Para-barro  /  parafuso', (s * x, y - .008, z1 - .018), 'y', [(0, .007), (.003, .007), (.004, .0001)], STEEL, 8)
def lata_x(s, y, z):
    z = max(z, base(y) + .012)
    p = coachSurface.ray_cast(Vector((s * 1.6, y, z)), Vector((-s, 0, 0)), 1.5)[0]; return abs(p.x) if p is not None else abs(onSide(s, y, z, 0)[0])
# ---------- para-lama em caixa ----------
def caixa_arco(s, i, xf, forma, inclina=.05, mat=None, base_z=None, r=.05, ombro=1., parafuso=False):
    """para-lama alargado por cima do arco, com ombro em degrau. xf(y): plano de fora.
    forma: contorno visto de lado em (y a partir do eixo, z), de trás pra frente, só a parte de cima; desce reto até a base"""
    mat = PAINT if mat is None else mat; ax, rr = axles[i], (wr, wf)[i]; R0 = rr + E('folga', .026) - .004; zb = base_z if base_z is not None else base(ax) + .02
    g = Pol([(forma[0][0], -1.)] + list(forma) + [(forma[-1][0], -1.)], r); ex = g.exterior
    n = N(48, 14); m = N(6, 2); C = [('b', -t) for t in seq(1, 0, m)[:-1]] + [('c', a) for a in seq(-pi / 2, pi / 2, n)] + [('b', t) for t in seq(0, 1, m)[1:]]
    def longe(p, d):
        q = ex.intersection(LineString([p, (p[0] + d[0] * 3, p[1] + d[1] * 3)])); return max((k.coords[0] for k in (q.geoms if hasattr(q, 'geoms') else [q]) if k.geom_type == 'Point'), key=lambda k: math.dist(k, p))
    def par(q):
        k, a = q
        if k == 'c': d = (sin(a), cos(a)); o = longe((0, rr), d); return (ax + R0 * d[0], rr + R0 * d[1]), (ax + o[0], o[1])
        sg = sign(a); z = mix(rr, zb, abs(a)); o = longe((0, z), (sg, 0)); return (ax + sg * R0, z), (ax + o[0], z)
    B = {q: par(q) for q in C}; corpo = lambda y, z: max(lata_x(s, y, z), .80 * curve(y, width))
    def pt(q, h):
        t, k = h; (y0, z0), (y1, z1) = B[q]; D = math.dist((y0, z0), (y1, z1)); t = min(t, .35) if 0 <= t < 1 else (1. if t == 1 else 1 + t / D * min(1, .60 * D / .062 / ombro)); y, z = mix(y0, y1, clamp(t)), mix(z0, z1, clamp(t))
        X = xf(y) - inclina * max(0, z - rr); b = corpo(y, z); x = mix(b - .004, X, k) if X > b else b - .004 + .005 * k; return (s * x, y, z)
    # o ombro tem largura fixa em metros (t negativo conta de fora pra dentro)
    T = [(0., .02), (0., .84), (.012, .96), (.05, 1.), (.35, 1.)] + [(-.062 * ombro, 1.), (-.050 * ombro, .985), (-.038 * ombro, .93), (-.028 * ombro, .82), (-.018 * ombro, .55), (-.010 * ombro, .26), (-.004 * ombro, .07), (1., 0.)] if not lod else [(0., .0), (.02, 1.), (-.055 * ombro, 1.), (-.028 * ombro, .8), (1., 0.)]
    grid('60 · Para-lama em caixa', C, T, pt, mat, rev=s < 0)
    for q in (C[0], C[-1]): grid('60 · Para-lama  /  fecho', [0., 1.], T, lambda u, h: mix(Vector(pt(q, h)), Vector((s * (corpo(*pt(q, h)[1:]) - .02), *pt(q, h)[1:])), u), DARK, rev=(s < 0) == (q == C[-1]))
# ---------- versão leve: as luzes ficam por cima da chapa, senão a tampa da cova esconde ----------
_relevo, _projetor, _redonda = relevo, projetor, redonda
def relevo(nome, e, g, mat, fundo, alto, s=1, passo=.012, lado=None, quina=.0012):
    if not (lod and E('luz_leve')): return _relevo(nome, e, g, mat, fundo, alto, s, passo, lado, quina)
    if mat not in (WHITE, LED, STOP, GOLD, RUBY, IVORY) and 'faixa' not in nome: return
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if not q.is_empty: chapa(nome, e, q.simplify(.004), mat, .012 + .25 * max(0, .06 - max(0, fundo - alto)) + (.006 if fundo < .01 else 0), 0., s, .03)
_cova = cova
def cova(nome, e, g, prof, s=1, parede=None, piso=None, borda=.004, passo=.016):
    if lod and E('luz_leve'): return chapa(nome + '  /  piso', e, g.simplify(.003), DARK if piso is None else piso, .004 if 'Berço' in nome or 'Painel' in nome else .012, 0, s, .013)
    return _cova(nome, e, g, prof, s, parede, piso, borda, passo)
def vidro_leve(d):
    """na versão leve o para-brisa muito curvo afunda na lata: afasta o vidro"""
    if lod:
        for o in col.objects:
            if 'Laminated' in o.name or 'Glazing' in o.name:
                for v in o.data.vertices: v.co += v.normal.lerp(Vector((0, .5 if v.co.y > -.2 else -.4, .8)), 1.).normalized() * d
def projetor(nome, e, x, z, r, s, fundo, **k): return _projetor(nome, e, x, z, r, s, -.016 if lod and E('luz_leve') else fundo, **k)
def redonda(nome, e, x, z, r, s, fundo, cor): return _redonda(nome, e, x, z, r, s, -.012 if lod and E('luz_leve') else fundo, cor)
def fundo_leve():
    """o assoalho da versão leve tem 4,04 m fixos: acerta no carro curto e no alto"""
    if lod:
        for o in col.objects:
            if 'Venturi' in o.name:
                c = (tail + nose) / 2; k = (nose - tail - .50) / 4.04
                for v in o.data.vertices: v.co.y = c + (v.co.y + .045) * k; v.co.z += E('soleira', 0)
# ---------- luzes ----------
def farol_redondo(nome, c, r, s, mat=None, e=1, fundo=.07, olho=.36, amarelo=False, caneco=True, arco=None):
    """farol redondo com refletor facetado, vidro canelado e lâmpada"""
    c = Vector(c) + Vector((0, e * (.050 if lod and fundo < .05 else 0), 0)); A = seq(0, tau, N(40, 10))[:-1]
    def pt(a, p): return (c.x + p[0] * r * cos(a), c.y + e * p[1] * r, c.z + p[0] * r * sin(a))
    g = lambda n, pf, m, liso=True: grid(nome + '  /  ' + n, A, pf, pt, m, rev=e > 0, closedU=True, smooth=liso)
    corpo_ = PIANO if mat is None else mat; arco = CHROME if arco is None else arco
    if caneco: turned(nome + '  /  caneco', A, [(0, -fundo / r), (.45, -fundo / r * .96), (.80, -fundo / r * .62), (1.03, -.12), (1.05, .06)], pt, corpo_, rev=e > 0, first=True) if not lod else g('caneco', [(.5, -fundo / r), (1.03, .02)], corpo_)
    if lod: g('aro', [(1.05, 0), (1.02, .14), (.90, .10)], arco); turned(nome, A, [(.90, .10), (0, .12)], pt, WHITE, rev=e > 0); return
    g('aro', [(1.05, .02), (1.055, .10), (1.03, .16), (.97, .17), (.92, .13), (.91, .06)], arco); g('refletor', [(.915, .07), (.80, -.03), (.66, -.12), (.52, -.17), (.40, -.19)], CHROME, False)
    # raios do refletor
    for k in range(12): a0 = tau * k / 12; grid(nome + '  /  faceta', [a0 - .035, a0 + .035], [(.90, .072), (.62, -.10), (.42, -.165)], pt, ALLOY, rev=e > 0)
    turned(nome + '  /  luz', A, [(.80, .010), (.70, .045), (.48, .085), (.24, .105), (0, .11)], pt, GOLD if amarelo else WHITE, rev=e > 0)
    for k in range(-3, 4):      # caneluras do vidro
        h = .19 * k; w_ = sqrt(max(0, .80 ** 2 - h * h)); grid(nome + '  /  canelura', [h - .008, h + .008], seq(-w_, w_, 8), lambda x, z: (c.x + x * r, c.y + e * r * (.118 - .14 * (x * x + z * z)), c.z + z * r), SILVER, rev=e > 0)
def espelho_caixa(y0, z0, x, mat=None, l=.095, h=.062, pe=None):
    """retrovisor quadrado dos anos 70 e 80"""
    mat = PAINT if mat is None else mat
    for s in (-1, 1):
        U = seq(0, tau, N(28, 8))[:-1]; sh = lambda a, p: (s * (x + superp(cos(a), .42) * l * p[1]) , y0 + p[0] - .10 * superp(cos(a), .42) * l * p[1], z0 + superp(sin(a), .45) * h * p[1] + .05 * superp(cos(a), .42) * l)
        turned('13 · Retrovisor', U, [(-.030, .97), (-.026, 1.), (.02, .99), (.055, .90), (.078, .68), (.088, .36), (.090, 0)] if not lod else [(-.03, 1.), (.05, .92), (.09, 0)], sh, mat, rev=s > 0)
        grid('13 · Retrovisor  /  aro', U, [(-.022, .84), (-.030, .88), (-.030, .97)], sh, PIANO, rev=s > 0, closedU=True); turned('13 · Retrovisor  /  vidro', U, [(-.022, .86), (-.022, 0)], sh, CHROME, rev=s < 0)
        b = pe or (x - .15, y0 + .02, z0 - .075); tube('13 · Retrovisor  /  pé', [(s * b[0], b[1], b[2]), (s * (b[0] + .045), b[1] - .004, b[2] + .022), (s * (x - l * .55), y0 + .022, z0 - h * .55)], [.026, .020, .022] if not lod else .02, PIANO, 10)
def grelha_topo(nome, xs, ys, n, mat, fundo=None, giro=0., alto=.012, inv=1):
    """persianas no capô ou na tampa: retângulo entre xs e ys, com n lâminas"""
    x0, x1 = xs; y0, y1 = ys; U = seq(0, 1, N(8, 3)); p = lambda u, v, d: againstSkin(onTop(mix(x0, x1, u), mix(y0, y1, v) + giro * u), d) if not lod else onTop(mix(x0, x1, u), mix(y0, y1, v) + giro * u, d); rv = x1 < x0
    grid(nome + '  /  fundo', U, seq(0, 1, N(8, 2)), lambda u, v: p(u, v, .002 if not lod else .006), DARK if fundo is None else fundo, rev=rv)
    if lod: return
    m = .5 / n
    for k in range(n): v = (k + .5) / n; grid(nome + '  /  lâmina', U, [(-m * .95 * inv, .0025), (-m * .2 * inv, alto), (m * .55 * inv, alto * .95), (m * .75 * inv, .003)], lambda u, q: p(u, v + q[0], q[1]), mat, rev=rv != (inv < 0))
    b = [(u, 0) for u in U[:-1]] + [(1, v) for v in seq(0, 1, 6)[:-1]] + [(u, 1) for u in U[:0:-1]] + [(0, v) for v in seq(1, 0, 6)[:-1]]; L_ = [Vector(p(u, v, .002)) for u, v in b]; tube(nome + '  /  moldura', [tuple(q) for q in L_], .0042, mat, 6, True)
def bocal(nome, meia, y0, y1, alto, mat, boca=None, pinca=.12, recuo_=.05, labio=.012, z_extra=0.):
    """tomada de ar em cima do capô, com a boca virada pra frente. y1 é a boca, y0 onde ela morre no capô"""
    boca = DARK if boca is None else boca; U = seq(-1, 1, N(28, 8)); V = seq(0, 1, N(16, 5)); m = lambda v: meia * (1 - pinca * (1 - v)); sk = lambda x, y: topheight(y, x) if lod else againstSkin(onTop(x, y), 0)[2]
    H = lambda u, v: alto * smooth(0, .75, v) * (1 - abs(u) ** 7); yy = lambda u, v: mix(y0, y1 - recuo_ * u * u, v)
    top_ = lambda u, v: (lambda x, y: (x, project(x, y, .7)[1], sk(x, y) - .004 * (abs(u) > .999) + H(u, v) + z_extra * v))(m(v) * u, yy(u, v))
    grid(nome, U, V, top_, mat)
    # lábio enrolado e boca
    P = lambda u, k: (lambda t, b: (t[0] * (1 - k[0] * .02), t[1] - k[1], mix(b, t[2], k[2])))(top_(u, 1.), sk(m(1.) * u, yy(u, 1.)) + .003)
    grid(nome + '  /  lábio', U, [(0, 0, 1.), (.4, -.006, .97), (1., -.006, .88), (1.6, .004, .84)], P, mat); grid(nome + '  /  boca', U, [(1.6, .004, .84), (1.6, .03, .80), (1.6, .03, .02), (0, -.004, 0.)], P, boca)
def asa_ponte(nome, meia, y0, z0, corda, mat, z_fim=None, y_fim=0., u0=.80, esp=1.25, arco=.0, ataque=.03, n=44):
    """aerofólio que nasce nos cantos da carroceria e atravessa a traseira"""
    pf = [(0, 0), (.62, .020), (1, .024), (1, .002), (.42, -.017)] if lod else [(0, .002), (.016, .010), (.049, .016), (.147, .022), (.315, .025), (.54, .024), (.72, .022), (.868, .021), (.963, .021), (.99, .020), (1, .015), (.995, .008), (.969, .003), (.879, .0), (.71, -.006), (.49, -.014), (.291, -.019), (.168, -.019), (.068, -.015), (.023, -.01), (.004, -.004)]
    if z_fim is None: z_fim = min(topheight(y0 + y_fim + a * corda * .62, meia) for a in (-1, 0, 1)) - .055      # a ponta entra na lata
    def pt(u, p):
        k = smooth(u0, 1.0, abs(u)); z = mix(z0 - arco * u * u, z_fim, k); y = y0 + y_fim * k; c = corda * (1 + .25 * k); return (meia * u, y + (.5 - p[0]) * c, z + p[1] * esp * (1 + .6 * k * (1 - k) * 2) + ataque * (p[0] - .5))
    for u in (-1, 1): q = [pt(u, p) for p in pf]; mesh(nome + '  /  ponta', q, [tuple(range(len(q)))[::u]], mat, False)
    return grid(nome, seq(-1, 1, N(n, 12)), pf, pt, mat, rev=True, closedV=True)
def lente(nome, e, g, cor, s, fundo, alto, celas=(), moldura=PIANO, passo=.016, lado=None):
    """lanterna de lente lisa com friso em volta"""
    relevo(nome, e, g, cor, fundo, alto, s, passo, lado)
def painel_lado(nome, s, pts, d, mat, r=.01, lod_d=None, passo=.03):
    """chapa colada na lateral. pts em (y, z)"""
    g = Pol(pts, r) if not hasattr(pts, 'area') else pts; v, f = tri2d(g, passo)
    if not len(f): return
    # visto de fora no lado direito, y cresce pra esquerda... então o sentido depende de s
    return mesh(nome, [onSide(s, a, b, d if not lod else (lod_d or max(d, .012))) for a, b in v], [tuple(k) if s > 0 else tuple(k[::-1]) for k in f], mat)
def moldura_lado(nome, s, pts, perfil, mat, r=.01, passo=.02):
    g = Pol(pts, r) if not hasattr(pts, 'area') else pts; P = contorno(g, passo); n = len(P); v = []; f = []
    for k in perfil: v += [onSide(s, a, b, k[1]) for a, b in recuo(P, k[0])]
    for j in range(len(perfil) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; q = (a, b, b + n, a + n); f.append(q if s < 0 else q[::-1])
    return mesh(nome, v, f, mat)
def duto_lado(nome, s, pts, laminas=(), r=.02, mat=None):
    """tomada de ar na lateral: fundo escuro, moldura e lâminas"""
    mat = PIANO if mat is None else mat; g = Pol(pts, r); painel_lado(nome + '  /  fundo', s, g, .003, DARK)
    if lod: return
    moldura_lado(nome + '  /  moldura', s, g, [(.004, .003), (-.001, .009), (-.007, .010), (-.013, .005), (-.016, .0005)], mat)
    for L in laminas: painel_lado(nome + '  /  lâmina', s, fita(L, .016, n=3).intersection(g.buffer(-.003)), .010, mat)
def antena(x, y, z, alt=.32, tomba=.12):
    if not lod: tube('70 · Antena', [(x, y, z), (x, y - tomba * .4, z + alt * .5), (x, y - tomba, z + alt)], [.0035, .0026, .0016], PIANO, 6); lathe('70 · Antena  /  base', (x, y, z - .004), 'z', [(0, .014), (.012, .011), (.018, .005), (.018, .0005)], PIANO, 14)
def onda(pts): return lambda t: curve(t, pts)
def faixa(f, m): TINTAS.append((f, m))
# ---------- pintura com linha exata ----------
# cada item: (campo d(v), [(a, b, material)], cortes extras, onde(v do centro) ou None). A malha é cortada em cada limite e a faixa é escolhida pelo centro do triângulo.
FAIXAS = []
_recorta = recorta
def _parte(F_, v, sel, s):
    """corta os triângulos marcados onde s troca de sinal, sem trocar material"""
    s = np.where(np.abs(s) < 2e-5, 0., s); alvo = F_[sel]; t = s[alvo]; mi = (t.min(1) < 0) & (t.max(1) > 0); c = alvo[mi]
    if not len(c): return F_, v
    t = s[c]; pos = t > 0; so = np.where(pos.sum(1) == 1, pos.argmax(1), (t < 0).argmax(1)); r = np.arange(len(c)); a, b, d = c[r, so], c[r, (so + 1) % 3], c[r, (so + 2) % 3]
    Ed = np.concatenate([np.sort(np.c_[a, b], 1), np.sort(np.c_[a, d], 1)]); U, inv = np.unique(Ed, axis=0, return_inverse=True); inv = inv.ravel(); s0, s1 = s[U[:, 0]], s[U[:, 1]]; w = np.clip(np.where(s0 == s1, 0, s0 / np.where(s0 == s1, 1, s0 - s1)), 0, 1)[:, None]; k = len(v); v = np.vstack([v, v[U[:, 0]] * (1 - w) + v[U[:, 1]] * w]); ab, ad = inv[:len(c)] + k, inv[len(c):] + k
    N_ = np.vstack([np.c_[a, ab, ad], np.c_[ab, b, d], np.c_[ab, d, ad]]); p = v[N_, :3]; ar = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1); return np.vstack([F_[~sel], alvo[~mi], N_[ar > 1e-10]]), v
def pincas_no_fim(v, idx):
    """o jogo (calipers.js) só acha as pinças, pra girar junto com a roda, se elas forem as últimas da malha, na ordem das rodas"""
    if lod: return v, idx
    F_ = idx.reshape(-1, 3); roda = np.full(len(v), -1); m = np.isin(v[:, 6].round().astype(int), (IVORY, ALLOY, RED, STEEL)) & (np.abs(np.abs(v[:, 0]) - hub) < .114)
    for i, (ax, r) in enumerate(zip(axles, (wr, wf))):
        d = m & ((v[:, 1] - ax) ** 2 + (v[:, 2] - r) ** 2 < .0625)
        for j, s in enumerate((-1, 1)): roda[d & (v[:, 0] * s > 0)] = i * 2 + j
    k = roda[F_]; q = np.where((k[:, 0] == k[:, 1]) & (k[:, 0] == k[:, 2]), k[:, 0], -1); return v, F_[np.argsort(q, kind='stable')].ravel()
def recorta(v, idx): return pincas_no_fim(*_faixas(v, idx))
def _faixas(v, idx):
    v, idx = _recorta(v, idx)
    if not FAIXAS: return v, idx
    v = v.astype(np.float64); F_ = idx.reshape(-1, 3).astype(np.int64)
    for campo, faixas, cortes, onde in FAIXAS:
        pt = lambda: v[F_[:, 0], 6] == PAINT
        for c in cortes: F_, v = _parte(F_, v, pt(), c(v))
        for L in sorted(set(round(k, 5) for a, b, _ in faixas for k in (a, b) if abs(k) < 50)): F_, v = _parte(F_, v, pt(), campo(v) - L)
        sel = np.where(pt())[0]; cen = v[F_[sel]].mean(1); d = campo(cen); ok = np.ones(len(sel), bool) if onde is None else onde(cen); tirar = np.zeros(len(F_), bool); novos = []; base_ = len(v); extra = []
        for a, b, m in faixas:
            q = sel[(d > a) & (d <= b) & ok & ~tirar[sel]]; tirar[q] = True; nv = v[F_[q].ravel()].copy(); nv[:, 6] = m; novos.append(np.arange(base_, base_ + len(nv)).reshape(-1, 3)); extra.append(nv); base_ += len(nv)
        F_ = np.vstack([F_[~tirar]] + novos); v = np.vstack([v] + extra)
    FAIXAS.clear()
    v[:, 3:6] /= np.linalg.norm(v[:, 3:6], axis=1)[:, None] + 1e-12; v, inv = np.unique(np.round(v, 6), axis=0, return_inverse=True); return v.astype(np.float32), inv.ravel()[F_.ravel()].astype('<u4')
def pinta(campo, faixas, cortes=(), onde=None): FAIXAS.append((campo, faixas, cortes, onde))
# ---------- acabamento ----------
def divisor_vidro(u, larg=.012, mat=None):
    """coluna fina no meio do vidro da porta de trás"""
    mat = PIANO if mat is None else mat; a, b = glasshouseSections()[5]
    for s in (-1, 1): grid('12 · Vidro  /  coluna fina', [-larg, larg], seq(.03, .97, N(8, 3)), lambda w, v: pillar(mix(a + .039 * abs(2 * v - 1) ** 5, b - .021 * abs(2 * v - 1) ** 5, u + w - .03 * (1 - v)), mix(E('vidro_base', .125) + E('vidro_cauda', .295) * (1 - u) ** 6, .857 - E('vidro_ponta', .161) * (1 - u) ** 5, v), s, .010 if not lod else .021), mat, rev=s > 0)
def emenda(e, z0, z1, x0, y1, sobe=.0, d=.0012, k=1.4):
    """linha entre o para-choque e o para-lama: sai do meio (x0), dobra a quina e vai até o arco (y1)"""
    if lod: return
    yc = (tail + .55) if e < 0 else (nose - .55); n = 46
    for s in (-1, 1):
        P = []
        for i in range(n + 1):
            t = i / n; a0 = math.atan2(x0, .55); b = mix(a0, pi * .5 + math.atan2(abs(yc - y1), .8) * (1 if (y1 - yc) * e < 0 else -1), t); z = mix(z0, z0 + sobe, smooth(0, .4, t)); z = mix(z, z1, smooth(.45, 1, t) ** k)
            D = Vector((s * sin(b), e * cos(b), 0)); q, nn, _, _ = coachSurface.ray_cast(Vector((0, yc, z)) + D * 3, -D, 3)
            if q is not None and (not P or (Vector(P[-1]) - q).length < .2): P.append(tuple(q + nn * d))
        risco('26 · Emenda', P)
