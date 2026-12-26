"""Confere um .car: medidas, triângulos, tamanho, normal virada (vista de fora) e peça solta. python confere.py arquivo.car ..."""
import sys, struct, numpy as np
for arq in sys.argv[1:]:
    b = open(arq, 'rb').read(); off, rad, rf, rear, front, tail = struct.unpack('6f', b[4:28]); p = 28; G = []
    for _ in range(2):
        n, i = struct.unpack('2I', b[p:p + 8]); p += 8; a = np.frombuffer(b[p:p + n * 16], np.int16).reshape(n, 8); p += n * 16; idx = np.frombuffer(b[p:p + i * 4], np.uint32).reshape(-1, 3); p += i * 4; G.append((a, idx))
    P = G[0][0][:, :3] / 12000.; m = G[0][0][:, 6]; lata = P[(m == 0) | (m == 11) | (m == 12) | (m == 13) | (m == 16)]; fina = P[:, 1] < 1.9
    w = G[1][0][:, 0].max() / 12000.; larg_lata = 2 * np.abs(P[(np.abs(P[:, 0]) < off + w + .08) & (P[:, 1] < .82)][:, 0]).max()
    # altura do teto: ponto mais alto perto do centro, sem antena nem aerofólio
    teto = P[(np.abs(P[:, 0]) < .45) & (np.abs(P[:, 2]) < .55) & (np.isin(m, (0, 1, 2)))][:, 1].max()
    nu = np.bincount(m, minlength=24)
    print(arq.split('/')[-1], '| comp %.2f larg %.2f (roda %.2f) alt %.2f entre-eixos %.2f' % (np.ptp(P[:, 2]), larg_lata, 2 * (off + w), teto, rear - front), '| chão', round(P[:, 1].min(), 3), '| tri corpo %d roda %d total na tela %d' % (len(G[0][1]), len(G[1][1]), len(G[0][1]) + 4 * len(G[1][1])), '| %.2f MB' % (len(b) / 1e6), '| ids', sorted(set(m) | set(G[1][0][:, 6])))
