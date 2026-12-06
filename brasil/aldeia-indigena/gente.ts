/**
 * Pessoas e animais da aldeia, em estilo simples (bonequinhos de formas
 * básicas). Cada boneco tem os próprios materiais, para acender sozinho
 * quando é escolhido. Tudo fora de escala: as pessoas e os bichos estão
 * maiores do que seriam ao lado das casas, para dar para ver.
 */
import * as THREE from 'three';

const mat = (cor: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, ...extra });

function malha(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  return me;
}

export interface Boneco {
  grupo: THREE.Group;
  /** Parte já na escala da pessoa: prenda aqui cocar, cesto etc. */
  corpo: THREE.Group;
  bracoE: THREE.Group;
  bracoD: THREE.Group;
  /** Ponta da mão direita/esquerda, para prender objetos. */
  maoD: THREE.Group;
  maoE: THREE.Group;
  altura: number;
}

export interface OpcoesBoneco {
  altura?: number;
  pele?: string;
  /** Faixa de pintura no corpo (ex.: urucum, vermelho; jenipapo, preto-azulado). */
  pintura?: string;
  /** Tanga, saia ou cinto. */
  roupa?: string;
  /** Franja reta (cabelo comum entre os povos do Alto Xingu). */
  franja?: boolean;
}

/** Pessoa: pernas, tronco, cabeça com cabelo e braços que giram no ombro. Base no chão (y = 0). */
export function boneco(o: OpcoesBoneco = {}): Boneco {
  const altura = o.altura ?? 1.45;
  const pele = mat(o.pele ?? '#8a5a3c');
  const cabelo = mat('#1d1712');
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  corpo.scale.setScalar(altura);
  g.add(corpo);

  for (const x of [-0.075, 0.075]) corpo.add(malha(new THREE.CylinderGeometry(0.06, 0.055, 0.46, 6), pele, x, 0.23, 0));
  corpo.add(malha(new THREE.CylinderGeometry(0.155, 0.13, 0.42, 8), pele, 0, 0.66, 0));
  if (o.pintura) corpo.add(malha(new THREE.CylinderGeometry(0.16, 0.15, 0.09, 8), mat(o.pintura), 0, 0.72, 0));
  if (o.roupa) corpo.add(malha(new THREE.CylinderGeometry(0.15, 0.16, 0.1, 8), mat(o.roupa), 0, 0.46, 0));
  corpo.add(malha(new THREE.SphereGeometry(0.13, 10, 8), pele, 0, 1.0, 0));
  // Cabelo: calota preta em cima da cabeça (e franja na testa, se pedir).
  const topo = malha(new THREE.SphereGeometry(0.138, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), cabelo, 0, 1.01, -0.005);
  corpo.add(topo);
  if (o.franja) {
    const f = malha(new THREE.BoxGeometry(0.22, 0.05, 0.04), cabelo, 0, 1.07, 0.115);
    corpo.add(f);
  }

  const braco = (lado: number): [THREE.Group, THREE.Group] => {
    const ombro = new THREE.Group();
    ombro.position.set(lado * 0.2, 0.84, 0);
    ombro.add(malha(new THREE.CylinderGeometry(0.045, 0.04, 0.42, 6), pele, 0, -0.21, 0));
    const mao = new THREE.Group();
    mao.position.y = -0.42;
    ombro.add(mao);
    corpo.add(ombro);
    return [ombro, mao];
  };
  const [bracoE, maoE] = braco(-1);
  const [bracoD, maoD] = braco(1);
  return { grupo: g, corpo, bracoE, bracoD, maoE, maoD, altura };
}

/** Arco de caça/pesca (um arco de toro fino com a corda). */
export function arco(tamanho: number, cor = '#6b4a2b'): THREE.Group {
  const g = new THREE.Group();
  const madeira = new THREE.Mesh(new THREE.TorusGeometry(tamanho / 2, 0.018, 4, 20, Math.PI * 0.55), mat(cor));
  madeira.rotation.z = Math.PI / 2 - Math.PI * 0.275;
  const corda = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, tamanho * 0.88, 3), mat('#e8dcc0'));
  corda.position.x = (tamanho / 2) * Math.cos(Math.PI * 0.275);
  g.add(madeira, corda);
  return g;
}

/** Cocar simples: aro com penas em pé. */
export function cocar(cores: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.025, 4, 14), mat(cores[0])));
  g.children[0].rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pena = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 4), mat(cores[i % cores.length]));
    pena.position.set(Math.cos(a) * 0.14, 0.09, Math.sin(a) * 0.14);
    pena.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    g.add(pena);
  }
  return g;
}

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
