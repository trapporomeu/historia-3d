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
