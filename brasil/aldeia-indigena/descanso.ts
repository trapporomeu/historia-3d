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

/** É um móvel onde se senta ou deita (com algo na mão, serve de apoio para pôr a coisa em cima)? */
export const ehMovel = (o: THREE.Object3D): boolean => marcados.some((m) => m.objeto === o);

/** Está na cena e à vista (nada acima dele escondido nem pegando fogo)? */
function aVista(o: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o;
  for (; p; p = p.parent) {
    if (!p.visible || p.userData.queimando) return false;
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

/** Do que a coisa é feita: decide se quebra quando cai, se pega fogo ou se assa. */
export type Feito = 'barro' | 'louca' | 'palha' | 'madeira' | 'fruta' | 'outro';

/** Uma coisa solta (panela, cesto, banco, balaio, prato…). */
export interface Coisa {
  objeto: THREE.Object3D;
  /** Completa o botão: "Pegar" + " a panela". */
  nome: string;
  feito: Feito;
}

const coisas: { coisa: Coisa; caixa: THREE.Box3 | null }[] = [];

/** Marca a coisa como dá-para-pegar. `nome` com o artigo: "a panela", "o cesto". */
export function marcarPegavel<T extends THREE.Object3D>(objeto: T, nome: string, feito: Feito = 'outro'): T {
  coisas.push({ coisa: { objeto, nome, feito }, caixa: null });
  return objeto;
}

/** A coisa de que esta peça faz parte (null: não é de nenhuma coisa solta). */
export function coisaDe(o: THREE.Object3D | null): Coisa | null {
  for (; o; o = o.parent) {
    const c = coisas.find((x) => x.coisa.objeto === o);
    if (c) return c.coisa;
  }
  return null;
}

// ---------- Fogo: queima a mão de quem põe, e as coisas que caem nele ----------

const fogos: { objeto: THREE.Object3D; raio: number }[] = [];

/** Marca as chamas (ou a fogueira inteira); `raio` é até onde, em volta, o fogo pega. */
export function marcarFogo<T extends THREE.Object3D>(objeto: T, raio: number): T {
  fogos.push({ objeto, raio });
  return objeto;
}

/** Esta peça é (ou faz parte de) um fogo? */
export function ehFogo(o: THREE.Object3D | null): boolean {
  for (; o; o = o.parent) if (fogos.some((f) => f.objeto === o)) return true;
  return false;
}

const noFogo = new THREE.Vector3();
/** O ponto está dentro de algum fogo aceso e à vista? */
export function fogoEm(p: THREE.Vector3): boolean {
  for (const f of fogos) {
    if (!aVista(f.objeto)) continue;
    f.objeto.getWorldPosition(noFogo);
    if (Math.hypot(p.x - noFogo.x, p.z - noFogo.z) < f.raio && p.y < noFogo.y + 0.9 && p.y > noFogo.y - 0.6) return true;
  }
  return false;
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

const noRaio = new THREE.Vector3();
/**
 * A coisa mais perto cuja caixa o raio atravessa antes de `ate` metros. Serve para
 * o que o raio não acerta pela malha: a boca aberta de um cesto, vista de cima.
 */
export function coisaNoRaio(raio: THREE.Ray, ate: number): { coisa: Coisa; distancia: number } | null {
  let melhor: { coisa: Coisa; distancia: number } | null = null;
  for (const c of coisas) {
    const o = c.coisa.objeto;
    if (o.userData.naMao || !aVista(o)) continue;
    if (!raio.intersectBox(caixaDe(c), noRaio)) continue;
    const d = noRaio.distanceTo(raio.origin);
    if (d <= ate && (!melhor || d < melhor.distancia)) melhor = { coisa: c.coisa, distancia: d };
  }
  return melhor;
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
    if (o.userData.naMao || o.userData.queimando || !aVista(o)) continue;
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
