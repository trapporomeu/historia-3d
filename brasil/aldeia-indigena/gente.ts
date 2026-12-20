/**
 * Pessoas e animais da aldeia. As pessoas vestem as peças do guarda-roupa feito no Blender (pessoa.ts e vestir.ts);
 * os enfeites saíram de fotos do Kuarup (Alto Xingu) e de aldeias yanomami: colar de caramujo, cinto de miçanga,
 * algodão embaixo do joelho e braçadeira de penas no Xingu; corte de cabelo em cuia, urucum no rosto, varetas em
 * volta da boca e cordões cruzados no peito entre os Yanomami. Bichos maiores do que seriam ao lado das casas.
 */
import * as THREE from 'three';
import { boneco, type Boneco, type OpcoesBoneco } from './pessoa';

export { acima, boneco, moverGente, prepararGente, type Boneco } from './pessoa';

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, ...extra });

function malha(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  return me;
}

// ---------- Quem mora na aldeia ----------

const PELES = ['#a9683f', '#9c5e38', '#b87748'];
export const URUCUM = '#b8322a';
export const JENIPAPO = '#2a2a33';

/** De peito nu e descalço, com o cabelo preto em cuia. */
const base = (pele: string, o: OpcoesBoneco): OpcoesBoneco => ({
  manga: 'sem',
  perna: 'descoberta',
  pe: 'descalco',
  cabelo: 'cuia',
  ...o,
  cores: { pele, camisa: pele, calca: pele, cabelo: '#17120f', ...o.cores },
});

export const homemDoXingu = (o: OpcoesBoneco = {}, pele = PELES[1], pintura: 'urucum' | 'jenipapo' = 'jenipapo'): Boneco =>
  boneco(
    base(pele, {
      altura: 1.7,
      ...o,
      pecas: [`pintura_${pintura}`, 'colar_caramujo', 'cinto_micanga', 'tanga', 'joelheira', 'bracadeira', ...(o.pecas ?? [])],
      cores: { pintura: pintura === 'urucum' ? URUCUM : JENIPAPO, ...o.cores },
    }),
  );

/** De vestido de chita, como se veem hoje nas aldeias. `sentada`: com o pano ajustado às coxas. */
export const mulherDoXingu = (o: OpcoesBoneco = {}, pele = PELES[0], vestido = '#d8332a', sentada = false): Boneco =>
  boneco(
    base(pele, {
      altura: 1.6,
      cabelo: 'longo',
      ...o,
      pecas: [sentada ? 'vestido-longa-sentada' : 'vestido-media', 'florida', 'colares', 'pintura_rosto', ...(o.pecas ?? [])],
      cores: { camisa: vestido, ...o.cores },
    }),
  );

export const homemYanomami = (o: OpcoesBoneco = {}, pele = PELES[1], pintura: 'urucum' | 'jenipapo' = 'urucum'): Boneco =>
  boneco(
    base(pele, {
      altura: 1.62,
      perna: 'bermuda',
      ...o,
      pecas: [`pintura_${pintura}`, 'pintura_rosto', 'bracadeira', 'brinco_pena', ...(o.pecas ?? [])],
      cores: { calca: '#c23a2a', pintura: pintura === 'urucum' ? URUCUM : JENIPAPO, ...o.cores },
    }),
  );

export const mulherYanomami = (o: OpcoesBoneco = {}, pele = PELES[0], sentada = false): Boneco =>
  boneco(
    base(pele, {
      altura: 1.52,
      ...o,
      pecas: [sentada ? 'saia-media-sentada' : 'saia-curta', 'cordoes', 'colares', 'varetas', 'pintura_rosto', 'brinco_pena', ...(o.pecas ?? [])],
      cores: { calca: '#c23a2a', ...o.cores },
    }),
  );

/** Cabeça maior em relação ao corpo. Meninas de vestido, meninos de calção. */
export const crianca = (altura: number, o: OpcoesBoneco = {}, pele = PELES[2], cor = '#2f6fc4', menina = false): Boneco =>
  boneco(
    base(pele, {
      altura,
      cabecao: 1.22,
      perna: menina ? 'descoberta' : 'bermuda',
      cabelo: menina ? 'longo' : 'cuia',
      ...o,
      pecas: [...(menina ? ['vestido-media'] : []), 'colares', 'pintura_rosto', ...(o.pecas ?? [])],
      cores: menina ? { camisa: cor, ...o.cores } : { calca: cor, ...o.cores },
    }),
  );

// ---------- O que elas seguram ----------

/** Vara reta entre dois pontos. */
function vara(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, lados = 5): THREE.Mesh {
  const v = malha(new THREE.CylinderGeometry(r * 0.75, r, a.distanceTo(b), lados), m);
  v.position.copy(a).lerp(b, 0.5);
  v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return v;
}

/**
 * Arco em pé, com a barriga para +z e a empunhadura na origem; a corda fica em `corda`. Puxado, a corda vem até
 * `puxa` metros atrás da empunhadura.
 */
export function arco(tamanho: number, puxa = 0, cor = '#5a3a22'): THREE.Group {
  const g = new THREE.Group();
  const m = mat(cor);
  const curva = tamanho * (0.1 + puxa * 0.22);
  const pontas = [1, -1].map((s) => {
    const ps = [0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(0, (s * t * tamanho) / 2, -curva * t * t));
    for (let i = 0; i < 3; i++) g.add(vara(ps[i], ps[i + 1], 0.017 - i * 0.003, m));
    return ps[3];
  });
  const corda = mat('#e8dcc0');
  const meio = new THREE.Vector3(0, 0, puxa ? -puxa : -curva);
  for (const p of pontas) g.add(vara(p, meio, 0.004, corda, 3));
  return g;
}

/** Flecha ao longo de +z: ponta na frente e penas atrás. */
export function flecha(tamanho: number): THREE.Group {
  const g = new THREE.Group();
  g.add(vara(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, tamanho), 0.008, mat('#d9c7a0'), 4));
  const ponta = malha(new THREE.ConeGeometry(0.016, 0.1, 4), mat('#4a3626'), 0, 0, tamanho + 0.04);
  ponta.rotation.x = Math.PI / 2;
  g.add(ponta);
  for (const x of [-1, 1]) g.add(malha(new THREE.BoxGeometry(0.035, 0.005, 0.16), mat('#2b2622'), x * 0.02, 0, 0.12));
  return g;
}

/** Põe o arco na mão esquerda e a flecha na direita, com a corda puxada, mirando para baixo (`mira`, radianos). */
export function mirar(b: Boneco, tamanho: number, mira: number): void {
  const g = new THREE.Group();
  const puxa = 0.42;
  const a = arco(tamanho, puxa);
  const f = flecha(puxa + 0.75);
  f.position.set(0.02, 0.02, -puxa);
  g.add(a, f);
  g.position.set(0.1, b.altura * 0.72, 0.5);
  g.rotation.set(mira, 0, 0.18);
  b.grupo.add(g);
  b.segurar('e', g, 0, -0.02, 0, [1, -0.4, 0]);
  b.segurar('d', g, -0.02, 0, -puxa, [1, 0.25, -0.5]);
  b.girar('cabeca', mira * 0.8);
}

/** Maracá de cabaça com cabo, para sacudir. */
export function maraca(): THREE.Group {
  const g = new THREE.Group();
  g.add(malha(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 5), mat('#6b4a2b'), 0, -0.07, 0));
  g.add(malha(new THREE.IcosahedronGeometry(0.075, 1), mat('#b07a3f', { roughness: 0.7 }), 0, -0.24, 0));
  for (let i = 0; i < 3; i++) {
    const p = malha(new THREE.ConeGeometry(0.016, 0.12, 4), mat(['#f2c230', '#d42a2a', '#f2c230'][i]), (i - 1) * 0.03, -0.35, 0);
    p.rotation.x = Math.PI;
    g.add(p);
  }
  return g;
}

/** Cesto cargueiro nas costas, pendurado por uma faixa que passa na testa. */
export function cestoNasCostas(b: Boneco, carga: THREE.Object3D): void {
  const palha = mat('#a7793f', { side: THREE.DoubleSide });
  const cesto = new THREE.Group();
  cesto.add(malha(new THREE.CylinderGeometry(0.22, 0.15, 0.46, 10, 1, true), palha), malha(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), palha, 0, -0.22, 0));
  cesto.add(malha(new THREE.TorusGeometry(0.22, 0.016, 4, 12), mat('#7a5a34'), 0, 0.23, 0));
  cesto.children[2].rotation.x = Math.PI / 2;
  carga.position.y = 0.2;
  cesto.add(carga);
  cesto.position.set(0, -0.28, -0.24);
  b.costas.add(cesto);
  // A faixa sobe dos dois lados do cesto e passa por cima da testa (a cabeça fica quieta, por causa do peso).
  const e = b.altura / 1.75;
  const pano = mat('#7a5a34');
  const volta = [-1, -0.55, 0, 0.55, 1].map((t) => new THREE.Vector3(Math.sin(t * 1.5) * 0.195 * e, (0.4 - Math.abs(t) * 0.1 - 0.02) * e, (Math.cos(t * 1.5) * 0.19 + 0.18) * e));
  const pontos = [new THREE.Vector3(-0.2, -0.04, -0.2), ...volta, new THREE.Vector3(0.2, -0.04, -0.2)];
  for (let i = 0; i < pontos.length - 1; i++) b.costas.add(vara(pontos[i], pontos[i + 1], 0.016, pano, 4));
  b.girar('cabeca', 0.05);
  b.girar('tronco', 0.12);
}

// ---------- Animais ----------

export function cachorro(cor = '#b98a55'): THREE.Group {
  const g = new THREE.Group();
  const m = mat(cor);
  const escuro = mat('#3b2a1c');
  const corpo = malha(new THREE.CapsuleGeometry(0.11, 0.3, 4, 8), m, 0, 0.34, 0);
  corpo.rotation.z = Math.PI / 2;
  g.add(corpo);
  g.add(malha(new THREE.SphereGeometry(0.1, 8, 6), m, 0.27, 0.46, 0));
  const focinho = malha(new THREE.BoxGeometry(0.1, 0.06, 0.07), m, 0.37, 0.43, 0);
  g.add(focinho, malha(new THREE.SphereGeometry(0.022, 5, 4), escuro, 0.42, 0.45, 0));
  for (const z of [-0.05, 0.05]) {
    const orelha = malha(new THREE.ConeGeometry(0.035, 0.08, 4), m, 0.25, 0.56, z);
    g.add(orelha);
  }
  for (const [x, z] of [[0.16, 0.06], [0.16, -0.06], [-0.16, 0.06], [-0.16, -0.06]]) g.add(malha(new THREE.CylinderGeometry(0.03, 0.025, 0.24, 5), m, x, 0.12, z));
  const rabo = new THREE.Group();
  rabo.position.set(-0.24, 0.4, 0);
  const pelo = malha(new THREE.CylinderGeometry(0.02, 0.012, 0.2, 4), m, 0, 0.09, 0);
  rabo.add(pelo);
  rabo.rotation.z = 0.6;
  rabo.name = 'rabo';
  g.add(rabo);
  return g;
}

export function arara(): THREE.Group {
  const g = new THREE.Group();
  const vermelho = mat('#d42a2a');
  const azul = mat('#2560c8');
  const amarelo = mat('#f2c230');
  const corpo = malha(new THREE.CapsuleGeometry(0.075, 0.13, 4, 8), vermelho, 0, 0.12, 0);
  corpo.rotation.z = -0.35;
  g.add(corpo);
  g.add(malha(new THREE.SphereGeometry(0.07, 8, 6), vermelho, 0.06, 0.26, 0));
  g.add(malha(new THREE.SphereGeometry(0.028, 5, 4), mat('#f4efe6'), 0.1, 0.27, 0.04));
  const bico = malha(new THREE.ConeGeometry(0.03, 0.07, 5), mat('#2b2622'), 0.13, 0.23, 0);
  bico.rotation.z = -2.2;
  g.add(bico);
  for (const z of [-0.07, 0.07]) {
    const asa = malha(new THREE.SphereGeometry(0.07, 6, 5), z > 0 ? azul : azul, -0.02, 0.1, z);
    asa.scale.set(1.3, 0.8, 0.3);
    g.add(asa, malha(new THREE.SphereGeometry(0.035, 5, 4), amarelo, 0.0, 0.14, z * 1.05));
  }
  const cauda = malha(new THREE.BoxGeometry(0.05, 0.36, 0.03), vermelho, -0.07, -0.13, 0);
  cauda.rotation.z = -0.25;
  const ponta = malha(new THREE.BoxGeometry(0.05, 0.12, 0.032), azul, -0.11, -0.3, 0);
  ponta.rotation.z = -0.25;
  g.add(cauda, ponta);
  return g;
}

export function peixe(cor = '#9fb3a8'): THREE.Group {
  const g = new THREE.Group();
  const m = mat(cor, { roughness: 0.4 });
  const corpo = malha(new THREE.SphereGeometry(0.2, 10, 6), m);
  corpo.scale.set(1, 0.5, 0.32);
  const rabo = malha(new THREE.ConeGeometry(0.09, 0.14, 4), m, -0.24, 0, 0);
  rabo.rotation.z = Math.PI / 2;
  const nadadeira = malha(new THREE.ConeGeometry(0.05, 0.1, 3), mat('#d97a3a'), 0.02, 0.1, 0);
  g.add(corpo, rabo, nadadeira);
  return g;
}
