/**
 * Peças clicáveis, rótulos, camadas e corte.
 * O site registra os objetos 3D com o id que está no conteudo.json, e o núcleo cuida do resto.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { Cena } from './cena';
import { movimentoReduzido } from './preferencias';
import type { Vetor3 } from './tipos';

type OuvintePeca = (id: string | null) => void;

/** Cuida de clique, hover e destaque das peças. */
export class Pecas {
  private readonly porObjeto = new Map<THREE.Object3D, string>();
  private readonly porId = new Map<string, THREE.Object3D>();
  private readonly ouvintes = new Set<OuvintePeca>();
  private readonly raio = new THREE.Raycaster();
  private readonly ponteiro = new THREE.Vector2();
  private selecionada: string | null = null;
  private sobMouse: string | null = null;
  private inicioToque = { x: 0, y: 0 };

  constructor(private readonly cena: Cena) {
    const tela = cena.renderer.domElement;
    tela.addEventListener('pointerdown', (e) => (this.inicioToque = { x: e.clientX, y: e.clientY }));
    tela.addEventListener('pointerup', (e) => {
      // Arrastar gira a câmera; só conta como clique se o ponteiro quase não se moveu.
      if (Math.hypot(e.clientX - this.inicioToque.x, e.clientY - this.inicioToque.y) > 6) return;
      this.selecionar(this.pecaEm(e));
    });
    tela.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const id = this.pecaEm(e);
      if (id === this.sobMouse) return;
      this.sobMouse = id;
      tela.style.cursor = id ? 'pointer' : '';
      const obj = id ? this.porId.get(id) : undefined;
      cena.contornoHover.selection.set(obj && id !== this.selecionada ? [obj] : []);
    });
    tela.addEventListener('pointerleave', () => {
      this.sobMouse = null;
      cena.contornoHover.selection.clear();
    });
  }

  registrar(id: string, obj: THREE.Object3D): void {
    this.porObjeto.set(obj, id);
    this.porId.set(id, obj);
  }

  objeto(id: string): THREE.Object3D | undefined {
    return this.porId.get(id);
  }

  get ids(): string[] {
    return [...this.porId.keys()];
  }

  get atual(): string | null {
    return this.selecionada;
  }

  aoSelecionar(f: OuvintePeca): () => void {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  }

  /** Seleciona uma peça (ou nenhuma, com null), destaca e avisa os ouvintes. */
  selecionar(id: string | null, enquadrar = false): void {
    if (id && !this.porId.has(id)) id = null;
    this.selecionada = id;
    const obj = id ? this.porId.get(id)! : undefined;
    this.cena.contornoSelecao.selection.set(obj ? [obj] : []);
    this.cena.contornoHover.selection.clear();
    if (obj && enquadrar) void this.cena.enquadrar(obj);
    this.ouvintes.forEach((f) => f(id));
  }

  private pecaEm(e: PointerEvent): string | null {
    const caixa = this.cena.renderer.domElement.getBoundingClientRect();
    this.ponteiro.set(((e.clientX - caixa.left) / caixa.width) * 2 - 1, -((e.clientY - caixa.top) / caixa.height) * 2 + 1);
    this.raio.setFromCamera(this.ponteiro, this.cena.camera);
    const alvos = [...this.porId.values()].filter(visivelDeFato);
    for (const acerto of this.raio.intersectObjects(alvos, true)) {
      if (!visivelDeFato(acerto.object) || foraDoCorte(acerto)) continue;
      // Sobe na hierarquia até achar o objeto registrado como peça.
      for (let o: THREE.Object3D | null = acerto.object; o; o = o.parent) {
        const id = this.porObjeto.get(o);
        if (id) return id;
      }
    }
    return null;
  }
}

function visivelDeFato(obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** Ignora a parte de um objeto que foi "cortada" pelo plano de corte. */
function foraDoCorte(acerto: THREE.Intersection): boolean {
  const material = (acerto.object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  const planos = (Array.isArray(material) ? material[0] : material)?.clippingPlanes;
  return !!planos?.some((p) => p.distanceToPoint(acerto.point) < 0);
}

/** Rótulo com o nome preso a um objeto 3D. Some quando o usuário desliga "Nomes". */
export function rotular(obj: THREE.Object3D, texto: string, deslocamento: Vetor3 = [0, 0, 0]): CSS2DObject {
  const el = document.createElement('div');
  el.className = 'rotulo';
  el.textContent = texto;
  const rotulo = new CSS2DObject(el);
  rotulo.position.set(...deslocamento);
  rotulo.center.set(0.5, 1.15);
  obj.add(rotulo);
  return rotulo;
}

/** Liga e desliga grupos de objetos com um fade suave. */
export class Camadas {
  private readonly grupos = new Map<string, THREE.Object3D>();

  registrar(id: string, obj: THREE.Object3D, ligada = true): void {
    this.grupos.set(id, obj);
    obj.visible = ligada;
  }

  ligada(id: string): boolean {
    return this.grupos.get(id)?.visible ?? false;
  }

  alternar(id: string, ligar = !this.ligada(id)): void {
    const obj = this.grupos.get(id);
    if (!obj) return;
    const materiais = coletarMateriais(obj);
    const duracao = movimentoReduzido() ? 0 : 0.35;
    if (ligar) {
      obj.visible = true;
      for (const m of materiais) {
        m.userData.opacidadeOriginal ??= m.opacity;
        m.userData.transparenteOriginal ??= m.transparent;
        m.transparent = true;
        m.opacity = 0;
      }
      gsap.to(materiais, {
        opacity: (i: number) => materiais[i].userData.opacidadeOriginal,
        duration: duracao,
        onComplete: () => materiais.forEach((m) => (m.transparent = m.userData.transparenteOriginal)),
      });
    } else {
      for (const m of materiais) {
        m.userData.opacidadeOriginal ??= m.opacity;
        m.userData.transparenteOriginal ??= m.transparent;
        m.transparent = true;
      }
      gsap.to(materiais, {
        opacity: 0,
        duration: duracao,
        onComplete: () => {
          obj.visible = false;
          materiais.forEach((m) => {
            m.opacity = m.userData.opacidadeOriginal;
            m.transparent = m.userData.transparenteOriginal;
          });
        },
      });
    }
  }
}

function coletarMateriais(obj: THREE.Object3D): THREE.Material[] {
  const materiais = new Set<THREE.Material>();
  obj.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((x) => materiais.add(x));
  });
  return [...materiais];
}

export interface OpcoesCorte {
  /** Eixo do corte. */
  eixo: 'x' | 'y' | 'z';
  /** Objetos que podem ser cortados. */
  alvos: THREE.Object3D[];
  /** Faixa do controle deslizante, em unidades da cena. */
  faixa: [number, number];
  /** Inverte o lado que some. */
  inverter?: boolean;
}

/** Plano que "corta" os objetos para mostrar o interior. */
export class Corte {
  readonly plano: THREE.Plane;
  private ativo = false;
  private readonly materiais: THREE.Material[];

  constructor(readonly opcoes: OpcoesCorte) {
    const normal = new THREE.Vector3(
      opcoes.eixo === 'x' ? 1 : 0,
      opcoes.eixo === 'y' ? 1 : 0,
      opcoes.eixo === 'z' ? 1 : 0,
    ).multiplyScalar(opcoes.inverter ? 1 : -1);
    this.plano = new THREE.Plane(normal, opcoes.faixa[1]);
    this.materiais = opcoes.alvos.flatMap(coletarMateriais);
    this.posicionar(1);
  }

  get ligado(): boolean {
    return this.ativo;
  }

  ligar(sim: boolean): void {
    this.ativo = sim;
    for (const m of this.materiais) {
      m.userData.ladoOriginal ??= m.side;
      m.clippingPlanes = sim ? [this.plano] : null;
      m.clipShadows = true;
      // Com corte, mostra também o lado de dentro das superfícies.
      m.side = sim ? THREE.DoubleSide : m.userData.ladoOriginal;
      m.needsUpdate = true;
    }
  }

  /** Posição do corte de 0 (tudo cortado) a 1 (nada cortado). */
  posicionar(fracao: number): void {
    const [min, max] = this.opcoes.faixa;
    if (this.opcoes.inverter) {
      // Some o que fica abaixo do limite; o limite desce conforme a fração sobe.
      this.plano.constant = -(max - (max - min) * fracao);
    } else {
      // Some o que fica acima do limite; o limite sobe conforme a fração sobe.
      this.plano.constant = min + (max - min) * fracao;
    }
  }
}
