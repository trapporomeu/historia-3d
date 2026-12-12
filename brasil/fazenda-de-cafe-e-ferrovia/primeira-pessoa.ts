/**
 * Andar por dentro das casas, em primeira pessoa, usando o mesmo
 * camera-controls da maquete: a câmera fica colada no "olho" (o alvo) e girar
 * passa a ser olhar em volta. Anda-se tocando no chão, com a rodinha do mouse
 * ou com as setas / WASD. As paredes e os móveis seguram a pessoa.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import type { Interior } from './interiores';
import { OLHOS } from './interiores';
import { movimentoReduzido } from './preferencias';

const PERTO = 0.05; // distância da câmera até o olho
const VELOCIDADE = 1.5; // metros por segundo, andando
const GIRO = 1.6; // radianos por segundo, girando pelo teclado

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
  entrar(interior: Interior): void;
  sair(): void;
  /** Anda até o ponto (do chão) que a pessoa tocou. */
  irPara(ponto: THREE.Vector3): void;
  quadro(dt: number): void;
  dentro(): Interior | null;
}

export function criarPrimeiraPessoa(controles: CameraControls, tela: HTMLElement, aoSairPelaPorta: () => void): PrimeiraPessoa {
  const A = CameraControls.ACTION;
  let atual: Interior | null = null;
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

  /** Tenta andar (dx, dz); se a parede segura, escorrega por ela. */
  const andar = (dx: number, dz: number, escorregar = true): boolean => {
    if (!atual) return false;
    controles.getTarget(olho);
    const tentativas: [number, number][] = escorregar
      ? [
          [dx, dz],
          [dx, 0],
          [0, dz],
        ]
      : [[dx, dz]];
    for (const [x, z] of tentativas) {
      if ((x || z) && atual.livre(olho.x + x, olho.z + z)) {
        void controles.moveTo(olho.x + x, OLHOS, olho.z + z, false);
        // Passou pela porta de saída: volta para a maquete.
        if (atual.saiu(olho.x + x, olho.z + z)) queueMicrotask(aoSairPelaPorta);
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
    mira
      .set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, 0.5)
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
  const CONTROLE = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
  addEventListener('keydown', (e) => {
    if (!atual || !CONTROLE.has(e.code) || ignorar(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    destino = null;
    teclas.add(e.code);
  });
  addEventListener('keyup', (e) => teclas.delete(e.code));
  addEventListener('blur', () => teclas.clear());

  const entrar = (interior: Interior): void => {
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
    atual = interior;
    destino = null;
    embalo = 0;
    teclas.clear();
    controles.minDistance = 0;
    controles.maxDistance = PERTO;
    controles.minPolarAngle = Math.PI * 0.22;
    controles.maxPolarAngle = Math.PI * 0.78;
    // Arrastar para a direita olha para a direita (por isso o sinal trocado).
    controles.azimuthRotateSpeed = -0.35;
    controles.polarRotateSpeed = -0.35;
    controles.dollyToCursor = false;
    controles.mouseButtons.left = A.ROTATE;
    controles.mouseButtons.middle = A.NONE;
    controles.mouseButtons.right = A.NONE;
    controles.mouseButtons.wheel = A.NONE;
    controles.touches.one = A.TOUCH_ROTATE;
    controles.touches.two = A.NONE;
    controles.touches.three = A.NONE;
    const { x, z, olharX, olharZ } = interior.inicio;
    const n = Math.hypot(olharX, olharZ) || 1;
    void controles.setLookAt(x - (olharX / n) * PERTO, OLHOS + 0.01, z - (olharZ / n) * PERTO, x, OLHOS, z, false);
  };

  const sair = (): void => {
    if (!atual || !guardado) return;
    const g = guardado;
    atual = null;
    guardado = null;
    destino = null;
    teclas.clear();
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
    destino = new THREE.Vector3(ponto.x, OLHOS, ponto.z);
  };

  const quadro = (dt: number): void => {
    if (!atual) return;
    // Teclado: frente/trás anda, esquerda/direita gira (A e D andam de lado).
    let anda = 0;
    let lado = 0;
    let gira = 0;
    if (teclas.has('ArrowUp') || teclas.has('KeyW')) anda += 1;
    if (teclas.has('ArrowDown') || teclas.has('KeyS')) anda -= 1;
    if (teclas.has('ArrowLeft')) gira += 1;
    if (teclas.has('ArrowRight')) gira -= 1;
    if (teclas.has('KeyA')) lado -= 1;
    if (teclas.has('KeyD')) lado += 1;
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
      const passo = VELOCIDADE * dt;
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

  return { entrar, sair, irPara, quadro, dentro: () => atual };
}
