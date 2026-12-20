/**
 * Andar em primeira pessoa pela aldeia, usando o
 * mesmo camera-controls da maquete: a câmera fica colada no "olho" (o alvo) e
 * girar passa a ser olhar em volta. Anda-se com as setas / WASD (para onde se
 * olha) ou com a bolinha de direção (no toque), espaço pula, com a rodinha do mouse ou tocando no chão. Com um clique na cena, o
 * mouse passa a mexer a visão, como num jogo (Esc solta). Paredes e móveis
 * seguram a pessoa. Perto de uma rede, cama, banco ou cadeira, dá para deitar
 * ou sentar; andar ou pular levanta.
 *
 * Como num joguinho: os pés pousam no que estiver embaixo deles (o chão, um
 * banco, uma cama, uma mesa), então pulando dá para subir nas coisas e de lá
 * cair de novo. E dá para pegar coisas soltas (panela, cesto, banco, balaio,
 * prato…), guardar no inventário (inventario.ts) e pôr em outro lugar: onde se
 * olha, ou no chão, na frente. O que está no espaço escolhido vai na mão.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { misturarPoses, poseDeitado, poseDePe, poseSentado, type Corpo, type Pose, ABRE, MAO_X, MAO_Y, MAO_Z, UMA_MAO } from './corpo';
import { coisaBloqueia, coisaDe, coisaNaMira, coisaNoRaio, descansoPerto, ehFogo, ehMovel, fogoEm, moveuCoisa, type Achado, type Coisa } from './descanso';
import { criarEfeitos } from './efeitos';

/** Altura dos olhos de uma pessoa do tamanho dos bonecos da aldeia (1,64 m). */
export const OLHOS = 1.45;
/** Um lugar onde dá para entrar por uma porta (nesta aldeia não há: anda-se numa cena só). */
type Casa = string;
import type { Inventario } from './inventario';
import { movimentoReduzido } from './preferencias';

/** Um ponto no chão e para onde se olha dali. */
export interface Ponto {
  x: number;
  z: number;
  olharX: number;
  olharZ: number;
}

/** Onde se anda: uma das aldeias. */
export interface Lugar {
  livre(x: number, z: number): boolean;
  /** Pisou do lado de fora, no vão de uma porta que dá para a rua. */
  saiu(x: number, z: number): boolean;
  /** Pisou no vão da porta de uma casa (para entrar nela). */
  entrada?(x: number, z: number): Casa | null;
  /** Altura do chão (plataformas); sem isso, 0. */
  chaoY?(x: number, z: number): number;
  /**
   * Água (um rio, um riacho): a profundidade em (x, z), com a superfície na altura
   * do chão; 0 onde é seco. No raso se anda devagar; no fundo, nada-se.
   */
  agua?(x: number, z: number): number;
  /** Paredes: nada do outro lado delas serve para deitar ou sentar. */
  paredes?: THREE.Object3D[];
  /** Escadas e alçapões que levam a outro andar (um porão, um sótão). */
  passagens?: Passagem[];
  /** Altura dos olhos; sem isso, OLHOS. */
  olhos?: number;
  inicio: Ponto;
  /** A cena deste lugar: o que se solta aqui fica nela (e some junto com ela). */
  grupo?: THREE.Object3D;
}

/**
 * Uma escada (num alçapão, por exemplo) que leva a outro andar, que é outro
 * lugar (com o seu chão e as suas paredes). Perto do pé dela, o botão do meio
 * (e a tecla F) oferece "Descer ao porão" ou "Subir para a tulha".
 */
export interface Passagem {
  /** Onde se fica para usar a escada, deste lado (no mundo). */
  x: number;
  z: number;
  /** Até onde dela (m) o botão aparece. */
  perto?: number;
  rotulo: string;
  sentido: 'descer' | 'subir';
  /** Para onde se olha na escada, no chão: de frente para os degraus. */
  olharX: number;
  olharZ: number;
  /** Por onde o olho passa, do começo ao fim da escada (no mundo). */
  caminho: THREE.Vector3[];
  /** O outro lado: o lugar e onde se chega nele. */
  destino(): { lugar: Lugar; onde: Ponto };
}

export interface OpcoesPrimeiraPessoa {
  aoSairPelaPorta(): void;
  aoEntrarPor(casa: Casa): void;
  corpo: Corpo;
  inventario: Inventario;
  /** A cena inteira: onde os pés pousam e onde se põe o que está na mão. */
  cena: THREE.Object3D;
  /** Desenhar por cima da cena (palco.porCima): o que está na mão não entra na parede. */
  porCima?(o: THREE.Object3D, sim: boolean): void;
}

const PERTO = 0.05; // distância da câmera até o olho
const VELOCIDADE = 1.5; // metros por segundo, andando
const GIRO = 1.8; // radianos por segundo, girando pelo teclado (Q e E)
const GIRO_ARRASTO = 0.35; // arrastar com o mouse (com o dedo, o sinal se inverte)
const SENSIBILIDADE = 0.0023; // radianos por pixel do mouse, com o mouse preso
const IMPULSO = 3.2; // m/s para cima ao pular (uns 50 cm de altura, como uma pessoa de verdade)
const GRAVIDADE = 9.8; // m/s²
const TOPO_AGUA = 0.03; // m: a faixa da água fica um pouco acima do chão
const BOIA = 0.3; // m: os olhos acima da água, nadando
const PASSO = 0.32; // m: degrau que se sobe sem pular (mais alto que isso, só pulando)
const ALCANCE_MAO = 2.3; // m do olho até a coisa, para pegar

interface Guardado {
  posicao: THREE.Vector3;
  alvo: THREE.Vector3;
  minPolar: number;
  maxPolar: number;
  minDist: number;
  maxDist: number;
  az: number;
  polar: number;
  dollyCursor: boolean;
  mouse: typeof CameraControls.prototype.mouseButtons;
  toques: typeof CameraControls.prototype.touches;
}

export interface PrimeiraPessoa {
  /** Começa a andar no lugar (no início dele, ou no ponto dado). */
  entrar(lugar: Lugar, onde?: Ponto): void;
  sair(): void;
  /** Anda até o ponto (do chão) que a pessoa tocou. */
  irPara(ponto: THREE.Vector3): void;
  quadro(dt: number): void;
  /** O lugar onde se está andando (null: vendo a maquete de fora). */
  ativo(): Lugar | null;
  /** O mouse está preso na cena (mexer o mouse olha em volta). */
  mousePreso(): boolean;
  soltarMouse(): void;
  /** Bolinha de direção (no toque): x para a direita, y para a frente, cada um de -1 a 1. */
  mexer(x: number, y: number): void;
  /** Pula (ou, deitado ou sentado, levanta). */
  pular(): void;
  /** Uma rede, cama, banco ou cadeira bem perto (null: nenhum, ou já está descansando). */
  pertoDeDescanso(): Achado | null;
  descansar(a: Achado): void;
  levantar(): void;
  /** Onde está deitado ou sentado (null: de pé). */
  descansando(): Achado | null;
  /** O corpo está deitando, sentando, levantando ou na escada. */
  animando(): boolean;
  /** Uma escada para outro andar bem perto (null: nenhuma). */
  pertoDePassagem(): Passagem | null;
  /** Desce ou sobe a escada. */
  passar(p: Passagem): void;
  /** Uma coisa para pegar, bem na frente (null: nenhuma). */
  coisaNaMira(): Coisa | null;
  pegar(c: Coisa): void;
  /** Põe o que está na mão onde se olha (ou no chão, na frente). */
  soltar(): void;
  /** O que está na mão (null: nada). */
  segurando(): Coisa | null;
}

export function criarPrimeiraPessoa(controles: CameraControls, tela: HTMLElement, opcoes: OpcoesPrimeiraPessoa): PrimeiraPessoa {
  const A = CameraControls.ACTION;
  const { corpo, inventario } = opcoes;
  let atual: Lugar | null = null;
  /** Já pediu para trocar de lugar (entrar/sair): não anda mais até trocar. */
  let trocando = false;
  const antes = new THREE.Vector3();
  let guardado: Guardado | null = null;
  let destino: THREE.Vector3 | null = null;
  /** Metros que a rodinha ainda vai andar (negativo: para trás). */
  let embalo = 0;
  /** Para onde a rodinha leva (no chão): a direção em que o mouse aponta. */
  const rumo = new THREE.Vector3(0, 0, -1);
  const mira = new THREE.Vector3();
  const teclas = new Set<string>();
  const olho = new THREE.Vector3();
  const frente = new THREE.Vector3();
  /** Altura dos pés (no chão ou em cima de algo) e a velocidade para cima. */
  let pe = 0;
  let subida = 0;
  /** Os pés estão no ar (pulando ou caindo). */
  let noAr = false;
  /** A bolinha de direção (no toque). */
  let eixoX = 0;
  let eixoY = 0;
  /** Deitado ou sentado aqui (null: de pé), e onde estava de pé antes. */
  let descanso: Achado | null = null;
  let emPe: Ponto | null = null;
  /** O lugar de descanso mais perto (procurado de tempos em tempos, não a cada quadro). */
  let perto: Achado | null = null;
  let procura = 0;
  const raio = new THREE.Raycaster();
  const ate = new THREE.Vector3();
  /** Dá para chegar lá sem passar por uma parede? */
  const semParede = (a: Achado): boolean => {
    const paredes = atual?.paredes;
    if (!paredes?.length) return true;
    controles.getTarget(olho);
    ate.copy(a.ponto).setY(a.ponto.y + 0.25).sub(olho);
    const d = ate.length();
    raio.set(olho, ate.normalize());
    raio.far = d;
    return raio.intersectObjects(paredes, false).length === 0;
  };

  const olhos = (): number => atual?.olhos ?? OLHOS;
  /** Quanto de água há em (x, z) (0: seco). */
  const fundura = (x: number, z: number): number => atual?.agua?.(x, z) ?? 0;
  /** A superfície da água (ou o chão seco) em (x, z). */
  const nivel = (x: number, z: number): number => atual?.chaoY?.(x, z) ?? 0;
  /** O chão do lugar (sem contar o que está em cima dele); num rio, o fundo. */
  const chaoBase = (x: number, z: number): number => nivel(x, z) - fundura(x, z);
  /**
   * Onde os pés ficam em (x, z): no chão; num rio raso, no fundo; no fundo do rio,
   * boiando, com os olhos uns 30 cm acima da água.
   */
  const chaoPes = (x: number, z: number): number => {
    const d = fundura(x, z);
    return d > 0 ? Math.max(nivel(x, z) - d, nivel(x, z) + BOIA - olhos()) : nivel(x, z);
  };
  /** Nadando (a água passa da altura em que se boia)? */
  const nadandoEm = (x: number, z: number): boolean => fundura(x, z) > olhos() - BOIA;

  // ----- Em que os pés pousam -----
  const baixo = new THREE.Vector3(0, -1, 0);
  const origem = new THREE.Vector3();
  /** Dá para pisar nisso? Gente, bicho, rede, o próprio corpo e o que está na mão, não. */
  const pisavel = (o: THREE.Object3D | null): boolean => {
    if (!(o as THREE.Mesh | null)?.isMesh) return false;
    for (; o; o = o.parent) {
      if (!o.visible || o.userData.semPiso || o.userData.naMao || o === corpo.grupo || o === controles.camera) return false;
    }
    return true;
  };
  // As peças onde dá para pisar, separadas de antemão: a cena tem milhares de
  // peças, e um raio na cena inteira a cada quadro pesaria no celular. As caixas
  // (do mundo) só escolhem em que peças testar o raio; ficam velhas ao entrar num
  // lugar, ao soltar algo e de tempos em tempos (coisas que aparecem e somem).
  let pisos: { m: THREE.Mesh; c: THREE.Box3 }[] = [];
  let pisosVelhos = true;
  let idadePisos = 0;
  const juntarPisos = (): void => {
    pisos = [];
    opcoes.cena.updateMatrixWorld();
    const ver = (o: THREE.Object3D): void => {
      if (!o.visible || o.userData.semPiso || o.userData.naMao || o === corpo.grupo || o === controles.camera) return;
      if ((o as THREE.Mesh).isMesh) pisos.push({ m: o as THREE.Mesh, c: new THREE.Box3().setFromObject(o) });
      for (const f of o.children) ver(f);
    };
    ver(opcoes.cena);
    pisosVelhos = false;
    idadePisos = 0;
  };
  const batidas: THREE.Intersection[] = [];
  /** A superfície mais alta embaixo de (x, z) que não passe da altura `topo` (null: nada). */
  const superficie = (x: number, z: number, topo: number): number | null => {
    if (pisosVelhos) juntarPisos();
    origem.set(x, topo, z);
    raio.set(origem, baixo);
    raio.near = 0;
    raio.far = topo + 60;
    let mais: number | null = null;
    for (const { m, c } of pisos) {
      if (x < c.min.x || x > c.max.x || z < c.min.z || z > c.max.z || c.min.y > topo) continue;
      batidas.length = 0;
      m.raycast(raio, batidas);
      for (const h of batidas) if ((mais === null || h.point.y > mais) && pisavel(h.object)) mais = h.point.y;
    }
    // Num rio, o chão da maquete passa por baixo da água: lá, o que conta é o fundo.
    if (mais !== null && mais <= nivel(x, z) + 0.06 && fundura(x, z) > 0) return null;
    return mais;
  };
  /** Onde os pés param em (x, z), vindo da altura `de`: o chão ou algo até um degrau acima. */
  const solo = (x: number, z: number, de = pe): number => Math.max(chaoPes(x, z), superficie(x, z, de + PASSO) ?? -Infinity);
  const lado = new THREE.Vector3();
  /**
   * Dá para ir para (x, z), onde o lugar não deixa andar (perto de um móvel, de
   * um banco)? Só para subir nele: se logo à frente (até 45 cm, a margem que o
   * móvel tem no chão) há uma superfície de pelo menos 20 cm onde os pés já
   * alcançam (pulando), onde cabe uma pessoa em pé e sem parede no caminho.
   */
  const sobeEm = (x: number, z: number, dx: number, dz: number): boolean => {
    if (!atual) return false;
    const n = Math.hypot(dx, dz) || 1;
    for (const k of [0, 0.15, 0.3, 0.45]) {
      const px = x + (dx / n) * k;
      const pz = z + (dz / n) * k;
      const s = superficie(px, pz, pe + PASSO);
      if (s === null || s < chaoBase(px, pz) + 0.2) continue;
      const cabe = superficie(px, pz, s + olhos() + 0.1);
      if (cabe === null || cabe > s + 0.02) continue;
      if (atual.paredes?.length) {
        origem.set(x - dx, pe + 1, z - dz);
        raio.set(origem, lado.set(dx, 0, dz).normalize());
        raio.near = 0;
        raio.far = Math.hypot(dx, dz) + k + 0.3;
        if (raio.intersectObjects(atual.paredes, false).length) return false;
      }
      return true;
    }
    return false;
  };

  /** Tenta andar (dx, dz); se a parede segura, escorrega por ela. */
  const andar = (dx: number, dz: number, escorregar = true): boolean => {
    if (!atual || trocando) return false;
    controles.getTarget(olho);
    // Na água se anda devagar (quanto mais funda, mais devagar); nadando, mais ainda.
    const d = pe < nivel(olho.x, olho.z) - 0.05 ? fundura(olho.x, olho.z) : 0;
    if (d > 0) {
      const f = nadandoEm(olho.x, olho.z) ? 0.55 : 1 - 0.45 * Math.min(1, d / 1.1);
      dx *= f;
      dz *= f;
    }
    const tentativas: [number, number][] = escorregar
      ? [
          [dx, dz],
          [dx, 0],
          [0, dz],
        ]
      : [[dx, dz]];
    for (const [x, z] of tentativas) {
      const nx = olho.x + x;
      const nz = olho.z + z;
      if (!x && !z) continue;
      // Livre: o lugar deixa andar e nenhuma coisa solta (mais alta que um degrau) está no meio.
      const livre = atual.livre(nx, nz) && !coisaBloqueia(nx, nz, pe + PASSO);
      if (livre || sobeEm(nx, nz, x, z)) {
        // Um degrau baixo sobe-se andando; em cima de algo, os pés ficam lá em cima.
        const s = solo(nx, nz);
        if (s > pe) {
          pe = s;
          if (subida < 0) subida = 0;
        }
        void controles.moveTo(nx, pe + olhos(), nz, false);
        if (!livre) return true;
        // Passou por uma porta: sai para a rua ou entra na casa.
        const casa = atual.entrada?.(nx, nz) ?? null;
        if (atual.saiu(nx, nz)) {
          trocando = true;
          queueMicrotask(opcoes.aoSairPelaPorta);
        } else if (casa) {
          trocando = true;
          queueMicrotask(() => opcoes.aoEntrarPor(casa));
        }
        return true;
      }
    }
    return false;
  };

  /** Direção para onde se olha, no chão (sem subir nem descer). */
  const olhando = (): THREE.Vector3 => {
    controles.getTarget(olho);
    controles.getPosition(frente);
    frente.subVectors(olho, frente).setY(0);
    if (frente.lengthSq() < 1e-8) frente.set(0, 0, -1);
    return frente.normalize();
  };

  const rodinha = (e: WheelEvent): void => {
    if (!atual) return;
    e.preventDefault();
    destino = null;
    if (descanso) {
      levantar();
      return;
    }
    // Cada giro da rodinha soma um "embalo", que é gasto aos poucos, quadro a quadro:
    // a pessoa desliza e vai parando, em vez de dar saltos.
    const linhas = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
    const passo = THREE.MathUtils.clamp(-e.deltaY * linhas * 0.0022, -0.3, 0.3);
    // A direção é a do ponto do chão para onde o mouse aponta (o raio do olho até o cursor).
    const r = tela.getBoundingClientRect();
    const cam = controles.camera;
    // Com o mouse preso, o "cursor" é a mira no meio da tela.
    const preso = mousePreso();
    mira
      .set(preso ? 0 : ((e.clientX - r.left) / r.width) * 2 - 1, preso ? 0 : -((e.clientY - r.top) / r.height) * 2 + 1, 0.5)
      .unproject(cam)
      .sub(cam.position)
      .setY(0);
    const f = olhando();
    if (mira.lengthSq() < 1e-8) mira.copy(f);
    else {
      // Exagera o desvio: com o mouse na beira da tela, anda bem para aquele lado.
      const desvio = THREE.MathUtils.clamp(Math.atan2(f.x * mira.z - f.z * mira.x, f.x * mira.x + f.z * mira.z) * 2.2, -1.4, 1.4);
      const c = Math.cos(desvio);
      const sn = Math.sin(desvio);
      mira.set(f.x * c - f.z * sn, 0, f.x * sn + f.z * c);
    }
    if (Math.sign(passo) !== Math.sign(embalo)) {
      embalo = 0;
      rumo.copy(mira);
    } else rumo.lerp(mira, 0.5).normalize();
    embalo = THREE.MathUtils.clamp(embalo + passo, -1.6, 1.6);
  };
  tela.addEventListener('wheel', rodinha, { passive: false });

  const ignorar = (e: KeyboardEvent): boolean => {
    const el = e.target;
    return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest('.troca') !== null);
  };
  const CONTROLE = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE']);
  addEventListener('keydown', (e) => {
    // Espaço pula (só com os pés no chão; segurar não fica pulando sem parar).
    if (atual && e.code === 'Space' && !ignorar(e) && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      if (!e.repeat) pular();
      return;
    }
    if (!atual || !CONTROLE.has(e.code) || ignorar(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    destino = null;
    teclas.add(e.code);
  });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());

  // ----- Mouse preso (como num jogo): mexer o mouse olha em volta -----
  const mousePreso = (): boolean => document.pointerLockElement === tela;
  tela.addEventListener('pointerdown', (e) => {
    if (!atual) return;
    // Arrastando com o mouse, a visão vai para onde o mouse vai, como num jogo (e como com o
    // mouse preso). Com o dedo, arrasta-se a cena: o dedo "puxa" o que está na frente.
    const giro = e.pointerType === 'mouse' ? GIRO_ARRASTO : -GIRO_ARRASTO;
    controles.azimuthRotateSpeed = giro;
    controles.polarRotateSpeed = giro;
    if (e.pointerType !== 'mouse' || e.button !== 0 || mousePreso()) return;
    // Alguns navegadores devolvem uma promessa (que falha se o pedido for negado).
    const pedido = tela.requestPointerLock?.() as unknown as Promise<void> | undefined;
    pedido?.catch?.(() => {});
  });
  document.addEventListener('pointerlockchange', () => {
    // Preso, o arrastar do camera-controls sai de cena: quem gira é o movimento do mouse.
    if (atual) controles.mouseButtons.left = mousePreso() ? A.NONE : A.ROTATE;
  });
  document.addEventListener('mousemove', (e) => {
    if (!atual || !mousePreso()) return;
    void controles.rotate(-e.movementX * SENSIBILIDADE, -e.movementY * SENSIBILIDADE, false);
  });
  const soltarMouse = (): void => {
    if (mousePreso()) document.exitPointerLock();
  };

  const entrar = (lugar: Lugar, onde?: Ponto): void => {
    if (!atual) {
      guardado = {
        posicao: controles.getPosition(new THREE.Vector3()),
        alvo: controles.getTarget(new THREE.Vector3()),
        minPolar: controles.minPolarAngle,
        maxPolar: controles.maxPolarAngle,
        minDist: controles.minDistance,
        maxDist: controles.maxDistance,
        az: controles.azimuthRotateSpeed,
        polar: controles.polarRotateSpeed,
        dollyCursor: controles.dollyToCursor,
        mouse: { ...controles.mouseButtons },
        toques: { ...controles.touches },
      };
    }
    pararEscada();
    pararAnimacao();
    cancelarAperto();
    acabarCoisas();
    atual = lugar;
    pisosVelhos = true;
    trocando = false;
    subida = 0;
    noAr = false;
    naMira = null;
    descanso = null;
    emPe = null;
    perto = null;
    destino = null;
    embalo = 0;
    controles.minDistance = 0;
    controles.maxDistance = PERTO;
    // Dá para olhar quase reto para baixo (e ver os próprios pés).
    controles.minPolarAngle = Math.PI * 0.06;
    controles.maxPolarAngle = Math.PI * 0.82;
    // Arrastar para a direita olha para a direita (por isso o sinal trocado).
    controles.azimuthRotateSpeed = GIRO_ARRASTO;
    controles.polarRotateSpeed = GIRO_ARRASTO;
    controles.dollyToCursor = false;
    controles.mouseButtons.left = mousePreso() ? A.NONE : A.ROTATE;
    controles.mouseButtons.middle = A.NONE;
    controles.mouseButtons.right = A.NONE;
    controles.mouseButtons.wheel = A.NONE;
    controles.touches.one = A.TOUCH_ROTATE;
    controles.touches.two = A.NONE;
    controles.touches.three = A.NONE;
    const { x, z, olharX, olharZ } = onde ?? lugar.inicio;
    const n = Math.hypot(olharX, olharZ) || 1;
    pe = chaoBase(x, z);
    const y = pe + olhos();
    void controles.setLookAt(x - (olharX / n) * PERTO, y + 0.01, z - (olharZ / n) * PERTO, x, y, z, false);
    antes.set(x, y, z);
    corpo.mostrar(true);
  };

  const sair = (): void => {
    if (!atual || !guardado) return;
    const g = guardado;
    pararEscada();
    pararAnimacao();
    cancelarAperto();
    acabarCoisas();
    // O inventário continua com o que foi guardado; a coisa na mão some até voltar a andar.
    esconderMao();
    // O que quebrou ou queimou volta inteiro para onde estava no começo.
    for (const o of efeitos.restaurar()) {
      const origem = origens.get(o);
      // Molhou, foi pego de novo e está guardado: fica no inventário.
      if (!origem || o.userData.naMao) continue;
      origem.pai.add(o);
      o.scale.copy(origem.escala);
      o.position.copy(origem.posicao);
      o.quaternion.copy(origem.giro);
      o.updateMatrixWorld(true);
      moveuCoisa(o);
    }
    atual = null;
    guardado = null;
    pe = 0;
    subida = 0;
    noAr = false;
    naAgua = 0;
    naMira = null;
    descanso = null;
    emPe = null;
    perto = null;
    eixoX = eixoY = 0;
    destino = null;
    teclas.clear();
    soltarMouse();
    corpo.mostrar(false);
    controles.minDistance = g.minDist;
    controles.maxDistance = g.maxDist;
    controles.minPolarAngle = g.minPolar;
    controles.maxPolarAngle = g.maxPolar;
    controles.azimuthRotateSpeed = g.az;
    controles.polarRotateSpeed = g.polar;
    controles.dollyToCursor = g.dollyCursor;
    Object.assign(controles.mouseButtons, g.mouse);
    Object.assign(controles.touches, g.toques);
    void controles.setLookAt(g.posicao.x, g.posicao.y, g.posicao.z, g.alvo.x, g.alvo.y, g.alvo.z, false);
  };

  const irPara = (ponto: THREE.Vector3): void => {
    if (!atual) return;
    if (descanso) levantar();
    embalo = 0;
    destino = new THREE.Vector3(ponto.x, 0, ponto.z);
  };

  const pular = (): void => {
    if (!atual || anima || escada) return;
    if (descanso) {
      levantar();
      return;
    }
    if (trocando || noAr || subida !== 0) return;
    controles.getTarget(olho);
    if (fundura(olho.x, olho.z) > 0 && pe < nivel(olho.x, olho.z) - 0.05) {
      // Na água o pulo é curto (a água segura), e espirra.
      subida = nadandoEm(olho.x, olho.z) ? IMPULSO * 0.45 : IMPULSO * 0.7;
      efeitos.respingo(opcoes.cena, new THREE.Vector3(olho.x, nivel(olho.x, olho.z) + TOPO_AGUA, olho.z), true);
      return;
    }
    subida = IMPULSO;
  };

  const mexer = (x: number, y: number): void => {
    eixoX = THREE.MathUtils.clamp(x, -1, 1);
    eixoY = THREE.MathUtils.clamp(y, -1, 1);
    if (x || y) destino = null;
  };

  /** Põe os olhos em (x, y, z) olhando na direção dada. */
  const olharDe = (x: number, y: number, z: number, dx: number, dy: number, dz: number): void => {
    const n = Math.hypot(dx, dy, dz) || 1;
    void controles.setLookAt(x - (dx / n) * PERTO, y - (dy / n) * PERTO, z - (dz / n) * PERTO, x, y, z, false);
    antes.set(x, y, z);
  };

  // ----- Deitar, sentar e levantar, vistos de fora -----
  // A câmera sai do olho e mostra o corpo indo até a rede (ou cama, banco…),
  // sentando, deitando e se ajeitando; depois volta para os olhos, já deitado.
  interface Trecho {
    para: Pose;
    dur: number;
  }
  interface Animacao {
    de: Pose;
    trechos: Trecho[];
    /** Segundos se ajeitando no fim (rolando um pouco de um lado para o outro). */
    ajeita: number;
    t: number;
    camIni: { pos: THREE.Vector3; alvo: THREE.Vector3 };
    camFora: { pos: THREE.Vector3; alvo: THREE.Vector3 };
    camFim: { pos: THREE.Vector3; alvo: THREE.Vector3 };
    fim: () => void;
  }
  let anima: Animacao | null = null;
  const SAI_DO_OLHO = 0.5;
  const VOLTA_AO_OLHO = 0.6;
  const suave = (x: number): number => {
    const k = THREE.MathUtils.clamp(x, 0, 1);
    return k * k * (3 - 2 * k);
  };
  /** Algo de verdade na frente da câmera (não o próprio corpo nem o que se leva na mão)? */
  const tapaVista = (o: THREE.Object3D | null): boolean => {
    if (!(o as THREE.Mesh | null)?.isMesh) return false;
    for (; o; o = o.parent) if (!o.visible || o.userData.naMao || o === corpo.grupo || o === controles.camera) return false;
    return true;
  };
  /** De onde olhar, de fora: das direções dadas, a mais livre (sem parede no meio). */
  const camaraDeFora = (alvo: THREE.Vector3, direcoes: THREE.Vector3[]): THREE.Vector3 => {
    let melhor = direcoes[0].clone().normalize();
    let livreMelhor = -1;
    for (const d of direcoes) {
      const n = d.clone().normalize();
      const longe = d.length();
      raio.set(alvo, n);
      raio.near = 0;
      raio.far = longe;
      const h = raio.intersectObject(opcoes.cena, true).find((x) => tapaVista(x.object));
      const livre = h ? h.distance - 0.25 : longe;
      if (livre > livreMelhor + 0.05) {
        livreMelhor = livre;
        melhor = n.multiplyScalar(Math.max(0.7, livre));
      }
      if (livre >= longe) break;
    }
    return alvo.clone().add(melhor);
  };
  /** Para a animação sem terminar (ao trocar de lugar ou sair). */
  const pararAnimacao = (): void => {
    if (!anima) return;
    anima = null;
    controles.enabled = true;
    corpo.deFora(false);
  };
  /** Começa a animação (ou, com movimento reduzido, vai direto para o fim). */
  const animar = (de: Pose, trechos: Trecho[], ajeita: number, alvo: THREE.Vector3, direcoes: THREE.Vector3[], olhoFim: THREE.Vector3, olharFim: THREE.Vector3, fim: () => void): void => {
    if (movimentoReduzido()) {
      fim();
      return;
    }
    const n = olharFim.clone().normalize();
    anima = {
      de,
      trechos,
      ajeita,
      t: 0,
      camIni: { pos: controles.getPosition(new THREE.Vector3()), alvo: controles.getTarget(new THREE.Vector3()) },
      camFora: { pos: camaraDeFora(alvo, direcoes), alvo },
      camFim: { pos: olhoFim.clone().addScaledVector(n, -PERTO), alvo: olhoFim.clone() },
      fim,
    };
    controles.maxDistance = 50;
    controles.minPolarAngle = 0.01;
    controles.maxPolarAngle = Math.PI * 0.95;
    controles.enabled = false;
    corpo.deFora(true);
  };
  /** Termina a animação agora (ou ela acabou): a câmera volta para os olhos. */
  const acabarAnimacao = (): void => {
    if (!anima) return;
    const a = anima;
    anima = null;
    controles.maxDistance = PERTO;
    controles.minPolarAngle = Math.PI * 0.06;
    controles.maxPolarAngle = Math.PI * 0.82;
    controles.enabled = true;
    corpo.deFora(false);
    a.fim();
  };
  /** A pose do corpo no instante t da animação. */
  const poseEm = (a: Animacao, t: number): Pose => {
    let de = a.de;
    let resta = t;
    for (const tr of a.trechos) {
      if (resta < tr.dur) return misturarPoses(de, tr.para, suave(resta / tr.dur));
      resta -= tr.dur;
      de = tr.para;
    }
    if (a.ajeita <= 0) return de;
    // Se ajeitando: rola um pouco para um lado e para o outro, cada vez menos.
    const k = Math.min(1, resta / a.ajeita);
    const rola = 0.14 * Math.sin(k * Math.PI * 4) * (1 - k);
    const p = misturarPoses(de, de, 0);
    p.giro.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rola));
    return p;
  };
  const camEntre = (de: { pos: THREE.Vector3; alvo: THREE.Vector3 }, para: { pos: THREE.Vector3; alvo: THREE.Vector3 }, k: number): void => {
    const s = suave(k);
    const pos = de.pos.clone().lerp(para.pos, s);
    const alvo = de.alvo.clone().lerp(para.alvo, s);
    void controles.setLookAt(pos.x, pos.y, pos.z, alvo.x, alvo.y, alvo.z, false);
  };
  const quadroAnimacao = (dt: number): void => {
    const a = anima!;
    a.t += dt;
    const corpoDura = a.trechos.reduce((s, tr) => s + tr.dur, 0) + a.ajeita;
    corpo.posar(poseEm(a, Math.min(a.t, corpoDura)));
    if (a.t < SAI_DO_OLHO) camEntre(a.camIni, a.camFora, a.t / SAI_DO_OLHO);
    else if (a.t < corpoDura) camEntre(a.camFora, a.camFora, 1);
    else if (a.t < corpoDura + VOLTA_AO_OLHO) camEntre(a.camFora, a.camFim, (a.t - corpoDura) / VOLTA_AO_OLHO);
    else acabarAnimacao();
  };

  /** Onde fica, ao lado da rede ou cama, quem vai deitar ou acabou de levantar (do lado de `de`). */
  const beirada = (a: Achado, de: THREE.Vector3): { meio: THREE.Vector3; lado: THREE.Vector3; pes: THREE.Vector3 } => {
    const { ponto: p, frente: d } = a;
    const meio = p.clone().addScaledVector(d, 0.8);
    const lado = new THREE.Vector3(-d.z, 0, d.x);
    if (lado.x * (de.x - meio.x) + lado.z * (de.z - meio.z) < 0) lado.negate();
    const pes = meio.clone().addScaledVector(lado, 0.55);
    pes.y = chaoBase(pes.x, pes.z);
    return { meio, lado, pes };
  };
  const CIMA = new THREE.Vector3(0, 1, 0);

  const descansar = (a: Achado): void => {
    if (!atual || descanso || trocando || anima) return;
    controles.getTarget(olho);
    const f = olhando();
    emPe = { x: olho.x, z: olho.z, olharX: f.x, olharZ: f.z };
    descanso = a;
    perto = null;
    destino = null;
    embalo = 0;
    subida = 0;
    noAr = false;
    const altura = atual.olhos ?? OLHOS;
    const { ponto: p, frente: d } = a;
    let olhoFim: THREE.Vector3;
    let olharFim: THREE.Vector3;
    if (a.descanso.jeito === 'deitar') {
      // Os olhos ficam uns 46 cm acima do apoio (a cabeça num travesseiro); olhando para os pés e para cima (o teto, o céu).
      const cima = 0.8;
      olhoFim = new THREE.Vector3(p.x, p.y + 0.46 * (altura / 1.6), p.z);
      olharFim = new THREE.Vector3(d.x * Math.cos(cima), Math.sin(cima), d.z * Math.cos(cima));
    } else {
      // Sentado, os olhos ficam uns 80 cm acima do assento (numa pessoa de 1,6 m de olhos).
      olhoFim = new THREE.Vector3(p.x + d.x * 0.12, p.y + altura * (1 - 0.82 / 1.6), p.z + d.z * 0.12);
      olharFim = new THREE.Vector3(d.x, -0.12, d.z);
    }
    const terminar = (): void => olharDe(olhoFim.x, olhoFim.y, olhoFim.z, olharFim.x, olharFim.y, olharFim.z);

    // O corpo: anda até lá, vira de costas, senta e (na rede, na cama) deita e se ajeita.
    const pes0 = new THREE.Vector3(olho.x, pe, olho.z);
    const inicio = poseDePe(pes0, f, altura);
    const ir = (ate: THREE.Vector3, viraPara: THREE.Vector3): Trecho[] => {
      const ida = ate.clone().sub(pes0).setY(0);
      const dist = ida.length();
      inicio.passo = dist > 0.05 ? 1 : 0;
      const andando = poseDePe(ate, dist > 0.05 ? ida.normalize() : f, altura);
      andando.passo = inicio.passo;
      andando.fase = dist * 5.5;
      return [
        { para: andando, dur: THREE.MathUtils.clamp(dist / 1.3, 0.2, 1.6) },
        { para: poseDePe(ate, viraPara, altura), dur: 0.35 },
      ];
    };
    if (a.descanso.jeito === 'deitar') {
      const { meio, lado, pes } = beirada(a, pes0);
      const olhoSentado = meio.clone().addScaledVector(lado, 0.12);
      olhoSentado.y = p.y + altura * (1 - 0.82 / 1.6);
      const trechos = [...ir(pes, lado), { para: poseSentado(olhoSentado, lado, altura, p.y - pes.y), dur: 0.6 }, { para: poseDeitado(olhoFim, d, altura), dur: 0.95 }];
      const alvo = meio.clone().add(new THREE.Vector3(0, 0.35, 0));
      const ladoD = lado.clone().multiplyScalar(2.3);
      animar(inicio, trechos, 1.0, alvo, [
        ladoD.clone().addScaledVector(d, 0.5).addScaledVector(CIMA, 1.3),
        ladoD.clone().negate().addScaledVector(d, 0.5).addScaledVector(CIMA, 1.3),
        d.clone().multiplyScalar(2.4).addScaledVector(CIMA, 1.4),
        new THREE.Vector3(0, 2.2, 0).addScaledVector(lado, 0.4),
      ], olhoFim, olharFim, terminar);
    } else {
      const frentePe = p.clone().addScaledVector(d, 0.45);
      frentePe.y = chaoBase(frentePe.x, frentePe.z);
      const trechos = [...ir(frentePe, d), { para: poseSentado(olhoFim, d, altura, p.y - frentePe.y), dur: 0.65 }];
      const alvo = p.clone().add(new THREE.Vector3(0, 0.45, 0));
      const ladoS = new THREE.Vector3(-d.z, 0, d.x);
      animar(inicio, trechos, 0.35, alvo, [
        d.clone().multiplyScalar(2.2).addScaledVector(ladoS, 0.9).addScaledVector(CIMA, 0.9),
        d.clone().multiplyScalar(2.2).addScaledVector(ladoS, -0.9).addScaledVector(CIMA, 0.9),
        ladoS.clone().multiplyScalar(2.2).addScaledVector(CIMA, 1.0),
        ladoS.clone().multiplyScalar(-2.2).addScaledVector(CIMA, 1.0),
      ], olhoFim, olharFim, terminar);
    }
  };

  const levantar = (): void => {
    if (!atual || !descanso || !emPe || anima) return;
    const a = descanso;
    const volta = emPe;
    const altura = atual.olhos ?? OLHOS;
    controles.getTarget(olho);
    const olhoAgora = olho.clone();
    const { ponto: p, frente: d } = a;
    descanso = null;
    emPe = null;
    procura = 0;
    subida = 0;
    // Levanta do lado de onde veio (se ali dá para ficar em pé; senão, onde estava antes).
    const deVolta = new THREE.Vector3(volta.x, 0, volta.z);
    let pes: THREE.Vector3;
    let frente: THREE.Vector3;
    const trechos: Trecho[] = [];
    let de: Pose;
    let alvo: THREE.Vector3;
    let direcoes: THREE.Vector3[];
    if (a.descanso.jeito === 'deitar') {
      const b = beirada(a, deVolta);
      pes = atual.livre(b.pes.x, b.pes.z) ? b.pes : new THREE.Vector3(volta.x, chaoBase(volta.x, volta.z), volta.z);
      frente = b.lado;
      de = poseDeitado(olhoAgora, d, altura);
      const olhoSentado = b.meio.clone().addScaledVector(b.lado, 0.12);
      olhoSentado.y = p.y + altura * (1 - 0.82 / 1.6);
      trechos.push({ para: poseSentado(olhoSentado, b.lado, altura, p.y - pes.y), dur: 0.7 });
      alvo = b.meio.clone().add(new THREE.Vector3(0, 0.5, 0));
      direcoes = [b.lado.clone().multiplyScalar(2.3).addScaledVector(d, 0.5).addScaledVector(CIMA, 1.2), b.lado.clone().multiplyScalar(-2.3).addScaledVector(CIMA, 1.2), new THREE.Vector3(0, 2.2, 0)];
    } else {
      const fp = p.clone().addScaledVector(d, 0.45);
      pes = atual.livre(fp.x, fp.z) ? new THREE.Vector3(fp.x, chaoBase(fp.x, fp.z), fp.z) : new THREE.Vector3(volta.x, chaoBase(volta.x, volta.z), volta.z);
      frente = d.clone();
      de = poseSentado(olhoAgora, d, altura, p.y - pes.y);
      alvo = p.clone().add(new THREE.Vector3(0, 0.6, 0));
      const ladoS = new THREE.Vector3(-d.z, 0, d.x);
      direcoes = [d.clone().multiplyScalar(2.2).addScaledVector(ladoS, 0.9).addScaledVector(CIMA, 0.9), ladoS.clone().multiplyScalar(2.2).addScaledVector(CIMA, 1.0)];
    }
    trechos.push({ para: poseDePe(pes, frente, altura), dur: 0.6 });
    pe = pes.y;
    const olhoFim = new THREE.Vector3(pes.x, pes.y + olhos(), pes.z);
    animar(de, trechos, 0, alvo, direcoes, olhoFim, frente, () => olharDe(olhoFim.x, olhoFim.y, olhoFim.z, frente.x, 0, frente.z));
  };

  const mover = (dt: number): void => {
    if (!atual) return;
    if (descanso) {
      // Deitado ou sentado: girar (Q e E) olha em volta; andar (setas, WASD, bolinha) levanta.
      let gira = 0;
      if (teclas.has('KeyQ')) gira += 1;
      if (teclas.has('KeyE')) gira -= 1;
      if (gira) void controles.rotate(gira * GIRO * dt, 0, false);
      const quer = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => teclas.has(k));
      if (quer || Math.hypot(eixoX, eixoY) > 0.5) levantar();
      return;
    }
    // Teclado: setas e WASD andam (para a frente é para onde se olha); Q e E giram.
    let anda = 0;
    let lado = 0;
    let gira = 0;
    if (teclas.has('ArrowUp') || teclas.has('KeyW')) anda += 1;
    if (teclas.has('ArrowDown') || teclas.has('KeyS')) anda -= 1;
    if (teclas.has('ArrowLeft') || teclas.has('KeyA')) lado -= 1;
    if (teclas.has('ArrowRight') || teclas.has('KeyD')) lado += 1;
    if (teclas.has('KeyQ')) gira += 1;
    if (teclas.has('KeyE')) gira -= 1;
    if (gira) void controles.rotate(gira * GIRO * dt, 0, false);
    // A bolinha soma aos teclados (e anda mais devagar com ela pouco puxada).
    anda += eixoY;
    lado += eixoX;
    if (embalo) {
      // No máximo 15 cm por quadro, para nunca pular por cima de uma parede.
      const d = THREE.MathUtils.clamp(embalo * (1 - Math.exp(-dt * (movimentoReduzido() ? 30 : 6))), -0.15, 0.15);
      embalo = Math.abs(embalo - d) < 0.003 ? 0 : embalo - d;
      if (!andar(rumo.x * d, rumo.z * d)) embalo = 0;
      // Andando para a frente, a visão vira aos poucos para onde se está indo.
      if (d > 0) {
        const f = olhando();
        const falta = Math.atan2(f.x * rumo.z - f.z * rumo.x, f.x * rumo.x + f.z * rumo.z);
        const vira = falta * (1 - Math.exp(-dt * (movimentoReduzido() ? 30 : 4)));
        if (Math.abs(vira) > 1e-4) void controles.rotate(-vira, 0, false);
      }
    }
    if (anda || lado) {
      const f = olhando();
      // Na diagonal não anda mais depressa; com a bolinha pouco puxada, anda devagar.
      const forca = Math.hypot(anda, lado);
      const passo = (VELOCIDADE * dt * Math.min(1, forca)) / forca;
      // Direita = frente girada 90° no chão.
      andar((f.x * anda - f.z * lado) * passo, (f.z * anda + f.x * lado) * passo);
      return;
    }
    // Tocou no chão: vai andando até lá (ou pula, com movimento reduzido).
    if (destino) {
      controles.getTarget(olho);
      const dx = destino.x - olho.x;
      const dz = destino.z - olho.z;
      const falta = Math.hypot(dx, dz);
      if (falta < 0.05) {
        destino = null;
        return;
      }
      // Com movimento reduzido, chega de uma vez (mas em passos curtos, para não atravessar parede).
      let resta = movimentoReduzido() ? falta : Math.min(falta, VELOCIDADE * 1.6 * dt);
      while (resta > 1e-4) {
        const passo = Math.min(resta, 0.2);
        resta -= passo;
        if (!andar((dx / falta) * passo, (dz / falta) * passo, false)) {
          destino = null;
          break;
        }
      }
    }
  };

  // ----- A mão: pegar uma coisa, levar e pôr em outro lugar -----
  interface NaMao {
    coisa: Coisa;
    /** Da origem da coisa até o fundo dela; altura e meia largura. */
    baixo: number;
    /** Da origem até o meio da caixa dela, quando foi pega. */
    meio: THREE.Vector3;
    /** Vai com as duas mãos (larga) ou numa só (pequena, ou comprida como um remo). */
    duas: boolean;
    altura: number;
    meia: number;
    /** Vista por quem segura: meia largura (onde vão as mãos) e meia profundidade. */
    lado: number;
    fundo: number;
    /** Altura, do fundo da coisa, em que as duas mãos pegam (userData.pega, se não for perto do alto). */
    pega: number;
    /** Como ela estava no mundo, e para onde se olhava quando foi pega. */
    giro0: THREE.Quaternion;
    olhar0: number;
  }
  let mao: NaMao | null = null;
  /** Em pé e fina, como uma enxada: segura-se pelo cabo, com uma mão. */
  const altaEFina = (altura: number, meia: number): boolean => altura > 0.7 && altura > 7 * meia;
  /** Meia largura e meia profundidade da coisa, para quem olha para ela agora. */
  const medirDeFrente = (o: THREE.Object3D): { lado: number; fundo: number } => {
    const f = olhando();
    const p = new THREE.Vector3();
    const l = [Infinity, -Infinity];
    const z = [Infinity, -Infinity];
    o.traverse((n) => {
      const pos = (n as THREE.Mesh).geometry?.getAttribute('position');
      for (let i = 0; pos && i < pos.count; i++) {
        p.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(n.matrixWorld);
        const a = p.x * f.z - p.z * f.x;
        const b = p.x * f.x + p.z * f.z;
        l[0] = Math.min(l[0], a);
        l[1] = Math.max(l[1], a);
        z[0] = Math.min(z[0], b);
        z[1] = Math.max(z[1], b);
      }
    });
    return { lado: Math.max(0, (l[1] - l[0]) / 2), fundo: Math.max(0, (z[1] - z[0]) / 2) };
  };
  /** Onde a coisa estava no começo. */
  interface Origem {
    pai: THREE.Object3D;
    posicao: THREE.Vector3;
    giro: THREE.Quaternion;
    escala: THREE.Vector3;
  }
  const origens = new Map<THREE.Object3D, Origem>();
  /** As medidas de cada coisa guardada, tiradas quando ela foi pega. */
  const medidas = new Map<Coisa, NaMao>();
  let naMira: Coisa | null = null;
  const caixa = new THREE.Box3();
  const tamanho = new THREE.Vector3();
  const EIXO_Y = new THREE.Vector3(0, 1, 0);
  const giroDaVista = (): number => {
    const f = olhando();
    return Math.atan2(f.x, f.z);
  };
  /** Para onde se olha (com o subir e o descer), com tamanho 1. */
  const vista = (): THREE.Vector3 => {
    controles.getTarget(olho);
    return controles.getPosition(new THREE.Vector3()).sub(olho).negate().normalize();
  };
  /** Dá para chegar até o ponto sem passar por uma parede? */
  const semParedeAte = (p: THREE.Vector3): boolean => {
    const paredes = atual?.paredes;
    if (!paredes?.length) return true;
    controles.getTarget(olho);
    ate.copy(p).sub(olho);
    const d = ate.length();
    raio.set(olho, ate.normalize());
    raio.near = 0;
    raio.far = d;
    return raio.intersectObjects(paredes, false).length === 0;
  };
  /** Põe o objeto nesta posição e neste giro do mundo (qualquer que seja o pai dele). */
  const colocar = (o: THREE.Object3D, posicao: THREE.Vector3, giro: THREE.Quaternion): void => {
    const pai = o.parent;
    if (!pai) return;
    pai.updateWorldMatrix(true, false);
    o.position.copy(pai.worldToLocal(posicao.clone()));
    o.quaternion.copy(pai.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(giro));
    o.updateMatrixWorld(true);
    moveuCoisa(o);
  };
  const pegar = (c: Coisa): void => {
    if (!atual || descanso || trocando || anima || escada || c.objeto.userData.naMao) return;
    if (c.objeto.userData.queimando) {
      efeitos.aviso('Está pegando fogo: não dá para pegar!');
      return;
    }
    const o = c.objeto;
    if (!o.parent) return;
    // Guarda onde a coisa estava no começo (para voltar inteira, se quebrar ou queimar).
    if (!origens.has(o)) origens.set(o, { pai: o.parent, posicao: o.position.clone(), giro: o.quaternion.clone(), escala: o.scale.clone() });
    o.updateWorldMatrix(true, true);
    caixa.setFromObject(o);
    caixa.getSize(tamanho);
    const w = o.getWorldPosition(new THREE.Vector3());
    const medida: NaMao = {
      coisa: c,
      baixo: w.y - caixa.min.y,
      meio: caixa.getCenter(new THREE.Vector3()).sub(w),
      // Comprida e fina (remo, vara), deitada: segura-se pelo meio, com uma mão.
      duas:
        Math.max(tamanho.x, tamanho.z) / 2 >= UMA_MAO &&
        !altaEFina(tamanho.y, Math.max(tamanho.x, tamanho.z) / 2) &&
        !(tamanho.y < 0.3 && Math.max(tamanho.x, tamanho.z) > 0.6 && Math.max(tamanho.x, tamanho.z) > 2.5 * Math.min(tamanho.x, tamanho.z)),
      altura: tamanho.y,
      meia: Math.max(tamanho.x, tamanho.z) / 2,
      ...medirDeFrente(o),
      pega: (o.userData.pega as number | undefined) ?? Math.max(tamanho.y * 0.75, tamanho.y - 0.2),
      giro0: o.getWorldQuaternion(new THREE.Quaternion()),
      olhar0: giroDaVista(),
    };
    if (!inventario.guardar(c)) {
      efeitos.aviso('Não cabe mais nada: solte alguma coisa antes.');
      return;
    }
    medidas.set(c, medida);
    // Sai do lugar onde estava: o que está guardado vai junto com a pessoa, de uma casa para outra.
    opcoes.cena.attach(o);
    o.userData.naMao = true;
    o.visible = false;
    moveuCoisa(o);
    pisosVelhos = true;
    naMira = null;
    perto = null;
    noMao();
  };
  /** A mão mostra o que está no espaço escolhido do inventário. */
  const conferirMao = (): void => {
    const c = inventario.naMao();
    if (c === (mao?.coisa ?? null)) return;
    if (mao) mao.coisa.objeto.visible = false;
    mao = (c && medidas.get(c)) ?? null;
    procura = 0;
  };
  /** Deitado, sentado, na escada ou fora da primeira pessoa: a coisa fica guardada, fora da vista. */
  const esconderMao = (): void => {
    if (mao) mao.coisa.objeto.visible = false;
    mao = null;
    camadaDaMao();
  };
  /**
   * Leva a coisa nas mãos (corpo.ts): larga, entre as duas, presa pelos lados;
   * pequena, em cima da palma da direita. Vira junto com quem olha, mas fica em pé.
   */
  const naCamera = new THREE.Vector3();
  /** A coisa na mão vai desenhada por cima; ao largar, volta a ser desenhada junto com a cena. */
  let desenhadaPorCima: THREE.Object3D | null = null;
  const camadaDaMao = (): void => {
    const agora = mao?.coisa.objeto ?? null;
    if (agora === desenhadaPorCima) return;
    if (desenhadaPorCima) opcoes.porCima?.(desenhadaPorCima, false);
    if (agora) opcoes.porCima?.(agora, true);
    desenhadaPorCima = agora;
  };
  const noMao = (): void => {
    conferirMao();
    camadaDaMao();
    if (!mao) return;
    mao.coisa.objeto.visible = true;
    const duas = mao.duas;
    // As mãos seguram a coisa larga pelos lados, perto da borda (ela fica mais baixa e
    // não tapa a vista); a pequena fica sobre a palma.
    // A que passa da abertura dos braços vai mais para a frente: as mãos pegam na beirada de cá.
    const aberta = (ABRE - 0.02) / Math.max(mao.lado, ABRE);
    if (duas) naCamera.set(0, MAO_Y + mao.altura / 2 - mao.pega, MAO_Z - (mao.lado > ABRE ? mao.fundo * Math.sqrt(1 - aberta * aberta) : 0));
    // Alta e fina (enxada, pá): a mão fecha no meio do cabo.
    else if (altaEFina(mao.altura, mao.meia)) naCamera.set(MAO_X - 0.02, MAO_Y + 0.05, MAO_Z);
    else naCamera.set(MAO_X - 0.04, MAO_Y + 0.03 + mao.altura / 2, MAO_Z);
    const cam = controles.camera;
    cam.updateMatrixWorld();
    const meio = cam.localToWorld(naCamera);
    const vira = new THREE.Quaternion().setFromAxisAngle(EIXO_Y, giroDaVista() - mao.olhar0);
    const giro = vira.clone().multiply(mao.giro0);
    // O meio da coisa vai às mãos; a origem dela fica deslocada do meio (girando junto).
    const alvo = meio.sub(mao.meio.clone().applyQuaternion(vira));
    colocar(mao.coisa.objeto, alvo, giro);
  };
  const soltar = (): void => {
    if (!atual || !mao) return;
    const m = mao;
    controles.getTarget(olho);
    const v = vista();
    const f = olhando();
    // Olhando para uma superfície de cima (chão, mesa, banco) ao alcance: põe lá.
    raio.set(olho, v);
    raio.near = 0;
    raio.far = 2.6;
    const h = raio.intersectObject(opcoes.cena, true).find((x) => pisavel(x.object));
    let lugar: THREE.Vector3 | null = null;
    if (h?.face) {
      if (h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.55) lugar = h.point.clone();
      else {
        // Mirando algo de pé (encosto, parede, tronco): a coisa desce até o que houver embaixo, rente a ele.
        lugar = h.point.clone().addScaledVector(v, -(0.05 + m.meia));
        lugar.y = superficie(lugar.x, lugar.z, h.point.y) ?? chaoBase(lugar.x, lugar.z);
      }
      // Nunca em cima de quem está soltando.
      if (Math.hypot(lugar.x - olho.x, lugar.z - olho.z) < 0.3 + m.meia) lugar = null;
    }
    if (!lugar) {
      // Senão, no chão na frente (antes de uma parede, se houver uma perto).
      let d = 0.45 + m.meia;
      if (h && h.distance < d + 0.3) d = Math.max(0.3, h.distance - 0.25 - m.meia);
      lugar = olho.clone().addScaledVector(f, d);
      lugar.y = superficie(lugar.x, lugar.z, olho.y - 0.3) ?? chaoBase(lugar.x, lugar.z);
    }
    por(lugar);
  };
  // ----- Pôr, jogar, quebrar e queimar -----
  const efeitos = criarEfeitos(tela.parentElement ?? tela);
  /** "a panela" → "A panela". */
  const Maiuscula = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
  /** Uma coisa indo da mão para onde foi posta (sem cair: pôr com a mão). */
  let pondo: { coisa: Coisa; de: THREE.Vector3; para: THREE.Vector3; giro: THREE.Quaternion; t: number } | null = null;
  /** Uma coisa no ar (jogada ou caindo), com o fundo `baixo` abaixo da origem dela. */
  let voo: { coisa: Coisa; p: THREE.Vector3; v: THREE.Vector3; baixo: number; giro: THREE.Quaternion; gira: number } | null = null;
  const GIRO_Y = new THREE.Vector3(0, 1, 0);

  /** A coisa chegou onde ia: quebra, queima, assa ou só fica. */
  const pousou = (c: Coisa, impacto: number): void => {
    const o = c.objeto;
    (atual?.grupo ?? opcoes.cena).attach(o);
    o.userData.naMao = false;
    moveuCoisa(o);
    pisosVelhos = true;
    procura = 0;
    o.updateWorldMatrix(true, true);
    const meio = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    if (fogoEm(meio)) {
      if (c.feito === 'barro') efeitos.aviso(`${Maiuscula(c.nome)} aguenta o fogo: a cerâmica é feita para ir ao fogo.`);
      else if (c.feito === 'louca') efeitos.aviso(`${Maiuscula(c.nome)} aguenta o calor, mas fica pelando.`);
      else if (c.feito === 'palha' || c.feito === 'madeira') {
        efeitos.queimar(o, 'some');
        efeitos.aviso(`${Maiuscula(c.nome)} pegou fogo!`);
      } else if (c.feito === 'fruta') {
        efeitos.queimar(o, 'assa');
        efeitos.aviso(`${Maiuscula(c.nome)} assou no fogo.`);
      }
      return;
    }
    // Caiu na água: o que é leve boia; barro e louça vão para o fundo.
    const d = fundura(meio.x, meio.z);
    if (d > 0.05) {
      const sup = nivel(meio.x, meio.z) + TOPO_AGUA;
      efeitos.respingo(opcoes.cena, new THREE.Vector3(meio.x, sup, meio.z), impacto > 1.5);
      efeitos.molhou(o);
      if (c.feito === 'barro' || c.feito === 'louca') efeitos.aviso(`${Maiuscula(c.nome)} afundou na água.`);
      else {
        const caixaO = new THREE.Box3().setFromObject(o);
        // Boia com um terço para fora da água (e sempre um pouco à mostra).
        o.position.y += sup + Math.max(0.025, (caixaO.max.y - caixaO.min.y) * 0.33) - caixaO.max.y;
        o.updateMatrixWorld(true);
        moveuCoisa(o);
        efeitos.aviso(`${Maiuscula(c.nome)} está boiando.`);
      }
      return;
    }
    // Louça é mais frágil que barro; pôr com a mão (impacto 0) nunca quebra.
    if ((c.feito === 'louca' && impacto > 2.5) || (c.feito === 'barro' && impacto > 3.2)) {
      efeitos.quebrar(o);
      efeitos.aviso(`${Maiuscula(c.nome)} caiu e quebrou!`);
    }
  };

  /** A coisa sai do inventário e da mão (vai para o chão, para uma mesa, pelo ar). */
  const largar = (m: NaMao): void => {
    inventario.tirar(m.coisa);
    medidas.delete(m.coisa);
    mao = null;
    camadaDaMao();
    procura = 0;
  };

  /** Larga o que está na mão: põe com a mão em `lugar` ou, se é bem mais baixo que os pés, deixa cair lá. */
  const por = (lugar: THREE.Vector3): void => {
    if (!mao || pondo || voo) return;
    const m = mao;
    const o = m.coisa.objeto;
    const de = o.getWorldPosition(new THREE.Vector3());
    const giro = m.giro0.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(GIRO_Y, giroDaVista() - m.olhar0));
    largar(m);
    if (lugar.y < pe - 0.6) {
      // Lá embaixo (do alto de uma mesa para o chão): cai.
      const queda = Math.max(0.05, de.y - m.baixo - lugar.y);
      const tf = Math.sqrt((2 * queda) / GRAVIDADE);
      voo = { coisa: m.coisa, p: de, v: new THREE.Vector3((lugar.x - de.x) / tf, 0, (lugar.z - de.z) / tf), baixo: m.baixo, giro, gira: 0 };
      return;
    }
    pondo = { coisa: m.coisa, de, para: new THREE.Vector3(lugar.x, lugar.y + m.baixo, lugar.z), giro, t: 0 };
  };

  /** Joga o que está na mão para cair em `alvo` (um arco, como uma pedra jogada). */
  const jogar = (alvo: THREE.Vector3): void => {
    if (!mao || pondo || voo) return;
    const m = mao;
    const o = m.coisa.objeto;
    const de = o.getWorldPosition(new THREE.Vector3());
    const para = alvo.clone().add(new THREE.Vector3(0, m.baixo, 0));
    const tf = THREE.MathUtils.clamp(de.distanceTo(para) / 7, 0.3, 1.1);
    const v = para.clone().sub(de).divideScalar(tf).add(new THREE.Vector3(0, 0.5 * GRAVIDADE * tf, 0));
    const giro = m.giro0.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(GIRO_Y, giroDaVista() - m.olhar0));
    largar(m);
    voo = { coisa: m.coisa, p: de, v, baixo: m.baixo, giro, gira: movimentoReduzido() ? 0 : 5 };
  };

  const pertoDaParede = new THREE.Vector3();
  /** Cada quadro: o que está sendo posto ou está no ar. */
  const moverCoisas = (dt: number): void => {
    if (pondo) {
      const q = pondo;
      q.t = Math.min(1, q.t + dt / (movimentoReduzido() ? 0.01 : 0.28));
      const s = q.t * q.t * (3 - 2 * q.t);
      const p = q.de.clone().lerp(q.para, s);
      p.y += Math.sin(q.t * Math.PI) * 0.08;
      colocar(q.coisa.objeto, p, q.giro);
      if (q.t >= 1) {
        pondo = null;
        pousou(q.coisa, 0);
      }
    }
    if (voo) {
      const q = voo;
      const passo = Math.min(dt, 0.05);
      q.v.y -= GRAVIDADE * passo;
      const prox = q.p.clone().addScaledVector(q.v, passo);
      // Bateu numa parede: perde o embalo de lado e cai rente a ela.
      const paredes = atual?.paredes;
      const lado = Math.hypot(prox.x - q.p.x, prox.z - q.p.z);
      if (paredes?.length && lado > 1e-4) {
        raio.set(q.p, pertoDaParede.set(prox.x - q.p.x, 0, prox.z - q.p.z).normalize());
        raio.near = 0;
        raio.far = lado + 0.12;
        if (raio.intersectObjects(paredes, false).length) {
          q.v.x = q.v.z = 0;
          prox.x = q.p.x;
          prox.z = q.p.z;
        }
      }
      const chao = superficie(prox.x, prox.z, q.p.y - q.baixo + 0.05) ?? chaoBase(prox.x, prox.z);
      let chegou = false;
      if (prox.y - q.baixo <= chao) {
        prox.y = chao + q.baixo;
        chegou = true;
      }
      if (q.gira) q.giro.premultiply(new THREE.Quaternion().setFromAxisAngle(GIRO_Y, q.gira * passo));
      q.p.copy(prox);
      colocar(q.coisa.objeto, prox, q.giro);
      if (chegou) {
        voo = null;
        pousou(q.coisa, Math.abs(q.v.y));
      }
    }
  };
  /** Trocou de lugar ou saiu no meio: o que estava sendo posto ou no ar fica onde ia. */
  const acabarCoisas = (): void => {
    if (pondo) {
      colocar(pondo.coisa.objeto, pondo.para, pondo.giro);
      (atual?.grupo ?? opcoes.cena).attach(pondo.coisa.objeto);
      pondo.coisa.objeto.userData.naMao = false;
      moveuCoisa(pondo.coisa.objeto);
      pondo = null;
    }
    if (voo) {
      const p = voo.p.clone();
      p.y = chaoBase(p.x, p.z) + voo.baixo;
      colocar(voo.coisa.objeto, p, voo.giro);
      (atual?.grupo ?? opcoes.cena).attach(voo.coisa.objeto);
      voo.coisa.objeto.userData.naMao = false;
      moveuCoisa(voo.coisa.objeto);
      voo = null;
    }
  };

  /** Pôs a mão no fogo. */
  const queimarMao = (): void => {
    efeitos.queimou();
    efeitos.aviso('Ai! O fogo queima: nunca ponha a mão no fogo.');
    corpo.susto();
  };

  // ----- Apertar e segurar na tela (ou no meio da visão, com o mouse preso) -----
  // Numa coisa: pega (vai para o inventário). Com algo na mão, em outro lugar (ou num banco, que
  // serve de apoio): põe ali, se é perto, ou joga lá, se é longe.
  // No fogo: queima a mão.
  type Gesto = 'pegar' | 'longe' | 'fogo' | 'por' | 'jogar';
  const SEGURAR = 450; // ms
  const anel = document.createElement('div');
  anel.className = 'segurar';
  anel.hidden = true;
  anel.setAttribute('aria-hidden', 'true');
  (tela.parentElement ?? tela).append(anel);
  let aperto: { id: number; x: number; y: number; anda: number; espera: number } | null = null;
  const ndc = new THREE.Vector2();
  /** O que se apertou: um ponto e o que há nele (null: o chão, achado pela altura dos pés). */
  interface Toque {
    point: THREE.Vector3;
    distance: number;
    object: THREE.Object3D | null;
    face?: THREE.Face | null;
    coisa?: Coisa | null;
  }
  const chaoDoToque = new THREE.Plane();
  /** O que está no ponto (x, y) da tela (no meio dela, com o mouse preso). */
  const naTela = (x: number, y: number): Toque | undefined => {
    const r = tela.getBoundingClientRect();
    if (document.pointerLockElement === tela) {
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ndc, controles.camera);
    raio.near = 0;
    raio.far = 40;
    const h: Toque | undefined = raio.intersectObject(opcoes.cena, true).find((x) => tapaVista(x.object));
    // Uma coisa cuja caixa o raio cruza antes do que ele acertou, ou logo atrás (a boca de um
    // cesto, ou um cesto encostado numa pessoa): não precisa de pontaria perfeita.
    const c = coisaNoRaio(raio.ray, (h?.distance ?? 40) + (h && !ehFogo(h.object) ? 0.35 : 0.05));
    if (c && (!h || coisaDe(h.object) !== c.coisa)) {
      return { point: raio.ray.at(c.distancia, new THREE.Vector3()), distance: c.distancia, object: c.coisa.objeto, coisa: c.coisa };
    }
    if (h) return h;
    // Nada acertado: o chão onde se pisa, se o raio desce até ele.
    chaoDoToque.set(CIMA, -pe);
    const p = raio.ray.intersectPlane(chaoDoToque, new THREE.Vector3());
    return p ? { point: p, distance: p.distanceTo(raio.ray.origin), object: null } : undefined;
  };
  const gestoEm = (h: Toque | undefined): Gesto | null => {
    if (!h || !atual || anima || escada || descanso || trocando || pondo || voo) return null;
    controles.getTarget(olho);
    const longe = h.point.distanceTo(olho);
    const c = h.coisa ?? coisaDe(h.object);
    if (mao && !(c && longe <= ALCANCE_MAO + 0.4 && !ehMovel(c.objeto))) return longe <= 2.6 ? 'por' : 'jogar';
    if (ehFogo(h.object)) return longe <= 2.8 ? 'fogo' : null;
    if (!c || c.objeto.userData.queimando) return null;
    return longe <= ALCANCE_MAO + 0.4 ? 'pegar' : 'longe';
  };
  const cancelarAperto = (): void => {
    if (!aperto) return;
    clearTimeout(aperto.espera);
    aperto = null;
    anel.hidden = true;
    anel.classList.remove('enchendo');
  };
  const fazerGesto = (x: number, y: number): void => {
    const h = naTela(x, y);
    const g = gestoEm(h);
    if (!g || !h) return;
    if (g === 'pegar') {
      const c = h.coisa ?? coisaDe(h.object);
      if (c) pegar(c);
    } else if (g === 'longe') efeitos.aviso('Está longe: chegue mais perto para pegar.');
    else if (g === 'fogo') queimarMao();
    else if (g === 'jogar') jogar(h.point);
    else if (g === 'por' && mao) {
      // Numa superfície de cima: ali; senão, no que houver embaixo, rente ao que se apertou.
      const normal = h.face && h.object ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : CIMA;
      let lugar = h.point.clone();
      if (normal.y <= 0.55) {
        lugar = h.point.clone().addScaledVector(raio.ray.direction, -(0.05 + mao.meia));
        lugar.y = superficie(lugar.x, lugar.z, h.point.y) ?? chaoBase(lugar.x, lugar.z);
      }
      controles.getTarget(olho);
      if (Math.hypot(lugar.x - olho.x, lugar.z - olho.z) < 0.3 + mao.meia) soltar();
      else por(lugar);
    }
  };
  tela.addEventListener(
    'pointerdown',
    (e) => {
      cancelarAperto();
      delete tela.dataset.segurou;
      if (!atual || anima || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (!gestoEm(naTela(e.clientX, e.clientY))) return;
      const r = (tela.parentElement ?? tela).getBoundingClientRect();
      const preso = document.pointerLockElement === tela;
      anel.style.left = `${preso ? r.width / 2 : e.clientX - r.left}px`;
      anel.style.top = `${preso ? r.height / 2 : e.clientY - r.top}px`;
      anel.hidden = false;
      anel.classList.remove('enchendo');
      void anel.offsetWidth;
      anel.classList.add('enchendo');
      const { clientX: x, clientY: y } = e;
      aperto = {
        id: e.pointerId,
        x,
        y,
        anda: 0,
        espera: window.setTimeout(() => {
          cancelarAperto();
          tela.dataset.segurou = '1';
          fazerGesto(x, y);
        }, SEGURAR),
      };
    },
    { capture: true },
  );
  tela.addEventListener(
    'pointermove',
    (e) => {
      if (!aperto || e.pointerId !== aperto.id) return;
      // Arrastar é olhar em volta, não segurar.
      aperto.anda += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (aperto.anda > 12 || Math.hypot(e.clientX - aperto.x, e.clientY - aperto.y) > 12) cancelarAperto();
    },
    { capture: true },
  );
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    tela.addEventListener(tipo, (e) => {
      if (aperto && e.pointerId === aperto.id) cancelarAperto();
    });
  }


  // ----- Escadas para outro andar (porão, sótão) -----
  /** Descendo ou subindo uma escada: o olho vai pelo caminho, de frente para os degraus. */
  let escada: { p: Passagem; pontos: THREE.Vector3[]; comp: number[]; total: number; t: number; dur: number } | null = null;
  const pertoDePassagem = (): Passagem | null => {
    if (!atual?.passagens || trocando || descanso || anima || escada) return null;
    controles.getTarget(olho);
    for (const p of atual.passagens) {
      if (Math.hypot(olho.x - p.x, olho.z - p.z) <= (p.perto ?? 1.1) && Math.abs(pe - chaoBase(p.x, p.z)) < 0.4) return p;
    }
    return null;
  };
  const passar = (p: Passagem): void => {
    if (!atual || escada || anima || descanso || trocando) return;
    // Na escada, as duas mãos seguram os degraus: o que estava nelas fica guardado.
    esconderMao();
    cancelarAperto();
    controles.getTarget(olho);
    const pontos = [olho.clone(), ...p.caminho.map((v) => v.clone())];
    const comp = [0];
    for (let i = 1; i < pontos.length; i++) comp.push(comp[i - 1] + pontos[i].distanceTo(pontos[i - 1]));
    const total = comp[comp.length - 1] || 1;
    escada = { p, pontos, comp, total, t: 0, dur: movimentoReduzido() ? 0.01 : Math.max(1.4, total * 0.75) };
    destino = null;
    embalo = 0;
    controles.enabled = false;
    corpo.mostrar(false);
  };
  const noCaminho = new THREE.Vector3();
  const quadroEscada = (dt: number): void => {
    if (!escada) return;
    const e = escada;
    e.t = Math.min(1, e.t + dt / e.dur);
    const k = e.t * e.t * (3 - 2 * e.t);
    const s = k * e.total;
    let i = 1;
    while (i < e.comp.length - 1 && e.comp[i] < s) i++;
    const f = (s - e.comp[i - 1]) / Math.max(1e-6, e.comp[i] - e.comp[i - 1]);
    noCaminho.lerpVectors(e.pontos[i - 1], e.pontos[i], THREE.MathUtils.clamp(f, 0, 1));
    // Um degrau de cada vez: o corpo balança de leve a cada um (uns 25 cm).
    if (!movimentoReduzido()) noCaminho.y += Math.sin((s / 0.25) * Math.PI) * 0.025 * Math.sin(e.t * Math.PI);
    // Descendo, olha os degraus lá embaixo; subindo, o alçapão lá em cima.
    const inclina = (e.p.sentido === 'descer' ? -0.55 : 0.6) * Math.sin(Math.min(1, e.t * 3) * Math.PI * 0.5);
    const n = Math.hypot(e.p.olharX, e.p.olharZ) || 1;
    const dx = (e.p.olharX / n) * Math.cos(inclina);
    const dz = (e.p.olharZ / n) * Math.cos(inclina);
    const dy = Math.sin(inclina);
    void controles.setLookAt(noCaminho.x - dx * PERTO, noCaminho.y - dy * PERTO, noCaminho.z - dz * PERTO, noCaminho.x, noCaminho.y, noCaminho.z, false);
    if (e.t >= 1) {
      escada = null;
      controles.enabled = true;
      const { lugar, onde } = e.p.destino();
      entrar(lugar, onde);
    }
  };
  /** Saiu no meio da escada: termina do outro lado ou para onde estava (sair). */
  const pararEscada = (): void => {
    if (!escada) return;
    escada = null;
    controles.enabled = true;
  };

  // ----- Na água -----
  /** 0: seco; 1: no raso; 2: nadando. */
  let naAgua = 0;
  let semRespingo = 0;
  const ultimoRespingo = new THREE.Vector3();
  const agua = (dt: number): void => {
    controles.getTarget(olho);
    // Na água só quem está com os pés dentro dela (não em cima de uma ponte, de uma canoa).
    const d = noAr || pe > nivel(olho.x, olho.z) - 0.05 ? 0 : fundura(olho.x, olho.z);
    const agora = d <= 0 ? 0 : nadandoEm(olho.x, olho.z) ? 2 : 1;
    const sup = new THREE.Vector3(olho.x, nivel(olho.x, olho.z) + TOPO_AGUA, olho.z);
    if (agora !== naAgua) {
      if (agora > 0 && naAgua === 0) efeitos.respingo(opcoes.cena, sup, true);
      if (agora === 2) efeitos.aviso('Aqui é fundo: você está nadando.');
      else if (agora === 1 && naAgua === 0) efeitos.aviso('Na água: anda-se mais devagar.');
      naAgua = agora;
      ultimoRespingo.copy(sup);
    }
    // Andando ou nadando, a água faz anéis em volta.
    semRespingo -= dt;
    if (agora > 0 && semRespingo <= 0 && ultimoRespingo.distanceTo(sup) > 0.35) {
      efeitos.respingo(opcoes.cena, sup);
      ultimoRespingo.copy(sup);
      semRespingo = 0.25;
    }
  };

  const quadro = (dt: number): void => {
    if (!atual) return;
    if (++idadePisos > 600) pisosVelhos = true;
    efeitos.quadro(dt);
    moverCoisas(dt);
    if (escada) {
      quadroEscada(dt);
      return;
    }
    if (anima) {
      esconderMao();
      // Andar ou pular no meio da animação pula para o fim dela.
      const quer = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].some((k) => teclas.has(k));
      if (quer || Math.hypot(eixoX, eixoY) > 0.5) acabarAnimacao();
      else {
        quadroAnimacao(dt);
        return;
      }
    }
    mover(dt);
    if (!descanso) {
      // Os pés: no chão, em cima de algo, ou no ar (subindo, ou caindo do que se desceu).
      controles.getTarget(olho);
      const embaixo = solo(olho.x, olho.z);
      if (subida > 0 || pe > embaixo + 0.002) {
        const t = Math.min(dt, 0.05);
        pe += subida * t - (GRAVIDADE * t * t) / 2;
        subida -= GRAVIDADE * t;
        if (pe <= embaixo) {
          // Caindo, pousa; subindo, passa por cima do degrau e continua o pulo.
          pe = embaixo;
          if (subida < 0) subida = 0;
        }
        void controles.moveTo(olho.x, pe + olhos(), olho.z, false);
      } else if (pe !== embaixo) {
        pe = embaixo;
        subida = 0;
        void controles.moveTo(olho.x, pe + olhos(), olho.z, false);
      }
      noAr = pe > embaixo + 0.01;
      agua(dt);
    }
    if (descanso) esconderMao();
    else noMao();
    corpo.segurar(mao ? (mao.duas ? Math.max(mao.lado, UMA_MAO) : 0) : null);
    controles.getTarget(olho);
    if (descanso) {
      corpo.quadro(olho, descanso.frente, 0, atual.olhos ?? OLHOS, true, descanso.descanso.jeito === 'deitar' ? 'deitado' : 'sentado', descanso.ponto.y - chaoBase(descanso.ponto.x, descanso.ponto.z));
      return;
    }
    const andou = Math.hypot(olho.x - antes.x, olho.z - antes.z);
    antes.copy(olho);
    corpo.quadro(olho, olhando(), movimentoReduzido() ? 0 : andou, atual.olhos ?? OLHOS, noAr);
    // De tempos em tempos, procura uma rede, cama, banco ou cadeira por perto, e uma coisa para pegar.
    if (--procura <= 0) {
      procura = 8;
      perto = noAr || trocando || mao ? null : descansoPerto(olho.x, olho.z, 1.5, semParede);
      naMira = noAr || trocando ? null : coisaNaMira(olho, vista(), ALCANCE_MAO, semParedeAte);
    }
  };

  return {
    entrar,
    sair,
    irPara,
    quadro,
    ativo: () => atual,
    mousePreso,
    soltarMouse,
    mexer,
    pular,
    pertoDeDescanso: () => (descanso ? null : perto),
    descansar,
    levantar,
    descansando: () => descanso,
    animando: () => anima !== null || escada !== null,
    pertoDePassagem,
    passar,
    coisaNaMira: () => (descanso ? null : naMira),
    pegar,
    soltar,
    segurando: () => mao?.coisa ?? null,
  };
}
