/**
 * Palco 3D do projeto: renderizador, câmera que gira e aproxima (mouse, toque,
 * teclado) e as peças. Cada peça ganha um botãozinho preso a ela na tela:
 * tocar no botão (ou na própria peça) mostra o nome e a explicação.
 * Faz parte do projeto (é uma cópia do modelo): pode ser mudado à vontade.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { movimentoReduzido } from './preferencias';

CameraControls.install({ THREE });

export interface InfoPeca {
  nome: string;
  /** Explicação curta que aparece quando a pessoa toca na peça. */
  texto?: string;
}

interface Peca {
  objeto: THREE.Object3D;
  info: InfoPeca;
  rotulo: HTMLButtonElement;
  /** Ponto (no espaço da peça) onde o botão fica preso. */
  ancora: THREE.Vector3;
  materiais: { mat: THREE.MeshStandardMaterial; emissivo: THREE.Color; intensidade: number }[];
}

export type Tema = 'claro' | 'escuro';

export interface Palco {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controles: CameraControls;
  /** Função chamada a cada quadro (dt e tempo total em segundos). */
  aoQuadro(f: (dt: number, t: number) => void): void;
  /** Torna um objeto tocável e põe um botão com o nome dele preso na tela. */
  peca(objeto: THREE.Object3D, info: InfoPeca): void;
  aoSelecionar(f: (info: InfoPeca | null) => void): void;
  selecionar(objeto: THREE.Object3D | null): void;
  /** Com false, os botões das peças mostram só o ponto, sem o nome. */
  mostrarRotulos(sim: boolean): void;
  /** Enquadra a cena (ou um objeto) na câmera. */
  enquadrar(objeto?: THREE.Object3D, suave?: boolean): void;
  aoMudarTema(f: (tema: Tema) => void): void;
}

export function criarPalco(host: HTMLElement): Palco {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = 'palco-canvas';
  host.append(renderer.domElement);

  const camadaRotulos = document.createElement('div');
  camadaRotulos.className = 'rotulos';
  host.append(camadaRotulos);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const sol = new THREE.DirectionalLight(0xffffff, 2.2);
  sol.position.set(4, 7, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.radius = 4;
  sol.shadow.bias = -0.0005;
  Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  scene.add(sol, new THREE.HemisphereLight(0xffffff, 0x8a8170, 0.9));

  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  camera.position.set(4, 3, 6);
  const controles = new CameraControls(camera, renderer.domElement);
  controles.dollyToCursor = true;
  controles.smoothTime = 0.18;
  controles.minDistance = 1;
  controles.maxDistance = 40;

  // ---------- Tamanho ----------
  const ajustar = (): void => {
    const { clientWidth: l, clientHeight: a } = host;
    if (!l || !a) return;
    renderer.setSize(l, a, false);
    camera.aspect = l / a;
    // Tela em pé (celular): abre o campo de visão para caber a cena.
    camera.fov = camera.aspect < 0.8 ? 52 : 40;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(ajustar).observe(host);
  ajustar();

  // ---------- Tema ----------
  const ouvintesTema = new Set<(t: Tema) => void>();
  const temaAtual = (): Tema => (document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro');
  new MutationObserver(() => ouvintesTema.forEach((f) => f(temaAtual()))).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-tema'],
  });

  // ---------- Peças, seleção e rótulos ----------
  const pecas: Peca[] = [];
  const corSelecao = new THREE.Color();
  let selecionada: Peca | null = null;
  const ouvintesSelecao = new Set<(info: InfoPeca | null) => void>();

  const pecaDe = (obj: THREE.Object3D | null): Peca | null => {
    for (let o = obj; o; o = o.parent) {
      const p = pecas.find((x) => x.objeto === o);
      if (p) return p;
    }
    return null;
  };

  const destacar = (p: Peca, ligado: boolean): void => {
    corSelecao.set(getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#f59e0b');
    for (const m of p.materiais) {
      m.mat.emissive.copy(ligado ? corSelecao : m.emissivo);
      m.mat.emissiveIntensity = ligado ? 0.45 : m.intensidade;
    }
    p.rotulo.setAttribute('aria-pressed', String(ligado));
  };

  const selecionar = (objeto: THREE.Object3D | null): void => {
    const p = pecaDe(objeto);
    if (p === selecionada) return;
    if (selecionada) destacar(selecionada, false);
    selecionada = p;
    if (p) destacar(p, true);
    ouvintesSelecao.forEach((f) => f(p?.info ?? null));
  };

  const peca = (objeto: THREE.Object3D, info: InfoPeca): void => {
    const materiais: Peca['materiais'] = [];
    objeto.traverse((o) => {
      const malha = o as THREE.Mesh;
      if (!malha.isMesh) return;
      // Material próprio, para o destaque não pintar outras peças.
      const lista = Array.isArray(malha.material) ? malha.material : [malha.material];
      const copias = lista.map((m) => m.clone());
      malha.material = Array.isArray(malha.material) ? copias : copias[0];
      for (const m of copias) {
        if ('emissive' in m) {
          const mat = m as THREE.MeshStandardMaterial;
          materiais.push({ mat, emissivo: mat.emissive.clone(), intensidade: mat.emissiveIntensity });
        }
      }
    });
    objeto.updateWorldMatrix(true, true);
    const caixa = new THREE.Box3().setFromObject(objeto);
    // O botão fica no meio da peça. Para outro ponto, mude a âncora depois de criar a peça.
    const ancora = objeto.worldToLocal(caixa.getCenter(new THREE.Vector3()));
    const rotulo = document.createElement('button');
    rotulo.type = 'button';
    rotulo.className = 'rotulo';
    rotulo.setAttribute('aria-pressed', 'false');
    rotulo.setAttribute('aria-label', info.nome);
    const ponto = document.createElement('span');
    ponto.className = 'rotulo-ponto';
    const nome = document.createElement('span');
    nome.className = 'rotulo-nome';
    nome.textContent = info.nome;
    rotulo.append(ponto, nome);
    rotulo.addEventListener('click', () => selecionar(selecionada?.objeto === objeto ? null : objeto));
    camadaRotulos.append(rotulo);
    pecas.push({ objeto, info, rotulo, ancora, materiais });
  };

  // Toque/clique sem arrastar seleciona; arrastar só gira a câmera.
  const raio = new THREE.Raycaster();
  const ponteiro = new THREE.Vector2();
  const tocar = (e: PointerEvent): THREE.Object3D | null => {
    const r = renderer.domElement.getBoundingClientRect();
    ponteiro.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ponteiro, camera);
    const alvos = pecas.filter((p) => p.objeto.visible).map((p) => p.objeto);
    return raio.intersectObjects(alvos, true)[0]?.object ?? null;
  };
  let inicio = { x: 0, y: 0 };
  renderer.domElement.addEventListener('pointerdown', (e) => (inicio = { x: e.clientX, y: e.clientY }));
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 6) selecionar(tocar(e));
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons) return;
    renderer.domElement.style.cursor = tocar(e) ? 'pointer' : 'grab';
  });

  const posicionarRotulos = (): void => {
    const l = host.clientWidth;
    const a = host.clientHeight;
    const p = new THREE.Vector3();
    for (const peca of pecas) {
      const visivel = peca.objeto.visible;
      p.copy(peca.ancora);
      peca.objeto.localToWorld(p);
      p.project(camera);
      const naFrente = p.z < 1;
      peca.rotulo.hidden = !visivel || !naFrente;
      if (peca.rotulo.hidden) continue;
      peca.rotulo.style.transform = `translate(${((p.x + 1) / 2) * l}px, ${((1 - p.y) / 2) * a}px) translate(-50%, -50%)`;
    }
  };

  // ---------- Enquadrar ----------
  const enquadrar = (objeto?: THREE.Object3D, suave = true): void => {
    const alvo = objeto ?? scene;
    const caixa = new THREE.Box3().setFromObject(alvo);
    if (caixa.isEmpty()) return;
    const esfera = caixa.getBoundingSphere(new THREE.Sphere());
    esfera.radius *= 1.15;
    void controles.fitToSphere(esfera, suave && !movimentoReduzido());
  };

  // ---------- Laço ----------
  const ouvintesQuadro = new Set<(dt: number, t: number) => void>();
  const relogio = new THREE.Timer();
  renderer.setAnimationLoop((tempo) => {
    relogio.update(tempo);
    const dt = Math.min(relogio.getDelta(), 0.1);
    controles.update(dt);
    ouvintesQuadro.forEach((f) => f(dt, relogio.getElapsed()));
    renderer.render(scene, camera);
    posicionarRotulos();
  });

  return {
    renderer,
    scene,
    camera,
    controles,
    aoQuadro: (f) => void ouvintesQuadro.add(f),
    peca,
    aoSelecionar: (f) => void ouvintesSelecao.add(f),
    selecionar,
    mostrarRotulos: (sim) => void camadaRotulos.classList.toggle('so-pontos', !sim),
    enquadrar,
    aoMudarTema: (f) => {
      ouvintesTema.add(f);
      f(temaAtual());
    },
  };
}
