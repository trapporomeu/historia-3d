/**
 * A casa coletiva yanomami (yano, ou xapono) por dentro, em tamanho real
 * (1 unidade = 1 metro), para andar em primeira pessoa. Fica longe da maquete e
 * só aparece quando se entra pela passagem do lado do rio.
 *
 * Conferido em: Bruce Albert (casa de forma cônica ou de tronco de cone);
 * Wikipedia, "Shabono" (de uns 15 a mais de 60 m de diâmetro, 5 a 6 m de
 * altura por dentro; cada família faz o seu pedaço do telhado, separado por
 * esteios; a metade de dentro é um corredor comum; cada família tem o seu
 * fogo, aceso a noite toda, com as redes em volta); Instituto Socioambiental
 * (ao casar, a mulher pendura a rede perto da do marido e faz um fogo novo).
 */
import * as THREE from 'three';
import { marcarDescanso } from './descanso';
import type { Interior, PecaPronta } from './casa-xinguana';
import { arco, boneco, cachorro, type Boneco } from './gente';
import { parte } from './partes';
import { OLHOS } from './primeira-pessoa';

// Longe da maquete e da casa do Xingu (que fica em x = 600).
const OX = -600;
const OZ = 0;

const R_PATIO = 11; // beirada de dentro do telhado
const R_CUME = 14; // a parte mais alta do telhado
const R_FORA = 20; // a parede baixa de fora
const H_PATIO = 3.6;
const H_CUME = 6;
const H_FORA = 1.4;
const FAMILIAS = 12;
const PASSAGEM = 1.0; // meia largura da passagem (m)
const FOLGA = 0.3;

/** Altura do telhado no raio r. */
const teto = (r: number): number =>
  r < R_CUME ? H_PATIO + ((r - R_PATIO) / (R_CUME - R_PATIO)) * (H_CUME - H_PATIO) : H_CUME - ((r - R_CUME) / (R_FORA - R_CUME)) * (H_CUME - H_FORA);
/** Até onde se anda em pé (o telhado acima de uns 1,9 m). */
const R_EM_PE = R_CUME + ((H_CUME - 1.9) / (H_CUME - H_FORA)) * (R_FORA - R_CUME) - FOLGA;

/** Ponto no chão (local) na direção θ (0 = +z, π = a passagem, do lado do rio) e raio r. */
const em = (teta: number, r: number): THREE.Vector2 => new THREE.Vector2(Math.sin(teta) * r, Math.cos(teta) * r);
/** Rumo da família k (o meio do pedaço dela). As divisas ficam em π + k·30°. */
const rumo = (k: number): number => Math.PI + ((k + 0.5) / FAMILIAS) * Math.PI * 2;
/** Distância (em ângulo) até a passagem. */
const daPassagem = (teta: number): number => Math.abs(Math.atan2(Math.sin(teta - Math.PI), Math.cos(teta - Math.PI)));

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, flatShading: true, ...extra });

function textura(l: number, a: number, semente: number, desenhar: (c: CanvasRenderingContext2D, r: () => number) => void): THREE.CanvasTexture {
  let s = semente;
  const r = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const canvas = document.createElement('canvas');
  canvas.width = l;
  canvas.height = a;
  desenhar(canvas.getContext('2d')!, r);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Folhas de palmeira vistas por baixo: tiras compridas, umas mais secas que outras. */
const FOLHAS = textura(256, 256, 77, (c, r) => {
  c.fillStyle = '#7d6a3e';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const v = r();
    c.strokeStyle = v < 0.3 ? 'rgba(60,48,24,0.5)' : v < 0.7 ? 'rgba(160,138,82,0.55)' : 'rgba(120,128,70,0.45)';
    c.lineWidth = 2 + r() * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 10, y + 30 + r() * 40);
    c.stroke();
  }
  for (let j = 0; j < 4; j++) {
    const g = c.createLinearGradient(0, j * 64, 0, j * 64 + 12);
    g.addColorStop(0, 'rgba(35,26,12,0.55)');
    g.addColorStop(1, 'rgba(35,26,12,0)');
    c.fillStyle = g;
    c.fillRect(0, j * 64, 256, 12);
  }
});
FOLHAS.repeat.set(40, 3);

const TERRA = textura(256, 256, 31, (c, r) => {
  c.fillStyle = '#a07a52';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    c.fillStyle = r() < 0.5 ? 'rgba(70,48,28,0.22)' : 'rgba(196,160,112,0.22)';
    c.beginPath();
    c.arc(r() * 256, r() * 256, 1 + r() * 4, 0, Math.PI * 2);
    c.fill();
  }
});
TERRA.repeat.set(10, 10);

/** Rede entre dois pontos, com a barriga caída. */
function rede(de: THREE.Vector3, ate: THREE.Vector3, m: THREE.Material, barriga = 0.65): THREE.Mesh {
  const meio = de.clone().lerp(ate, 0.5);
  meio.y -= barriga;
  const curva = new THREE.QuadraticBezierCurve3(de, meio, ate);
  const r = new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.16, 7, false), m);
  const cabeca = curva.getPoint(0.3);
  return marcarDescanso(r, 'deitar', 'na rede', [cabeca.x, cabeca.y + 0.02, cabeca.z], [ate.x - de.x, 0, ate.z - de.z]);
}

/** Arco de toro deitado no raio r, na altura y, sem o pedaço da passagem. */
function aro(r: number, y: number, grossura: number, m: THREE.Material): THREE.Mesh {
  const g = Math.asin(Math.min(1, (PASSAGEM + 0.1) / r));
  // No toro deitado, o ângulo t sai de +x e cresce para +z; a passagem (θ = π, -z) é t = -π/2.
  const geo = new THREE.TorusGeometry(r, grossura, 5, 96, Math.PI * 2 - 2 * g);
  geo.rotateZ(-Math.PI / 2 + g);
  const me = new THREE.Mesh(geo, m);
  me.rotation.x = Math.PI / 2;
  me.position.y = y;
  return me;
}

export function criarCasaYanomami(): Interior {
  const grupo = new THREE.Group();
  grupo.position.set(OX, 0, OZ);
  const pecas: PecaPronta[] = [];
  const paredes: THREE.Object3D[] = [];
  const peca = (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3): void => {
    if (!parte(id)) throw new Error(`Parte sem ficha: ${id}`);
    pecas.push({ id, objeto, ancora });
  };
  const GAP = (r: number): number => Math.asin(Math.min(1, PASSAGEM / r));

  // ---------- Chão: o pátio e a terra batida embaixo do telhado ----------
  const chao = new THREE.Mesh(new THREE.CircleGeometry(R_FORA + 0.5, 96), mat('#ffffff', { map: TERRA, flatShading: false }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = 0.003;
  grupo.add(chao);
  const fora = new THREE.Mesh(new THREE.CircleGeometry(160, 48), mat('#7f9a56'));
  fora.rotation.x = -Math.PI / 2;
  fora.position.y = -0.02;
  grupo.add(fora);
  const patio = new THREE.Group();
  grupo.add(patio);
  peca('yano-patio', patio, new THREE.Vector3(0, 1.6, 0));

  // ---------- Telhado de folhas: sobe da beirada do pátio até a cumeeira e desce até a parede de fora ----------
  const estrutura = new THREE.Group();
  grupo.add(estrutura);
  const matFolhas = mat('#ffffff', { map: FOLHAS, side: THREE.DoubleSide, flatShading: false });
  const perfil = [new THREE.Vector2(R_PATIO - 0.4, H_PATIO - 0.25), new THREE.Vector2(R_PATIO, H_PATIO)];
  for (let i = 1; i <= 6; i++) {
    const r = R_PATIO + ((R_CUME - R_PATIO) * i) / 6;
    perfil.push(new THREE.Vector2(r, teto(r)));
  }
  for (let i = 1; i <= 8; i++) {
    const r = R_CUME + ((R_FORA - R_CUME) * i) / 8;
    perfil.push(new THREE.Vector2(r, teto(r)));
  }
  // O vão da passagem é mais largo lá fora (onde o telhado é baixo) e estreito no pátio.
  const gTelhado = GAP(R_FORA - 1);
  const telhado = new THREE.Mesh(new THREE.LatheGeometry(perfil, 120, Math.PI + gTelhado, Math.PI * 2 - 2 * gTelhado), matFolhas);
  grupo.add(telhado);
  paredes.push(telhado);
  // A parede baixa de fora, de varas e folhas.
  const parede = new THREE.Mesh(
    new THREE.CylinderGeometry(R_FORA, R_FORA, H_FORA, 120, 1, true, Math.PI + GAP(R_FORA), Math.PI * 2 - 2 * GAP(R_FORA)),
    mat('#6b5a38', { map: FOLHAS, side: THREE.DoubleSide, flatShading: false }),
  );
  parede.position.y = H_FORA / 2;
  grupo.add(parede);
  paredes.push(parede);

  // Esteios: nas divisas entre as famílias (beirada, cumeeira e fundo) e no meio de cada pedaço.
  const matEsteio = mat('#5e4430');
  const esteios: { x: number; z: number; r: number }[] = [];
  const esteio = (teta: number, r: number, alt: number, grosso: number): void => {
    if (daPassagem(teta) * r < PASSAGEM + 0.15) return;
    const p = em(teta, r);
    const e = new THREE.Mesh(new THREE.CylinderGeometry(grosso * 0.8, grosso, alt, 7), matEsteio);
    e.position.set(p.x, alt / 2, p.y);
    estrutura.add(e);
    esteios.push({ x: p.x, z: p.y, r: grosso + FOLGA });
  };
  for (let k = 0; k < FAMILIAS * 2; k++) {
    const teta = Math.PI + (k / (FAMILIAS * 2)) * Math.PI * 2;
    const divisa = k % 2 === 0;
    esteio(teta, R_PATIO + 0.1, teto(R_PATIO + 0.1), 0.09);
    if (divisa) esteio(teta, R_CUME, H_CUME, 0.13);
    esteio(teta, R_FORA - 0.4, teto(R_FORA - 0.4), 0.07);
  }
  // Varas do telhado: caibros (da beirada ao fundo) e ripas em roda.
  const matVara = mat('#6e5232');
  for (let k = 0; k < FAMILIAS * 4; k++) {
    const teta = Math.PI + ((k + 0.5) / (FAMILIAS * 4)) * Math.PI * 2;
    if (daPassagem(teta) * R_FORA < PASSAGEM + 0.2) continue;
    const pts = [R_PATIO - 0.3, R_PATIO, R_CUME, R_FORA].map((r) => {
      const p = em(teta, r * 0.995);
      return new THREE.Vector3(p.x, teto(Math.max(R_PATIO, r)) - 0.08 - (r < R_PATIO ? 0.2 : 0), p.y);
    });
    estrutura.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 12, 0.035, 4, false), matVara));
  }
  for (const r of [R_PATIO + 0.1, 12.5, R_CUME, 15.5, 17, 18.5, 19.6]) estrutura.add(aro(r, teto(r) - 0.1, r === R_CUME ? 0.09 : 0.035, matVara));
  peca('yano-telhado', estrutura, new THREE.Vector3(0, H_CUME - 0.4, -R_CUME + 0.5));

  // ---------- As famílias: o fogo de cada uma, com as redes em volta ----------
  const fogos = new THREE.Group();
  const redes = new THREE.Group();
  grupo.add(fogos, redes);
  const matLenha = mat('#4a3524');
  const matBrasa = mat('#ffb347', { emissive: '#ff7a1a', emissiveIntensity: 1.1 });
  const matPedra = mat('#6f6a62');
  const chamas: THREE.Mesh[] = [];
  const luzes: THREE.PointLight[] = [];
  const rodas: { x: number; z: number; r: number }[] = [...esteios];
  const segmentos: { a: THREE.Vector2; b: THREE.Vector2 }[] = [];
  const coresRede = ['#ede4cf', '#d9c7a2', '#a88a5a', '#e6dcc4'].map((c) => mat(c, { side: THREE.DoubleSide }));
  const matPostinho = mat('#6b4e33');
  /** Ponto de uma família: rumo da família + desvio de lado (m) e raio. */
  const naFamilia = (k: number, lado: number, r: number): THREE.Vector2 => {
    const t = rumo(k);
    const p = em(t, r);
    // Lado = andar na tangente (perpendicular ao raio).
    return new THREE.Vector2(p.x + Math.cos(t) * lado, p.y - Math.sin(t) * lado);
  };
  const postinho = (p: THREE.Vector2, alt: number): void => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, alt, 6), matPostinho);
    m.position.set(p.x, alt / 2, p.y);
    redes.add(m);
    rodas.push({ x: p.x, z: p.y, r: 0.06 + FOLGA });
  };
  const pendura = (a: THREE.Vector2, b: THREE.Vector2, y: number, m: THREE.Material): void => {
    postinho(a, y + 0.25);
    postinho(b, y + 0.25);
    redes.add(rede(new THREE.Vector3(a.x, y, a.y), new THREE.Vector3(b.x, y, b.y), m));
    segmentos.push({ a, b });
  };
  const fogoPos: THREE.Vector2[] = [];
  for (let k = 0; k < FAMILIAS; k++) {
    const f = naFamilia(k, 0, 17);
    fogoPos.push(f);
    const g = new THREE.Group();
    g.position.set(f.x, 0, f.y);
    for (let i = 0; i < 4; i++) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.0, 5), matLenha);
      l.rotation.set(Math.PI / 2, 0, (i / 4) * Math.PI + k);
      l.position.set(Math.cos((i / 4) * Math.PI + k) * 0.05, 0.06, 0);
      g.add(l);
    }
    for (let i = 0; i < 6; i++) {
      const pedra = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), matPedra);
      pedra.position.set(Math.cos((i / 6) * Math.PI * 2) * 0.42, 0.05, Math.sin((i / 6) * Math.PI * 2) * 0.42);
      g.add(pedra);
    }
    const chama = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 7), matBrasa);
    chama.position.y = 0.2;
    g.add(chama);
    chamas.push(chama);
    if (k % 3 === 0 || k === FAMILIAS - 1) {
      const luz = new THREE.PointLight('#ffa860', 1.6, 7, 1.6);
      luz.position.y = 0.7;
      g.add(luz);
      luzes.push(luz);
    }
    fogos.add(g);
    rodas.push({ x: f.x, z: f.y, r: 0.5 + FOLGA });
    // Redes: duas dos lados do fogo (do corredor até o fundo) e uma atrás dele.
    const cor = (i: number): THREE.Material => coresRede[(k + i) % coresRede.length];
    pendura(naFamilia(k, -1.7, 15.3), naFamilia(k, -1.7, 19.0), 1.25, cor(0));
    pendura(naFamilia(k, 1.7, 15.3), naFamilia(k, 1.7, 19.0), 1.25, cor(1));
    pendura(naFamilia(k, -1.15, 18.75), naFamilia(k, 1.15, 18.75), 1.15, cor(2));
  }
  peca('yano-fogo', fogos, new THREE.Vector3(fogoPos[0].x, 0.9, fogoPos[0].y));
  const meioRede = naFamilia(FAMILIAS - 1, -1.7, 17.2);
  peca('yano-redes', redes, new THREE.Vector3(meioRede.x, 1.8, meioRede.y));

  // ---------- Coisas da casa ----------
  // Cachos de banana pendurados nas varas do telhado.
  const bananas = new THREE.Group();
  const matBanana = mat('#9bb04a');
  const matMadura = mat('#d8c04a');
  for (const k of [0, 2, 5, 7, 9, 11]) {
    const p = naFamilia(k, 0.9, 15.6);
    const cacho = new THREE.Group();
    const talo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), matPostinho);
    talo.position.y = 0.45;
    cacho.add(talo);
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 3, 5), k % 2 ? matMadura : matBanana);
      const a = (i / 14) * Math.PI * 2 * 2;
      b.position.set(Math.cos(a) * 0.09, 0.15 + (i / 14) * 0.5, Math.sin(a) * 0.09);
      b.rotation.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9);
      cacho.add(b);
    }
    const alto = teto(15.6) - 0.1;
    cacho.position.set(p.x, alto - 0.9, p.y);
    const corda = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4), matPostinho);
    corda.position.set(p.x, alto - 0.05, p.y);
    bananas.add(cacho, corda);
  }
  grupo.add(bananas);
  const pb = naFamilia(0, 0.9, 15.6);
  peca('yano-bananas', bananas, new THREE.Vector3(pb.x, teto(15.6) - 0.4, pb.y));

  // Cesto cargueiro, com a alça de testa, encostado perto do fogo.
  const cesto = new THREE.Group();
  const matCesto = mat('#a7793f', { side: THREE.DoubleSide });
  const corpoCesto = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.55, 12, 1, true), matCesto);
  corpoCesto.position.y = 0.28;
  const alca = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 4, 12, Math.PI), matCesto);
  alca.position.set(0, 0.55, 0);
  cesto.add(corpoCesto, alca);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 3, 5), matBanana);
    b.position.set((i - 1.5) * 0.08, 0.55, 0);
    b.rotation.z = 0.4;
    cesto.add(b);
  }
  const pc = naFamilia(0, 0.75, 16.0);
  cesto.position.set(pc.x, 0, pc.y);
  grupo.add(cesto);
  peca('yano-cesto', cesto, new THREE.Vector3(0, 0.9, 0));

  // Arcos e flechas compridas, encostados num esteio do corredor.
  const flechas = new THREE.Group();
  const matFlecha = mat('#d9c7a0');
  for (let i = 0; i < 2; i++) {
    const a = arco(1.9);
    a.position.set(-0.15 - i * 0.08, 1.0, 0.05 * i);
    a.rotation.set(0, Math.PI / 2, 0.1 + i * 0.06);
    flechas.add(a);
  }
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.8, 4), matFlecha);
    f.position.set(0.15 + (i % 2) * 0.05, 0.9, -0.1 + i * 0.05);
    f.rotation.z = -0.1;
    flechas.add(f);
  }
  const pf = em(Math.PI - (Math.PI * 2) / FAMILIAS, R_CUME);
  flechas.position.set(pf.x, 0, pf.y);
  flechas.rotation.y = Math.PI - (Math.PI * 2) / FAMILIAS;
  flechas.position.x += 0.22;
  grupo.add(flechas);
  peca('yano-flechas', flechas, new THREE.Vector3(0, 2.1, 0));

  // ---------- Gente e bicho ----------
  const URUCUM = '#b8322a';
  const olhar = (b: Boneco, de: THREE.Vector2, para: THREE.Vector2): void => {
    b.grupo.position.set(de.x, 0, de.y);
    b.grupo.rotation.y = Math.atan2(para.x - de.x, para.y - de.y);
    grupo.add(b.grupo);
  };
  // O xamã no pátio, de braços abertos, cantando para os xapiri.
  const xama = boneco({ pintura: URUCUM });
  xama.bracoE.rotation.z = -2.2;
  xama.bracoD.rotation.z = 2.2;
  olhar(xama, new THREE.Vector2(1.5, 2.5), new THREE.Vector2(0, -10));
  peca('yano-xama', xama.grupo, new THREE.Vector3(0, 2.05, 0));

  // Mulher cozinhando banana no fogo da família ao lado da passagem.
  const mulher = boneco({ roupa: '#c23a2a' });
  mulher.bracoD.rotation.x = -0.9;
  const pm = naFamilia(0, 0, 16.0);
  olhar(mulher, pm, fogoPos[0]);
  peca('yano-mulher', mulher.grupo, new THREE.Vector3(0, 2.05, 0));

  // Homem endireitando uma flecha perto do fogo do outro lado da passagem.
  const homem = boneco({ roupa: '#c23a2a' });
  homem.bracoE.rotation.x = -1.1;
  homem.bracoD.rotation.x = -1.1;
  const flecha = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.7, 4), matFlecha);
  flecha.rotation.z = Math.PI / 2;
  flecha.position.set(0, 0.95 * 1.45, 0.42);
  homem.grupo.add(flecha);
  const ph = naFamilia(FAMILIAS - 1, 0.2, 15.9);
  olhar(homem, ph, fogoPos[FAMILIAS - 1]);
  peca('yano-homem', homem.grupo, new THREE.Vector3(0, 2.05, 0));

  // Crianças brincando no pátio.
  const criancas = new THREE.Group();
  const kids = [boneco({ altura: 0.88 }), boneco({ altura: 0.8, pintura: URUCUM }), boneco({ altura: 0.95 })];
  kids.forEach((k, i) => {
    const a = 0.6 + i * 2.1;
    k.grupo.position.set(-4 + Math.cos(a) * 1.2, 0, -2 + Math.sin(a) * 1.2);
    k.grupo.rotation.y = -a + Math.PI / 2;
    k.bracoD.rotation.z = 2.4;
    criancas.add(k.grupo);
  });
  grupo.add(criancas);
  peca('yano-criancas', criancas, new THREE.Vector3(-4, 1.5, -2));

  // Cachorro deitado perto do fogo.
  const cao = cachorro('#7a5a3a');
  cao.scale.setScalar(1.3);
  const pcao = naFamilia(0, -0.85, 16.2);
  cao.position.set(pcao.x, 0, pcao.y);
  cao.rotation.y = rumo(0);
  grupo.add(cao);
  peca('yano-cachorro', cao, new THREE.Vector3(0, 0.9, 0));

  // ---------- Lá fora: a mata em volta da clareira ----------
  {
    let a = 11;
    const r = (): number => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
    const n = 420;
    const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 6), mat('#5e452e'), n);
    const copas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat('#ffffff'), n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const verde = new THREE.Color('#3f6b38');
    for (let i = 0; i < n; i++) {
      const ang = r() * Math.PI * 2;
      const d = 34 + Math.sqrt(r()) * 70;
      const x = Math.cos(ang) * d;
      const z = Math.sin(ang) * d;
      const alt = 10 + r() * 14;
      const larg = 3.5 + r() * 4;
      m.compose(new THREE.Vector3(x, alt / 2, z), q, new THREE.Vector3(1, alt, 1));
      troncos.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, alt + larg * 0.3, z), q.setFromEuler(new THREE.Euler(r(), r() * 3, r())), new THREE.Vector3(larg, larg * 0.9, larg));
      copas.setMatrixAt(i, m);
      copas.setColorAt(i, verde.clone().offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.12));
      q.identity();
    }
    grupo.add(troncos, copas);
  }
  // Nada de fora segura o toque (o chão é do andar).
  for (const o of [chao, fora]) o.raycast = () => {};

  // ---------- Por onde se anda ----------
  grupo.updateMatrixWorld(true);
  const caixas: { x0: number; x1: number; z0: number; z1: number }[] = [];
  const caixa = new THREE.Box3();
  for (const o of [cesto, flechas, cao, xama.grupo, mulher.grupo, homem.grupo, ...kids.map((k) => k.grupo)]) {
    caixa.setFromObject(o);
    const m = 0.2;
    caixas.push({ x0: caixa.min.x - OX - m, x1: caixa.max.x - OX + m, z0: caixa.min.z - OZ - m, z1: caixa.max.z - OZ + m });
  }
  const R_REDE = 0.16 + 0.22;
  const naRede = (x: number, z: number): boolean =>
    segmentos.some(({ a, b }) => {
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz), 0, 1);
      return (x - a.x - dx * t) ** 2 + (z - a.y - dz * t) ** 2 < R_REDE * R_REDE;
    });

  const livre = (x: number, z: number): boolean => {
    const lx = x - OX;
    const lz = z - OZ;
    const r = Math.hypot(lx, lz);
    const naPassagem = Math.abs(lx) < PASSAGEM - FOLGA && lz < 0;
    if (r > R_EM_PE && !naPassagem) return false;
    if (r > R_FORA + 1.2) return false;
    for (const o of rodas) if ((lx - o.x) ** 2 + (lz - o.z) ** 2 < o.r * o.r) return false;
    for (const c of caixas) if (lx > c.x0 && lx < c.x1 && lz > c.z0 && lz < c.z1) return false;
    return !naRede(lx, lz);
  };
  const saiu = (x: number, z: number): boolean => Math.hypot(x - OX, z - OZ) > R_FORA + 0.35;
  const chegada = (): { x: number; z: number; olharX: number; olharZ: number } => ({ x: OX, z: OZ - (R_EM_PE - 0.4), olharX: 0, olharZ: 1 });

  return {
    qual: 'yanomami',
    grupo,
    pecas,
    paredes,
    livre,
    saiu,
    olhos: OLHOS,
    inicio: chegada(),
    chegada,
    portaDaSaida: () => 'frente',
    animar: (t, mover) => {
      chamas.forEach((c, i) => c.scale.set(1, mover ? 1 + 0.18 * Math.sin(t * 9 + i) + 0.07 * Math.sin(t * 23 + i * 2) : 1, 1));
      luzes.forEach((l, i) => (l.intensity = mover ? 1.6 + 0.3 * Math.sin(t * 11 + i) : 1.6));
      // O xamã canta balançando os braços; as crianças pulam.
      xama.bracoE.rotation.z = mover ? -2.2 + 0.25 * Math.sin(t * 2.4) : -2.2;
      xama.bracoD.rotation.z = mover ? 2.2 - 0.25 * Math.sin(t * 2.4) : 2.2;
      kids.forEach((k, i) => (k.grupo.position.y = mover ? Math.max(0, Math.sin(t * 5 + i * 1.7)) * 0.15 : 0));
    },
  };
}
