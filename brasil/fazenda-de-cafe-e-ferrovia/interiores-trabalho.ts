/**
 * Por dentro dos lugares de trabalho e de transporte do café: a tulha, o
 * engenho de pilões, a estação de trem e a cabine da locomotiva. Escala real
 * (1 unidade = 1 metro), cada um longe da maquete e dos outros interiores.
 *
 * Tulha "assoalhada sobre porão", como nos inventários (Carrilho, Anais do
 * Museu Paulista, 2006). Engenho de socar café tocado por água, com
 * abanador/ventilador e peneira, e sacas de 5 arrobas (anúncios do Jornal do
 * Commercio e relato de von Tschudi, citados por L. C. Ribeiro, Anais do
 * Museu Paulista, 2006). Locomotiva a lenha, como as da Companhia Paulista.
 */
import * as THREE from 'three';
import {
  ASSOALHO,
  ESPESSURA,
  Obra,
  porao,
  vaoDoAlcapao,
  TERRA,
  TIJOLO,
  TELHAS,
  mat,
  mesa,
  planoComTextura,
  r,
  textura,
  virar,
  type Interior,
  type PecaPronta,
} from './interiores';
import {
  ALGODAO,
  PELE_NEGRA,
  acima,
  balaio,
  boneco,
  comPa,
  comRodo,
  damaDeVestido,
  homemEscravizado,
  maquinista as criarMaquinista,
  mulherEscravizada,
  naCabeca,
  naFrente,
  rodo,
  trabalhadorLivre,
  type Boneco,
} from './gente';
import { marcarFogo, marcarPegavel } from './descanso';

// ---------- Peças comuns ----------

/** Café em coco (seco, ainda com casca), visto de perto. */
const GRAOS = textura(256, 256, (c) => {
  c.fillStyle = '#5a3420';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 0.7 + r() * 0.5;
    c.fillStyle = `rgb(${Math.round(120 * v)},${Math.round(70 * v)},${Math.round(40 * v)})`;
    c.beginPath();
    c.ellipse(r() * 256, r() * 256, 4 + r() * 2, 3 + r() * 1.5, r() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
});
GRAOS.repeat.set(3, 3);

/** Saco de pano cheio, um pouco abaulado. */
function geoSaca(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(0.5, 0.26, 0.8, 3, 2, 4);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const z = Math.abs(p.getZ(i)) / 0.4;
    const x = Math.abs(p.getX(i)) / 0.25;
    p.setY(i, p.getY(i) * (1 - 0.3 * z * z) * (1 - 0.15 * x * x));
    p.setX(i, p.getX(i) * (1 - 0.12 * z * z));
  }
  g.computeVertexNormals();
  return g;
}
const SACA = geoSaca();

/** Pilha de sacas: colunas (x, 0,55 m), fileiras (z, 0,85 m) e camadas. */
function pilhaDeSacas(colunas: number, fileiras: number, camadas: number, cor = '#cdb88e'): THREE.Group {
  const g = new THREE.Group();
  const m = mat(cor, { roughness: 0.95 });
  for (let c = 0; c < camadas; c++)
    for (let i = 0; i < colunas; i++)
      for (let j = 0; j < fileiras; j++) {
        if (c === camadas - 1 && camadas > 1 && r() < 0.2) continue;
        const s = new THREE.Mesh(SACA, m);
        s.position.set((i - (colunas - 1) / 2) * 0.55 + (r() - 0.5) * 0.05, 0.13 + c * 0.24, (j - (fileiras - 1) / 2) * 0.85 + (r() - 0.5) * 0.05);
        s.rotation.y = (r() - 0.5) * 0.12;
        g.add(s);
      }
  return g;
}

/** Telhado de duas águas sem forro (cumeeira ao longo de x), com caibros e oitões. */
function telhado(o: Obra, x0: number, x1: number, z0: number, z1: number, h: number, cume: number, madeira: THREE.Material, corOitao: string): void {
  const g = new THREE.Group();
  const meia = (z1 - z0) / 2;
  const cz = (z0 + z1) / 2;
  const cx = (x0 + x1) / 2;
  const largura = x1 - x0 + 0.4;
  const inclinacao = Math.atan2(cume - h, meia);
  const comprimento = Math.hypot(cume - h, meia) + 0.25;
  const telhas = mat('#ffffff', { map: TELHAS, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const agua = new THREE.Mesh(planoComTextura(largura, comprimento, 1.0), telhas);
    agua.rotation.x = Math.PI / 2 - s * inclinacao;
    agua.position.set(cx, (cume + h) / 2 + 0.02, cz + (s * meia) / 2);
    g.add(agua);
    const n = Math.round(largura / 0.6);
    for (let k = 0; k <= n; k++) {
      const caibro = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, comprimento), madeira);
      caibro.rotation.x = -s * inclinacao;
      caibro.position.set(x0 - 0.1 + k * 0.6, (cume + h) / 2 - 0.05, cz + (s * meia) / 2);
      g.add(caibro);
    }
  }
  const cumeeira = new THREE.Mesh(new THREE.BoxGeometry(largura, 0.16, 0.14), madeira);
  cumeeira.position.set(cx, cume - 0.08, cz);
  g.add(cumeeira);
  for (const x of [x0, x1]) {
    const tri = new THREE.Shape();
    tri.moveTo(0, h);
    tri.lineTo(z1 - z0, h);
    tri.lineTo(meia, cume + 0.1);
    tri.closePath();
    const oitao = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(corOitao, { side: THREE.DoubleSide }));
    oitao.rotation.y = Math.PI / 2;
    oitao.position.set(x + (x === x0 ? ESPESSURA / 2 : -ESPESSURA / 2), 0, z1);
    g.add(oitao);
  }
  o.grupo.add(g);
}

/** Cria o objeto do interior com os grupos de cada época e a lista de peças. */
function comecar(z: number): { o: Obra; esc: THREE.Group; col: THREE.Group; pecas: PecaPronta[]; peca: (id: string, objeto: THREE.Object3D, ancora: THREE.Vector3) => void } {
  const o = new Obra(1000, z);
  const esc = new THREE.Group();
  const col = new THREE.Group();
  o.grupo.add(esc, col);
  const pecas: PecaPronta[] = [];
  return { o, esc, col, pecas, peca: (id, objeto, ancora) => void pecas.push({ id, objeto, ancora }) };
}

// ---------- Tulha ----------

function tulha(): Interior {
  const { o, esc, col, pecas, peca } = comecar(240);
  const H = 3.2;
  const madeira = mat('#6a4a30');
  const tabua = mat('#8a6440');
  const parede = '#e6dccb';
  // O alçapão: um vão de 90 cm no assoalho, com a escada para o porão.
  const AX = 2.4;
  const AZ = -1.6;
  const vao = vaoDoAlcapao(AX, AZ);
  // O chão de fora não passa por baixo da tulha: ali fica o porão.
  o.fora('#a98a62', -0.01, -60, 60, -60, 60, { x0: -4, x1: 4, z0: -6, z1: 0 });
  o.comodo({
    x0: -4, x1: 4, z0: -6, z1: 0, altura: H,
    parede: { mat: mat(parede) }, barra: mat('#8a7a62'),
    piso: { mat: mat('#ffffff', { map: ASSOALHO }), escala: 1.2 },
    buraco: vao,
    portas: [{ lado: 'n', centro: 0, largura: 1.4 }],
    janelas: [
      { lado: 'l', centro: -3, alta: true },
      { lado: 'o', centro: -3, alta: true },
      { lado: 'n', centro: -2.6, alta: true },
      { lado: 'n', centro: 2.6, alta: true },
    ],
  });
  telhado(o, -4, 4, -6, 0, H, 4.5, madeira, parede);

  // Repartimentos de tábuas, cheios de café em coco.
  const repartimentos = new THREE.Group();
  for (const x of [-1.33, 1.33]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 2.75), tabua);
    d.position.set(x, 0.65, -4.6);
    repartimentos.add(d);
  }
  const graos = mat('#ffffff', { map: GRAOS, roughness: 1 });
  for (const cx of [-2.67, 0, 2.67]) {
    const frente = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 0.08), tabua);
    frente.position.set(cx, 0.475, -3.2);
    const monte = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), graos);
    monte.scale.set(1.25, 0.95 + r() * 0.3, 1.35);
    monte.position.set(cx, 0, -4.6);
    repartimentos.add(frente, monte);
  }
  o.grupo.add(repartimentos);
  o.obstaculo(0, -4.6, 8, 2.85);
  peca('cafe-em-coco', repartimentos, new THREE.Vector3(0, 1.75, -4.4));

  // Alçapão aberto e, embaixo, o porão (interiores.ts).
  let tulhaLugar: Interior;
  const { alcapao, descer, baixo } = porao(o, 1000, 240, {
    area: { x0: -4, x1: 4, z0: -6, z1: 0 },
    ax: AX,
    az: AZ,
    altura: 2.2,
    esteios: [
      [-2, -4.2],
      [-2, -1.8],
      [0.4, -4.2],
      [0.4, -1.8],
      [2.6, -4.2],
    ],
    parede: mat('#ffffff', { map: TIJOLO, color: '#8a7766' }),
    madeira,
    subir: 'Subir para a tulha',
    cima: () => tulhaLugar,
  });
  peca('porao-tulha', alcapao, new THREE.Vector3(0, 1.4, 0));

  // Balaios e rodo, perto da porta.
  const ferramentas = new THREE.Group();
  for (const [x, z] of [
    [-3.35, -0.75],
    [-3.3, -1.35],
    [-2.8, -0.9],
  ]) {
    const b = balaio();
    b.position.set(x, 0.11, z);
    ferramentas.add(marcarPegavel(b, 'o balaio', 'palha'));
  }
  const r1 = rodo();
  r1.position.set(-3.75, 1.15, -2.2);
  r1.rotation.z = 0.12;
  ferramentas.add(r1);
  o.grupo.add(ferramentas);
  // (Os balaios, que dá para levar, seguram a pessoa onde estiverem: descanso.ts.)
  peca('balaios-tulha', ferramentas, new THREE.Vector3(-3.2, 1.1, -1.0));

  // Pessoas: até 1888, escravizados; depois, um camarada.
  const escs = new THREE.Group();
  const leva = homemEscravizado({ pele: PELE_NEGRA[0], calca: '#a89878' });
  const cesto = balaio();
  cesto.position.y = 0.14;
  const cheio = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 1), mat('#5a3420', { roughness: 0.9 }));
  cheio.scale.y = 0.35;
  cheio.position.y = 0.11;
  cesto.add(cheio);
  naCabeca(leva, cesto, 0.24, 0.2, ['e', 'd']);
  virar(leva.grupo, 0, -1).position.set(1.1, 0, -2.6);
  const puxa = mulherEscravizada({ pele: PELE_NEGRA[1], saia: '#8a5a4a' });
  const rodoVai = comRodo(puxa);
  virar(puxa.grupo, 0.3, -1).position.set(-2.5, 0, -2.6);
  escs.add(leva.grupo, puxa.grupo);
  esc.add(escs);
  peca('escravizados-tulha', escs, new THREE.Vector3(1.1, 2.35, -2.6));
  const camarada = trabalhadorLivre({ pele: '#c8946a', camisa: '#d8b890', calca: '#5a5a62', chapeu: 'palha', cores: { cabelo: '#2a1e16' } });
  const paVai = comPa(camarada);
  virar(camarada.grupo, 0, -1).position.set(1.1, 0, -2.6);
  col.add(camarada.grupo);
  peca('camarada-tulha', camarada.grupo, acima(camarada, 0.25));
  o.obstaculo(1.1, -2.6, 0.5, 0.5);
  o.obstaculo(-2.5, -2.6, 0.5, 0.5);

  tulhaLugar = {
    casa: 'tulha',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: [...o.chaos, ...baixo.chaos],
    paredes: o.paredes,
    passagens: [descer],
    inicio: { x: 1000 - 0.6, z: 240 - 0.7, olharX: 0.15, olharZ: -1 },
    animar: (t, mover) => {
      const s = mover ? Math.sin(t * 2.2) : 0;
      rodoVai(s);
      paVai(s);
    },
  };
  return tulhaLugar;
}

// ---------- Engenho de pilões ----------

const PILOES = [-2.4, -1.2, 0, 1.2, 2.4];

function engenho(): Interior {
  const { o, esc, col, pecas, peca } = comecar(320);
  const H = 3.8;
  const madeira = mat('#6a4a30');
  const escura = mat('#4a3424');
  const parede = '#d9cbb0';
  o.fora('#8a8a58');
  o.comodo({
    x0: -5, x1: 5, z0: -7, z1: 0, altura: H,
    parede: { mat: mat(parede) }, barra: mat('#7a6a52'),
    piso: { mat: mat('#ffffff', { map: TERRA }), escala: 1.6 },
    portas: [
      { lado: 'n', centro: -2, largura: 1.6 },
      { lado: 'l', centro: -3.5, largura: 2.4 },
    ],
    janelas: [
      { lado: 'o', centro: -3.5, alta: true },
      { lado: 's', centro: -2, alta: true },
      { lado: 's', centro: 2, alta: true },
    ],
  });
  telhado(o, -5, 5, -7, 0, H, 5.3, madeira, parede);

  // Máquina: eixo com ressaltos, pilões e o cocho.
  const maquina = new THREE.Group();
  const EIXO_Y = 1.9;
  const eixo = new THREE.Group();
  eixo.position.set(0, EIXO_Y, -4.65);
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 13, 12), escura);
  tronco.rotation.z = Math.PI / 2;
  tronco.position.x = 1.5;
  eixo.add(tronco);
  for (const x of PILOES) {
    const ressalto = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), madeira);
    ressalto.position.set(x, 0, 0);
    eixo.add(ressalto);
  }
  maquina.add(eixo);
  const piloes: THREE.Mesh[] = [];
  for (const x of PILOES) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), madeira);
    p.position.set(x, 0.45 + 1.2, -4.25);
    const dente = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.3), escura);
    dente.position.set(0, EIXO_Y + 0.28 - p.position.y, -0.2);
    p.add(dente);
    maquina.add(p);
    piloes.push(p);
  }
  for (const z of [-4.05, -4.45]) {
    const guia = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 0.12), escura);
    guia.position.set(0, 2.95, z);
    maquina.add(guia);
  }
  for (const x of [-3.7, 3.7]) {
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.6), escura);
    poste.position.set(x, 1.6, -4.25);
    maquina.add(poste);
  }
  const cocho = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 0.75), madeira);
  cocho.position.set(0, 0.275, -4.25);
  const dentroCocho = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 0.6), mat('#ffffff', { map: GRAOS }));
  dentroCocho.rotation.x = -Math.PI / 2;
  dentroCocho.position.set(0, 0.56, -4.25);
  maquina.add(cocho, dentroCocho);
  o.grupo.add(maquina);
  o.obstaculo(0, -4.5, 7.8, 1.5);
  peca('piloes', maquina, new THREE.Vector3(0, 3.5, -4.25));

  // Roda d'água, do lado de fora, vista pela abertura da parede.
  const roda = new THREE.Group();
  roda.position.set(7.4, EIXO_Y, -4.65);
  const ferro = mat('#5a4a3a');
  for (const x of [-0.35, 0.35]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 6, 40), ferro);
    aro.rotation.y = Math.PI / 2;
    aro.position.x = x;
    roda.add(aro);
  }
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const pa = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.45), madeira);
    pa.position.set(0, Math.cos(a) * 2.0, Math.sin(a) * 2.0);
    pa.rotation.x = -a;
    roda.add(pa);
    if (k % 2 === 0) {
      const raio = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.1, 0.08), escura);
      raio.rotation.x = a;
      roda.add(raio);
    }
  }
  const calha = new THREE.Group();
  const fundoCalha = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 5), madeira);
  const agua = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 5), mat('#4a8ab0', { roughness: 0.2, transparent: true, opacity: 0.85 }));
  agua.position.y = 0.06;
  calha.add(fundoCalha, agua);
  calha.position.set(7.4, EIXO_Y + 2.35, -1.9);
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 30), mat('#3a7aa0', { roughness: 0.15 }));
  canal.rotation.x = -Math.PI / 2;
  canal.position.set(7.4, 0.0, -4.65);
  const rodaToda = new THREE.Group();
  rodaToda.add(roda, calha, canal);
  o.grupo.add(rodaToda);
  peca('roda-dagua', rodaToda, new THREE.Vector3(7.4, EIXO_Y + 2.9, -4.65));

  // Abanador: caixa com pás giradas por manivela, para separar a casca.
  const abanador = new THREE.Group();
  const caixa = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.7), madeira);
  caixa.position.y = 0.87;
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.72, 16), madeira);
  tambor.rotation.x = Math.PI / 2;
  tambor.position.set(-0.55, 0.97, 0);
  const tremonha = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.5, 4, 1, true), mat('#7a5232', { side: THREE.DoubleSide }));
  tremonha.rotation.y = Math.PI / 4;
  tremonha.position.set(0.25, 1.54, 0);
  const manivela = new THREE.Group();
  manivela.position.set(-0.55, 0.97, 0.4);
  const braco = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.04), escura);
  braco.position.y = 0.08;
  const pega = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), escura);
  pega.rotation.x = Math.PI / 2;
  pega.position.set(0, 0.16, 0.08);
  manivela.add(braco, pega);
  abanador.add(caixa, tambor, tremonha, manivela);
  for (const [x, z] of [
    [-0.55, -0.3],
    [-0.55, 0.3],
    [0.55, -0.3],
    [0.55, 0.3],
  ]) {
    const perna = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), escura);
    perna.position.set(x, 0.25, z);
    abanador.add(perna);
  }
  o.add(abanador, -3.2, 0, -1.9);
  o.obstaculo(-3.2, -1.9, 1.4, 0.8);
  peca('abanador', abanador, new THREE.Vector3(0, 2.0, 0));

  const sacas = pilhaDeSacas(3, 2, 3);
  o.add(sacas, 3.4, 0, -1.4);
  o.obstaculo(3.4, -1.4, 1.65, 1.7);
  peca('sacas', sacas, new THREE.Vector3(0, 1.2, 0));

  // Pessoas.
  const peneira = (): THREE.Group => {
    const g = new THREE.Group();
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20, 1, true), mat('#9a7a4a', { side: THREE.DoubleSide }));
    const tela = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20), mat('#b8a070', { side: THREE.DoubleSide }));
    tela.rotation.x = -Math.PI / 2;
    tela.position.y = -0.03;
    g.add(aro, tela);
    return g;
  };
  const moca = mulherEscravizada({ pele: PELE_NEGRA[1], saia: '#b5894a' });
  const pen = peneira();
  const graos = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 14), mat('#5a3420', { roughness: 0.95 }));
  graos.position.y = -0.01;
  pen.add(graos);
  naFrente(moca, pen, 1.04, 0.4, 0.31);
  moca.girar('cabeca', 0.25);
  virar(moca.grupo, -0.4, -1).position.set(1.4, 0, -2.7);
  esc.add(moca.grupo);
  o.obstaculo(1.4, -2.7, 0.5, 0.7);
  peca('escravizada-peneira', moca.grupo, acima(moca, 0.25));
  // Quem gira fica de lado, com o ombro direito na direção da manivela, e se curva um pouco.
  const girador = homemEscravizado({ pele: PELE_NEGRA[0], camisa: '#d8ccb0', calca: '#a89878', chapeu: 'feltro' });
  virar(girador.grupo, 0, -1).position.set(-4.0, 0, -1.08);
  esc.add(girador.grupo);
  peca('escravizado-abanador', girador.grupo, acima(girador, 0.25));
  o.obstaculo(-4.0, -1.05, 0.5, 0.5);

  const camaradas = new THREE.Group();
  const c1 = trabalhadorLivre({ camisa: '#7a8fa8', calca: '#4a4a52', chapeu: 'palha' });
  virar(c1.grupo, 0, -1).position.set(-4.0, 0, -1.08);
  for (const b of [girador, c1]) {
    b.girar('tronco', 0.42);
    b.pegar('d', pega, [1, 0.3, -0.6]);
    b.segurar('e', b.grupo, 0.16, 0.82, 0.22, [1, 0, -0.5]);
  }
  // As sacas iam na cabeça, como nas gravuras e fotos dos carregadores de café.
  const c2 = trabalhadorLivre({ pele: '#8a5a3c', camisa: '#c9b89a', calca: '#5a5a62', cores: { cabelo: '#1a1411' } });
  const sacaC = new THREE.Mesh(SACA, mat('#cdb88e', { roughness: 0.95 }));
  sacaC.position.y = 0.11;
  naCabeca(c2, sacaC, 0.25, 0.1, ['e', 'd']);
  virar(c2.grupo, 1, 0.2).position.set(1.4, 0, -2.7);
  camaradas.add(c1.grupo, c2.grupo);
  col.add(camaradas);
  peca('camaradas-engenho', camaradas, new THREE.Vector3(-4.0, 2.1, -1.08));

  return {
    casa: 'engenho',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: o.chaos,
    paredes: o.paredes,
    inicio: { x: 1000 - 2.0, z: 320 - 0.6, olharX: 0.3, olharZ: -1 },
    animar: (t, mover) => {
      if (!mover) return;
      const giro = t * 1.3;
      eixo.rotation.x = -giro;
      roda.rotation.x = -giro;
      piloes.forEach((p, i) => {
        // Sobe devagar levado pelo ressalto e cai de uma vez.
        const fase = (giro / (Math.PI * 2) + i * 0.2) % 1;
        const sobe = fase < 0.55 ? (fase / 0.55) * 0.5 : Math.max(0, 0.5 * (1 - (fase - 0.55) / 0.06));
        p.position.y = 1.65 + sobe;
      });
      manivela.rotation.z = -t * 4;
      pen.rotation.y = Math.sin(t * 9) * 0.12;
      pen.position.x = Math.sin(t * 9) * 0.04;
    },
  };
}

// ---------- Estação de trem ----------

function banco(m: THREE.Material, l = 1.8): THREE.Group {
  const g = new THREE.Group();
  const assento = new THREE.Mesh(new THREE.BoxGeometry(l, 0.05, 0.42), m);
  assento.position.y = 0.45;
  const costas = new THREE.Mesh(new THREE.BoxGeometry(l, 0.45, 0.05), m);
  costas.position.set(0, 0.78, -0.2);
  g.add(assento, costas);
  for (const x of [-l / 2 + 0.1, l / 2 - 0.1]) {
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.38), m);
    pe.position.set(x, 0.225, 0);
    g.add(pe);
  }
  return g;
}

function estacao(): Interior {
  const { o, esc, col, pecas, peca } = comecar(400);
  const H = 3.6;
  const madeira = mat('#5a3e28');
  const verde = mat('#2f4a3a', { roughness: 0.6, metalness: 0.2 });
  const parede = { mat: mat('#efe3c8') };
  const barra = mat('#8a4a34');
  const assoalho = { mat: mat('#ffffff', { map: ASSOALHO }), escala: 1.2 };
  const forro = { mat: mat('#eee6d6') };
  o.fora('#b39a72', -0.01, -60, 60, -60, 3.6);
  o.fora('#9a8a64', -0.9, -60, 60, 3.6, 60);

  o.comodo({
    x0: -6, x1: -0.5, z0: -4, z1: 0, altura: H, parede, barra, piso: assoalho, teto: forro,
    portas: [
      { lado: 'n', centro: -3.2, largura: 1.4 },
      { lado: 's', centro: -3.2, largura: 1.4 },
    ],
    janelas: [{ lado: 'n', centro: -5.0 }, { lado: 's', centro: -1.6 }],
  });
  o.comodo({
    x0: -0.5, x1: 2, z0: -4, z1: 0, altura: H, parede, barra, piso: assoalho, teto: forro,
    portas: [{ lado: 'n', centro: 1.3, largura: 0.9 }],
    janelas: [{ lado: 's', centro: 0.75 }],
  });
  o.comodo({
    x0: 2, x1: 6, z0: -4, z1: 0, altura: H, parede: { mat: mat('#e3d6ba') }, barra, piso: assoalho,
    portas: [{ lado: 'n', centro: 4, largura: 2.2 }],
    janelas: [{ lado: 'l', centro: -2, alta: true }],
  });
  telhado(o, 2, 6, -4, 0, H, 5.0, madeira, '#e3d6ba');
  // Telhado por cima da sala e da agência (de fora só se vê pelas janelas).
  const telhadoFrente = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.1, 4.6), mat('#a9583a'));
  telhadoFrente.position.set(-2.25, H + 0.6, -2);
  o.grupo.add(telhadoFrente);

  // Guichê da bilheteria: janelinha com grade na parede entre a sala e a agência.
  const guiche = new THREE.Group();
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), mat('#3a2a1e'));
  fundo.position.y = 1.45;
  guiche.add(fundo);
  for (let k = 0; k < 7; k++) {
    const grade = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4), mat('#2a2a2a', { metalness: 0.6 }));
    grade.position.set(-0.3 + k * 0.1, 1.45, 0.03);
    guiche.add(grade);
  }
  const moldura = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.04), madeira);
  moldura.position.set(0, 1.45, -0.01);
  const balcao = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.3), madeira);
  balcao.position.set(0, 1.15, 0.13);
  const placa = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.02), mat('#1e3a2a'));
  placa.position.set(0, 1.95, 0.02);
  guiche.add(moldura, balcao, placa);
  o.add(guiche, -0.5 - ESPESSURA - 0.01, 0, -2.2, -Math.PI / 2);
  peca('bilheteria', guiche, new THREE.Vector3(0, 2.25, 0));

  // Sala de espera.
  for (const x of [-5.0, -1.55]) {
    o.add(banco(madeira), x, 0, -3.6);
    o.obstaculo(x, -3.6, 1.8, 0.5);
  }
  o.add(virar(banco(madeira, 2.2), 1, 0), -5.6, 0, -1.4);
  o.obstaculo(-5.6, -1.4, 0.5, 2.2);
  const relogio = new THREE.Group();
  const caixaRelogio = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 24), madeira);
  caixaRelogio.rotation.x = Math.PI / 2;
  const mostrador = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), mat('#f6f0e0'));
  mostrador.position.z = 0.045;
  const ponteiro1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.17, 0.01), mat('#1a1a1a'));
  ponteiro1.position.set(0, 0.07, 0.05);
  const ponteiro2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.01), mat('#1a1a1a'));
  ponteiro2.position.set(0.05, 0, 0.05);
  relogio.add(caixaRelogio, mostrador, ponteiro1, ponteiro2);
  o.add(relogio, -3.2, 2.75, -4 + ESPESSURA + 0.05);
  const passageiros = new THREE.Group();
  const senhor = boneco({
    altura: 1.72,
    manga: 'comprida',
    cabelo: 'curto',
    chapeu: 'feltro',
    sentado: 0.475,
    pecas: ['paleto', 'bigode', 'gravata'],
    cores: { pele: '#e0b48e', camisa: '#34405a', calca: '#3a3a40', sapato: '#1d1714', cabelo: '#4a3a2c', chapeu: '#2a2420', detalhe: ALGODAO },
  });
  const senhora = damaDeVestido('#4a5a3a', '#3a2a1a', { altura: 1.6, sentado: 0.475 });
  const mala = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.2), mat('#6a3a24'));
  mala.position.set(-0.95, 0.19, -3.05);
  virar(senhor.grupo, 0, 1).position.set(-1.95, 0, -3.55);
  virar(senhora.grupo, 0, 1).position.set(-1.15, 0, -3.55);
  passageiros.add(senhor.grupo, senhora.grupo, mala);
  o.grupo.add(passageiros);
  o.obstaculo(-0.95, -3.05, 0.6, 0.3);
  peca('passageiros', passageiros, new THREE.Vector3(-1.55, 1.75, -3.55));
  peca('sala-espera', o.rotulo(-3.6, -1.8, 2.0), new THREE.Vector3());

  // Agência: o agente atrás do guichê.
  const mesaAgente = mesa(1.0, 0.6, madeira);
  const livro = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.3), mat('#3a2a4a'));
  livro.position.set(0, 0.81, 0);
  mesaAgente.add(livro);
  o.add(mesaAgente, 1.3, 0, -3.4);
  o.obstaculo(1.3, -3.4, 1.0, 0.6);
  const cofre = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.55), mat('#2a3a3a', { metalness: 0.5, roughness: 0.5 }));
  cofre.position.set(1.55, 0.45, -0.6);
  o.grupo.add(cofre);
  o.obstaculo(1.55, -0.6, 0.6, 0.55);
  const agente = boneco({
    altura: 1.7,
    manga: 'comprida',
    cabelo: 'curto',
    chapeu: 'bone',
    pecas: ['paleto', 'bigode'],
    cores: { pele: '#d8a880', camisa: '#2f4468', calca: '#2a2a3a', sapato: '#1d1714', cabelo: '#2a1e16', chapeu: '#2a3a5a', detalhe: ALGODAO },
  });
  const bilhete = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.004, 0.08), mat('#e8d08a'));
  bilhete.rotation.x = 0.4;
  naFrente(agente, bilhete, 1.12, 0.36, 0.09);
  agente.girar('cabeca', 0.2);
  virar(agente.grupo, -1, 0).position.set(0.1, 0, -2.2);
  o.grupo.add(agente.grupo);
  o.obstaculo(0.1, -2.2, 0.5, 0.5);
  peca('agente', agente.grupo, acima(agente, 0.25));

  // Armazém de cargas: sacas empilhadas e uma balança.
  const armazem = pilhaDeSacas(4, 2, 5);
  o.add(armazem, 4.2, 0, -2.85);
  o.obstaculo(4.2, -2.85, 2.2, 1.7);
  peca('armazem-estacao', armazem, new THREE.Vector3(0, 1.6, 0));
  const balanca = new THREE.Group();
  const prato = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), madeira);
  prato.position.y = 0.06;
  const coluna = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.12), mat('#3a3a3a', { metalness: 0.5 }));
  coluna.position.set(0, 0.65, -0.3);
  const travessao = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), mat('#3a3a3a', { metalness: 0.5 }));
  travessao.position.set(0.2, 1.25, -0.3);
  balanca.add(prato, coluna, travessao);
  o.add(balanca, 2.75, 0, -1.0);
  o.obstaculo(2.75, -1.1, 0.9, 0.8);

  // Plataforma coberta, mais alta que os trilhos.
  o.chao(-7, 7, 0, 3.6, { mat: mat('#ffffff', { map: TIJOLO, color: '#c8b8a8' }), escala: 1.0 });
  const borda = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 0.12), mat('#8a7a6a'));
  borda.position.set(0, -0.45, 3.6);
  o.grupo.add(borda);
  const cobertura = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.08, 4.2), mat('#7a3a2a'));
  cobertura.position.set(0, 3.55, 1.9);
  cobertura.rotation.x = 0.07;
  o.grupo.add(cobertura);
  for (const x of [-6, -3, 0, 3, 6]) {
    const pilar = o.caixa(0.12, 3.4, 0.12, verde, x, 0, 3.25);
    o.paredes.push(pilar);
    o.obstaculo(x, 3.25, 0.12, 0.12);
    const mao = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.2), verde);
    mao.position.set(x, 3.0, 2.75);
    mao.rotation.x = 0.5;
    o.grupo.add(mao);
  }
  for (const x of [-3, 3]) {
    const lampiao = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: '#ffe0a0' }));
    lampiao.position.set(x, 2.9, 1.6);
    o.grupo.add(lampiao);
  }
  peca('plataforma', o.rotulo(-3.6, 1.9, 2.1), new THREE.Vector3());

  // Trilhos e um vagão de carga sendo carregado.
  const linha = new THREE.Group();
  for (const z of [4.55, 5.55]) {
    const trilho = new THREE.Mesh(new THREE.BoxGeometry(120, 0.12, 0.07), mat('#4a4a4a', { metalness: 0.6, roughness: 0.4 }));
    trilho.position.set(0, -0.78, z);
    linha.add(trilho);
  }
  for (let k = 0; k < 90; k++) {
    const dormente = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 1.8), madeira);
    dormente.position.set(-45 + k * 1.0, -0.86, 5.05);
    linha.add(dormente);
  }
  o.grupo.add(linha);
  const vagao = new THREE.Group();
  const chassi = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 2.3), madeira);
  chassi.position.y = -0.05;
  vagao.add(chassi);
  for (const [l, p, x, z] of [
    [5.6, 0.08, 0, -1.11],
    [5.6, 0.08, 0, 1.11],
    [0.08, 2.3, -2.76, 0],
    [0.08, 2.3, 2.76, 0],
  ]) {
    const lado = new THREE.Mesh(new THREE.BoxGeometry(l, 0.6, p), madeira);
    lado.position.set(x, 0.3, z);
    vagao.add(lado);
  }
  for (const x of [-1.9, 1.9])
    for (const z of [-0.5, 0.5]) {
      const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16), mat('#2a2a2a', { metalness: 0.5 }));
      roda.rotation.x = Math.PI / 2;
      roda.position.set(x, -0.42, z);
      vagao.add(roda);
    }
  const carga = pilhaDeSacas(5, 2, 2);
  carga.position.set(0.6, 0.05, 0);
  vagao.add(carga);
  o.add(vagao, 5.3, 0, 5.05);

  // Carregadores: até 1888, escravizados; depois, trabalhadores livres.
  // A saca ia na cabeça, com uma mão de cada lado.
  const carregar = (dupla: Boneco[]): THREE.Group => {
    const g = new THREE.Group();
    for (const b of dupla) {
      const saca = new THREE.Mesh(SACA, mat('#cdb88e', { roughness: 0.95 }));
      saca.position.y = 0.11;
      naCabeca(b, saca, 0.25, 0.1, ['e', 'd']);
      g.add(b.grupo);
    }
    virar(dupla[0].grupo, 1, 0.3).position.set(1.6, 0, 2.3);
    virar(dupla[1].grupo, 0.2, 1).position.set(3.4, 0, 3.0);
    return g;
  };
  const escs = carregar([homemEscravizado({ pele: PELE_NEGRA[0], calca: '#a89878' }), homemEscravizado({ pele: PELE_NEGRA[1], camisa: '#d8ccb0' })]);
  esc.add(escs);
  peca('carregadores-esc', escs, new THREE.Vector3(1.6, 2.4, 2.3));
  const livres = carregar([
    trabalhadorLivre({ pele: '#8a5a3c', camisa: '#7a8fa8', calca: '#4a4a52', cores: { cabelo: '#1a1411' } }),
    trabalhadorLivre({ camisa: '#c9b48a', calca: '#5a5a62', pecas: ['bigode'] }),
  ]);
  col.add(livres);
  peca('carregadores-livres', livres, new THREE.Vector3(1.6, 2.4, 2.3));
  o.obstaculo(1.6, 2.3, 0.5, 0.5);
  o.obstaculo(3.4, 3.0, 0.5, 0.5);

  return {
    casa: 'estacao',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: o.chaos,
    paredes: o.paredes,
    inicio: { x: 1000 - 2.2, z: 400 + 1.9, olharX: 1, olharZ: -0.12 },
    animar: () => {},
  };
}

// ---------- Cabine da locomotiva ----------

function locomotiva(): Interior {
  const { o, esc, col, pecas, peca } = comecar(480);
  const preto = mat('#23272e', { roughness: 0.55, metalness: 0.3 });
  const verde = mat('#2f4a3a', { roughness: 0.6, metalness: 0.2 });
  const latao = mat('#c9a04a', { metalness: 0.7, roughness: 0.3 });
  const CHAO = -2.0; // o piso da cabine fica bem acima dos trilhos
  o.fora('#7a8a4a', CHAO);

  // Piso e paredes da cabine (aberta dos lados, como as da época).
  o.chao(-1.3, 1.3, -1.0, 1.1, { mat: mat('#ffffff', { map: ASSOALHO, color: '#8a7a6a' }), escala: 1.2 });
  o.areas.length = 0;
  o.areas.push({ x0: -1.05, x1: 1.05, z0: -0.72, z1: 0.9 });
  const frente: [number, number, number, number][] = [
    // largura, altura, x, y (base)
    [2.6, 1.35, 0, 0],
    [2.6, 0.55, 0, 1.95],
    [0.2, 0.6, -1.2, 1.35],
    [0.2, 0.6, 1.2, 1.35],
    [1.2, 0.6, 0, 1.35],
  ];
  for (const [l, a, x, y] of frente) o.paredes.push(o.caixa(l, a, 0.08, verde, x, y, -1.0));
  for (const x of [-1.3, 1.3]) {
    o.paredes.push(o.caixa(0.08, 1.0, 2.1, verde, x, 0, 0.05));
    o.caixa(0.1, 2.5, 0.1, verde, x, 0, 1.05);
  }
  o.caixa(2.9, 0.06, 2.5, preto, 0, 2.5, 0.0);

  // Frente da caldeira (dentro da cabine): fornalha com fogo e a portinhola aberta.
  const fornalha = new THREE.Group();
  const espelho = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.25, 28), preto);
  espelho.rotation.x = Math.PI / 2;
  espelho.position.set(0, 1.2, -0.85);
  const portinhola = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.08), preto);
  portinhola.position.set(0, 0.62, -0.7);
  const brasa = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ color: '#ff8a2a' }));
  brasa.position.set(0, 0.62, -0.655);
  const folha = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.04), preto);
  folha.position.set(0.42, 0.62, -0.55);
  folha.rotation.y = -1.2;
  const chao = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.3), preto);
  chao.position.set(0, 0.2, -0.85);
  const luzFogo = new THREE.PointLight('#ff8a3a', 2.2, 4, 1.5);
  luzFogo.position.set(0, 0.65, -0.3);
  fornalha.add(espelho, portinhola, marcarFogo(brasa, 0.3), folha, chao, luzFogo);
  o.grupo.add(fornalha);
  o.obstaculo(0, -0.85, 1.6, 0.3);
  peca('fornalha', fornalha, new THREE.Vector3(0, 2.15, -0.8));

  // Comandos do maquinista: manômetro, vidro de nível, regulador, reversão, apito.
  const comandos = new THREE.Group();
  const caixaMan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24), latao);
  caixaMan.rotation.x = Math.PI / 2;
  caixaMan.position.set(0.38, 1.78, -0.68);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), mat('#f6f0e0'));
  face.position.set(0.38, 1.78, -0.645);
  const agulha = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.09, 0.005), mat('#aa2222'));
  agulha.position.set(0.4, 1.8, -0.64);
  agulha.rotation.z = -0.6;
  const vidro = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 8), mat('#a8d0e0', { transparent: true, opacity: 0.6, roughness: 0.05 }));
  vidro.position.set(-0.4, 1.45, -0.66);
  const regulador = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), latao);
  regulador.position.set(0.35, 1.45, -0.5);
  regulador.rotation.set(0.9, 0, 0.6);
  const reversao = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), preto);
  reversao.position.set(0.98, 0.5, -0.45);
  reversao.rotation.x = -0.25;
  const apito = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 4), mat('#8a7a5a'));
  apito.position.set(0.7, 2.05, -0.3);
  comandos.add(caixaMan, face, agulha, vidro, regulador, reversao, apito);
  o.grupo.add(comandos);
  o.obstaculo(0.98, -0.45, 0.1, 0.1);
  peca('comandos', comandos, new THREE.Vector3(0.38, 2.1, -0.68));

  // Caldeira e chaminé, vistas pelas janelas da frente.
  const caldeira = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 6.5, 28), preto);
  corpo.rotation.x = Math.PI / 2;
  corpo.position.set(0, 1.25, -4.3);
  const domo = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), latao);
  domo.position.set(0, 1.95, -3.3);
  const chamine = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 1.4, 18), preto);
  chamine.position.set(0, 2.55, -6.9);
  const estribo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 6.5), preto);
  estribo.position.set(0, 0.55, -4.3);
  caldeira.add(corpo, domo, chamine, estribo);
  o.grupo.add(caldeira);

  // Tênder atrás, com a lenha.
  const tender = new THREE.Group();
  for (const x of [-1.2, 1.2]) {
    const lado = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 3.4), preto);
    lado.position.set(x, 0.6, 2.8);
    tender.add(lado);
  }
  const tanque = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 1.2), preto);
  tanque.position.set(0, 0.9, 4.0);
  const frenteTender = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), preto);
  frenteTender.position.set(0, 0.25, 1.15);
  tender.add(tanque, frenteTender);
  const lenha = mat('#7a5232');
  for (let k = 0; k < 70; k++) {
    const tora = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.9 + r() * 0.3, 7), lenha);
    tora.rotation.set(Math.PI / 2, 0, (r() - 0.5) * 0.3);
    tora.position.set(-0.95 + (k % 14) * 0.145, 0.45 + Math.floor(k / 14) * 0.13 + r() * 0.04, 1.9 + (r() - 0.5) * 0.6 + (k % 2) * 0.8);
    tender.add(tora);
  }
  o.grupo.add(tender);
  peca('tender-lenha', tender, new THREE.Vector3(0, 1.6, 2.2));

  // Lá fora: trilhos e cafezais passando.
  const paisagem = new THREE.Group();
  for (const x of [-0.5, 0.5]) {
    const trilho = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 200), mat('#4a4a4a', { metalness: 0.6 }));
    trilho.position.set(x, CHAO + 0.06, 0);
    paisagem.add(trilho);
  }
  const verdeCafe = mat('#3e6a32');
  for (let fila = 0; fila < 8; fila++)
    for (let k = 0; k < 40; k++) {
      const pe = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), verdeCafe);
      pe.scale.y = 1.3;
      pe.position.set(-6 - fila * 2.2, CHAO + 0.8, -80 + k * 4 + (fila % 2) * 2);
      pe.userData.z = pe.position.z;
      paisagem.add(pe);
    }
  const verdeMata = mat('#2e5a2a');
  for (let k = 0; k < 40; k++) {
    const arvore = new THREE.Mesh(new THREE.SphereGeometry(2 + r() * 1.5, 8, 6), verdeMata);
    arvore.position.set(8 + r() * 20, CHAO + 2.5 + r(), -80 + k * 4 + r() * 3);
    arvore.userData.z = arvore.position.z;
    paisagem.add(arvore);
  }
  o.grupo.add(paisagem);

  // Maquinista e foguista.
  const maquinista = criarMaquinista();
  maquinista.segurar('e', regulador, 0, -0.24, 0);
  maquinista.segurar('d', reversao, 0, 0.46, 0);
  virar(maquinista.grupo, 0, -1).position.set(0.75, 0, -0.25);
  o.grupo.add(maquinista.grupo);
  o.obstaculo(0.75, -0.25, 0.45, 0.45);
  peca('maquinista-cabine', maquinista.grupo, acima(maquinista, 0.2));
  const foguista = trabalhadorLivre({ pele: PELE_NEGRA[2], camisa: '#8a7a6a', calca: '#4a4038', manga: 'curta', pecas: ['lenco_pescoco'], cores: { cabelo: '#1a1411', lenco_pescoco: '#c8412f' } });
  const toraNaMao = new THREE.Group();
  const toraM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.66, 7), lenha);
  toraM.rotation.z = Math.PI / 2;
  toraNaMao.add(toraM);
  naFrente(foguista, toraNaMao, 0.95, 0.36, 0.2);
  virar(foguista.grupo, 0.5, -1).position.set(-0.72, 0, -0.15);
  o.grupo.add(foguista.grupo);
  o.obstaculo(-0.72, -0.15, 0.45, 0.45);
  peca('foguista', foguista.grupo, acima(foguista, 0.2));

  void esc;
  void col;
  return {
    casa: 'trem',
    grupo: o.grupo,
    escravidao: esc,
    colonos: col,
    pecas,
    livre: (x, z) => o.livre(x, z),
    saiu: (x, z) => o.saiu(x, z),
    chaos: o.chaos,
    paredes: o.paredes,
    inicio: { x: 1000 + 0.2, z: 480 + 0.82, olharX: -0.15, olharZ: -1 },
    animar: (t, mover) => {
      if (!mover) return;
      const tremor = Math.sin(t * 13) * 0.25 + Math.sin(t * 29) * 0.15;
      luzFogo.intensity = 2.2 + tremor;
      // A paisagem passa (o trem vai para a frente, -z): cada coisa volta lá na frente ao sumir atrás.
      for (const c of paisagem.children) {
        if (c.userData.z === undefined) continue;
        c.position.z = ((((c.userData.z as number) + t * 5 + 80) % 160) + 160) % 160 - 80;
      }
      // Leva a tora até a boca da fornalha e volta.
      const vai = Math.max(0, Math.sin(t * 1.5));
      toraNaMao.position.set(0, 0.95 - vai * 0.16, 0.36 + vai * 0.14);
      foguista.girar('tronco', 0.08 + vai * 0.35);
    },
  };
}

export function criarInterioresDoTrabalho(): Interior[] {
  const lista = [tulha(), engenho(), estacao(), locomotiva()];
  for (const i of lista) i.grupo.visible = false;
  return lista;
}
