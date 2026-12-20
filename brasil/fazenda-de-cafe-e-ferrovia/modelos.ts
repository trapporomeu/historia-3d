/**
 * Lê as construções feitas no Blender (modelos/*.glb). Cada peça do arquivo tem
 * um nome; as faces são retas (low poly) porque o arquivo vem sem normais.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Devolve uma cópia da peça pedida, com os materiais só dela (para acender sozinha). */
export type Modelos = (nome: string) => THREE.Object3D;

export async function carregarModelos(url: string): Promise<Modelos> {
  const { scene } = await new GLTFLoader().loadAsync(url);
  return (nome) => {
    // As peças soltas podem ter o mesmo nome em modelos diferentes: primeiro, os modelos inteiros.
    const original = scene.children.find((o) => o.userData.name === nome) ?? scene.getObjectByName(nome);
    if (!original) throw new Error(`Falta a peça "${nome}" em ${url}`);
    const copia = original.clone(true);
    const proprios = new Map<THREE.Material, THREE.Material>();
    copia.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      if (!proprios.has(m.material)) proprios.set(m.material, m.material.clone());
      m.material = proprios.get(m.material)!;
    });
    return copia;
  };
}

/** Sem internet (ou com o arquivo faltando): avisa no lugar da cena, com um botão para tentar de novo. */
export function avisarFalha(host: HTMLElement): void {
  const p = document.createElement('p');
  p.setAttribute('role', 'alert');
  p.style.cssText = 'position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:1rem;padding:2rem;text-align:center;';
  p.textContent = 'Não deu para carregar as construções. Confira a internet e tente de novo.';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ferramenta';
  b.textContent = 'Tentar de novo';
  b.addEventListener('click', () => location.reload());
  p.append(b);
  host.append(p);
}
