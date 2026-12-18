"""
As construções da fazenda de café, em low poly. Rodar na pasta do site:
  blender -b -P scripts/blender/fazenda.py
Gera brasil/fazenda-de-cafe-e-ferrovia/modelos/construcoes.glb

Conferido em Marcos J. Carrilho, "Fazendas de café oitocentistas no Vale do
Paraíba" (Anais do Museu Paulista, 2006): casa-grande em caixa retangular com
telhado de quatro águas, vãos em ritmo regular, pilastras nos cantos, moradia
no andar de cima e, no centro, escada e patamar de pedra; senzalas em linha,
cobertas de telha, com varanda corrida; tulha assoalhada sobre porão, com
alicerce de pedra e aberturas dos dois lados; água levada um pouco mais alto
que a roda do engenho. As medidas são da maquete (fora de escala) e casam com
ruas.ts: se mudar aqui, mude lá.
"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from lowpoly import V, Peca, exportar, limpar, mat  # noqa: E402

limpar()
TELHAS = [mat(c, True) for c in ('#a9583a', '#b8654a', '#9a4d33', '#b25f3c')]
TELHAS_VELHAS = [mat(c, True) for c in ('#9c5a40', '#8c4e38', '#a86a4c', '#7f4a38')]
TELHAS_ESTACAO = [mat(c, True) for c in ('#7a3a2a', '#8a4433', '#6d3325', '#84402c')]
FORRO = mat('#5a3e2a')
PEDRAS = [mat(c) for c in ('#6f675c', '#9a9184', '#a8a093', '#8b8377', '#b3aa9a')]
TABUAS = [mat(c) for c in ('#5a4128', '#c7a77c', '#b8966a', '#d0b288', '#ad8a5e')]
MADEIRA = mat('#6b4a30')
MADEIRA_CLARA = mat('#8f6b48')
ESCURO = mat('#2c2018')
VIDRO = mat('#8fb0b8')
VERDE = mat('#2f5a4a')
VERDE_CLARO = mat('#3f7360')


def janela(p, x, y, z, l, a, vidro, moldura, s=1, verga=None):
    """Janela de guilhotina na parede virada para z*s: moldura, vidro em quadrinhos e peitoril."""
    f = z + s * 0.03
    p.bloco(l, a, 0.06, vidro, x, y, f)
    for dx in (-l / 2, l / 2):
        p.bloco(0.1, a + 0.1, 0.12, moldura, x + dx, y - 0.05, f + s * 0.02)
    p.bloco(l + 0.14, 0.1, 0.12, moldura, x, y + a, f + s * 0.02)
    p.bloco(l + 0.22, 0.08, 0.18, verga or moldura, x, y - 0.1, f + s * 0.03)
    p.bloco(l, 0.06, 0.1, moldura, x, y + a / 2 - 0.03, f)
    p.bloco(0.04, a, 0.09, moldura, x, y, f)
    if verga:  # verga em arco abatido
        h, e = y + a + 0.1, l / 2 + 0.1
        p.casco([(x + dx, yy, f + dz) for dx, yy in ((-e, h), (e, h), (-e, h + 0.07), (e, h + 0.07), (-e * 0.4, h + 0.17), (e * 0.4, h + 0.17)) for dz in (-0.02, s * 0.1)], verga)


def janela_lado(p, x, y, z, l, a, s):
    f = x + s * 0.03
    p.bloco(0.06, a, l, VIDRO, f, y, z)
    for dz in (-l / 2, l / 2):
        p.bloco(0.12, a + 0.1, 0.1, VERDE, f + s * 0.02, y - 0.05, z + dz)
    p.bloco(0.12, 0.1, l + 0.14, VERDE, f + s * 0.02, y + a, z)
    p.bloco(0.18, 0.08, l + 0.22, VERDE, f + s * 0.03, y - 0.1, z)
    p.bloco(0.1, 0.06, l, VERDE, f, y + a / 2 - 0.03, z)


def porta(p, x, y, z, l, a, folha, moldura):
    """Porta de tábuas com batente: uma folha fechada, a outra aberta (o vão escuro)."""
    f = z + 0.02
    p.bloco(l, a, 0.06, ESCURO, x, y, f)
    for dx in (-l / 2 - 0.04, l / 2 + 0.04):
        p.bloco(0.1, a + 0.08, 0.14, moldura, x + dx, y, f + 0.02)
    p.bloco(l + 0.18, 0.1, 0.14, moldura, x, y + a, f + 0.02)
    p.bloco(l / 2 - 0.03, a - 0.04, 0.05, folha, x - l / 4, y + 0.02, f + 0.04)
    for h in (0.2, 0.72):
        p.bloco(l / 2 - 0.08, 0.07, 0.05, moldura, x - l / 4, y + a * h, f + 0.07)


def casa_grande():
    p = Peca('casa-grande', 11)
    cal, sombra = mat('#efe6d2'), mat('#e2d6bc')
    cunhal, claro = mat('#c9b48a'), mat('#d9c79f')
    p.pedras(9.3, 0.6, 4.8, PEDRAS, fileiras=2)
    p.bloco(9, 2.15, 4.5, sombra, 0, 0.6)
    p.bloco(9, 2.25, 4.5, cal, 0, 2.75)
    # Faixa entre os andares, cimalha (em dois degraus) e cachorros embaixo do beiral.
    p.bloco(9.12, 0.16, 4.62, cunhal, 0, 2.68)
    p.bloco(9.16, 0.12, 4.66, claro, 0, 4.72)
    p.bloco(9.34, 0.12, 4.84, cunhal, 0, 4.82)
    for i in range(14):
        for s in (1, -1):
            p.bloco(0.12, 0.1, 0.42, MADEIRA, -4.55 + i * 0.7, 4.84, s * 2.54)
    for i in range(7):
        for s in (1, -1):
            p.bloco(0.42, 0.1, 0.12, MADEIRA, s * 4.79, 4.84, -2.1 + i * 0.7)
    # Pilastras dos cantos, com base e capitel.
    for x in (-4.42, 4.42):
        for z in (-2.17, 2.17):
            p.bloco(0.32, 4.1, 0.32, cunhal, x, 0.6, z)
            p.bloco(0.42, 0.18, 0.42, claro, x, 0.6, z)
            p.bloco(0.42, 0.16, 0.42, claro, x, 4.56, z)
    # Em cima, a moradia, com sete vãos; embaixo, o porão, com janelas menores.
    for x in (-3.6, -2.45, -1.3, 1.3, 2.45, 3.6):
        janela(p, x, 3.25, 2.25, 0.6, 1.02, VIDRO, VERDE, 1, claro)
        janela(p, x, 3.25, -2.25, 0.6, 1.02, VIDRO, VERDE, -1, claro)
        if abs(x) > 1.4:
            janela(p, x, 1.25, 2.25, 0.5, 0.7, ESCURO, VERDE)
    janela(p, 0, 3.25, -2.25, 0.6, 1.02, VIDRO, VERDE, -1, claro)
    porta(p, 0, 2.8, 2.25, 0.86, 1.5, VERDE_CLARO, VERDE)
    p.bloco(1.2, 0.12, 0.2, claro, 0, 4.4, 2.34)
    for s in (1, -1):
        for z in (-1.15, 0, 1.15):
            janela_lado(p, s * 4.5, 3.25, z, 0.6, 1.02, s)
    # Escada e patamar de pedra no centro, até o andar da moradia.
    p.pedras(2.1, 2.68, 0.8, PEDRAS, 0, 0, 2.64, fileiras=6)
    p.bloco(2.16, 0.12, 0.84, PEDRAS[4], 0, 2.68, 2.65)
    n = 9
    for k in range(n - 1):
        alt = 2.8 * (n - 1 - k) / n
        z = 3.15 + 0.19 * k
        p.bloco(1.5, alt - 0.06, 0.2, PEDRAS[1 + k % 2], 0, 0, z)
        p.bloco(1.56, 0.07, 0.24, PEDRAS[4], 0, alt - 0.07, z)
    for s in (1, -1):  # muros que descem com a escada e os pilaretes do pé
        x0, x1 = s * 0.76, s * 1.02
        p.casco([(x, y, z) for x in (x0, x1) for y, z in ((0, 2.3), (0, 4.62), (0.62, 4.62), (3.12, 3.0), (3.12, 2.3))], PEDRAS[2])
        p.casco([(x, y, z) for x in (x0 - s * 0.03, x1 + s * 0.03) for y, z in ((0.62, 4.62), (3.12, 3.0), (0.74, 4.64), (3.24, 3.0))], PEDRAS[4])
        p.bloco(0.36, 0.85, 0.34, PEDRAS[1], s * 0.89, 0, 4.66)
        p.bloco(0.44, 0.1, 0.42, PEDRAS[4], s * 0.89, 0.85, 4.66)
        p.bloco(0.28, 0.5, 0.78, PEDRAS[2], s * 0.92, 2.8, 2.66)
        p.bloco(0.34, 0.08, 0.84, PEDRAS[4], s * 0.92, 3.3, 2.66)
    p.telhado4(5.05, 2.8, 1.85, 5.02, TELHAS, FORRO, fiadas=8, onda=0.16)
    p.pronto()


def remendo(p, x, y, z, l, a):
    """Onde o barro caiu: aparece a trama de paus (pau a pique)."""
    p.bloco(l, a, 0.03, mat('#5c4230'), x, y, z)
    for i in range(3):
        u = x - l / 2 + l * (i + 0.5) / 3
        p.vara((u, y, z + 0.03), (u, y + a, z + 0.03), 0.022, MADEIRA_CLARA, 4)
        v = y + a * (i + 0.5) / 3
        p.vara((x - l / 2, v, z + 0.045), (x + l / 2, v, z + 0.045), 0.018, MADEIRA_CLARA, 4)


def senzala():
    p = Peca('senzala', 23)
    p.pedras(9.1, 0.22, 2.7, PEDRAS, fileiras=1)
    p.bloco(9, 2.1, 2.6, mat('#a8845e'), 0, 0.2)
    p.bloco(9.04, 0.35, 2.64, mat('#977350'), 0, 0.2)  # a barra suja de terra
    # A estrutura de madeira aparece no barro.
    for i in range(7):
        for s in (1, -1):
            p.bloco(0.14, 2.0, 0.1, MADEIRA, (-4.5 + i * 1.5) * 0.99, 0.2, s * 1.3)
    for s in (1, -1):
        p.bloco(9.06, 0.14, 0.12, MADEIRA, 0, 2.06, s * 1.3)
        p.bloco(0.12, 0.14, 2.62, MADEIRA, s * 4.5, 2.06, 0)
        p.bloco(0.1, 2.0, 0.14, MADEIRA, s * 4.5, 0.2, 0)
    for i in range(6):
        x = -3.75 + i * 1.5
        porta(p, x, 0.02, 1.32, 0.5, 1.4, mat('#5a4430'), MADEIRA)
        if i % 2 == 0:
            p.bloco(0.26, 0.22, 0.05, ESCURO, x + 0.53, 1.5, 1.32)
            p.bloco(0.04, 0.22, 0.07, MADEIRA, x + 0.53, 1.5, 1.33)
    for x, y, l, a in ((-2.45, 0.75, 0.3, 0.5), (0.5, 0.6, 0.3, 0.42), (4.25, 1.1, 0.22, 0.5)):
        remendo(p, x, y, 1.31, l, a)
    # Varanda corrida: piso de terra batida, esteios e telhado baixo.
    p.bloco(9.1, 0.05, 1.1, mat('#b08c64'), 0, 0, 1.85)
    for i in range(7):
        x = -4.5 + i * 1.5
        p.vara((x, 0, 2.2), (x + p.r.uniform(-0.03, 0.03), 1.98, 2.2), 0.07, MADEIRA, 5, 0.06)
        if i < 6:
            p.vara((x, 1.6, 2.2), (x + 0.32, 1.95, 2.2), 0.035, MADEIRA, 4)
        p.bloco(0.2, 0.1, 0.2, PEDRAS[1], x, 0, 2.2)
    p.vara((-4.6, 1.95, 2.2), (4.6, 1.95, 2.2), 0.07, MADEIRA, 5)
    v = [V(q) for q in ((-4.75, 1.96, 2.45), (4.75, 1.96, 2.45), (4.75, 2.4, 1.25), (-4.75, 2.4, 1.25))]
    p.casco(v + [q - V((0, 0.07, 0)) for q in v], FORRO)
    p.agua(*v, TELHAS_VELHAS, 3)
    p.telhado4(4.8, 1.65, 1.05, 2.34, TELHAS_VELHAS, FORRO, fiadas=5)
    p.pronto()


def tulha():
    p = Peca('tulha', 31)
    p.pedras(3.5, 0.9, 3.5, PEDRAS, fileiras=3)
    for x in (-1.0, 1.0):  # respiros do porão
        p.bloco(0.4, 0.28, 0.1, ESCURO, x, 0.34, 1.77)
    p.tabuas(3.2, 3.1, 3.2, TABUAS, 0, 0.95)
    p.bloco(3.42, 0.14, 3.42, MADEIRA, 0, 0.86)
    p.bloco(3.34, 0.14, 3.34, MADEIRA, 0, 2.6)
    p.bloco(3.4, 0.16, 3.4, MADEIRA, 0, 4.0)
    for x in (-1.6, 1.6):
        for z in (-1.6, 1.6):
            p.bloco(0.2, 3.1, 0.2, MADEIRA, x, 0.95, z)
    porta(p, 0, 0.98, 1.64, 0.84, 1.35, MADEIRA_CLARA, MADEIRA)
    # Aberturas para o vento, dos dois lados, com ripas.
    for s in (1, -1):
        for x in (-0.95, 0, 0.95):
            p.bloco(0.5, 0.5, 0.08, ESCURO, x, 3.1, s * 1.63)
            p.bloco(0.64, 0.08, 0.14, MADEIRA, x, 3.02, s * 1.65)
            p.bloco(0.64, 0.08, 0.14, MADEIRA, x, 3.6, s * 1.65)
            for k in range(3):
                p.bloco(0.5, 0.06, 0.1, MADEIRA_CLARA, x, 3.16 + k * 0.15, s * 1.66)
    # Rampa de tábuas até a porta, sobre cavaletes.
    for k in range(5):
        t0, t1 = k / 5, (k + 1) / 5
        pontas = ((0.94 * (1 - t0), 1.76 + 1.4 * t0), (0.94 * (1 - t1) + 0.005, 1.74 + 1.4 * t1))
        p.casco([(x, y - d, z) for x in (-0.5, 0.5) for y, z in pontas for d in (0, 0.07)], TABUAS[1 + k % 4])
    for s in (1, -1):
        p.vara((s * 0.45, 0.82, 1.8), (s * 0.45, 0.0, 3.06), 0.045, MADEIRA, 4)
        p.vara((s * 0.45, 0, 2.35), (s * 0.45, 0.5, 2.35), 0.05, MADEIRA, 4)
    # Sacas encostadas na parede.
    saca, saca2 = mat('#d8c8a0'), mat('#c9b78c')
    for x, y, z, m in ((1.15, 0, 2.02, saca), (1.15, 0.26, 2.04, saca2), (1.3, 0, 2.45, saca2)):
        p.bloco(0.62, 0.27, 0.4, m, x, y, z, p.r.uniform(-0.2, 0.2), 0.07)
    p.telhado4(2.05, 2.05, 1.35, 4.14, TELHAS, FORRO, fiadas=6)
    p.pronto()


def engenho():
    p = Peca('engenho', 41)
    ferro = mat('#4a4a4c')
    p.bloco(3.9, 0.06, 3.3, mat('#b59468'), 0, 0)  # chão batido
    for x in (-1.7, 1.7):
        for z in (-1.4, 1.4):
            p.vara((x, 0, z), (x, 2.6, z), 0.12, MADEIRA, 6, 0.1)
            p.bloco(0.34, 0.16, 0.34, PEDRAS[1], x, 0, z)
            p.vara((x, 1.9, z), (x - math.copysign(0.6, x), 2.52, z), 0.05, MADEIRA, 4)
            p.vara((x, 1.9, z), (x, 2.52, z - math.copysign(0.6, z)), 0.05, MADEIRA, 4)
    for z in (-1.4, 1.4):
        p.bloco(3.8, 0.16, 0.16, MADEIRA, 0, 2.5, z)
    for x in (-1.7, 1.7):
        p.bloco(0.16, 0.16, 3.2, MADEIRA, x, 2.46, 0)
    # Cocho com o café dentro.
    p.bloco(2.8, 0.2, 0.74, mat('#5a3e28'), 0, 0.08, 0.15, 0, 0.04)
    for z in (-0.17, 0.47):
        p.bloco(2.8, 0.4, 0.12, MADEIRA_CLARA, 0, 0.22, z)
    for x in (-1.36, 1.36):
        p.bloco(0.12, 0.4, 0.6, MADEIRA_CLARA, x, 0.22, 0.15)
    p.bloco(2.6, 0.1, 0.52, mat('#6b3d27'), 0, 0.3, 0.15)
    # Armação que guia os pilões.
    for x in (-1.25, 1.25):
        p.bloco(0.14, 2.3, 0.14, MADEIRA, x, 0.1, 0.25)
    for y in (1.5, 2.1):
        for z in (0.08, 0.42):
            p.bloco(2.6, 0.12, 0.08, MADEIRA, 0, y, z)
    # Bica que traz a água um pouco mais alto que a roda.
    agua = mat('#6ba3c4')
    for dx in (-0.24, 0.24):
        p.bloco(0.06, 0.26, 3.3, MADEIRA_CLARA, 3.25 + dx, 2.86, 1.75)
    p.bloco(0.5, 0.06, 3.3, MADEIRA, 3.25, 2.84, 1.75)
    p.bloco(0.42, 0.06, 3.34, agua, 3.25, 2.96, 1.74)
    p.casco([(3.25 + dx, y, z) for dx in (-0.2, 0.2) for y, z in ((3.02, 0.1), (2.96, 0.06), (2.68, -0.12), (2.7, -0.2))], agua)
    for z in (2.0, 3.2):
        for s in (1, -1):
            p.vara((3.25 + s * 0.5, 0, z), (3.25 + s * 0.24, 2.84, z), 0.06, MADEIRA, 5)
        p.vara((2.9, 1.5, z), (3.6, 1.5, z), 0.045, MADEIRA, 4)
    p.telhado4(2.15, 1.85, 1.0, 2.68, TELHAS_VELHAS, FORRO, fiadas=5)
    grupo = p.pronto()

    # A roda e os pilões são peças soltas, para o site mover.
    c = V((3.25, 1.25, 0))
    r = Peca('roda', 5, c)

    def em(x, raio, a):
        return c + V((x, math.sin(a) * raio, math.cos(a) * raio))

    n = 12
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        for x in (-0.24, 0.24):
            r.casco([em(x + dx, raio, a) for dx in (-0.035, 0.035) for raio in (1.12, 1.3) for a in (a0, a1)], MADEIRA_CLARA if i % 2 else TABUAS[4])
            if i % 2 == 0:
                r.vara(em(x, 0.1, a0), em(x, 1.15, a0), 0.045, MADEIRA, 4)
        # Cada cubo da roda: uma tábua inclinada que segura a água.
        r.casco([em(dx, raio, a) for dx in (-0.22, 0.22) for raio, a in ((1.08, a0), (1.42, a0 + 0.16), (1.42, a0 + 0.2), (1.08, a0 + 0.05))], MADEIRA)
    r.vara(em(-0.34, 0, 0), em(0.34, 0, 0), 0.2, MADEIRA, 8)
    for x in (-0.36, 0.36):
        r.vara(em(x - 0.02, 0, 0), em(x + 0.02, 0, 0), 0.23, ferro, 8)
    # O eixo vai até os pilões, com os dentes que os levantam.
    r.vara((-1.5, 1.25, 0), (3.0, 1.25, 0), 0.1, MADEIRA, 8)
    for k, x in enumerate((-0.9, -0.3, 0.3, 0.9)):
        for m in range(2):
            a = k * math.pi / 4 + m * math.pi
            r.vara(em(x - 3.25, 0.05, a), em(x - 3.25, 0.24, a), 0.04, MADEIRA_CLARA, 4)
    r.pronto()
    for k, x in enumerate((-0.9, -0.3, 0.3, 0.9)):
        q = Peca(f'pilao-{k}', k, (x, 1.3, 0.25))
        q.bloco(0.2, 1.75, 0.2, TABUAS[1 + k % 4], x, 0.6, 0.25, 0, 0.03)
        q.bloco(0.24, 0.24, 0.24, ferro, x, 0.42, 0.25, 0, 0.03)
        q.bloco(0.1, 0.1, 0.3, MADEIRA, x, 1.38, 0.14)
        q.pronto()


def colono(k, cor, cor2, pinta):
    p = Peca(f'colono-{k}', 50 + k)
    parede, barra, folha = mat(cor), mat(cor2), mat(pinta)
    p.pedras(2.9, 0.16, 2.3, PEDRAS, fileiras=1)
    p.bloco(2.8, 1.78, 2.2, parede, 0, 0.14)
    p.bloco(2.84, 0.3, 2.24, barra, 0, 0.14)
    p.casco([(x, y, z) for x in (-1.4, 1.4) for y, z in ((1.9, -1.1), (1.9, 1.1), (1.98, -1.1), (1.98, 1.1), (2.68, 0))], parede)
    for s in (1, -1):
        p.bloco(0.06, 0.3, 0.26, ESCURO, s * 1.4, 2.08, 0)
        p.bloco(0.08, 0.62, 0.5, ESCURO, s * 1.4, 0.85, 0)
        for y in (0.8, 1.46):
            p.bloco(0.12, 0.06, 0.64, folha, s * 1.42, y, 0)
    porta(p, -0.5, 0.05, 1.12, 0.55, 1.3, folha, MADEIRA)
    p.bloco(0.8, 0.07, 0.3, PEDRAS[2], -0.5, 0, 1.28)
    p.bloco(0.46, 0.56, 0.06, ESCURO, 0.62, 0.85, 1.11)
    for y in (0.78, 1.41):
        p.bloco(0.62, 0.07, 0.12, MADEIRA, 0.62, y, 1.14)
    for s in (1, -1):  # folhas da janela, abertas
        p.bloco(0.24, 0.56, 0.05, folha, 0.62 + s * 0.4, 0.85, 1.17, s * 0.35)
    p.telhado2(1.62, 1.45, 1.45, 0.98, 1.84, TELHAS, FORRO, fiadas=5)
    # Chaminé do fogão a lenha.
    p.bloco(0.34, 1.0, 0.34, mat('#b0604a'), 0.85, 2.1, -0.55)
    p.bloco(0.44, 0.1, 0.44, mat('#8f4a38'), 0.85, 3.1, -0.55)
    # Horta no quintal, do lado da janela, com cerca baixa.
    terra, folhas = mat('#8a6440'), [mat('#5f8a3a'), mat('#78a34a')]
    for i in range(3):
        z = 1.72 + i * 0.4
        p.bloco(1.35, 0.12, 0.28, terra, 0.72, 0, z, 0, 0.04)
        for j in range(4):
            x = 0.22 + j * 0.34
            p.vara((x, 0.08, z), (x, 0.3 + p.r.uniform(0, 0.1), z), 0.11, folhas[(i + j) % 2], 5, 0.02)
    for i in range(6):
        p.bloco(0.06, 0.42, 0.04, TABUAS[1 + i % 4], 0.06 + i * 0.27, 0, 2.76)
    for y in (0.14, 0.3):
        p.bloco(1.42, 0.04, 0.03, MADEIRA, 0.73, y, 2.73)
    p.pronto(x=(-14, -10.6, -7.2)[k])


def estacao():
    p = Peca('estacao', 61)
    tijolo = mat('#c8553d')
    variados = [mat('#b54a35'), mat('#d4674d'), mat('#a8432f')]
    claro, ferro = mat('#efe0c0'), mat('#33403c')
    p.pedras(4.8, 0.4, 2.2, PEDRAS, fileiras=1)
    p.pedras(7, 0.34, 1.5, PEDRAS, 0, 0, 1.55, fileiras=1)
    p.bloco(7.06, 0.08, 1.56, PEDRAS[4], 0, 0.32, 1.55)
    p.bloco(4.6, 2.5, 2.0, tijolo, 0, 0.4)
    # Alguns tijolos de outro tom, um pouco saltados.
    for _ in range(46):
        x, y, s = p.r.uniform(-2.0, 2.0), 0.5 + 0.12 * p.r.randrange(18), p.r.choice((1, -1))
        if y > 2.35 or min(abs(x - c) for c in (-1.5, 0, 1.5)) > 0.58:
            p.bloco(0.26, 0.1, 0.05, p.r.choice(variados), x, y, s * 1.0)
    for _ in range(26):
        p.bloco(0.05, 0.1, 0.26, p.r.choice(variados), p.r.choice((1, -1)) * 2.3, 0.5 + 0.12 * p.r.randrange(17), p.r.uniform(-0.7, 0.7))
    for x in (-2.28, 2.28):  # cantos claros, em dentes
        for z in (-0.98, 0.98):
            for k in range(8):
                l = 0.36 if k % 2 else 0.24
                p.bloco(l, 0.29, l, claro, x, 0.42 + k * 0.3, z)
    p.bloco(4.74, 0.12, 2.14, claro, 0, 2.78)
    # Portas em arco, dos dois lados.
    for x in (-1.5, 0, 1.5):
        for s in (1, -1):
            f = s * 1.02
            p.bloco(0.6, 1.4, 0.06, ESCURO, x, 0.4, f)
            p.bloco(0.28, 1.36, 0.06, VERDE, x - 0.15, 0.42, f + s * 0.03)
            p.casco([(x + 0.3 * math.cos(k * math.pi / 4), 1.8 + 0.22 * math.sin(k * math.pi / 4), f + dz) for k in range(5) for dz in (-0.03, 0.03)], VIDRO)
            for dx in (-0.35, 0.35):
                p.bloco(0.12, 1.42, 0.12, claro, x + dx, 0.4, f + s * 0.02)
            for k in range(4):
                p.casco([(x + e * math.cos(a), 1.8 + (e - 0.07) * math.sin(a), f + dz) for e in (0.29, 0.43) for a in (k * math.pi / 4, (k + 1) * math.pi / 4) for dz in (-0.03, s * 0.08)], claro)
    # Telhado que avança sobre a plataforma, com mãos-francesas e lambrequim.
    p.casco([(x, y, z) for x in (-2.29, 2.29) for y, z in ((2.88, -0.99), (2.88, 0.99), (3.8, 0.2), (3.46, 0.99), (3.04, -0.99))], tijolo)
    p.telhado2(3.3, 2.2, 1.6, 1.05, 2.95, TELHAS_ESTACAO, FORRO, z=0.2, fiadas=7)
    for s in (1, -1):
        p.vara((s * 2.26, 3.2, 0.2), (s * 2.33, 3.2, 0.2), 0.2, claro, 8)
        p.vara((s * 2.33, 3.2, 0.2), (s * 2.35, 3.2, 0.2), 0.14, ESCURO, 8)
    for x in (-2.2, -0.75, 0.75, 2.2):
        p.vara((x, 1.95, 1.02), (x, 2.82, 2.2), 0.045, ferro, 4)
        p.vara((x, 2.84, 1.0), (x, 2.84, 2.3), 0.045, ferro, 4)
        p.vara((x, 2.4, 1.02), (x, 2.84, 1.55), 0.03, ferro, 4)
        p.bloco(0.14, 0.2, 0.1, claro, x, 1.85, 1.04)
    for i in range(22):
        for z in (2.42, -1.42):
            p.casco([(-3.15 + i * 0.3 + dx, y, z + dz) for dx, y in ((-0.14, 2.95), (0.14, 2.95), (-0.14, 2.8), (0.14, 2.8), (0, 2.68)) for dz in (-0.02, 0.02)], claro)
    # Placa, sino e bancos.
    p.bloco(1.1, 0.32, 0.06, claro, 0, 2.36, 1.06)
    p.bloco(0.96, 0.2, 0.03, ferro, 0, 2.42, 1.1)
    sino = mat('#c79a3a')
    p.vara((0.75, 1.7, 1.04), (0.75, 1.7, 1.28), 0.02, ferro, 4)
    p.vara((0.75, 1.46, 1.25), (0.75, 1.66, 1.25), 0.12, sino, 7, 0.05)
    p.bloco(0.6, 0.05, 0.24, MADEIRA_CLARA, -0.75, 0.72, 1.2)
    for dx in (-0.24, 0.24):
        p.bloco(0.05, 0.32, 0.2, ferro, -0.75 + dx, 0.4, 1.2)
    p.pronto()


casa_grande()
senzala()
tulha()
engenho()
colono(0, '#d9a066', '#b57f4c', '#3f6a7a')
colono(1, '#e3bd84', '#c08f58', '#8a3f34')
colono(2, '#d08d5a', '#a96c42', '#4f6f42')
estacao()

destino = os.path.abspath(os.path.join(AQUI, '..', '..', 'brasil', 'fazenda-de-cafe-e-ferrovia', 'modelos'))
os.makedirs(destino, exist_ok=True)
exportar(os.path.join(destino, 'construcoes.glb'))
