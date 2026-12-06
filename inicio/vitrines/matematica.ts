/**
 * Vitrine de Matemática: os cinco poliedros de Platão (poliedros regulares convexos),
 * com a contagem de vértices (V), arestas (A) e faces (F) e a relação de Euler
 * V − A + F = 2. V e A são contados na própria geometria 3D; F vem da tabela
 * clássica (4, 6, 8, 12, 20).
 */
import * as THREE from 'three';
import type { Vitrine } from '../vitrine';
import { movimentoReduzido } from '../../nucleo/preferencias';

export interface Solido {
  nome: string;
  faces: number;
  formaDaFace: string;
  geometria: () => THREE.BufferGeometry;
}

export const SOLIDOS: Solido[] = [
  { nome: 'Tetraedro', faces: 4, formaDaFace: 'triângulos', geometria: () => new THREE.TetrahedronGeometry(1.25) },
  { nome: 'Cubo (hexaedro)', faces: 6, formaDaFace: 'quadrados', geometria: () => new THREE.BoxGeometry(1.35, 1.35, 1.35) },
  { nome: 'Octaedro', faces: 8, formaDaFace: 'triângulos', geometria: () => new THREE.OctahedronGeometry(1.2) },
  { nome: 'Dodecaedro', faces: 12, formaDaFace: 'pentágonos', geometria: () => new THREE.DodecahedronGeometry(1.15) },
  { nome: 'Icosaedro', faces: 20, formaDaFace: 'triângulos', geometria: () => new THREE.IcosahedronGeometry(1.15) },
];

export interface Contagem {
  solido: Solido;
  vertices: number;
  arestas: number;
}

export function montar(v: Vitrine, aoTrocar: (c: Contagem) => void): { mostrar(i: number): void; atual(): number } {
  v.camera.position.set(0, 0.6, 7.2);
  v.camera.lookAt(0, 0, 0);
  v.inclinacao = { atual: 0.35, min: -0.8, max: 0.9 };

  const corFace = new THREE.Color();
  const matFace = new THREE.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.32,
    roughness: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const matAresta = new THREE.LineBasicMaterial({ color: '#151c36' });
  const matVertice = new THREE.MeshStandardMaterial({ color: '#e0473a', roughness: 0.4 });
  const geoVertice = new THREE.SphereGeometry(0.055, 16, 12);

  const grupo = new THREE.Group();
  grupo.position.y = 0.45; // sobe para não ficar atrás do painel de Euler
  v.objeto.add(grupo);
  let indice = 0;
  let escalaAlvo = 1;
  let trocarPara: number | null = null;

  v.aoMudarTema((tema) => {
    corFace.set(tema === 'escuro' ? '#7f97ff' : '#2f4fd6');
    matFace.color.copy(corFace);
    matAresta.color.set(tema === 'escuro' ? '#e8ecfa' : '#151c36');
    matVertice.color.set(tema === 'escuro' ? '#ff7a6b' : '#e0473a');
  });

  const construir = (i: number): void => {
    grupo.children.forEach((o) => {
      if ((o as THREE.Mesh).geometry && (o as THREE.Mesh).geometry !== geoVertice) (o as THREE.Mesh).geometry.dispose();
    });
    grupo.clear();
    const solido = SOLIDOS[i];
    const geo = solido.geometria();
    grupo.add(new THREE.Mesh(geo, matFace));
    // Arestas verdadeiras: ignora as diagonais internas das faces (ângulo < 1°).
    const arestas = new THREE.EdgesGeometry(geo, 1);
    grupo.add(new THREE.LineSegments(arestas, matAresta));
    // Vértices únicos (a geometria repete vértices entre faces).
    const unicos = new Map<string, THREE.Vector3>();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, k);
      unicos.set(`${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`, p);
    }
    for (const p of unicos.values()) {
      const bolinha = new THREE.Mesh(geoVertice, matVertice);
      bolinha.position.copy(p);
      grupo.add(bolinha);
    }
    aoTrocar({ solido, vertices: unicos.size, arestas: arestas.attributes.position.count / 2 });
  };

  const mostrar = (i: number): void => {
    if (i === indice && grupo.children.length) return;
    if (movimentoReduzido()) {
      indice = i;
      construir(i);
      return;
    }
    trocarPara = i;
    escalaAlvo = 0;
  };

  construir(0);
  v.aoQuadro((dt) => {
    grupo.scale.setScalar(THREE.MathUtils.damp(grupo.scale.x, escalaAlvo, 10, dt));
    if (trocarPara !== null && grupo.scale.x < 0.03) {
      indice = trocarPara;
      trocarPara = null;
      construir(indice);
      escalaAlvo = 1;
    }
  });

  return { mostrar, atual: () => trocarPara ?? indice };
}
