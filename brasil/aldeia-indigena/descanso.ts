/**
 * Lugares onde quem anda em primeira pessoa pode deitar (rede, cama, esteira)
 * ou sentar (banco, cadeira). Cada móvel se marca ao ser feito; andando, a
 * primeira pessoa procura o mais perto que esteja à vista.
 */
import * as THREE from 'three';

export type Jeito = 'deitar' | 'sentar';

export interface Descanso {
  jeito: Jeito;
  /** Completa o botão: "Deitar" + " na rede". */
  onde: string;
  /** No espaço do móvel. Deitar: onde fica a cabeça, na altura do apoio. Sentar: o meio do assento, na altura dele. */
  ponto: THREE.Vector3;
  /** No espaço do móvel. Deitar: da cabeça para os pés. Sentar: para onde se fica de frente. */
  frente: THREE.Vector3;
}

/** Um lugar achado, já no mundo. */
export interface Achado {
  descanso: Descanso;
  ponto: THREE.Vector3;
  /** No chão (sem subir nem descer), com tamanho 1. */
  frente: THREE.Vector3;
  /** O texto do botão, como "Deitar na rede". */
  rotulo: string;
}

const marcados: { objeto: THREE.Object3D; d: Descanso }[] = [];

type Trio = [number, number, number];

/** Marca o móvel como lugar para deitar ou sentar (ponto e frente no espaço dele). */
export function marcarDescanso<T extends THREE.Object3D>(objeto: T, jeito: Jeito, onde: string, ponto: Trio, frente: Trio): T {
  marcados.push({ objeto, d: { jeito, onde, ponto: new THREE.Vector3(...ponto), frente: new THREE.Vector3(...frente) } });
  return objeto;
}

/** Está na cena e à vista (nada acima dele escondido)? */
function aVista(o: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o;
  for (; p; p = p.parent) {
    if (!p.visible) return false;
    if (!p.parent) return (p as THREE.Scene).isScene === true;
  }
  return false;
}

/**
 * O lugar mais perto de (x, z), até `alcance` metros, entre os que passam em
 * `serve` (por exemplo: sem parede no meio). Para deitar, conta a distância
 * até o meio do corpo deitado (não até a cabeça).
 */
export function descansoPerto(x: number, z: number, alcance = 1.5, serve: (a: Achado) => boolean = () => true): Achado | null {
  const perto: { a: Achado; dist: number }[] = [];
  for (const { objeto, d } of marcados) {
    if (!aVista(objeto)) continue;
    objeto.updateWorldMatrix(true, false);
    const ponto = d.ponto.clone().applyMatrix4(objeto.matrixWorld);
    const frente = d.frente.clone().transformDirection(objeto.matrixWorld).setY(0);
    if (frente.lengthSq() < 1e-8) continue;
    frente.normalize();
    const meio = d.jeito === 'deitar' ? ponto.clone().addScaledVector(frente, 0.8) : ponto;
    const dist = Math.hypot(meio.x - x, meio.z - z);
    if (dist < alcance) perto.push({ a: { descanso: d, ponto, frente, rotulo: `${d.jeito === 'deitar' ? 'Deitar' : 'Sentar'} ${d.onde}` }, dist });
  }
  perto.sort((p, q) => p.dist - q.dist);
  return perto.find((p) => serve(p.a))?.a ?? null;
}

// ---------- Coisas que dá para pegar com a mão e pôr em outro lugar ----------

/** Uma coisa solta (panela, cesto, banco, balaio, prato…). */
export interface Coisa {
  objeto: THREE.Object3D;
  /** Completa o botão: "Pegar" + " a panela". */
  nome: string;
}

const coisas: { coisa: Coisa; caixa: THREE.Box3 | null }[] = [];

/** Marca a coisa como dá-para-pegar. `nome` com o artigo: "a panela", "o cesto". */
export function marcarPegavel<T extends THREE.Object3D>(objeto: T, nome: string): T {
  coisas.push({ coisa: { objeto, nome }, caixa: null });
  return objeto;
}

/** A caixa da coisa no mundo (medida uma vez, e de novo quando ela muda de lugar). */
function caixaDe(c: { coisa: Coisa; caixa: THREE.Box3 | null }): THREE.Box3 {
  if (!c.caixa) {
    c.coisa.objeto.updateWorldMatrix(true, true);
    c.caixa = new THREE.Box3().setFromObject(c.coisa.objeto);
  }
  return c.caixa;
}

/** A coisa mudou de lugar: mede a caixa dela de novo na próxima vez. */
export function moveuCoisa(objeto: THREE.Object3D): void {
  for (const c of coisas) if (c.coisa.objeto === objeto) c.caixa = null;
}

/**
 * Uma coisa solta segura quem anda em (x, z)? Só segura se for mais alta que
 * `altura` (a altura dos pés mais um degrau): numa mais baixa, dá para subir.
 */
export function coisaBloqueia(x: number, z: number, altura: number): boolean {
  for (const c of coisas) {
    const o = c.coisa.objeto;
    if (o.userData.naMao || !aVista(o)) continue;
    const b = caixaDe(c);
    if (b.max.y <= altura) continue;
    const m = 0.22;
    if (x > b.min.x - m && x < b.max.x + m && z > b.min.z - m && z < b.max.z + m) return true;
  }
  return false;
}

const centro = new THREE.Vector3();
const ate = new THREE.Vector3();
/**
 * A coisa para onde se está olhando (a mais perto do meio da visão), até
 * `alcance` metros do olho, entre as que passam em `serve` (sem parede no meio).
 */
export function coisaNaMira(olho: THREE.Vector3, vista: THREE.Vector3, alcance: number, serve: (p: THREE.Vector3) => boolean): Coisa | null {
  let melhor: Coisa | null = null;
  let menor = 0.35; // radianos fora da coisa, no máximo
  for (const c of coisas) {
    const o = c.coisa.objeto;
    if (o.userData.naMao || !aVista(o)) continue;
    const b = caixaDe(c);
    if (b.distanceToPoint(olho) > alcance) continue;
    b.getCenter(centro);
    ate.subVectors(centro, olho);
    const dist = Math.max(ate.length(), 0.01);
    const tamanho = b.getSize(ate.clone()).length() / 2;
    const fora = ate.angleTo(vista) - Math.atan2(tamanho * 0.8, dist);
    if (fora < menor && serve(centro)) {
      menor = fora;
      melhor = c.coisa;
    }
  }
  return melhor;
}
