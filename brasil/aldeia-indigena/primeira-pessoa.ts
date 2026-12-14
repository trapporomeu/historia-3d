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
 * prato…) e pôr em outro lugar: onde se olha, ou no chão, na frente.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import type { Corpo } from './corpo';
import { coisaBloqueia, coisaNaMira, descansoPerto, moveuCoisa, type Achado, type Coisa } from './descanso';

/** Altura dos olhos de uma pessoa do tamanho dos bonecos da aldeia (1,64 m). */
export const OLHOS = 1.45;
/** Um lugar onde dá para entrar por uma porta (nesta aldeia não há: anda-se numa cena só). */
type Casa = string;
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
  /** Paredes: nada do outro lado delas serve para deitar ou sentar. */
  paredes?: THREE.Object3D[];
  /** Altura dos olhos; sem isso, OLHOS. */
  olhos?: number;
  inicio: Ponto;
}

export interface OpcoesPrimeiraPessoa {
  aoSairPelaPorta(): void;
  aoEntrarPor(casa: Casa): void;
  corpo: Corpo;
  /** A cena inteira: onde os pés pousam e onde se põe o que está na mão. */
  cena: THREE.Object3D;
}

const PERTO = 0.05; // distância da câmera até o olho
const VELOCIDADE = 1.5; // metros por segundo, andando
const GIRO = 1.8; // radianos por segundo, girando pelo teclado (Q e E)
const SENSIBILIDADE = 0.0023; // radianos por pixel do mouse, com o mouse preso
const IMPULSO = 3.2; // m/s para cima ao pular (uns 50 cm de altura, como uma pessoa de verdade)
const GRAVIDADE = 9.8; // m/s²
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
  /** Uma coisa para pegar, bem na frente (null: nenhuma, ou a mão já está ocupada). */
  coisaNaMira(): Coisa | null;
  pegar(c: Coisa): void;
  /** Põe o que está na mão onde se olha (ou no chão, na frente). */
  soltar(): void;
  /** O que está na mão (null: nada). */
  segurando(): Coisa | null;
}

export function criarPrimeiraPessoa(controles: CameraControls, tela: HTMLElement, opcoes: OpcoesPrimeiraPessoa): PrimeiraPessoa {
  const A = CameraControls.ACTION;
  const { corpo } = opcoes;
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

  /** O chão do lugar (sem contar o que está em cima dele). */
  const chaoBase = (x: number, z: number): number => atual?.chaoY?.(x, z) ?? 0;
  const olhos = (): number => atual?.olhos ?? OLHOS;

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
    return mais;
  };
  /** Onde os pés param em (x, z), vindo da altura `de`: o chão ou algo até um degrau acima. */
  const solo = (x: number, z: number, de = pe): number => Math.max(chaoBase(x, z), superficie(x, z, de + PASSO) ?? -Infinity);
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
    if (!atual || e.pointerType !== 'mouse' || e.button !== 0 || mousePreso()) return;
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
    devolver();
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
    controles.azimuthRotateSpeed = -0.35;
    controles.polarRotateSpeed = -0.35;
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
    devolver();
    atual = null;
    guardado = null;
    pe = 0;
    subida = 0;
    noAr = false;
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
    if (!atual) return;
    if (descanso) {
      levantar();
      return;
    }
    if (!trocando && !noAr && subida === 0) subida = IMPULSO;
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

  const descansar = (a: Achado): void => {
    if (!atual || descanso || trocando) return;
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
    if (a.descanso.jeito === 'deitar') {
      // Os olhos ficam uns 46 cm acima do apoio (a cabeça num travesseiro); olhando para os pés e para cima (o teto, o céu).
      const cima = 0.8;
      olharDe(p.x, p.y + 0.46 * (altura / 1.6), p.z, d.x * Math.cos(cima), Math.sin(cima), d.z * Math.cos(cima));
    } else {
      // Sentado, os olhos ficam uns 80 cm acima do assento (numa pessoa de 1,6 m de olhos).
      olharDe(p.x + d.x * 0.12, p.y + altura * (1 - 0.82 / 1.6), p.z + d.z * 0.12, d.x, -0.12, d.z);
    }
  };

  const levantar = (): void => {
    if (!atual || !descanso || !emPe) return;
    const p = emPe;
    // Levanta no lugar de onde veio, olhando para onde estava olhando deitado ou sentado.
    const f = olhando();
    descanso = null;
    emPe = null;
    procura = 0;
    pe = chaoBase(p.x, p.z);
    subida = 0;
    olharDe(p.x, pe + olhos(), p.z, f.x, 0, f.z);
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
    /** Onde ela estava (para devolver, se a pessoa trocar de lugar com ela na mão). */
    volta: { posicao: THREE.Vector3; giro: THREE.Quaternion };
    /** Da origem da coisa até o fundo dela; altura e meia largura. */
    baixo: number;
    altura: number;
    meia: number;
    /** Como ela estava no mundo, e para onde se olhava quando foi pega. */
    giro0: THREE.Quaternion;
    olhar0: number;
  }
  let mao: NaMao | null = null;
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
    if (!atual || mao || descanso || trocando) return;
    const o = c.objeto;
    o.updateWorldMatrix(true, true);
    caixa.setFromObject(o);
    caixa.getSize(tamanho);
    const w = o.getWorldPosition(new THREE.Vector3());
    mao = {
      coisa: c,
      volta: { posicao: o.position.clone(), giro: o.quaternion.clone() },
      baixo: w.y - caixa.min.y,
      altura: tamanho.y,
      meia: Math.max(tamanho.x, tamanho.z) / 2,
      giro0: o.getWorldQuaternion(new THREE.Quaternion()),
      olhar0: giroDaVista(),
    };
    o.userData.naMao = true;
    naMira = null;
    perto = null;
    noMao();
  };
  /** Leva a coisa na frente do corpo, um pouco à direita e na altura da cintura, virando junto. */
  const noMao = (): void => {
    if (!mao) return;
    const f = olhando();
    controles.getTarget(olho);
    const alvo = olho
      .clone()
      .addScaledVector(f, 0.35 + mao.meia)
      .addScaledVector(lado.set(-f.z, 0, f.x), 0.18);
    // Na altura da cintura (o fundo nunca abaixo dos pés).
    alvo.y = Math.max(pe, olho.y - 0.75 - mao.altura / 2) + mao.baixo;
    const giro = new THREE.Quaternion().setFromAxisAngle(EIXO_Y, giroDaVista() - mao.olhar0).multiply(mao.giro0);
    colocar(mao.coisa.objeto, alvo, giro);
  };
  const soltar = (): void => {
    if (!atual || !mao) return;
    const m = mao;
    const o = m.coisa.objeto;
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
    const giro = o.getWorldQuaternion(new THREE.Quaternion());
    o.userData.naMao = false;
    mao = null;
    colocar(o, new THREE.Vector3(lugar.x, lugar.y + m.baixo, lugar.z), giro);
    procura = 0;
    pisosVelhos = true;
  };
  /** Trocou de lugar (ou saiu) com algo na mão: a coisa volta para onde estava. */
  const devolver = (): void => {
    if (!mao) return;
    const o = mao.coisa.objeto;
    o.position.copy(mao.volta.posicao);
    o.quaternion.copy(mao.volta.giro);
    o.updateMatrixWorld(true);
    o.userData.naMao = false;
    moveuCoisa(o);
    mao = null;
  };

  const quadro = (dt: number): void => {
    if (!atual) return;
    if (++idadePisos > 600) pisosVelhos = true;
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
    }
    noMao();
    controles.getTarget(olho);
    if (descanso) {
      corpo.quadro(olho, descanso.frente, 0, atual.olhos ?? OLHOS, true, descanso.descanso.jeito === 'deitar' ? 'deitado' : 'sentado');
      return;
    }
    const andou = Math.hypot(olho.x - antes.x, olho.z - antes.z);
    antes.copy(olho);
    corpo.quadro(olho, olhando(), movimentoReduzido() ? 0 : andou, atual.olhos ?? OLHOS, noAr);
    // De tempos em tempos, procura uma rede, cama, banco ou cadeira por perto, e uma coisa para pegar.
    if (--procura <= 0) {
      procura = 8;
      perto = noAr || trocando || mao ? null : descansoPerto(olho.x, olho.z, 1.5, semParede);
      naMira = noAr || trocando || mao ? null : coisaNaMira(olho, vista(), ALCANCE_MAO, semParedeAte);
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
    coisaNaMira: () => (descanso || mao ? null : naMira),
    pegar,
    soltar,
    segurando: () => mao?.coisa ?? null,
  };
}
