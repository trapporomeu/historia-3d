/**
 * Pessoas e animais da fazenda. As pessoas vestem as peças do guarda-roupa feito no Blender (pessoa.ts e vestir.ts).
 * As roupas seguem fotos de fazendas do Vale do Paraíba dos anos 1880 (Marc Ferrez): algodão claro, pés descalços,
 * chapéu de feltro ou de palha nos homens, lenço branco e saia comprida nas mulheres; paletó, chapéu escuro e botas
 * no feitor e no dono. Os escravizados eram proibidos de usar sapato. O rosto é sério: a fazenda mostra trabalho forçado.
 */
import * as THREE from 'three';
import { boneco, type Boneco, type OpcoesBoneco } from './pessoa';

export { acima, boneco, moverGente, prepararGente, type Boneco } from './pessoa';

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, ...extra });

function malha(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  return me;
}

// ---------- Quem vive e trabalha na fazenda ----------

export const PELE_NEGRA = ['#5a3a28', '#4a2e20', '#6b4430', '#7a5038'];
const CRESPO = '#1a1411';
const PALHA = '#d9c07a';
export const ALGODAO = '#efe6d2';

/** `chapeu`: palha, feltro ou nada. */
export function homemEscravizado(o: OpcoesBoneco & { pele?: string; camisa?: string; calca?: string } = {}): Boneco {
  const { pele = PELE_NEGRA[0], camisa = ALGODAO, calca = '#cdbf9c', ...resto } = o;
  return boneco({
    altura: 1.73,
    corpo: 'magro',
    manga: 'comprida',
    pe: 'descalco',
    cabelo: 'curto',
    expressao: 'seria',
    ...resto,
    cores: { pele, camisa, calca, cabelo: CRESPO, detalhe: '#dcd0b4', chapeu: resto.chapeu === 'palha' ? PALHA : '#4a3c30', ...resto.cores },
  });
}

export function mulherEscravizada(o: OpcoesBoneco & { pele?: string; blusa?: string; saia?: string; lenco?: string } = {}): Boneco {
  const { pele = PELE_NEGRA[1], blusa = '#f2ebdc', saia = '#6f7f98', lenco = '#f4eee0', ...resto } = o;
  return boneco({
    altura: 1.62,
    manga: 'comprida',
    perna: 'descoberta',
    pe: 'descalco',
    chapeu: 'lenco',
    expressao: 'seria',
    ...resto,
    pecas: [resto.sentado === undefined ? 'saia-longa' : 'saia-longa-sentada', ...(resto.pecas ?? [])],
    cores: { pele, camisa: blusa, calca: saia, cabelo: CRESPO, chapeu: lenco, detalhe: '#e2d6bb', ...resto.cores },
  });
}

export const fazendeiro = (o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura: 1.74,
    corpo: 'gordo',
    manga: 'comprida',
    pe: 'bota',
    cabelo: 'curto',
    expressao: 'seria',
    ...o,
    pecas: ['paleto', 'bigode'],
    cores: { pele: '#e0b48e', camisa: '#2f3040', calca: '#4a4a50', sapato: '#1d1714', cabelo: '#4a3a2c', chapeu: '#2e2824', detalhe: '#f2ece0' },
  });

export const feitor = (o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura: 1.76,
    manga: 'comprida',
    pe: 'bota',
    cabelo: 'curto',
    chapeu: 'feltro',
    expressao: 'seria',
    ...o,
    pecas: ['paleto', 'barba'],
    cores: { pele: '#c08a62', camisa: '#33302e', calca: '#d9cfb6', sapato: '#3a2418', cabelo: '#241a14', chapeu: '#2a2320', detalhe: '#efe6d2' },
  });

export const tropeiro = (o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura: 1.72,
    manga: 'comprida',
    pe: 'bota',
    cabelo: 'curto',
    chapeu: 'feltro',
    ...o,
    pecas: ['cinto', 'lenco_pescoco', 'barba'],
    cores: { pele: '#a8744c', camisa: '#c96a3a', calca: '#6a5a48', sapato: '#4a2f1e', cabelo: '#2a1e16', chapeu: '#8a6a44', detalhe: '#c96a3a', lenco_pescoco: '#b8402f' },
  });

export const maquinista = (o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura: 1.75,
    manga: 'comprida',
    pe: 'bota',
    cabelo: 'curto',
    chapeu: 'bone',
    ...o,
    pecas: ['suspensorio', 'lenco_pescoco', 'bigode'],
    cores: { pele: '#d8a882', camisa: '#3d6a94', calca: '#2a3442', sapato: '#2a2420', cabelo: '#3a2a20', chapeu: '#26303e', detalhe: '#3d6a94', lenco_pescoco: '#c8412f', suspensorio: '#1f2530' },
  });

/** Colono imigrante ou camarada pago: camisa, calça com suspensório e chapéu. */
export function trabalhadorLivre(o: OpcoesBoneco & { pele?: string; camisa?: string; calca?: string } = {}): Boneco {
  const { pele = '#e8c4a0', camisa = '#e6eaee', calca = '#56606e', ...resto } = o;
  return boneco({
    altura: 1.72,
    manga: 'comprida',
    pe: 'bota',
    cabelo: 'curto',
    ...resto,
    pecas: ['suspensorio', ...(resto.pecas ?? [])],
    cores: { pele, camisa, calca, sapato: '#3a2a20', cabelo: '#6a4428', chapeu: resto.chapeu === 'palha' ? PALHA : '#7a6a54', detalhe: camisa, suspensorio: '#7a3b2a', ...resto.cores },
  });
}

export function colona(o: OpcoesBoneco = {}): Boneco {
  return boneco({
    altura: 1.62,
    manga: 'comprida',
    perna: 'descoberta',
    chapeu: 'lenco',
    ...o,
    pecas: ['saia-longa', 'avental', 'bochecha', ...(o.pecas ?? [])],
    cores: { pele: '#eccaa6', camisa: '#f0e8d6', calca: '#a0402f', sapato: '#3a2a20', chapeu: '#d8a83a', avental: '#7f99b5', detalhe: '#f0e8d6', ...o.cores },
  });
}

/** Filho ou filha (de vestido) de colono. */
export const filhoDeColono = (altura: number, camisa: string, cabelo: string, vestido = false, o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura,
    cabecao: 1.2,
    manga: 'curta',
    perna: vestido ? 'descoberta' : 'bermuda',
    pe: 'descalco',
    cabelo: vestido ? 'trancas' : 'franja',
    ...o,
    pecas: vestido ? ['vestido-media', 'bochecha'] : ['bochecha', 'suspensorio'],
    cores: { pele: '#f0cca8', camisa, calca: '#6a5a48', cabelo, suspensorio: '#4a3626' },
  });

/** Vestido comprido e coque: a senhora e a moça da casa-grande, a passageira do trem. */
export const damaDeVestido = (vestido: string, cabelo: string, o: OpcoesBoneco = {}): Boneco =>
  boneco({
    altura: 1.63,
    manga: 'comprida',
    perna: 'descoberta',
    cabelo: 'coque',
    ...o,
    pecas: [o.sentado === undefined ? 'vestido-longa' : 'vestido-longa-sentada', 'gola', 'colar'],
    cores: { pele: '#ecc8a8', camisa: vestido, sapato: '#2a1a1a', cabelo, gola: '#f2ece0', colar: '#f2ece0', detalhe: '#f2ece0', fita: vestido, ...o.cores },
  });

// ---------- O que elas seguram ----------

/** Leva algo em cima da cabeça, com uma ou duas mãos na beira (`meia`: meia largura; `altura` da beira). */
export function naCabeca(b: Boneco, carga: THREE.Object3D, meia: number, altura: number, maos: ('e' | 'd')[] = ['d']): void {
  b.alto.add(carga);
  for (const l of maos) b.segurar(l, b.alto, (l === 'e' ? 1 : -1) * meia, altura, 0.04, [1, 0.1, 0.1]);
  b.girar('cabeca', 0);
}

/** Puxa o rodo com as duas mãos. Devolve quem o leva para a frente e para trás (s de -1 a 1). */
export function comRodo(b: Boneco): (s: number) => void {
  const r = rodo();
  const g = new THREE.Group();
  r.position.y = 1.5;
  g.add(r);
  g.rotation.set(-0.6, 0, 0.1);
  const mover = (s: number): void => void g.position.set(-0.16, 0.03, 1.0 + s * 0.13);
  mover(0);
  b.grupo.add(g);
  b.segurar('e', g, 0, 1.12, 0, [0.8, -1, -0.2]);
  b.segurar('d', g, 0, 1.44, 0, [1, -0.6, -0.6]);
  b.girar('tronco', 0.2);
  b.girar('cabeca', 0.1);
  return mover;
}

/** Colhe dos dois lados do pé de café: uma mão puxa o galho e a outra tira os frutos. Devolve o movimento (s de -1 a 1). */
export function colhendo(b: Boneco): (s: number) => void {
  const e = b.segurar('e', b.grupo, 0.2, 1.22, 0.46, [1, -0.6, -0.2]);
  const d = b.segurar('d', b.grupo, -0.12, 1.02, 0.46, [1, -0.8, -0.3]);
  b.girar('tronco', 0.1);
  b.girar('cabeca', 0.12);
  return (s) => {
    d.position.set(-0.14 + s * 0.05, 1.04 + s * 0.09, 0.46 - Math.abs(s) * 0.05);
    e.position.y = 1.22 + s * 0.015;
  };
}

/** Pá de madeira com as duas mãos, enchendo e virando. Devolve o movimento (s de -1 a 1). */
export function comPa(b: Boneco): (s: number) => void {
  const g = new THREE.Group();
  const m = mat('#8a6a44');
  g.add(malha(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 6), m, 0, 0.65, 0), malha(new THREE.BoxGeometry(0.28, 0.34, 0.03), m, 0, 0, 0));
  b.grupo.add(g);
  const mover = (s: number): void => {
    const alto = Math.max(0, s);
    g.position.set(-0.05, 0.2 + alto * 0.22, 0.86 - alto * 0.06);
    g.rotation.x = -0.75 - alto * 0.3;
    b.girar('tronco', 0.38 - alto * 0.16);
  };
  mover(0);
  b.segurar('e', g, 0, 0.55, 0, [1, -0.6, -0.4]);
  b.segurar('d', g, 0, 1.06, 0, [1, -0.3, -0.8]);
  return mover;
}

/** Bandeja, peneira ou livro à frente do corpo, com uma mão em cada lado (`meia`: meia largura). */
export function naFrente(b: Boneco, coisa: THREE.Object3D, altura: number, z: number, meia: number): void {
  coisa.position.set(0, altura, z);
  b.grupo.add(coisa);
  b.segurar('e', coisa, meia, 0, 0, [1, -0.8, -0.2]);
  b.segurar('d', coisa, -meia, 0, 0, [1, -0.8, -0.2]);
}

/** Bengala, vara ou ferrão na mão direita, com a ponta no chão. */
export function comVara(b: Boneco, tamanho: number, altura = 0.92, cor = '#4a3020', grossura = 0.014): THREE.Object3D {
  const v = malha(new THREE.CylinderGeometry(grossura, grossura * 0.8, tamanho, 6), mat(cor), -0.34, tamanho / 2, 0.24);
  v.rotation.x = 0.04;
  b.grupo.add(v);
  b.segurar('d', v, 0, altura - tamanho / 2, 0, [0.8, -1, -0.4]);
  return v;
}

/** Colher, concha ou pá de cabo comprido, mexendo um tacho à frente. Devolve o movimento (ângulo). */
export function mexendo(b: Boneco, z: number, altura: number, cor = '#a8834f'): (a: number) => void {
  const g = new THREE.Group();
  const m = mat(cor);
  g.add(malha(new THREE.CylinderGeometry(0.013, 0.013, 0.62, 6), m, 0, 0.31, 0), malha(new THREE.IcosahedronGeometry(0.045, 1), m, 0, 0, 0));
  g.children[1].scale.y = 0.5;
  g.rotation.x = -0.9;
  b.grupo.add(g);
  const mover = (a: number): void => void g.position.set(-0.08 + Math.cos(a) * 0.07, altura, z + Math.sin(a) * 0.06);
  mover(0);
  b.segurar('d', g, 0, 0.5, 0, [1, -0.7, -0.4]);
  b.girar('cabeca', 0.2);
  return mover;
}

/** Rodo de madeira para espalhar e virar o café no terreiro (cabo para cima, a partir de y = 0). */
export function rodo(): THREE.Group {
  const g = new THREE.Group();
  const m = mat('#8a6a44');
  g.add(malha(new THREE.CylinderGeometry(0.017, 0.017, 1.6, 6), m, 0, -0.7, 0));
  g.add(malha(new THREE.BoxGeometry(0.6, 0.12, 0.03), m, 0, -1.45, 0));
  return g;
}

/** Balaio (cesto de taquara) para carregar o café colhido. */
export function balaio(cor = '#b08850'): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.17, 0.27, 10, 1, true), mat(cor, { side: THREE.DoubleSide }));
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
