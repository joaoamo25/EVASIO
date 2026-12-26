# Peças novas da garagem, por cima da oficina da base (coachwork.py, ver LICENCAS-TERCEIROS.txt).
# Vista de frente: x pro lado, z pra cima. e=+1 é a dianteira, e=-1 a traseira. s espelha o lado.
import shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from mathutils.geometry import delaunay_2d_cdt
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
ESP = {}
BURACOS, TINTAS = [], []
def E(k, padrao=None): return ESP.get(k, padrao)
def Pol(pts, r=.012):
    p = Polygon(pts); return p if r <= 0 else p.buffer(-r, quad_segs=6).buffer(2 * r, quad_segs=6).buffer(-r, quad_segs=6)
def espelha(pts): return pts + [(-x, z) for x, z in pts[::-1]]
def face(e, x, z, d=0., fundo=0.):
    """ponto da lataria visto de frente (e=1) ou de trás (e=-1), afastado d pela normal ou afundado pra dentro"""
    for k in range(60):
        xx, zz = x * (1 - .008 * k), z - .0035 * max(0, k - 20)
        p, n, _, _ = coachSurface.ray_cast(Vector((xx, e * 4., zz)), Vector((0, -e, 0)), 3.6)
        if p is not None:
            q = p + n * d; return Vector((q.x + (x - xx) * .3, q.y - e * fundo, q.z))
    return Vector((x, (nose if e > 0 else tail) - e * fundo, z))
def contorno(g, passo=.012):
    L = g.exterior if hasattr(g, 'exterior') else g; n = max(8, int(np.ceil(L.length / (passo * N(1, 3))))); P = np.array([L.interpolate(i / n, normalized=True).coords[0] for i in range(n)])
    # preserva os cantos
    c = np.array(L.simplify(min(.0006, L.length / 900)).coords)[:-1]
    if len(c) < 90:      # todo canto fica; ponto intermediário só entra longe dos cantos
        q = sorted(round(L.project(Point(*k)), 7) for k in c); folga = min(passo * .3, L.length / 60); o = []
        for a, b in zip(q, q[1:] + [q[0] + L.length]):
            m = max(1, int(np.ceil((b - a) / (passo * N(1, 3))))); o += [a] + ([a + (b - a) * k / m for k in range(1, m)] if b - a > folga else [])
        P = np.array([L.interpolate(k % L.length).coords[0] for k in o])
    if Polygon(P).exterior.is_ccw is False: P = P[::-1]
    return P
def recuo(P, k):
    a, b = np.roll(P, 1, 0), np.roll(P, -1, 0); t = P - a; u = b - P; t = t / (np.linalg.norm(t, axis=1)[:, None] + 1e-12); u = u / (np.linalg.norm(u, axis=1)[:, None] + 1e-12); m = t + u; m /= np.linalg.norm(m, axis=1)[:, None] + 1e-12; n = np.c_[-m[:, 1], m[:, 0]]; c = np.clip((m * t).sum(1), .5, 1); return P + n * (k / c)[:, None]
def tri2d(g, passo):
    passo *= N(1, 3); V, Fs = [], []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.is_empty or q.area < 1e-7: continue
        an = [contorno(Polygon(q.exterior), passo)] + [contorno(Polygon(r), passo) for r in q.interiors]; pts, ed = [], []
        for r in an: k = len(pts); pts += r.tolist(); ed += [(k + i, k + (i + 1) % len(r)) for i in range(len(r))]
        x0, z0, x1, z1 = q.bounds; gx, gz = np.meshgrid(np.arange(x0 + passo / 2, x1, passo), np.arange(z0 + passo / 2, z1, passo)); G = np.c_[gx.ravel(), gz.ravel()]
        if len(G): G = G[shapely.contains_xy(q.buffer(-passo * .45), G[:, 0], G[:, 1])] if not q.buffer(-passo * .45).is_empty else G[:0]; pts += G.tolist()
        r = delaunay_2d_cdt([Vector(p) for p in pts], ed, [], 0, 1e-7); vv = np.array([tuple(p) for p in r[0]]); ff = np.array(r[2]); c = vv[ff].mean(1); ff = ff[shapely.contains_xy(q, c[:, 0], c[:, 1])]; a = vv[ff]; ar = (a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 2, 0] - a[:, 0, 0]) * (a[:, 1, 1] - a[:, 0, 1]); ff = ff[np.abs(ar) > 1e-10]; ar = ar[np.abs(ar) > 1e-10]; ff[ar < 0] = ff[ar < 0][:, ::-1]; Fs += (ff + sum(len(k) for k in V)).tolist(); V.append(vv)
    return (np.vstack(V) if V else np.zeros((0, 2))), Fs
def chapa(nome, e, g, mat, d=0., fundo=0., s=1, passo=.016, liso=True, fn=None):
    v, f = tri2d(g, passo)
    if not len(f): return
    fn = fn or (lambda x, z: face(e, s * x, z, d, fundo)); vira = (s * -e) < 0     # visto de frente o x inverte
    return mesh(nome, [tuple(fn(*p)) for p in v], [tuple(k[::-1]) if vira else tuple(k) for k in f], mat, liso)
def aro(nome, e, g, perfil, mat, s=1, passo=.012, liso=True, fn=None):
    """moldura em volta do contorno. perfil: (recuo pra dentro, d, fundo)"""
    P = contorno(g, passo); linhas = [recuo(P, k[0]) for k in perfil]; n = len(P); fn = fn or (lambda x, z, k: face(e, s * x, z, k[1], k[2] if len(k) > 2 else 0.)); v = [tuple(fn(p[0], p[1], k)) for L, k in zip(linhas, perfil) for p in L]; vira = (s * -e) < 0; f = []
    for j in range(len(perfil) - 1):
        for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; q = (a, b, b + n, a + n); f.append(q[::-1] if vira else q)
    return mesh(nome, v, f, mat, liso)
def cova(nome, e, g, prof, s=1, parede=None, piso=None, borda=.004, passo=.016):
    """recorta a lata e faz o rebaixo de verdade"""
    parede = PIANO if parede is None else parede; piso = DARK if piso is None else piso
    if lod: return chapa(nome + '  /  piso', e, g, piso, .006, 0, s, passo)
    BURACOS.append((e, s, g)); aro(nome + '  /  parede', e, g, [(-.0025, .0002, 0.), (.0, .0, .003), (borda, 0., prof)], parede, s); return chapa(nome + '  /  piso', e, g.buffer(-borda + .001), piso, 0., prof, s, passo)
def relevo(nome, e, g, mat, fundo, alto, s=1, passo=.012, lado=None, quina=.0012):
    """peça com altura: tampo e lateral. fundo = quanto está dentro da cova"""
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.is_empty: continue
        chapa(nome, e, q.buffer(-quina), mat, 0., fundo - alto, s, passo)
        if not lod: aro(nome + '  /  lado', e, q, [(0, 0, fundo), (0, 0, fundo - alto + quina), (quina, 0, fundo - alto)], mat if lado is None else lado, s)
def fita(pts, larg, r=0., n=6): return LineString(curvepoints(pts, n) if n else pts).buffer(larg / 2, cap_style=2, join_style=1)
def colmeia(nome, e, g, mat, cel, fio, fundo, alto=.006, s=1, achata=.86, passo=.05):
    """tela sextavada recortada no contorno"""
    if lod: return
    x0, z0, x1, z1 = g.bounds; dx, dz = cel * sqrt(3), cel * 1.5 * achata; B = []; j = 0; z = z0 - dz
    while z < z1 + dz:
        x = x0 - dx + (dx / 2 if j % 2 else 0)
        while x < x1 + dx:
            h = Polygon([(x + (cel - fio / 2) * sin(k * pi / 3), z + (cel - fio / 2) * achata * cos(k * pi / 3)) for k in range(6)])
            if h.intersects(g): B.append(h)
            x += dx
        z += dz; j += 1
    t = g.difference(unary_union(B)); 
    for q in (t.geoms if hasattr(t, 'geoms') else [t]):
        if q.area < 1e-6: continue
        chapa(nome, e, q, mat, 0., fundo - alto, s, passo, False)
    for h in B:
        h = h.intersection(g)
        if h.is_empty or h.geom_type != 'Polygon' or h.area < 1e-6: continue
        aro(nome + '  /  parede', e, h, [(0, 0, fundo - alto), (.0004, 0, fundo)], mat, s, .05, False)
def projetor(nome, e, x, z, r, s, fundo, olho=None, anel=None):
    """projetor de farol: copo cromado, anel e lente"""
    c = face(e, s * x, z, 0., fundo); A = seq(0, tau, N(36, 10))[:-1]
    def pt(a, p): return (c.x + p[0] * r * cos(a), c.y + e * p[1] * r, c.z + p[0] * r * sin(a))
    g = lambda n, pf, m: grid(nome + '  /  ' + n, A, pf, pt, m, rev=e > 0, closedU=True)
    if lod: return turned(nome, A, [(1, .1), (0, .25)], pt, WHITE, rev=e > 0)
    g('copo', [(1.12, -.2), (1.10, .30), (1.02, .36), (.96, .30)], ALLOY if anel is None else anel); g('refletor', [(.97, .30), (.80, .02), (.62, -.10)], CHROME); g('luneta', [(.66, -.1), (.64, .20), (.58, .26), (.54, .2)], PIANO)
    turned(nome + '  /  lente', A, [(.55, .20), (.46, .33), (.30, .43), (.14, .48), (0, .49)], pt, GLASS, rev=e > 0)
    turned(nome + '  /  olho', A, [(.30, .432), (.14, .485), (0, .496)], pt, WHITE if olho is None else olho, rev=e > 0)
def redonda(nome, e, x, z, r, s, fundo, cor):
    """lanterna redonda com anel aceso"""
    c = face(e, s * x, z, 0., fundo); A = seq(0, tau, N(40, 12))[:-1]
    def pt(a, p): return (c.x + p[0] * r * cos(a), c.y + e * p[1] * r, c.z + p[0] * r * sin(a))
    g = lambda n, pf, m: grid(nome + '  /  ' + n, A, pf, pt, m, rev=e > 0, closedU=True)
    g('aro', [(1.10, -.3), (1.10, .24), (1.03, .30), (.98, .24)], ALLOY); g('anel aceso', [(.98, .2), (.95, .27), (.74, .27), (.71, .2)], cor)
    if lod: return
    g('degrau', [(.72, .22), (.68, .08), (.60, .05)], PIANO); turned(nome + '  /  miolo', A, [(.60, .05), (.50, .16), (.28, .21), (0, .22)], pt, RUBY, rev=e > 0)
def risco(nome, pts, r=.0027): tube(nome, pts, r, DARK, 5)
def adensa(P, passo=.03):
    o = []
    for a, b in zip(P, P[1:]): n = max(1, math.ceil(math.dist(a, b) / passo)); o += [tuple(mix(a[i], b[i], t) for i in range(len(a))) for t in seq(0, 1, n)[:-1]]
    return o + [tuple(P[-1])]
FON = 'fontes/'
def texto2d(txt, fonte, alt, esp):
    """contorno do texto como polígonos, centrado"""
    ft = TTFont(FON + fonte); gs, cm = ft.getGlyphSet(), ft.getBestCmap(); up = ft['head'].unitsPerEm; k = alt / (getattr(ft['OS/2'], 'sCapHeight', 0) or 700); X = 0; G = []
    for ch in txt:
        g = gs[cm[ord(ch)]]; pen = DecomposingRecordingPen(gs); g.draw(pen); cs, c = [], []
        for op, a in pen.value:
            if op == 'moveTo': c = [a[0]]
            elif op == 'lineTo': c.append(a[0])
            elif op == 'qCurveTo':
                P = list(a); p0 = c[-1]
                for i in range(len(P) - 1):
                    q = P[i]; f = P[i + 1] if i == len(P) - 2 else ((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); c += [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * q[0] + t * t * f[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * q[1] + t * t * f[1]) for t in (.25, .5, .75, 1)]; p0 = f
            elif op == 'curveTo': p0 = c[-1]; c += [tuple((1 - t) ** 3 * p0[j] + 3 * t * (1 - t) ** 2 * a[0][j] + 3 * t * t * (1 - t) * a[1][j] + t ** 3 * a[2][j] for j in (0, 1)) for t in (.2, .4, .6, .8, 1)]
            elif op in ('closePath', 'endPath') and len(c) > 2: cs.append(Polygon(c)); c = []
        r = None
        for p in sorted(cs, key=lambda p: -p.area): r = p.buffer(0) if r is None else (r.difference(p) if r.contains(p.representative_point()) else r.union(p))
        if r is not None: G.append(shapely.affinity.scale(shapely.affinity.translate(r, X), k, k, origin=(0, 0)))
        X += g.width + esp * up
    U = unary_union(G); x0, z0, x1, z1 = U.bounds; return [shapely.affinity.translate(g, -(x0 + x1) / 2, -alt / 2) for g in G]
def letreiro(txt, e, zc, alt, esp=.55, engorda=.0016, altura=.007, mat=None, xc=0., fn=None, halo=True, fonte='michroma/package/files/michroma-latin-400-normal.woff'):
    """emblema de metal em relevo, com chanfro"""
    mat = CROMO if mat is None else mat
    for g in texto2d(txt, fonte, alt, esp):
        g = g.buffer(engorda + alt * .016, join_style=1, quad_segs=3); g = g.simplify(alt * .004); q = -e
        if halo and not lod:      # contorno escuro atrás da letra: lê no prata e no escuro
            H_ = Polygon(g.exterior).buffer(alt * .055, join_style=1, quad_segs=3); H_ = H_.difference(unary_union([Polygon(r).buffer(-alt * .055) for r in g.interiors])) if g.interiors else H_; v, fc = tri2d(H_, .02); f0 = fn or (lambda u, w, d: face(e, -e * (u + xc), zc + w, d)); mesh('22 · Emblema  /  base', [tuple(f0(a, b, .0012)) for a, b in v], fc, PIANO, False)
        # visto de fora, a palavra anda pra direita: x do carro = -e * u
        f = fn or (lambda u, w, d: face(e, -e * (u + xc), zc + w, d)); ch = min(.0013, alt * .024)
        v, fc = tri2d(g.buffer(-ch), .05); mesh('22 · Emblema', [tuple(f(a, b, altura)) for a, b in v], fc, mat, False)
        if lod: continue
        for r in [g.exterior, *g.interiors]:
            P = contorno(Polygon(r), .05); fora = r is g.exterior; I = recuo(P, ch if fora else -ch); n = len(P); vs = [tuple(f(a, b, altura)) for a, b in I] + [tuple(f(a, b, altura - ch * .9)) for a, b in P] + [tuple(f(a, b, -.003)) for a, b in P]; fs = [((j * n + i), (j * n + n + i), (j * n + n + (i + 1) % n), (j * n + (i + 1) % n)) for j in (0, 1) for i in range(n)]; mesh('22 · Emblema  /  chanfro', vs, fs if fora else [k[::-1] for k in fs], mat, False)
def placa_mercosul(e, zc, txt='ESC1P1', xc=0.):
    """placa no padrão do Mercosul. O texto foge da ordem LLLNLNN de propósito, pra não ser a placa de ninguém"""
    w, h = .200, .065; y = max((face(e, xc + a * w, zc + b * h).y * e for a in (-1, 0, 1) for b in (-1, 1))) * e + e * .008
    def poe(G, dy, m): 
        for g in (G.geoms if hasattr(G, 'geoms') else [G]):
            if g.is_empty: continue
            v, f = tri2d(g, .5); mesh('20 · Placa', [(-e * a + xc, y + e * dy, zc + b) for a, b in v], f, m, False)
    cx = lambda a, b, c, d, r: box(a + r, b + r, c - r, d - r).buffer(r, quad_segs=5); fora = cx(-w, -h, w, h, .010); P = contorno(fora.buffer(.006), .02); n = len(P); mesh('20 · Placa  /  suporte', [(-e * a + xc, y - e * .001, zc + b) for a, b in P] + [(-e * a + xc, y - e * .05, zc + b) for a, b in P], [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], PIANO, False); poe(fora.buffer(.006), -.001, PIANO); poe(fora, .001, IVORY); poe(fora.buffer(-.0032).intersection(box(-w, h - .031, w, h)), .0022, BLUE)
    if lod: return
    poe(fora.buffer(-.0032).difference(fora.buffer(-.0050)).difference(box(-w, h - .031, w, h)), .0022, NEGRO)
    st = .0095; H, L = .064, .044; m_ = st / 2; T, B, l, r = H - m_, m_, m_, L - m_; M = H * .52; k = .012
    arco = lambda cx_, cy, rr, a, b: [(cx_ + rr * cos(q), cy + rr * sin(q)) for q in np.linspace(math.radians(a), math.radians(b), 9)]; tr = lambda *p: LineString(p).buffer(m_, cap_style=2, join_style=2)
    D = {'E': [tr((L, T), (l, T), (l, B), (L, B)), tr((l, M), (L * .86, M))], 'C': [tr((L, T), *arco(l + k, T - k, k, 90, 180), *arco(l + k, B + k, k, 180, 270), (L, B)), tr((r, T + m_), (r, T - .0135)), tr((r, B - m_), (r, B + .0135))], 'S': [tr((L - .001, T), *arco(l + k, T - k, k, 90, 180), *arco(l + k, M + k * .82, k * .82, 180, 270), *arco(r - k, M - k * .82, k * .82, 90, 0), *arco(r - k, B + k, k, 0, -90), (.001, B)), tr((r, T + m_), (r, T - .011)), tr((l, B - m_), (l, B + .011))], 'P': [tr((l, 0), (l, T), *arco(r - k, T - k, k, 90, 0), *arco(r - k, M - .004 + k, k, 0, -90), (l, M - .004))], '1': [tr((L * .60, 0), (L * .60, H)), tr((L * .60, T), (L * .14, T - .017))]}
    ps = L + .0105; ini = -(ps * len(txt) - .0105) / 2 + .012; mv = shapely.affinity.translate
    for i, c in enumerate(txt): poe(mv(unary_union(D[c]).buffer(-.0008).buffer(.0008), ini + i * ps, -h + .0165), .0034, NEGRO)
    ar = 'archivo/package/files/archivo-latin-700-normal.woff'; yb = h - .0172; [poe(mv(g, 0, yb), .0034, IVORY) for g in texto2d('BRASIL', ar, .0135, .10)]; [poe(mv(g, -w + .0205, -h + .0225), .0034, NEGRO) for g in texto2d('BR', ar, .0115, .06)]
    fx = w - .034; poe(cx(fx - .0165, yb - .011, fx + .0165, yb + .011, .0015), .0034, VERDE); poe(Polygon([(fx - .0142, yb), (fx, yb - .0092), (fx + .0142, yb), (fx, yb + .0092)]), .0046, GOLD); poe(Point(fx, yb).buffer(.0054, quad_segs=6), .0058, BLUE)
    ex = -w + .034
    for a, b, R in ((-.008, .0035, .0036), (0, .0068, .0036), (.0085, .0030, .0036), (.0015, -.0005, .0030)): poe(Polygon([(ex + a + (R if q % 2 == 0 else R * .42) * cos(pi / 2 + q * pi / 5), yb + b + (R if q % 2 == 0 else R * .42) * sin(pi / 2 + q * pi / 5)) for q in range(10)]), .0034, IVORY)
    poe(LineString([(ex - .014 + .028 * q, yb - .0085 + .0045 * sin(pi * q)) for q in np.linspace(0, 1, 9)]).buffer(.0011), .0034, IVORY)
    rg = np.random.RandomState(11).rand(11, 11) > .5; u = .0014; qx, qz = -w + .0125, h - .05
    for a, b in ((0, 0), (0, 8), (8, 0)): rg[a:a + 3, b:b + 3] = True
    poe(unary_union([box(qx + c * u, qz - q * u, qx + (c + 1) * u + 1e-6, qz - (q - 1) * u + 1e-6) for q in range(11) for c in range(11) if rg[q, c]]), .0034, NEGRO)
def recorta(v, idx):
    """abre os furos na lataria e aplica a segunda cor, com a malha cortada na linha exata"""
    F_ = idx.reshape(-1, 3).astype(np.int64); v = v.astype(np.float64)
    def corta(F_, v, sel, campo):
        s = campo(v); s[np.abs(s) < 1e-5] = 1e-5; alvo = F_[sel]; t = s[alvo] > 0; q = t.sum(1); mi = (q == 1) | (q == 2); c = alvo[mi]; dentro = alvo[q == 0]; fora = alvo[q == 3]
        if len(c):
            t = t[mi]; so = np.where(t.sum(1) == 1, t.argmax(1), (~t).argmax(1)); r = np.arange(len(c)); a, b, d = c[r, so], c[r, (so + 1) % 3], c[r, (so + 2) % 3]; Ed = np.concatenate([np.sort(np.c_[a, b], 1), np.sort(np.c_[a, d], 1)]); U, inv = np.unique(Ed, axis=0, return_inverse=True); inv = inv.ravel(); w = (s[U[:, 0]] / (s[U[:, 0]] - s[U[:, 1]]))[:, None]; nv = v[U[:, 0]] * (1 - w) + v[U[:, 1]] * w; k = len(v); v = np.vstack([v, nv]); ab, ad = inv[:len(c)] + k, inv[len(c):] + k
            um = t.sum(1) == 1; ponta = np.c_[a, ab, ad]; resto1, resto2 = np.c_[ab, b, d], np.c_[ab, d, ad]; fora = np.vstack([fora, ponta[um], resto1[~um], resto2[~um]]); dentro = np.vstack([dentro, ponta[~um], resto1[um], resto2[um]])
        return v, F_[~sel], dentro, fora
    pint = lambda: v[F_[:, 0], 6] == PAINT
    if not lod:
        for e, s, g in BURACOS:
            c = v[F_].mean(1); x0, z0, x1, z1 = g.bounds; sel = pint() & (c[:, 1] * e > 1.25) & (c[:, 4] * e > -.02) & (s * c[:, 0] > x0 - .12) & (s * c[:, 0] < x1 + .12) & (c[:, 2] > z0 - .12) & (c[:, 2] < z1 + .12)
            campo = lambda q: shapely.distance(g.exterior, shapely.points(s * q[:, 0], q[:, 2])) * np.where(shapely.contains_xy(g, s * q[:, 0], q[:, 2]), -1, 1)
            v, resto, dentro, fora = corta(F_, v, sel, campo); F_ = np.vstack([resto, fora])
    for campo, m in TINTAS:
        v, resto, dentro, fora = corta(F_, v, pint(), campo); k = len(v); nv = v[dentro.ravel()].copy(); nv[:, 6] = m; F_ = np.vstack([resto, fora, np.arange(k, k + len(nv)).reshape(-1, 3)]); v = np.vstack([v, nv])
    v[:, 3:6] /= np.linalg.norm(v[:, 3:6], axis=1)[:, None] + 1e-12; v, inv = np.unique(np.round(v, 6), axis=0, return_inverse=True); return v.astype(np.float32), inv.ravel()[F_.ravel()].astype('<u4')
