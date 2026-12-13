/**
 * Andar em primeira pessoa pela aldeia, usando o
 * mesmo camera-controls da maquete: a câmera fica colada no "olho" (o alvo) e
 * girar passa a ser olhar em volta. Anda-se com as setas / WASD (para onde se
 * olha), espaço pula, com a rodinha do mouse ou tocando no chão. Com um clique na cena, o
 * mouse passa a mexer a visão, como num jogo (Esc solta). Paredes e móveis
 * seguram a pessoa.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import type { Corpo } from './corpo';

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
  /** Altura dos olhos; sem isso, OLHOS. */
  olhos?: number;
  inicio: Ponto;
}

export interface OpcoesPrimeiraPessoa {
  aoSairPelaPorta(): void;
  aoEntrarPor(casa: Casa): void;
  corpo: Corpo;
}

const PERTO = 0.05; // distância da câmera até o olho
const VELOCIDADE = 1.5; // metros por segundo, andando
const GIRO = 1.8; // radianos por segundo, girando pelo teclado (Q e E)
const SENSIBILIDADE = 0.0023; // radianos por pixel do mouse, com o mouse preso
const IMPULSO = 3.2; // m/s para cima ao pular (uns 50 cm de altura, como uma pessoa de verdade)
const GRAVIDADE = 9.8; // m/s²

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
  /** Pulo: quanto está acima do chão e a velocidade para cima. */
  let pulo = 0;
  let subida = 0;

  const alturaOlhos = (x: number, z: number): number => (atual?.chaoY?.(x, z) ?? 0) + (atual?.olhos ?? OLHOS) + pulo;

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
      if ((x || z) && atual.livre(nx, nz)) {
        void controles.moveTo(nx, alturaOlhos(nx, nz), nz, false);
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
      if (!e.repeat && !trocando && pulo === 0 && subida === 0) subida = IMPULSO;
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
    atual = lugar;
    trocando = false;
    pulo = 0;
    subida = 0;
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
    const y = alturaOlhos(x, z);
    void controles.setLookAt(x - (olharX / n) * PERTO, y + 0.01, z - (olharZ / n) * PERTO, x, y, z, false);
    antes.set(x, y, z);
    corpo.mostrar(true);
  };

  const sair = (): void => {
    if (!atual || !guardado) return;
    const g = guardado;
    atual = null;
    guardado = null;
    pulo = 0;
    subida = 0;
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
    embalo = 0;
    destino = new THREE.Vector3(ponto.x, 0, ponto.z);
  };

  const mover = (dt: number): void => {
    if (!atual) return;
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
      // Na diagonal não anda mais depressa.
      const passo = (VELOCIDADE * dt) / Math.hypot(anda, lado);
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

  const quadro = (dt: number): void => {
    if (!atual) return;
    mover(dt);
    // No ar: sobe, perde velocidade e cai de volta no chão.
    if (pulo > 0 || subida > 0) {
      const t = Math.min(dt, 0.05);
      pulo += subida * t - (GRAVIDADE * t * t) / 2;
      subida -= GRAVIDADE * t;
      if (pulo <= 0) pulo = subida = 0;
      controles.getTarget(olho);
      void controles.moveTo(olho.x, alturaOlhos(olho.x, olho.z), olho.z, false);
    }
    controles.getTarget(olho);
    const andou = Math.hypot(olho.x - antes.x, olho.z - antes.z);
    antes.copy(olho);
    corpo.quadro(olho, olhando(), movimentoReduzido() ? 0 : andou, atual.olhos ?? OLHOS, pulo > 0);
  };

  return { entrar, sair, irPara, quadro, ativo: () => atual, mousePreso, soltarMouse };
}
