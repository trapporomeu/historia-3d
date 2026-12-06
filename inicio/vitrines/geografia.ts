/**
 * Vitrine de Geografia: bloco-diagrama, recorte do terreno que mostra o relevo
 * na superfície e as camadas de rocha nas laterais, como nos atlas escolares.
 * A superfície usa cores hipsométricas (verde nas partes baixas, amarelo e marrom
 * nas altas) e curvas de nível. Relevo ilustrativo, gerado por ruído.
 */
import * as THREE from 'three';
import type { Vitrine } from '../vitrine';
import { fbm, ruido2d } from './util';

const LADO = 3;
const SEG = 150;
const BASE = -0.75;
const NIVEL_AGUA = 0.07;

/** Faixas hipsométricas: [altitude relativa até, cor]. */
const HIPSOMETRIA: [number, string][] = [
  [0.1, '#5f9c55'],
  [0.22, '#8db764'],
  [0.36, '#cfd27c'],
  [0.5, '#e6c57a'],
  [0.66, '#d49558'],
  [0.82, '#a8683f'],
  [1.01, '#efe6d8'],
];

/** Camadas de rocha nas laterais: [topo da camada (y), cor]. */
const ESTRATOS: [number, string][] = [
  [0.0, '#b88a5a'],
  [-0.14, '#d8b98a'],
  [-0.26, '#c49a6c'],
  [-0.4, '#e2cfa4'],
  [-0.52, '#9b7b62'],
  [-0.62, '#7c7470'],
];

export const LEGENDA: [string, string][] = [
  ['Planície', HIPSOMETRIA[0][1]],
  ['Planalto', HIPSOMETRIA[3][1]],
  ['Serras e montanhas', HIPSOMETRIA[5][1]],
  ['Rio e lago', '#3d8fb0'],
  ['Camadas de rocha', ESTRATOS[3][1]],
];

export function montar(v: Vitrine): void {
  const ruido = ruido2d(11);
  v.camera.position.set(4.6, 3.6, 4.6);
  v.camera.lookAt(0, -0.15, 0);
  v.inclinacao = { atual: 0.05, min: -0.25, max: 0.55 };
  v.objeto.rotation.y = 0.5;

  // Altura do terreno em (x, z), de 0 a ~1.
  const rio = (x: number): number => Math.sin(x * 1.6 + 0.4) * 0.35 + 0.15;
  const altura = (x: number, z: number): number => {
    const u = x / LADO + 0.5;
    const w = z / LADO + 0.5;
    let h = fbm(ruido, u * 3.2, w * 3.2, 5);
    h = Math.pow(h, 1.6) * 1.55;
    // Serra na parte de trás, planalto no meio, planície perto do rio.
    h += Math.max(0, 0.55 - w) * 0.9 * fbm(ruido, u * 5 + 9, w * 5, 3);
    const distRio = Math.abs(z - rio(x));
    h *= 0.35 + 0.65 * Math.min(1, distRio / 0.9);
    h -= 0.18 * Math.exp(-((distRio / 0.13) ** 2));
    return Math.max(h, 0);
  };

  // ---------- Superfície ----------
  const geo = new THREE.PlaneGeometry(LADO, LADO, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let hMax = 0;
  for (let i = 0; i < pos.count; i++) hMax = Math.max(hMax, altura(pos.getX(i), pos.getZ(i)));
  const escalaY = 0.95 / hMax;
  const cores: number[] = [];
  const cor = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = altura(pos.getX(i), pos.getZ(i)) / hMax;
    pos.setY(i, h * 0.95);
    cor.set(HIPSOMETRIA.find(([lim]) => h < lim)![1]);
    cores.push(cor.r, cor.g, cor.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  const matTerreno = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: false });
  // Curvas de nível desenhadas no próprio material (linhas a cada 0,08 de altitude).
  matTerreno.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vAltura;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAltura = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAltura;')
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float k = vAltura / 0.08;
        float distancia = abs(fract(k - 0.5) - 0.5) / fwidth(k);
        float linha = 1.0 - clamp(distancia, 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.55, linha * 0.85);`,
      );
  };
  v.objeto.add(new THREE.Mesh(geo, matTerreno));

  // ---------- Laterais com camadas de rocha ----------
  const tela = document.createElement('canvas');
  tela.width = 8;
  tela.height = 512;
  const ctx = tela.getContext('2d')!;
  const topoY = 1;
  const yParaPx = (y: number): number => ((topoY - y) / (topoY - BASE)) * tela.height;
  ctx.fillStyle = '#8c5a35';
  ctx.fillRect(0, 0, 8, tela.height);
  for (const [y, c] of ESTRATOS) {
    ctx.fillStyle = c;
    ctx.fillRect(0, yParaPx(y), 8, tela.height);
  }
  // Linhas finas entre camadas, como num desenho de livro.
  ctx.fillStyle = 'rgba(40,25,15,.35)';
  for (const [y] of ESTRATOS) ctx.fillRect(0, yParaPx(y), 8, 2);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  const matLado = new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 });

  const meia = LADO / 2;
  const bordas: [number, number, number, number][] = [
    [-meia, meia, meia, meia],
    [meia, meia, meia, -meia],
    [meia, -meia, -meia, -meia],
    [-meia, -meia, -meia, meia],
  ];
  for (const [x0, z0, x1, z1] of bordas) {
    const posicoes: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const h = altura(x, z) * escalaY;
      posicoes.push(x, h, z, x, BASE, z);
      uvs.push(t, 1 - (topoY - h) / (topoY - BASE), t, 0);
      if (i < SEG) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    v.objeto.add(new THREE.Mesh(g, matLado));
  }
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(LADO, LADO).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5e5650' }));
  fundo.position.y = BASE;
  v.objeto.add(fundo);

  // ---------- Água: rio e lago no nível de base ----------
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(LADO - 0.002, LADO - 0.002).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#3d8fb0', roughness: 0.15, transparent: true, opacity: 0.82, clearcoat: 1 }),
  );
  agua.position.y = NIVEL_AGUA;
  v.objeto.add(agua);
  // Ondulação leve na água.
  v.aoQuadro((_dt, t) => {
    agua.position.y = NIVEL_AGUA + Math.sin(t * 1.2) * 0.004;
  });
}
