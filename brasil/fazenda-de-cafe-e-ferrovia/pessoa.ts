/**
 * Uma pessoa numa cena: o corpo e a roupa (vestir.ts), um movimento de fundo, e as mãos que seguram as coisas de
 * verdade. Quem cria a cena diz o que cada mão pega; a cada quadro o braço se dobra para a mão ficar ali.
 *
 * Este arquivo é igual no banco (js/pessoa.ts) e em cada projeto que tem gente.
 * Frente = +z. `e` e `d` são os lados da própria pessoa: esquerda = +x, direita = −x. Tudo em metros.
 */
import * as THREE from 'three';
import { abrirGuardaRoupa, type Expressao, type GuardaRoupa, type Lado, type Pessoa, type Visual } from './vestir';

let guarda: GuardaRoupa | null = null;

/** Abre os arquivos das peças e dos movimentos. Espere por ela antes de criar a primeira pessoa. */
export async function prepararGente(): Promise<void> {
  guarda = await abrirGuardaRoupa(new URL('./modelos/guarda-roupa.glb', import.meta.url).href, new URL('./modelos/movimentos.glb', import.meta.url).href);
}

export function vestir(v: Visual): Pessoa {
  if (!guarda) throw new Error('Chame prepararGente() antes de criar pessoas.');
  return guarda.vestir(v);
}

export interface OpcoesBoneco extends Visual {
  /** Movimento de fundo: parado (o normal), falar, agachar, sentar... */
  movimento?: string;
  /** Sentado num banco desta altura (do chão onde a pessoa está). */
  sentado?: number;
  expressao?: Expressao;
}

export interface Boneco {
  /** Em metros, com a base no chão: prenda aqui o que fica na frente dela (mesa, peneira, cabo de ferramenta). */
  grupo: THREE.Group;
  altura: number;
  /** Alto da cabeça: o que vai em cima dela anda junto. */
  alto: THREE.Group;
  /** Alto das costas, na altura dos ombros. */
  costas: THREE.Group;
  /** Dentro de cada mão: o que está aqui gira com o antebraço. */
  maoE: THREE.Group;
  maoD: THREE.Group;
  /** A mão vai até este objeto (um ponto no cabo, na beira do cesto) e fica. null: solta. */
  pegar(lado: Lado, onde: THREE.Object3D | null, cotovelo?: [number, number, number]): void;
  /** Cria um ponto de pegar dentro de `pai` (x, y, z no espaço dele) e já leva a mão. */
  segurar(lado: Lado, pai: THREE.Object3D, x: number, y: number, z: number, cotovelo?: [number, number, number]): THREE.Object3D;
  /** Gira um osso (radianos) por cima do movimento. */
  girar(osso: string, x: number, y?: number, z?: number): void;
  movimento(nome: string, velocidade?: number): void;
  expressao(qual: Expressao): void;
  /** A cada quadro. Sem `mover`, fica parada na pose. */
  quadro(dt: number, mover: boolean): void;
}

/** Todas as pessoas criadas, para o laço da cena. */
const todos = new Set<Boneco>();
const ponto = new THREE.Vector3();

/** Uma pessoa de pé no chão (y = 0), olhando para +z. */
export function boneco(o: OpcoesBoneco = {}): Boneco {
  const altura = o.altura ?? 1.72;
  const p = vestir(o);
  p.expressao(o.expressao ?? 'sorriso');
  const grupo = new THREE.Group();
  grupo.add(p.grupo);
  const e = altura / 1.75;
  // Os encaixes desfazem a escala da pessoa: o que se prende neles fica em metros.
  const encaixe = (osso: string, x: number, y: number, z: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(1 / e);
    p.ossos[osso].add(g);
    return g;
  };
  const k = o.cabecao ?? 1;
  const CHAPEUS: Record<string, number> = { palha: 0.425, feltro: 0.415, bone: 0.4, lenco: 0.355, turbante: 0.37 };
  const pegas = new Map<Lado, { onde: THREE.Object3D; cotovelo?: [number, number, number] }>();
  const giros = new Map<string, [number, number, number]>();
  p.tocar(o.movimento ?? (o.sentado !== undefined ? 'sentar' : 'parado'), { inicio: Math.random(), velocidade: 0.9 + Math.random() * 0.2 });

  const b: Boneco = {
    grupo,
    altura,
    alto: encaixe('cabeca', 0, (o.chapeu ? (CHAPEUS[o.chapeu] ?? 0.4) : o.cabelo ? 0.345 : 0.32) * k, 0),
    costas: encaixe('tronco', 0, 0.45, -0.18),
    maoE: encaixe('mao_e', 0, -0.013, 0.005),
    maoD: encaixe('mao_d', 0, -0.013, 0.005),
    pegar: (lado, onde, cotovelo) => {
      if (onde) pegas.set(lado, { onde, cotovelo });
      else pegas.delete(lado);
    },
    segurar: (lado, pai, x, y, z, cotovelo) => {
      const onde = new THREE.Object3D();
      onde.position.set(x, y, z);
      pai.add(onde);
      b.pegar(lado, onde, cotovelo);
      return onde;
    },
    girar: (osso, x, y = 0, z = 0) => void giros.set(osso, [x, y, z]),
    movimento: (nome, velocidade = 1) => p.tocar(nome, { velocidade }),
    expressao: (qual) => p.expressao(qual),
    quadro: (dt, mover) => {
      if (mover) p.atualizar(dt);
      if (o.sentado !== undefined) p.sentarEm(o.sentado);
      giros.forEach((r, osso) => p.ossos[osso].rotation.set(...r));
      pegas.forEach(({ onde, cotovelo }, lado) => p.maoEm(lado, onde.getWorldPosition(ponto), cotovelo));
    },
  };
  todos.add(b);
  return b;
}

/** A pessoa está à vista (nenhum grupo acima dela escondido)? */
function aVista(o: THREE.Object3D | null): boolean {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}

let arrumados = new WeakSet<Boneco>();
/** Move todas as pessoas à vista. Parada a animação, cada uma fica como estava. */
export function moverGente(dt: number, mover: boolean): void {
  for (const b of todos) {
    if (!aVista(b.grupo)) continue;
    if (!mover && arrumados.has(b)) continue;
    b.quadro(dt, mover);
    arrumados.add(b);
  }
}
/** Mudou alguma coisa de lugar com a animação parada: refaz as poses no próximo quadro. */
export const refazerPoses = (): void => void (arrumados = new WeakSet());

/** Ponto um pouco acima da cabeça, no espaço do grupo da pessoa (para o rótulo). */
export const acima = (b: Boneco, sobra = 0.4): THREE.Vector3 => new THREE.Vector3(0, b.altura + sobra, 0);
