/**
 * Por onde se anda em primeira pessoa em cada aldeia: o que segura a pessoa
 * (casas, esteios, fogos, árvores, gente e bichos, o rio, a borda da maquete).
 * - Alto Xingu: as casas ovais são pequenas demais na maquete (a porta tem
 *   1 m) para entrar; anda-se pela praça, pelo caminho do rio e pela roça.
 * - Yanomami: dá para entrar na casa coletiva pelo pátio e andar embaixo do
 *   telhado, pelos corredores entre uma família e outra (o fogo e as redes de
 *   cada uma seguram), até onde o telhado fica baixo demais; a parede de fora
 *   só abre na passagem do lado do rio.
 * As medidas copiam as de aldeia.ts (se mudar lá, mude aqui).
 */
import * as THREE from 'three';
import { RAIO, rioZ, type Aldeias } from './aldeia';
import { parte } from './partes';
import type { Lugar } from './primeira-pessoa';

const FOLGA = 0.3; // meio corpo: a distância mínima até uma parede

interface Caixa {
  objeto: THREE.Object3D;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Algo que segura a pessoa num círculo do chão. */
interface Roda {
  x: number;
  z: number;
  r: number;
}

/** Casa oval do Xingu: elipse no chão, girada. */
interface Oval {
  x: number;
  z: number;
  giro: number;
  meioX: number;
  meioZ: number;
}

export interface Andares {
  xingu: Lugar;
  yanomami: Lugar;
}

/** Ângulo de 0 a π entre dois rumos. */
const diferenca = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function criarAndares(aldeias: Aldeias): Andares {
  // ----- Comum às duas: árvores, rio, borda -----
  const arvores: Roda[] = aldeias.arvores.map((p) => ({ x: p.x, z: p.y, r: 0.2 + FOLGA }));

  // Pessoas e bichos: a caixa de cada um no chão, com folga (lidas na hora de andar,
  // porque só segura quem está visível: cada aldeia tem a sua gente).
  const gente: Caixa[] = [];
  const caixa = new THREE.Box3();
  for (const g of [aldeias.comum, aldeias.xingu, aldeias.yanomami]) g.updateMatrixWorld(true);
  for (const pc of aldeias.pecas) {
    const tipo = parte(pc.id).tipo;
    if (tipo !== 'pessoa' && tipo !== 'animal') continue;
    // Os peixes saltam no rio, onde já não se anda.
    if (pc.id === 'peixes') continue;
    // Um boneco sozinho, ou um grupo de vários (cada filho é um).
    const cada = pc.objeto.children.some((c) => c.type === 'Group') && !pc.objeto.children.some((c) => c.scale.x > 1.2) ? pc.objeto.children : [pc.objeto];
    for (const o of cada) {
      caixa.setFromObject(o);
      if (caixa.isEmpty()) continue;
      const m = 0.22;
      gente.push({ objeto: o, x0: caixa.min.x - m, x1: caixa.max.x + m, z0: caixa.min.z - m, z1: caixa.max.z + m });
    }
  }
  const visivel = (o: THREE.Object3D | null): boolean => {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  };

  const livreComum = (x: number, z: number): boolean => {
    if (Math.hypot(x, z) > RAIO - 0.6) return false;
    if (Math.abs(z - rioZ(x)) < 1.4 + 0.15) return false;
    for (const a of arvores) if ((x - a.x) ** 2 + (z - a.z) ** 2 < a.r * a.r) return false;
    for (const g of gente) if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && visivel(g.objeto)) return false;
    return true;
  };

  // ----- Alto Xingu: 8 casas em roda (raio 9) e a casa das flautas no meio -----
  const ovais: Oval[] = [];
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + Math.PI / 8 + (i / 8) * Math.PI * 2;
    ovais.push({ x: Math.cos(a) * 9, z: Math.sin(a) * 9, giro: Math.atan2(-Math.cos(a), -Math.sin(a)), meioX: 1.4 * 1.85, meioZ: 1.4 });
  }
  ovais.push({ x: 0, z: 0, giro: Math.PI / 2, meioX: 0.85 * 1.5, meioZ: 0.85 });
  const naOval = (o: Oval, x: number, z: number): boolean => {
    // Ponto no espaço da casa (o inverso do giro em torno de y).
    const dx = x - o.x;
    const dz = z - o.z;
    const c = Math.cos(o.giro);
    const s = Math.sin(o.giro);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    return (lx / (o.meioX + FOLGA)) ** 2 + (lz / (o.meioZ + FOLGA)) ** 2 < 1;
  };

  const xingu: Lugar = {
    livre: (x, z) => livreComum(x, z) && !ovais.some((o) => naOval(o, x, z)),
    saiu: () => false,
    // Na praça, de frente para a casa das flautas e as casas do outro lado.
    inicio: { x: 0, z: 5, olharX: 0, olharZ: -1 },
  };

  // ----- Yanomami: a casa em anel -----
  const DENTRO = 5.4;
  const FORA = 9.4;
  const VAO = 0.32; // a passagem do lado do rio (-z), em radianos
  // O telhado desce de 3,8 m (no pátio) a 1 m (na parede de fora): passa-se em pé até
  // onde ele ainda fica acima da cabeça (uns 1,8 m).
  const TETO_BAIXO = FORA - (1.8 - 1.0) / ((3.8 - 1.0) / (FORA - DENTRO));
  const esteios: Roda[] = [];
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < VAO / 2 + 0.05) continue;
    esteios.push({ x: Math.cos(a) * (DENTRO + 0.05), z: Math.sin(a) * (DENTRO + 0.05), r: 0.08 + FOLGA * 0.8 });
  }
  const fogos: Roda[] = [];
  // As redes vão do esteio de dentro ao de fora, dos dois lados de cada fogo:
  // entre uma família e outra fica um corredor do pátio até o fundo da casa.
  const redes: { x0: number; z0: number; x1: number; z1: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 12) * Math.PI * 2;
    fogos.push({ x: Math.cos(a) * 7.1, z: Math.sin(a) * 7.1, r: 0.62 + FOLGA });
    for (const lado of [-1, 1]) {
      const da = lado * 0.13;
      redes.push({ x0: Math.cos(a + da) * 5.7, z0: Math.sin(a + da) * 5.7, x1: Math.cos(a + da * 1.6) * 8.4, z1: Math.sin(a + da * 1.6) * 8.4 });
    }
  }
  const R_REDE = 0.22 + FOLGA * 0.7;
  const naRede = (x: number, z: number): boolean =>
    redes.some((s) => {
      const dx = s.x1 - s.x0;
      const dz = s.z1 - s.z0;
      const t = THREE.MathUtils.clamp(((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz), 0, 1);
      return (x - s.x0 - dx * t) ** 2 + (z - s.z0 - dz * t) ** 2 < R_REDE * R_REDE;
    });
  const naRoda = (lista: Roda[], x: number, z: number): boolean => lista.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r);

  const yanomami: Lugar = {
    livre: (x, z) => {
      if (!livreComum(x, z)) return false;
      const r = Math.hypot(x, z);
      // Parede de fora e telhado baixo: só se cruza pela passagem (virada para -z).
      if (r > TETO_BAIXO && r < FORA + FOLGA) {
        const meiaPassagem = VAO / 2 - FOLGA / r;
        if (diferenca(Math.atan2(x, -z), 0) > meiaPassagem) return false;
      }
      return !naRoda(esteios, x, z) && !naRoda(fogos, x, z) && !naRede(x, z);
    },
    saiu: () => false,
    // No pátio, de frente para o xamã e a casa.
    inicio: { x: 0, z: -1.5, olharX: 0, olharZ: 1 },
  };

  return { xingu, yanomami };
}
