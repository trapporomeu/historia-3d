/**
 * Palco 3D do projeto: renderizador, câmera que gira e aproxima (mouse, toque,
 * teclado) e as peças. Cada peça tem uma chave (id): várias peças com a mesma
 * chave (a mitocôndria da célula animal e a da vegetal) acendem juntas.
 * Cada peça ganha um botãozinho preso a ela na tela; tocar no botão (ou na
 * própria peça) seleciona a parte.
 */
import * as THREE from 'three';
import CameraControls from 'camera-controls';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { movimentoReduzido } from './preferencias';

CameraControls.install({ THREE });

interface MaterialGuardado {
  mat: THREE.MeshStandardMaterial;
  emissivo: THREE.Color;
  intensidade: number;
}

interface Peca {
  id: string;
  objeto: THREE.Object3D;
  rotulo: HTMLButtonElement;
  /** Ponto (no espaço da peça) onde o botão fica preso. */
  ancora: THREE.Vector3;
  materiais: MaterialGuardado[];
}

export type Tema = 'claro' | 'escuro';

export interface Palco {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controles: CameraControls;
  aoQuadro(f: (dt: number, t: number) => void): void;
  /**
   * Desenha o objeto por cima da cena, depois dela (como nos jogos: os braços e o
   * que está na mão nunca entram na parede). false: volta a ser desenhado junto.
   */
  porCima(o: THREE.Object3D, sim: boolean): void;
  /** Torna um objeto tocável e põe um botão com o nome dele preso na tela. */
  peca(objeto: THREE.Object3D, id: string, nome: string, ancora?: THREE.Vector3): void;
  aoSelecionar(f: (id: string | null) => void): void;
  selecionar(id: string | null): void;
  selecionada(): string | null;
  /** Deixa só as peças dessa chave na tela: todo o resto some até chamar isolar(null). */
  isolar(id: string | null): void;
  mostrarParte(id: string, sim: boolean): void;
  /** Com false, os botões das peças mostram só o ponto, sem o nome. */
  mostrarRotulos(sim: boolean): void;
  enquadrar(objeto?: THREE.Object3D, suave?: boolean, folga?: number): void;
  aoMudarTema(f: (tema: Tema) => void): void;
  /** Objetos que tapam o toque (paredes): tocar neles não escolhe o que está atrás. */
  bloquearToque(objetos: THREE.Object3D[]): void;
  /** Toque (sem arrastar) que não pegou nenhuma peça: recebe o raio do toque. */
  aoTocarVazio(f: (raio: THREE.Raycaster) => void): void;
  /** Esconde o botão de uma peça quando a função disser (recebe o ponto no mundo). */
  ocultarRotuloSe(f: ((ponto: THREE.Vector3) => boolean) | null): void;
}

/** Visível de verdade: o objeto e todos os "pais" dele. */
function visivel(o: THREE.Object3D | null): boolean {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}

export function criarPalco(host: HTMLElement): Palco {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.localClippingEnabled = true;
  renderer.domElement.className = 'palco-canvas';
  host.append(renderer.domElement);

  const camadaRotulos = document.createElement('div');
  camadaRotulos.className = 'rotulos';
  host.append(camadaRotulos);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const sol = new THREE.DirectionalLight(0xffffff, 1.8);
  sol.position.set(4, 7, 6);
  scene.add(sol, new THREE.HemisphereLight(0xffffff, 0x9a948a, 0.9));

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
  camera.position.set(5, 3.5, 6);
  const controles = new CameraControls(camera, renderer.domElement);
  controles.dollyToCursor = true;
  controles.smoothTime = 0.2;
  controles.minDistance = 1.2;
  controles.maxDistance = 30;

  const ajustar = (): void => {
    const { clientWidth: l, clientHeight: a } = host;
    if (!l || !a) return;
    renderer.setSize(l, a, false);
    camera.aspect = l / a;
    camera.fov = camera.aspect < 0.8 ? 50 : 38;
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
  // No escuro, a peça fica um pouco menos clara, para não ofuscar no fundo escuro.
  const luzDoTema = (t: Tema): void => {
    const escuro = t === 'escuro';
    renderer.toneMappingExposure = escuro ? 0.78 : 1;
    sol.intensity = escuro ? 1.35 : 1.8;
    scene.environmentIntensity = escuro ? 0.5 : 0.7;
  };
  ouvintesTema.add(luzDoTema);
  luzDoTema(temaAtual());

  // ---------- Peças ----------
  const pecas: Peca[] = [];
  let atual: string | null = null;
  let isolada: string | null = null;
  const ouvintesSelecao = new Set<(id: string | null) => void>();

  const pecaDe = (obj: THREE.Object3D | null): Peca | null => {
    for (let o = obj; o; o = o.parent) {
      const p = pecas.find((x) => x.objeto === o);
      if (p) return p;
    }
    return null;
  };

  // "Ver só esta parte": tudo o que não é a parte escolhida some de verdade
  // (outras peças, chão, enfeites) até a pessoa pedir "Mostrar tudo".
  // Usa as camadas (layers) do Three.js, e não o "visible", para não mexer no
  // que o projeto esconde ou mostra por conta própria (corte, troca de modo etc.).
  const sumidosNoIsolar = new Map<THREE.Object3D, number>();
  const aplicarIsolar = (): void => {
    for (const [o, mascara] of sumidosNoIsolar) o.layers.mask = mascara;
    sumidosNoIsolar.clear();
    if (isolada === null) return;
    const manter = new Set<THREE.Object3D>();
    for (const p of pecas) {
      if (p.id !== isolada) continue;
      p.objeto.traverse((o) => manter.add(o));
      for (let a = p.objeto.parent; a; a = a.parent) manter.add(a);
    }
    scene.traverse((o) => {
      const desenhavel = (o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine;
      if (!desenhavel || manter.has(o)) return;
      sumidosNoIsolar.set(o, o.layers.mask);
      o.layers.mask = 0; // fora de todas as camadas: não aparece nem é tocado
    });
  };

  const aplicarAparencia = (): void => {
    for (const p of pecas) {
      const acesa = p.id === atual;
      p.rotulo.setAttribute('aria-pressed', String(acesa));
      p.rotulo.classList.toggle('apagado', isolada !== null && p.id !== isolada);
      for (const m of p.materiais) {
        if (!acesa) {
          m.mat.emissive.copy(m.emissivo);
          m.mat.emissiveIntensity = m.intensidade;
        }
      }
    }
    aplicarIsolar();
  };

  /** "Mostrar tudo": a câmera volta para onde estava antes de "Ver só esta parte". */
  const voltarCamera = (): void => void controles.reset(!movimentoReduzido());

  const selecionar = (id: string | null): void => {
    if (id === atual) return;
    atual = id;
    if (isolada && isolada !== id) {
      isolada = null;
      voltarCamera();
    }
    aplicarAparencia();
    ouvintesSelecao.forEach((f) => f(id));
  };

  const peca = (objeto: THREE.Object3D, id: string, nome: string, ancora?: THREE.Vector3): void => {
    const materiais: MaterialGuardado[] = [];
    const vistos = new Set<THREE.Material>();
    objeto.traverse((o) => {
      const malha = o as THREE.Mesh;
      if (!malha.isMesh) return;
      const lista = Array.isArray(malha.material) ? malha.material : [malha.material];
      for (const m of lista) {
        if (vistos.has(m) || !('emissive' in m)) continue;
        vistos.add(m);
        const mat = m as THREE.MeshStandardMaterial;
        materiais.push({
          mat,
          emissivo: mat.emissive.clone(),
          intensidade: mat.emissiveIntensity,
        });
      }
    });
    objeto.updateWorldMatrix(true, true);
    const local =
      ancora?.clone() ?? objeto.worldToLocal(new THREE.Box3().setFromObject(objeto).getCenter(new THREE.Vector3()));

    const rotulo = document.createElement('button');
    rotulo.type = 'button';
    rotulo.className = 'rotulo';
    rotulo.setAttribute('aria-pressed', 'false');
    rotulo.setAttribute('aria-label', nome);
    const ponto = document.createElement('span');
    ponto.className = 'rotulo-ponto';
    const texto = document.createElement('span');
    texto.className = 'rotulo-nome';
    texto.textContent = nome;
    rotulo.append(ponto, texto);
    rotulo.addEventListener('click', () => selecionar(atual === id ? null : id));
    camadaRotulos.append(rotulo);
    pecas.push({ id, objeto, rotulo, ancora: local, materiais });
  };

  // Toque/clique sem arrastar seleciona; arrastar só gira a câmera.
  const raio = new THREE.Raycaster();
  const ponteiro = new THREE.Vector2();
  let bloqueios: THREE.Object3D[] = [];
  const ouvintesVazio = new Set<(raio: THREE.Raycaster) => void>();
  let ocultarRotulo: ((ponto: THREE.Vector3) => boolean) | null = null;
  const tocar = (e: PointerEvent): Peca | null => {
    const r = renderer.domElement.getBoundingClientRect();
    // Com o mouse preso na cena (primeira pessoa), escolhe o que está na mira, no meio da tela.
    if (document.pointerLockElement === renderer.domElement) ponteiro.set(0, 0);
    else ponteiro.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raio.setFromCamera(ponteiro, camera);
    const alvos = pecas.filter((p) => visivel(p.objeto) && (isolada === null || p.id === isolada)).map((p) => p.objeto);
    alvos.push(...bloqueios.filter(visivel));
    for (const hit of raio.intersectObjects(alvos, true)) {
      if (!visivel(hit.object)) continue;
      if (bloqueios.includes(hit.object)) return null;
      // Ignora o pedaço que o corte escondeu.
      const mat = (hit.object as THREE.Mesh).material as THREE.Material;
      const planos = mat?.clippingPlanes;
      if (planos?.length && planos.every((pl) => pl.distanceToPoint(hit.point) < 0)) continue;
      return pecaDe(hit.object);
    }
    return null;
  };
  let inicio = { x: 0, y: 0 };
  renderer.domElement.addEventListener('pointerdown', (e) => (inicio = { x: e.clientX, y: e.clientY }));
  renderer.domElement.addEventListener('pointerup', (e) => {
    // Apertou e segurou para pegar, pôr ou jogar (primeira pessoa): soltar não escolhe nada.
    if (renderer.domElement.dataset.segurou) {
      delete renderer.domElement.dataset.segurou;
      return;
    }
    if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) >= 6) return;
    const p = tocar(e);
    selecionar(p?.id ?? null);
    if (!p) ouvintesVazio.forEach((f) => f(raio));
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
      p.copy(peca.ancora);
      peca.objeto.localToWorld(p);
      const tapado = visivel(peca.objeto) && ocultarRotulo !== null && ocultarRotulo(p);
      p.project(camera);
      const mostrar = !tapado && visivel(peca.objeto) && p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05;
      peca.rotulo.hidden = !mostrar;
      if (!mostrar) continue;
      peca.rotulo.style.transform = `translate(${((p.x + 1) / 2) * l}px, ${((1 - p.y) / 2) * a}px) translate(-0.7rem, -50%)`;
    }
  };

  // ---------- Enquadrar ----------
  const enquadrar = (objeto?: THREE.Object3D, suave = true, folga = 1.1): void => {
    const caixa = new THREE.Box3().setFromObject(objeto ?? scene, true);
    if (caixa.isEmpty()) return;
    const esfera = caixa.getBoundingSphere(new THREE.Sphere());
    esfera.radius *= folga;
    void controles.fitToSphere(esfera, suave && !movimentoReduzido());
  };

  // ---------- Por cima (braços e o que está na mão) ----------
  const CIMA = 1;
  const emCima = new Set<THREE.Object3D>();
  let contaLuzes = 0;
  const porCima = (o: THREE.Object3D, sim: boolean): void => {
    o.traverse((x) => x.layers.set(sim ? CIMA : 0));
    if (sim) emCima.add(o);
    else emCima.delete(o);
  };
  /** Segunda passada, só com o que vai por cima: a profundidade recomeça, as luzes são as mesmas. */
  const desenharPorCima = (): void => {
    let algum = false;
    for (const o of emCima) {
      if (!o.visible || !o.parent) continue;
      algum = true;
      // Peças trocadas (os braços refeitos ao mudar o personagem) entram na camada também.
      o.traverse((x) => x.layers.set(CIMA));
    }
    if (!algum) return;
    // As luzes (as das casas aparecem e somem) também iluminam a segunda passada.
    if (--contaLuzes <= 0) {
      contaLuzes = 30;
      scene.traverse((x) => {
        if ((x as THREE.Light).isLight) x.layers.enable(CIMA);
      });
    }
    const fundo = scene.background;
    const auto = renderer.autoClear;
    scene.background = null;
    renderer.autoClear = false;
    renderer.clearDepth();
    camera.layers.set(CIMA);
    renderer.render(scene, camera);
    camera.layers.set(0);
    renderer.autoClear = auto;
    scene.background = fundo;
  };

  // ---------- Laço ----------
  const ouvintesQuadro = new Set<(dt: number, t: number) => void>();
  const relogio = new THREE.Timer();
  renderer.setAnimationLoop((tempo) => {
    relogio.update(tempo);
    const dt = Math.min(relogio.getDelta(), 0.1);
    const t = relogio.getElapsed();
    controles.update(dt);
    ouvintesQuadro.forEach((f) => f(dt, t));
    // A parte escolhida "respira" na própria cor.
    if (atual) {
      const brilho = movimentoReduzido() ? 0.3 : 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(t * 3.2));
      for (const p of pecas) {
        if (p.id !== atual) continue;
        for (const m of p.materiais) {
          m.mat.emissive.copy(m.mat.color);
          m.mat.emissiveIntensity = brilho;
        }
      }
    }
    renderer.render(scene, camera);
    desenharPorCima();
    posicionarRotulos();
  });

  return {
    renderer,
    scene,
    camera,
    controles,
    aoQuadro: (f) => void ouvintesQuadro.add(f),
    porCima,
    peca,
    aoSelecionar: (f) => void ouvintesSelecao.add(f),
    selecionar,
    selecionada: () => atual,
    isolar: (id) => {
      const antes = isolada;
      isolada = id;
      aplicarAparencia();
      if (id) {
        // Guarda onde a câmera estava e chega perto da parte escolhida.
        if (!antes) controles.saveState();
        const caixa = new THREE.Box3();
        for (const p of pecas) if (p.id === id && visivel(p.objeto)) caixa.expandByObject(p.objeto, true);
        if (!caixa.isEmpty()) {
          const esfera = caixa.getBoundingSphere(new THREE.Sphere());
          esfera.radius *= 1.35;
          void controles.fitToSphere(esfera, !movimentoReduzido());
        }
      } else if (antes) voltarCamera();
    },
    mostrarParte: (id, sim) => {
      for (const p of pecas) if (p.id === id) p.objeto.visible = sim;
    },
    mostrarRotulos: (sim) => void camadaRotulos.classList.toggle('so-pontos', !sim),
    enquadrar,
    aoMudarTema: (f) => {
      ouvintesTema.add(f);
      f(temaAtual());
    },
    bloquearToque: (objetos) => void (bloqueios = objetos),
    aoTocarVazio: (f) => void ouvintesVazio.add(f),
    ocultarRotuloSe: (f) => void (ocultarRotulo = f),
  };
}
