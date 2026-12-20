/**
 * A casa do Alto Xingu por dentro, em tamanho real (1 unidade = 1 metro), para
 * andar em primeira pessoa. Fica longe da maquete e só aparece quando se entra
 * por uma das portas de uma casa da roda (todas são parecidas por dentro).
 *
 * Conferido em: Povos Indígenas no Brasil (ISA), verbetes Kuikuro e Wauja;
 * Guerreiro Júnior, "A chefia xinguana e suas casas" (Unicamp), que cita as
 * medidas de Heckenberger (casas de 11 a 35 m); revista Zeiki (Unemat), sobre a
 * casa waurá (pilar central, cumeeira, varas finas; redes nas pontas, a parte
 * mais reservada); Sá e Corrêa, "Habitação indígena no Alto Xingu" (1979):
 * redes presas no pilar mais robusto e nos mourões da beirada; Heckenberger:
 * o meio da casa é público, onde se recebem as visitas. Troncarelli (USP),
 * sobre os Kamaiurá: lugar de guardar polvilho e mandioca.
 */
import * as THREE from 'three';
import { marcarDescanso, marcarFogo, marcarPegavel } from './descanso';
import { acima, arco, bicho, crianca, homemDoXingu, mulherDoXingu, type Boneco } from './gente';
import type { Modelos } from './modelos';
import { movel, pecaDe } from './moveis';
import { parte } from './partes';
import { criarRede } from './rede';
import { OLHOS, type Lugar } from './primeira-pessoa';

export interface PecaPronta {
  id: string;
  objeto: THREE.Object3D;
  ancora: THREE.Vector3;
}

export type Porta = 'frente' | 'fundos';

export interface Interior extends Lugar {
  /** De qual aldeia é esta casa. */
  qual: 'xingu' | 'yanomami';
  grupo: THREE.Group;
  pecas: PecaPronta[];
  /** O sapé: esconde os botões do que está do outro lado. */
  paredes: THREE.Object3D[];
  /** Onde se aparece ao entrar pela porta da frente ou dos fundos. */
  chegada(porta: Porta): { x: number; z: number; olharX: number; olharZ: number };
  /** Por qual porta saiu (depois que saiu() disse que sim). */
  portaDaSaida(): Porta;
  animar(t: number, mover: boolean): void;
}

// Longe da maquete (que tem 20 m de raio), para uma não aparecer na outra.
const OX = 600;
const OZ = 0;

const COMPRIMENTO = 24; // de ponta a ponta (eixo x)
const LARGURA = 10; // de porta a porta (eixo z)
const ALTURA = 7;
const A = COMPRIMENTO / 2;
const B = LARGURA / 2;
const ESTICA = A / B;
const ALTURA_PORTA = 2.2;
const MEIA_PORTA = 0.8;
const FOLGA = 0.3;

/** Quanto a casa "encolhe" com a altura (o mesmo perfil de ogiva da maquete). */
const encolhe = (s: number): number => Math.pow(Math.max(0, 1 - Math.pow(s, 1.7)), 0.62);

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, flatShading: true, ...extra });

function textura(l: number, a: number, desenhar: (c: CanvasRenderingContext2D, r: () => number) => void): THREE.CanvasTexture {
  let semente = 1910;
  const r = (): number => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
  const canvas = document.createElement('canvas');
  canvas.width = l;
  canvas.height = a;
  desenhar(canvas.getContext('2d')!, r);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Sapé visto de dentro: fios de capim em camadas, com a sombra de cada fileira. */
const SAPE = textura(256, 256, (c, r) => {
  c.fillStyle = '#9c7a44';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const v = r();
    c.strokeStyle = v < 0.35 ? 'rgba(70,50,25,0.45)' : v < 0.75 ? 'rgba(196,160,96,0.55)' : 'rgba(226,196,130,0.5)';
    c.lineWidth = 1 + r();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 6, y + 18 + r() * 22);
    c.stroke();
  }
  // Sombra de cada fileira de sapé amarrada nas varas.
  for (let j = 0; j < 4; j++) {
    const g = c.createLinearGradient(0, j * 64, 0, j * 64 + 14);
    g.addColorStop(0, 'rgba(40,26,12,0.55)');
    g.addColorStop(1, 'rgba(40,26,12,0)');
    c.fillStyle = g;
    c.fillRect(0, j * 64, 256, 14);
  }
});
SAPE.repeat.set(36, 5);

/** Sapé visto de fora, mais claro (as outras casas da roda). */
const SAPE_FORA = SAPE.clone();
SAPE_FORA.repeat.set(30, 4);

/** Chão de terra batida. */
const TERRA = textura(256, 256, (c, r) => {
  c.fillStyle = '#9a7650';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(70,48,28,0.22)' : 'rgba(190,156,110,0.22)';
    c.beginPath();
    c.arc(r() * 256, r() * 256, 1 + r() * 4, 0, Math.PI * 2);
    c.fill();
  }
});
TERRA.repeat.set(8, 4);

/** Perfil (raio, altura) da casa, de baixo para cima, entre as alturas s0 e s1 (0 a 1). */
function perfil(s0: number, s1: number, raio: number, n = 10): THREE.Vector2[] {
  const p: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    p.push(new THREE.Vector2(Math.max(0.001, raio * encolhe(s)), ALTURA * s));
  }
  return p;
}

/** Ponto da parede (por dentro) na altura y, na direção φ (0 = porta da frente, +z). */
function naParede(phi: number, y: number, recuo = 0): THREE.Vector3 {
  const k = encolhe(y / ALTURA);
  return new THREE.Vector3(Math.sin(phi) * (B * k - recuo) * ESTICA, y, Math.cos(phi) * (B * k - recuo));
}

/** Rede de algodão entre dois pontos, com a barriga caída. */
/** `casas`: os modelos da maquete, que em tamanho real são as outras casas da roda, vistas pela porta. */
export function criarCasaXinguana(casas: Modelos): Interior {
  const grupo = new THREE.Group();
  grupo.position.set(OX, 0, OZ);
  const pecas: PecaPronta[] = [];
  const paredes: THREE.Object3D[] = [];
  const peca = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3): void => {
    if (!parte(id)) throw new Error(`Parte sem ficha: ${id}`);
    pecas.push({ id, objeto, ancora });
  };

  // ---------- A casa: sapé do chão ao topo, com as duas portas ----------
  const estrutura = new THREE.Group();
  grupo.add(estrutura);
  const matSape = mat('#ffffff', { map: SAPE, side: THREE.DoubleSide, flatShading: false });
  const sd = ALTURA_PORTA / ALTURA;
  const vao = Math.asin(MEIA_PORTA / (B * encolhe(sd / 2) * ESTICA)); // meia abertura da porta, em ângulo
  const pedaco = (s0: number, s1: number, de: number, ate: number): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(perfil(s0, s1, B), 72, de, ate - de), matSape);
    m.scale.x = ESTICA;
    grupo.add(m);
    paredes.push(m);
    return m;
  };
  // Embaixo, a parede com os vãos das portas (frente em φ = 0, fundos em φ = π).
  pedaco(0, sd, vao, Math.PI - vao);
  pedaco(0, sd, Math.PI + vao, Math.PI * 2 - vao);
  // Em cima, inteira.
  pedaco(sd, 1, 0, Math.PI * 2);

  // Varas da armação: arcos deitados (ripas) e costelas do chão ao alto.
  const matVara = mat('#6e5232');
  for (const y of [0.5, 1.3, 2.1, 2.9, 3.7, 4.5, 5.3, 6.0]) {
    const k = encolhe(y / ALTURA);
    const raio = B * k - 0.06;
    const pula = y < ALTURA_PORTA ? Math.asin(Math.min(1, (MEIA_PORTA + 0.1) / (raio * ESTICA))) : 0;
    // Arco do toro: t = 0 em +x, crescendo para +z (depois de deitar o toro).
    const arcos: [number, number][] = pula
      ? [
          [Math.PI / 2 + pula, Math.PI - 2 * pula],
          [-Math.PI / 2 + pula, Math.PI - 2 * pula],
        ]
      : [[0, Math.PI * 2]];
    for (const [ini, tam] of arcos) {
      const ripa = new THREE.Mesh(new THREE.TorusGeometry(raio, 0.035, 5, 64, tam), matVara);
      ripa.rotation.set(Math.PI / 2, 0, 0);
      ripa.rotation.z = 0;
      ripa.geometry.rotateZ(ini);
      ripa.scale.set(ESTICA, 1, 1);
      ripa.position.y = y;
      estrutura.add(ripa);
    }
  }
  for (let i = 0; i < 32; i++) {
    const phi = ((i + 0.5) / 32) * Math.PI * 2;
    const perto = Math.min(Math.abs(Math.sin(phi)) * B * ESTICA, 99) < MEIA_PORTA + 0.2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 12; j++) {
      const y = (perto ? ALTURA_PORTA : 0) + ((ALTURA * 0.97 - (perto ? ALTURA_PORTA : 0)) * j) / 12;
      pts.push(naParede(phi, y, 0.05));
    }
    const costela = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.04, 5, false), matVara);
    estrutura.add(costela);
  }
  // Batentes e verga das duas portas.
  const matBatente = mat('#5a4029');
  for (const lado of [1, -1]) {
    const z = lado * B * encolhe(0.15) * 0.995;
    for (const x of [-MEIA_PORTA - 0.05, MEIA_PORTA + 0.05]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, ALTURA_PORTA + 0.15, 6), matBatente);
      b.position.set(x, (ALTURA_PORTA + 0.15) / 2, z);
      estrutura.add(b);
    }
    const verga = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, MEIA_PORTA * 2 + 0.4, 6), matBatente);
    verga.rotation.z = Math.PI / 2;
    verga.position.set(0, ALTURA_PORTA + 0.05, z);
    estrutura.add(verga);
  }

  // Os dois troncos do meio, a cumeeira entre eles e o pau que sobe até o topo.
  const matTronco = mat('#5e4430');
  const PILAR_X = 6;
  const PILAR_ALTO = 5.4;
  for (const x of [-PILAR_X, PILAR_X]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, PILAR_ALTO, 9), matTronco);
    p.position.set(x, PILAR_ALTO / 2, 0);
    estrutura.add(p);
  }
  const cumeeira = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, PILAR_X * 2 + 0.5, 8), matTronco);
  cumeeira.rotation.z = Math.PI / 2;
  cumeeira.position.y = PILAR_ALTO - 0.1;
  estrutura.add(cumeeira);
  const pendural = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, ALTURA - PILAR_ALTO - 0.1, 7), matTronco);
  pendural.position.y = (ALTURA + PILAR_ALTO) / 2 - 0.15;
  estrutura.add(pendural);
  peca('casa-estrutura', estrutura, new THREE.Vector3(PILAR_X, 3.4, 0));

  // ---------- Chão de terra batida e, lá fora, a praça e as outras casas ----------
  const chao = new THREE.Mesh(new THREE.CircleGeometry(B, 64), mat('#ffffff', { map: TERRA, flatShading: false }));
  chao.scale.set(ESTICA, 1, 1);
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = 0.003;
  chao.userData.chao = true;
  grupo.add(chao);
  const fora = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#cdb48a'));
  fora.rotation.x = -Math.PI / 2;
  fora.position.y = -0.02;
  fora.raycast = () => {};
  grupo.add(fora);
  // A praça fica na frente (+z). As outras casas da roda, viradas para o centro dela.
  const PRACA = 48;
  const total = 11;
  for (let i = 1; i < total; i++) {
    const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
    const g = casas('casa-comunal'); // 6 m de ponta a ponta na maquete
    g.scale.set(COMPRIMENTO / 5.97, ALTURA / 3.02, LARGURA / 3.68);
    g.position.set(Math.cos(ang) * PRACA, 0, PRACA + Math.sin(ang) * PRACA);
    g.rotation.y = Math.atan2(-Math.cos(ang), -Math.sin(ang));
    g.traverse((o) => (o.raycast = () => {}));
    grupo.add(g);
  }
  // A casa das flautas, no meio da praça.
  const flautas = casas('casa-flautas');
  flautas.scale.setScalar(2.3);
  flautas.rotation.y = Math.PI / 2;
  flautas.position.set(0, 0, PRACA);
  flautas.traverse((o) => (o.raycast = () => {}));
  grupo.add(flautas);

  // ---------- Redes, nas duas pontas, do tronco do meio até os mourões da beirada ----------
  const redes = new THREE.Group();
  // Redes de algodão, da cor do fio cru; uma com faixas tingidas de urucum.
  const coresRede = ['#ece2cc', '#e2d4b4', '#efe7d6', '#d9c7a2'];
  const mourao = mat('#6b4e33');
  const segmentosRede: { a: THREE.Vector2; b: THREE.Vector2 }[] = [];
  const postes: THREE.Vector2[] = [];
  for (const lado of [1, -1]) {
    for (let k = 0; k < 7; k++) {
      const psi = (-50 + (k * 100) / 6) * (Math.PI / 180);
      const px = lado * 10.3 * Math.cos(psi);
      const pz = 4.15 * Math.sin(psi);
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 6), mourao);
      poste.position.set(px, 1.05, pz);
      redes.add(poste);
      postes.push(new THREE.Vector2(px, pz));
      const de = new THREE.Vector3(lado * (PILAR_X + 0.15), 1.55, (k - 3) * 0.08);
      const ate = new THREE.Vector3(px - lado * 0.08, 1.55, pz);
      const cor = coresRede[(k + (lado > 0 ? 0 : 2)) % coresRede.length];
      redes.add(criarRede(de, ate, { cor, listra: k === 2 ? '#b4472f' : undefined, barriga: 0.95 }));
      segmentosRede.push({ a: new THREE.Vector2(de.x, de.z), b: new THREE.Vector2(ate.x, ate.z) });
    }
  }
  grupo.add(redes);
  peca('redes', redes, new THREE.Vector3(8.6, 2.3, 0));

  // ---------- O meio da casa: trabalho e visitas ----------
  const centro = new THREE.Group();
  grupo.add(centro);
  // Esteiras no chão.
  for (const [x, z, giro] of [
    [2.6, 0.2, 0.1],
    [-2.4, 0.6, -0.15],
  ]) {
    const e = movel('esteira-de-buriti');
    e.position.set(x, 0.004, z);
    e.rotation.y = giro;
    centro.add(e);
    // Na outra brincam as crianças.
    if (x > 0) marcarDescanso(e, 'deitar', 'na esteira', [-0.7, 0.01, 0], [1, 0, 0]);
  }
  peca('centro-casa', centro, new THREE.Vector3(0, 1.4, 0.4));

  // Torrador de beiju: a chapa de barro sobre três suportes em cone, com o fogo embaixo.
  const torrador = new THREE.Group();
  const fogo = movel('fogueira');
  fogo.scale.setScalar(0.82);
  const chamas = [0, 1, 2].map((k) => pecaDe(fogo, `chama${k}`));
  torrador.add(movel('torrador-de-beiju'), fogo);
  const luzFogo = new THREE.PointLight('#ffa860', 2.2, 9, 1.6);
  luzFogo.position.y = 0.9;
  torrador.add(luzFogo);
  const TORRADOR = new THREE.Vector2(-2.7, -2.3);
  torrador.position.set(TORRADOR.x, 0, TORRADOR.y);
  // A chapa de torrar beiju e o fogo embaixo dela: quentes.
  grupo.add(marcarFogo(torrador, 0.6));
  peca('torrador', torrador, new THREE.Vector3(0, 1.1, 0));

  // Panelas grandes de barro.
  const panelas = new THREE.Group();
  for (const [nome, x, z, tam] of [
    ['panela-waura', 0, 0, 1],
    ['panela-waura', 0.95, 0.35, 0.76],
    ['panela-waura', 0.25, 0.95, 0.64],
    ['panela-bicho', -0.75, 0.6, 1.3],
  ] as const) {
    const p = movel(nome);
    p.scale.setScalar(tam);
    p.position.set(x, 0, z);
    p.rotation.y = x * 2;
    panelas.add(marcarPegavel(p, 'a panela de barro', 'barro'));
  }
  panelas.position.set(2.5, 0, -2.9);
  grupo.add(panelas);
  peca('panelas', panelas, new THREE.Vector3(0.2, 1.0, 0.4));

  // Mandioca e polvilho guardados: cesto de raízes e um cesto alto de polvilho.
  const mandioca = new THREE.Group();
  const silo = movel('silo-de-polvilho');
  silo.position.set(-0.75, 0, -0.1);
  // Jirau: o estrado de varas onde se guardam cestos e cabaças, longe do chão.
  const jirau = movel('jirau');
  jirau.position.set(-1.85, 0, -0.1);
  jirau.rotation.y = Math.PI / 2;
  mandioca.add(movel('cesto-de-mandioca'), silo, jirau);
  mandioca.position.set(-3.3, 0, 2.7);
  grupo.add(mandioca);
  peca('mandioca', mandioca, new THREE.Vector3(-0.3, 1.6, 0));

  // Bancos de madeira entalhados num bloco só, baixos, com o assento côncavo e
  // a forma de um bicho: cabeça e bico numa ponta, rabo na outra (como os
  // bancos de urubu-rei do Alto Xingu).
  const bancos = new THREE.Group();
  const b1 = movel('banco-urubu-rei');
  b1.position.set(0, 0, 0);
  const b2 = movel('banco-urubu-rei');
  b2.position.set(1.0, 0, -0.5);
  b2.rotation.y = 2.2;
  bancos.add(b1, b2);
  // Dá para sentar neles e também levar para outro lugar (e sentar lá).
  for (const b of [b1, b2]) marcarPegavel(marcarDescanso(b, 'sentar', 'no banco', [0, 0.265, 0], [0, 0, 1]), 'o banco', 'madeira');
  bancos.position.set(2.3, 0, 1.5);
  grupo.add(bancos);
  peca('bancos', bancos, new THREE.Vector3(0.4, 0.9, 0));

  // Arcos e flechas encostados no tronco do meio.
  const arcos = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const a = arco(1.6);
    a.position.set(-0.28 - k * 0.07, 0.85, -0.05 + k * 0.12);
    a.rotation.set(0, Math.PI / 2, 0.12 + k * 0.05);
    arcos.add(a);
  }
  for (let k = 0; k < 6; k++) {
    const f = movel('flecha-indigena');
    f.position.set(-0.21 - (k % 3) * 0.05, 0, 0.25 + k * 0.04);
    f.rotation.z = 0.12;
    arcos.add(f);
  }
  arcos.position.set(-PILAR_X, 0, 0);
  grupo.add(arcos);
  peca('arcos', arcos, new THREE.Vector3(-0.3, 1.9, 0.2));

  // ---------- Gente e bicho ----------
  const por = (b: Boneco, x: number, z: number, vira: number): void => {
    b.grupo.position.set(x, 0, z);
    b.grupo.rotation.y = vira;
    grupo.add(b.grupo);
  };
  // O dono da casa recebe quem chega.
  const dono = homemDoXingu({ movimento: 'falar' });
  por(dono, 3.4, 2.3, Math.PI + 0.5);
  peca('dono-casa', dono.grupo, acima(dono, 0.3));

  // As duas mãos na pá, mexendo a farinha no torrador.
  const mulher = mulherDoXingu();
  por(mulher, TORRADOR.x + 0.2, TORRADOR.y + 0.95, Math.PI);
  const pa = movel('virador-de-beiju');
  pa.position.set(-0.08, 0.62, 0.72);
  pa.rotation.x = -0.75;
  mulher.grupo.add(pa);
  mulher.segurar('d', pa, 0, 0.62, 0);
  mulher.segurar('e', pa, 0, 0.9, 0);
  peca('mulher-torrador', mulher.grupo, acima(mulher, 0.3));

  const criancas = new THREE.Group();
  const kids = [crianca(1.12, { movimento: 'acenar' }), crianca(1.0, { movimento: 'comemorar' }, undefined, '#e0a02a', true)];
  por(kids[0], -2.0, 0.9, 0.7);
  por(kids[1], -1.25, 1.6, -2.3);
  criancas.add(kids[0].grupo, kids[1].grupo);
  grupo.add(criancas);
  peca('criancas-casa', criancas, new THREE.Vector3(-1.6, 1.6, 1.25));

  // Papagaio manso, num poleiro perto da porta da frente.
  const papagaio = new THREE.Group();
  const ave = bicho('papagaio');
  ave.grupo.position.set(0.05, 1.53, 0);
  ave.grupo.rotation.y = Math.PI / 2; // de costas para a porta, olhando a casa
  papagaio.add(movel('poleiro'), ave.grupo);
  papagaio.position.set(1.9, 0, 3.6);
  grupo.add(papagaio);
  peca('papagaio', papagaio, new THREE.Vector3(0, 2.2, 0));

  // Luz da casa: a que entra pelas portas e pelo sapé, fraca e quente.
  const luzDia = new THREE.PointLight('#ffe2b0', 3.5, 26, 1.2);
  luzDia.position.set(0, 5.5, 0);
  grupo.add(luzDia);

  // ---------- Por onde se anda ----------
  // O chão onde cabe uma pessoa em pé (o sapé desce até o chão na beirada).
  const CA = A * encolhe(1.8 / ALTURA) - 0.35;
  const CB = B * encolhe(1.8 / ALTURA) - 0.35;
  type Roda = { x: number; z: number; r: number };
  const rodas: Roda[] = [
    { x: PILAR_X, z: 0, r: 0.22 + FOLGA },
    { x: -PILAR_X, z: 0, r: 0.22 + FOLGA },
    { x: TORRADOR.x, z: TORRADOR.y, r: 0.72 + FOLGA },
    ...postes.map((p) => ({ x: p.x, z: p.y, r: 0.08 + FOLGA })),
  ];
  // Caixas (no espaço da casa) do que tem volume: lidas uma vez, com folga.
  grupo.updateMatrixWorld(true);
  const caixas: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const caixa = new THREE.Box3();
  // (As panelas e os bancos, que dá para levar, seguram a pessoa onde estiverem: descanso.ts.)
  for (const o of [mandioca, papagaio, dono.grupo, mulher.grupo, ...kids.map((k) => k.grupo), arcos]) {
    caixa.setFromObject(o);
    const m = 0.2;
    caixas.push({ x0: caixa.min.x - OX - m, x1: caixa.max.x - OX + m, z0: caixa.min.z - OZ - m, z1: caixa.max.z - OZ + m });
  }
  const R_REDE = 0.2 + 0.22;
  const naRede = (x: number, z: number): boolean =>
    segmentosRede.some(({ a, b }) => {
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz), 0, 1);
      return (x - a.x - dx * t) ** 2 + (z - a.y - dz * t) ** 2 < R_REDE * R_REDE;
    });
  const naPorta = (lx: number, lz: number): boolean => Math.abs(lx) < MEIA_PORTA - 0.25 && Math.abs(lz) > CB - 0.2 && Math.abs(lz) < B + 0.9;
  let ultima: Porta = 'frente';

  const livre = (x: number, z: number): boolean => {
    const lx = x - OX;
    const lz = z - OZ;
    if (naPorta(lx, lz)) return true;
    if ((lx / CA) ** 2 + (lz / CB) ** 2 > 1) return false;
    for (const r of rodas) if ((lx - r.x) ** 2 + (lz - r.z) ** 2 < r.r * r.r) return false;
    for (const c of caixas) if (lx > c.x0 && lx < c.x1 && lz > c.z0 && lz < c.z1) return false;
    return !naRede(lx, lz);
  };
  const saiu = (_x: number, z: number): boolean => {
    const lz = z - OZ;
    if (Math.abs(lz) <= B + 0.35) return false;
    ultima = lz > 0 ? 'frente' : 'fundos';
    return true;
  };
  const chegada = (porta: Porta): { x: number; z: number; olharX: number; olharZ: number } => {
    const s = porta === 'frente' ? 1 : -1;
    return { x: OX, z: OZ + s * (CB - 0.6), olharX: 0, olharZ: -s };
  };

  return {
    qual: 'xingu',
    grupo,
    pecas,
    paredes,
    livre,
    saiu,
    olhos: OLHOS,
    inicio: chegada('frente'),
    chegada,
    portaDaSaida: () => ultima,
    animar: (t, mover) => {
      // O fogo do torrador treme; as crianças pulam.
      const s = mover ? 1 + 0.15 * Math.sin(t * 9) + 0.07 * Math.sin(t * 23) : 1;
      chamas.forEach((c, k) => c.scale.set(1, mover ? s + 0.12 * Math.sin(t * 13 + k * 2) : 1, 1));
      ave.cabeca!.rotation.y = mover ? Math.sin(t * 0.9) * Math.sin(t * 0.37) * 1.1 : 0;
      luzFogo.intensity = mover ? 2.2 + 0.4 * Math.sin(t * 11) : 2.2;
      kids.forEach((k, i) => (k.grupo.position.y = mover ? Math.max(0, Math.sin(t * 5 + i * 1.3)) * 0.15 : 0));
    },
  };
}
