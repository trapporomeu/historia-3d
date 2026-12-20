/**
 * Plantas feitas no Blender (modelos/plantas.glb), repetidas pela placa de vídeo:
 * cada forma é desenhada uma vez só, com as cores de galho, folha e fruto já nela.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Modelos } from './modelos';

/** Onde fica um pé e como ele é. */
export interface Pe {
  x: number;
  z: number;
  y?: number;
  /** Nome da forma (um modelo do arquivo). */
  forma: string;
  /** Tamanho (1 = o do modelo) e, se for diferente, a altura. */
  tam?: number;
  alto?: number;
  /** Giro em pé; sem ele, um giro qualquer. */
  gira?: number;
  /** Mais claro (> 0) ou mais escuro (< 0), uns 0.1 no máximo. */
  tom?: number;
}

const formas = new WeakMap<Modelos, Map<string, THREE.BufferGeometry>>();

/** O modelo todo numa malha só, com a cor de cada parte guardada nos pontos. */
function fundir(modelos: Modelos, nome: string): THREE.BufferGeometry {
  let guardadas = formas.get(modelos);
  if (!guardadas) formas.set(modelos, (guardadas = new Map()));
  const ja = guardadas.get(nome);
  if (ja) return ja;
  const modelo = modelos(nome);
  modelo.updateMatrixWorld(true);
  const partes: THREE.BufferGeometry[] = [];
  modelo.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', m.geometry.getAttribute('position').clone());
    g.setIndex(m.geometry.getIndex());
    g.applyMatrix4(m.matrixWorld);
    const cor = (m.material as THREE.MeshStandardMaterial).color;
    const n = g.getAttribute('position').count;
    const cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cor.toArray(cores, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    partes.push(g);
  });
  const g = mergeGeometries(partes);
  guardadas.set(nome, g);
  return g;
}

const CIMA = new THREE.Vector3(0, 1, 0);

/** Planta os pés: uma malha repetida por forma, todas com o mesmo material (para acenderem juntas). */
export function plantar(modelos: Modelos, pes: Pe[], sorte: () => number = Math.random): THREE.Group {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const onde = new THREE.Vector3();
  const tam = new THREE.Vector3();
  const tom = new THREE.Color();
  for (const forma of new Set(pes.map((p) => p.forma))) {
    const destes = pes.filter((p) => p.forma === forma);
    const malha = new THREE.InstancedMesh(fundir(modelos, forma), mat, destes.length);
    malha.name = forma;
    destes.forEach((p, i) => {
      const t = p.tam ?? 1;
      m.compose(onde.set(p.x, p.y ?? 0, p.z), q.setFromAxisAngle(CIMA, p.gira ?? sorte() * Math.PI * 2), tam.set(t, t * (p.alto ?? 1), t));
      malha.setMatrixAt(i, m);
      malha.setColorAt(i, tom.setScalar(1 + (p.tom ?? (sorte() - 0.5) * 0.24)));
    });
    malha.castShadow = malha.receiveShadow = true;
    grupo.add(malha);
  }
  return grupo;
}

/** Escolhe uma forma conforme o peso: escolher(r, [['jequitiba', 3], ['embauba', 1]]). */
export function escolher(r: () => number, lista: [string, number][]): string {
  let n = r() * lista.reduce((s, [, peso]) => s + peso, 0);
  for (const [nome, peso] of lista) if ((n -= peso) < 0) return nome;
  return lista[0][0];
}
