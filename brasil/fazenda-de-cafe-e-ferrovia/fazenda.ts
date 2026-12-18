/**
 * Uma fazenda de café do século 19, modelada em código sobre uma "maquete"
 * redonda. Não é uma fazenda real: junta o que era comum nas fazendas do Vale
 * do Paraíba e do Oeste Paulista. Casa-grande de frente para o terreiro, senzala
 * ao lado, tulha e engenho de pilões movido por roda d’água, cafezal em
 * fileiras, mata ao fundo e, na frente, a estrada de ferro com a estação.
 * Duas épocas: até 1888, com trabalho escravo; depois, com colonos imigrantes.
 * Tudo fora de escala.
 */
import * as THREE from 'three';
import { parte } from './partes';
import { acima, balaio, boi, boneco, cachorro, cavalo, galinha, mula, rodo, vara, type Bicho, type Boneco } from './gente';

export interface PecaPronta {
  id: string;
  objeto: THREE.Object3D;
  ancora: THREE.Vector3;
}

export interface Fazenda {
  comum: THREE.Group;
  escravidao: THREE.Group;
  colonos: THREE.Group;
  pecas: PecaPronta[];
  animar(dt: number, t: number, mover: boolean): void;
}

// Números "aleatórios" sempre iguais, para a fazenda não mudar a cada visita.
function sorteio(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RAIO = 20;
const material = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, flatShading: true, ...extra });
const corDe = (id: string): string => parte(id).cor;
const TELHA = '#a9583a';
const MADEIRA = '#6b4a30';
const PEDRA = '#9a9184';

/** Linha do meio do riacho (x em função de z). */
export const riachoX = (z: number): number => 11.7 + 0.5 * Math.sin(z * 0.35);
/** A linha do trem corre reta na frente da maquete. */
export const TRILHO_Z = 14.5;

function bloco(l: number, a: number, p: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), m);
  me.position.set(x, y + a / 2, z);
  return me;
}

/** Telhado de quatro águas: base 2a × 2b (x por z), cumeeira ao longo de x. */
function telhado(a: number, b: number, h: number, m: THREE.Material): THREE.Mesh {
  const r = Math.max(a - b, 0.01);
  const fe = [-a, 0, b], fd = [a, 0, b], te = [-a, 0, -b], td = [a, 0, -b], re = [-r, h, 0], rd = [r, h, 0];
  const tris = [fe, fd, rd, fe, rd, re, td, te, re, td, re, rd, fd, td, rd, te, fe, re];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}

/** Faixa no chão a partir de uma linha do meio (x, z), cortada na borda da maquete. */
function faixa(pontos: THREE.Vector2[], largura: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const dentro = (p: THREE.Vector2): THREE.Vector2 => (p.length() > RAIO - 0.02 ? p.clone().setLength(RAIO - 0.02) : p);
  pontos.forEach((p, i) => {
    const prox = pontos[Math.min(i + 1, pontos.length - 1)];
    const ant = pontos[Math.max(i - 1, 0)];
    const dir = prox.clone().sub(ant).normalize();
    const lado = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(largura / 2);
    const a = dentro(p.clone().add(lado));
    const b = dentro(p.clone().sub(lado));
    pos.push(a.x, y, a.y, b.x, y, b.y);
    if (i < pontos.length - 1) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function por<T extends THREE.Object3D>(o: T, x: number, z: number, vira = 0, y = 0): T {
  o.position.set(x, y, z);
  o.rotation.y = vira;
  return o;
}

// Direções (rotação em y) para quem olha para +x por padrão.
const PARA_FRENTE = -Math.PI / 2; // +z, para a câmera
const PARA_TRAS = Math.PI / 2; // -z
const PARA_ESQUERDA = Math.PI; // -x

// ---------- Chão, riacho e estrada ----------

function chao(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO * 0.97, 1.2, 96), material('#7b5a3c'));
  base.position.y = -0.63;
  const grama = new THREE.Mesh(new THREE.CircleGeometry(RAIO, 96), material('#8fa35e'));
  grama.rotation.x = -Math.PI / 2;
  grama.position.y = 0.001;
  g.add(base, grama);
  return g;
}

function riacho(): THREE.Mesh {
  const linha: THREE.Vector2[] = [];
  for (let z = -RAIO - 2; z <= RAIO + 2; z += 0.5) linha.push(new THREE.Vector2(riachoX(z), z));
  const m = new THREE.Mesh(faixa(linha, 1.8, 0.03), material('#5b8fb0', { roughness: 0.25, flatShading: false, side: THREE.DoubleSide }));
  // Na água se entra (primeira-pessoa.ts): ela não é piso, os pés vão até o fundo.
  m.userData.semPiso = true;
  return m;
}

/** Estrada de terra do terreiro até a estação. */
function estrada(): THREE.Mesh {
  const linha: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    linha.push(new THREE.Vector2(1.5 + 1.5 * t + 0.8 * Math.sin(t * Math.PI), 4.4 + 6.2 * t));
  }
  return new THREE.Mesh(faixa(linha, 1.6, 0.02), material('#c4a57c', { side: THREE.DoubleSide }));
}

// ---------- Construções ----------

function casaGrande(): THREE.Group {
  const g = new THREE.Group();
  const parede = material(corDe('casa-grande'));
  const janela = material('#2f5a4a');
  const pedra = material(PEDRA);
  g.add(bloco(9.3, 0.6, 4.8, pedra));
  g.add(bloco(9, 4.4, 4.5, parede, 0, 0.6));
  // Cunhais (as colunas dos cantos) e a faixa entre os dois andares.
  const cunhal = material('#c9b48a');
  for (const x of [-4.4, 4.4]) for (const z of [-2.15, 2.15]) g.add(bloco(0.3, 4.4, 0.3, cunhal, x, 0.6, z));
  g.add(bloco(9.1, 0.15, 4.6, cunhal, 0, 2.75));
  // Janelas: duas fileiras na frente, a porta no meio e a escada.
  for (const x of [-3.5, -2.3, -1.1, 1.1, 2.3, 3.5]) {
    g.add(bloco(0.62, 1.1, 0.08, janela, x, 1.15, 2.25));
    g.add(bloco(0.62, 1.15, 0.08, janela, x, 3.25, 2.25));
  }
  g.add(bloco(0.62, 1.15, 0.08, janela, 0, 3.25, 2.25));
  g.add(bloco(1.0, 1.7, 0.08, material('#4a3222'), 0, 0.6, 2.25));
  g.add(bloco(2.2, 0.3, 0.6, pedra, 0, 0, 2.7), bloco(1.6, 0.3, 0.4, pedra, 0, 0.3, 2.6));
  for (const x of [-4.5, 4.5]) for (const z of [-0.8, 0.8]) g.add(bloco(0.08, 1.1, 0.62, janela, x, 3.25, z));
  const t = telhado(5.0, 2.75, 2.1, material(TELHA));
  t.position.y = 5.0;
  g.add(t);
  return g;
}

function senzala(): THREE.Group {
  // Construída com o comprimento em x e a frente em +z; depois gira para o terreiro.
  const g = new THREE.Group();
  g.add(bloco(9, 2.2, 2.6, material(corDe('senzala'))));
  const porta = material('#3a2a1c');
  for (let i = 0; i < 6; i++) {
    const x = -3.75 + i * 1.5;
    g.add(bloco(0.55, 1.35, 0.08, porta, x, 0, 1.3));
    g.add(bloco(0.3, 0.25, 0.08, porta, x + 0.55, 1.6, 1.3)); // janelinha alta
  }
  const t = telhado(4.85, 1.7, 1.1, material(TELHA));
  t.position.y = 2.2;
  g.add(t);
  return g;
}

function tulha(): THREE.Group {
  const g = new THREE.Group();
  g.add(bloco(3.5, 0.9, 3.5, material(PEDRA)));
  g.add(bloco(3.2, 3.4, 3.2, material(corDe('tulha')), 0, 0.9));
  const escuro = material('#3a2a1c');
  g.add(bloco(0.9, 1.4, 0.08, escuro, 0, 0.9, 1.6));
  for (const x of [-0.9, 0.9]) g.add(bloco(0.35, 0.3, 0.08, escuro, x, 3.6, 1.6));
  // Rampa até a porta, por onde entram os sacos.
  const rampa = bloco(1.0, 0.12, 1.6, material(MADEIRA), 0, 0.4, 2.3);
  rampa.rotation.x = -0.5;
  g.add(rampa);
  const t = telhado(1.95, 1.95, 1.4, material(TELHA));
  t.position.y = 4.3;
  g.add(t);
  return g;
}

/** Engenho de pilões: rancho aberto com o eixo, os pilões e o cocho; a roda d’água fica no riacho. */
function engenho(): { grupo: THREE.Group; roda: THREE.Group; piloes: THREE.Mesh[] } {
  const g = new THREE.Group();
  const madeira = material(corDe('engenho'));
  for (const x of [-1.7, 1.7]) for (const z of [-1.4, 1.4]) g.add(bloco(0.2, 2.6, 0.2, madeira, x, 0, z));
  const t = telhado(2.1, 1.8, 1.0, material(TELHA));
  t.position.y = 2.6;
  g.add(t);
  g.add(bloco(2.8, 0.55, 0.7, material('#5a3e28'))); // cocho, onde fica o café
  // Eixo que vai do rancho até a roda.
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 8), material(MADEIRA));
  eixo.rotation.z = Math.PI / 2;
  eixo.position.set(0.9, 1.3, 0);
  g.add(eixo);
  const piloes: THREE.Mesh[] = [];
  for (const x of [-0.9, -0.3, 0.3, 0.9]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.2), madeira);
    p.position.set(x, 1.3, 0.25);
    piloes.push(p);
    g.add(p);
  }
  // Roda d’água no plano y-z, girando em torno do eixo x.
  const roda = new THREE.Group();
  roda.position.set(3.25, 1.25, 0);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.07, 6, 24), madeira);
  aro.rotation.y = Math.PI / 2;
  roda.add(aro);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const raio = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), madeira);
    raio.position.set(0, Math.sin(a) * 0.65, Math.cos(a) * 0.65);
    raio.rotation.x = -a + Math.PI / 2;
    const pa = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.06), madeira);
    pa.position.set(0, Math.sin(a) * 1.35, Math.cos(a) * 1.35);
    pa.rotation.x = -a + Math.PI / 2;
    roda.add(raio, pa);
  }
  g.add(roda);
  return { grupo: g, roda, piloes };
}

function colonia(): THREE.Group {
  const g = new THREE.Group();
  const parede = material(corDe('colonia'));
  const telha = material(TELHA);
  const escuro = material('#3a2a1c');
  const horta = material('#5f8a3a');
  const terra = material('#8a6440');
  for (const x of [-14, -10.6, -7.2]) {
    const casa = new THREE.Group();
    casa.add(bloco(2.8, 1.9, 2.2, parede));
    casa.add(bloco(0.55, 1.2, 0.06, escuro, -0.5, 0, 1.1));
    casa.add(bloco(0.45, 0.45, 0.06, escuro, 0.6, 0.8, 1.1));
    const t = telhado(1.65, 1.35, 0.8, telha);
    t.position.y = 1.9;
    casa.add(t);
    // Horta no quintal, na frente da casa.
    casa.add(bloco(2.2, 0.08, 1.0, terra, 0, 0, 2.2));
    for (const dx of [-0.7, 0, 0.7]) casa.add(bloco(0.35, 0.3, 0.8, horta, dx, 0.05, 2.2));
    g.add(por(casa, x, 8.3));
  }
  return g;
}

function estacao(): THREE.Group {
  const g = new THREE.Group();
  const parede = material(corDe('estacao'));
  const escuro = material('#3a2a1c');
  g.add(bloco(4.6, 2.4, 2.0, parede, 0, 0.4, 0));
  g.add(bloco(7, 0.4, 1.5, material(PEDRA), 0, 0, 1.55)); // plataforma
  g.add(bloco(4.8, 0.4, 2.2, material(PEDRA)));
  for (const x of [-1.5, 0, 1.5]) {
    g.add(bloco(0.6, 1.4, 0.06, escuro, x, 0.4, 1.0));
    g.add(bloco(0.6, 1.4, 0.06, escuro, x, 0.4, -1.0));
  }
  const t = telhado(3.2, 1.9, 1.0, material('#7a3a2a'));
  t.position.set(0, 2.8, 0.45);
  g.add(t);
  // Placa com o nome (uma tábua clara) e o sino.
  g.add(bloco(1.6, 0.35, 0.06, material('#efe6d2'), 0, 2.2, 1.04));
  return g;
}

function ferrovia(): THREE.Group {
  const g = new THREE.Group();
  const meio = Math.sqrt(RAIO * RAIO - (TRILHO_Z + 1) ** 2) - 0.2;
  // Muitos pontos ao longo da corda, para o corte na borda não entortar a faixa.
  const linha = Array.from({ length: 41 }, (_, i) => new THREE.Vector2(-meio - 0.6 + ((meio + 0.6) * 2 * i) / 40, TRILHO_Z));
  const lastro = new THREE.Mesh(faixa(linha, 2.2, 0.03), material('#9a9184', { side: THREE.DoubleSide }));
  g.add(lastro);
  const n = Math.floor((meio * 2) / 0.6);
  const dormentes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.09, 1.7), material('#5a4632'), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    m.makeTranslation(-meio + 0.3 + i * 0.6, 0.08, TRILHO_Z);
    dormentes.setMatrixAt(i, m);
  }
  g.add(dormentes);
  const ferro = material('#55595e', { roughness: 0.4, metalness: 0.5 });
  for (const dz of [-0.55, 0.55]) g.add(bloco(meio * 2, 0.1, 0.08, ferro, 0, 0.12, TRILHO_Z + dz));
  // Pontilhão sobre o riacho.
  const x = riachoX(TRILHO_Z);
  for (const dz of [-0.85, 0.85]) g.add(bloco(2.6, 0.3, 0.2, material(MADEIRA), x, -0.05, TRILHO_Z + dz));
  return g;
}

/** Locomotiva a vapor (virada para +x), tênder com lenha e dois vagões. Devolve onde sai a fumaça. */
function trem(): { grupo: THREE.Group; chamine: THREE.Vector3 } {
  const g = new THREE.Group();
  const preto = material(corDe('trem'), { roughness: 0.6 });
  const vermelho = material('#8a2f24');
  const metal = material('#9aa0a6', { roughness: 0.4, metalness: 0.5 });
  const y0 = 0.2;
  // Locomotiva: chassi, caldeira, cabine, chaminé em balão (de queimar lenha) e rodas.
  g.add(bloco(4.0, 0.3, 1.3, preto, 7.0, y0 + 0.35));
  const caldeira = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 16), preto);
  caldeira.rotation.z = Math.PI / 2;
  caldeira.position.set(7.6, y0 + 1.15, 0);
  g.add(caldeira);
  g.add(bloco(0.12, 1.05, 1.05, metal, 8.93, y0 + 0.62));
  g.add(bloco(1.1, 1.6, 1.4, vermelho, 5.75, y0 + 0.65));
  g.add(bloco(1.4, 0.1, 1.6, preto, 5.75, y0 + 2.25));
  const chamine = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.14, 0.75, 12), preto);
  chamine.position.set(8.4, y0 + 2.0, 0);
  g.add(chamine, bloco(0.3, 0.3, 0.3, metal, 7.6, y0 + 1.6), bloco(0.25, 0.25, 0.25, material('#f2d27a', { emissive: '#6a5520' }), 9.0, y0 + 1.45));
  const limpaTrilhos = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.6, 4), metal);
  limpaTrilhos.rotation.set(0, Math.PI / 4, -Math.PI / 2);
  limpaTrilhos.scale.set(1, 1, 0.6);
  limpaTrilhos.position.set(9.25, y0 + 0.25, 0);
  g.add(limpaTrilhos);
  const roda = (x: number, r: number): void => {
    for (const z of [-0.58, 0.58]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.1, 16), vermelho);
      w.rotation.x = Math.PI / 2;
      w.position.set(x, y0 + r - 0.08, z);
      g.add(w);
    }
  };
  [6.3, 7.2, 8.1].forEach((x) => roda(x, 0.42));
  // Tênder: lenha e água.
  g.add(bloco(1.8, 0.9, 1.3, preto, 4.3, y0 + 0.35));
  const lenha = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6), material('#7a5636'), 12);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) {
    m.compose(new THREE.Vector3(3.7 + (i % 6) * 0.22, y0 + 1.35 + Math.floor(i / 6) * 0.17, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1));
    lenha.setMatrixAt(i, m);
  }
  g.add(lenha);
  [3.8, 4.8].forEach((x) => roda(x, 0.28));
  // Vagão fechado e vagão aberto com sacas de café.
  const madeira = material('#7a4a32');
  g.add(bloco(2.6, 1.4, 1.4, madeira, 1.8, y0 + 0.4), bloco(2.8, 0.1, 1.6, preto, 1.8, y0 + 1.8));
  g.add(bloco(2.6, 0.55, 1.4, madeira, -1.1, y0 + 0.4));
  const saca = material('#d8c8a0');
  for (let i = 0; i < 6; i++) g.add(bloco(0.7, 0.35, 0.5, saca, -1.95 + (i % 3) * 0.85, y0 + 0.95, i < 3 ? -0.3 : 0.3));
  [0.9, 2.7, -2.0, -0.2].forEach((x) => roda(x, 0.28));
  for (const x of [0.3, 3.2]) g.add(bloco(0.4, 0.1, 0.12, preto, x, y0 + 0.45));
  g.position.z = TRILHO_Z;
  return { grupo: g, chamine: new THREE.Vector3(8.4, y0 + 2.4, TRILHO_Z) };
}

// ---------- Terreiro, cafezal e mata ----------

/** Textura do café espalhado: fundo marrom com grãos mais escuros e alguns vermelhos. */
function texturaCafe(r: () => number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6b3d27';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = r();
    ctx.fillStyle = v < 0.5 ? '#4a2818' : v < 0.8 ? '#7d4a2e' : '#8e2e22';
    ctx.beginPath();
    ctx.arc(r() * 256, r() * 256, 1.5 + r() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function terreiro(r: () => number): THREE.Group {
  const g = new THREE.Group();
  g.add(bloco(11, 0.14, 8.2, material(corDe('terreiro'))));
  const mureta = material(PEDRA);
  g.add(bloco(11.3, 0.3, 0.15, mureta, 0, 0, -4.1), bloco(11.3, 0.3, 0.15, mureta, 0, 0, 4.1));
  g.add(bloco(0.15, 0.3, 8.2, mureta, -5.6, 0, 0), bloco(0.15, 0.3, 8.2, mureta, 5.6, 0, 0));
  const tex = texturaCafe(r);
  const cafe = material('#ffffff', { map: tex });
  for (const [x, z, l, p] of [
    [-2.6, -1.5, 4.4, 3.2],
    [2.6, -1.5, 4.4, 3.2],
    [-2.6, 2.3, 4.4, 2.6],
  ]) {
    const camada = new THREE.Mesh(new THREE.PlaneGeometry(l, p), cafe);
    camada.rotation.x = -Math.PI / 2;
    camada.position.set(x, 0.15, z);
    g.add(camada);
  }
  // Montes de café juntados no fim do dia.
  const monte = material('#4f2c1c');
  for (const [x, z, s] of [
    [2.0, 2.4, 1],
    [3.4, 2.0, 0.8],
    [4.2, 3.0, 0.7],
  ]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 * s, 0.6 * s, 10), monte);
    c.position.set(x, 0.14 + 0.3 * s, z);
    g.add(c);
  }
  g.position.z = 0.3;
  return g;
}

// Colunas do cafezal (as fileiras descem em direção à câmera).
const COLUNAS = Array.from({ length: 10 }, (_, k) => -17.5 + k * 1.3);
const dentroDoCafezal = (x: number, z: number): boolean => x <= -5.4 && z <= -6 && x * x + z * z < 18 * 18;

function cafezal(r: () => number): THREE.Group {
  const g = new THREE.Group();
  const pes: THREE.Vector3[] = [];
  for (const x of COLUNAS) for (let z = -18; z <= -6; z += 0.95) if (dentroDoCafezal(x, z)) pes.push(new THREE.Vector3(x + (r() - 0.5) * 0.1, 0, z));
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), material('#ffffff'), pes.length);
  const frutos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 5, 4), material('#b3262e'), pes.length * 4);
  const base = new THREE.Color(corDe('cafezal'));
  const m = new THREE.Matrix4();
  let k = 0;
  pes.forEach((p, i) => {
    const alt = 1.0 + r() * 0.35;
    m.compose(new THREE.Vector3(p.x, alt * 0.55, p.z), new THREE.Quaternion(), new THREE.Vector3(0.85, alt, 0.85));
    copa.setMatrixAt(i, m);
    copa.setColorAt(i, base.clone().offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.1));
    for (let j = 0; j < 4; j++) {
      const a = r() * Math.PI * 2;
      m.makeTranslation(p.x + Math.cos(a) * 0.42, 0.35 + r() * alt * 0.7, p.z + Math.sin(a) * 0.42);
      frutos.setMatrixAt(k++, m);
    }
  });
  g.add(copa, frutos);
  return g;
}

function mata(r: () => number): THREE.Group {
  const g = new THREE.Group();
  const lugares: THREE.Vector3[] = [];
  const pode = (x: number, z: number): boolean => {
    const d = Math.hypot(x, z);
    if (d > RAIO - 0.8) return false;
    if (Math.abs(x - riachoX(z)) < 1.5) return false;
    if (dentroDoCafezal(x, z) && d < 18.3) return false;
    if (z < -12.5 && x > -4.5) return true; // atrás da casa-grande
    if (x > 13.4 && z < -1) return true; // do outro lado do riacho, no fundo
    return d > 18.3 && z < -2;
  };
  for (let tentativa = 0; lugares.length < 95 && tentativa < 8000; tentativa++) {
    const a = r() * Math.PI * 2;
    const d = 12 + Math.sqrt(r()) * 8;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (!pode(x, z)) continue;
    if (x > -4 && x < 4 && z > -15.5) continue; // clareira das árvores derrubadas
    if (lugares.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 1.4)) continue;
    lugares.push(new THREE.Vector3(x, 0, z));
  }
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 6), material('#6b4e33'), lugares.length);
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), material('#ffffff'), lugares.length);
  const base = new THREE.Color(corDe('mata'));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  lugares.forEach((p, i) => {
    const alt = 2 + r() * 2.2;
    const larg = 0.85 + r() * 0.6;
    m.compose(new THREE.Vector3(p.x, alt / 2, p.z), q, new THREE.Vector3(1, alt, 1));
    tronco.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x, alt + larg * 0.5, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r() * 3, r())), new THREE.Vector3(larg, larg * (0.8 + r() * 0.4), larg));
    copa.setMatrixAt(i, m);
    copa.setColorAt(i, base.clone().offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.12));
  });
  g.add(tronco, copa);
  // Clareira: tocos das árvores derrubadas e terra queimada, para abrir mais cafezal.
  const queimada = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), material('#4a4038'));
  queimada.rotation.x = -Math.PI / 2;
  queimada.position.set(0.5, 0.012, -13.6);
  g.add(queimada);
  const toco = material('#7a5a3a');
  for (const [x, z] of [
    [-1, -13],
    [0.6, -12.6],
    [1.9, -13.9],
    [-0.2, -14.6],
    [1.2, -15.2],
  ])
    g.add(bloco(0.35, 0.35, 0.35, toco, x, 0, z));
  return g;
}

// ---------- Pessoas e animais ----------

interface Gente {
  pecas: PecaPronta[];
  animar(t: number, mover: boolean): void;
}

function gente(comum: THREE.Group, escravidao: THREE.Group, colonos: THREE.Group, carro: THREE.Group): Gente {
  const pecas: PecaPronta[] = [];
  const PELE_NEGRA = ['#5a3a28', '#4a2e20', '#6b4430', '#7a5038'];
  const ALGODAO = '#e8e0cf';
  const PALHA = '#d8c27a';
  const sobre = (b: Boneco): THREE.Vector3 => acima(b).add(b.grupo.position);

  // ----- Nas duas épocas -----
  const fazendeiro = boneco({ sapato: '#1d1714', pele: '#e0b48e', camisa: '#2a2a38', calca: '#3a3a40', mangas: true, chapeu: '#2a2420' });
  fazendeiro.bracoD.rotation.x = -0.3;
  const bengala = vara(0.95, '#3a2a1a');
  fazendeiro.maoD.add(bengala);
  comum.add(por(fazendeiro.grupo, 1.9, -4.2, PARA_FRENTE));
  pecas.push({ id: 'fazendeiro', objeto: fazendeiro.grupo, ancora: acima(fazendeiro) });

  const carreiro = boneco({ pele: PELE_NEGRA[3], camisa: ALGODAO, calca: '#8a7a60', chapeu: PALHA });
  carreiro.bracoD.rotation.x = -1.1;
  const ferrao = vara(2.2, '#7a5a3a');
  ferrao.rotation.x = 0.2;
  carreiro.maoD.add(ferrao);
  comum.add(por(carreiro.grupo, 0.4, 8.9, PARA_FRENTE + 0.3));
  pecas.push({ id: 'carreiro', objeto: carreiro.grupo, ancora: acima(carreiro) });

  const maquinista = boneco({ sapato: '#2a2420', pele: '#d8a882', camisa: '#3d5a7a', calca: '#2a3442', mangas: true, bone: '#2d3a4a' });
  maquinista.bracoE.rotation.z = -0.5;
  comum.add(por(maquinista.grupo, 6.6, 13.2, PARA_FRENTE, 0.4));
  pecas.push({ id: 'maquinista', objeto: maquinista.grupo, ancora: acima(maquinista) });

  // ----- Até 1888 -----
  const colheita = new THREE.Group();
  const colhedores = [
    boneco({ pele: PELE_NEGRA[0], camisa: ALGODAO, calca: '#cfc3a8' }),
    boneco({ pele: PELE_NEGRA[1], camisa: ALGODAO, saia: '#d8ccb0', lenco: '#c9b98e' }),
    boneco({ pele: PELE_NEGRA[2], camisa: '#cfc3a8', calca: '#a89878' }),
  ];
  colhedores[0].bracoD.rotation.set(-2.2, 0, 0);
  colhedores[0].bracoE.rotation.set(-1.6, 0, 0);
  const b1 = balaio();
  b1.position.set(0, 1.29, 0);
  colhedores[1].corpo.add(b1);
  colhedores[1].bracoE.rotation.z = -2.7;
  colhedores[2].bracoE.rotation.set(-1.9, 0, 0);
  const b2 = balaio();
  b2.position.set(0.35, 0.12, 0.2);
  colheita.add(por(colhedores[0].grupo, -6.45, -8.6, 0), por(colhedores[1].grupo, -7.75, -10.6, PARA_FRENTE), por(colhedores[2].grupo, -9.05, -8.2, PARA_ESQUERDA), b2);
  b2.position.set(-6.3, 0.12, -7.6);
  escravidao.add(colheita);
  pecas.push({ id: 'escravizados', objeto: colheita, ancora: sobre(colhedores[1]).add(new THREE.Vector3(0, 0.3, 0)) });

  const noTerreiro = new THREE.Group();
  const rodeiros = [boneco({ pele: PELE_NEGRA[1], camisa: ALGODAO, calca: '#cfc3a8' }), boneco({ pele: PELE_NEGRA[2], camisa: '#cfc3a8', saia: '#d8ccb0', lenco: '#e0d6c0' })];
  for (const b of rodeiros) {
    const ro = rodo();
    ro.rotation.x = 0.6;
    b.maoD.add(ro);
    b.bracoD.rotation.x = -0.6;
    b.bracoE.rotation.x = -0.6;
  }
  noTerreiro.add(por(rodeiros[0].grupo, -2.6, -1.1, PARA_FRENTE, 0.14), por(rodeiros[1].grupo, 2.6, -1.4, PARA_TRAS, 0.14));
  escravidao.add(noTerreiro);
  pecas.push({ id: 'trabalho-terreiro', objeto: noTerreiro, ancora: sobre(rodeiros[0]) });

  const cozinheira = boneco({ pele: PELE_NEGRA[0], camisa: ALGODAO, saia: '#e6ddc8', lenco: corDe('cozinheira') });
  const pote = new THREE.Group();
  const barro = new THREE.MeshStandardMaterial({ color: '#a0583a', roughness: 0.8, flatShading: true });
  pote.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), barro));
  const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.1, 8), barro);
  boca.position.y = 0.15;
  pote.add(boca);
  pote.position.y = 1.33;
  cozinheira.corpo.add(pote);
  cozinheira.bracoD.rotation.z = 2.6;
  escravidao.add(por(cozinheira.grupo, -5.2, -4.4, PARA_FRENTE));
  pecas.push({ id: 'cozinheira', objeto: cozinheira.grupo, ancora: acima(cozinheira).add(new THREE.Vector3(0, 0.25, 0)) });

  const feitor = boneco({ sapato: '#3a2418', pele: '#c08a62', camisa: '#e6e0d0', calca: '#3a3028', mangas: true, chapeu: '#3a2c20' });
  feitor.bracoD.rotation.x = -0.5;
  feitor.maoD.add(vara(1.0, '#4a3020'));
  escravidao.add(por(feitor.grupo, -4.6, 2.9, -0.4, 0.14));
  pecas.push({ id: 'feitor', objeto: feitor.grupo, ancora: acima(feitor) });

  const tropeiro = boneco({ sapato: '#4a2f1e', pele: '#9a6a48', camisa: '#d8cfb8', calca: '#5a4a38', mangas: true, chapeu: '#5a4630' });
  tropeiro.bracoD.rotation.x = -0.4;
  tropeiro.maoD.add(vara(1.2));
  escravidao.add(por(tropeiro.grupo, -4.4, 12.5, 0));
  pecas.push({ id: 'tropeiro', objeto: tropeiro.grupo, ancora: acima(tropeiro) });

  // Trilha da tropa, chegando à estação.
  const trilha: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    trilha.push(new THREE.Vector2(-14 + 13 * t, 10.6 + 2 * t - 0.6 * Math.sin(t * Math.PI)));
  }
  escravidao.add(new THREE.Mesh(faixa(trilha, 1.2, 0.015), material('#bfa27c', { side: THREE.DoubleSide })));
  const tropa = new THREE.Group();
  const mulas: Bicho[] = [mula(), mula('#6a4a36'), mula('#8a6a50')];
  mulas.forEach((mu, i) => {
    mu.grupo.scale.setScalar(1.25);
    tropa.add(por(mu.grupo, -6.0 - i * 1.7, 12.2 - i * 0.3, 0.12));
  });
  escravidao.add(tropa);
  pecas.push({ id: 'mulas', objeto: tropa, ancora: new THREE.Vector3(-7.7, 2.2, 11.9) });

  // ----- Depois de 1888 -----
  const familia = new THREE.Group();
  const pai = boneco({ sapato: '#3a2a20', pele: '#e8c4a0', camisa: '#7a8fa8', calca: '#4a4a52', mangas: true, chapeu: PALHA });
  const mae = boneco({ pele: '#e8c4a0', camisa: '#e0d6c0', saia: '#8a4a3a', lenco: '#e0d0b0', mangas: true });
  const filho = boneco({ altura: 1.15, pele: '#f0cca8', camisa: '#c9a04a', calca: '#6a5a48', cabelo: '#6a4a2a' });
  pai.bracoD.rotation.set(-2.2, 0, 0);
  pai.bracoE.rotation.set(-1.6, 0, 0);
  mae.bracoE.rotation.set(-1.9, 0, 0);
  const b3 = balaio();
  b3.position.set(0, -0.15, 0.12);
  filho.maoD.add(b3);
  filho.bracoD.rotation.x = -0.3;
  familia.add(por(pai.grupo, -6.45, -8.6, 0), por(mae.grupo, -9.05, -8.2, PARA_ESQUERDA), por(filho.grupo, -7.75, -9.8, PARA_FRENTE));
  colonos.add(familia);
  pecas.push({ id: 'colonos', objeto: familia, ancora: sobre(filho).add(new THREE.Vector3(0, 0.6, 0)) });

  const administrador = boneco({ sapato: '#3a2418', pele: '#d8a882', camisa: '#cfd8dc', calca: '#5a5048', mangas: true, chapeu: '#6b5a40' });
  const caderno = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.04), new THREE.MeshStandardMaterial({ color: '#3a4a6a' }));
  caderno.position.set(0, -0.05, 0.08);
  administrador.maoE.add(caderno);
  administrador.bracoE.rotation.x = -1.1;
  colonos.add(por(administrador.grupo, 4.6, 3.0, PARA_FRENTE + 0.6, 0.14));
  pecas.push({ id: 'administrador', objeto: administrador.grupo, ancora: acima(administrador) });

  const camaradas = new THREE.Group();
  const cam = [boneco({ pele: PELE_NEGRA[3], camisa: '#b8c4a0', calca: '#6a5a48', chapeu: PALHA }), boneco({ pele: '#c8946a', camisa: '#d8b890', calca: '#4a4a52', chapeu: PALHA })];
  for (const b of cam) {
    const ro = rodo();
    ro.rotation.x = 0.6;
    b.maoD.add(ro);
    b.bracoD.rotation.x = -0.6;
    b.bracoE.rotation.x = -0.6;
  }
  camaradas.add(por(cam[0].grupo, -2.6, -1.1, PARA_FRENTE, 0.14), por(cam[1].grupo, 2.6, -1.4, PARA_TRAS, 0.14));
  colonos.add(camaradas);
  pecas.push({ id: 'camarada', objeto: camaradas, ancora: sobre(cam[0]) });

  // ----- Animais -----
  const bois = [boi(), boi('#8a6a52')];
  bois.forEach((b, i) => carro.add(por(b.grupo, 2.35, i === 0 ? -0.45 : 0.45)));
  const canga = bloco(0.15, 0.12, 1.5, material('#5a3e28'), 2.9, 1.15, 0);
  carro.add(canga);
  pecas.push({ id: 'bois', objeto: carro, ancora: new THREE.Vector3(2.4, 1.9, 0) });

  const cav = cavalo();
  comum.add(por(cav.grupo, 5.5, -4.6, PARA_FRENTE));
  pecas.push({ id: 'cavalo', objeto: cav.grupo, ancora: new THREE.Vector3(0, 2.1, 0) });

  const galinheiro = new THREE.Group();
  const galinhas: Bicho[] = ['#e8dcc0', '#8a4a2a', '#e8dcc0', '#2a2622'].map((c) => galinha(c));
  const lugaresG = [
    [-5.0, 5.3, 0.3],
    [-4.3, 6.1, 2.4],
    [-5.6, 6.4, -1.2],
    [-4.7, 6.9, 1.0],
  ];
  galinhas.forEach((ga, i) => {
    ga.grupo.scale.setScalar(1.6);
    galinheiro.add(por(ga.grupo, lugaresG[i][0], lugaresG[i][1], lugaresG[i][2]));
  });
  comum.add(galinheiro);
  pecas.push({ id: 'galinhas', objeto: galinheiro, ancora: new THREE.Vector3(-4.9, 1.2, 6.0) });

  const cao = cachorro();
  cao.grupo.scale.setScalar(2.2);
  comum.add(por(cao.grupo, 4.4, 5.6, -0.8));
  pecas.push({ id: 'cachorro', objeto: cao.grupo, ancora: new THREE.Vector3(0, 0.75, 0) });

  const quemRoda = [...rodeiros, ...cam];
  const quemColhe = [colhedores[0], colhedores[2], pai, mae];
  return {
    pecas,
    animar: (t, mover) => {
      const s = (f: number, fase = 0): number => (mover ? Math.sin(t * f + fase) : 0);
      // Rodo indo e vindo no terreiro; mãos nos galhos do café.
      quemRoda.forEach((b, i) => {
        b.bracoD.rotation.x = -0.6 + s(2, i) * 0.3;
        b.bracoE.rotation.x = -0.6 + s(2, i) * 0.3;
      });
      quemColhe.forEach((b, i) => (b.bracoD.rotation.x = -2.0 + s(3, i * 1.7) * 0.35));
      // Bichos: rabos, cabeças, galinhas ciscando.
      for (const b of [...bois, ...mulas, cav]) b.rabo.rotation.x = s(1.6, b.grupo.position.x) * 0.35;
      cav.cabeca.rotation.z = mover ? -0.25 - Math.max(0, Math.sin(t * 0.5)) * 0.5 : 0;
      mulas.forEach((mu, i) => (mu.cabeca.rotation.z = s(1.3, i) * 0.12));
      galinhas.forEach((ga, i) => (ga.cabeca.rotation.z = mover && Math.sin(t * 5 + i * 2.1) > 0.55 ? -0.9 : 0));
      cao.rabo.rotation.x = s(12) * 0.5;
    },
  };
}

/** Carro de boi (virado para +x) com sacas de café. Os bois entram depois, em gente(). */
function carroDeBoi(): THREE.Group {
  const g = new THREE.Group();
  const madeira = material('#7a5636');
  g.add(bloco(1.7, 0.12, 1.1, madeira, 0, 0.75));
  for (const z of [-0.6, 0.6]) {
    const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 14), material('#5a3e28'));
    roda.rotation.x = Math.PI / 2;
    roda.position.set(0, 0.55, z);
    g.add(roda);
    g.add(bloco(1.7, 0.4, 0.05, madeira, 0, 0.87, z * 0.92));
  }
  const cabecalho = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), madeira);
  cabecalho.rotation.z = Math.PI / 2 - 0.12;
  cabecalho.position.set(1.9, 0.95, 0);
  g.add(cabecalho);
  const saca = material('#d8c8a0');
  for (let i = 0; i < 4; i++) g.add(bloco(0.7, 0.35, 0.45, saca, i < 2 ? -0.38 : 0.38, 0.87, i % 2 ? 0.24 : -0.24));
  g.add(bloco(0.7, 0.35, 0.45, saca, 0, 1.22, 0));
  return g;
}

export function criarFazenda(): Fazenda {
  const r = sorteio(91);
  const comum = new THREE.Group();
  const escravidao = new THREE.Group();
  const colonos = new THREE.Group();
  comum.add(chao());
  const pecas: PecaPronta[] = [];
  const add = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3, onde = comum): void => {
    onde.add(objeto);
    pecas.push({ id, objeto, ancora });
  };

  comum.add(riacho(), estrada());
  add('casa-grande', por(casaGrande(), 0, -7.6), new THREE.Vector3(0, 7.6, 0));
  add('terreiro', terreiro(r), new THREE.Vector3(-1.2, 0.6, 1.0));
  add('senzala', por(senzala(), -9.6, 0.6, Math.PI / 2), new THREE.Vector3(0, 3.6, 0));
  add('tulha', por(tulha(), 8.0, -4.6, -0.15), new THREE.Vector3(0, 6.0, 0));
  const eng = engenho();
  add('engenho', por(eng.grupo, 8.4, 2.2), new THREE.Vector3(0, 3.9, 0));
  add('cafezal', cafezal(r), new THREE.Vector3(-12.3, 2.2, -12));
  add('mata', mata(r), new THREE.Vector3(6, 5, -15.5));
  add('colonia', colonia(), new THREE.Vector3(-10.6, 3.3, 8.3), colonos);
  add('estacao', por(estacao(), 3.8, 11.5), new THREE.Vector3(2.0, 4.3, 0));
  add('ferrovia', ferrovia(), new THREE.Vector3(-9.5, 0.7, TRILHO_Z));
  const t = trem();
  add('trem', t.grupo, new THREE.Vector3(7.2, 3.2, 0));

  const carro = por(carroDeBoi(), 2.65, 6.2, PARA_FRENTE + 0.25);
  comum.add(carro);
  const g = gente(comum, escravidao, colonos, carro);
  pecas.push(...g.pecas);

  // Fumaça da locomotiva: bolinhas que sobem e somem (não são clicáveis).
  const fumaca = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshStandardMaterial({ color: '#e4e2de', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false }));
    comum.add(m);
    return m;
  });

  return {
    comum,
    escravidao,
    colonos,
    pecas,
    animar: (_dt, tempo, mover) => {
      g.animar(tempo, mover);
      eng.roda.rotation.x = mover ? -tempo * 0.8 : 0;
      eng.piloes.forEach((p, i) => {
        const fase = (tempo * 0.8 * 2 + i * 0.5) % 2;
        p.position.y = 1.3 + (mover && fase < 1 ? Math.sin(fase * Math.PI) * 0.35 : 0);
      });
      fumaca.forEach((f, i) => {
        const fase = ((mover ? tempo * 0.22 : 0) + i / fumaca.length) % 1;
        f.position.set(t.chamine.x - fase * 1.6, t.chamine.y + fase * 2.6, t.chamine.z - fase * 0.6);
        f.scale.setScalar(0.5 + fase * 1.6);
        (f.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - fase);
      });
    },
  };
}
