/**
 * As duas aldeias sobre uma "maquete" redonda de terra. As casas, as plantas e as
 * pessoas vêm do Blender (modelos/*.glb) e o resto é modelado em código.
 * - Alto Xingu: casas ovais de sapé em roda, casa das flautas no meio da praça,
 *   caminho até o rio e canoa no porto.
 * - Yanomami: uma só casa coletiva em anel (yano), aberta para o pátio, com o
 *   fogo e as redes de cada família embaixo do telhado.
 * Rio e mata são comuns às duas; na roça, cada uma tem as suas plantas. Tudo fora de escala.
 */
import * as THREE from 'three';
import type { Modelos } from './modelos';
import { parte } from './partes';
import { marcarFogo, marcarPegavel } from './descanso';
import { escolher, plantar, type Pe } from './plantar';
import { criarRede } from './rede';
import {
  acima,
  arara,
  arco,
  cachorro,
  cestoNasCostas,
  crianca,
  flecha,
  homemDoXingu,
  homemYanomami,
  maraca,
  mirar,
  moverGente,
  mulherDoXingu,
  mulherYanomami,
  peixe,
} from './gente';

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
  /** Os troncos da roça de cada aldeia (pequizeiros no Xingu, bananeiras nos Yanomami). */
  troncosDaRoca: Record<'xingu' | 'yanomami', THREE.Vector2[]>;
  /** A roça de cada aldeia: mandioca e pequizeiros no Xingu, bananeiras e mandioca nos Yanomami. */
  trocarRoca(qual: 'xingu' | 'yanomami'): void;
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

function roca(r: () => number, plantas: Modelos): { grupo: THREE.Group; xingu: THREE.Group; yanomami: THREE.Group; troncos: Aldeias['troncosDaRoca'] } {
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
  const pes: { x: number; z: number }[] = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -4; j <= 4; j++) {
      const x = centro.x + j * 0.85 + (r() - 0.5) * 0.25;
      const z = centro.y + i * 0.8 + (r() - 0.5) * 0.25;
      if (Math.hypot(x - centro.x, z - centro.y) < 3.4) pes.push({ x, z });
    }
  const mandioca = (p: { x: number; z: number }): Pe => ({ ...p, forma: escolher(r, [['mandioca', 2], ['mandioca-2', 2], ['mandioca-3', 1]]), tam: 0.9 + r() * 0.25 });
  // Alto Xingu: um mandiocal, com pequizeiros na beira.
  const pequizeiros: Pe[] = [
    { x: centro.x + 4.2, z: centro.y - 2.5, forma: 'pequizeiro', tam: 0.95 },
    { x: centro.x - 3.6, z: centro.y + 3.6, forma: 'pequizeiro', tam: 0.8 },
  ];
  const xingu = plantar(plantas, [...pes.map(mandioca), ...pequizeiros], r);
  // Yanomami: bananeiras espaçadas, com mandioca no meio.
  const yanomami = plantar(
    plantas,
    pes.flatMap((p, i): Pe[] => (i % 3 === 0 ? [{ ...p, forma: escolher(r, [['bananeira', 3], ['bananeira-2', 2], ['bananeira-3', 1]]), tam: 0.85 + r() * 0.3 }] : i % 3 === 1 ? [mandioca(p)] : [])),
    r,
  );
  for (const x of [xingu, yanomami]) {
    x.userData.semPiso = true;
    g.add(x);
  }
  yanomami.visible = false;
  const ponto = (p: { x: number; z: number }): THREE.Vector2 => new THREE.Vector2(p.x, p.z);
  return { grupo: g, xingu, yanomami, troncos: { xingu: pequizeiros.map(ponto), yanomami: pes.filter((_, i) => i % 3 === 0).map(ponto) } };
}

function mata(r: () => number, plantas: Modelos): { grupo: THREE.Group; lugares: THREE.Vector3[] } {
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
  const pes: Pe[] = lugares.map((p) => {
    const baixa = 1 - 0.4 * naFrente(Math.atan2(p.z, p.x));
    const beira = Math.abs(p.z - rioZ(p.x)) < 4;
    // Buriti e açaí gostam de água: ficam mais perto do rio.
    const forma = beira ? escolher(r, [['buriti', 3], ['acai', 3], ['arvore-da-mata', 2]]) : escolher(r, [['arvore-da-mata', 6], ['castanheira', 3], ['samauma', 2], ['acai', 1]]);
    return { x: p.x, z: p.z, forma, tam: (0.68 + r() * 0.34) * baixa, alto: 0.92 + r() * 0.2 };
  });
  // Embaixo das árvores: arbustos, capim e umas flores.
  const livre = (x: number, z: number): boolean => Math.hypot(x, z) < RAIO - 0.5 && Math.abs(z - rioZ(x)) > 1.9 && (Math.abs(x) > 1.3 || z > 0) && Math.hypot(x - centroRoca.x, z - centroRoca.y) > 4.7;
  const espalhar = (n: number, de: number, forma: () => string, tam: () => number): void => {
    for (let k = 0, t = 0; k < n && t < 4000; t++) {
      const a = r() * Math.PI * 2;
      const d = de + Math.sqrt(r()) * (RAIO - 0.5 - de);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (!livre(x, z)) continue;
      pes.push({ x, z, forma: forma(), tam: tam() });
      k++;
    }
  };
  espalhar(42, 12.4, () => escolher(r, [['arbusto', 2], ['arbusto-2', 3], ['arbusto-3', 1]]), () => 0.6 + r() * 0.45);
  espalhar(110, 11.2, () => escolher(r, [['capim-baixo', 3], ['capim-baixo-2', 3], ['flores-do-mato', 1]]), () => 0.9 + r() * 0.6);
  const g = plantar(plantas, pes, r);
  g.userData.semPiso = true;
  return { grupo: g, lugares };
}

// ---------- Alto Xingu ----------
// As casas das duas aldeias vêm do Blender (scripts/blender/aldeia.py, na pasta do site).

function xingu(modelos: Modelos): { grupo: THREE.Group; pecas: PecaPronta[] } {
  const grupo = new THREE.Group();
  const pecas: PecaPronta[] = [];

  const p = praca(6.4);
  grupo.add(p);
  pecas.push({ id: 'praca', objeto: p, ancora: new THREE.Vector3(-4.6, 0.6, 0.1) }); // círculo deitado: (x, y, z) local = (x, z, -y) no mundo

  // Casas em roda, com a porta da frente virada para o centro.
  const casas = new THREE.Group();
  const total = 8;
  let ancora = new THREE.Vector3();
  for (let i = 0; i < total; i++) {
    const a = -Math.PI / 2 + Math.PI / total + (i / total) * Math.PI * 2;
    const casa = modelos('casa-comunal');
    casa.position.set(Math.cos(a) * 9, 0, Math.sin(a) * 9);
    casa.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    casas.add(casa);
    if (i === 1) ancora = casa.position.clone().setY(3.2);
  }
  grupo.add(casas);
  pecas.push({ id: 'casa-comunal', objeto: casas, ancora });

  const flautas = modelos('casa-flautas');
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

function yanomami(modelos: Modelos): { grupo: THREE.Group; pecas: PecaPronta[]; chamas: THREE.Mesh[]; frente: THREE.Object3D } {
  const grupo = new THREE.Group();
  const pecas: PecaPronta[] = [];

  const p = praca(5.1);
  // Debaixo do telhado o chão é de terra batida, mais escura.
  const coberto = new THREE.Mesh(new THREE.RingGeometry(5, 8.5, 64), material('#b8946a'));
  coberto.rotation.x = -Math.PI / 2;
  coberto.position.y = 0.012;
  grupo.add(p, coberto);
  pecas.push({ id: 'praca', objeto: p, ancora: new THREE.Vector3(-2.6, 2.6, 0.1) });

  // Casa em anel: o telhado sobe da parede baixa de fora até a cumeeira e desce um
  // pouco para o pátio. Fica uma passagem aberta do lado do caminho para o rio (-z).
  // Vem em pedaços: o da frente (virado para a câmera) some com o Corte, para ver o
  // fogo e as redes das famílias embaixo.
  const vao = 0.32; // passagem, em radianos
  const yano = new THREE.Group();
  const frente = modelos('yano-frente');
  yano.add(frente, modelos('yano-a'), modelos('yano-b'), modelos('yano-esteios'));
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
  grupo.add(familias);
  pecas.push({ id: 'fogos', objeto: familias, ancora });

  return { grupo, pecas, chamas, frente };
}

// ---------- Tudo junto ----------

// ---------- Pessoas e animais ----------

/** Árvore seca onde a arara pousa (x, z). */
const ARVORE_SECA = new THREE.Vector2(-11.4, 4.4);

/** Põe um objeto no chão em (x, z), virado para o ângulo dado. */
function por<T extends THREE.Object3D>(o: T, x: number, z: number, vira = 0, y = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = vira;
  return o;
}

interface Gente {
  xingu: PecaPronta[];
  yanomami: PecaPronta[];
  comum: PecaPronta[];
  animar(t: number, mover: boolean): void;
}

function gente(grupoXingu: THREE.Group, grupoYanomami: THREE.Group, comum: THREE.Group, plantas: Modelos): Gente {
  const xingu: PecaPronta[] = [];
  const yanomami: PecaPronta[] = [];
  const todos: PecaPronta[] = [];

  // ----- Alto Xingu -----
  // O cacique fala para a aldeia, no meio da praça.
  const cacique = homemDoXingu({ chapeu: 'cocar', pecas: ['pintura_rosto'], movimento: 'falar' }, undefined, 'urucum');
  grupoXingu.add(por(cacique.grupo, 1.7, 1.5, 0.35));
  xingu.push({ id: 'cacique', objeto: cacique.grupo, ancora: acima(cacique, 0.65) });

  // Na beira da água, com o arco puxado e a flecha apontada para o peixe.
  const pescador = homemDoXingu();
  mirar(pescador, 1.5, 0.42);
  grupoXingu.add(por(pescador.grupo, 2.2, rioZ(2.2) + 0.45, Math.PI, 0.1));
  xingu.push({ id: 'pescador', objeto: pescador.grupo, ancora: acima(pescador) });

  // Mulher assando beiju na chapa de barro, perto da porta de casa, sentada num banquinho.
  const beiju = new THREE.Group();
  const mulher = mulherDoXingu({ sentado: 0.24 }, undefined, undefined, true);
  beiju.add(por(mulher.grupo, 0, 0, 0));
  const matBarro = new THREE.MeshStandardMaterial({ color: '#6e4a33', roughness: 0.8, flatShading: true });
  const banco = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: 0.85, flatShading: true }));
  banco.position.set(0, 0.215, -0.02);
  beiju.add(banco);
  for (const x of [-0.17, 0.17]) {
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.24), banco.material);
    pe.position.set(x, 0.1, -0.02);
    beiju.add(pe);
  }
  const Z_CHAPA = 0.86;
  const chapa = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.05, 14), matBarro);
  chapa.position.set(0, 0.42, Z_CHAPA);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9, flatShading: true }));
  disco.position.set(0, 0.455, Z_CHAPA);
  beiju.add(chapa, disco);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const apoio = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 6), matBarro);
    apoio.position.set(Math.cos(a) * 0.28, 0.2, Z_CHAPA + Math.sin(a) * 0.28);
    beiju.add(apoio);
  }
  const fogoBeiju = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 6), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a1a', emissiveIntensity: 0.9 }));
  fogoBeiju.position.set(0, 0.15, Z_CHAPA);
  beiju.add(marcarFogo(fogoBeiju, 0.3));
  // As mãos alisam a massa na chapa, uma de cada vez.
  const alisa = [mulher.segurar('e', beiju, 0.1, 0.52, Z_CHAPA - 0.2), mulher.segurar('d', beiju, -0.1, 0.52, Z_CHAPA - 0.2)];
  mulher.girar('tronco', 0.3);
  const aB = (3 * Math.PI) / 8;
  grupoXingu.add(por(beiju, Math.cos(aB) * 6.3, Math.sin(aB) * 6.3, aB + Math.PI));
  xingu.push({ id: 'mulher-beiju', objeto: beiju, ancora: acima(mulher, 0.1) });

  // O pajé canta e sacode o maracá.
  const paje = homemDoXingu({ expressao: 'aberta' }, '#a9683f');
  paje.maoD.add(maraca());
  const sacode = paje.segurar('d', paje.grupo, -0.34, 1.22, 0.32, [1, -0.8, -0.2]);
  grupoXingu.add(por(paje.grupo, -5.4, 0.1, 1.5));
  xingu.push({ id: 'paje', objeto: paje.grupo, ancora: acima(paje) });

  const criancasX = new THREE.Group();
  const kidsX = [crianca(1.12, { movimento: 'comemorar' }), crianca(1.02, { movimento: 'acenar' }, undefined, '#e0a02a', true)];
  criancasX.add(por(kidsX[0].grupo, -3.1, 3.5, 0.6), por(kidsX[1].grupo, -2.2, 4.3, -0.9));
  grupoXingu.add(criancasX);
  xingu.push({ id: 'criancas', objeto: criancasX, ancora: new THREE.Vector3(-2.65, 1.65, 3.9) });

  // ----- Yanomami -----
  // O xamã dança de braços abertos, chamando os xapiri.
  const xama = homemYanomami({ expressao: 'aberta' });
  grupoYanomami.add(por(xama.grupo, -0.6, 2.4, 0.2));
  yanomami.push({ id: 'xama', objeto: xama.grupo, ancora: acima(xama) });

  // O caçador, com o arco mais alto que ele e as flechas compridas, em pé.
  const cacador = homemYanomami({}, '#a9683f', 'jenipapo');
  const a2 = arco(1.95);
  a2.position.set(0.42, 1.0, 0.16);
  cacador.grupo.add(a2);
  cacador.segurar('e', a2, 0, 0, 0);
  const feixe = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const f = flecha(1.75);
    f.rotation.x = -Math.PI / 2;
    f.position.set((k - 1) * 0.03, 0.05, (k % 2) * 0.03);
    feixe.add(f);
  }
  feixe.position.set(-0.42, 0, 0.16);
  cacador.grupo.add(feixe);
  cacador.segurar('d', feixe, 0, 0.98, 0.01);
  grupoYanomami.add(por(cacador.grupo, -7.6, 8.2, 0.9));
  yanomami.push({ id: 'cacador', objeto: cacador.grupo, ancora: acima(cacador, 0.6) });

  const coletora = mulherYanomami();
  const bananas = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({ color: '#c9c23a', flatShading: true }));
  cestoNasCostas(coletora, bananas);
  const aC = 0.42;
  grupoYanomami.add(por(coletora.grupo, Math.cos(aC) * 11, Math.sin(aC) * 11, -1.9));
  yanomami.push({ id: 'mulher-cesto', objeto: coletora.grupo, ancora: acima(coletora) });

  const criancasY = new THREE.Group();
  const kidsY = [crianca(1.08, { movimento: 'acenar' }, '#a9683f', '#c23a2a'), crianca(1.0, { movimento: 'comemorar' }, '#9c5e38', '#c23a2a')];
  criancasY.add(por(kidsY[0].grupo, 0.7, -3.0, 0.3), por(kidsY[1].grupo, 1.6, -2.5, -1.2));
  grupoYanomami.add(criancasY);
  yanomami.push({ id: 'criancas', objeto: criancasY, ancora: new THREE.Vector3(1.15, 1.65, -2.75) });

  // ----- Animais (nas duas aldeias) -----
  const cao = por(cachorro(), 4.4, 0.6, -0.3);
  cao.scale.setScalar(1.9);
  comum.add(cao);
  todos.push({ id: 'cachorro', objeto: cao, ancora: new THREE.Vector3(0, 0.9, 0) });

  // Árvore seca com um galho, onde a arara pousa.
  const arvore = plantas('arvore-seca');
  comum.add(por(arvore, ARVORE_SECA.x, ARVORE_SECA.y, 0.6));
  const ave = arara();
  ave.scale.setScalar(3);
  ave.position.set(0.88, 2.78, 0.06);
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
      // Xamã balançando, maracá, mãos na massa, rabo abanando, peixes saltando (o resto é de pessoa.ts).
      const s = (f: number, fase = 0): number => (mover ? Math.sin(t * f + fase) : 0);
      xama.grupo.rotation.z = s(2.2) * 0.08;
      xama.girar('braco_e', -0.1, 0, 1.35 + s(2.2) * 0.2);
      xama.girar('braco_d', -0.1, 0, -1.35 - s(2.2, 1) * 0.2);
      sacode.position.y = 1.22 + s(14) * 0.035;
      alisa.forEach((m, i) => (m.position.z = Z_CHAPA - 0.2 + s(2.4, i * Math.PI) * 0.08));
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

export function criarAldeias(modelos: Modelos, plantas: Modelos): Aldeias {
  const r = sorteio(84);
  const comum = new THREE.Group();
  comum.add(chao());
  const pecas: PecaPronta[] = [];

  const oRio = rio();
  comum.add(oRio);
  pecas.push({ id: 'rio', objeto: oRio, ancora: new THREE.Vector3(-6, 0.3, rioZ(-6)) });
  const aRoca = roca(r, plantas);
  comum.add(aRoca.grupo);
  pecas.push({ id: 'roca', objeto: aRoca.grupo, ancora: new THREE.Vector3(Math.cos(0.42) * 14.6, 1.6, Math.sin(0.42) * 14.6) });
  const { grupo: aMata, lugares: arvores } = mata(r, plantas);
  comum.add(aMata);
  pecas.push({ id: 'mata', objeto: aMata, ancora: new THREE.Vector3(Math.cos(2.3) * 15.5, 4, Math.sin(2.3) * 15.5) });

  const x = xingu(modelos);
  const y = yanomami(modelos);
  const g = gente(x.grupo, y.grupo, comum, plantas);
  pecas.push(...x.pecas, ...y.pecas, ...g.xingu, ...g.yanomami, ...g.comum);

  return {
    comum,
    xingu: x.grupo,
    yanomami: y.grupo,
    pecas,
    arvores: [...arvores.map((p) => new THREE.Vector2(p.x, p.z)), new THREE.Vector2(ARVORE_SECA.x, ARVORE_SECA.y)],
    troncosDaRoca: aRoca.troncos,
    trocarRoca: (qual) => {
      aRoca.xingu.visible = qual === 'xingu';
      aRoca.yanomami.visible = qual === 'yanomami';
    },
    cortar: (sim) => void (y.frente.visible = !sim),
    animar: (dt, t, mover) => {
      g.animar(t, mover);
      moverGente(dt, mover);
      y.chamas.forEach((c, i) => {
        const s = mover ? 1 + 0.18 * Math.sin(t * 9 + i * 1.7) + 0.08 * Math.sin(t * 23 + i) : 1;
        c.scale.set(1, s, 1);
      });
    },
  };
}
