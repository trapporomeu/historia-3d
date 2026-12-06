/**
 * Vitrine 3D da página inicial: uma cena pequena, leve e interativa que mostra
 * a proposta do site logo de cara. Cada matéria tem a sua (pasta vitrines/).
 * Arrastar gira o objeto; sozinha, ela gira devagar (exceto com movimento reduzido).
 * Só desenha quando está visível na tela, para não gastar bateria.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { aoMudarPreferencias, movimentoReduzido, temaEfetivo } from '../nucleo/preferencias';

export interface Vitrine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Grupo girado pelo arraste do usuário. Coloque os objetos aqui. */
  readonly objeto: THREE.Group;
  readonly el: HTMLElement;
  /** Função chamada a cada quadro. */
  aoQuadro(f: (dt: number, tempo: number) => void): void;
  /** Função chamada quando o tema (claro/escuro) muda. */
  aoMudarTema(f: (tema: 'claro' | 'escuro') => void): void;
  /** Liga ou desliga a rotação automática. */
  girarSozinha: boolean;
  /** Inclinação inicial (rad) e limites da inclinação ao arrastar. */
  inclinacao: { atual: number; min: number; max: number };
}

export interface OpcoesVitrine {
  camera: [number, number, number];
  alvo?: [number, number, number];
  fov?: number;
  exposicao?: number;
}

export function criarVitrine(el: HTMLElement, opcoes: OpcoesVitrine): Vitrine | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = opcoes.exposicao ?? 1;
  renderer.localClippingEnabled = true;
  renderer.domElement.className = 'vitrine-canvas';
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x50463a, 1.1));
  const sol = new THREE.DirectionalLight(0xffffff, 2);
  sol.position.set(4, 6, 5);
  scene.add(sol);

  const camera = new THREE.PerspectiveCamera(opcoes.fov ?? 32, 1, 0.1, 100);
  camera.position.set(...opcoes.camera);
  camera.lookAt(new THREE.Vector3(...(opcoes.alvo ?? [0, 0, 0])));

  const objeto = new THREE.Group();
  scene.add(objeto);

  const funcoes: ((dt: number, t: number) => void)[] = [];
  const ouvintesTema: ((t: 'claro' | 'escuro') => void)[] = [];
  const vitrine: Vitrine = {
    renderer,
    scene,
    camera,
    objeto,
    el,
    girarSozinha: true,
    inclinacao: { atual: 0.18, min: -0.5, max: 0.9 },
    aoQuadro: (f) => void funcoes.push(f),
    aoMudarTema: (f) => {
      ouvintesTema.push(f);
      f(temaEfetivo());
    },
  };
  aoMudarPreferencias(() => ouvintesTema.forEach((f) => f(temaEfetivo())));

  // ---------- Arrastar para girar, com inércia ----------
  let arrastando = false;
  let ultimo = { x: 0, y: 0 };
  let velocidade = 0;
  let ociosoDesde = 0;
  const tela = renderer.domElement;
  tela.addEventListener('pointerdown', (e) => {
    arrastando = true;
    ultimo = { x: e.clientX, y: e.clientY };
    tela.setPointerCapture(e.pointerId);
    el.classList.add('arrastando');
  });
  tela.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const dx = e.clientX - ultimo.x;
    const dy = e.clientY - ultimo.y;
    ultimo = { x: e.clientX, y: e.clientY };
    velocidade = dx * 0.008;
    objeto.rotation.y += velocidade;
    const i = vitrine.inclinacao;
    i.atual = THREE.MathUtils.clamp(i.atual + dy * 0.006, i.min, i.max);
  });
  const soltar = (): void => {
    arrastando = false;
    ociosoDesde = performance.now();
    el.classList.remove('arrastando');
  };
  tela.addEventListener('pointerup', soltar);
  tela.addEventListener('pointercancel', soltar);

  // ---------- Tamanho e laço de desenho ----------
  const redimensionar = (): void => {
    const { clientWidth: l, clientHeight: a } = el;
    if (!l || !a) return;
    renderer.setSize(l, a, false);
    camera.aspect = l / a;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(redimensionar).observe(el);
  redimensionar();

  new IntersectionObserver(([entrada]) => renderer.setAnimationLoop(entrada.isIntersecting ? quadro : null)).observe(el);

  const relogio = new THREE.Timer();
  function quadro(): void {
    relogio.update();
    const dt = Math.min(relogio.getDelta(), 0.1);
    const t = relogio.getElapsed();
    if (!arrastando) {
      velocidade *= 0.94;
      objeto.rotation.y += velocidade;
      const parado = performance.now() - ociosoDesde > 2500;
      if (vitrine.girarSozinha && parado && !movimentoReduzido()) objeto.rotation.y += dt * 0.18;
    }
    objeto.rotation.x += (vitrine.inclinacao.atual - objeto.rotation.x) * 0.12;
    funcoes.forEach((f) => f(dt, t));
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(quadro);
  return vitrine;
}
