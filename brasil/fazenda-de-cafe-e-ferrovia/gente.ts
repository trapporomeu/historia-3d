/**
 * Pessoas e animais da fazenda, em estilo simples (bonecos de formas básicas).
 * Cada boneco tem os próprios materiais, para acender sozinho quando é
 * escolhido. Fora de escala: gente e bichos estão maiores do que seriam ao lado
 * das construções, para dar para ver.
 */
import * as THREE from 'three';

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, ...extra });

function malha(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  return me;
}

export interface Boneco {
  grupo: THREE.Group;
  /** Parte já na escala da pessoa: prenda aqui chapéu, balaio etc. */
  corpo: THREE.Group;
  bracoE: THREE.Group;
  bracoD: THREE.Group;
  maoD: THREE.Group;
  maoE: THREE.Group;
  altura: number;
}

export interface OpcoesBoneco {
  altura?: number;
  pele?: string;
  camisa?: string;
  calca?: string;
  /** Saia ou vestido comprido (cobre as pernas). */
  saia?: string;
  /** Mangas compridas, da cor da camisa. */
  mangas?: boolean;
  chapeu?: string;
  /** Lenço amarrado na cabeça. */
  lenco?: string;
  /** Boné de pala (maquinista). */
  bone?: string;
  cabelo?: string;
  /** Cor do sapato ou da bota; sem ela, descalço. Os escravizados eram proibidos de usar sapato. */
  sapato?: string;
  /** Sorrindo. O normal é sério: a fazenda mostra trabalho forçado. */
  sorri?: boolean;
  /** Sentado: coxas para a frente e canelas para baixo (o banco fica a 0,46 da altura). */
  sentado?: boolean;
}

// ---------- O boneco: poucos polígonos e faces retas (low poly) ----------
// Cabeça grande, tronco de ovo, ombros redondos e membros finos. Frente = +z.

/** Tronco em forma de ovo (mais largo na barriga), um pouco achatado de frente para trás. */
function tronco(m: THREE.Material): THREE.Mesh {
  const p = [[0.001, 0.43], [0.12, 0.45], [0.172, 0.53], [0.188, 0.62], [0.172, 0.74], [0.12, 0.85], [0.001, 0.9]];
  const t = new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 12), m);
  t.scale.z = 0.92;
  return t;
}

/** Cabeça com pescoço, olhos, nariz e boca (séria ou sorrindo). Centro em y = 1.03, raio 0.155. */
function cabeca(corpo: THREE.Group, pele: THREE.Material, sorri: boolean): void {
  const olho = mat('#1c1714', { roughness: 0.4 });
  corpo.add(malha(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 6), pele, 0, 0.89, 0));
  corpo.add(malha(new THREE.IcosahedronGeometry(0.155, 2), pele, 0, 1.03, 0));
  for (const x of [-0.055, 0.055]) corpo.add(malha(new THREE.IcosahedronGeometry(0.02, 0), olho, x, 1.045, 0.138));
  corpo.add(malha(new THREE.IcosahedronGeometry(0.024, 0), pele, 0, 1.01, 0.152));
  const boca = sorri
    ? malha(new THREE.TorusGeometry(0.036, 0.006, 4, 8, Math.PI), olho, 0, 0.985, 0.146)
    : malha(new THREE.BoxGeometry(0.052, 0.01, 0.014), olho, 0, 0.965, 0.139);
  if (sorri) boca.rotation.set(0.3, 0, Math.PI);
  corpo.add(boca);
}

/** Calota facetada sobre a cabeça (cabelo ou lenço), inclinada para trás para deixar os olhos livres. */
function calota(m: THREE.Material, ate = 0.5): THREE.Mesh {
  const c = malha(new THREE.SphereGeometry(0.168, 10, 5, 0, Math.PI * 2, 0, Math.PI * ate), m, 0, 1.045, -0.012);
  c.rotation.x = -0.38;
  return c;
}

/** Pé (descalço, na cor da pele) ou sapato, na ponta da canela. */
const pe = (m: THREE.Material): THREE.Mesh => malha(new THREE.BoxGeometry(0.095, 0.055, 0.16), m, 0, -0.205, 0.025);

/** Braço que gira no ombro: ombro redondo, braço fino e mão. */
function braco(corpo: THREE.Group, lado: number, manga: THREE.Material, antebraco: THREE.Material, pele: THREE.Material, ombroR = 0.075): [THREE.Group, THREE.Group] {
  const ombro = new THREE.Group();
  ombro.position.set(lado * 0.21, 0.82, 0);
  ombro.add(malha(new THREE.SphereGeometry(ombroR, 8, 6), manga, -lado * 0.02, -0.005, 0));
  ombro.add(malha(new THREE.CylinderGeometry(0.042, 0.036, 0.36, 8), antebraco, 0, -0.22, 0));
  ombro.add(malha(new THREE.IcosahedronGeometry(0.048, 1), pele, 0, -0.425, 0));
  const mao = new THREE.Group();
  mao.position.y = -0.42;
  ombro.add(mao);
  corpo.add(ombro);
  return [ombro, mao];
}

/** Pessoa: pernas, tronco, cabeça e braços que giram no ombro. Base no chão (y = 0). */
export function boneco(o: OpcoesBoneco = {}): Boneco {
  const altura = o.altura ?? 1.75;
  const pele = mat(o.pele ?? '#8a5a3c');
  const camisa = mat(o.camisa ?? '#e8e0cf');
  const calca = mat(o.calca ?? (o.saia ? (o.pele ?? '#8a5a3c') : '#6d6250'));
  const sapato = o.sapato ? mat(o.sapato, { roughness: 0.6 }) : pele;
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.scale.setScalar(altura);
  g.add(corpo);

  // Pernas: quadril > coxa > joelho > canela, para poder sentar.
  const pernas = o.saia ? mat(o.saia) : calca;
  for (const x of [-0.075, 0.075]) {
    const quadril = new THREE.Group();
    quadril.position.set(x, 0.46, 0);
    quadril.add(malha(new THREE.CylinderGeometry(o.saia ? 0.085 : 0.068, 0.058, 0.23, 6), pernas, 0, -0.115, 0));
    const joelho = new THREE.Group();
    joelho.position.y = -0.23;
    joelho.add(malha(new THREE.CylinderGeometry(0.058, 0.05, 0.21, 6), o.saia && !o.sentado ? pernas : calca, 0, -0.1, 0));
    joelho.add(pe(sapato));
    quadril.add(joelho);
    if (o.sentado) {
      quadril.rotation.x = -Math.PI / 2;
      joelho.rotation.x = Math.PI / 2;
    }
    corpo.add(quadril);
  }
  if (o.saia && !o.sentado) corpo.add(malha(new THREE.CylinderGeometry(0.15, 0.24, 0.5, 8), mat(o.saia), 0, 0.27, 0));
  if (o.saia && o.sentado) {
    const colo = malha(new THREE.BoxGeometry(0.3, 0.1, 0.3), mat(o.saia), 0, 0.46, 0.12);
    corpo.add(colo, malha(new THREE.CylinderGeometry(0.15, 0.2, 0.46, 8, 1, true), mat(o.saia), 0, 0.23, 0.24));
  }
  corpo.add(tronco(camisa));
  if (!o.saia) {
    // Cós da calça, por cima da barra da camisa.
    const cos = malha(new THREE.CylinderGeometry(0.182, 0.13, 0.11, 12), calca, 0, 0.485, 0);
    cos.scale.z = 0.93;
    corpo.add(cos);
  }
  cabeca(corpo, pele, o.sorri ?? false);
  if (o.lenco) {
    corpo.add(calota(mat(o.lenco), 0.55));
  } else if (!o.chapeu) {
    corpo.add(calota(mat(o.cabelo ?? '#1d1712')));
  }
  if (o.chapeu) {
    const m = mat(o.chapeu);
    corpo.add(malha(new THREE.CylinderGeometry(0.29, 0.29, 0.022, 10), m, 0, 1.12, 0));
    corpo.add(malha(new THREE.CylinderGeometry(0.125, 0.155, 0.15, 8), m, 0, 1.2, 0));
  }
  if (o.bone) {
    const m = mat(o.bone);
    corpo.add(malha(new THREE.CylinderGeometry(0.155, 0.165, 0.1, 8), m, 0, 1.13, 0));
    corpo.add(malha(new THREE.BoxGeometry(0.18, 0.018, 0.11), m, 0, 1.09, 0.18));
  }

  // Manga curta cobre só o ombro; comprida vai até a mão.
  const [bracoE, maoE] = braco(corpo, -1, camisa, o.mangas ? camisa : pele, pele);
  const [bracoD, maoD] = braco(corpo, 1, camisa, o.mangas ? camisa : pele, pele);
  return { grupo: g, corpo, bracoE, bracoD, maoE, maoD, altura };
}

/** Ponto um pouco acima da cabeça, no espaço do grupo do boneco (para o rótulo). */
export const acima = (b: Boneco): THREE.Vector3 => new THREE.Vector3(0, b.altura * 1.2 + 0.2, 0);

/** Rodo de madeira para espalhar e virar o café no terreiro. */
export function rodo(): THREE.Group {
  const g = new THREE.Group();
  const m = mat('#8a6a44');
  g.add(malha(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 4), m, 0, -0.5, 0));
  g.add(malha(new THREE.BoxGeometry(0.42, 0.08, 0.03), m, 0, -1.05, 0));
  return g;
}

/** Balaio (cesto de taquara) para carregar o café colhido. */
export function balaio(cor = '#b08850'): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.22, 10, 1, true), mat(cor, { side: THREE.DoubleSide }));
}

export function vara(comprimento: number, cor = '#6b4a2b'): THREE.Mesh {
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, comprimento, 4), mat(cor));
  v.position.y = -comprimento / 2 + 0.1;
  return v;
}

// ---------- Animais ----------

export interface Bicho {
  grupo: THREE.Group;
  rabo: THREE.Group;
  cabeca: THREE.Group;
}

interface OpcoesQuadrupede {
  cor: string;
  corEscura?: string;
  comprimento: number;
  alturaPernas: number;
  grossura: number;
  orelhas: number;
  chifres?: boolean;
  crina?: string;
  cupim?: boolean;
}

/** Animal de quatro patas olhando para +x, com cabeça e rabo móveis. */
function quadrupede(o: OpcoesQuadrupede): Bicho {
  const g = new THREE.Group();
  const m = mat(o.cor);
  const escuro = mat(o.corEscura ?? '#2b2119');
  const yCorpo = o.alturaPernas + o.grossura * 0.75;
  const corpo = malha(new THREE.CapsuleGeometry(o.grossura, o.comprimento, 4, 10), m, 0, yCorpo, 0);
  corpo.rotation.z = Math.PI / 2;
  g.add(corpo);
  if (o.cupim) g.add(malha(new THREE.SphereGeometry(o.grossura * 0.5, 8, 6), m, o.comprimento * 0.32, yCorpo + o.grossura * 0.8, 0));
  const meio = o.comprimento / 2;
  for (const [x, z] of [
    [meio * 0.85, o.grossura * 0.5],
    [meio * 0.85, -o.grossura * 0.5],
    [-meio * 0.85, o.grossura * 0.5],
    [-meio * 0.85, -o.grossura * 0.5],
  ]) {
    g.add(malha(new THREE.CylinderGeometry(o.grossura * 0.22, o.grossura * 0.18, o.alturaPernas + 0.1, 6), m, x, (o.alturaPernas + 0.1) / 2, z));
    g.add(malha(new THREE.CylinderGeometry(o.grossura * 0.2, o.grossura * 0.22, 0.06, 6), escuro, x, 0.03, z));
  }
  // Cabeça presa num "pescoço" que gira (para baixar e levantar).
  const cabeca = new THREE.Group();
  cabeca.position.set(meio + o.grossura * 0.4, yCorpo + o.grossura * 0.3, 0);
  const pescoco = malha(new THREE.CylinderGeometry(o.grossura * 0.42, o.grossura * 0.6, o.grossura * 1.9, 8), m, o.grossura * 0.35, o.grossura * 0.6, 0);
  pescoco.rotation.z = -0.65;
  cabeca.add(pescoco);
  const cranio = malha(new THREE.BoxGeometry(o.grossura * 1.5, o.grossura * 0.7, o.grossura * 0.75), m, o.grossura * 1.2, o.grossura * 1.25, 0);
  cranio.rotation.z = -0.35;
  cabeca.add(cranio);
  cabeca.add(malha(new THREE.BoxGeometry(o.grossura * 0.4, o.grossura * 0.5, o.grossura * 0.7), escuro, o.grossura * 1.85, o.grossura * 1.0, 0));
  for (const z of [-1, 1]) {
    const orelha = malha(new THREE.ConeGeometry(o.grossura * 0.14, o.orelhas, 4), m, o.grossura * 0.7, o.grossura * 1.65 + o.orelhas / 2, z * o.grossura * 0.25);
    orelha.rotation.x = z * 0.35;
    cabeca.add(orelha);
    if (o.chifres) {
      const chifre = malha(new THREE.ConeGeometry(o.grossura * 0.1, o.grossura * 0.9, 5), mat('#e6dcc4'), o.grossura * 0.8, o.grossura * 1.75, z * o.grossura * 0.55);
      chifre.rotation.x = z * 1.0;
      cabeca.add(chifre);
    }
  }
  if (o.crina) {
    const crina = malha(new THREE.BoxGeometry(o.grossura * 1.6, o.grossura * 0.3, o.grossura * 0.12), mat(o.crina), o.grossura * 0.2, o.grossura * 1.05, 0);
    crina.rotation.z = -0.65;
    cabeca.add(crina);
  }
  g.add(cabeca);
  const rabo = new THREE.Group();
  rabo.position.set(-meio - o.grossura * 0.8, yCorpo + o.grossura * 0.2, 0);
  rabo.add(malha(new THREE.CylinderGeometry(o.grossura * 0.08, o.grossura * 0.18, o.alturaPernas * 0.9, 5), o.crina ? mat(o.crina) : m, 0, -o.alturaPernas * 0.42, 0));
  rabo.rotation.z = -0.25;
  g.add(rabo);
  return { grupo: g, rabo, cabeca };
}

export const cavalo = (cor = '#5a3a28'): Bicho =>
  quadrupede({ cor, comprimento: 0.75, alturaPernas: 0.72, grossura: 0.24, orelhas: 0.11, crina: '#211a15' });

export function mula(cor = '#7a5a42'): Bicho {
  const b = quadrupede({ cor, comprimento: 0.62, alturaPernas: 0.62, grossura: 0.22, orelhas: 0.24, crina: '#3a2a1e' });
  // Cangalha com dois volumes (sacos de café), um de cada lado do lombo.
  const pano = malha(new THREE.BoxGeometry(0.5, 0.05, 0.5), mat('#8a3a2a'), 0, 1.07, 0);
  b.grupo.add(pano);
  for (const z of [-1, 1]) b.grupo.add(malha(new THREE.BoxGeometry(0.42, 0.34, 0.2), mat('#d8c8a0'), 0, 0.92, z * 0.3));
  return b;
}

export const boi = (cor = '#a8896a'): Bicho =>
  quadrupede({ cor, comprimento: 0.85, alturaPernas: 0.55, grossura: 0.33, orelhas: 0.1, chifres: true, cupim: true });

export function cachorro(cor = '#b98a55'): Bicho {
  const b = quadrupede({ cor, comprimento: 0.3, alturaPernas: 0.24, grossura: 0.11, orelhas: 0.09 });
  b.rabo.rotation.z = 0.9;
  return b;
}

export function galinha(cor = '#e8dcc0'): Bicho {
  const g = new THREE.Group();
  const m = mat(cor);
  const corpo = malha(new THREE.SphereGeometry(0.16, 8, 6), m, 0, 0.26, 0);
  corpo.scale.set(1.25, 1, 0.9);
  g.add(corpo);
  const cabeca = new THREE.Group();
  cabeca.position.set(0.16, 0.36, 0);
  cabeca.add(malha(new THREE.SphereGeometry(0.075, 7, 5), m, 0.02, 0.06, 0));
  const bico = malha(new THREE.ConeGeometry(0.025, 0.06, 4), mat('#e0a030'), 0.1, 0.05, 0);
  bico.rotation.z = -Math.PI / 2;
  cabeca.add(bico, malha(new THREE.BoxGeometry(0.05, 0.05, 0.015), mat('#c8282a'), 0.02, 0.13, 0));
  g.add(cabeca);
  const rabo = new THREE.Group();
  rabo.position.set(-0.17, 0.32, 0);
  const penas = malha(new THREE.ConeGeometry(0.07, 0.18, 4), m, 0, 0.06, 0);
  penas.rotation.z = 0.5;
  rabo.add(penas);
  g.add(rabo);
  for (const z of [-0.05, 0.05]) g.add(malha(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 3), mat('#d9a030'), 0, 0.07, z));
  return { grupo: g, rabo, cabeca };
}
