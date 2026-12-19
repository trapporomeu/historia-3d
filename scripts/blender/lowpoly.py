"""
Peças de construção em low poly para o Blender (telhas, pedras, tábuas...).

Os pontos são escritos no espaço do Three.js (x para a direita, y para cima,
z para a frente) e convertidos para o do Blender só na hora de criar a malha.
O arquivo sai sem normais: o Three.js então mostra cada face reta, facetada.
"""
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

V = Vector


def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


_materiais = {}


def mat(cor, dois_lados=False):
    """Material liso de uma cor ('#rrggbb'). O mesmo pedido devolve o mesmo material."""
    chave = (cor, dois_lados)
    if chave not in _materiais:
        m = bpy.data.materials.new(cor.strip('#') + ('-2' if dois_lados else ''))
        m.use_nodes = True
        m.use_backface_culling = not dois_lados
        p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        r, g, b = (_linear(int(cor[i:i + 2], 16) / 255) for i in (1, 3, 5))
        p.inputs['Base Color'].default_value = (r, g, b, 1)
        p.inputs['Roughness'].default_value = 0.9
        p.inputs['Metallic'].default_value = 0
        _materiais[chave] = m
    return _materiais[chave]


def para_blender(p):
    return V((p[0], -p[2], p[1]))


class Peca:
    """Um objeto com várias cores, montado aos poucos."""

    def __init__(self, nome, semente=7, origem=(0, 0, 0)):
        self.nome = nome
        self.bm = bmesh.new()
        self.mats = []
        self.r = random.Random(semente)
        self.origem = V(origem)

    def _indice(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _verts(self, pontos):
        return [self.bm.verts.new(para_blender(V(p) - self.origem)) for p in pontos]

    def face(self, pontos, m):
        f = self.bm.faces.new(self._verts(pontos))
        f.material_index = self._indice(m)
        return f

    def casco(self, pontos, m):
        """O menor sólido convexo que contém os pontos."""
        vs = self._verts(pontos)
        i = self._indice(m)
        r = bmesh.ops.convex_hull(self.bm, input=vs)
        for f in r['geom']:
            if isinstance(f, bmesh.types.BMFace):
                f.material_index = i
        sobras = [v for v in vs if v.is_valid and not v.link_faces]
        if sobras:
            bmesh.ops.delete(self.bm, geom=sobras, context='VERTS')

    def bloco(self, l, a, p, m, x=0, y=0, z=0, vira=0, quina=0):
        """Caixa l × a × p, base em y, centro em (x, z). `vira`: giro em pé; `quina`: chanfro."""
        c = para_blender(V((x, y + a / 2, z)) - self.origem)
        t = Matrix.Translation(c) @ Matrix.Rotation(vira, 4, 'Z') @ Matrix.Diagonal((l, p, a, 1))
        r = bmesh.ops.create_cube(self.bm, size=1, matrix=t)
        i = self._indice(m)
        fs = {f for v in r['verts'] for f in v.link_faces}
        if quina:
            es = list({e for v in r['verts'] for e in v.link_edges})
            b = bmesh.ops.bevel(self.bm, geom=es, offset=quina, segments=1, affect='EDGES')
            fs = {f for v in b['verts'] for f in v.link_faces}  # o chanfro refaz todas as faces da caixa
        for f in fs:
            f.material_index = i

    def vara(self, a, b, r, m, lados=5, r2=None):
        """Pau roliço (poucos lados) de a até b."""
        a, b = (para_blender(V(p) - self.origem) for p in (a, b))
        d = b - a
        t = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        c = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=lados, radius1=r, radius2=r if r2 is None else r2, depth=d.length, matrix=t)
        i = self._indice(m)
        for f in {f for v in c['verts'] for f in v.link_faces}:
            f.material_index = i

    # ---------- Telhados ----------

    def agua(self, p0, p1, q1, q0, mats, fiadas=6, onda=0.17, alto=0.055):
        """
        Uma água de telhado: beirada p0→p1, alto q0→q1 (podem ser o mesmo ponto).
        Telhas em fiadas que se sobrepõem, com a canaleta descendo a água.
        """
        p0, p1, q0, q1 = map(V, (p0, p1, q0, q1))
        comp = (p1 - p0).length
        eixo = (p1 - p0) / comp
        n = eixo.cross((q0 + q1) / 2 - p0).normalized()
        if n.y < 0:
            n = -n
        meias = max(2, round(comp / onda))
        meias += meias % 2

        def linha(t):
            a, b = p0.lerp(q0, t), p1.lerp(q1, t)
            return a, (a - p0).dot(eixo), (b - p0).dot(eixo)

        def em(l, s, j, sobe):
            a, e, d = l
            return a + eixo * (min(max(s, e), d) - e) + n * (sobe + (alto if j % 2 else 0))

        for k in range(fiadas):
            baixo, cima = linha(k / fiadas), linha(min(1, (k + 1.12) / fiadas))
            cor = mats[0]
            for i in range(meias):
                u, w = comp * i / meias, comp * (i + 1) / meias
                if i % 2 == 0:
                    cor = self.r.choice(mats)
                if w <= baixo[1] + 1e-4 or u >= baixo[2] - 1e-4:
                    continue
                quatro = [em(baixo, u, i, 0.05), em(baixo, w, i + 1, 0.05), em(cima, w, i + 1, 0), em(cima, u, i, 0)]
                # Perto do espigão a telha vira triângulo.
                pontos = []
                for p in quatro:
                    if all((p - q).length > 2e-3 for q in pontos):
                        pontos.append(p)
                if len(pontos) >= 3:
                    self.face(pontos, cor)

    def cumeeira(self, a, b, mats, r=0.09, passo=0.42):
        a, b = V(a), V(b)
        n = max(1, round((b - a).length / passo))
        for i in range(n):
            self.vara(a.lerp(b, i / n), a.lerp(b, (i + 1.08) / n), r * 1.12, self.r.choice(mats), 6, r * 0.9)

    def telhado4(self, a, b, h, y, telhas, forro, z=0, fiadas=6, onda=0.17):
        """Quatro águas sobre a base 2a × 2b (x por z), cumeeira ao longo de x."""
        r = max(a - b, 0)
        fe, fd, te, td = (V(q) for q in ((-a, y, z + b), (a, y, z + b), (-a, y, z - b), (a, y, z - b)))
        re, rd = V((-r, y + h, z)), V((r, y + h, z))
        g = V((0, 0.1, 0))
        self.casco([fe, fd, te, td, re, rd] + [q - g for q in (fe, fd, te, td)], forro)
        self.agua(fe, fd, rd, re, telhas, fiadas, onda)
        self.agua(td, te, re, rd, telhas, fiadas, onda)
        self.agua(fd, td, rd, rd, telhas, fiadas, onda)
        self.agua(te, fe, re, re, telhas, fiadas, onda)
        s = V((0, 0.05, 0))
        for p, q in ((fe, re), (fd, rd), (te, re), (td, rd)):
            self.cumeeira(p + s, q + s, telhas, 0.08)
        if r > 0.05:
            self.cumeeira(re + s, rd + s, telhas, 0.1)

    def telhado2(self, a, frente, tras, h, y, telhas, forro, z=0, fiadas=5, onda=0.17):
        """Duas águas: cumeeira ao longo de x em z; beiradas em z + frente e z - tras."""
        fe, fd, te, td = (V(q) for q in ((-a, y, z + frente), (a, y, z + frente), (-a, y, z - tras), (a, y, z - tras)))
        re, rd = V((-a, y + h, z)), V((a, y + h, z))
        g = V((0, 0.09, 0))
        for q in ((fe, fd, rd, re), (te, td, rd, re)):
            self.casco([*q, *(p - g for p in q)], forro)
        self.agua(fe, fd, rd, re, telhas, fiadas, onda)
        self.agua(td, te, re, rd, telhas, fiadas, onda)
        s = V((0, 0.05, 0))
        self.cumeeira(re + s, rd + s, telhas, 0.1)

    # ---------- Paredes ----------

    def _em_volta(self, l, p, larg):
        """Divide o contorno l × p em pedaços de largura variada: (lado, sinal, meio, largura)."""
        for lado in range(4):
            comp = l if lado < 2 else p
            u = -comp / 2
            while u < comp / 2 - 0.02:
                w = min(self.r.uniform(*larg), comp / 2 - u)
                if comp / 2 - u - w < larg[0] * 0.6:
                    w = comp / 2 - u
                yield lado, 1 if lado % 2 == 0 else -1, u + w / 2, w
                u += w

    def _placa(self, l, p, lado, s, meio, w, alt, grossa, sai, cor, x, y, z):
        if lado < 2:
            self.bloco(w, alt, grossa, cor, x + meio, y, z + s * (p / 2 - grossa / 2 + sai))
        else:
            self.bloco(grossa, alt, w, cor, x + s * (l / 2 - grossa / 2 + sai), y, z + meio)

    def pedras(self, l, a, p, cinzas, x=0, y=0, z=0, fileiras=2, larg=(0.35, 0.75)):
        """Base de pedra: um miolo escuro com pedras de tamanhos diferentes em volta."""
        self.bloco(l - 0.08, a, p - 0.08, cinzas[0], x, y, z)
        alt = a / fileiras
        for k in range(fileiras):
            for lado, s, meio, w in self._em_volta(l, p, larg):
                self._placa(l, p, lado, s, meio, w - 0.03, alt - 0.03, 0.12, self.r.uniform(0.01, 0.05), self.r.choice(cinzas[1:]), x, y + k * alt + 0.015, z)

    def tabuas(self, l, a, p, marrons, x=0, y=0, z=0, larg=(0.2, 0.34)):
        """Parede de tábuas em pé em volta de uma caixa l × a × p."""
        self.bloco(l - 0.06, a, p - 0.06, marrons[0], x, y, z)
        for lado, s, meio, w in self._em_volta(l, p, larg):
            self._placa(l, p, lado, s, meio, w - 0.02, a, 0.06, self.r.uniform(0, 0.025), self.r.choice(marrons[1:]), x, y, z)

    def pronto(self, pai=None, x=0):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.0004)
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        malha = bpy.data.meshes.new(self.nome)
        self.bm.to_mesh(malha)
        print(f'PECA {self.nome}: {len(self.bm.faces)} triangulos, {len(self.mats)} cores')
        self.bm.free()
        for m in self.mats:
            malha.materials.append(m)
        o = bpy.data.objects.new(self.nome, malha)
        o.location = para_blender(self.origem + V((x, 0, 0)))
        bpy.context.scene.collection.objects.link(o)
        if pai:
            o.parent = pai
        return o


def exportar(caminho):
    bpy.ops.export_scene.gltf(filepath=caminho, export_format='GLB', export_normals=False, export_texcoords=False, export_animations=False, export_yup=True)
