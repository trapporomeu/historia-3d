/**
 * Cena 3D padrão de todos os sites: renderizador, câmera com controles suaves,
 * iluminação, contorno de seleção, rótulos e qualidade que se ajusta ao computador.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import {
  BlendFunction,
  EffectComposer,
  EffectPass,
  KernelSize,
  OutlineEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Vetor3 } from './tipos';
import {
  aoMudarPreferencias,
  movimentoReduzido,
  preferencias,
  temaEfetivo,
  type NivelQualidade,
} from './preferencias';

CameraControls.install({ THREE });

type Qualidade = Exclude<NivelQualidade, 'auto'>;

const PERFIS: Record<Qualidade, { dpr: () => number; msaa: number; sombras: boolean }> = {
  baixa: { dpr: () => Math.min(devicePixelRatio, 1) * 0.75, msaa: 0, sombras: false },
  media: { dpr: () => Math.min(devicePixelRatio, 1.25), msaa: 2, sombras: true },
  alta: { dpr: () => Math.min(devicePixelRatio, 2), msaa: 4, sombras: true },
};


export interface OpcoesCena {
  /** Posição inicial da câmera. */
  camera?: Vetor3;
  /** Ponto para onde a câmera olha no início. */
  alvo?: Vetor3;
  /** Distância mínima e máxima do zoom. */
  zoom?: [number, number];
  fov?: number;
}

export class Cena {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controles: CameraControls;
  readonly rotulos = new CSS2DRenderer();
  readonly luzPrincipal: THREE.DirectionalLight;
  readonly relogio = new THREE.Timer();

  /** Contorno da peça selecionada. */
  readonly contornoSelecao: OutlineEffect;
  /** Contorno mais fraco da peça sob o mouse. */
  readonly contornoHover: OutlineEffect;

  private readonly compositor: EffectComposer;
  private readonly aCadaQuadro = new Set<(dt: number, tempo: number) => void>();
  private readonly inicio: { camera: Vetor3; alvo: Vetor3 };
  private qualidade: Qualidade = 'media';
  private podeSubirQualidade = true;
  private amostrasFps: number[] = [];
  private ultimaAvaliacao = 0;
  private readonly fovBase: number;

  constructor(readonly container: HTMLElement, opcoes: OpcoesCena = {}) {
    this.inicio = { camera: opcoes.camera ?? [6, 4, 8], alvo: opcoes.alvo ?? [0, 0, 0] };

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      stencil: false,
      depth: false,
      powerPreference: 'high-performance',
    });
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.classList.add('palco-canvas');
    container.append(this.renderer.domElement);

    this.rotulos.domElement.classList.add('palco-rotulos');
    container.append(this.rotulos.domElement);

    this.fovBase = opcoes.fov ?? 40;
    this.camera = new THREE.PerspectiveCamera(this.fovBase, 1, 0.05, 2000);
    this.controles = new CameraControls(this.camera, this.renderer.domElement);
    this.controles.smoothTime = 0.35;
    this.controles.draggingSmoothTime = 0.12;
    if (opcoes.zoom) [this.controles.minDistance, this.controles.maxDistance] = opcoes.zoom;
    this.controles.setLookAt(...this.inicio.camera, ...this.inicio.alvo, false);

    // Iluminação de estúdio: suave, sem áreas pretas, boa para projetor.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.add(new THREE.HemisphereLight(0xfff6e8, 0x40372c, 0.9));
    this.luzPrincipal = new THREE.DirectionalLight(0xffffff, 2.2);
    this.luzPrincipal.position.set(5, 9, 6);
    this.luzPrincipal.shadow.mapSize.set(2048, 2048);
    this.luzPrincipal.shadow.bias = -0.0004;
    this.luzPrincipal.shadow.normalBias = 0.02;
    this.luzPrincipal.shadow.radius = 4;
    this.scene.add(this.luzPrincipal);

    this.compositor = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType });
    this.compositor.addPass(new RenderPass(this.scene, this.camera));

    this.contornoSelecao = new OutlineEffect(this.scene, this.camera, {
      // ALPHA (e não SCREEN) para o contorno aparecer também em fundo claro.
      blendFunction: BlendFunction.ALPHA,
      edgeStrength: 12,
      visibleEdgeColor: 0xf59e0b,
      hiddenEdgeColor: 0xb45309,
      blur: true,
      kernelSize: KernelSize.SMALL,
      xRay: true,
    });
    this.contornoHover = new OutlineEffect(this.scene, this.camera, {
      blendFunction: BlendFunction.ALPHA,
      edgeStrength: 3,
      visibleEdgeColor: 0x6b6256,
      hiddenEdgeColor: 0x6b6256,
      xRay: false,
    });
    this.contornoHover.selection.layer = 11;
    const tom = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    this.compositor.addPass(new EffectPass(this.camera, this.contornoSelecao, this.contornoHover, tom));

    this.aplicarTema();
    this.aplicarQualidade(this.qualidadeInicial());
    aoMudarPreferencias(() => {
      this.aplicarTema();
      if (preferencias().qualidade !== 'auto') this.aplicarQualidade(preferencias().qualidade as Qualidade);
    });

    new ResizeObserver(() => this.redimensionar()).observe(container);
    this.redimensionar();
    this.renderer.setAnimationLoop(() => this.quadro());
  }

  /** Registra uma função chamada a cada quadro (animações contínuas). Devolve como cancelar. */
  aoQuadro(f: (dt: number, tempo: number) => void): () => void {
    this.aCadaQuadro.add(f);
    return () => this.aCadaQuadro.delete(f);
  }

  /** Aproxima a câmera até enquadrar o objeto. */
  enquadrar(obj: THREE.Object3D, animado = true): Promise<void> {
    const caixa = new THREE.Box3().setFromObject(obj);
    if (caixa.isEmpty()) return Promise.resolve();
    const esfera = caixa.getBoundingSphere(new THREE.Sphere());
    esfera.radius = Math.max(esfera.radius, 0.3) * 1.6;
    return this.controles.fitToSphere(esfera, animado && !movimentoReduzido()).then(() => undefined);
  }

  /** Leva a câmera até uma posição, olhando para um alvo. */
  irPara(posicao: Vetor3, alvo: Vetor3, animado = true): Promise<void> {
    return this.controles.setLookAt(...posicao, ...alvo, animado && !movimentoReduzido()).then(() => undefined);
  }

  /** Volta para a vista inicial do site. */
  vistaInicial(animado = true): Promise<void> {
    return this.irPara(this.inicio.camera, this.inicio.alvo, animado);
  }

  zoom(fator: number): void {
    this.controles.dolly(this.controles.distance * fator, !movimentoReduzido());
  }

  /** Marca objetos que projetam/recebem sombra (só aparece nas qualidades média e alta). */
  sombras(obj: THREE.Object3D, projeta = true, recebe = true): void {
    obj.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = projeta;
        o.receiveShadow = recebe;
      }
    });
  }

  get qualidadeAtual(): Qualidade {
    return this.qualidade;
  }

  private qualidadeInicial(): Qualidade {
    const escolhida = preferencias().qualidade;
    if (escolhida !== 'auto') return escolhida;
    const toque = matchMedia('(pointer: coarse)').matches;
    const telaPequena = Math.min(screen.width, screen.height) < 700;
    return toque && telaPequena ? 'baixa' : 'media';
  }

  private aplicarQualidade(q: Qualidade): void {
    this.qualidade = q;
    const perfil = PERFIS[q];
    this.renderer.setPixelRatio(perfil.dpr());
    this.compositor.multisampling = perfil.msaa;
    this.renderer.shadowMap.enabled = perfil.sombras;
    this.luzPrincipal.castShadow = perfil.sombras;
    this.redimensionar();
    document.documentElement.dataset.qualidade = q;
  }

  /** No modo automático, baixa a qualidade se o computador não aguentar ~40 fps. */
  private avaliarDesempenho(dt: number, tempo: number): void {
    if (preferencias().qualidade !== 'auto' || document.hidden) return;
    if (dt > 0 && dt < 1) this.amostrasFps.push(1 / dt);
    if (tempo - this.ultimaAvaliacao < 3) return;
    this.ultimaAvaliacao = tempo;
    if (this.amostrasFps.length < 30) return;
    const ordenadas = [...this.amostrasFps].sort((a, b) => a - b);
    const mediana = ordenadas[Math.floor(ordenadas.length / 2)];
    this.amostrasFps = [];
    if (mediana < 40 && this.qualidade !== 'baixa') {
      this.podeSubirQualidade = false;
      this.aplicarQualidade(this.qualidade === 'alta' ? 'media' : 'baixa');
    } else if (mediana > 57 && this.qualidade === 'media' && this.podeSubirQualidade && devicePixelRatio > 1.25) {
      this.podeSubirQualidade = false;
      this.aplicarQualidade('alta');
    }
  }

  private aplicarTema(): void {
    const tema = temaEfetivo();
    // A cor de fundo vem do tema da matéria (--fundo-cena em temas.css).
    const fundo = getComputedStyle(document.documentElement).getPropertyValue('--fundo-cena').trim();
    this.scene.background = new THREE.Color(fundo || (tema === 'escuro' ? '#16181d' : '#efe8da'));
    this.contornoHover.visibleEdgeColor.set(tema === 'escuro' ? 0xe8e2d6 : 0x6b6256);
  }

  private redimensionar(): void {
    const { clientWidth: l, clientHeight: a } = this.container;
    if (!l || !a) return;
    this.camera.aspect = l / a;
    // Em tela em pé (celular), abre o ângulo vertical para a cena não ficar cortada dos lados.
    const fovBase = THREE.MathUtils.degToRad(this.fovBase);
    this.camera.fov = this.camera.aspect >= 1
      ? this.fovBase
      : Math.min(75, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(fovBase / 2) / this.camera.aspect)));
    this.camera.updateProjectionMatrix();
    this.compositor.setSize(l, a);
    this.rotulos.setSize(l, a);
  }

  private quadro(): void {
    this.relogio.update();
    const dt = Math.min(this.relogio.getDelta(), 0.1);
    const tempo = this.relogio.getElapsed();
    this.controles.update(dt);
    this.aCadaQuadro.forEach((f) => f(dt, tempo));
    this.compositor.render(dt);
    this.rotulos.render(this.scene, this.camera);
    this.avaliarDesempenho(dt, tempo);
  }
}
