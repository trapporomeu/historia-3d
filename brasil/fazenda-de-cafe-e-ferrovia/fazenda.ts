/**
 * Uma fazenda de café do século 19 sobre uma "maquete" redonda: as construções
 * as plantas e as pessoas vêm do Blender (modelos/*.glb) e o resto é modelado em código. Não é uma fazenda real: junta o que era comum nas fazendas do Vale
 * do Paraíba e do Oeste Paulista. Casa-grande de frente para o terreiro, senzala
 * ao lado, tulha e engenho de pilões movido por roda d’água, cafezal em
 * fileiras, mata ao fundo e, na frente, a estrada de ferro com a estação.
 * Duas épocas: até 1888, com trabalho escravo; depois, com colonos imigrantes.
 * Tudo fora de escala.
 */
import * as THREE from 'three';
import type { Modelos } from './modelos';
import { parte } from './partes';
import { escolher, plantar, type Pe } from './plantar';
import {
  PELE_NEGRA,
  acima,
  balaio,
  boi,
  cachorro,
  cavalo,
  colhendo,
  colona,
  comRodo,
  comVara,
  fazendeiro as criarFazendeiro,
  feitor as criarFeitor,
  filhoDeColono,
  galinha,
  homemEscravizado,
  maquinista as criarMaquinista,
  moverGente,
  mula,
  mulherEscravizada,
  naCabeca,
  trabalhadorLivre,
  tropeiro as criarTropeiro,
  type Bicho,
  type Boneco,
} from './gente';

export interface PecaPronta {
  id: string;
  objeto: THREE.Object3D;
  ancora: THREE.Vector3;
}

export interface Fazenda {
  comum: THREE.Group;
  escravidao: THREE.Group;
  colonos: THREE.Group;
  pecas: PecaPronta[];
  /** Árvores e pés de café: onde estão e até onde seguram quem anda. */
  pes: { x: number; z: number; r: number }[];
  animar(dt: number, t: number, mover: boolean): void;
}

// Números "aleatórios" sempre iguais, para a fazenda não mudar a cada visita.
function sorteio(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RAIO = 20;
const material = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, flatShading: true, ...extra });
const corDe = (id: string): string => parte(id).cor;
const MADEIRA = '#6b4a30';
const PEDRA = '#9a9184';

/** Linha do meio do riacho (x em função de z). */
export const riachoX = (z: number): number => 11.7 + 0.5 * Math.sin(z * 0.35);
/** A linha do trem corre reta na frente da maquete. */
export const TRILHO_Z = 14.5;

function bloco(l: number, a: number, p: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), m);
  me.position.set(x, y + a / 2, z);
  return me;
}

/** Faixa no chão a partir de uma linha do meio (x, z), cortada na borda da maquete. */
function faixa(pontos: THREE.Vector2[], largura: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const dentro = (p: THREE.Vector2): THREE.Vector2 => (p.length() > RAIO - 0.02 ? p.clone().setLength(RAIO - 0.02) : p);
  pontos.forEach((p, i) => {
    const prox = pontos[Math.min(i + 1, pontos.length - 1)];
    const ant = pontos[Math.max(i - 1, 0)];
    const dir = prox.clone().sub(ant).normalize();
    const lado = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(largura / 2);
    const a = dentro(p.clone().add(lado));
    const b = dentro(p.clone().sub(lado));
    pos.push(a.x, y, a.y, b.x, y, b.y);
    if (i < pontos.length - 1) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function por<T extends THREE.Object3D>(o: T, x: number, z: number, vira = 0, y = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = vira;
  return o;
}

// Direções (rotação em y) dos bichos, que olham para +x por padrão. (As pessoas olham para +z.)
const PARA_FRENTE = -Math.PI / 2; // +z, para a câmera

// ---------- Chão, riacho e estrada ----------

function chao(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO * 0.97, 1.2, 96), material('#7b5a3c'));
  base.position.y = -0.63;
  const grama = new THREE.Mesh(new THREE.CircleGeometry(RAIO, 96), material('#8fa35e'));
  grama.rotation.x = -Math.PI / 2;
  grama.position.y = 0.001;
  g.add(base, grama);
  return g;
}

function riacho(): THREE.Mesh {
  const linha: THREE.Vector2[] = [];
  for (let z = -RAIO - 2; z <= RAIO + 2; z += 0.5) linha.push(new THREE.Vector2(riachoX(z), z));
  const m = new THREE.Mesh(faixa(linha, 1.8, 0.03), material('#5b8fb0', { roughness: 0.25, flatShading: false, side: THREE.DoubleSide }));
  // Na água se entra (primeira-pessoa.ts): ela não é piso, os pés vão até o fundo.
  m.userData.semPiso = true;
  return m;
}

/** Estrada de terra do terreiro até a estação. */
function estrada(): THREE.Mesh {
  const linha: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    linha.push(new THREE.Vector2(1.5 + 1.5 * t + 0.8 * Math.sin(t * Math.PI), 4.4 + 6.2 * t));
  }
  return new THREE.Mesh(faixa(linha, 1.6, 0.02), material('#c4a57c', { side: THREE.DoubleSide }));
}

// ---------- Construções ----------
// Modeladas no Blender (scripts/blender/fazenda.py, na pasta do site).

/** Engenho de pilões: rancho aberto; a roda d’água, no riacho, e os pilões são peças soltas, que se mexem. */
function engenho(modelos: Modelos): { grupo: THREE.Group; roda: THREE.Object3D; piloes: THREE.Object3D[] } {
  const grupo = new THREE.Group();
  const roda = modelos('roda');
  const piloes = [0, 1, 2, 3].map((i) => modelos(`pilao-${i}`));
  grupo.add(modelos('engenho'), roda, ...piloes);
  return { grupo, roda, piloes };
}

/** As três casas de colono: cada uma já vem no seu lugar em x; aqui, vão para a fileira. */
function colonia(modelos: Modelos, plantas: Modelos): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const casa = modelos(`colono-${i}`);
    casa.position.z = 8.3;
    g.add(casa);
  }
  // A roça da família: milho e bananeira, no pedaço de terra que o contrato deixava plantar.
  const pes: Pe[] = [];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) pes.push({ x: -18 + j * 0.62, z: 3.1 + i * 0.75, forma: (i + j) % 3 ? 'milho' : 'milho-2', tam: 0.8 + ((i * 3 + j) % 4) * 0.06, gira: i * 1.7 + j * 2.3 });
  for (const [x, z, forma] of [[-12.4, 6.2, 'bananeira'], [-8.8, 6.3, 'bananeira-2'], [-16.2, 9.6, 'bananeira']] as const) pes.push({ x, z, forma, tam: 0.95 });
  const roca = plantar(plantas, pes);
  roca.userData.semPiso = true;
  g.add(roca);
  return g;
}

function ferrovia(): THREE.Group {
  const g = new THREE.Group();
  const meio = Math.sqrt(RAIO * RAIO - (TRILHO_Z + 1) ** 2) - 0.2;
  // Muitos pontos ao longo da corda, para o corte na borda não entortar a faixa.
  const linha = Array.from({ length: 41 }, (_, i) => new THREE.Vector2(-meio - 0.6 + ((meio + 0.6) * 2 * i) / 40, TRILHO_Z));
  const lastro = new THREE.Mesh(faixa(linha, 2.2, 0.03), material('#9a9184', { side: THREE.DoubleSide }));
  g.add(lastro);
  const n = Math.floor((meio * 2) / 0.6);
  const dormentes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.09, 1.7), material('#5a4632'), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m.makeTranslation(-meio + 0.3 + i * 0.6, 0.08, TRILHO_Z);
    dormentes.setMatrixAt(i, m);
  }
  g.add(dormentes);
  const ferro = material('#55595e', { roughness: 0.4, metalness: 0.5 });
  for (const dz of [-0.55, 0.55]) g.add(bloco(meio * 2, 0.1, 0.08, ferro, 0, 0.12, TRILHO_Z + dz));
  // Pontilhão sobre o riacho.
  const x = riachoX(TRILHO_Z);
  for (const dz of [-0.85, 0.85]) g.add(bloco(2.6, 0.3, 0.2, material(MADEIRA), x, -0.05, TRILHO_Z + dz));
  return g;
}

/** Locomotiva a vapor (virada para +x), tênder com lenha e dois vagões. Devolve onde sai a fumaça. */
function trem(): { grupo: THREE.Group; chamine: THREE.Vector3 } {
  const g = new THREE.Group();
  const preto = material(corDe('trem'), { roughness: 0.6 });
  const vermelho = material('#8a2f24');
  const metal = material('#9aa0a6', { roughness: 0.4, metalness: 0.5 });
  const y0 = 0.2;
  // Locomotiva: chassi, caldeira, cabine, chaminé em balão (de queimar lenha) e rodas.
  g.add(bloco(4.0, 0.3, 1.3, preto, 7.0, y0 + 0.35));
  const caldeira = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 16), preto);
  caldeira.rotation.z = Math.PI / 2;
  caldeira.position.set(7.6, y0 + 1.15, 0);
  g.add(caldeira);
  g.add(bloco(0.12, 1.05, 1.05, metal, 8.93, y0 + 0.62));
  g.add(bloco(1.1, 1.6, 1.4, vermelho, 5.75, y0 + 0.65));
  g.add(bloco(1.4, 0.1, 1.6, preto, 5.75, y0 + 2.25));
  const chamine = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.14, 0.75, 12), preto);
  chamine.position.set(8.4, y0 + 2.0, 0);
  g.add(chamine, bloco(0.3, 0.3, 0.3, metal, 7.6, y0 + 1.6), bloco(0.25, 0.25, 0.25, material('#f2d27a', { emissive: '#6a5520' }), 9.0, y0 + 1.45));
  const limpaTrilhos = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.6, 4), metal);
  limpaTrilhos.rotation.set(0, Math.PI / 4, -Math.PI / 2);
  limpaTrilhos.scale.set(1, 1, 0.6);
  limpaTrilhos.position.set(9.25, y0 + 0.25, 0);
  g.add(limpaTrilhos);
  const roda = (x: number, r: number): void => {
    for (const z of [-0.58, 0.58]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.1, 16), vermelho);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, y0 + r - 0.08, z);
      g.add(w);
    }
  };
  [6.3, 7.2, 8.1].forEach((x) => roda(x, 0.42));
  // Tênder: lenha e água.
  g.add(bloco(1.8, 0.9, 1.3, preto, 4.3, y0 + 0.35));
  const lenha = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), material('#7a5636'), 12);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) {
    m.compose(new THREE.Vector3(3.7 + (i % 6) * 0.22, y0 + 1.35 + Math.floor(i / 6) * 0.17, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1));
    lenha.setMatrixAt(i, m);
  }
  g.add(lenha);
  [3.8, 4.8].forEach((x) => roda(x, 0.28));
  // Vagão fechado e vagão aberto com sacas de café.
  const madeira = material('#7a4a32');
  g.add(bloco(2.6, 1.4, 1.4, madeira, 1.8, y0 + 0.4), bloco(2.8, 0.1, 1.6, preto, 1.8, y0 + 1.8));
  g.add(bloco(2.6, 0.55, 1.4, madeira, -1.1, y0 + 0.4));
  const saca = material('#d8c8a0');
  for (let i = 0; i < 6; i++) g.add(bloco(0.7, 0.35, 0.5, saca, -1.95 + (i % 3) * 0.85, y0 + 0.95, i < 3 ? -0.3 : 0.3));
  [0.9, 2.7, -2.0, -0.2].forEach((x) => roda(x, 0.28));
  for (const x of [0.3, 3.2]) g.add(bloco(0.4, 0.1, 0.12, preto, x, y0 + 0.45));
  g.position.z = TRILHO_Z;
  return { grupo: g, chamine: new THREE.Vector3(8.4, y0 + 2.4, TRILHO_Z) };
}

// ---------- Terreiro, cafezal e mata ----------

/** Textura do café espalhado: fundo marrom com grãos mais escuros e alguns vermelhos. */
function texturaCafe(r: () => number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6b3d27';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = r();
    ctx.fillStyle = v < 0.5 ? '#4a2818' : v < 0.8 ? '#7d4a2e' : '#8e2e22';
    ctx.beginPath();
    ctx.arc(r() * 256, r() * 256, 1.5 + r() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function terreiro(r: () => number): THREE.Group {
  const g = new THREE.Group();
  g.add(bloco(11, 0.14, 8.2, material(corDe('terreiro'))));
  const mureta = material(PEDRA);
  g.add(bloco(11.3, 0.3, 0.15, mureta, 0, 0, -4.1), bloco(11.3, 0.3, 0.15, mureta, 0, 0, 4.1));
  g.add(bloco(0.15, 0.3, 8.2, mureta, -5.6, 0, 0), bloco(0.15, 0.3, 8.2, mureta, 5.6, 0, 0));
  const tex = texturaCafe(r);
  const cafe = material('#ffffff', { map: tex });
  for (const [x, z, l, p] of [
    [-2.6, -1.5, 4.4, 3.2],
    [2.6, -1.5, 4.4, 3.2],
    [-2.6, 2.3, 4.4, 2.6],
  ]) {
    const camada = new THREE.Mesh(new THREE.PlaneGeometry(l, p), cafe);
    camada.rotation.x = -Math.PI / 2;
    camada.position.set(x, 0.15, z);
    g.add(camada);
  }
  // Montes de café juntados no fim do dia.
  const monte = material('#4f2c1c');
  for (const [x, z, s] of [
    [2.0, 2.4, 1],
    [3.4, 2.0, 0.8],
    [4.2, 3.0, 0.7],
  ]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 0.6 * s, 10), monte);
    c.position.set(x, 0.14 + 0.3 * s, z);
    g.add(c);
  }
  g.position.z = 0.3;
  return g;
}

// Colunas do cafezal (as fileiras descem em direção à câmera).
const COLUNAS = Array.from({ length: 10 }, (_, k) => -17.5 + k * 1.3);
const dentroDoCafezal = (x: number, z: number): boolean => x <= -5.4 && z <= -6 && x * x + z * z < 18 * 18;

function cafezal(r: () => number, plantas: Modelos, troncos: Fazenda['pes']): THREE.Group {
  const pes: Pe[] = [];
  for (const x of COLUNAS)
    for (let z = -18; z <= -6; z += 0.95) {
      if (!dentroDoCafezal(x, z)) continue;
      const p = { x: x + (r() - 0.5) * 0.1, z };
      pes.push({ ...p, forma: escolher(r, [['cafeeiro', 3], ['cafeeiro-2', 2], ['cafeeiro-3', 1]]), tam: 0.72 + r() * 0.16 });
      troncos.push({ ...p, r: 0.4 });
    }
  const g = plantar(plantas, pes, r);
  g.userData.semPiso = true;
  return g;
}

/** Onde não nasce mato: construções, terreiro, estrada, trilhos, riacho, colônia e cafezal. */
const OCUPADO: [number, number, number, number][] = [
  [-6, 6, -12.2, 5], // casa-grande e terreiro
  [-12.9, -6.3, -4.6, 5.4], // senzala
  [5.6, 10.4, -7.3, -1.1], // tulha
  [5.4, 13.2, -0.2, 6.2], // engenho
  [0, 5.8, 4, 11], // estrada
  [-0.6, 8.2, 9.6, 13.6], // estação
  [-20, 20, 12.9, 16.1], // trilhos
  [-18.6, -5, 2.4, 11.8], // colônia e a roça dela
];
const chaoLivre = (x: number, z: number): boolean =>
  Math.hypot(x, z) < RAIO - 0.5 && Math.abs(x - riachoX(z)) > 1.3 && !(x <= -4.8 && z <= -5.4 && Math.hypot(x, z) < 18.6) && !OCUPADO.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);

function mata(r: () => number, plantas: Modelos, troncos: Fazenda['pes']): THREE.Group {
  const g = new THREE.Group();
  const lugares: THREE.Vector3[] = [];
  const pode = (x: number, z: number): boolean => {
    const d = Math.hypot(x, z);
    if (d > RAIO - 0.8) return false;
    if (Math.abs(x - riachoX(z)) < 1.5) return false;
    if (dentroDoCafezal(x, z) && d < 18.3) return false;
    if (z < -12.5 && x > -4.5) return true; // atrás da casa-grande
    if (x > 13.4 && z < -1) return true; // do outro lado do riacho, no fundo
    return d > 18.3 && z < -2;
  };
  for (let tentativa = 0; lugares.length < 95 && tentativa < 8000; tentativa++) {
    const a = r() * Math.PI * 2;
    const d = 12 + Math.sqrt(r()) * 8;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (!pode(x, z)) continue;
    if (x > -4 && x < 4 && z > -15.5) continue; // clareira das árvores derrubadas
    if (lugares.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 1.4)) continue;
    lugares.push(new THREE.Vector3(x, 0, z));
  }
  const pes: Pe[] = lugares.map((p) => {
    troncos.push({ x: p.x, z: p.z, r: 0.45 });
    return { x: p.x, z: p.z, forma: escolher(r, [['jequitiba', 4], ['jequitiba-2', 4], ['embauba', 2], ['palmito-jucara', 2]]), tam: 0.66 + r() * 0.34, alto: 0.92 + r() * 0.2 };
  });
  // Arbustos na beira da mata; capim e flores pelo campo.
  const espalhar = (n: number, forma: () => string, tam: () => number, serve: (x: number, z: number) => boolean): void => {
    for (let k = 0, t = 0; k < n && t < 5000; t++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * RAIO;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (!chaoLivre(x, z) || !serve(x, z)) continue;
      pes.push({ x, z, forma: forma(), tam: tam() });
      k++;
    }
  };
  const naClareira = (x: number, z: number): boolean => Math.hypot(x - 0.5, z + 13.6) < 2.8;
  espalhar(34, () => escolher(r, [['arbusto', 2], ['arbusto-2', 3], ['arbusto-3', 1]]), () => 0.6 + r() * 0.45, (x, z) => !naClareira(x, z) && lugares.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6));
  espalhar(120, () => escolher(r, [['capim-baixo', 3], ['capim-baixo-2', 3], ['flores-do-mato', 1]]), () => 0.9 + r() * 0.6, (x, z) => !naClareira(x, z));
  // Clareira: tocos das árvores derrubadas e terra queimada, para abrir mais cafezal.
  const queimada = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), material('#4a4038'));
  queimada.rotation.x = -Math.PI / 2;
  queimada.position.set(0.5, 0.012, -13.6);
  g.add(queimada);
  for (const [x, z] of [
    [-1, -13],
    [0.6, -12.6],
    [1.9, -13.9],
    [-0.2, -14.6],
    [1.2, -15.2],
  ])
    pes.push({ x, z, forma: 'toco', tam: 0.75 + r() * 0.3 });
  pes.push({ x: 0.5, z: -13.7, forma: 'tronco-caido', tam: 0.8, gira: 0.5 });
  g.add(plantar(plantas, pes, r));
  g.userData.semPiso = true;
  return g;
}

// ---------- Pessoas e animais ----------

interface Gente {
  pecas: PecaPronta[];
  animar(t: number, mover: boolean): void;
}

function gente(comum: THREE.Group, escravidao: THREE.Group, colonos: THREE.Group, carro: THREE.Group): Gente {
  const pecas: PecaPronta[] = [];
  const sobre = (b: Boneco): THREE.Vector3 => acima(b).add(b.grupo.position);

  // ----- Nas duas épocas -----
  const fazendeiro = criarFazendeiro({ chapeu: 'feltro' });
  comVara(fazendeiro, 0.92, 0.9, '#2e1d12', 0.016);
  comum.add(por(fazendeiro.grupo, 1.9, -4.2));
  pecas.push({ id: 'fazendeiro', objeto: fazendeiro.grupo, ancora: acima(fazendeiro, 0.6) });

  const carreiro = homemEscravizado({ pele: PELE_NEGRA[3], calca: '#8a7a60', chapeu: 'palha' });
  comVara(carreiro, 2.3, 1.12, '#7a5a3a');
  comum.add(por(carreiro.grupo, 0.4, 8.9, 0.3));
  pecas.push({ id: 'carreiro', objeto: carreiro.grupo, ancora: acima(carreiro, 0.6) });

  const maquinista = criarMaquinista({ movimento: 'acenar' });
  comum.add(por(maquinista.grupo, 6.6, 13.2, 0, 0.4));
  pecas.push({ id: 'maquinista', objeto: maquinista.grupo, ancora: acima(maquinista, 0.6) });

  // ----- Até 1888 -----
  // Dois tiram os frutos dos galhos; a mulher leva o balaio cheio na cabeça.
  const colheita = new THREE.Group();
  const colhedores = [
    homemEscravizado({ chapeu: 'palha' }),
    mulherEscravizada(),
    homemEscravizado({ pele: PELE_NEGRA[2], camisa: '#d8ccb0', calca: '#a89878', chapeu: 'feltro' }),
  ];
  const colhe = [colhendo(colhedores[0]), colhendo(colhedores[2])];
  const b1 = balaioCheio();
  b1.position.y = 0.14;
  naCabeca(colhedores[1], b1, 0.24, 0.2, ['e', 'd']);
  const b2 = balaioCheio();
  b2.position.set(-6.75, 0.14, -7.55);
  colheita.add(por(colhedores[0].grupo, -6.45, -8.6, Math.PI / 2), por(colhedores[1].grupo, -7.75, -10.2), por(colhedores[2].grupo, -9.05, -8.2, -Math.PI / 2), b2);
  escravidao.add(colheita);
  pecas.push({ id: 'escravizados', objeto: colheita, ancora: sobre(colhedores[1]).add(new THREE.Vector3(0, 0.4, 0)) });

  const noTerreiro = new THREE.Group();
  const rodeiros = [homemEscravizado({ pele: PELE_NEGRA[1], chapeu: 'feltro' }), mulherEscravizada({ pele: PELE_NEGRA[2], saia: '#8a5a4a' })];
  noTerreiro.add(por(rodeiros[0].grupo, -2.6, -1.1, 0, 0.14), por(rodeiros[1].grupo, 2.6, -1.4, Math.PI, 0.14));
  escravidao.add(noTerreiro);
  pecas.push({ id: 'trabalho-terreiro', objeto: noTerreiro, ancora: sobre(rodeiros[0]) });

  const cozinheira = mulherEscravizada({
    pele: PELE_NEGRA[1],
    corpo: 'gordo',
    chapeu: 'turbante',
    saia: '#b5583c',
    lenco: corDe('cozinheira'),
    pecas: ['avental', 'colar'],
    cores: { avental: '#efe6d2', colar: '#c8412f' },
  });
  const pote = new THREE.Group();
  const barro = new THREE.MeshStandardMaterial({ color: '#a0583a', roughness: 0.8, flatShading: true });
  pote.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), barro));
  const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.09, 10), barro);
  boca.position.y = 0.19;
  pote.add(boca);
  pote.position.y = 0.15;
  naCabeca(cozinheira, pote, 0.19, 0.14);
  escravidao.add(por(cozinheira.grupo, -5.2, -4.4));
  pecas.push({ id: 'cozinheira', objeto: cozinheira.grupo, ancora: acima(cozinheira, 0.75) });

  const feitor = criarFeitor();
  comVara(feitor, 1.25, 1.0);
  escravidao.add(por(feitor.grupo, -4.6, 2.9, 1.2, 0.14));
  pecas.push({ id: 'feitor', objeto: feitor.grupo, ancora: acima(feitor, 0.6) });

  const tropeiro = criarTropeiro();
  comVara(tropeiro, 1.7, 1.05, '#7a5a3a');
  escravidao.add(por(tropeiro.grupo, -4.4, 12.5, Math.PI / 2));
  pecas.push({ id: 'tropeiro', objeto: tropeiro.grupo, ancora: acima(tropeiro, 0.6) });

  // Trilha da tropa, chegando à estação.
  const trilha: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    trilha.push(new THREE.Vector2(-14 + 13 * t, 10.6 + 2 * t - 0.6 * Math.sin(t * Math.PI)));
  }
  escravidao.add(new THREE.Mesh(faixa(trilha, 1.2, 0.015), material('#bfa27c', { side: THREE.DoubleSide })));
  const tropa = new THREE.Group();
  const mulas: Bicho[] = [mula(), mula('#6a4a36'), mula('#8a6a50')];
  mulas.forEach((mu, i) => {
    mu.grupo.scale.setScalar(1.25);
    tropa.add(por(mu.grupo, -6.0 - i * 1.7, 12.2 - i * 0.3, 0.12));
  });
  escravidao.add(tropa);
  pecas.push({ id: 'mulas', objeto: tropa, ancora: new THREE.Vector3(-7.7, 2.2, 11.9) });

  // ----- Depois de 1888 -----
  const familia = new THREE.Group();
  const pai = trabalhadorLivre({ chapeu: 'feltro', pecas: ['bigode', 'bochecha'] });
  const mae = colona();
  const filho = filhoDeColono(1.2, '#c9a04a', '#6a4a2a');
  colhe.push(colhendo(pai), colhendo(mae));
  const b3 = balaioCheio();
  b3.scale.setScalar(0.8);
  b3.position.set(0, 0.62, 0.3);
  filho.grupo.add(b3);
  for (const l of ['e', 'd'] as const) filho.segurar(l, filho.grupo, l === 'e' ? 0.18 : -0.18, 0.6, 0.28);
  familia.add(por(pai.grupo, -6.45, -8.6, Math.PI / 2), por(mae.grupo, -9.05, -8.2, -Math.PI / 2), por(filho.grupo, -7.75, -9.4));
  colonos.add(familia);
  pecas.push({ id: 'colonos', objeto: familia, ancora: sobre(filho).add(new THREE.Vector3(0, 0.6, 0)) });

  const administrador = trabalhadorLivre({
    pele: '#d8a882',
    camisa: '#cfd8dc',
    calca: '#5a5048',
    chapeu: 'feltro',
    pecas: ['bigode', 'gravata'],
    cores: { cabelo: '#3a2a20', chapeu: '#6b5a40' },
  });
  const caderno = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.035), new THREE.MeshStandardMaterial({ color: '#3a4a6a' }));
  caderno.position.set(0.1, 1.08, 0.36);
  caderno.rotation.x = -0.9;
  administrador.grupo.add(caderno);
  administrador.segurar('e', caderno, 0.1, -0.06, -0.02);
  const lapis = administrador.segurar('d', caderno, -0.04, 0.03, 0.05);
  administrador.girar('cabeca', 0.3);
  colonos.add(por(administrador.grupo, 4.6, 3.0, 0.6, 0.14));
  pecas.push({ id: 'administrador', objeto: administrador.grupo, ancora: acima(administrador, 0.6) });

  const camaradas = new THREE.Group();
  const cam = [
    trabalhadorLivre({ pele: PELE_NEGRA[3], camisa: '#b8c4a0', calca: '#6a5a48', chapeu: 'palha', cores: { cabelo: '#1a1411' } }),
    trabalhadorLivre({ pele: '#c8946a', camisa: '#d8b890', calca: '#4a4a52', chapeu: 'palha', cores: { cabelo: '#2a1e16' } }),
  ];
  camaradas.add(por(cam[0].grupo, -2.6, -1.1, 0, 0.14), por(cam[1].grupo, 2.6, -1.4, Math.PI, 0.14));
  colonos.add(camaradas);
  pecas.push({ id: 'camarada', objeto: camaradas, ancora: sobre(cam[0]) });

  // ----- Animais -----
  const bois = [boi(), boi('#8a6a52')];
  bois.forEach((b, i) => carro.add(por(b.grupo, 2.35, i === 0 ? -0.45 : 0.45)));
  const canga = bloco(0.15, 0.12, 1.5, material('#5a3e28'), 2.9, 1.15, 0);
  carro.add(canga);
  pecas.push({ id: 'bois', objeto: carro, ancora: new THREE.Vector3(2.4, 1.9, 0) });

  const cav = cavalo();
  comum.add(por(cav.grupo, 5.5, -4.6, PARA_FRENTE));
  pecas.push({ id: 'cavalo', objeto: cav.grupo, ancora: new THREE.Vector3(0, 2.1, 0) });

  const galinheiro = new THREE.Group();
  const galinhas: Bicho[] = ['#e8dcc0', '#8a4a2a', '#e8dcc0', '#2a2622'].map((c) => galinha(c));
  const lugaresG = [
    [-5.0, 5.3, 0.3],
    [-4.3, 6.1, 2.4],
    [-5.6, 6.4, -1.2],
    [-4.7, 6.9, 1.0],
  ];
  galinhas.forEach((ga, i) => {
    ga.grupo.scale.setScalar(1.6);
    galinheiro.add(por(ga.grupo, lugaresG[i][0], lugaresG[i][1], lugaresG[i][2]));
  });
  comum.add(galinheiro);
  pecas.push({ id: 'galinhas', objeto: galinheiro, ancora: new THREE.Vector3(-4.9, 1.2, 6.0) });

  const cao = cachorro();
  cao.grupo.scale.setScalar(2.2);
  comum.add(por(cao.grupo, 4.4, 5.6, -0.8));
  pecas.push({ id: 'cachorro', objeto: cao.grupo, ancora: new THREE.Vector3(0, 0.75, 0) });

  const rodos = [...rodeiros, ...cam].map(comRodo);
  return {
    pecas,
    animar: (t, mover) => {
      const s = (f: number, fase = 0): number => (mover ? Math.sin(t * f + fase) : 0);
      // Rodo indo e vindo no terreiro; mãos nos galhos do café.
      rodos.forEach((f, i) => f(s(2, i)));
      colhe.forEach((f, i) => f(s(3, i * 1.7)));
      lapis.position.x = -0.04 + s(6) * 0.03;
      // Bichos: rabos, cabeças, galinhas ciscando.
      for (const b of [...bois, ...mulas, cav]) b.rabo.rotation.x = s(1.6, b.grupo.position.x) * 0.35;
      cav.cabeca.rotation.z = mover ? -0.25 - Math.max(0, Math.sin(t * 0.5)) * 0.5 : 0;
      mulas.forEach((mu, i) => (mu.cabeca.rotation.z = s(1.3, i) * 0.12));
      galinhas.forEach((ga, i) => (ga.cabeca.rotation.z = mover && Math.sin(t * 5 + i * 2.1) > 0.55 ? -0.9 : 0));
      cao.rabo.rotation.x = s(12) * 0.5;
    },
  };
}

/** Balaio com os frutos maduros até a beira. */
function balaioCheio(): THREE.Group {
  const g = new THREE.Group();
  const frutos = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 1), material('#b3262e'));
  frutos.scale.y = 0.4;
  frutos.position.y = 0.1;
  g.add(balaio(), frutos);
  return g;
}

/** Carro de boi (virado para +x) com sacas de café. Os bois entram depois, em gente(). */
function carroDeBoi(): THREE.Group {
  const g = new THREE.Group();
  const madeira = material('#7a5636');
  g.add(bloco(1.7, 0.12, 1.1, madeira, 0, 0.75));
  for (const z of [-0.6, 0.6]) {
    const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14), material('#5a3e28'));
    roda.rotation.x = Math.PI / 2;
    roda.position.set(0, 0.55, z);
    g.add(roda);
    g.add(bloco(1.7, 0.4, 0.05, madeira, 0, 0.87, z * 0.92));
  }
  const cabecalho = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), madeira);
  cabecalho.rotation.z = Math.PI / 2 - 0.12;
  cabecalho.position.set(1.9, 0.95, 0);
  g.add(cabecalho);
  const saca = material('#d8c8a0');
  for (let i = 0; i < 4; i++) g.add(bloco(0.7, 0.35, 0.45, saca, i < 2 ? -0.38 : 0.38, 0.87, i % 2 ? 0.24 : -0.24));
  g.add(bloco(0.7, 0.35, 0.45, saca, 0, 1.22, 0));
  return g;
}

export function criarFazenda(modelos: Modelos, plantas: Modelos): Fazenda {
  const r = sorteio(91);
  const pes: Fazenda['pes'] = [];
  const comum = new THREE.Group();
  const escravidao = new THREE.Group();
  const colonos = new THREE.Group();
  comum.add(chao());
  const pecas: PecaPronta[] = [];
  const add = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3, onde = comum): void => {
    onde.add(objeto);
    pecas.push({ id, objeto, ancora });
  };

  comum.add(riacho(), estrada());
  add('casa-grande', por(modelos('casa-grande'), 0, -8.5), new THREE.Vector3(0, 7.6, 0));
  add('terreiro', terreiro(r), new THREE.Vector3(-1.2, 0.6, 1.0));
  add('senzala', por(modelos('senzala'), -9.6, 0.6, Math.PI / 2), new THREE.Vector3(0, 3.6, 0));
  add('tulha', por(modelos('tulha'), 8.0, -4.6, -0.15), new THREE.Vector3(0, 6.0, 0));
  const eng = engenho(modelos);
  add('engenho', por(eng.grupo, 8.4, 2.2), new THREE.Vector3(0, 3.9, 0));
  add('cafezal', cafezal(r, plantas, pes), new THREE.Vector3(-12.3, 2.2, -12));
  add('mata', mata(r, plantas, pes), new THREE.Vector3(6, 5, -15.5));
  add('colonia', colonia(modelos, plantas), new THREE.Vector3(-10.6, 3.3, 8.3), colonos);
  add('estacao', por(modelos('estacao'), 3.8, 11.5), new THREE.Vector3(2.0, 4.3, 0));
  add('ferrovia', ferrovia(), new THREE.Vector3(-9.5, 0.7, TRILHO_Z));
  const t = trem();
  add('trem', t.grupo, new THREE.Vector3(7.2, 3.2, 0));

  const carro = por(carroDeBoi(), 2.65, 6.2, PARA_FRENTE + 0.25);
  comum.add(carro);
  const g = gente(comum, escravidao, colonos, carro);
  pecas.push(...g.pecas);

  // Fumaça da locomotiva: bolinhas que sobem e somem (não são clicáveis).
  const fumaca = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: '#e4e2de', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false }));
    comum.add(m);
    return m;
  });

  return {
    comum,
    escravidao,
    colonos,
    pecas,
    pes,
    animar: (dt, tempo, mover) => {
      g.animar(tempo, mover);
      moverGente(dt, mover);
      eng.roda.rotation.x = mover ? -tempo * 0.8 : 0; // a água cai por cima, vinda da frente
      eng.piloes.forEach((p, i) => {
        const fase = (tempo * 0.8 * 2 + i * 0.5) % 2;
        p.position.y = 1.3 + (mover && fase < 1 ? Math.sin(fase * Math.PI) * 0.35 : 0);
      });
      fumaca.forEach((f, i) => {
        const fase = ((mover ? tempo * 0.22 : 0) + i / fumaca.length) % 1;
        f.position.set(t.chamine.x - fase * 1.6, t.chamine.y + fase * 2.6, t.chamine.z - fase * 0.6);
        f.scale.setScalar(0.5 + fase * 1.6);
        (f.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - fase);
      });
    },
  };
}
