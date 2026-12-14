/**
 * Rede de dormir de verdade, e não um tubo: um pano largo que cai em curva entre
 * dois esteios, mais fundo no meio e com as beiradas mais altas, como um barco.
 * Nas pontas, o pano se junta num punho de cordinhas, que vão até a amarra no
 * esteio. O pano é de malha aberta (fios ao comprido, com carreiras de fios
 * atravessados de tempos em tempos), como as redes de algodão tecidas no
 * Alto Xingu e nos Yanomami; dá para ver através dele.
 */
import * as THREE from 'three';
import { marcarDescanso } from './descanso';

export interface OpcoesRede {
  /** Cor do fio. */
  cor: string;
  /** Faixas de outra cor no pano (por exemplo, tingidas de urucum). */
  listra?: string;
  /** Largura do pano aberto, em metros. */
  largura?: number;
  /** Quanto o meio do pano fica abaixo das amarras. */
  barriga?: number;
  /** Malha mais fechada (menos buracos). */
  fechada?: boolean;
}

const texturas = new Map<string, { cor: THREE.CanvasTexture; furos: THREE.CanvasTexture }>();

/** O pano: cor (com as listras) e a malha (branco = fio, preto = furo). */
function panos(o: OpcoesRede): { cor: THREE.CanvasTexture; furos: THREE.CanvasTexture } {
  const chave = `${o.cor}|${o.listra ?? ''}|${o.fechada ? 1 : 0}`;
  const ja = texturas.get(chave);
  if (ja) return ja;
  // u (ao comprido) vai na horizontal da imagem; v (de uma beirada à outra), na vertical.
  const L = 512;
  const A = 256;
  const tela = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = L;
    c.height = A;
    return [c, c.getContext('2d')!];
  };
  const [cc, cor] = tela();
  cor.fillStyle = o.cor;
  cor.fillRect(0, 0, L, A);
  if (o.listra) {
    cor.fillStyle = o.listra;
    for (const v of [0.08, 0.3, 0.7, 0.92]) cor.fillRect(0, v * A - 5, L, 10);
  }
  // Um pouco de sombra nos fios, para o pano não ficar chapado.
  cor.globalAlpha = 0.18;
  cor.fillStyle = '#000';
  for (let y = 0; y < A; y += 4) cor.fillRect(0, y, L, 1);
  const [cf, furo] = tela();
  furo.fillStyle = '#000';
  furo.fillRect(0, 0, L, A);
  furo.fillStyle = '#fff';
  // Fios ao comprido (urdume).
  const passo = o.fechada ? 3 : 4;
  for (let y = 0; y < A; y += passo) furo.fillRect(0, y, L, o.fechada ? 2 : 2);
  // Carreiras atravessadas, espaçadas: é o que segura os fios juntos.
  const carreira = o.fechada ? 10 : 18;
  for (let x = 0; x < L; x += carreira) furo.fillRect(x, 0, 3, A);
  // As beiradas, mais grossas.
  furo.fillRect(0, 0, L, 8);
  furo.fillRect(0, A - 8, L, 8);
  const fazer = (c: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const par = { cor: fazer(cc, true), furos: fazer(cf, false) };
  texturas.set(chave, par);
  return par;
}

/**
 * Rede amarrada em `de` e `ate` (pontos das amarras, no espaço do pai).
 * Já vem marcada para deitar: a cabeça perto de `de`, os pés para `ate`.
 */
export function criarRede(de: THREE.Vector3, ate: THREE.Vector3, o: OpcoesRede): THREE.Group {
  const grupo = new THREE.Group();
  const largura = o.largura ?? 1.4;
  const comprimento = de.distanceTo(ate);
  const barriga = o.barriga ?? Math.min(0.95, comprimento * 0.24);
  // As cordinhas do punho ocupam uns 18% de cada lado; o pano, o resto.
  const corda = Math.min(0.75, comprimento * 0.18);
  const dir = ate.clone().sub(de).normalize();
  const a = de.clone().addScaledVector(dir, corda);
  a.y -= corda * 0.45;
  const b = ate.clone().addScaledVector(dir, -corda);
  b.y -= corda * 0.45;
  const meio = a.clone().lerp(b, 0.5);
  // O fundo do pano (o meio da curva) fica `barriga` abaixo das amarras.
  meio.y = 2 * ((de.y + ate.y) / 2 - barriga) - (a.y + b.y) / 2;
  const linha = new THREE.QuadraticBezierCurve3(a, meio, b);
  // De um lado ao outro (no chão), perpendicular à rede.
  const lado = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

  // ----- O pano -----
  const NU = 40;
  const NV = 14;
  /** Largura do pano em u: estreito nas pontas (onde se junta no punho), aberto no meio. */
  const abre = (u: number): number => largura * (0.1 + 0.9 * Math.pow(Math.sin(Math.PI * u), 0.55));
  /** Quanto as beiradas sobem acima do fundo, em u. */
  const fundo = (u: number): number => 0.3 * Math.pow(Math.sin(Math.PI * u), 1.1);
  const ponto = (u: number, v: number, alvo: THREE.Vector3): THREE.Vector3 =>
    linha
      .getPoint(u, alvo)
      .addScaledVector(lado, (v * abre(u)) / 2)
      .setY(linha.getPoint(u, new THREE.Vector3()).y + fundo(u) * v * v);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= NU; i++)
    for (let j = 0; j <= NV; j++) {
      const u = i / NU;
      const v = (j / NV) * 2 - 1;
      ponto(u, v, p);
      pos.push(p.x, p.y, p.z);
      uv.push(u, j / NV);
    }
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const k = i * (NV + 1) + j;
      idx.push(k, k + NV + 1, k + 1, k + 1, k + NV + 1, k + NV + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const t = panos(o);
  const pano = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: t.cor,
      alphaMap: t.furos,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.95,
    }),
  );
  pano.castShadow = true;
  grupo.add(pano);

  // ----- Beiradas (o cordão que contorna o pano) -----
  const fio = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.cor).multiplyScalar(0.85), roughness: 1 });
  for (const v of [-1, 1]) {
    const pts = Array.from({ length: 25 }, (_, i) => ponto(0.02 + (i / 24) * 0.96, v, new THREE.Vector3()));
    grupo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.012, 4, false), fio));
  }

  // ----- Punhos: as cordinhas saem da ponta do pano e se juntam na amarra -----
  const cordinha = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.cor).multiplyScalar(0.7), roughness: 1 });
  const cilindro = new THREE.CylinderGeometry(0.006, 0.006, 1, 3, 1, true);
  for (const [amarra, u] of [
    [de, 0.03],
    [ate, 0.97],
  ] as const) {
    for (let j = 0; j <= 8; j++) {
      const inicio = ponto(u, (j / 8) * 2 - 1, new THREE.Vector3());
      const c = new THREE.Mesh(cilindro, cordinha);
      c.position.copy(inicio).lerp(amarra, 0.5);
      c.scale.y = inicio.distanceTo(amarra);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), amarra.clone().sub(inicio).normalize());
      grupo.add(c);
    }
    // O nó da amarra.
    const no = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), cordinha);
    no.position.copy(amarra);
    grupo.add(no);
  }

  // Ninguém fica de pé numa rede; deitar, sim (a cabeça perto de "de", no fundo do pano).
  grupo.userData.semPiso = true;
  const cabeca = linha.getPoint(0.3);
  return marcarDescanso(grupo, 'deitar', 'na rede', [cabeca.x, cabeca.y + 0.04, cabeca.z], [ate.x - de.x, 0, ate.z - de.z]);
}
