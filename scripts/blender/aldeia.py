"""
As casas das duas aldeias, em low poly. Rodar na pasta do site:
  blender -b -P scripts/blender/aldeia.py
Gera brasil/aldeia-indigena/modelos/casas.glb

Alto Xingu, conferido no texto e nas fotos do estudo sobre a casa waurá
(revista Zeiki, Unemat, 2020): planta ovalada nas pontas e reta no meio,
cumeeira comprida e reta, curva que desce até o chão, pontas dos caibros
cruzadas no alto, uma porta no meio de cada lado comprido, sapé aparado um
pouco acima do chão. Yanomami: anel com cumeeira, uma água para fora e outra,
curta, para o pátio (ArchEyes, com texto da Survival, e casa-yanomami.ts);
parede baixa de paus do lado de fora. Medidas da maquete, iguais às de andar.ts.
"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from lowpoly import V, Peca, exportar, limpar, mat  # noqa: E402

limpar()
PAU = mat('#6b4e33')
PAU_CLARO = mat('#8a6a48')
ESCURO = mat('#2c2018', True)


def sem_repetir(pontos):
    u = []
    for c in pontos:
        if all((c - d).length > 2e-3 for d in u):
            u.append(c)
    return u


def xinguana(nome, a, b, h, cume, cores, semente, gomos=32, fiadas=7):
    """Casa de planta 2a × 2b, altura h e cumeeira de 2·cume."""
    p = Peca(nome, semente)
    sape = [mat(c, True) for c in cores[:4]]
    topo = mat(cores[4])
    EXP = 0.62  # curva da parede: quase em pé no chão, inclinada no alto

    def base(phi):
        # Oval com os lados quase retos (superelipse).
        c, s = math.cos(phi), math.sin(phi)
        e = 2 / 2.5
        return math.copysign(abs(c) ** e, c) * a, math.copysign(abs(s) ** e, s) * b

    def em(phi, s, fora=0.0):
        """s = 0 na cumeeira, 1 no chão."""
        x, z = base(phi)
        xc = max(-cume, min(cume, x * cume / a * 1.15))
        n = V((x / a ** 2, 0, z / b ** 2)).normalized()
        return V((xc + (x - xc) * s, h * (1 - s) ** EXP, z * s)) + n * fora + V((0, fora * 0.5 * (1 - s), 0))

    # Miolo, só para não ver através das frestas.
    for k in range(gomos):
        f0, f1 = 2 * math.pi * k / gomos, 2 * math.pi * (k + 1) / gomos
        for j in range(5):
            s0, s1 = j / 5, (j + 1) / 5
            q = sem_repetir([em(f0, s1, -0.04), em(f1, s1, -0.04), em(f1, s0, -0.04), em(f0, s0, -0.04)])
            if len(q) > 2:
                p.face(q, sape[3])
    # Camadas de sapé, com a ponta desigual, cada uma por cima da de baixo.
    for j in range(1, fiadas + 1):
        s1 = (j / fiadas) ** 0.9
        s0 = max(0, (j - 1.35) / fiadas) ** 0.9
        pontas = []
        for k in range(gomos):
            desce = p.r.uniform(-0.03, 0.018) if j < fiadas else p.r.uniform(-0.012, -0.002)
            pontas.append((2 * math.pi * (k + (j % 2) * 0.5) / gomos, min(1, s1 + desce), p.r.uniform(0.07, 0.12)))
        for k in range(gomos):
            f0, t0, o0 = pontas[k]
            f1, t1, o1 = pontas[(k + 1) % gomos]
            q = sem_repetir([em(f0, t0, o0), em(f1, t1, o1), em(f1, s0, 0.015), em(f0, s0, 0.015)])
            if len(q) > 2:
                p.face(q, p.r.choice(sape[:3]))
    # Arremate da cumeeira e as pontas dos caibros, cruzadas.
    n = max(3, round(cume * 2 / 0.35))
    comp = 2 * cume + 0.24
    for i in range(n):
        x0 = -comp / 2 + comp * i / n
        p.vara((x0, h + 0.02, 0), (x0 + comp * 1.1 / n, h + 0.02 + p.r.uniform(-0.01, 0.02), 0), 0.13, topo, 6, 0.11)
    n = max(4, round(cume * 2 / 0.3))
    for i in range(n + 1):
        x = -cume + 2 * cume * i / n
        for s in (1, -1):
            p.vara((x, h - 0.08, -s * 0.12), (x + 0.03 * s, h + 0.26 + p.r.uniform(-0.03, 0.05), s * 0.14), 0.02, PAU, 4)
    # Portas: um vão escuro que acompanha a curva, com batente de paus e franja de sapé.
    lp, ap = 0.33 * (b / 1.65) ** 0.5, 1.2 * min(1, h / 2.7)
    for lado in (1, -1):
        def na(x, y, fora):
            s = 1 - (max(y, 0) / h) ** (1 / EXP)
            return V((x, y, lado * (b * s + fora)))

        for y0, y1 in ((0, ap * 0.5), (ap * 0.5, ap)):
            p.face([na(-lp, y0, 0.15), na(lp, y0, 0.15), na(lp, y1, 0.15), na(-lp, y1, 0.15)], ESCURO)
            for x in (-lp, lp):
                p.vara(na(x, y0, 0.15), na(x, y1, 0.15), 0.045, PAU_CLARO, 5)
                p.face([na(x, y0, 0.15), na(x, y1, 0.15), na(x, y1, -0.05), na(x, y0, -0.05)], sape[1])
        larg = 2 * lp + 0.2
        p.vara(na(-larg / 2, ap, 0.17), na(larg / 2, ap, 0.17), 0.05, PAU_CLARO, 5)
        for i in range(5):
            x0 = -larg / 2 + larg * i / 5
            x1 = x0 + larg / 5
            p.face([na(x0, ap - p.r.uniform(0, 0.08), 0.24), na(x1, ap - p.r.uniform(0, 0.08), 0.24), na(x1, ap + 0.3, 0.06), na(x0, ap + 0.3, 0.06)], p.r.choice(sape[:3]))
    p.pronto()


# ---------- Casa coletiva yanomami ----------
PATIO, CUME, FORA = (5.4, 2.65), (6.7, 3.85), (9.55, 0.92)  # (raio, altura)
VAO = 0.32
FRENTE, MEIA = 0.61, 0.85  # o pedaço que some no Corte


def pol(teta, r, y):
    """θ medido a partir de +z."""
    return V((math.sin(teta) * r, y, math.cos(teta) * r))


def entre(a, b, t):
    return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t


def telhado(nome, de, ate, semente, pontas):
    p = Peca(nome, semente)
    folhas = [mat(c, True) for c in ('#a8905a', '#b59d66', '#98804c', '#8c7647')]
    baixo = mat('#6f5c38', True)
    volta = (ate - de) / (2 * math.pi)
    n = max(4, round(volta * 84))
    ang = [de + (ate - de) * i / n for i in range(n + 1)]

    def camadas(ini, fim, quantas):
        """Folhas sobrepostas, da beirada (ini) para o alto (fim)."""
        for j in range(quantas):
            t0, t1 = j / quantas, min(1, (j + 1.3) / quantas)
            bordas = [(p.r.uniform(-0.1, 0.06) / quantas, p.r.uniform(0.07, 0.13)) for _ in ang]
            for i in range(n):
                q = []
                for k in (i, i + 1):
                    r, y = entre(ini, fim, t0 + bordas[k][0])
                    q.append(pol(ang[k], r, y + bordas[k][1]))
                r, y = entre(ini, fim, t1)
                p.face([*q, pol(ang[i + 1], r, y + 0.02), pol(ang[i], r, y + 0.02)], p.r.choice(folhas))

    camadas(FORA, CUME, 7)
    camadas(PATIO, CUME, 3)
    for i in range(n):  # o lado de baixo do telhado
        for a, b in ((FORA, CUME), (CUME, PATIO)):
            p.face([pol(ang[i], a[0], a[1] - 0.03), pol(ang[i + 1], a[0], a[1] - 0.03), pol(ang[i + 1], b[0], b[1] - 0.03), pol(ang[i], b[0], b[1] - 0.03)], baixo)
    # Caibros embaixo das folhas (as pontas passam da beirada do pátio) e as vigas em roda.
    m = max(2, round(volta * 48))
    for i in range(m):
        a = de + (ate - de) * (i + 0.5) / m
        r0, y0 = entre(CUME, PATIO, 1.16)
        p.vara(pol(a, r0, y0 - 0.08), pol(a, CUME[0], CUME[1] - 0.08), 0.035, PAU_CLARO, 4)
        p.vara(pol(a, CUME[0], CUME[1] - 0.08), pol(a, FORA[0], FORA[1] - 0.08), 0.035, PAU_CLARO, 4)
    m = max(3, round(volta * 36))
    for i in range(m):
        a0, a1 = de + (ate - de) * i / m, de + (ate - de) * (i + 1) / m
        for r, y in (PATIO, CUME, (9.25, 1.02)):
            p.vara(pol(a0, r, y - 0.15), pol(a1, r, y - 0.15), 0.05, PAU, 5)
        p.vara(pol(a0, CUME[0], CUME[1] + 0.07), pol(a1, CUME[0], CUME[1] + 0.07), 0.12, folhas[3], 5)
    # Parede baixa de paus, do lado de fora.
    m = round((ate - de) * 9.3 / 0.3)
    for i in range(m):
        a = de + (ate - de) * (i + 0.5) / m
        p.vara(pol(a, 9.3, 0), pol(a, 9.3, 0.95 + p.r.uniform(-0.08, 0.02)), 0.13, PAU if p.r.random() < 0.4 else PAU_CLARO, 5, 0.12)
    for lado in pontas:  # esteios e arremate na passagem
        for a, b in ((FORA, CUME), (CUME, PATIO)):
            p.vara(pol(lado, a[0], a[1] + 0.02), pol(lado, b[0], b[1] + 0.02), 0.08, PAU, 5)
        for r, y in ((9.2, 0.95), CUME, (PATIO[0] + 0.05, PATIO[1])):
            p.vara(pol(lado, r, 0), pol(lado, r, y), 0.085, PAU, 6)
    p.pronto()


def esteios():
    p = Peca('yano-esteios', 3)
    for i in range(24):
        a = (i + 0.5) / 24 * 2 * math.pi
        if abs(a - math.pi) < VAO / 2 + 0.05:
            continue
        p.vara(pol(a, PATIO[0] + 0.05, 0), pol(a, PATIO[0] + 0.05, PATIO[1] - 0.1), 0.08, PAU, 6, 0.065)
        if i % 2:
            p.vara(pol(a, CUME[0], 0), pol(a, CUME[0], CUME[1] - 0.1), 0.095, PAU, 6, 0.075)
    p.pronto()


xinguana('casa-comunal', 2.9, 1.65, 2.7, 1.55, ('#c9ac72', '#d6bb84', '#bb9c62', '#9c8150', '#6e5737'), 17)
xinguana('casa-flautas', 1.45, 0.95, 1.8, 0.75, ('#b3874f', '#c0965e', '#a37843', '#8a6538', '#5e452b'), 29, 24, 6)
telhado('yano-frente', FRENTE - MEIA, FRENTE + MEIA, 5, [])
telhado('yano-a', FRENTE + MEIA, math.pi - VAO / 2, 6, [math.pi - VAO / 2])
telhado('yano-b', math.pi + VAO / 2, 2 * math.pi + FRENTE - MEIA, 8, [math.pi + VAO / 2])
esteios()

destino = os.path.abspath(os.path.join(AQUI, '..', '..', 'brasil', 'aldeia-indigena', 'modelos'))
os.makedirs(destino, exist_ok=True)
exportar(os.path.join(destino, 'casas.glb'))
