# Fichas dos carros extras: rali80, cunha, central, sedan_rali. Metros: y pra frente, x pro lado, z pra cima.
# Formas inspiradas em famílias de carro. Faixas, nomes e grafismos são invenção nossa.
# ---------------------------------------------------------------- RALI80: hatch quadrado de rali
def lado_rali80(y, z):
    W, B = curve(y, width), curve(y, waist); t = max(0, B - z); x = W + .010 * smooth(.0, .10, t) * smooth(.30, .16, t) - .020 * smooth(.30, .62, t)
    para = smooth(axles[1] + .26, axles[1] + .42, y) + smooth(axles[0] - .26, axles[0] - .42, y)
    return x + para * .070 * smooth(.600, .555, z)
def monta_rali80():
    fundo_leve(); glasshouse(); flanks(); registration(); espelho_caixa(.555, 1.045, .885, pe=(.735, .60, .965))
    # frente: moldura com quatro faróis redondos
    gr = Pol(espelha([(0, .640), (.690, .640), (.705, .660), (.700, .785), (.680, .800), (0, .806)]), .012); cova('40 · Grade', 1, gr, .045, 1, PIANO, DARK); aro('40 · Grade  /  friso', 1, gr, [(-.009, .001), (-.007, .005), (-.001, .006), (.002, .001)], RED, passo=.03)
    aro('40 · Grade  /  moldura', 1, gr.buffer(-.010), [(-.008, .0, .012), (-.004, .0, .004), (.006, .0, .004), (.010, .0, .016)], PIANO, passo=.03)
    if not lod:
        for i in range(7): z = .662 + .0205 * i; relevo('40 · Grade  /  lâmina', 1, box(-.345, z - .0036, .345, z + .0036), PIANO, .040, .026, passo=.06)
        for x in (-.18, 0, .18): relevo('40 · Grade  /  montante', 1, box(x - .005, .650, x + .005, .796), PIANO, .042, .014, passo=.05)
    for s in (-1, 1):
        for x, r in ((.592, .066), (.430, .056)):
            farol_redondo('44 · Farol', face(1, s * x, .722, 0, .026), r, s, fundo=.02)
            if not lod: relevo('44 · Farol  /  assento', 1, Point(x, .722).buffer(r * 1.16).intersection(gr.buffer(-.012)), PIANO, .045, .012, s)
        relevo('44 · Pisca', 1, Pol([(.50, .520), (.715, .520), (.715, .556), (.50, .556)], .006), GOLD, .004, .008, s, lado=PIANO)
        lat = Pol([(.46, .310), (.735, .325), (.74, .455), (.46, .455)], .016); cova('41 · Tomada', 1, lat, .06, s); aro('41 · Tomada  /  moldura', 1, lat, [(-.006, .001), (-.003, .005), (.0015, .005), (.004, 0, .003)], PIANO, s); colmeia('41 · Tomada  /  tela', 1, lat.buffer(-.004), ACCENT, .022, .0045, .05, s=s)
    boca = Pol(espelha([(0, .310), (.39, .310), (.39, .455), (0, .455)]), .016); cova('40 · Boca', 1, boca, .07); aro('40 · Boca  /  moldura', 1, boca, [(-.006, .001), (-.003, .005), (.0015, .005), (.004, 0, .003)], PIANO); colmeia('40 · Boca  /  tela', 1, boca.buffer(-.004), ACCENT, .024, .0045, .056)
    # quatro faróis de rali num suporte
    zf, yf = .505, nose + .085
    for x in (-.50, -.170, .170, .50): farol_redondo('45 · Farol de rali', (x, yf - .05 * (x / .5) ** 2, zf), .090, 1, fundo=.085, amarelo=False)
    tube('45 · Suporte', [(-.60, yf - .115, zf - .105), (-.3, yf - .06, zf - .108), (0, yf - .05, zf - .108), (.3, yf - .06, zf - .108), (.60, yf - .115, zf - .105)], .013, PIANO, 10)
    for x in (-.50, -.170, .170, .50):
        tube('45 · Suporte  /  haste', [(x, yf - .055 - .05 * (x / .5) ** 2, zf - .112), (x * .98, nose - .06, zf - .16)], .010, PIANO, 8)
        if not lod: tube('45 · Suporte  /  garfo', [(x + .099 * cos(a), yf - .035 - .05 * (x / .5) ** 2, zf + .099 * sin(a)) for a in seq(pi, tau, 14)], .0055, STEEL, 6)
    # protetor de cárter
    grid('26 · Protetor', seq(-1, 1, N(16, 6)), [(.030, .300), (.012, .245), (-.05, .205), (-.30, .165)], lambda u, p: (u * .50, nose + p[0] - .05 * u * u - .012, p[1]), ALLOY)
    # capô: ressalto com boca e duas persianas
    bocal('43 · Capô  /  tomada', .250, .86, 1.50, .046, PAINT, pinca=.18)
    for s in (-1, 1): grelha_topo('43 · Capô  /  persiana', (s * .330, s * .560), (1.16, 1.36), 5, PIANO)
    if not lod:
        risco_topo([(.700, .90), (.700, 1.20), (.690, 1.55), (.675, 1.78)], fecha=False)
        for s in (-1, 1): lathe('43 · Capô  /  trava', againstSkin(onTop(s * .52, 1.66), .001), 'z', [(0, .020), (.004, .019), (.006, .013), (.006, .0002)], STEEL, 18)
    # para-lamas
    for s in (-1, 1):
        caixa_arco(s, 1, lambda y: .898 - .044 * smooth(1.46, 1.74, y), [(-.500, .30), (-.490, .52), (-.375, .795), (.235, .785), (.440, .690), (.540, .605), (.590, .50)], r=.10)
        caixa_arco(s, 0, lambda y: .904 - .048 * smooth(-1.62, -1.86, y), [(-.530, .50), (-.510, .620), (-.410, .770), (-.330, .805), (.360, .805), (.490, .56), (.500, .30)], r=.10)
        parabarro(s, axles[1] - .425, .085, .30, .640, .872, RED); parabarro(s, axles[0] - .425, .085, .30, .640, .855, RED)
        if not lod:   # porta de trás
            risco_lado([(-.345, .90), (-.355, .60), (-.365, .33), (-.40, .292), (-.72, .292), (-.80, .34), (-.835, .45), (-.875, .60), (-.93, .70), (-.98, .80), (-1.005, .93)], s); macaneta(s, -.86, .855)
    # traseira
    for s in (-1, 1):
        lt = Pol([(.415, .690), (.735, .690), (.745, .705), (.735, .832), (.415, .832)], .010); cova('21 · Lanterna', -1, lt, .030, s, PIANO, PIANO); aro('21 · Lanterna  /  borracha', -1, lt, [(-.006, .0008), (-.003, .004), (.0015, .0035), (.004, 0, .003)], PIANO, s)
        for x0, x1, z0, z1, m in ((.424, .505, .699, .823, IVORY), (.511, .640, .765, .823, STOP), (.511, .640, .699, .759, LED), (.646, .733, .765, .823, GOLD), (.646, .733, .699, .759, STOP)): relevo('21 · Lanterna  /  lente', -1, Pol([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], .005), m, .030, .026, s, lado=RUBY if m in (STOP, LED) else PIANO)
        if not lod:
            for i in range(9): z = .706 + .0137 * i; relevo('21 · Lanterna  /  canelura', -1, box(.424, z - .0012, .733, z + .0012).intersection(lt.buffer(-.009)), RUBY, .0265, .0035, s, .05)
    pp = Pol(espelha([(0, .684), (.355, .684), (.372, .700), (.372, .822), (.355, .838), (0, .838)]), .012); cova('21 · Berço da placa', -1, pp, .024, 1, PIANO, PIANO); aro('21 · Berço  /  moldura', -1, pp, [(-.005, .0008), (-.002, .003), (.0015, .0025), (.004, 0, .003)], DARK)
    letreiro('ESCALA', -1, .900, .044, .72, .0006, .006)
    relevo('26 · Para-choque  /  friso', -1, Pol(espelha([(0, .420), (.70, .420), (.70, .445), (0, .445)]), .004), PIANO, .002, .010)
    for s in (-1, 1): relevo('26 · Refletor', -1, Pol([(.56, .490), (.70, .490), (.70, .520), (.56, .520)], .004), RUBY, .003, .006, s)
    escape(.50, .262, .044, .044, 1, avanco=.05)
    if not lod: risco_ponta(-1, espelha([(0, .655), (.40, .655), (.762, .655)])[::-1] if False else [(.0, .660), (.395, .660), (.395, .880)]) if False else None
    # aerofólio do teto
    ys = -1.63; asa_ponte('23 · Aerofólio do teto', .572, ys, 1.412, .205, PAINT, 1.270, .10, .88, 1.1, .012, .012)
    for x in (-.36, 0, .36): plate('23 · Aerofólio  /  pé', [(ys + .10, 1.345), (ys + .10, 1.404), (ys - .03, 1.410), (ys - .03, 1.30)], lambda y, z, d, x=x: (x + d, y, z), PIANO, .012, .002)
    if not lod: grid('23 · Aerofólio  /  luz de freio', seq(-.12, .12, 8), [(0, .0), (-.003, .010)], lambda x, p: (x, ys - .1035 + p[0], 1.413 + p[1] - .008), STOP)
    # respiro do teto e antena
    U = seq(-1, 1, N(18, 6)); hr = lambda u, v: .040 * smooth(0, .7, v) * (1 - abs(u) ** 7); R_ = lambda u, v: (lambda q: (u * .125, q[1], q[2] + hr(u, v)))(roof(mix(-.36, -.02, v), u * .125 / curve(-.1, rails), .0))
    grid('70 · Respiro do teto', U, seq(0, 1, N(12, 4)), R_, PAINT); grid('70 · Respiro do teto  /  boca', U, [0., 1.], lambda u, t: (lambda a: (a[0], a[1] - .004 * t, a[2] - hr(u, 1) * t * 1.0))(R_(u, 1.)), DARK); antena(.30, -1.10, 1.385, .30, .16); pinta_rali80()
def pinta_rali80():
    # três faixas que correm pela lateral e sobem pela coluna até o teto
    y0, k, z0 = -.52, 1.45, .575; q = sqrt(1 + k * k)
    def d(v): t = z0 - v[:, 2]; return np.where(v[:, 1] > y0 - t * (q - 1) / k, t, (z0 + k * (y0 - v[:, 1]) - v[:, 2]) / q)
    pinta(d, [(0, .078, RED), (.090, .142, GOLD), (.154, .190, BLUE)], [lambda v: v[:, 1] - y0 + (z0 - v[:, 2]) * (q - 1) / k])
def roda_rali80(): roda_raios(8, [(.040, .019, .122), (.075, .0175, .124), (.115, .0165, .125), (.155, .019, .124), (.190, .026, .121), (.212, .036, .114)], IVORY, furo=5, borda=IVORY, tampa=PIANO, prof=.012, sulco=.004)
MODELO.update({
'rali80': dict(luz_leve=1, monta=monta_rali80, base=2, lado=lado_rali80, roda=roda_rali80, rodas=(.325, .325), entre=2.50, desloca=-.07, pontas=(-1.93, 1.93), bitola=.878, piso=.200, soleira=.055, folga=.046, aro=.222, pneu=.146,
    perfil=([(-1.93, .772), (-1.6, .798), (-.8, .808), (0, .812), (.8, .808), (1.3, .798), (1.65, .780), (1.93, .752)],
            [(-1.93, .915), (-1.4, .915), (-.5, .905), (.3, .893), (.9, .878), (1.3, .860), (1.65, .838), (1.93, .808)],
            [(-1.93, .975), (-1.0, .975), (0, .965), (.8, .950), (1.2, .922), (1.6, .888), (1.93, .852)],
            [(-1.93, .050), (0, .046), (1.2, .050), (1.93, .052)],
            [(-1.93, .048), (0, .046), (.9, .046), (1.4, .040), (1.93, .036)]),
    cabine=([(-1.850, .925), (-1.80, 1.030), (-1.71, 1.190), (-1.63, 1.302), (-1.54, 1.352), (-1.40, 1.374), (-.9, 1.392), (-.3, 1.392), (.05, 1.380), (.19, 1.348), (.34, 1.262), (.60, 1.095), (.81, .955), (.96, .855)],
            [(-1.850, .625), (-1.6, .585), (-1.2, .585), (-.4, .592), (.1, .596), (.4, .628), (.98, .715)], [(-1.850, .070), (-1.5, .045), (-.4, .0), (.1, -.04), (.5, -.10), (.98, -.17)],
            [(-1.850, .725), (-1.2, .768), (-.3, .772), (.4, .770), (.98, .735)], [(-1.805, -1.590, .93), (.13, .825, .955)], (-1.30, .80)),
    canto=((.030, .040, .050), (.055, .050, .050)), junta=(.880, .780), linha_t=[(.19, .045), (.25, .022), (.32, .006), (.42, .0), (.555, .002), (.590, .018), (.612, .042), (.66, .046), (.80, .056), (.90, .068), (.97, .085)], linha_f=[(.19, .10), (.25, .035), (.30, .008), (.40, .0), (.560, .002), (.590, .018), (.612, .046), (.66, .052), (.76, .062), (.80, .070), (.825, .086), (.85, .125)], vale=.50, nervuras=[],
    macaneta=(-.20, .862), duto=None, tanque_em=(-1.52, .880), corte=[(-.330, .93), (-.342, .60), (-.352, .33), (-.31, .292), (.40, .292), (.60, .300), (.672, .34), (.690, .50), (.700, .70), (.705, .88)], vidro_base=.10, vidro_cauda=.10, vidro_ponta=.06, divisa=.475, placa_z=.760),
})
# ---------------------------------------------------------------- SEDAN_RALI: sedã japonês turbo de quatro portas
def lado_sedan(y, z):
    W, B = curve(y, width), curve(y, waist); t = max(0, B - z); d = archDistance(y, z); campo = smooth(axles[0] + .33, axles[0] + .62, y) * smooth(axles[1] - .33, axles[1] - .62, y)
    x = W + .006 * smooth(0, .06, t) - .026 * smooth(.05, .16, t) * campo - .034 * smooth(.16, .60, t) * smooth(.02, .20, d) + .030 * smooth(.30, .20, z) * campo
    # para-lama inchado: bolha com ombro marcado em volta do arco
    x += .046 * smooth(.200, .075, d) * smooth(-.03, .075, t) + .009 * smooth(.040, .014, d) - .004 * smooth(.008, -.002, d)
    return x + .020 * (smooth(axles[1] + .33, axles[1] + .62, y) + smooth(axles[0] - .33, axles[0] - .62, y)) * smooth(.66, .44, z)
def monta_sedan():
    fundo_leve(); glasshouse(); flanks(); mirrors(); registration()
    # frente
    gr = Pol(espelha([(0, .592), (.255, .594), (.290, .614), (.305, .690), (.290, .708), (0, .716)]), .012); cova('40 · Grade', 1, gr, .05); aro('40 · Grade  /  moldura', 1, gr, [(-.012, .001), (-.009, .007), (-.001, .009), (.004, .005), (.006, 0, .005)], CHROME); colmeia('40 · Grade  /  tela', 1, gr.buffer(-.004), ACCENT, .019, .004, .040)
    if not lod: relevo('40 · Grade  /  barra', 1, Pol(espelha([(0, .638), (.330, .640), (.336, .668), (0, .668)]), .004).intersection(gr.buffer(-.004)), PAINT, .035, .038)
    boca = Pol(espelha([(0, .222), (.300, .222), (.360, .262), (.385, .420), (.350, .452), (0, .456)]), .016); cova('40 · Boca', 1, boca, .085); aro('40 · Boca  /  moldura', 1, boca, [(-.008, .001), (-.004, .006), (.0015, .006), (.005, 0, .004)], PIANO); colmeia('40 · Boca  /  tela', 1, boca.buffer(-.004), ACCENT, .025, .0048, .066)
    if not lod: relevo('40 · Boca  /  travessa', 1, box(-.45, .352, .45, .376).intersection(boca.buffer(-.004)), PIANO, .066, .054)
    for s in (-1, 1):
        fa = Pol([(.350, .600), (.338, .690), (.372, .728), (.500, .738), (.640, .732), (.735, .700), (.785, .640), (.755, .596), (.620, .570), (.420, .566)], .026); cova('44 · Farol', 1, fa, .055, s, PIANO, PIANO); aro('44 · Farol  /  borracha', 1, fa, [(-.0045, .0006), (-.002, .0028), (.0015, .0022), (.004, 0, .003)], DARK, s)
        relevo('44 · Farol  /  guia de luz', 1, fita([(.360, .620), (.358, .688), (.384, .711), (.500, .722), (.634, .716), (.722, .688), (.762, .645)], .009), WHITE, .055, .044, s, lado=ALLOY); projetor('44 · Projetor', 1, .440, .646, .056, s, .045); projetor('44 · Projetor', 1, .568, .646, .050, s, .045)
        relevo('44 · Farol  /  pisca', 1, Pol([(.645, .594), (.735, .612), (.758, .636), (.722, .672), (.645, .690)], .008), GOLD, .055, .040, s, lado=PIANO)
        bo = Point(.592, .352).buffer(.106, quad_segs=12); cova('41 · Farol de neblina  /  bojo', 1, bo, .04, s, PAINT, PIANO); aro('41 · Farol de neblina  /  moldura', 1, bo, [(-.007, .001), (-.004, .005), (.001, .005), (.004, 0, .003)], PIANO, s); farol_redondo('41 · Farol de neblina', face(1, s * .592, .352, 0, .018), .088, s, fundo=.02)
        relevo('41 · Fresta', 1, Pol([(.452, .492), (.720, .492), (.735, .515), (.452, .515)], .008), DARK, .001, .002, s)
    beiral(.80, .004, .118, (.10, .12, .07), LAMINA, PIANO)
    # capô
    bocal('43 · Capô  /  tomada', .245, .84, 1.330, .070, PAINT, pinca=.10, recuo_=.045)
    for s in (-1, 1): grelha_topo('43 · Capô  /  saída', (s * .360, s * .560), (1.10, 1.26), 4, PIANO, giro=-.03)
    if not lod: risco_topo([(.690, .98), (.690, 1.25), (.665, 1.55), (.620, 1.80), (.52, 1.965), (.35, 2.02), (0, 2.035)])
    # lateral
    for s in (-1, 1):
        parabarro(s, axles[1] - .395, .070, .26, .640, .855, RED); parabarro(s, axles[0] - .395, .070, .26, .640, .860, RED)
        if not lod: risco_lado([(-.145, .94), (-.155, .60), (-.165, .33), (-.20, .285), (-.60, .285), (-.725, .33), (-.785, .48), (-.830, .62), (-.880, .74), (-.905, .95)], s); macaneta(s, -.735, .820)
    # traseira
    for s in (-1, 1):
        lt = Pol([(.395, .722), (.735, .718), (.768, .738), (.762, .858), (.735, .880), (.425, .880), (.400, .856)], .014); cova('21 · Lanterna', -1, lt, .032, s, PIANO, PIANO); aro('21 · Lanterna  /  borracha', -1, lt, [(-.005, .0008), (-.0025, .0035), (.0015, .003), (.004, 0, .003)], DARK, s); dentro = lt.buffer(-.007)
        relevo('21 · Lanterna  /  de cima', -1, box(.30, .805, .90, 1.).intersection(dentro), RUBY, .032, .029, s); relevo('21 · Lanterna  /  aceso', -1, box(.440, .818, .720, .862).intersection(dentro.buffer(-.006)), LED, .004, .003, s)
        relevo('21 · Lanterna  /  pisca', -1, box(.610, .70, .90, .799).intersection(dentro), GOLD, .032, .029, s, lado=PIANO); relevo('21 · Lanterna  /  ré', -1, box(.520, .70, .604, .799).intersection(dentro), IVORY, .032, .028, s, lado=PIANO); relevo('21 · Lanterna  /  freio', -1, box(.30, .70, .514, .799).intersection(dentro), STOP, .032, .029, s, lado=RUBY)
    pp = Pol(espelha([(0, .660), (.300, .660), (.330, .684), (.330, .802), (0, .802)]), .016); cova('21 · Berço da placa', -1, pp, .022, 1, PIANO, PIANO); aro('21 · Berço  /  moldura', -1, pp, [(-.005, .0008), (-.002, .003), (.0015, .0025), (.004, 0, .003)], DARK); letreiro('ESCALA', -1, .862, .044, .72, .0006, .006, halo=False)
    if not lod: [risco_ponta(-1, [(.386, .630), (.386, .70), (.386, .80), (.386, .90), (.386, .965)], s=s) for s in (-1, 1)]; risco_topo([(.655, -1.60), (.690, -1.72), (.700, -1.95), (.690, -2.08)], fecha=False) if False else None
    difusor(.60, .165, .315, (-.36, -.18, 0, .18, .36), PIANO); escape(.500, .258, .060, .060, 1, avanco=.045)
    for s in (-1, 1): relevo('26 · Refletor', -1, Pol([(.560, .520), (.720, .520), (.720, .548), (.560, .548)], .004), RUBY, .002, .005, s)
    asa_ponte('23 · Aerofólio', .700, -2.020, 1.275, .250, PAINT, None, .115, .84, 1.35, .010, .022)
    for s in (-1, 1): plate('23 · Aerofólio  /  pé', [(-1.985, .985), (-1.975, 1.258), (-2.055, 1.262), (-2.085, .980)], lambda y, z, d, s=s: (s * .30 + d, y, z), PAINT, .016, .003)
    U = seq(-1, 1, N(18, 6)); hr = lambda u, v: .045 * smooth(0, .7, v) * (1 - abs(u) ** 7); R_ = lambda u, v: (lambda q: (u * .150, q[1], q[2] + hr(u, v)))(roof(mix(-.30, .08, v), u * .150 / curve(-.1, rails), .0))
    grid('70 · Respiro do teto', U, seq(0, 1, N(12, 4)), R_, PAINT); grid('70 · Respiro do teto  /  boca', U, [0., 1.], lambda u, t: (lambda a: (a[0], a[1] - .004 * t, a[2] - hr(u, 1) * t))(R_(u, 1.)), DARK); antena(-.32, -.62, 1.394, .30, .16); divisor_vidro(.17); emenda(1, .558, .575, .10, 1.665, .0); emenda(-1, .628, .585, .02, -1.625, .0); pinta_sedan()
def pinta_sedan():
    # barras inclinadas que saem de trás da roda da frente
    k = .55; d = lambda v: (v[:, 1] - .62 + k * (v[:, 2] - .30)) / sqrt(1 + k * k)
    pinta(d, [(-.150, .0, IVORY), (-.225, -.175, IVORY), (-.275, -.250, IVORY)], onde=lambda c: (c[:, 2] < .905) & (np.abs(c[:, 0]) > .6) & (c[:, 2] > .245), cortes=[lambda v: v[:, 2] - .905, lambda v: v[:, 2] - .245])
def roda_sedan(): roda_raios(6, [(.040, .013, .124), (.080, .0105, .128), (.130, .0095, .130), (.185, .0105, .129), (.215, .014, .125), (.231, .020, .118)], GOLD, borda=GOLD, tampa=ALLOY, prof=.008, sulco=.002, dupla=.30)
MODELO.update({
'sedan_rali': dict(luz_leve=1, monta=monta_sedan, base=0, lado=lado_sedan, roda=roda_sedan, rodas=(.325, .325), entre=2.54, desloca=.02, pontas=(-2.17, 2.17), bitola=.878, piso=.165, soleira=.030, folga=.034, aro=.240, pneu=.146,
    perfil=([(-2.17, .785), (-1.95, .812), (-1.6, .830), (-1.25, .836), (-.7, .826), (-.1, .820), (.5, .820), (.95, .828), (1.29, .832), (1.6, .822), (1.9, .786), (2.17, .722)],
            [(-2.17, .905), (-1.7, .912), (-1.25, .905), (-.6, .884), (.1, .862), (.7, .846), (1.1, .832), (1.4, .806), (1.75, .752), (2.0, .694), (2.17, .645)],
            [(-2.17, 1.000), (-1.9, 1.010), (-1.5, 1.008), (-1.0, .985), (0, .945), (.8, .935), (1.1, .912), (1.5, .862), (1.85, .802), (2.05, .760), (2.17, .735)],
            [(-2.17, .055), (-1.6, .068), (-1.25, .072), (-.6, .064), (.4, .062), (1.0, .070), (1.29, .076), (1.8, .072), (2.17, .058)],
            [(-2.17, .085), (-1.6, .090), (-.9, .076), (.2, .066), (.9, .074), (1.29, .080), (1.8, .084), (2.17, .084)]),
    cabine=([(-1.50, .975), (-1.37, 1.050), (-1.18, 1.185), (-1.00, 1.300), (-.84, 1.368), (-.6, 1.402), (-.2, 1.418), (.10, 1.410), (.27, 1.376), (.46, 1.275), (.68, 1.120), (.88, .970), (1.03, .860)],
            [(-1.50, .600), (-1.1, .580), (-.5, .590), (.1, .596), (.45, .635), (1.03, .735)], [(-1.50, .11), (-1.0, .06), (-.3, .0), (.2, -.06), (.6, -.13), (1.03, -.20)],
            [(-1.50, .735), (-1.0, .775), (-.2, .782), (.5, .780), (1.03, .745)], [(-1.435, -.880, .895), (.195, .905, .955)], (-1.17, .84)),
    canto=((.045, .050, .050), (.080, .075, .040)), junta=(.870, .615), linha_t=[(.16, .12), (.24, .050), (.32, .012), (.42, .0), (.62, .004), (.650, .018), (.680, .034), (.78, .038), (.90, .044), (.97, .066), (1.01, .110)], linha_f=[(.15, .075), (.20, .030), (.27, .008), (.36, .0), (.48, .004), (.540, .016), (.59, .030), (.66, .045), (.70, .062), (.735, .095)], vale=.50, nervuras=[(1.0, 2.05, .80, .07, .008)],
    espelho=(.560, .998), espelho_x=.905, macaneta=(-.02, .815), duto=None, tanque_em=(-1.50, .820), corte=[(-.135, .92), (-.148, .60), (-.156, .33), (-.11, .285), (.55, .285), (.700, .300), (.765, .36), (.785, .52), (.795, .70), (.800, .88)], vidro_base=.09, vidro_cauda=.30, vidro_ponta=.16, divisa=.525, placa_z=.731),
})
# ---------------------------------------------------------------- CENTRAL: esportivo japonês de motor central
def lado_central(y, z):
    W, B = curve(y, width), curve(y, waist); t = max(0, B - z); d = archDistance(y, z); campo = smooth(axles[0] + .30, axles[0] + .60, y) * smooth(axles[1] - .30, axles[1] - .60, y)
    return W - (.095 * smooth(0, .62, t) + .020 * smooth(.10, .26, t) * smooth(.46, .30, t) * campo) * smooth(.02, .21, d) + .024 * smooth(.26, .15, z) * campo + .009 * smooth(.055, .016, d) - .004 * smooth(.008, -.002, d)
def monta_central():
    fundo_leve(); glasshouse(); flanks(); mirrors(); registration()
    # frente: boca baixa, luzes finas no para-choque e tampas dos faróis escamoteáveis
    boca = Pol(espelha([(0, .180), (.330, .180), (.400, .205), (.430, .300), (.405, .322), (0, .330)]), .014); cova('40 · Boca', 1, boca, .08); aro('40 · Boca  /  moldura', 1, boca, [(-.007, .001), (-.004, .005), (.0015, .005), (.005, 0, .004)], PIANO); colmeia('40 · Boca  /  tela', 1, boca.buffer(-.004), ACCENT, .022, .0044, .062)
    for s in (-1, 1):
        lat = Pol([(.480, .190), (.690, .222), (.745, .262), (.752, .318), (.500, .318), (.468, .290)], .012); cova('41 · Tomada', 1, lat, .06, s); aro('41 · Tomada  /  moldura', 1, lat, [(-.006, .001), (-.003, .005), (.0015, .005), (.004, 0, .003)], PIANO, s); colmeia('41 · Tomada  /  tela', 1, lat.buffer(-.004), ACCENT, .020, .0042, .05, s=s)
        fa = Pol([(.370, .392), (.700, .392), (.792, .404), (.800, .436), (.700, .450), (.380, .446), (.360, .430)], .010); cova('44 · Farol', 1, fa, .032, s, PIANO, PIANO); aro('44 · Farol  /  borracha', 1, fa, [(-.0045, .0006), (-.002, .0028), (.0015, .0022), (.004, 0, .003)], DARK, s)
        relevo('44 · Farol  /  guia de luz', 1, box(.384, .427, .640, .4365), WHITE, .032, .022, s, lado=ALLOY)
        for x in (.420, .480, .540): projetor('44 · Projetor', 1, x, .4095, .0145, s, .028)
        relevo('44 · Farol  /  pisca', 1, box(.650, .398, .785, .442).intersection(fa.buffer(-.006)), GOLD, .032, .020, s, lado=PIANO)
        if not lod:
            tampa = [(.400, 1.930), (.420, 1.700), (.450, 1.655), (.660, 1.640), (.715, 1.665), (.722, 1.720), (.690, 1.850), (.660, 1.880)]; P = curvepoints(tampa, 5, True); risco('43 · Farol escamoteável', adensa([againstSkin(onTop(s * x, y), .0013) for x, y in P + P[:1]]))
    beiral(.80, .006, .098, (.15, .15, .08), LAMINA, PIANO)
    if not lod: risco_topo([(.620, 1.06), (.605, 1.30), (.560, 1.52), (.380, 1.62), (.350, 1.92), (0, 1.98)])
    letreiro('ESCALA', 1, .4, .001, .5) if False else None
    # lateral
    for s in (-1, 1): duto_lado('16 · Tomada lateral', s, [(-.560, .738), (-.640, .752), (-.735, .560), (-.742, .430), (-.690, .405), (-.610, .520)], [[(-.60, .725), (-.67, .56), (-.70, .42)]], .018, PIANO)
    # traseira: lanterna de ponta a ponta
    pn = Pol(espelha([(0, .640), (.720, .642), (.800, .662), (.822, .705), (.800, .752), (.740, .768), (0, .772)]), .014); cova('21 · Lanterna', -1, pn, .034, 1, PIANO, PIANO, passo=.03); aro('21 · Lanterna  /  borracha', -1, pn, [(-.006, .0008), (-.003, .004), (.0015, .0035), (.004, 0, .003)], DARK); dentro = pn.buffer(-.008)
    relevo('21 · Lanterna  /  lente', -1, dentro, RUBY, .034, .028)
    for s in (-1, 1):
        relevo('21 · Lanterna  /  lanterna', -1, box(.330, .728, .90, .754).intersection(dentro.buffer(-.006)), LED, .006, .004, s, lado=RUBY); relevo('21 · Lanterna  /  freio', -1, box(.330, .660, .600, .716).intersection(dentro.buffer(-.006)), STOP, .006, .004, s, lado=RUBY); relevo('21 · Lanterna  /  pisca', -1, box(.612, .660, .770, .716).intersection(dentro.buffer(-.006)), GOLD, .006, .004, s, lado=RUBY)
        if not lod:
            for i in range(8): x = .345 + .034 * i; relevo('21 · Lanterna  /  canelura', -1, box(x, .660, x + .003, .716), RUBY, .002, .0015, s, .03)
    relevo('21 · Lanterna  /  faixa do meio', -1, box(-.318, .660, .318, .754), PIANO, .006, .003); letreiro('ESCALA', -1, .707, .044, .62, .0008, .005, halo=False, fn=lambda u, w, d: face(-1, u, .707 + w, 0, .003 - d))
    pp = Pol(espelha([(0, .440), (.250, .440), (.285, .465), (.272, .590), (.250, .605), (0, .605)]), .016); cova('21 · Berço da placa', -1, pp, .028, 1, PAINT, PIANO); difusor(.70, .130, .285, (-.40, -.24, -.08, .08, .24, .40)); bumperReturns()
    for s in (-1, 1):
        for x in (.520, .640): escape(x, .262, .050, .040, s, .85, .85, avanco=.030)
        if not lod: risco_ponta(-1, [(0, .628), (.40, .626), (.80, .640)], s=s)
    asa_ponte('23 · Aerofólio integrado', .835, -2.045, 1.030, .205, PAINT, None, .170, .70, 1.25, .010, .012)
    if not lod: grid('23 · Aerofólio  /  luz de freio', seq(-.16, .16, 10), [(0, .0), (-.002, .011)], lambda x, p: (x, -2.045 - .1035 + p[0], 1.031 + p[1] - .003), STOP)
    emenda(1, .478, .560, .60, 1.62, .02); pinta_central()
def pinta_central():
    # teto e colunas da frente pretos, como uma cabine de caça; a coluna de trás fica na cor do carro
    alto = lambda v: np.array([topheight(y, min(abs(x), curve(y, width) - .001)) for x, y in v[:, :2]])
    def d(v):
        q = np.full(len(v), -1.); k = (v[:, 2] > .74) & (v[:, 1] > -1.3) & (v[:, 1] < 1.3); q[k] = np.minimum(v[k, 2] - alto(v[k]) - .012 - .06 * np.clip((.56 - v[k, 1]) / .16, 0, 1), .8 * (v[k, 1] + .55 + .9 * (v[k, 2] - 1.12))); return q
    pinta(d, [(0, 9, PIANO)])
def roda_central(): roda_raios(7, [(.036, .020, .126), (.070, .0175, .129), (.120, .0165, .131), (.180, .0200, .130), (.225, .0255, .126), (.246, .034, .118)], SILVER, tampa=SILVER, sulco=.0025, prof=.004)
MODELO.update({
'central': dict(luz_leve=1, monta=monta_central, base=0, lado=lado_central, roda=roda_central, rodas=(.326, .314), entre=2.53, desloca=.0, pontas=(-2.21, 2.20), bitola=.912, piso=.130, aro=.255, pneu=.146,
    perfil=([(-2.21, .835), (-2.0, .880), (-1.7, .905), (-1.265, .915), (-.9, .905), (-.4, .882), (.2, .872), (.7, .876), (1.05, .888), (1.265, .892), (1.6, .872), (1.9, .815), (2.08, .755), (2.20, .690)],
            [(-2.21, .800), (-1.8, .815), (-1.265, .800), (-.8, .760), (-.2, .722), (.5, .705), (1.0, .696), (1.265, .680), (1.6, .615), (1.9, .520), (2.20, .415)],
            [(-2.21, .885), (-1.9, .900), (-1.4, .892), (-.9, .855), (-.2, .805), (.6, .780), (1.0, .752), (1.35, .705), (1.7, .635), (2.0, .552), (2.20, .480)],
            [(-2.21, .064), (-1.7, .085), (-1.265, .092), (-.7, .080), (0, .074), (.8, .080), (1.265, .094), (1.7, .090), (2.20, .062)],
            [(-2.21, .110), (-1.7, .130), (-1.265, .150), (-.7, .130), (0, .105), (.8, .105), (1.265, .125), (1.7, .130), (2.20, .120)]),
    cabine=([(-1.62, .880), (-1.40, .930), (-1.05, 1.015), (-.70, 1.095), (-.38, 1.147), (-.08, 1.170), (.14, 1.164), (.32, 1.120), (.55, 1.010), (.80, .885), (1.02, .772), (1.18, .690)],
            [(-1.62, .480), (-1.0, .505), (-.4, .530), (.1, .548), (.5, .605), (1.18, .735)], [(-1.62, .15), (-.9, .08), (-.2, .0), (.25, -.12), (.7, -.21), (1.18, -.29)],
            [(-1.62, .770), (-1.0, .805), (-.2, .815), (.5, .812), (1.18, .770)], [(-1.52, -.42, .86), (.215, 1.035, .955)], (-1.00, .86)),
    canto=((.075, .060, .050), (.150, .095, .035)), junta=(.768, .400), linha_t=[(.13, .13), (.20, .075), (.28, .030), (.38, .006), (.52, .0), (.62, .008), (.645, .018), (.76, .024), (.82, .034), (.88, .060)], linha_f=[(.12, .055), (.17, .030), (.24, .014), (.32, .004), (.38, .0), (.43, .014), (.48, .070)], vale=.42, nervuras=[(1.0, 2.05, .78, .085, .008)],
    espelho=(.560, .935), espelho_x=.965, macaneta=(-.36, .690), duto=None, tanque_em=(-1.02, .690), corte=[(-.520, .770), (-.545, .60), (-.590, .42), (-.600, .30), (-.555, .255), (.42, .250), (.60, .275), (.660, .36), (.690, .54), (.710, .70)], vidro_base=.11, vidro_cauda=.32, vidro_ponta=.20, divisa=.17, placa_z=.522),
})
# ---------------------------------------------------------------- CUNHA: cupê de rali de motor central, anos 70
def lado_cunha(y, z):
    W, B = curve(y, width), curve(y, waist); t = max(0, B - z); d = archDistance(y, z); campo = smooth(axles[0] + .32, axles[0] + .56, y) * smooth(axles[1] - .32, axles[1] - .56, y)
    return W - (.030 * smooth(0, .10, t) * campo + .075 * smooth(.05, .55, t)) * smooth(.02, .17, d) + .030 * smooth(.30, .18, z) * campo + .010 * smooth(.055, .016, d) - .004 * smooth(.008, -.002, d)
def monta_cunha():
    fundo_leve(); glasshouse(); vidro_leve(.016); flanks(); registration(); espelho_caixa(.360, .985, .800, l=.078, h=.050, pe=(.66, .40, .905))
    boca = Pol(espelha([(0, .222), (.400, .222), (.415, .235), (.415, .312), (.400, .324), (0, .324)]), .010); cova('40 · Boca', 1, boca, .07); aro('40 · Boca  /  moldura', 1, boca, [(-.007, .001), (-.004, .005), (.0015, .005), (.005, 0, .004)], PIANO); colmeia('40 · Boca  /  tela', 1, boca.buffer(-.004), ACCENT, .021, .0044, .055)
    for s in (-1, 1):
        lz = Pol([(.475, .275), (.725, .275), (.725, .322), (.475, .322)], .008); cova('44 · Luz de posição', 1, lz, .02, s, PIANO, PIANO); relevo('44 · Luz de posição  /  branca', 1, box(.483, .283, .600, .314), WHITE, .02, .012, s, lado=ALLOY); relevo('44 · Luz de posição  /  pisca', 1, box(.606, .283, .717, .314), GOLD, .02, .012, s, lado=PIANO)
        if not lod: tampa = [(.470, 1.575), (.470, 1.345), (.485, 1.33), (.690, 1.31), (.708, 1.33), (.700, 1.545), (.685, 1.56), (.485, 1.59)]; risco('43 · Farol escamoteável', adensa([againstSkin(onTop(s * x, y), .0013) for x, y in tampa + tampa[:1]]))
    # quatro faróis de rali no bico
    tube('45 · Suporte  /  barra', [(x, 1.735 - .05 * (x / .36) ** 2, topheight(1.70, .15) + .010) for x in seq(-.43, .43, 12)], .012, PIANO, 10)
    for x in (-.360, -.125, .125, .360):
        y = 1.785 - .05 * (x / .36) ** 2; z = topheight(1.70, .15) + .070; farol_redondo('45 · Farol de rali', (x, y, z), .086, 1, fundo=.080, amarelo=False)
        tube('45 · Suporte', [(x, y - .045, z - .075), (x, y - .055, z - .20)], .013, PIANO, 8)
    beiral(.74, .010, .150, (.10, .12, .07), LAMINA, PIANO)
    for s in (-1, 1): grelha_topo('43 · Capô  /  saída', (s * .110, s * .330), (1.02, 1.24), 5, PIANO, giro=-.02)
    for s in (-1, 1): parabarro(s, axles[1] - .385, .070, .27, .640, .870, IVORY); parabarro(s, axles[0] - .395, .070, .27, .660, .890, IVORY)
    # persianas no lugar do vidro de trás
    if not lod:
        for i in range(7):
            s0 = mix(-1.30, -.60, i / 6); grid('12 · Persiana', seq(-.80, .80, 24), [(-.050, .006), (-.044, .028), (.030, .014), (.046, .006)], lambda u, p: roof(s0 + p[0], u, p[1]), PAINT)
    # traseira cortada
    pn = Pol(espelha([(0, .560), (.700, .560), (.730, .585), (.730, .760), (.705, .785), (0, .790)]), .014); cova('21 · Painel', -1, pn, .026, 1, PIANO, PIANO); aro('21 · Painel  /  moldura', -1, pn, [(-.005, .0008), (-.002, .0035), (.0015, .003), (.004, 0, .003)], DARK)
    for s in (-1, 1): redonda('21 · Lanterna', -1, .610, .675, .078, s, .026, LED); redonda('21 · Lanterna', -1, .435, .675, .062, s, .026, GOLD) if False else redonda('21 · Lanterna  /  freio', -1, .440, .675, .056, s, .026, STOP)
    letreiro('ESCALA', -1, .840, .046, .70, .0006, .006, halo=False); 
    grelha = Pol(espelha([(0, .345), (.60, .345), (.60, .500), (0, .500)]), .012); cova('26 · Saída de ar', -1, grelha, .05); colmeia('26 · Saída de ar  /  tela', -1, grelha.buffer(-.004), ACCENT, .024, .0048, .04)
    for x in (-.10, .10): escape(x, .275, .042, .042, 1, avanco=.05)
    # rabo de pato e aerofólio pequeno no teto
    grid('23 · Rabo de pato', seq(-1, 1, N(40, 12)), [(.16, -.002), (.08, .022), (.02, .058), (-.030, .098), (-.040, .096), (-.036, .070), (-.010, -.01)], lambda u, p: (lambda q, k: (q[0], q[1] + p[0] + .05 * (1 - k), q[2] + p[1] * k - .006 * (1 - k)))(onTop(.76 * u, tail + .10 + .075 * u * u), 1 - smooth(.80, 1., abs(u))), PIANO, rev=True)
    asa_ponte('23 · Aerofólio do teto', .540, -.600, 1.150, .150, PIANO, 1.000, -.02, .80, 1.0, .010, .020); pinta_cunha()
def pinta_cunha():
    # cunha clara que nasce no bico e abre até a traseira, com filetes
    k = .118; d = lambda v: (v[:, 2] - (.405 + k * (1.93 - v[:, 1]))) ; h = lambda v: .012 + .030 * (1.93 - v[:, 1])
    pinta(lambda v: d(v) / np.maximum(h(v), .004), [(-1.0, 1.0, IVORY), (1.35, 1.80, PIANO), (-1.80, -1.35, PIANO)], onde=lambda c: (np.abs(c[:, 0]) > .345) | (c[:, 1] > 0), cortes=[lambda v: np.where(v[:, 1] < -.2, np.abs(v[:, 0]) - .345, 1.)])
def roda_cunha(): roda_raios(5, [(.044, .030, .116), (.074, .0285, .121), (.112, .032, .124), (.150, .035, .121), (.182, .033, .114), (.200, .036, .104)], GOLD, borda=SILVER, tampa=ALLOY, prof=.012, sulco=.010)
MODELO.update({
'cunha': dict(luz_leve=1, monta=monta_cunha, base=2, lado=lado_cunha, roda=roda_cunha, rodas=(.328, .318), entre=2.36, desloca=-.02, pontas=(-1.93, 1.93), bitola=.915, piso=.165, soleira=.030, folga=.036, aro=.212, pneu=.150,
    perfil=([(-1.93, .845), (-1.7, .880), (-1.4, .902), (-1.2, .906), (-.9, .885), (-.5, .820), (0, .786), (.5, .800), (.85, .850), (1.14, .884), (1.45, .872), (1.72, .838), (1.93, .790)],
            [(-1.93, .815), (-1.5, .835), (-1.2, .835), (-.8, .800), (-.45, .745), (0, .680), (.35, .642), (.6, .645), (.8, .690), (.95, .706), (1.14, .708), (1.34, .690), (1.52, .590), (1.75, .455), (1.93, .375)],
            [(-1.93, .905), (-1.5, .925), (-1.0, .920), (-.4, .860), (.3, .775), (.7, .728), (1.14, .645), (1.5, .560), (1.75, .490), (1.93, .432)],
            [(-1.93, .062), (-1.5, .080), (-1.2, .090), (-.7, .080), (0, .075), (.7, .095), (1.14, .120), (1.5, .105), (1.75, .080), (1.93, .055)],
            [(-1.93, .080), (-1.5, .092), (-1.2, .100), (-.7, .085), (0, .085), (.6, .104), (.9, .086), (1.14, .080), (1.34, .078), (1.52, .086), (1.75, .062), (1.93, .040)]),
    cabine=([(-1.50, .905), (-1.2, .955), (-.9, 1.010), (-.62, 1.066), (-.40, 1.108), (-.20, 1.128), (.0, 1.126), (.16, 1.088), (.36, .980), (.58, .845), (.78, .715), (.94, .605)],
            [(-1.50, .470), (-.9, .500), (-.4, .535), (0, .562), (.3, .615), (.94, .735)], [(-1.50, .10), (-.8, .05), (-.4, -.02), (-.1, -.12), (.15, -.25), (.5, -.38), (.94, -.46)],
            [(-1.50, .760), (-.8, .775), (-.2, .755), (.4, .755), (.94, .730)], [(-1.42, -.50, .82), (.075, .800, .985)], (-.52, .72)),
    canto=((.030, .035, .040), (.085, .060, .045)), junta=(.785, .358), linha_t=[(.17, .17), (.26, .11), (.34, .040), (.40, .010), (.50, .0), (.60, .0), (.795, .0), (.812, .002), (.86, .022), (.91, .060)], linha_f=[(.16, .10), (.21, .040), (.26, .008), (.32, .0), (.36, .010), (.40, .045), (.44, .11)], vale=.40, nervuras=[],
    macaneta=(-.30, .640), duto=None, tanque_em=(-.93, .790), corte=[(-.420, .76), (-.440, .55), (-.440, .34), (-.38, .280), (.32, .280), (.47, .300), (.515, .38), (.525, .50), (.530, .62)], vidro_base=.075, vidro_cauda=.12, vidro_ponta=.06, divisa=.12, placa_z=.675),
})
