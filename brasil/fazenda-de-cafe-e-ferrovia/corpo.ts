/**
 * O corpo de quem anda em primeira pessoa, vestido como o personagem escolhido
 * (avatar.ts) com as mesmas peças das outras pessoas da cena (vestir.ts). Os
 * braços ficam sempre na parte de baixo da tela (presos na câmera) e balançam
 * ao andar; a aba do chapéu ou do boné aparece em cima; o tronco, as pernas e
 * os pés acompanham para onde se olha e aparecem quando se olha para baixo.
 * Visto de fora (a câmera sai do olho ao deitar e ao sentar, para mostrar o
 * corpo se ajeitando), aparece a pessoa inteira, e cada pose (de pé, sentado,
 * deitado) vira uma Pose que dá para misturar com outra, quadro a quadro.
 */
import * as THREE from 'three';
import { aoMudarAvatar, avatar, escurecer, type Avatar } from './avatar';
import { vestir as criarPessoa } from './pessoa';
import type { Pessoa, Visual } from './vestir';

const mat = (cor: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true });

/** Deitado, quanto a cabeça fica mais alta que os pés (radianos). */
const INCLINADO = 0.18;
const OURO = '#d4a23a';
const PALHA = '#d9c07a';
/** Altura da pessoa que tem os olhos a 1,6 m, e quanto o corpo fica atrás deles. */
const ALTURA = 1.77;
const ATRAS = 0.17;

/** De pé (andando), sentado num banco ou cadeira, ou deitado numa rede, cama ou esteira. */
export type Postura = 'pe' | 'sentado' | 'deitado';

/** Onde e como o corpo está: dá para misturar duas (misturarPoses) numa animação. */
export interface Pose {
  /** Onde fica o pé do corpo (a origem do grupo, embaixo dos olhos de quem está de pé). */
  posicao: THREE.Vector3;
  giro: THREE.Quaternion;
  /** 0: pernas retas; 1: sentado (coxas para a frente, canelas para baixo). */
  dobra: number;
  /** Sentado em banco baixo, quanto o joelho sobe para o pé ficar no chão (radianos). */
  sobe: number;
  /** 1: corpo redondo; 0,8: um pouco achatado, deitado. */
  achata: number;
  /** 0: parado; 1: andando (as pernas e os braços balançam com a fase). */
  passo: number;
  fase: number;
  /** Altura dos olhos de pé (a escala do corpo). */
  olhos: number;
}

const giroPara = (frente: THREE.Vector3, inclina = 0): THREE.Quaternion =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(inclina, Math.atan2(-frente.x, -frente.z), 0, 'YXZ'));

/** De pé, com os pés em `pes`, olhando para `frente` (no chão). */
export function poseDePe(pes: THREE.Vector3, frente: THREE.Vector3, olhos: number): Pose {
  return { posicao: pes.clone(), giro: giroPara(frente), dobra: 0, sobe: 0, achata: 1, passo: 0, fase: 0, olhos };
}

/** Sentado com os olhos em `olho`, de frente para `frente`, num assento a `assento` metros do chão. */
export function poseSentado(olho: THREE.Vector3, frente: THREE.Vector3, olhos: number, assento = 0.45): Pose {
  // A coxa tem 33 cm e 8 de raio; a canela vai do joelho (42 cm) ao chão.
  const sobe = Math.asin(THREE.MathUtils.clamp((0.42 - (assento * 1.6) / olhos - 0.084) / 0.335, -0.3, 0.9));
  return { posicao: new THREE.Vector3(olho.x, olho.y - olhos, olho.z), giro: giroPara(frente), dobra: 1, sobe, achata: 1, passo: 0, fase: 0, olhos };
}

/** Deitado de costas com os olhos em `olho`; `frente` vai da cabeça para os pés. */
export function poseDeitado(olho: THREE.Vector3, frente: THREE.Vector3, olhos: number): Pose {
  const e = olhos / 1.6;
  // A cabeça um pouco mais alta (como num travesseiro), para os pés aparecerem por cima do peito;
  // os olhos ficam um pouco acima e para trás do pescoço do boneco.
  const giro = giroPara(frente, Math.PI / 2 - INCLINADO);
  const noCorpo = new THREE.Vector3(0, olhos + 0.16 * e, -0.08 * e).applyQuaternion(giro);
  return { posicao: olho.clone().sub(noCorpo), giro, dobra: 0, sobe: 0, achata: 0.8, passo: 0, fase: 0, olhos };
}

/** O meio do caminho entre duas poses (t de 0 a 1). */
export function misturarPoses(a: Pose, b: Pose, t: number): Pose {
  return {
    posicao: a.posicao.clone().lerp(b.posicao, t),
    giro: a.giro.clone().slerp(b.giro, t),
    dobra: a.dobra + (b.dobra - a.dobra) * t,
    sobe: a.sobe + (b.sobe - a.sobe) * t,
    achata: a.achata + (b.achata - a.achata) * t,
    passo: a.passo + (b.passo - a.passo) * t,
    fase: a.fase + (b.fase - a.fase) * t,
    olhos: a.olhos + (b.olhos - a.olhos) * t,
  };
}

export interface Corpo {
  /** O tronco e as pernas (vai na cena). */
  grupo: THREE.Group;
  /** Os braços e a aba do chapéu (vão presos na câmera). */
  bracos: THREE.Group;
  mostrar(sim: boolean): void;
  /**
   * olho: onde estão os olhos; frente: para onde se olha (no chão); andou: metros
   * andados neste quadro; olhos: altura dos olhos acima do chão (de pé).
   * Sentado, frente é para onde o assento está virado; deitado, é da cabeça
   * para os pés. `assento`: altura dele acima do chão.
   */
  quadro(olho: THREE.Vector3, frente: THREE.Vector3, andou: number, olhos: number, parado: boolean, postura?: Postura, assento?: number): void;
  /** Põe o corpo nesta pose (numa animação, com a câmera de fora). */
  posar(p: Pose): void;
  /** Visto de fora: aparecem a cabeça e os braços do corpo, e somem os da câmera. */
  deFora(sim: boolean): void;
  /** As mãos dão um tranco para trás (encostou no fogo). */
  susto(): void;
  /**
   * Segurando algo de meia largura `meia` (metros): coisa larga vai com as duas
   * mãos, uma de cada lado; coisa pequena, na palma da direita. null: mãos livres.
   */
  segurar(meia: number | null): void;
}

/** Onde fica cada mão, no espaço da câmera, com os braços parados. */
export const MAO_Y = -0.26;
export const MAO_Z = -0.6;
export const MAO_X = 0.18;
/** Coisa mais estreita que isso (meia largura) vai numa mão só. */
export const UMA_MAO = 0.15;
/** Até onde as mãos se abrem para os lados. */
export const ABRE = 0.36;

/** Tira o que havia (liberando a memória da placa de vídeo). */
function esvaziar(g: THREE.Object3D): void {
  for (const filho of [...g.children]) {
    filho.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    g.remove(filho);
  }
}

/** O personagem escolhido, nas peças do guarda-roupa. */
export function visualDoAvatar(a: Avatar): Visual {
  const CABELOS = { careca: undefined, curto: 'curto', cacheado: 'cacheado', comprido: 'comprido', coque: 'coque', trancas: 'trancas' } as const;
  const CHAPEUS = { nada: undefined, 'chapeu-palha': 'palha', chapeu: 'feltro', bone: 'bone', lenco: 'lenco' } as const;
  return {
    altura: ALTURA,
    manga: a.mangasCompridas ? 'comprida' : 'curta',
    perna: a.baixo === 'calca' ? 'comprida' : a.baixo === 'bermuda' ? 'bermuda' : 'descoberta',
    pe: a.sapato ? 'sapato' : 'descalco',
    cabelo: CABELOS[a.cabelo],
    chapeu: CHAPEUS[a.cabeca],
    pecas: [...(a.baixo === 'saia' ? ['saia-media'] : []), ...(a.oculos ? ['oculos'] : []), ...(a.colar ? ['colar'] : []), ...(a.pulseira ? ['pulseira'] : [])],
    cores: {
      pele: a.pele,
      camisa: a.camisa,
      detalhe: escurecer(a.camisa, 0.14),
      calca: a.corBaixo,
      cabelo: a.corCabelo,
      chapeu: a.cabeca === 'chapeu-palha' ? PALHA : a.corCabeca,
      colar: OURO,
      pulseira: OURO,
      ...(a.sapato ? { sapato: a.sapato } : {}),
    },
  };
}

/** Tubo de pontas redondas entre dois pontos. */
function tubo(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material): THREE.Mesh {
  const t = new THREE.Mesh(new THREE.CapsuleGeometry(r, a.distanceTo(b), 2, 8), m);
  t.position.copy(a).lerp(b, 0.5);
  t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return t;
}

export function criarCorpo(): Corpo {
  const bracos = new THREE.Group();
  // Cada braço tem a mão na origem: mexer no grupo é mexer na mão.
  const bracoE = new THREE.Group();
  const bracoD = new THREE.Group();
  const aba = new THREE.Group();
  bracos.add(bracoE, bracoD, aba);
  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  grupo.add(corpo);
  /** Quem se vê de fora e, em primeira pessoa, só o tronco e as pernas. */
  let inteira: Pessoa | null = null;
  let semCabeca: Pessoa | null = null;
  let deFora = false;

  const mostrarCerta = (): void => {
    if (inteira) inteira.grupo.visible = deFora;
    if (semCabeca) semCabeca.grupo.visible = !deFora;
  };

  /** Dobra as pernas (0 a 1) e balança pernas e braços com o passo (−1 a 1). */
  const dobrar = (dobra: number, s: number, sobe = 0): void => {
    for (const p of [inteira, semCabeca]) {
      if (!p) continue;
      const o = p.ossos;
      const meia = Math.PI / 2;
      // A bola do quadril é mais baixa que os olhos supõem: sentada, a pessoa sobe um pouco.
      p.grupo.position.y = dobra * 0.135;
      for (const [l, k] of [['e', 1], ['d', -1]] as const) {
        o[`coxa_${l}`].rotation.x = -dobra * meia - sobe - k * s * 0.55;
        o[`canela_${l}`].rotation.x = dobra * meia + sobe + Math.max(0, -k * s) * 0.5;
        // Braços: ao contrário das pernas; sentada, as mãos vão para o colo.
        o[`braco_${l}`].rotation.set(k * s * 0.5 - dobra * 0.35, 0, k * 0.07);
        o[`antebraco_${l}`].rotation.x = -0.08 - dobra * 0.75;
      }
    }
  };

  /** Monta tudo de novo com a roupa do personagem. */
  const vestir = (a: Avatar): void => {
    for (const g of [bracoE, bracoD, aba]) esvaziar(g);
    for (const p of [inteira, semCabeca]) {
      p?.grupo.removeFromParent();
      p?.jogarFora();
    }
    const v = visualDoAvatar(a);
    inteira = criarPessoa(v);
    inteira.expressao('sorriso');
    semCabeca = criarPessoa({ ...v, so: ['tronco', 'perna', 'pe'], cabelo: undefined, chapeu: undefined, pecas: v.pecas!.filter((p) => p.startsWith('saia')) });
    for (const p of [inteira, semCabeca]) {
      // A câmera olha para -z e as pessoas são feitas olhando para +z.
      p.grupo.rotation.y = Math.PI;
      p.grupo.position.z = ATRAS;
      p.corpo.castShadow = false;
      corpo.add(p.grupo);
    }
    dobrar(0, 0);

    // ----- Braços, no espaço da câmera (olhando para -z) -----
    for (const [g, lado] of [[bracoE, -1], [bracoD, 1]] as const) {
      // O cotovelo fica fora da tela, embaixo e para o lado; na tela entram o antebraço e a mão, uma bola facetada.
      const cotovelo = new THREE.Vector3(lado * 0.12, -0.17, 0.3);
      const punho = cotovelo.clone().multiplyScalar(0.08);
      g.add(tubo(punho, cotovelo, 0.043, mat(a.mangasCompridas ? a.camisa : a.pele)));
      const anel = (em: number, r: number, h: number, cor: string): void => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), mat(cor));
        c.position.copy(cotovelo).multiplyScalar(em);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cotovelo.clone().normalize());
        g.add(c);
      };
      if (a.mangasCompridas) anel(0.2, 0.0485, 0.045, escurecer(a.camisa, 0.14));
      if (a.pulseira && lado > 0) anel(a.mangasCompridas ? 0.12 : 0.2, 0.047, 0.016, OURO);
      const mao = new THREE.Mesh(new THREE.IcosahedronGeometry(0.052, 1), mat(a.pele));
      mao.rotation.set(0.4, lado * 0.3, 0.2);
      g.add(mao);
      g.position.set(lado * MAO_X, MAO_Y, MAO_Z);
    }

    // ----- Aba do chapéu ou do boné, em cima da visão -----
    if (a.cabeca === 'chapeu' || a.cabeca === 'chapeu-palha') {
      const m = mat(a.cabeca === 'chapeu-palha' ? PALHA : a.corCabeca);
      m.side = THREE.DoubleSide;
      const anel = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.42, 18), m);
      anel.rotation.x = -Math.PI / 2;
      anel.position.set(0, 0.085, 0.02);
      aba.add(anel);
    } else if (a.cabeca === 'bone') {
      const m = mat(a.corCabeca);
      m.side = THREE.DoubleSide;
      const pala = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12, 0, Math.PI), m);
      pala.rotation.x = -Math.PI / 2 + 0.1;
      pala.position.set(0, 0.032, -0.05);
      aba.add(pala);
    }
    mostrarCerta();
    // Não é tocável: só aparece.
    grupo.traverse((o) => (o.raycast = () => {}));
    bracos.traverse((o) => (o.raycast = () => {}));
  };
  vestir(avatar());
  aoMudarAvatar(vestir);

  let fase = 0;
  let balanco = 0;
  let visivel = false;
  const mostrar = (sim: boolean): void => {
    visivel = sim;
    grupo.visible = sim;
    bracos.visible = sim;
  };
  mostrar(false);

  const posar = (p: Pose): void => {
    const e = p.olhos / 1.6;
    corpo.scale.set(e, e, e * p.achata);
    grupo.quaternion.copy(p.giro);
    grupo.position.copy(p.posicao);
    dobrar(p.dobra, Math.sin(p.fase) * p.passo, p.sobe);
  };

  let assusta = 0;
  let pega: number | null = null;

  return {
    grupo,
    bracos,
    mostrar,
    posar,
    segurar: (meia) => {
      pega = meia;
    },
    susto: () => {
      assusta = 1;
    },
    deFora: (sim) => {
      deFora = sim;
      mostrarCerta();
      bracos.visible = visivel && !sim;
    },
    quadro: (olho, frente, andou, olhos, parado, postura = 'pe', assento) => {
      // O tranco das mãos (fogo) vai passando.
      bracos.position.set(0, -0.07 * assusta, 0.16 * assusta);
      assusta = assusta < 0.01 ? 0 : assusta * 0.9;
      // Descansando, os braços saem da frente da visão (dá para olhar o teto, o céu).
      bracos.visible = visivel && postura === 'pe' && !deFora;
      if (postura !== 'pe') {
        posar(postura === 'deitado' ? poseDeitado(olho, frente, olhos) : poseSentado(olho, frente, olhos, assento));
        balanco = 0;
        return;
      }
      corpo.scale.setScalar(olhos / 1.6);
      grupo.rotation.set(0, Math.atan2(-frente.x, -frente.z), 0, 'YXZ');
      grupo.position.set(olho.x, olho.y - olhos, olho.z);
      fase += andou * 5.5;
      // O balanço cresce quando se anda e some aos poucos ao parar.
      balanco += ((andou > 0.0005 && !parado ? 1 : 0) - balanco) * 0.15;
      const s = Math.sin(fase) * balanco;
      dobrar(0, s);
      // Segurando: larga, as mãos se abrem até os lados dela; pequena, a direita vem para o meio.
      const larga = pega !== null && pega >= UMA_MAO;
      const x = larga ? Math.min(pega! + 0.02, ABRE) : MAO_X;
      const xD = pega !== null && !larga ? MAO_X - 0.04 : x;
      bracoE.position.set(-x, MAO_Y + Math.abs(Math.cos(fase)) * 0.012 * balanco, MAO_Z + s * 0.03);
      bracoD.position.set(xD, MAO_Y + Math.abs(Math.sin(fase)) * 0.012 * balanco, MAO_Z - s * 0.03);
    },
  };
}
