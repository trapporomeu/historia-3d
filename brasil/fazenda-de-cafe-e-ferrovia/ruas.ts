/**
 * Andar pela fazenda, do lado de fora, em primeira pessoa. As construções
 * seguram a pessoa; os vãos das portas levam para dentro (para os interiores
 * em tamanho real). Cada construção é descrita no espaço dela (no "grupo" da
 * peça na maquete), então girar ou mudar uma casa de lugar não quebra nada.
 */
import * as THREE from 'three';
import type { Fazenda } from './fazenda';
import { RAIO, riachoX } from './fazenda';
import { parte, type Casa } from './partes';
import type { Lugar, Ponto } from './primeira-pessoa';

/** Altura dos olhos na maquete: um pouco abaixo da dos bonecos, que estão maiores do que seriam. */
export const OLHOS_FORA = 1.5;
/** Folga do corpo em volta das paredes. */
const FOLGA = 0.3;

interface Ret {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
const ret = (x0: number, x1: number, z0: number, z1: number): Ret => ({ x0, x1, z0, z1 });
const dentroDe = (q: Ret, x: number, z: number): boolean => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1;
const comFolga = (q: Ret): Ret => ret(q.x0 - FOLGA, q.x1 + FOLGA, q.z0 - FOLGA, q.z1 + FOLGA);

interface Construcao {
  id: string;
  casa: Casa;
  /** Paredes (no espaço da peça). */
  corpo: Ret[];
  /** Vãos de porta: pisar aqui é entrar. */
  portas: Ret[];
  /** Onde se aparece ao sair (no espaço da peça) e para onde se olha. */
  saida: Ponto;
  /** Chão mais alto (plataforma), no espaço da peça. */
  degrau?: { ret: Ret; y: number };
}

// Medidas tiradas de scripts/blender/fazenda.py (cada construção na própria posição, antes de ir para a maquete).
const CONSTRUCOES: Construcao[] = [
  {
    id: 'casa-grande',
    casa: 'casa-grande',
    // A moradia fica no andar de cima: começar a subir a escada de pedra já é entrar.
    corpo: [ret(-4.65, 4.65, -2.4, 2.4), ret(-1.07, 1.07, 2.3, 4.83)],
    portas: [ret(-0.75, 0.75, 4.2, 5.3)],
    saida: { x: 0, z: 5.75, olharX: 0, olharZ: 1 },
  },
  {
    id: 'senzala',
    casa: 'senzala',
    // As paredes e os esteios da varanda.
    corpo: [ret(-4.5, 4.5, -1.3, 1.3), ...Array.from({ length: 7 }, (_, i) => ret(-4.55 + i * 1.5, -4.45 + i * 1.5, 2.15, 2.25))],
    portas: Array.from({ length: 6 }, (_, i) => ret(-3.75 + i * 1.5 - 0.25, -3.75 + i * 1.5 + 0.25, 1.0, 1.75)),
    saida: { x: -0.75, z: 2.9, olharX: 0, olharZ: 1 },
  },
  {
    id: 'tulha',
    casa: 'tulha',
    // O depósito, as sacas encostadas e, nos lados, a rampa da porta.
    corpo: [ret(-1.75, 1.75, -1.75, 1.75), ret(0.84, 1.6, 1.75, 2.65)],
    portas: [ret(-0.42, 0.42, 1.4, 2.2)],
    saida: { x: 0, z: 3.4, olharX: 0, olharZ: 1 },
  },
  {
    // Rancho aberto: entrar debaixo do telhado, entre dois esteios, já é entrar no
    // engenho. Os cantos (os esteios), a roda e a bica seguram.
    id: 'engenho',
    casa: 'engenho',
    corpo: [ret(-1.82, 1.82, -1.52, 1.52), ret(2.7, 3.8, -1.45, 3.3)],
    portas: [ret(-1.3, 1.3, -2.0, 2.0), ret(-2.3, 2.3, -1.0, 1.0)],
    saida: { x: 0, z: 2.5, olharX: 0, olharZ: 1 },
  },
  {
    id: 'estacao',
    casa: 'estacao',
    corpo: [ret(-2.4, 2.4, -1.1, 1.1)],
    portas: [-1.5, 0, 1.5].flatMap((x) => [ret(x - 0.28, x + 0.28, 0.85, 1.5), ret(x - 0.28, x + 0.28, -1.5, -0.85)]),
    saida: { x: 1.5, z: -2.0, olharX: 0, olharZ: -1 },
    degrau: { ret: ret(-3.5, 3.5, 0.8, 2.3), y: 0.4 },
  },
  {
    // A locomotiva: sobe-se pela cabine, dos dois lados.
    id: 'trem',
    casa: 'trem',
    corpo: [ret(-2.5, 9.6, -0.8, 0.8)],
    portas: [ret(5.3, 6.2, 0.75, 1.2), ret(5.3, 6.2, -1.2, -0.75)],
    saida: { x: 4.7, z: -1.45, olharX: 0, olharZ: -1 },
  },
  {
    // As três casas de colono (o grupo da colônia fica na origem).
    id: 'colonia',
    casa: 'colonia',
    corpo: [-14, -10.6, -7.2].flatMap((x) => [ret(x - 1.4, x + 1.4, 7.2, 9.4), ret(x + 0.3, x + 1.4, 9.4, 11.0)]),
    portas: [-14, -10.6, -7.2].map((x) => ret(x - 0.75, x - 0.25, 9.1, 9.8)),
    saida: { x: -10.6 - 0.5, z: 10.2, olharX: 0, olharZ: 1 },
  },
];

/** Os montes de café no terreiro, que a pessoa contorna. */
const SOLTOS: { x: number; z: number; r: number }[] = [
  { x: 2.0, z: 2.7, r: 1.0 },
  { x: 3.4, z: 2.3, r: 0.85 },
  { x: 4.2, z: 3.3, r: 0.8 },
];
/** O terreiro (de tijolo, um pouco mais alto que a grama). */
const TERREIRO = ret(-5.6, 5.6, -3.8, 4.4);

export interface Ruas extends Lugar {
  /** Onde se aparece ao sair de um interior. */
  saida(casa: Casa): Ponto;
}

/** `pode(casa)`: se dá para entrar nessa casa agora (depende da época). */
export function criarRuas(fazenda: Fazenda, pode: (casa: Casa) => boolean): Ruas {
  const visivel = (o: THREE.Object3D | null): boolean => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };
  const itens = CONSTRUCOES.map((c) => {
    const objeto = fazenda.pecas.find((p) => p.id === c.id)!.objeto;
    return { ...c, objeto, inversa: new THREE.Matrix4(), corpo: c.corpo.map(comFolga) };
  });
  // Pessoas e bichos também seguram: a caixa de cada um, no chão, com folga.
  const gente: { objeto: THREE.Object3D; caixa: Ret }[] = [];
  const caixa = new THREE.Box3();
  for (const g of [fazenda.comum, fazenda.escravidao, fazenda.colonos]) g.updateMatrixWorld(true);
  for (const pc of fazenda.pecas) {
    const tipo = parte(pc.id).tipo;
    if (tipo !== 'pessoa' && tipo !== 'animal') continue;
    // Um boneco sozinho, ou um grupo de vários (cada filho é um).
    const cada = pc.objeto.children.some((c) => c.type === 'Group') && !pc.objeto.children.some((c) => c.scale.x > 1.2) ? pc.objeto.children : [pc.objeto];
    for (const o of cada) {
      caixa.setFromObject(o);
      if (caixa.isEmpty()) continue;
      const m = 0.22;
      gente.push({ objeto: o, caixa: ret(caixa.min.x - m, caixa.max.x + m, caixa.min.z - m, caixa.max.z + m) });
    }
  }
  const p = new THREE.Vector3();
  /** Ponto do mundo no espaço de cada construção (as matrizes são lidas na hora: a época muda o que existe). */
  const local = (o: THREE.Object3D, x: number, z: number): THREE.Vector3 => {
    o.updateWorldMatrix(true, false);
    return p.set(x, 0, z).applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert());
  };

  const naPorta = (x: number, z: number): Casa | null => {
    for (const c of itens) {
      if (!visivel(c.objeto) || !pode(c.casa)) continue;
      const l = local(c.objeto, x, z);
      if (c.portas.some((q) => dentroDe(q, l.x, l.z))) return c.casa;
    }
    return null;
  };

  const livre = (x: number, z: number): boolean => {
    if (naPorta(x, z)) return true;
    if (x * x + z * z > (RAIO - 0.8) ** 2) return false;
    for (const p of fazenda.pes) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) return false;
    for (const s of SOLTOS) if ((x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) return false;
    for (const g of gente) if (dentroDe(g.caixa, x, z) && visivel(g.objeto)) return false;
    for (const c of itens) {
      if (!visivel(c.objeto)) continue;
      const l = local(c.objeto, x, z);
      if (c.corpo.some((q) => dentroDe(q, l.x, l.z))) return false;
      // Uma porta que não abre agora (casa de outra época) é parede.
      if (!pode(c.casa) && c.portas.some((q) => dentroDe(q, l.x, l.z))) return false;
    }
    return true;
  };

  const chaoY = (x: number, z: number): number => {
    for (const c of itens) {
      if (!c.degrau || !visivel(c.objeto)) continue;
      const l = local(c.objeto, x, z);
      if (dentroDe(c.degrau.ret, l.x, l.z)) return c.degrau.y;
    }
    return dentroDe(TERREIRO, x, z) ? 0.14 : 0;
  };

  const saida = (casa: Casa): Ponto => {
    const c = itens.find((i) => i.casa === casa)!;
    c.objeto.updateWorldMatrix(true, false);
    const m = c.objeto.matrixWorld;
    const pos = new THREE.Vector3(c.saida.x, 0, c.saida.z).applyMatrix4(m);
    const dir = new THREE.Vector3(c.saida.olharX, 0, c.saida.olharZ).transformDirection(m);
    // Se alguém estiver parado bem ali, aparece um pouco mais para o lado.
    for (let r = 0; r <= 2; r += 0.25)
      for (let k = 0; k < 8; k++) {
        const x = pos.x + Math.cos((k * Math.PI) / 4) * r;
        const z = pos.z + Math.sin((k * Math.PI) / 4) * r;
        if (livre(x, z) && !naPorta(x, z)) return { x, z, olharX: dir.x, olharZ: dir.z };
      }
    return { x: pos.x, z: pos.z, olharX: dir.x, olharZ: dir.z };
  };

  return {
    livre,
    // O riacho: raso (dá para atravessar a pé, com a água pela canela ou o joelho).
    agua: (x: number, z: number): number => {
      const u = Math.abs(x - riachoX(z)) / 0.9;
      return u >= 1 ? 0 : 0.5 * (1 - u * u);
    },
    saiu: () => false,
    entrada: naPorta,
    chaoY,
    olhos: OLHOS_FORA,
    // No terreiro, de frente para a casa-grande.
    inicio: { x: 0.4, z: 3.0, olharX: -0.1, olharZ: -1 },
    saida,
  };
}
