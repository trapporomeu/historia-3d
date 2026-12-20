/**
 * Móveis, objetos, máquinas e bichos feitos no Blender (modelos/moveis.glb).
 * O arquivo chega uma vez, antes de montar a cena; depois, cada um pede cópias.
 */
import * as THREE from 'three';
import { carregarModelos, type Modelos } from './modelos';
import { plantar, type Pe } from './plantar';

let prontos: Modelos;

export async function prepararMoveis(): Promise<void> {
  prontos = await carregarModelos(new URL('./modelos/moveis.glb', import.meta.url).href);
}

/** Uma cópia do modelo. `cores`: material do Blender (o nome é a cor dele) → cor nova. */
export function movel(nome: string, cores: Record<string, string> = {}): THREE.Object3D {
  const o = prontos(nome);
  o.traverse((x) => {
    const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && cores[m.name]) m.color.set(cores[m.name]);
  });
  return o;
}

/** Muitas cópias iguais (sacas, por exemplo) desenhadas de uma vez só pela placa de vídeo. */
export const repetir = (pes: Pe[], sorte?: () => number): THREE.Group => plantar(prontos, pes, sorte);

/** A peça solta de um modelo (roda, cabeça, chama, manivela…), que gira na própria junta. */
export function pecaDe(o: THREE.Object3D, nome: string): THREE.Object3D {
  let achada: THREE.Object3D | undefined;
  o.traverse((x) => {
    if (x !== o && x.userData.name === nome) achada ??= x;
  });
  if (!achada) throw new Error(`Falta a peça solta "${nome}" em ${o.name}`);
  return achada;
}
