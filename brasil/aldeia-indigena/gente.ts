/**
 * Pessoas e animais da aldeia. As pessoas vestem as peças do guarda-roupa feito no Blender (pessoa.ts e vestir.ts);
 * os enfeites saíram de fotos do Kuarup (Alto Xingu) e de aldeias yanomami: colar de caramujo, cinto de miçanga,
 * algodão embaixo do joelho e braçadeira de penas no Xingu; corte de cabelo em cuia, urucum no rosto, varetas em
 * volta da boca e cordões cruzados no peito entre os Yanomami. Bichos maiores do que seriam ao lado das casas.
 */
import * as THREE from 'three';
import { movel, pecaDe } from './moveis';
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

/** Arco em pé, com a barriga para +z e a empunhadura na origem. */
export function arco(tamanho: number): THREE.Group {
  const g = new THREE.Group();
  const a = movel('arco-indigena'); // no Blender, 1,6 m, com a barriga para +x
  a.scale.setScalar(tamanho / 1.6);
  a.rotation.y = -Math.PI / 2;
  g.add(a);
  return g;
}

/** Arco de corda puxada até `puxa` metros atrás da empunhadura: a madeira verga, por isso é feito aqui. */
function arcoPuxado(tamanho: number, puxa: number): THREE.Group {
  const g = new THREE.Group();
  const m = mat('#5a3a22');
  const curva = tamanho * (0.1 + puxa * 0.22);
  const pontas = [1, -1].map((s) => {
    const ps = [0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(0, (s * t * tamanho) / 2, -curva * t * t));
    for (let i = 0; i < 3; i++) g.add(vara(ps[i], ps[i + 1], 0.017 - i * 0.003, m));
    return ps[3];
  });
  const corda = mat('#e8dcc0');
  for (const p of pontas) g.add(vara(p, new THREE.Vector3(0, 0, -puxa), 0.004, corda, 3));
  return g;
}

/** Flecha ao longo de +z: ponta na frente e penas atrás. */
export function flecha(tamanho: number): THREE.Group {
  const g = new THREE.Group();
  const f = movel('flecha-indigena'); // no Blender, 1,52 m, em pé
  f.scale.y = tamanho / 1.52;
  f.rotation.x = Math.PI / 2;
  g.add(f);
  return g;
}

/** Põe o arco na mão esquerda e a flecha na direita, com a corda puxada, mirando para baixo (`mira`, radianos). */
export function mirar(b: Boneco, tamanho: number, mira: number): void {
  const g = new THREE.Group();
  const puxa = 0.42;
  const a = arcoPuxado(tamanho, puxa);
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

/** Maracá na mão, para sacudir: o braço erguido deixa a cabaça para cima. */
export function maraca(): THREE.Object3D {
  const m = movel('maraca');
  m.rotation.x = Math.PI;
  return m;
}

/** Cesto cargueiro com bananas nas costas, pendurado por uma faixa que passa na testa. */
export function cestoNasCostas(b: Boneco): void {
  const cesto = movel('cesto-cargueiro-cheio');
  cesto.scale.setScalar(0.8);
  cesto.position.set(0, -0.52, -0.27);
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

export interface Bicho {
  grupo: THREE.Group;
  rabo: THREE.Object3D;
  /** Só em alguns; gira em y (olhar para os lados) e em x (abaixar). */
  cabeca?: THREE.Object3D;
}

/** Um bicho feito no Blender, virado para +x, com a cabeça e o rabo soltos. */
export function bicho(nome: 'cao-caramelo' | 'cao-deitado' | 'arara-vermelha' | 'papagaio' | 'tucunare', tamanho = 1): Bicho {
  const grupo = new THREE.Group();
  const m = movel(nome);
  m.rotation.y = Math.PI / 2; // no Blender, a frente é +z
  m.scale.setScalar(tamanho);
  grupo.add(m);
  return { grupo, rabo: pecaDe(m, 'rabo'), cabeca: nome === 'tucunare' ? undefined : pecaDe(m, 'cabeca') };
}
