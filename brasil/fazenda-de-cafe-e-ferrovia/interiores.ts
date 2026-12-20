/**
 * Os interiores para andar em primeira pessoa: casa-grande, um quarto da
 * senzala e uma casa de colono. Aqui a escala é real (1 unidade = 1 metro).
 * Cada interior fica longe da maquete e só aparece quando se entra nele.
 *
 * Arrumação dos cômodos conferida em Carrilho (Anais do Museu Paulista, 2006):
 * salas na frente, alcovas no meio, sala de jantar no fundo e cozinha no
 * puxado; móveis do inventário da Fazenda Resgate (Bananal, 1878). Senzala:
 * quartos de uns 5 m de lado com varanda corrida (manuais do século 19, citados
 * por Carrilho) e chão de terra batida com fogueiras (arqueologia da Fazenda do
 * Pinhal, Jornal da USP). Casa de colono: sala, cozinha e quartos, sem forro
 * (Costa e Bortolucci, USP).
 */
import * as THREE from 'three';
import type { Lugar, Passagem } from './primeira-pessoa';
import { parte, type Casa } from './partes';
import {
  ALGODAO,
  PELE_NEGRA,
  acima,
  boneco,
  colona,
  damaDeVestido,
  fazendeiro as criarFazendeiro,
  filhoDeColono,
  homemEscravizado,
  mexendo,
  mulherEscravizada,
  naFrente,
  trabalhadorLivre,
  type Boneco,
} from './gente';
import { marcarDescanso, marcarFogo, marcarPegavel } from './descanso';
import { movel, pecaDe } from './moveis';

export const OLHOS = 1.6;

export interface PecaPronta {
  id: string;
  objeto: THREE.Object3D;
  ancora: THREE.Vector3;
}

export interface Interior {
  casa: Casa;
  grupo: THREE.Group;
  escravidao: THREE.Group;
  colonos: THREE.Group;
  pecas: PecaPronta[];
  /** Dá para estar (de pé) neste ponto do mundo? */
  livre(x: number, z: number): boolean;
  /** Pisou do lado de fora, no vão de uma porta que dá para a rua. */
  saiu(x: number, z: number): boolean;
  /** Pisos: tocar neles faz andar até lá. */
  chaos: THREE.Object3D[];
  /** Paredes: escondem os botões do outro lado e barram o toque. */
  paredes: THREE.Object3D[];
  /** Onde se começa e para onde se olha (no mundo). */
  inicio: { x: number; z: number; olharX: number; olharZ: number };
  animar(t: number, mover: boolean): void;
  /** Escadas para outro andar (o porão da tulha). */
  passagens?: Passagem[];
}

// ---------- Materiais e texturas ----------

export const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, ...extra });

export function textura(l: number, a: number, desenhar: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = l;
  canvas.height = a;
  desenhar(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function sorteio(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const r = sorteio(1878);

/** Tábuas de assoalho: cada repetição da textura mede 1,2 m. */
export const ASSOALHO = textura(256, 256, (c) => {
  for (let i = 0; i < 8; i++) {
    const v = 0.85 + r() * 0.3;
    c.fillStyle = `rgb(${Math.round(150 * v)},${Math.round(100 * v)},${Math.round(62 * v)})`;
    c.fillRect(0, i * 32, 256, 32);
    c.fillStyle = 'rgba(40,24,12,0.55)';
    c.fillRect(0, i * 32, 256, 2);
    c.fillRect(((i * 97) % 256) | 0, i * 32, 2, 32);
    c.strokeStyle = 'rgba(70,40,20,0.18)';
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      const y = i * 32 + 6 + r() * 20;
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + 3, 170, y - 3, 256, y + r() * 4);
      c.stroke();
    }
  }
});

export const TIJOLO = textura(256, 256, (c) => {
  c.fillStyle = '#7a5a48';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 4; j++) {
      const v = 0.85 + r() * 0.3;
      c.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(92 * v)},${Math.round(64 * v)})`;
      const desloca = i % 2 ? 32 : 0;
      c.fillRect(j * 64 + desloca + 2, i * 16 + 2, 60, 12);
      if (desloca) c.fillRect(-32 + 2, i * 16 + 2, 60, 12);
    }
});

/** Alvenaria de pedra (o alicerce do porão): pedras irregulares em fiadas, com argamassa. Emenda nas bordas. */
export const PEDRA = textura(256, 256, (c) => {
  c.fillStyle = '#8a8478';
  c.fillRect(0, 0, 256, 256);
  const fiadas = [0, 46, 84, 130, 170, 214, 256];
  for (let f = 0; f < fiadas.length - 1; f++) {
    const y0 = fiadas[f] + 3;
    const y1 = fiadas[f + 1] - 3;
    let x = -r() * 60;
    while (x < 256) {
      const l = 38 + r() * 56;
      const v = 0.8 + r() * 0.35;
      const tom = r() < 0.3 ? [150, 138, 118] : [138, 136, 130];
      c.fillStyle = `rgb(${Math.round(tom[0] * v)},${Math.round(tom[1] * v)},${Math.round(tom[2] * v)})`;
      // Um polígono torto em vez de um retângulo, para parecer pedra.
      const pontos = [
        [x + 3 + r() * 6, y0 + r() * 4],
        [x + l - 3 - r() * 6, y0 + r() * 4],
        [x + l - r() * 4, (y0 + y1) / 2],
        [x + l - 3 - r() * 6, y1 - r() * 4],
        [x + 3 + r() * 6, y1 - r() * 4],
        [x + r() * 4, (y0 + y1) / 2],
      ];
      for (const d of [0, 256, -256]) {
        c.beginPath();
        pontos.forEach(([px, py], i) => (i ? c.lineTo(px + d, py) : c.moveTo(px + d, py)));
        c.closePath();
        c.fill();
      }
      x += l;
    }
  }
});

export const TERRA = textura(256, 256, (c) => {
  c.fillStyle = '#8a6a4a';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const v = r();
    c.fillStyle = v < 0.5 ? 'rgba(60,40,25,0.25)' : 'rgba(170,135,95,0.25)';
    c.beginPath();
    c.arc(r() * 256, r() * 256, 1 + r() * 4, 0, Math.PI * 2);
    c.fill();
  }
});

/** Telhas de barro vistas por baixo, com as ripas. Cada repetição: 1 m. */
export const TELHAS = textura(256, 256, (c) => {
  c.fillStyle = '#7a3e26';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const g = c.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
    g.addColorStop(0, '#8a4a2e');
    g.addColorStop(0.5, '#b5653e');
    g.addColorStop(1, '#7a3e26');
    c.fillStyle = g;
    c.fillRect(i * 32 + 2, 0, 28, 256);
  }
  c.fillStyle = '#5a3a22';
  for (let j = 0; j < 4; j++) c.fillRect(0, j * 64, 256, 7);
});

/** Papel de parede com listras e florzinhas, para a sala de visitas. Cada repetição: 0,8 m. */
const PAPEL = textura(256, 256, (c) => {
  c.fillStyle = '#b8574a';
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#c96a5a';
  for (let i = 0; i < 4; i++) c.fillRect(i * 64 + 24, 0, 16, 256);
  c.fillStyle = '#e8c98a';
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = i * 64 + (j % 2 ? 0 : 32);
      const y = j * 64 + 32;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.ellipse(x + Math.cos((k * Math.PI) / 2) * 6, y + Math.sin((k * Math.PI) / 2) * 6, 5, 3, (k * Math.PI) / 2, 0, Math.PI * 2);
        c.fill();
      }
    }
});

/** Pintura à mão na parede: barra com um friso de folhas, para a sala de jantar. */
const PINTURA = textura(256, 256, (c) => {
  c.fillStyle = '#e9dcbc';
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#6a8a5a';
  c.fillStyle = '#7a9a62';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 40);
  for (let x = 0; x <= 256; x += 8) c.lineTo(x, 40 + Math.sin((x / 256) * Math.PI * 4) * 10);
  c.stroke();
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.ellipse(i * 32 + 16, 40 + Math.sin(((i * 32 + 16) / 256) * Math.PI * 4) * 10 - 9, 7, 3.5, -0.6, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#b5874a';
  c.fillRect(0, 70, 256, 4);
});

/** Repete a textura conforme o tamanho real de cada face da caixa. */
export function caixaComTextura(l: number, a: number, p: number, escala: number): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(l, a, p);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const dims: [number, number][] = [
    [p, a],
    [p, a],
    [l, p],
    [l, p],
    [l, a],
    [l, a],
  ];
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / escala, (uv.getY(i) * dims[f][1]) / escala);
    }
  return g;
}

/**
 * Plano deitado (no chão ou no teto) de x0..x1 por z0..z1, com um buraco retangular
 * (um alçapão). Já vem na posição; `paraBaixo` vira a face para baixo (o lado de
 * baixo do assoalho, visto do porão). A textura repete a cada `escala` m.
 */
export function planoComBuraco(x0: number, x1: number, z0: number, z1: number, b: Ret, escala = 1, paraBaixo = false): THREE.BufferGeometry {
  // No plano XY: y = -z (deitado para cima) ou y = z (para baixo), para a face ficar do lado certo.
  const s = paraBaixo ? 1 : -1;
  const forma = new THREE.Shape([
    new THREE.Vector2(x0, s * z0),
    new THREE.Vector2(x1, s * z0),
    new THREE.Vector2(x1, s * z1),
    new THREE.Vector2(x0, s * z1),
  ]);
  forma.holes.push(
    new THREE.Path([
      new THREE.Vector2(b.x0, s * b.z0),
      new THREE.Vector2(b.x0, s * b.z1),
      new THREE.Vector2(b.x1, s * b.z1),
      new THREE.Vector2(b.x1, s * b.z0),
    ]),
  );
  const g = new THREE.ShapeGeometry(forma);
  g.rotateX(paraBaixo ? Math.PI / 2 : -Math.PI / 2);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / escala, -pos.getZ(i) / escala);
  return g;
}

export function planoComTextura(l: number, p: number, escala: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(l, p);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * l) / escala, (uv.getY(i) * p) / escala);
  return g;
}

// ---------- A "obra": paredes, pisos, áreas onde se anda ----------

type Lado = 'n' | 's' | 'l' | 'o'; // n = frente (+z), s = fundos (-z), l = leste (+x), o = oeste (-x)

export interface Revestimento {
  mat: THREE.Material;
  /** Tamanho (m) de cada repetição da textura, se houver. */
  escala?: number;
}

interface Comodo {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  altura: number;
  parede: Revestimento;
  /** Barra pintada na parte de baixo da parede. */
  barra?: THREE.Material;
  piso: Revestimento;
  teto?: Revestimento;
  portas?: { lado: Lado; centro: number; largura: number }[];
  janelas?: { lado: Lado; centro: number; alta?: boolean }[];
  /** Porta fechada (só a folha de madeira, não se passa). */
  fechadas?: { lado: Lado; centro: number }[];
  /** Vão no piso (um alçapão), nas mesmas medidas do cômodo. */
  buraco?: Ret;
}

export interface Ret {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const ESPESSURA = 0.12;
const MARGEM = 0.3;
const ALTURA_PORTA = 2.3;

export class Obra {
  grupo = new THREE.Group();
  chaos: THREE.Object3D[] = [];
  paredes: THREE.Object3D[] = [];
  areas: Ret[] = [];
  obstaculos: Ret[] = [];
  /** Tudo o que é "dentro" (cômodos e chãos soltos); um vão de porta fora disso é saída. */
  dentros: Ret[] = [];

  constructor(public ox: number, public oz: number) {
    this.grupo.position.set(ox, 0, oz);
  }

  /** Põe o objeto em (x, y, z); vira só se for dado (senão fica como veio, por exemplo de virar()). */
  add<T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, vira?: number): T {
    o.position.set(x, y, z);
    if (vira !== undefined) o.rotation.y = vira;
    this.grupo.add(o);
    return o;
  }

  caixa(l: number, a: number, p: number, m: THREE.Material, x: number, y: number, z: number, escala?: number): THREE.Mesh {
    const me = new THREE.Mesh(escala ? caixaComTextura(l, a, p, escala) : new THREE.BoxGeometry(l, a, p), m);
    me.position.set(x, y + a / 2, z);
    this.grupo.add(me);
    return me;
  }

  /** Lugar onde não se pode pisar (móvel), já com folga para o corpo. */
  obstaculo(x: number, z: number, l: number, p: number): void {
    this.obstaculos.push({ x0: x - l / 2 - 0.22, x1: x + l / 2 + 0.22, z0: z - p / 2 - 0.22, z1: z + p / 2 + 0.22 });
  }

  livre(x: number, z: number): boolean {
    const lx = x - this.ox;
    const lz = z - this.oz;
    const dentro = (q: Ret): boolean => lx >= q.x0 && lx <= q.x1 && lz >= q.z0 && lz <= q.z1;
    return this.areas.some(dentro) && !this.obstaculos.some(dentro);
  }

  saiu(x: number, z: number): boolean {
    const lx = x - this.ox;
    const lz = z - this.oz;
    return !this.dentros.some((q) => lx >= q.x0 && lx <= q.x1 && lz >= q.z0 && lz <= q.z1);
  }

  comodo(c: Comodo): void {
    const { x0, x1, z0, z1, altura } = c;
    const l = x1 - x0;
    const p = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    // Piso (com o vão do alçapão, se houver)
    let piso: THREE.Mesh;
    if (c.buraco) {
      piso = new THREE.Mesh(planoComBuraco(x0, x1, z0, z1, c.buraco, c.piso.escala ?? Math.max(l, p)), c.piso.mat);
      piso.position.y = 0.002;
    } else {
      piso = new THREE.Mesh(c.piso.escala ? planoComTextura(l, p, c.piso.escala) : new THREE.PlaneGeometry(l, p), c.piso.mat);
      piso.rotation.x = -Math.PI / 2;
      piso.position.set(cx, 0.002, cz);
    }
    piso.userData.chao = true;
    this.grupo.add(piso);
    this.chaos.push(piso);
    if (c.teto) {
      const teto = new THREE.Mesh(c.teto.escala ? planoComTextura(l, p, c.teto.escala) : new THREE.PlaneGeometry(l, p), c.teto.mat);
      teto.rotation.x = Math.PI / 2;
      teto.position.set(cx, altura, cz);
      this.grupo.add(teto);
    }
    this.areas.push({ x0: x0 + MARGEM, x1: x1 - MARGEM, z0: z0 + MARGEM, z1: z1 - MARGEM });
    this.dentros.push({ x0, x1, z0, z1 });

    // Paredes: cada uma por dentro do cômodo, com os vãos das portas.
    const lados: { lado: Lado; de: number; ate: number }[] = [
      { lado: 'n', de: x0, ate: x1 },
      { lado: 's', de: x0, ate: x1 },
      { lado: 'l', de: z0, ate: z1 },
      { lado: 'o', de: z0, ate: z1 },
    ];
    for (const { lado, de, ate } of lados) {
      const portas = (c.portas ?? []).filter((d) => d.lado === lado).sort((a, b) => a.centro - b.centro);
      // Trechos inteiros entre as portas.
      const trechos: [number, number][] = [];
      let ini = de;
      for (const d of portas) {
        trechos.push([ini, d.centro - d.largura / 2]);
        ini = d.centro + d.largura / 2;
      }
      trechos.push([ini, ate]);
      const parede = (a: number, b: number, y0: number, alt: number): void => {
        if (b - a < 0.01 || alt <= 0) return;
        const meio = (a + b) / 2;
        const comp = b - a;
        const horizontal = lado === 'n' || lado === 's';
        const fixo = lado === 'n' ? z1 - ESPESSURA / 2 : lado === 's' ? z0 + ESPESSURA / 2 : lado === 'l' ? x1 - ESPESSURA / 2 : x0 + ESPESSURA / 2;
        const esc = c.parede.escala;
        const m = horizontal
          ? this.caixa(comp, alt, ESPESSURA, c.parede.mat, meio, y0, fixo, esc)
          : this.caixa(ESPESSURA, alt, comp, c.parede.mat, fixo, y0, meio, esc);
        this.paredes.push(m);
        if (c.barra && y0 === 0) {
          const dentro = lado === 'n' || lado === 'l' ? -1 : 1;
          // Nos cantos, para na parede vizinha (senão a ponta aparece do lado de fora).
          const ai = a === de ? a + ESPESSURA : a;
          const bf = b === ate ? b - ESPESSURA : b;
          const b2 = horizontal
            ? this.caixa(bf - ai, 0.9, 0.01, c.barra, (ai + bf) / 2, 0, fixo + dentro * (ESPESSURA / 2 + 0.006))
            : this.caixa(0.01, 0.9, bf - ai, c.barra, fixo + dentro * (ESPESSURA / 2 + 0.006), 0, (ai + bf) / 2);
          this.paredes.push(b2);
        }
      };
      for (const [a, b] of trechos) parede(a, b, 0, altura);
      for (const d of portas) {
        parede(d.centro - d.largura / 2, d.centro + d.largura / 2, ALTURA_PORTA, altura - ALTURA_PORTA);
        // Vão: área por onde se passa de um cômodo ao outro.
        const meia = d.largura / 2 - 0.22;
        if (lado === 'n' || lado === 's') {
          const z = lado === 'n' ? z1 : z0;
          this.areas.push({ x0: d.centro - meia, x1: d.centro + meia, z0: z - 0.55, z1: z + 0.55 });
        } else {
          const x = lado === 'l' ? x1 : x0;
          this.areas.push({ x0: x - 0.55, x1: x + 0.55, z0: d.centro - meia, z1: d.centro + meia });
        }
      }
    }
    for (const j of c.janelas ?? []) this.janela(c, j.lado, j.centro, j.alta);
    for (const f of c.fechadas ?? []) this.portaFechada(c, f.lado, f.centro);
  }

  /** Posição e giro de algo encostado na parede, virado para dentro do cômodo. */
  private naParede(c: Comodo, lado: Lado, centro: number, afasta: number): { x: number; z: number; vira: number } {
    if (lado === 'n') return { x: centro, z: c.z1 - ESPESSURA - afasta, vira: Math.PI };
    if (lado === 's') return { x: centro, z: c.z0 + ESPESSURA + afasta, vira: 0 };
    if (lado === 'l') return { x: c.x1 - ESPESSURA - afasta, z: centro, vira: -Math.PI / 2 };
    return { x: c.x0 + ESPESSURA + afasta, z: centro, vira: Math.PI / 2 };
  }

  /** Janela de guilhotina com as folhas abertas ou (alta) janelinha com grade de madeira. */
  janela(c: Comodo, lado: Lado, centro: number, alta = false): void {
    const pos = this.naParede(c, lado, centro, 0.005);
    this.add(movel(alta ? 'janela-alta-grade' : 'janela-guilhotina'), pos.x, 0, pos.z, pos.vira);
  }

  portaFechada(c: Comodo, lado: Lado, centro: number): void {
    const pos = this.naParede(c, lado, centro, 0.01);
    this.add(movel('porta-almofadada'), pos.x, 0, pos.z, pos.vira);
  }

  /** Piso solto (fora de um cômodo), onde dá para andar. */
  chao(x0: number, x1: number, z0: number, z1: number, rev: Revestimento, y = 0): void {
    const l = x1 - x0;
    const p = z1 - z0;
    const piso = new THREE.Mesh(rev.escala ? planoComTextura(l, p, rev.escala) : new THREE.PlaneGeometry(l, p), rev.mat);
    piso.rotation.x = -Math.PI / 2;
    piso.position.set((x0 + x1) / 2, y + 0.002, (z0 + z1) / 2);
    piso.userData.chao = true;
    this.grupo.add(piso);
    this.chaos.push(piso);
    this.areas.push({ x0: x0 + MARGEM, x1: x1 - MARGEM, z0: z0 + MARGEM, z1: z1 - MARGEM });
    this.dentros.push({ x0, x1, z0, z1 });
  }

  /** Chão de fora, só para ver pelas portas e janelas (não se anda nele); `vao`: onde ele não passa (em cima de um porão). */
  fora(cor: string, y = -0.01, x0 = -60, x1 = 60, z0 = -60, z1 = 60, vao?: Ret): void {
    let m: THREE.Mesh;
    if (vao) {
      m = new THREE.Mesh(planoComBuraco(x0, x1, z0, z1, vao), mat(cor));
      m.position.y = y;
    } else {
      m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(cor));
      m.rotation.x = -Math.PI / 2;
      m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    }
    this.grupo.add(m);
  }

  /** Botão de um cômodo: um grupo vazio (sem nada para tocar no 3D) com o rótulo no meio. */
  rotulo(x: number, z: number, y = 2.5): THREE.Group {
    return this.add(new THREE.Group(), x, y, z);
  }
}

// ---------- Móveis e objetos ----------

/** Cadeira de palhinha virada para +z; livre = dá para sentar nela (ninguém sentado). */
export function cadeira(braco = false, livre = true): THREE.Object3D {
  const g = movel(braco ? 'cadeira-palhinha-braco' : 'cadeira-palhinha');
  if (livre) marcarDescanso(g, 'sentar', 'na cadeira', [0, 0.485, 0.02], [0, 0, 1]);
  return g;
}

/** Mesa de tábuas (no modelo, 1,40 × 0,80 m), no tamanho pedido; o tampo fica a 0,81 m. */
export function mesa(l = 1.4, p = 0.8): THREE.Group {
  const g = new THREE.Group();
  const m = movel('mesa-rustica');
  m.scale.set(l / 1.4, 1, p / 0.8);
  g.add(m);
  return g;
}

/** Cama com a cabeceira em -z, no tamanho pedido. Dá para deitar: a cabeça no travesseiro, os pés para +z. */
function cama(l: number, p: number, colcha: string, dossel = false): THREE.Group {
  const g = new THREE.Group();
  const [nome, lm, pm] = dossel ? (['cama-dossel', 1.6, 2.0] as const) : l > 1.3 ? (['cama-antiga-casal', 1.5, 1.9] as const) : (['cama-antiga', 1.0, 1.9] as const);
  const m = movel(nome, { colcha });
  m.scale.set(l / lm, 1, p / pm);
  g.add(m);
  return marcarDescanso(g, 'deitar', 'na cama', [0, 0.63, -p / 2 + 0.35], [0, 0, 1]);
}

/** Lustre de velas: a origem é o gancho, no teto. */
export function lustre(): { grupo: THREE.Object3D; chamas: THREE.Object3D[] } {
  const grupo = movel('lustre-de-velas');
  return { grupo, chamas: [0, 1, 2, 3, 4, 5].map((i) => pecaDe(grupo, `chama${i}`)) };
}

/** Fogueira no chão: pedras em volta, lenha e chamas que tremem, com uma luz laranja. */
export function fogueiraDePedras(): { grupo: THREE.Group; chamas: THREE.Object3D[]; luz: THREE.PointLight } {
  const grupo = new THREE.Group();
  const m = movel('fogueira');
  const chamas = [0, 1, 2].map((i) => marcarFogo(pecaDe(m, `chama${i}`), 0.35));
  const luz = new THREE.PointLight('#ff9a4a', 2.5, 6, 1.6);
  luz.position.y = 0.5;
  grupo.add(m, luz);
  return { grupo, chamas, luz };
}

/** Pote de barro com tampa de madeira. */
export function pote(s = 1): THREE.Object3D {
  const g = movel('pote-barro');
  g.scale.setScalar(s);
  return g;
}

/** Vira o objeto (que olha para +z) para a direção (dx, dz). */
export const virar = <T extends THREE.Object3D>(o: T, dx: number, dz: number): T => {
  o.rotation.y = Math.atan2(dx, dz);
  return o;
};

// ---------- Porão com alçapão (tulha, casa-grande) ----------

/** O vão de 90 cm de um alçapão com centro em (ax, az), nas medidas da obra. */
export const vaoDoAlcapao = (ax: number, az: number): Ret => ({ x0: ax - 0.45, x1: ax + 0.45, z0: az - 0.45, z1: az + 0.45 });

export interface OpcoesPorao {
  /** Onde fica o porão (embaixo de que cômodos), nas medidas da obra. */
  area: Ret;
  /** Centro do alçapão; quem desce vem do lado +z, de frente para -z. */
  ax: number;
  az: number;
  /** Do chão de terra até o assoalho. */
  altura: number;
  /** Esteios (pilares) no meio do porão. */
  esteios: [number, number][];
  /** Paredes (o alicerce) de dentro do porão. */
  parede: THREE.Material;
  madeira: THREE.Material;
  /** Rótulo do botão de subir ("Subir para a tulha"). */
  subir: string;
  /** O lugar de cima (o interior), para onde se volta. */
  cima: () => Lugar;
}

/**
 * Monta, na obra `o` (centro do mundo em ox, oz), o alçapão aberto e o porão embaixo:
 * chão de terra, alicerce, esteios, barrotes, o lado de baixo do assoalho, respiros e a
 * escada de mão. O piso do cômodo de cima precisa do vão (`buraco: vaoDoAlcapao(ax, az)`)
 * e o chão de fora não pode passar por baixo (`fora(..., area)`).
 * Devolve o alçapão (para a ficha), a passagem de descer e a obra de baixo.
 */
export function porao(o: Obra, ox: number, oz: number, op: OpcoesPorao): { alcapao: THREE.Group; descer: Passagem; baixo: Obra } {
  const { area, ax: AX, az: AZ, altura: HP, madeira } = op;
  const vao = vaoDoAlcapao(AX, AZ);

  // Alçapão aberto: a tampa de tábuas em pé, presa na beirada, e a moldura.
  const alcapao = new THREE.Group();
  const tampa = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.9), madeira);
  tampa.position.set(-0.47, 0.45, 0);
  tampa.rotation.z = 0.12;
  tampa.userData.semPiso = true; // uma tábua fina em pé: não dá para ficar em cima
  alcapao.add(tampa);
  for (const [l, p, x, z] of [
    [0.98, 0.05, 0, -0.47],
    [0.98, 0.05, 0, 0.47],
    [0.05, 0.9, -0.47, 0],
    [0.05, 0.9, 0.47, 0],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(l, 0.2, p), madeira);
    b.position.set(x, -0.1, z);
    alcapao.add(b);
  }
  o.add(alcapao, AX, 0, AZ);
  o.obstaculo(AX, AZ - 0.1, 0.9, 1.1);

  // O porão: uma segunda obra, no mesmo lugar, mais embaixo.
  const baixo = new Obra(ox, oz);
  baixo.grupo.position.set(0, -HP, 0);
  o.grupo.add(baixo.grupo);
  const { x0, x1, z0, z1 } = area;
  baixo.comodo({
    x0, x1, z0, z1, altura: HP,
    parede: { mat: op.parede, escala: 1.4 },
    piso: { mat: mat('#ffffff', { map: TERRA, color: '#8a7860' }), escala: 1.6 },
  });
  // O lado de baixo do assoalho, com o mesmo vão, e os barrotes que o seguram.
  const forro = new THREE.Mesh(planoComBuraco(x0, x1, z0, z1, vao, 1.2, true), mat('#ffffff', { map: ASSOALHO, color: '#9a8a78' }));
  forro.position.y = HP - 0.03;
  baixo.grupo.add(forro);
  const viga = mat('#4e3826');
  const estrutura = new THREE.Group();
  for (let x = x0 + 0.4; x <= x1 - 0.39; x += 0.6) {
    const noVao = x > vao.x0 - 0.06 && x < vao.x1 + 0.06;
    const trechos: [number, number][] = noVao ? [[z0, vao.z0], [vao.z1, z1]] : [[z0, z1]];
    for (const [a, b] of trechos) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, b - a), viga);
      m.position.set(x, HP - 0.11, (a + b) / 2);
      estrutura.add(m);
    }
  }
  for (const [x, z] of op.esteios) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.18, HP - 0.2, 0.18), viga);
    e.position.set(x, (HP - 0.2) / 2, z);
    const sapata = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), op.parede);
    sapata.position.set(x, 0.06, z);
    estrutura.add(e, sapata);
    baixo.obstaculo(x, z, 0.18, 0.18);
  }
  baixo.grupo.add(estrutura);
  // Respiros: aberturas no alto das paredes, por onde o ar corre e entra um pouco de luz.
  const claro = new THREE.MeshBasicMaterial({ color: '#f2ecd8' });
  const respiros = new THREE.Group();
  const respiro = (x: number, z: number, vira: number): void => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.22), claro);
    m.position.set(x, HP - 0.45, z);
    m.rotation.y = vira;
    respiros.add(m);
  };
  const dentro = ESPESSURA + 0.004;
  const ao = (a: number, b: number): number[] => {
    const n = Math.max(1, Math.round((b - a) / 2.7));
    return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
  };
  for (const x of ao(x0, x1)) {
    respiro(x, z0 + dentro, 0);
    respiro(x, z1 - dentro, Math.PI);
  }
  for (const z of ao(z0, z1)) {
    respiro(x0 + dentro, z, Math.PI / 2);
    respiro(x1 - dentro, z, -Math.PI / 2);
  }
  baixo.grupo.add(respiros);
  const luz = new THREE.PointLight('#ffe9c4', 1.4, 9, 1.6);
  luz.position.set(AX, HP - 0.3, AZ);
  baixo.grupo.add(luz);
  if (x1 - x0 > 9) {
    const luz2 = new THREE.PointLight('#ffe9c4', 1.0, 9, 1.6);
    luz2.position.set((x0 + x1) / 2 - (AX > (x0 + x1) / 2 ? 2.5 : -2.5), HP - 0.4, (z0 + z1) / 2);
    baixo.grupo.add(luz2);
  }

  // A escada de mão, encostada na beirada do fundo do vão e inclinada para quem vem de +z:
  // a ponta de cima passa uns 55 cm do assoalho, para segurar ao subir.
  const ESC_TOPO = AZ - 0.4;
  const ESC_PE = AZ + 0.3;
  const escada = new THREE.Group();
  const comp = Math.hypot(HP + 0.55, ESC_PE - ESC_TOPO);
  const inclina = Math.atan2(ESC_PE - ESC_TOPO, HP + 0.55); // positivo: o alto da escada vai para -z
  for (const lado of [-0.22, 0.22]) {
    const trilho = new THREE.Mesh(new THREE.BoxGeometry(0.06, comp, 0.07), madeira);
    trilho.position.set(lado, comp / 2, 0);
    escada.add(trilho);
  }
  for (let s = 0.3; s < comp - 0.1; s += 0.28) {
    const degrau = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 6), madeira);
    degrau.rotation.z = Math.PI / 2;
    degrau.position.set(0, s, 0);
    escada.add(degrau);
  }
  escada.position.set(AX, 0, ESC_PE);
  escada.rotation.x = -inclina;
  // Na escada se sobe pelo botão "Descer/Subir", não pulando nos degraus.
  escada.userData.semPiso = true;
  baixo.grupo.add(escada);
  baixo.obstaculo(AX, (ESC_TOPO + ESC_PE) / 2, 0.5, ESC_PE - ESC_TOPO);

  // Descer e subir: o olho passa pelo vão, de frente para os degraus (de frente para -z).
  const W = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(ox + x, y, oz + z);
  const emCima = { x: ox + AX, z: oz + AZ + 0.98, olharX: 0, olharZ: -1 };
  const embaixo = { x: ox + AX, z: oz + AZ + 0.8, olharX: 0, olharZ: -1 };
  /** Onde fica o olho de quem está na escada com os olhos na altura y (acima do assoalho): uns 40 cm atrás dela, no peito. */
  const naEscada = (y: number): number => ESC_TOPO + ((ESC_PE - ESC_TOPO) * (0.55 - (y - 0.5))) / (HP + 0.55) + 0.4;
  const lugarDeBaixo: Lugar = {
    livre: (x, z) => baixo.livre(x, z),
    saiu: () => false,
    chaoY: () => -HP,
    paredes: baixo.paredes,
    inicio: embaixo,
    grupo: o.grupo,
    passagens: [
      {
        x: embaixo.x,
        z: embaixo.z,
        rotulo: op.subir,
        sentido: 'subir',
        olharX: 0,
        olharZ: -1,
        caminho: [
          W(AX, OLHOS - HP, naEscada(OLHOS - HP)),
          W(AX, OLHOS - 1.1, naEscada(OLHOS - 1.1)),
          W(AX, OLHOS + 0.05, AZ + 0.15),
          W(AX, OLHOS, emCima.z - oz),
        ],
        destino: () => ({ lugar: op.cima(), onde: emCima }),
      },
    ],
  };
  const descer: Passagem = {
    x: emCima.x,
    z: emCima.z,
    rotulo: 'Descer ao porão',
    sentido: 'descer',
    olharX: 0,
    olharZ: -1,
    caminho: [
      W(AX, OLHOS + 0.05, AZ + 0.15),
      W(AX, OLHOS - 1.1, naEscada(OLHOS - 1.1)),
      W(AX, OLHOS - HP, naEscada(OLHOS - HP)),
      W(AX, OLHOS - HP, embaixo.z - oz),
    ],
    destino: () => ({ lugar: lugarDeBaixo, onde: embaixo }),
  };
  return { alcapao, descer, baixo };
}

// ---------- Casa-grande ----------

function casaGrande(): Interior {
  const o = new Obra(1000, 0);
  // Embaixo da sala de jantar fica o porão; o alçapão abre num canto livre dela.
  const SALA_JANTAR: Ret = { x0: -7, x1: 7, z0: -13, z1: -8 };
  const AX = 5.4;
  const AZ = -9.9;
  o.fora('#a99a72', -0.02, -60, 60, -60, 60, SALA_JANTAR);
  const esc = new THREE.Group();
  const col = new THREE.Group();
  o.grupo.add(esc, col);
  const pecas: PecaPronta[] = [];
  const peca = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3): void => void pecas.push({ id, objeto, ancora });

  const H = 3.8;
  const assoalho: Revestimento = { mat: mat('#ffffff', { map: ASSOALHO, roughness: 0.45 }), escala: 1.2 };
  const forro: Revestimento = { mat: mat('#efe8da') };
  const caiado = { mat: mat('#efe9dc') };
  const barraAzul = mat('#7a8fa0');

  // Salas da frente
  o.comodo({
    x0: -7, x1: -1.5, z0: -4.5, z1: 0, altura: H,
    parede: { mat: mat('#ffffff', { map: PAPEL }), escala: 0.8 },
    piso: assoalho, teto: forro,
    portas: [{ lado: 'l', centro: -2.25, largura: 1.3 }],
    janelas: [{ lado: 'n', centro: -5.6 }, { lado: 'n', centro: -3.0 }, { lado: 'o', centro: -2.2 }],
  });
  o.comodo({
    x0: -1.5, x1: 2.5, z0: -4.5, z1: 0, altura: H, parede: caiado, barra: barraAzul, piso: assoalho, teto: forro,
    portas: [
      { lado: 'o', centro: -2.25, largura: 1.3 },
      { lado: 'l', centro: -2.25, largura: 1.3 },
      { lado: 's', centro: 0.5, largura: 1.4 },
      // Porta da frente, aberta: por ela se sai da casa.
      { lado: 'n', centro: 0.5, largura: 1.2 },
    ],
  });
  o.comodo({
    x0: 2.5, x1: 7, z0: -4.5, z1: 0, altura: H, parede: { mat: mat('#d8e0c8') }, barra: mat('#5f7a5a'), piso: assoalho, teto: forro,
    portas: [{ lado: 'o', centro: -2.25, largura: 1.3 }],
    janelas: [{ lado: 'n', centro: 3.6 }, { lado: 'n', centro: 5.9 }, { lado: 'l', centro: -2.2 }],
  });
  // Lanço do meio: corredor e alcovas (sem janelas)
  o.comodo({
    x0: -0.4, x1: 1.4, z0: -8, z1: -4.5, altura: H, parede: caiado, barra: barraAzul, piso: assoalho, teto: forro,
    portas: [
      { lado: 'n', centro: 0.5, largura: 1.4 },
      { lado: 's', centro: 0.5, largura: 1.6 },
      { lado: 'o', centro: -6.25, largura: 1.0 },
      { lado: 'l', centro: -6.25, largura: 1.0 },
    ],
  });
  const alcova = { mat: mat('#e4ddd0') };
  o.comodo({ x0: -3.7, x1: -0.4, z0: -8, z1: -4.5, altura: H, parede: alcova, piso: assoalho, teto: forro, portas: [{ lado: 'l', centro: -6.25, largura: 1.0 }, { lado: 'o', centro: -6.25, largura: 1.0 }] });
  o.comodo({ x0: -7, x1: -3.7, z0: -8, z1: -4.5, altura: H, parede: alcova, piso: assoalho, teto: forro, portas: [{ lado: 'l', centro: -6.25, largura: 1.0 }] });
  o.comodo({ x0: 1.4, x1: 7, z0: -8, z1: -4.5, altura: H, parede: alcova, piso: assoalho, teto: forro, portas: [{ lado: 'o', centro: -6.25, largura: 1.0 }] });
  // Fundos: sala de jantar e, no puxado, a cozinha
  o.comodo({
    x0: -7, x1: 7, z0: -13, z1: -8, altura: H,
    parede: { mat: mat('#ffffff', { map: PINTURA }), escala: 1.0 },
    piso: assoalho, teto: forro, buraco: vaoDoAlcapao(AX, AZ),
    portas: [{ lado: 'n', centro: 0.5, largura: 1.6 }, { lado: 's', centro: 4.5, largura: 1.2 }],
    janelas: [{ lado: 'o', centro: -10.5 }, { lado: 'l', centro: -10.5 }, { lado: 's', centro: -5 }, { lado: 's', centro: -2 }],
  });
  o.comodo({
    x0: 2, x1: 7, z0: -17, z1: -13, altura: 3.2,
    parede: { mat: mat('#d9cdb4') }, barra: mat('#6a5a48'),
    piso: { mat: mat('#ffffff', { map: TIJOLO }), escala: 1.0 },
    teto: { mat: mat('#ffffff', { map: TELHAS, color: '#9a8a80' }), escala: 1.0 },
    portas: [
      { lado: 'n', centro: 4.5, largura: 1.2 },
      // Porta dos fundos, para o quintal.
      { lado: 's', centro: 6.35, largura: 1.0 },
    ],
    janelas: [{ lado: 'l', centro: -15 }, { lado: 's', centro: 3.2 }],
  });

  // ----- Sala de visitas -----
  o.add(movel('tapete-antigo'), -4.0, 0.004, -2.3);
  const piano = movel('piano-armario');
  o.add(piano, -5.2, 0, -4.05);
  o.obstaculo(-5.2, -4.05, 1.5, 0.95);
  peca('piano', piano, new THREE.Vector3(0, 1.75, 0));
  o.add(movel('banqueta-piano'), -5.2, 0, -3.2);
  const moca = damaDeVestido('#d295ab', '#5a3a22', { altura: 1.58, sentado: 0.5, cores: { sapato: '#e8dcd0' } });
  // Uma mão em cada lado do teclado; os dedos correm as teclas.
  const toca = [moca.segurar('e', moca.grupo, 0.2, 0.85, 0.45), moca.segurar('d', moca.grupo, -0.2, 0.85, 0.45)];
  o.add(virar(moca.grupo, 0, -1), -5.2, 0, -3.15);
  o.obstaculo(-5.2, -3.2, 0.5, 0.6);
  peca('moca-piano', moca.grupo, acima(moca, 0));

  o.add(virar(movel('sofa-medalhao'), 1, 0), -6.5, 0, -1.2);
  o.obstaculo(-6.5, -1.2, 0.7, 1.9);
  // Borda num bastidor: a mão esquerda segura o aro e a direita puxa a linha.
  const senhora = damaDeVestido('#6a3560', '#2a1a12', { sentado: 0.525 });
  const bastidor = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 5, 16), mat('#c9a04a'));
  const panoB = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), mat('#f6f0e2', { side: THREE.DoubleSide }));
  const florB = new THREE.Mesh(new THREE.CircleGeometry(0.04, 6), mat('#c0455a'));
  florB.position.z = 0.004;
  bastidor.add(aro, panoB, florB);
  bastidor.position.set(0.02, 0.92, 0.36);
  bastidor.rotation.x = -0.75;
  senhora.grupo.add(bastidor);
  senhora.segurar('e', bastidor, 0.14, 0, 0);
  const linha = senhora.segurar('d', bastidor, -0.05, 0, 0.08);
  senhora.girar('cabeca', 0.3);
  o.add(virar(senhora.grupo, 1, 0), -6.38, 0, -0.9);
  peca('senhora', senhora.grupo, acima(senhora, 0));

  o.add(virar(movel('consolo-espelho'), -1, 0), -1.85, 0, -0.95);
  o.obstaculo(-1.85, -0.95, 0.45, 1.1);
  for (const [x, z, dx, dz] of [
    [-2.6, -4.05, 0, 1],
    [-3.4, -4.05, 0, 1],
    [-1.95, -3.6, -1, 0],
    [-6.55, -3.3, 1, 0],
    [-3.6, -0.45, 0, -1],
    [-4.4, -0.45, 0, -1],
  ]) {
    o.add(virar(cadeira(), dx, dz), x, 0, z);
    o.obstaculo(x, z, 0.45, 0.45);
  }
  const lv = lustre();
  o.add(lv.grupo, -4.0, H, -2.3);
  peca('sala-visitas', o.rotulo(-4.0, -2.3, 2.0), new THREE.Vector3());

  // ----- Sala de entrada -----
  const sofaE = movel('sofa-medalhao-pequeno');
  marcarDescanso(sofaE, 'sentar', 'no sofá', [0, 0.53, 0.05], [0, 0, 1]);
  o.add(virar(sofaE, 0, 1), -0.75, 0, -4.05);
  o.obstaculo(-0.75, -4.05, 1.25, 0.7);
  for (const [x, z, dx, dz, br] of [
    [-1.05, -0.55, 1, 0, 1],
    [-1.05, -1.25, 1, 0, 1],
    [2.05, -0.55, -1, 0, 1],
    [2.05, -1.25, -1, 0, 1],
    [2.05, -3.4, -1, 0, 0],
    [2.05, -4.0, -1, 0, 0],
  ] as [number, number, number, number, number][]) {
    o.add(virar(cadeira(br === 1), dx, dz), x, 0, z);
    o.obstaculo(x, z, 0.45, 0.45);
  }
  const lE = lustre();
  o.add(lE.grupo, 0.5, H, -2.3);
  peca('sala-entrada', o.rotulo(0.5, -3.0, 1.9), new THREE.Vector3());

  // ----- Escritório -----
  // Escrivaninha com os papéis, o tinteiro, o livro-caixa e uma amostra de café (as gavetas, para o lado dele).
  o.add(movel('escrivaninha'), 4.8, 0, -3.95);
  o.obstaculo(4.8, -3.95, 1.4, 0.7);
  const fazendeiro = criarFazendeiro({ sentado: 0.485 });
  fazendeiro.girar('tronco', 0.2);
  fazendeiro.girar('cabeca', 0.25);
  fazendeiro.segurar('e', fazendeiro.grupo, 0.2, 0.86, 0.5);
  const escreve = fazendeiro.segurar('d', fazendeiro.grupo, -0.1, 0.88, 0.5);
  const pena = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.24, 4), mat('#f2ece0'));
  pena.position.set(0.01, 0.13, 0.02);
  pena.rotation.set(0.2, 0, -0.35);
  escreve.add(pena);
  o.add(virar(cadeira(true, false), 0, -1), 4.8, 0, -3.1);
  o.add(virar(fazendeiro.grupo, 0, -1), 4.8, 0, -3.12);
  o.obstaculo(4.8, -3.1, 0.5, 0.5);
  peca('fazendeiro-escritorio', fazendeiro.grupo, acima(fazendeiro, 0));
  o.add(virar(movel('estante-livros'), -1, 0), 6.7, 0, -3.6);
  o.obstaculo(6.7, -3.6, 0.4, 1.3);
  // Uma mesinha com um livro e um lampião, que dá para pegar.
  const mesinha = mesa(0.9, 0.5);
  const livro = marcarPegavel(movel('livro-antigo'), 'o livro', 'outro');
  livro.position.set(-0.2, 0.81, 0);
  livro.rotation.y = 0.3;
  const lampiao = marcarPegavel(movel('lampiao-querosene'), 'o lampião', 'outro');
  lampiao.position.set(0.22, 0.81, 0);
  mesinha.add(livro, lampiao);
  o.add(virar(mesinha, 0, -1), 4.75, 0, -0.45);
  o.obstaculo(4.75, -0.45, 0.9, 0.5);
  const lEsc = lustre();
  o.add(lEsc.grupo, 4.75, H, -2.1);
  peca('escritorio', o.rotulo(4.75, -1.8, 2.0), new THREE.Vector3());

  // ----- Alcovas -----
  // A cama fica no fundo, com a cabeceira na parede: a porta (à esquerda) tem de ficar livre.
  o.add(cama(1.6, 2.0, '#e8dcc8', true), 4.3, 0, -6.9);
  o.obstaculo(4.3, -6.9, 1.6, 2.0);
  o.add(virar(movel('lavatorio'), -1, 0), 6.6, 0, -5.2);
  o.obstaculo(6.6, -5.2, 0.4, 0.5);
  o.add(movel('bau-abaulado'), 6.2, 0, -7.55);
  o.obstaculo(6.2, -7.55, 0.9, 0.5);
  o.add(virar(cama(1.0, 1.9, '#d9a7a0'), 1, 0), -6.35, 0, -5.4);
  o.add(virar(cama(1.0, 1.9, '#a9bccb'), 1, 0), -6.35, 0, -7.1);
  o.obstaculo(-6.35, -6.25, 1.9, 3.0);
  o.add(cama(1.2, 1.9, '#dcd0bc'), -2.0, 0, -7.0);
  o.obstaculo(-2.0, -7.0, 1.2, 1.9);
  o.add(movel('lavatorio'), -3.2, 0, -4.85);
  o.obstaculo(-3.2, -4.85, 0.5, 0.4);
  // Lamparina na alcova escura.
  const criado = mesa(0.5, 0.4);
  const lamparina = movel('lamparina');
  lamparina.position.y = 0.81;
  criado.add(lamparina);
  o.add(criado, -0.85, 0, -4.85);
  o.obstaculo(-0.85, -4.85, 0.5, 0.4);
  peca('alcovas', o.rotulo(-2.0, -5.4, 2.0), new THREE.Vector3());

  // ----- Sala de jantar -----
  const mesaJ = new THREE.Group();
  mesaJ.add(movel('mesa-jantar-antiga'));
  for (let k = 0; k < 6; k++) {
    const prato = movel('prato-louca');
    prato.position.set(-2.2 + k * 0.88, 0.826, k % 2 ? 0.38 : -0.38);
    mesaJ.add(marcarPegavel(prato, 'o prato', 'louca'));
  }
  const fruteira = movel('fruteira');
  fruteira.position.y = 0.826;
  mesaJ.add(fruteira);
  for (const x of [-1.32, 1.32]) {
    const candeeiro = movel('candeeiro-mesa');
    candeeiro.position.set(x, 0.826, 0);
    mesaJ.add(candeeiro);
  }
  o.add(mesaJ, -1.0, 0, -10.5);
  o.obstaculo(-1.0, -10.5, 5.4, 1.2);
  for (let k = 0; k < 9; k++) {
    const x = -1.0 - 2.4 + k * 0.6;
    o.add(virar(cadeira(), 0, -1), x, 0, -9.55);
    o.add(virar(cadeira(), 0, 1), x, 0, -11.45);
  }
  o.obstaculo(-1.0, -9.55, 5.4, 0.45);
  o.obstaculo(-1.0, -11.45, 5.4, 0.45);
  o.add(virar(movel('consolo-espelho'), 0, -1), -4.6, 0, -8.35);
  o.obstaculo(-4.6, -8.35, 1.1, 0.45);
  o.add(virar(movel('cristaleira'), 0, -1), 3.2, 0, -8.35);
  o.obstaculo(3.2, -8.35, 1.4, 0.45);
  // Oratório: armário com portas abertas e imagens de santos.
  const oratorio = movel('oratorio');
  o.add(virar(oratorio, -1, 0), 6.6, 0, -12.2);
  o.obstaculo(6.6, -12.2, 0.6, 1.3);
  peca('oratorio', oratorio, new THREE.Vector3(0, 2.4, 0));
  const lJ = lustre();
  o.add(lJ.grupo, -1.0, H, -10.5);
  peca('sala-jantar', o.rotulo(-1.0, -10.5, 2.1), new THREE.Vector3());

  const mucama = mulherEscravizada({ pele: PELE_NEGRA[0], blusa: '#f2ece0', saia: '#cfc6b4', lenco: '#f7f3ea', pecas: ['avental'], cores: { avental: '#fbf8f1' } });
  naFrente(mucama, movel('bandeja-cafe'), 1.0, 0.36, 0.21);
  esc.add(virar(mucama.grupo, -1, 0));
  mucama.grupo.position.set(2.5, 0, -10.6);
  o.obstaculo(2.5, -10.6, 0.5, 0.5);
  peca('mucama', mucama.grupo, acima(mucama, 0.25));

  // ----- Porão -----
  let casaLugar: Interior;
  const { alcapao, descer, baixo } = porao(o, 1000, 0, {
    area: SALA_JANTAR,
    ax: AX,
    az: AZ,
    altura: 2.1,
    esteios: [
      [-4.5, -10.5],
      [-1.5, -10.5],
      [1.5, -10.5],
      [3.6, -11.6],
    ],
    // Alicerce de pedra, como o embasamento que se vê por fora.
    parede: mat('#ffffff', { map: PEDRA }),
    madeira: mat('#6a4a30'),
    subir: 'Subir para a casa',
    cima: () => casaLugar,
  });
  peca('porao-casa', alcapao, new THREE.Vector3(0, 1.4, 0));

  // ----- Cozinha -----
  const fogao = new THREE.Group();
  fogao.add(movel('fogao-lenha'));
  const luzF = new THREE.PointLight('#ff9a4a', 1.6, 5, 1.6);
  luzF.position.set(-0.5, 0.6, 0.9);
  fogao.add(luzF);
  o.add(fogao, 4.3, 0, -16.4);
  o.obstaculo(4.3, -16.4, 2.4, 0.9);
  peca('cozinha-casa', fogao, new THREE.Vector3(-0.5, 2.5, 0.6));
  const mesaC = mesa();
  const gamela = movel('gamela');
  gamela.position.set(0.3, 0.81, 0);
  mesaC.add(gamela);
  for (const [x, z] of [
    [-0.12, 0.2],
    [-0.28, 0.24],
  ]) {
    const caneca = marcarPegavel(movel('caneca-lata'), 'a caneca', 'outro');
    caneca.position.set(x, 0.81, z);
    mesaC.add(caneca);
  }
  o.add(mesaC, 3.0, 0, -14.1);
  o.obstaculo(3.0, -14.1, 1.4, 0.8);
  o.add(movel('pilao-de-mao'), 2.45, 0, -16.55, 2.2);
  o.obstaculo(2.45, -16.55, 0.45, 0.45);
  o.add(pote(), 6.45, 0, -13.6);
  o.add(pote(0.8), 6.5, 0, -14.2);
  o.obstaculo(6.45, -13.9, 0.5, 1.0);
  o.add(movel('lenha-empilhada'), 6.1, 0, -16.5);
  const cozinheira = mulherEscravizada({
    pele: PELE_NEGRA[1],
    corpo: 'gordo',
    manga: 'curta',
    chapeu: 'turbante',
    saia: '#b5583c',
    lenco: '#e7b94a',
    pecas: ['avental', 'colar'],
    cores: { avental: '#efe6d2', colar: '#c8412f' },
  });
  esc.add(virar(cozinheira.grupo, 0, -1));
  cozinheira.grupo.position.set(3.75, 0, -15.62);
  peca('cozinheira-casa', cozinheira.grupo, acima(cozinheira, 0.25));
  const empregada = mulherEscravizada({ pele: PELE_NEGRA[2], blusa: '#d8e0e8', saia: '#4a5a6a', lenco: '#f2ece0', pe: 'sapato', expressao: 'sorriso', pecas: ['avental'], cores: { avental: '#fbf8f1', sapato: '#3a2a20' } });
  col.add(virar(empregada.grupo, 0, -1));
  empregada.grupo.position.set(3.75, 0, -15.62);
  peca('empregada', empregada.grupo, acima(empregada, 0.25));
  const mexe = [mexendo(cozinheira, 0.72, 1.08), mexendo(empregada, 0.72, 1.08)];
  o.obstaculo(3.75, -15.5, 0.5, 0.5);

  const lustres = [lv, lE, lEsc, lJ];
  casaLugar = {
    casa: 'casa-grande',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: [...o.chaos, ...baixo.chaos],
    paredes: o.paredes,
    passagens: [descer],
    inicio: { x: 1000.5, z: -1.0, olharX: 0, olharZ: -1 },
    animar: (t, mover) => {
      const s = (f: number, fase = 0): number => (mover ? Math.sin(t * f + fase) : 0);
      toca.forEach((m, i) => m.position.set((i ? -0.2 : 0.2) + s(1.3, i * 2) * 0.1, 0.845 + Math.abs(s(7, i)) * 0.03, 0.45));
      linha.position.z = 0.08 + Math.max(0, s(2.2)) * 0.16;
      escreve.position.x = -0.1 + s(1.1) * 0.05 + s(9) * 0.008;
      mexe.forEach((f) => f(mover ? t * 2.5 : 0));
      luzF.intensity = 1.6 + s(13) * 0.25 + s(29, 1) * 0.15;
      for (const l of lustres) l.chamas.forEach((c, i) => (c.scale.y = 1 + s(11, i) * 0.2));
    },
  };
  return casaLugar;
}

// ---------- Senzala ----------

function senzala(): Interior {
  const o = new Obra(1000, 80);
  o.fora('#9a8462', -0.02);
  const esc = new THREE.Group();
  const col = new THREE.Group();
  o.grupo.add(esc, col);
  const pecas: PecaPronta[] = [];
  const peca = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3): void => void pecas.push({ id, objeto, ancora });

  const taipa = mat('#b89a72');
  const terra = { mat: mat('#ffffff', { map: TERRA }), escala: 1.6 };
  const telhas = { mat: mat('#ffffff', { map: TELHAS }), escala: 1.0 };
  const madeira = mat('#5a3e28');
  const H = 2.7;

  // Quarto do meio (onde se entra), 5,3 m de lado.
  const quarto: Comodo = {
    x0: -2.65, x1: 2.65, z0: -5.3, z1: 0, altura: H,
    parede: { mat: taipa }, piso: terra, teto: telhas,
    portas: [{ lado: 'n', centro: 0, largura: 1.0 }],
    janelas: [{ lado: 's', centro: 0.6, alta: true }],
  };
  o.comodo(quarto);
  // Caibros (vigas do telhado) à vista.
  for (let k = 0; k < 9; k++) o.caixa(0.08, 0.1, 5.3, madeira, -2.4 + k * 0.6, H - 0.1, -2.65);
  // Os quartos vizinhos, vistos de fora: paredes e portas fechadas.
  for (const s of [-1, 1]) {
    const x = s * 5.3;
    const vizinho: Comodo = { x0: x - 2.65, x1: x + 2.65, z0: -5.3, z1: 0, altura: H, parede: { mat: taipa }, piso: terra, teto: telhas };
    o.caixa(5.3, H, ESPESSURA, taipa, x, 0, -ESPESSURA / 2);
    const porta = movel('porta-almofadada');
    porta.scale.x = 0.8;
    o.add(porta, x, 0, 0.01);
    const tranca = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.05), mat('#3a3a3a', { metalness: 0.6, flatShading: true }));
    o.add(tranca, x, 1.1, 0.12);
    void vizinho;
  }
  // Varanda corrida na frente dos quartos.
  const varanda = new THREE.Mesh(planoComTextura(16, 2.6, 1.6), terra.mat);
  varanda.rotation.x = -Math.PI / 2;
  varanda.position.set(0, 0.003, 1.3);
  varanda.userData.chao = true;
  o.grupo.add(varanda);
  o.chaos.push(varanda);
  o.areas.push({ x0: -7.6, x1: 7.6, z0: 0.3, z1: 2.2 });
  const coberta = new THREE.Mesh(planoComTextura(16, 2.9, 1.0), telhas.mat);
  coberta.rotation.x = Math.PI / 2 + 0.18;
  coberta.position.set(0, 2.55, 1.3);
  o.grupo.add(coberta);
  for (const x of [-7.8, -5.3, -2.65, 0, 2.65, 5.3, 7.8]) {
    const esteio = o.caixa(0.16, 2.4, 0.16, madeira, x, 0, 2.5);
    o.paredes.push(esteio);
  }
  // Do lado de fora: o terreiro e, ao longe, a casa-grande (a senzala ficava à vista dela).
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), mat('#b98b5e'));
  fora.rotation.x = -Math.PI / 2;
  fora.position.set(0, -0.01, 32);
  o.grupo.add(fora);
  const casa = new THREE.Group();
  const paredeC = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 10), mat('#efe6d2'));
  paredeC.position.y = 4.5;
  const telhado = new THREE.Mesh(new THREE.ConeGeometry(15, 4, 4), mat('#a9583a'));
  telhado.rotation.y = Math.PI / 4;
  telhado.scale.set(1, 1, 0.45);
  telhado.position.y = 11;
  casa.add(paredeC, telhado);
  for (let k = 0; k < 8; k++)
    for (const y of [2.5, 6.3]) {
      const jan = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.1), mat('#2f5a4a'));
      jan.position.set(-9.5 + k * 2.7, y, -5.05);
      casa.add(jan);
    }
  o.add(casa, -6, 0, 42);

  // ----- Dentro do quarto -----
  const f = fogueiraDePedras();
  const fogueira = f.grupo;
  // Panela de barro sobre a lenha.
  const panela = marcarPegavel(movel('panela-barro'), 'a panela de barro', 'barro');
  panela.position.y = 0.2;
  fogueira.add(panela);
  o.add(fogueira, 0, 0, -2.9);
  o.obstaculo(0, -2.9, 1.0, 1.0);
  peca('fogo-senzala', fogueira, new THREE.Vector3(0, 1.3, 0));

  const esteiras = new THREE.Group();
  for (const [x, z, vira] of [
    [-1.95, -3.2, 0],
    [1.95, -2.2, 0],
    [1.9, -4.5, Math.PI / 2],
  ] as [number, number, number][]) {
    const e = movel('esteira-de-palha');
    e.position.set(x, 0, z);
    e.rotation.y = vira;
    esteiras.add(e);
    // A cabeça na coberta enrolada.
    marcarDescanso(e, 'deitar', 'na esteira', [0, 0.04, 0.55], [0, 0, -1]);
  }
  o.grupo.add(esteiras);
  peca('esteiras', esteiras, new THREE.Vector3(-1.95, 0.9, -3.2));

  const achados = new THREE.Group();
  achados.add(movel('achados-senzala'));
  const cabaca = marcarPegavel(movel('cabaca'), 'a cabaça', 'outro');
  cabaca.position.set(0.45, 0, -0.1);
  achados.add(cabaca);
  o.add(achados, -2.15, 0, -0.9);
  o.obstaculo(-2.15, -0.9, 0.5, 0.4);
  peca('achados', achados, new THREE.Vector3(0, 0.95, 0));

  const familia = new THREE.Group();
  const mae = mulherEscravizada({ pele: PELE_NEGRA[1], saia: '#8a7a66', lenco: '#c9b98e', sentado: 0.3 });
  const homem = homemEscravizado({ pele: PELE_NEGRA[0], calca: '#a89878', sentado: 0.3 });
  const crianca = boneco({
    altura: 1.02,
    cabecao: 1.2,
    manga: 'curta',
    perna: 'bermuda',
    pe: 'descalco',
    cabelo: 'curto',
    expressao: 'seria',
    cores: { pele: PELE_NEGRA[0], camisa: ALGODAO, calca: '#cfc3a8', cabelo: '#1a1411' },
  });
  // A mãe põe a mão no ombro da criança.
  mae.segurar('e', crianca.grupo, -0.16, 0.8, 0.02);
  for (const [b, x, z, dx, dz] of [
    [mae, -0.95, -2.5, 1, -0.4],
    [homem, 0.95, -3.4, -1, 0.5],
    [crianca, -1.25, -1.95, 0.7, -0.6],
  ] as [Boneco, number, number, number, number][]) {
    virar(b.grupo, dx, dz);
    b.grupo.position.set(x, b.grupo.position.y, z);
    familia.add(b.grupo);
  }
  for (const [x, z] of [
    [-0.95, -2.5],
    [0.95, -3.4],
  ]) {
    const toco = movel('toco-de-sentar');
    toco.position.set(x, 0, z);
    familia.add(toco);
    o.obstaculo(x, z, 0.6, 0.6);
  }
  o.obstaculo(-1.25, -1.95, 0.4, 0.4);
  esc.add(familia);
  peca('familia-senzala', familia, new THREE.Vector3(-0.95, 1.9, -2.5));

  peca('cubiculo', o.rotulo(1.3, -1.2, 1.9), new THREE.Vector3());
  peca('varanda-senzala', o.rotulo(-4.5, 1.3, 2.0), new THREE.Vector3());

  return {
    casa: 'senzala',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: o.chaos,
    paredes: o.paredes,
    inicio: { x: 1000 + 0.3, z: 80 + 1.6, olharX: -0.1, olharZ: -1 },
    animar: (t, mover) => {
      const s = (fr: number, fase = 0): number => (mover ? Math.sin(t * fr + fase) : 0);
      f.chamas.forEach((c, i) => {
        c.scale.set(1 + s(9, i) * 0.12, 1 + s(13, i * 2) * 0.3, 1 + s(9, i) * 0.12);
      });
      f.luz.intensity = 2.5 + s(17) * 0.4 + s(31, 1) * 0.25;
    },
  };
}

// ---------- Casa de colono ----------

function casaColono(): Interior {
  const o = new Obra(1000, 160);
  o.fora('#9a8a5a', -0.02);
  const esc = new THREE.Group();
  const col = new THREE.Group();
  o.grupo.add(esc, col);
  const pecas: PecaPronta[] = [];
  const peca = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3): void => void pecas.push({ id, objeto, ancora });

  const H = 2.8;
  const caiada = { mat: mat('#ece6da') };
  const barra = mat('#8a7a5a');
  const piso = { mat: mat('#ffffff', { map: TIJOLO, color: '#d8c8b8' }), escala: 1.0 };
  const madeira = mat('#7a5232');

  o.comodo({
    x0: -4, x1: 0, z0: -3.5, z1: 0, altura: H, parede: caiada, barra, piso,
    portas: [
      { lado: 'l', centro: -1.75, largura: 0.9 },
      { lado: 's', centro: -2, largura: 0.9 },
      // Porta da frente, aberta: por ela se sai da casa.
      { lado: 'n', centro: -0.9, largura: 0.9 },
    ],
    janelas: [{ lado: 'n', centro: -2.7 }],
  });
  o.comodo({
    x0: 0, x1: 4, z0: -3.5, z1: 0, altura: H, parede: caiada, barra, piso,
    portas: [{ lado: 'o', centro: -1.75, largura: 0.9 }, { lado: 's', centro: 2, largura: 0.9 }],
    janelas: [{ lado: 'n', centro: 2.4 }],
  });
  o.comodo({ x0: -4, x1: 0, z0: -6.5, z1: -3.5, altura: H, parede: caiada, piso, portas: [{ lado: 'n', centro: -2, largura: 0.9 }], janelas: [{ lado: 'o', centro: -5 }] });
  o.comodo({ x0: 0, x1: 4, z0: -6.5, z1: -3.5, altura: H, parede: caiada, piso, portas: [{ lado: 'n', centro: 2, largura: 0.9 }], janelas: [{ lado: 'l', centro: -5 }] });

  // Telhado de duas águas, sem forro: telhas, caibros e a cumeeira à vista.
  const telhado = new THREE.Group();
  const cume = 4.3;
  const meia = 3.25;
  const inclinacao = Math.atan2(cume - H, meia);
  const comprimento = Math.hypot(cume - H, meia) + 0.25;
  const telhasM = mat('#ffffff', { map: TELHAS, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const agua = new THREE.Mesh(planoComTextura(8.4, comprimento, 1.0), telhasM);
    agua.rotation.order = 'YXZ';
    agua.rotation.x = Math.PI / 2 + s * inclinacao;
    agua.position.set(0, (cume + H) / 2 + 0.02, -meia + (s * meia) / 2);
    telhado.add(agua);
    for (let k = 0; k < 14; k++) {
      const caibro = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, comprimento), madeira);
      caibro.rotation.x = s * inclinacao;
      caibro.position.set(-3.9 + k * 0.6, (cume + H) / 2 - 0.05, -meia + (s * meia) / 2);
      telhado.add(caibro);
    }
  }
  const cumeeira = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 0.14), madeira);
  cumeeira.position.set(0, cume - 0.08, -meia);
  telhado.add(cumeeira);
  // Oitões (os triângulos das pontas), de tijolo caiado.
  for (const x of [-4, 4]) {
    const tri = new THREE.Shape();
    tri.moveTo(0, H);
    tri.lineTo(6.5, H);
    tri.lineTo(meia, cume + 0.1);
    tri.closePath();
    const oitao = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat('#ece6da', { side: THREE.DoubleSide }));
    oitao.rotation.y = Math.PI / 2;
    oitao.position.set(x - Math.sign(x) * 0.06, 0, 0);
    telhado.add(oitao);
  }
  o.grupo.add(telhado);
  peca('telhado-colono', telhado, new THREE.Vector3(-1.5, 3.4, -1.75));

  // ----- Sala -----
  const mesaS = mesa(1.6, 0.8);
  const pao = movel('pao');
  pao.position.set(-0.4, 0.81, 0);
  const jarra = movel('jarra-louca');
  jarra.position.set(0.3, 0.81, -0.1);
  const canecaS = marcarPegavel(movel('caneca-lata'), 'a caneca', 'outro');
  canecaS.position.set(0.55, 0.81, -0.22);
  mesaS.add(pao, jarra, canecaS);
  o.add(mesaS, -2.2, 0, -1.9);
  o.obstaculo(-2.2, -1.9, 1.6, 0.8);
  for (const z of [-1.2, -2.6]) {
    const banco = o.add(movel('banco-comprido'), -2.2, 0, z);
    // De frente para a mesa; no banco de cá, o pai já ocupa a ponta da esquerda.
    if (z < -2) marcarDescanso(banco, 'sentar', 'no banco', [0, 0.475, 0], [0, 0, 1]);
    else marcarDescanso(banco, 'sentar', 'no banco', [0.4, 0.475, 0], [0, 0, -1]);
  }
  o.obstaculo(-2.2, -1.9, 1.5, 1.7);
  const pai = trabalhadorLivre({ camisa: '#7a8fa8', calca: '#4a4a52', sentado: 0.475, pecas: ['bigode', 'bochecha'] });
  const caneca = movel('caneca-lata');
  caneca.position.set(-0.14, 0.81, 0.43);
  pai.grupo.add(caneca);
  pai.segurar('d', caneca, -0.05, 0.05, -0.02);
  pai.segurar('e', pai.grupo, 0.18, 0.84, 0.42);
  col.add(virar(pai.grupo, 0, -1));
  pai.grupo.position.set(-2.5, 0, -1.2);
  peca('pai-colono', pai.grupo, acima(pai, 0));
  // Imagem de santo e lamparina numa prateleira.
  o.add(virar(movel('prateleira-do-santo'), 1, 0), -4 + ESPESSURA, 1.6, -1.9);
  const criancas = new THREE.Group();
  const filhos = [
    filhoDeColono(1.15, '#c9a04a', '#6a4a2a', false, { movimento: 'pular' }),
    filhoDeColono(0.98, '#b8573f', '#8a5a2a', true, { movimento: 'comemorar' }),
  ];
  filhos[0].grupo.position.set(-0.6, 0, -3.0);
  virar(filhos[0].grupo, -0.8, 0.5);
  filhos[1].grupo.position.set(-1.1, 0, -2.95);
  virar(filhos[1].grupo, 0.7, 0.4);
  criancas.add(filhos[0].grupo, filhos[1].grupo);
  col.add(criancas);
  o.obstaculo(-0.85, -2.97, 0.9, 0.4);
  peca('criancas-colono', criancas, new THREE.Vector3(-0.85, 1.5, -2.97));
  peca('sala-colono', o.rotulo(-3.0, -0.8, 2.0), new THREE.Vector3());

  // ----- Cozinha -----
  const fogao = new THREE.Group();
  fogao.add(movel('fogao-lenha-pequeno'));
  const luzF = new THREE.PointLight('#ff9a4a', 1.4, 4, 1.6);
  luzF.position.set(-0.8, 0.5, 0.3);
  fogao.add(luzF);
  o.add(fogao, 3.45, 0, -1.6);
  o.obstaculo(3.45, -1.6, 0.8, 1.6);
  peca('cozinha-colono', fogao, new THREE.Vector3(0, 2.3, 0.3));
  const mesaC = mesa(0.9, 0.6);
  const polenta = movel('tabua-polenta');
  polenta.position.y = 0.81;
  mesaC.add(polenta);
  o.add(mesaC, 0.9, 0, -0.75);
  o.obstaculo(0.9, -0.75, 0.9, 0.6);
  o.add(pote(0.9), 0.5, 0, -3.0);
  o.obstaculo(0.5, -3.0, 0.5, 0.5);
  const maeC = colona();
  const mexe = mexendo(maeC, 0.74, 1.12);
  col.add(virar(maeC.grupo, 1, 0));
  maeC.grupo.position.set(2.65, 0, -1.3);
  o.obstaculo(2.65, -1.3, 0.45, 0.45);
  peca('mae-colona', maeC.grupo, acima(maeC, 0.25));

  // ----- Quartos -----
  o.add(virar(cama(1.5, 1.9, '#c98f6a'), 1, 0), -3.0, 0, -5.0);
  o.obstaculo(-3.0, -5.0, 1.9, 1.5);
  o.add(movel('bau-abaulado'), -1.0, 0, -6.05);
  o.obstaculo(-1.0, -6.05, 0.9, 0.5);
  o.add(virar(cama(0.9, 1.7, '#d8b56a'), -1, 0), 3.3, 0, -4.4);
  o.add(virar(cama(0.9, 1.7, '#8fae9a'), -1, 0), 3.3, 0, -5.6);
  o.obstaculo(3.3, -5.0, 1.7, 2.3);
  o.add(marcarPegavel(movel('balaio'), 'o balaio', 'palha'), 0.6, 0, -6.0);
  // A enxada da roça, encostada na parede.
  const enxada = o.add(marcarPegavel(movel('enxada'), 'a enxada', 'madeira'), 1.15, 0.76, -6.28);
  enxada.rotation.x = -0.12;
  peca('quarto-colono', o.rotulo(-2.0, -4.8, 2.0), new THREE.Vector3());

  return {
    casa: 'colonia',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: o.chaos,
    paredes: o.paredes,
    inicio: { x: 1000 - 0.9, z: 160 - 0.5, olharX: -0.55, olharZ: -1 },
    animar: (t, mover) => {
      const s = (fr: number, fase = 0): number => (mover ? Math.sin(t * fr + fase) : 0);
      mexe(mover ? t * 2.2 : 0);
      luzF.intensity = 1.4 + s(13) * 0.2;
    },
  };
}

export function criarInteriores(): Interior[] {
  const lista = [casaGrande(), senzala(), casaColono()];
  for (const i of lista) i.grupo.visible = false;
  // Confere que toda peça tem ficha (falha cedo se faltar alguma).
  for (const i of lista) for (const p of i.pecas) void parte(p.id).nome;
  return lista;
}
