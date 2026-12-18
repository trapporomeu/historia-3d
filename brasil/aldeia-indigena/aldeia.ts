/**
 * As duas aldeias, modeladas em código, sobre uma "maquete" redonda de terra.
 * - Alto Xingu: casas ovais de sapé em roda, casa das flautas no meio da praça,
 *   caminho até o rio e canoa no porto.
 * - Yanomami: uma só casa coletiva em anel (yano), aberta para o pátio, com o
 *   fogo e as redes de cada família embaixo do telhado.
 * Rio, roça e mata são comuns às duas. Tudo fora de escala.
 */
import * as THREE from 'three';
import { parte } from './partes';
import { marcarFogo, marcarPegavel } from './descanso';
import { criarRede } from './rede';
import { arara, arco, boneco, cachorro, cocar, peixe, type Boneco } from './gente';

export interface PecaPronta {
  id: string;
  objeto: THREE.Object3D;
  ancora: THREE.Vector3;
}

export interface Aldeias {
  comum: THREE.Group;
  xingu: THREE.Group;
  yanomami: THREE.Group;
  pecas: PecaPronta[];
  /** Onde está cada árvore da mata (para não atravessar os troncos andando). */
  arvores: THREE.Vector2[];
  /** Corte: tira o pedaço da frente do telhado da casa yanomami. */
  cortar(sim: boolean): void;
  animar(dt: number, t: number, mover: boolean): void;
}

// Números "aleatórios" sempre iguais, para a aldeia não mudar a cada visita.
function sorteio(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RAIO = 20; // raio da maquete
const material = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, flatShading: true, ...extra });
const corDe = (id: string): string => parte(id).cor;

/** Linha do meio do rio (z em função de x). */
export const rioZ = (x: number): number => -14.6 + 1.2 * Math.sin(x * 0.22 + 0.6);

/** Faixa no chão a partir de uma linha do meio, cortada na borda da maquete. */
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

// ---------- Peças comuns ----------

function chao(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO * 0.97, 1.2, 96), material('#7b5a3c'));
  base.position.y = -0.63; // topo um pouco abaixo da grama, para não "brigar" com ela
  const grama = new THREE.Mesh(new THREE.CircleGeometry(RAIO, 96), material('#88a35e'));
  grama.rotation.x = -Math.PI / 2;
  grama.position.y = 0.001;
  g.add(base, grama);
  return g;
}

function praca(raio: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CircleGeometry(raio, 64), material(corDe('praca')));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

function rio(): THREE.Group {
  const g = new THREE.Group();
  const linha: THREE.Vector2[] = [];
  for (let x = -RAIO - 2; x <= RAIO + 2; x += 0.5) linha.push(new THREE.Vector2(x, rioZ(x)));
  const agua = new THREE.Mesh(faixa(linha, 2.8, 0.03), material(corDe('rio'), { roughness: 0.25, flatShading: false, side: THREE.DoubleSide }));
  // Caminho de terra da praça até a beira do rio.
  const trilha: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const z = -6 + (rioZ(0) + 1.3 + 6) * (i / 16);
    trilha.push(new THREE.Vector2(0.35 * Math.sin(i * 0.5), z));
  }
  const caminho = new THREE.Mesh(faixa(trilha, 1, 0.025), material('#c9ae84', { side: THREE.DoubleSide }));
  // Na água se entra (primeira-pessoa.ts): ela não é piso, os pés vão até o fundo.
  agua.userData.semPiso = true;
  g.add(agua, caminho);
  return g;
}

function roca(r: () => number): THREE.Group {
  const g = new THREE.Group();
  const centro = new THREE.Vector2(Math.cos(0.42) * 14.6, Math.sin(0.42) * 14.6);
  // Terra da roça: um polígono torto.
  const forma = new THREE.Shape();
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const raio = 3.6 + r() * 0.9;
    const p = new THREE.Vector2(centro.x + Math.cos(a) * raio * 1.15, centro.y + Math.sin(a) * raio * 0.85);
    if (i === 0) forma.moveTo(p.x, -p.y);
    else forma.lineTo(p.x, -p.y);
  }
  const terra = new THREE.Mesh(new THREE.ShapeGeometry(forma), material('#8a6440'));
  terra.rotation.x = -Math.PI / 2;
  terra.position.y = 0.02;
  g.add(terra);
  // Pés de mandioca: caule fino e uma copinha de folhas.
  const pes: THREE.Vector3[] = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -4; j <= 4; j++) {
      const p = new THREE.Vector3(centro.x + j * 0.85 + (r() - 0.5) * 0.25, 0, centro.y + i * 0.8 + (r() - 0.5) * 0.25);
      if (p.distanceTo(new THREE.Vector3(centro.x, 0, centro.y)) < 3.4) pes.push(p);
    }
  const caule = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 1, 5), material('#7d6a4a'), pes.length);
  const folhas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 0), material(corDe('roca')), pes.length);
  const m = new THREE.Matrix4();
  pes.forEach((p, i) => {
    const alt = 0.8 + r() * 0.5;
    m.compose(new THREE.Vector3(p.x, alt / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(1, alt, 1));
    caule.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x, alt + 0.1, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 3, 0)), new THREE.Vector3(1, 0.55, 1));
    folhas.setMatrixAt(i, m);
  });
  g.add(caule, folhas);
  return g;
}

function mata(r: () => number): { grupo: THREE.Group; lugares: THREE.Vector3[] } {
  const g = new THREE.Group();
  const lugares: THREE.Vector3[] = [];
  const centroRoca = new THREE.Vector2(Math.cos(0.42) * 14.6, Math.sin(0.42) * 14.6);
  // Do lado da câmera (frente, +z) a mata é mais rala e baixa, para não esconder a aldeia.
  const naFrente = (a: number): number => Math.max(0, Math.cos(a - 1.0));
  for (let tentativa = 0; lugares.length < 110 && tentativa < 6000; tentativa++) {
    const a = r() * Math.PI * 2;
    const d = 12.8 + Math.sqrt(r()) * 6.6;
    const p = new THREE.Vector2(Math.cos(a) * d, Math.sin(a) * d);
    if (d > RAIO - 0.8) continue;
    if (r() < naFrente(a) * 0.75) continue;
    if (Math.abs(p.y - rioZ(p.x)) < 2.4) continue; // não planta no rio
    if (Math.abs(p.x) < 1.6 && p.y < 0) continue; // nem no caminho
    if (p.distanceTo(centroRoca) < 4.6) continue; // nem na roça
    if (lugares.some((q) => (q.x - p.x) ** 2 + (q.z - p.y) ** 2 < 1.3)) continue;
    lugares.push(new THREE.Vector3(p.x, 0, p.y));
  }
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), material('#6b4e33'), lugares.length);
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), material('#ffffff'), lugares.length);
  const base = new THREE.Color(corDe('mata'));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  lugares.forEach((p, i) => {
    const baixa = 1 - 0.45 * naFrente(Math.atan2(p.z, p.x));
    const alt = (1.5 + r() * 2) * baixa;
    const larg = (0.75 + r() * 0.6) * (0.7 + 0.3 * baixa);
    m.compose(new THREE.Vector3(p.x, alt / 2, p.z), q, new THREE.Vector3(1, alt, 1));
    tronco.setMatrixAt(i, m);
    m.compose(
      new THREE.Vector3(p.x, alt + larg * 0.5, p.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r() * 3, r())),
      new THREE.Vector3(larg, larg * (0.8 + r() * 0.4), larg),
    );
    copa.setMatrixAt(i, m);
    copa.setColorAt(i, base.clone().offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.12));
  });
  g.add(tronco, copa);
  return { grupo: g, lugares };
}

// ---------- Alto Xingu ----------

/** Casa oval de sapé (perfil de ogiva girado e esticado), com porta para a praça e para os fundos. */
function casaOval(raio: number, altura: number, esticar: number, mat: THREE.Material, matPorta: THREE.Material): THREE.Group {
  const perfil: THREE.Vector2[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    perfil.push(new THREE.Vector2(raio * Math.pow(1 - Math.pow(s, 1.7), 0.62), altura * s));
  }
  const casa = new THREE.Mesh(new THREE.LatheGeometry(perfil, 18), mat);
  casa.scale.x = esticar;
  const g = new THREE.Group();
  g.add(casa);
  for (const lado of [1, -1]) {
    const porta = new THREE.Mesh(new THREE.BoxGeometry(raio * 0.42, altura * 0.3, 0.12), matPorta);
    porta.position.set(0, altura * 0.15, lado * raio * 0.97);
    g.add(porta);
  }
  return g;
}

function xingu(): { grupo: THREE.Group; pecas: PecaPronta[] } {
  const grupo = new THREE.Group();
  const pecas: PecaPronta[] = [];

  const p = praca(6.4);
  grupo.add(p);
  pecas.push({ id: 'praca', objeto: p, ancora: new THREE.Vector3(-4.6, 0.6, 0.1) }); // círculo deitado: (x, y, z) local = (x, z, -y) no mundo

  // Casas em roda, com a porta da frente virada para o centro.
  const casas = new THREE.Group();
  const matCasa = material(corDe('casa-comunal'));
  const matPorta = material('#3a2a1c');
  const total = 8;
  let ancora = new THREE.Vector3();
  for (let i = 0; i < total; i++) {
    const a = -Math.PI / 2 + Math.PI / total + (i / total) * Math.PI * 2;
    const casa = casaOval(1.4, 3.3, 1.85, matCasa, matPorta);
    casa.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9);
    casa.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    casas.add(casa);
    if (i === 1) ancora = casa.position.clone().setY(3.4);
  }
  grupo.add(casas);
  pecas.push({ id: 'casa-comunal', objeto: casas, ancora });

  const flautas = casaOval(0.85, 2.1, 1.5, material(corDe('casa-flautas')), material('#3a2a1c'));
  flautas.rotation.y = Math.PI / 2;
  grupo.add(flautas);
  pecas.push({ id: 'casa-flautas', objeto: flautas, ancora: new THREE.Vector3(0, 2.2, 0) });

  // Canoa de casca no porto, na beira do rio.
  const canoa = new THREE.Group();
  const casco = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    material(corDe('canoa'), { side: THREE.DoubleSide }),
  );
  casco.scale.set(1.7, 0.36, 0.34);
  const remo = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.14), material('#5a4029'));
  remo.position.set(0.2, 0.02, 0);
  remo.rotation.y = 0.3;
  // O remo se pega (de dentro do rio ou da beira) e, jogado na água, boia.
  canoa.add(casco, marcarPegavel(remo, 'o remo', 'madeira'));
  canoa.position.set(2.4, 0.16, rioZ(2.4) + 0.4);
  canoa.rotation.y = -0.18;
  grupo.add(canoa);
  pecas.push({ id: 'canoa', objeto: canoa, ancora: new THREE.Vector3(0, 0.3, 0) });

  return { grupo, pecas };
}

// ---------- Yanomami ----------

function yanomami(r: () => number): { grupo: THREE.Group; pecas: PecaPronta[]; chamas: THREE.Mesh[]; frente: THREE.Mesh } {
  const grupo = new THREE.Group();
  const pecas: PecaPronta[] = [];

  const p = praca(5.1);
  grupo.add(p);
  pecas.push({ id: 'praca', objeto: p, ancora: new THREE.Vector3(-2.6, 2.6, 0.1) });

  // Casa em anel: telhado alto do lado do pátio, baixo do lado de fora.
  // Fica uma passagem aberta do lado do caminho para o rio.
  const yano = new THREE.Group();
  const DENTRO = 5.4;
  const FORA = 9.4;
  const perfil = [
    new THREE.Vector2(FORA, 0),
    new THREE.Vector2(FORA, 1.0),
    new THREE.Vector2(DENTRO, 3.8),
    new THREE.Vector2(DENTRO - 0.12, 3.62),
    new THREE.Vector2(FORA - 0.2, 0.86),
    new THREE.Vector2(FORA - 0.2, 0),
  ];
  const vao = 0.32; // passagem, em radianos
  // LatheGeometry gira em torno de y a partir de +z; a passagem fica virada para -z (o rio).
  // O telhado vem em pedaços: o da frente (virado para a câmera) some com o Corte,
  // para ver o fogo e as redes das famílias embaixo.
  const matTelhado = material(corDe('yano'), { side: THREE.DoubleSide });
  const FRENTE = 0.61; // direção da câmera, medida a partir de +z
  const MEIA = 0.85;
  const pedaco = (de: number, ate: number): THREE.Mesh =>
    new THREE.Mesh(new THREE.LatheGeometry(perfil, Math.max(4, Math.round(((ate - de) / (Math.PI * 2)) * 72)), de, ate - de), matTelhado);
  const frente = pedaco(FRENTE - MEIA, FRENTE + MEIA);
  yano.add(
    frente,
    pedaco(FRENTE + MEIA, Math.PI - vao / 2),
    pedaco(Math.PI + vao / 2, Math.PI * 2 + FRENTE - MEIA),
  );
  const esteios = new THREE.Group();
  const matEsteio = material('#6b4e33');
  // 24 esteios, um no meio de cada família e um entre elas (no corredor não fica nenhum).
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < vao / 2 + 0.05) continue;
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.7, 5), matEsteio);
    e.position.set(Math.cos(a) * (DENTRO + 0.05), 1.85, Math.sin(a) * (DENTRO + 0.05));
    esteios.add(e);
  }
  yano.add(esteios);
  grupo.add(yano);
  pecas.push({ id: 'yano', objeto: yano, ancora: new THREE.Vector3(Math.cos(3.7) * 7.6, 2.6, Math.sin(3.7) * 7.6) });

  // Fogo e redes de cada família, embaixo do telhado.
  const familias = new THREE.Group();
  const matPedra = material('#8d8a84');
  const matLenha = material('#4a3524');
  const matChama = material(corDe('fogos'), { emissive: '#ff7a1a', emissiveIntensity: 0.9, flatShading: true });
  const chamas: THREE.Mesh[] = [];
  const n = 12;
  let ancora = new THREE.Vector3();
  // Os fogos ficam só embaixo do telhado: a passagem (-z) fica livre, sem fogo nem rede.
  const margem = 0.12;
  const arco = Math.PI * 2 - vao - 2 * margem;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + vao / 2 + margem + ((i + 0.5) / n) * arco;
    const c = new THREE.Vector3(Math.cos(a) * 7.1, 0, Math.sin(a) * 7.1);
    const fogo = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const pedra = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), matPedra);
      pedra.position.set(Math.cos(k * 1.26) * 0.5, 0.1, Math.sin(k * 1.26) * 0.5);
      fogo.add(pedra);
    }
    for (let k = 0; k < 3; k++) {
      const lenha = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 5), matLenha);
      lenha.rotation.set(Math.PI / 2, 0, k * 1.05);
      lenha.position.y = 0.1;
      fogo.add(lenha);
    }
    const chama = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 7), matChama);
    chama.position.y = 0.48;
    fogo.add(chama);
    marcarFogo(fogo, 0.55);
    chamas.push(chama);
    fogo.position.copy(c);
    familias.add(fogo);
    // Duas redes em volta do fogo, presas entre os esteios de dentro e de fora.
    for (const lado of [-1, 1]) {
      const da = lado * 0.13;
      const de = new THREE.Vector3(Math.cos(a + da) * 5.7, 1.25, Math.sin(a + da) * 5.7);
      const ate = new THREE.Vector3(Math.cos(a + da * 1.6) * 8.4, 0.95, Math.sin(a + da * 1.6) * 8.4);
      familias.add(criarRede(de, ate, { cor: '#c9784a', largura: 0.9, barriga: 0.75 }));
    }
    if (i === 3) ancora = c.clone().setY(0.6);
  }
  void r;
  grupo.add(familias);
  pecas.push({ id: 'fogos', objeto: familias, ancora });

  return { grupo, pecas, chamas, frente };
}

// ---------- Tudo junto ----------

// ---------- Pessoas e animais ----------

const URUCUM = '#b8322a';
/** Árvore seca onde a arara pousa (x, z). */
const ARVORE_SECA = new THREE.Vector2(-11.4, 4.4);
const JENIPAPO = '#22303a';

/** Põe um objeto no chão em (x, z), virado para o ângulo dado. */
function por<T extends THREE.Object3D>(o: T, x: number, z: number, vira = 0, y = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = vira;
  return o;
}
const acima = (b: Boneco): THREE.Vector3 => new THREE.Vector3(0, b.altura * 1.3 + 0.35, 0);

interface Gente {
  xingu: PecaPronta[];
  yanomami: PecaPronta[];
  comum: PecaPronta[];
  animar(t: number, mover: boolean): void;
}

function gente(grupoXingu: THREE.Group, grupoYanomami: THREE.Group, comum: THREE.Group): Gente {
  const xingu: PecaPronta[] = [];
  const yanomami: PecaPronta[] = [];
  const todos: PecaPronta[] = [];

  // ----- Alto Xingu -----
  const cacique = boneco({ pintura: URUCUM, franja: true });
  const c = cocar(['#f2c230', '#d42a2a', '#f2c230', '#2560c8']);
  c.position.y = 1.1;
  c.scale.setScalar(1.15);
  cacique.corpo.add(c);
  cacique.bracoD.rotation.z = 2.5; // braço erguido: está falando para a aldeia
  cacique.bracoE.rotation.z = -0.25;
  grupoXingu.add(por(cacique.grupo, 1.7, 1.5, 0.35));
  xingu.push({ id: 'cacique', objeto: cacique.grupo, ancora: acima(cacique).add(new THREE.Vector3(0, 0.15, 0)) });

  const pescador = boneco({ pintura: JENIPAPO, franja: true });
  pescador.bracoE.rotation.x = -1.35;
  pescador.bracoD.rotation.x = -1.1;
  pescador.bracoD.rotation.z = -0.35;
  const a1 = arco(0.8);
  a1.rotation.set(0, Math.PI / 2, 0);
  pescador.maoE.add(a1);
  const flecha = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 3), new THREE.MeshStandardMaterial({ color: '#d9c7a0' }));
  flecha.rotation.x = Math.PI / 2;
  flecha.position.z = 0.3;
  pescador.maoD.add(flecha);
  grupoXingu.add(por(pescador.grupo, 2.2, rioZ(2.2) + 0.45, Math.PI, 0.1));
  xingu.push({ id: 'pescador', objeto: pescador.grupo, ancora: acima(pescador) });

  // Mulher assando beiju na chapa de barro, perto da porta de casa.
  const beiju = new THREE.Group();
  const mulher = boneco({ franja: true });
  mulher.bracoE.rotation.x = -0.9;
  mulher.bracoD.rotation.x = -0.9;
  beiju.add(por(mulher.grupo, 0, 0, 0));
  const matBarro = new THREE.MeshStandardMaterial({ color: '#6e4a33', roughness: 0.8, flatShading: true });
  const chapa = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18), matBarro);
  chapa.position.set(0, 0.3, 0.62);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 16), new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9 }));
  disco.position.set(0, 0.335, 0.62);
  beiju.add(chapa, disco);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const apoio = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 5), matBarro);
    apoio.position.set(Math.cos(a) * 0.3, 0.14, 0.62 + Math.sin(a) * 0.3);
    beiju.add(apoio);
  }
  const fogoBeiju = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 0.9 }));
  fogoBeiju.position.set(0, 0.12, 0.62);
  beiju.add(marcarFogo(fogoBeiju, 0.3));
  const aB = (3 * Math.PI) / 8;
  grupoXingu.add(por(beiju, Math.cos(aB) * 6.3, Math.sin(aB) * 6.3, aB + Math.PI));
  xingu.push({ id: 'mulher-beiju', objeto: beiju, ancora: acima(mulher) });

  const paje = boneco({ pintura: JENIPAPO, franja: true });
  paje.bracoD.rotation.set(-0.9, 0, 0.5);
  const maraca = new THREE.Group();
  maraca.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 4), new THREE.MeshStandardMaterial({ color: '#6b4a2b' })));
  const cabaca = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#a0703f', roughness: 0.7 }));
  cabaca.position.y = -0.12;
  maraca.add(cabaca);
  maraca.rotation.x = Math.PI;
  paje.maoD.add(maraca);
  grupoXingu.add(por(paje.grupo, -6.0, 2.6, 1.1));
  xingu.push({ id: 'paje', objeto: paje.grupo, ancora: acima(paje) });

  const criancasX = new THREE.Group();
  const kidsX = [boneco({ altura: 0.9, franja: true }), boneco({ altura: 0.84, franja: true, pintura: URUCUM })];
  kidsX[0].bracoD.rotation.z = 2.6;
  kidsX[1].bracoE.rotation.z = -2.6;
  criancasX.add(por(kidsX[0].grupo, -3.1, 3.5, 0.6), por(kidsX[1].grupo, -2.2, 4.3, -0.9));
  grupoXingu.add(criancasX);
  xingu.push({ id: 'criancas', objeto: criancasX, ancora: new THREE.Vector3(-2.65, 1.6, 3.9) });

  // ----- Yanomami -----
  const xama = boneco({ pintura: URUCUM });
  xama.bracoE.rotation.z = -1.35;
  xama.bracoD.rotation.z = 1.35;
  grupoYanomami.add(por(xama.grupo, -0.6, 2.4, 0.2));
  yanomami.push({ id: 'xama', objeto: xama.grupo, ancora: acima(xama) });

  const cacador = boneco({ pintura: JENIPAPO });
  const a2 = arco(1.35);
  a2.rotation.y = Math.PI / 2;
  a2.position.y = 0.3;
  cacador.maoE.add(a2);
  cacador.bracoE.rotation.z = -0.25;
  const feixe = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 3), new THREE.MeshStandardMaterial({ color: '#d9c7a0' }));
    f.position.set((k - 1) * 0.025, 0.25, 0);
    feixe.add(f);
  }
  cacador.maoD.add(feixe);
  grupoYanomami.add(por(cacador.grupo, -7.6, 8.2, 0.9));
  yanomami.push({ id: 'cacador', objeto: cacador.grupo, ancora: acima(cacador).add(new THREE.Vector3(0, 0.35, 0)) });

  const coletora = boneco({});
  const cesto = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.13, 0.46, 9, 1, true), new THREE.MeshStandardMaterial({ color: '#a7793f', roughness: 0.9, flatShading: true, side: THREE.DoubleSide }));
  cesto.position.set(0, 0.86, -0.25);
  cesto.rotation.x = 0.25;
  const bananas = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({ color: '#c9c23a', flatShading: true }));
  bananas.position.set(0, 1.08, -0.28);
  const alca = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 4, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#7a5a34' }));
  alca.position.set(0, 1.06, -0.08);
  alca.rotation.set(-0.5, Math.PI / 2, 0);
  coletora.corpo.add(cesto, bananas, alca);
  coletora.bracoE.rotation.x = -0.4;
  coletora.bracoD.rotation.x = 0.3;
  const aC = 0.42;
  grupoYanomami.add(por(coletora.grupo, Math.cos(aC) * 11, Math.sin(aC) * 11, -1.9));
  yanomami.push({ id: 'mulher-cesto', objeto: coletora.grupo, ancora: acima(coletora) });

  const criancasY = new THREE.Group();
  const kidsY = [boneco({ altura: 0.88 }), boneco({ altura: 0.82, pintura: URUCUM })];
  kidsY[0].bracoE.rotation.z = -2.4;
  kidsY[1].bracoD.rotation.z = 2.4;
  criancasY.add(por(kidsY[0].grupo, 0.7, -3.0, 0.3), por(kidsY[1].grupo, 1.6, -2.5, -1.2));
  grupoYanomami.add(criancasY);
  yanomami.push({ id: 'criancas', objeto: criancasY, ancora: new THREE.Vector3(1.15, 1.6, -2.75) });

  // ----- Animais (nas duas aldeias) -----
  const cao = por(cachorro(), 4.4, 0.6, -0.3);
  cao.scale.setScalar(1.9);
  comum.add(cao);
  todos.push({ id: 'cachorro', objeto: cao, ancora: new THREE.Vector3(0, 0.9, 0) });

  // Árvore seca com um galho, onde a arara pousa.
  const arvore = new THREE.Group();
  const matSeca = new THREE.MeshStandardMaterial({ color: '#7a5f45', roughness: 0.9, flatShading: true });
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 3.2, 6), matSeca);
  tronco.position.y = 1.6;
  const galho = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.2, 5), matSeca);
  galho.position.set(0.45, 2.7, 0);
  galho.rotation.z = -1.1;
  arvore.add(tronco, galho);
  comum.add(por(arvore, ARVORE_SECA.x, ARVORE_SECA.y, 0.6));
  const ave = arara();
  ave.scale.setScalar(3);
  ave.position.set(0.75, 2.95, 0);
  arvore.add(ave);
  todos.push({ id: 'arara', objeto: ave, ancora: new THREE.Vector3(0, 0.5, 0) });

  const cardume = new THREE.Group();
  const peixes = [-4.6, -7.4, -10.2].map((x, i) => {
    const pe = peixe(['#9fb3a8', '#b7a36a', '#8fa0b8'][i]);
    pe.scale.setScalar(2.2);
    pe.position.set(x, 0, rioZ(x));
    cardume.add(pe);
    return pe;
  });
  comum.add(cardume);
  todos.push({ id: 'peixes', objeto: cardume, ancora: new THREE.Vector3(-12.8, 1.8, rioZ(-12.8)) });

  const rabo = cao.getObjectByName('rabo')!;
  return {
    xingu,
    yanomami,
    comum: todos,
    animar: (t, mover) => {
      // Crianças pulando, xamã balançando, rabo abanando, peixes saltando.
      [...kidsX, ...kidsY].forEach((k, i) => (k.grupo.position.y = mover ? Math.max(0, Math.sin(t * 5 + i * 1.3)) * 0.18 : 0));
      xama.grupo.rotation.z = mover ? Math.sin(t * 2.2) * 0.08 : 0;
      xama.bracoE.rotation.z = -1.35 + (mover ? Math.sin(t * 2.2) * 0.2 : 0);
      xama.bracoD.rotation.z = 1.35 + (mover ? Math.sin(t * 2.2 + 1) * 0.2 : 0);
      rabo.rotation.x = mover ? Math.sin(t * 12) * 0.5 : 0;
      peixes.forEach((pe, i) => {
        const fase = mover ? (t * 0.55 + i * 0.37) % 1 : 0.1 + i * 0.05;
        // Cada peixe passa só uma parte do tempo no ar (de 0 a 0.3 da volta).
        const s = fase / 0.3;
        const noAr = s < 1;
        pe.visible = noAr;
        pe.position.y = noAr ? 0.05 + Math.sin(s * Math.PI) * 1.3 : -1;
        pe.rotation.z = noAr ? Math.cos(s * Math.PI) * 0.9 : 0;
      });
    },
  };
}

export function criarAldeias(): Aldeias {
  const r = sorteio(84);
  const comum = new THREE.Group();
  comum.add(chao());
  const pecas: PecaPronta[] = [];

  const oRio = rio();
  comum.add(oRio);
  pecas.push({ id: 'rio', objeto: oRio, ancora: new THREE.Vector3(-6, 0.3, rioZ(-6)) });
  const aRoca = roca(r);
  comum.add(aRoca);
  pecas.push({ id: 'roca', objeto: aRoca, ancora: new THREE.Vector3(Math.cos(0.42) * 14.6, 1.6, Math.sin(0.42) * 14.6) });
  const { grupo: aMata, lugares: arvores } = mata(r);
  comum.add(aMata);
  pecas.push({ id: 'mata', objeto: aMata, ancora: new THREE.Vector3(Math.cos(2.3) * 15.5, 4, Math.sin(2.3) * 15.5) });

  const x = xingu();
  const y = yanomami(r);
  const g = gente(x.grupo, y.grupo, comum);
  pecas.push(...x.pecas, ...y.pecas, ...g.xingu, ...g.yanomami, ...g.comum);

  return {
    comum,
    xingu: x.grupo,
    yanomami: y.grupo,
    pecas,
    arvores: [...arvores.map((p) => new THREE.Vector2(p.x, p.z)), new THREE.Vector2(ARVORE_SECA.x, ARVORE_SECA.y)],
    cortar: (sim) => void (y.frente.visible = !sim),
    animar: (_dt, t, mover) => {
      g.animar(t, mover);
      y.chamas.forEach((c, i) => {
        const s = mover ? 1 + 0.18 * Math.sin(t * 9 + i * 1.7) + 0.08 * Math.sin(t * 23 + i) : 1;
        c.scale.set(1, s, 1);
      });
    },
  };
}
