/**
 * O corpo de quem anda em primeira pessoa, vestido como o personagem escolhido
 * (avatar.ts): os braços e as mãos ficam sempre na parte de baixo da tela
 * (presos na câmera) e balançam ao andar; a aba do chapéu ou do boné aparece
 * em cima; o tronco, as pernas e os pés acompanham para onde se olha e
 * aparecem quando se olha para baixo. Visto de fora (a câmera sai do olho ao
 * deitar e ao sentar, para mostrar o corpo se ajeitando), ganha cabeça,
 * cabelo, chapéu e braços, e cada pose (de pé, sentado, deitado) vira uma Pose
 * que dá para misturar com outra, quadro a quadro.
 */
import * as THREE from 'three';
import { aoMudarAvatar, avatar, type Avatar } from './avatar';

const mat = (cor: string, porCima = false): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, depthTest: !porCima });

// Onde ficam os braços, no espaço da câmera (dentro da visão, na parte de baixo).
const BX = 0.21;
const BY = -0.15;
const BZ = -0.36;
/** Deitado, quanto a cabeça fica mais alta que os pés (radianos). */
const INCLINADO = 0.18;
const OURO = '#d4a23a';
const PALHA = '#d8c27a';

/** De pé (andando), sentado num banco ou cadeira, ou deitado numa rede, cama ou esteira. */
export type Postura = 'pe' | 'sentado' | 'deitado';

/** Onde e como o corpo está: dá para misturar duas (misturarPoses) numa animação. */
export interface Pose {
  /** Onde fica o pé do corpo (a origem do grupo, embaixo dos olhos de quem está de pé). */
  posicao: THREE.Vector3;
  giro: THREE.Quaternion;
  /** 0: pernas retas; 1: sentado (coxas para a frente, canelas para baixo). */
  dobra: number;
  /** 1: corpo redondo; 0,55: achatado, deitado. */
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
  return { posicao: pes.clone(), giro: giroPara(frente), dobra: 0, achata: 1, passo: 0, fase: 0, olhos };
}

/** Sentado com os olhos em `olho`, de frente para `frente`. */
export function poseSentado(olho: THREE.Vector3, frente: THREE.Vector3, olhos: number): Pose {
  return { posicao: new THREE.Vector3(olho.x, olho.y - olhos, olho.z), giro: giroPara(frente), dobra: 1, achata: 1, passo: 0, fase: 0, olhos };
}

/** Deitado de costas com os olhos em `olho`; `frente` vai da cabeça para os pés. */
export function poseDeitado(olho: THREE.Vector3, frente: THREE.Vector3, olhos: number): Pose {
  const e = olhos / 1.6;
  // A cabeça um pouco mais alta (como num travesseiro), para os pés aparecerem por cima do peito;
  // os olhos ficam um pouco acima e para trás do pescoço do boneco.
  const giro = giroPara(frente, Math.PI / 2 - INCLINADO);
  const noCorpo = new THREE.Vector3(0, olhos + 0.16 * e, -0.08 * e).applyQuaternion(giro);
  return { posicao: olho.clone().sub(noCorpo), giro, dobra: 0, achata: 0.55, passo: 0, fase: 0, olhos };
}

/** O meio do caminho entre duas poses (t de 0 a 1). */
export function misturarPoses(a: Pose, b: Pose, t: number): Pose {
  return {
    posicao: a.posicao.clone().lerp(b.posicao, t),
    giro: a.giro.clone().slerp(b.giro, t),
    dobra: a.dobra + (b.dobra - a.dobra) * t,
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
   * para os pés.
   */
  quadro(olho: THREE.Vector3, frente: THREE.Vector3, andou: number, olhos: number, parado: boolean, postura?: Postura): void;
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
export const UMA_MAO = 0.1;
/** Até onde as mãos se abrem para os lados. */
const ABRE = 0.36;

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

export function criarCorpo(): Corpo {
  const bracos = new THREE.Group();
  const bracoE = new THREE.Group();
  const bracoD = new THREE.Group();
  const aba = new THREE.Group();
  bracos.add(bracoE, bracoD, aba);
  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  grupo.add(corpo);
  const pernas = [new THREE.Group(), new THREE.Group()];
  // Só para quando a câmera olha de fora: cabeça (com cabelo, chapéu, óculos) e braços.
  const cabeca = new THREE.Group();
  const bracosFora = [new THREE.Group(), new THREE.Group()];
  let deFora = false;
  /** O joelho de cada perna (dobra ao sentar). */
  let joelhos: THREE.Group[] = [];

  /** Monta tudo de novo com a roupa do personagem. */
  const vestir = (a: Avatar): void => {
    for (const g of [bracoE, bracoD, aba, corpo, ...pernas, cabeca, ...bracosFora]) esvaziar(g);
    corpo.add(cabeca, ...bracosFora);

    // ----- Braços, no espaço da câmera (olhando para -z) -----
    const braco = (g: THREE.Group, lado: number): void => {
      // A manga sai de baixo da tela e vai para a frente; a mão fica na ponta.
      // Com manga curta, o antebraço (a metade da frente) é pele.
      const antebraco = a.mangasCompridas ? a.camisa : a.pele;
      const atras = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.21, 8), mat(a.camisa, true));
      atras.rotation.x = -Math.PI / 2 + 0.35;
      atras.position.set(0, 0.015, 0.2);
      const frente = new THREE.Mesh(new THREE.CylinderGeometry(a.mangasCompridas ? 0.045 : 0.04, 0.05, 0.22, 8), mat(antebraco, true));
      frente.rotation.x = -Math.PI / 2 + 0.35;
      frente.position.set(0, -0.055, 0.0);
      const pulso = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.12, 8), mat(a.pele, true));
      pulso.rotation.x = -Math.PI / 2 + 0.35;
      pulso.position.set(0, -0.09, -0.15);
      const mao = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 1), mat(a.pele, true));
      mao.scale.set(0.9, 0.6, 1.15);
      mao.position.set(0, -0.11, -0.24);
      mao.rotation.set(0.35, 0, lado * 0.25);
      const dedao = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.06), mat(a.pele, true));
      dedao.position.set(-lado * 0.05, -0.1, -0.22);
      g.add(atras, frente, pulso, mao, dedao);
      if (a.pulseira && lado > 0) {
        const pulseira = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0055, 6, 20), mat(OURO, true));
        pulseira.position.set(0, -0.075, -0.1);
        pulseira.rotation.x = 0.35;
        g.add(pulseira);
      }
      g.position.set(lado * BX, BY, BZ);
      g.rotation.y = lado * 0.12;
    };
    braco(bracoE, -1);
    braco(bracoD, 1);
    // Desenhados depois do que está na mão, para as mãos aparecerem segurando.
    for (const g of [bracoE, bracoD]) g.traverse((o) => (o.renderOrder = 10));

    // ----- Aba do chapéu ou do boné, em cima da visão -----
    if (a.cabeca === 'chapeu' || a.cabeca === 'chapeu-palha') {
      const m = mat(a.cabeca === 'chapeu-palha' ? PALHA : a.corCabeca, true);
      m.side = THREE.DoubleSide;
      const anel = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.42, 32), m);
      anel.rotation.x = -Math.PI / 2;
      anel.position.set(0, 0.085, 0.02);
      aba.add(anel);
    } else if (a.cabeca === 'bone') {
      const m = mat(a.corCabeca, true);
      m.side = THREE.DoubleSide;
      const pala = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16, 0, Math.PI), m);
      pala.rotation.x = -Math.PI / 2 + 0.1;
      pala.position.set(0, 0.032, -0.05);
      aba.add(pala);
    }
    aba.traverse((o) => (o.renderOrder = 10));

    // ----- Tronco, pernas e pés (feitos para olhos a 1,6 m; a escala acompanha) -----
    const tronco = new THREE.Mesh(
      // Tronco de ovo, como o dos bonecos (gente.ts).
      new THREE.LatheGeometry(
        [[0.001, -0.29], [0.13, -0.27], [0.18, -0.16], [0.192, -0.06], [0.178, 0.08], [0.125, 0.22], [0.001, 0.28]].map(([x, y]) => new THREE.Vector2(x, y)),
        12,
      ),
      mat(a.camisa),
    );
    tronco.position.set(0, 1.08, 0.2);
    tronco.scale.z = 0.92;
    corpo.add(tronco);
    if (a.colar) {
      const colar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20), mat(OURO));
      colar.rotation.x = -Math.PI / 2 + 0.5;
      colar.position.set(0, 1.33, 0.14);
      corpo.add(colar);
    }
    const cintura = a.baixo === 'saia' ? a.corBaixo : '#4a3626';
    const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.15, 0.07, 12), mat(cintura));
    cinto.position.set(0, 0.83, 0.2);
    corpo.add(cinto);
    if (a.baixo === 'saia') {
      const saia = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.6, 12), mat(a.corBaixo));
      saia.position.set(0, 0.52, 0.18);
      corpo.add(saia);
    }
    [-0.085, 0.085].forEach((x, i) => {
      const quadril = pernas[i];
      quadril.position.set(x, 0.82, 0.17);
      // Calça: a perna toda na cor; bermuda: só em cima; saia: perna de pele.
      const cima = a.baixo === 'saia' ? a.pele : a.corBaixo;
      const baixo = a.baixo === 'calca' ? a.corBaixo : a.pele;
      const coxa = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.4, 8), mat(cima));
      coxa.position.y = -0.2;
      const canela = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.4, 8), mat(baixo));
      canela.position.y = -0.59;
      const pe = a.sapato
        ? new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), mat(a.sapato))
        : new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.22), mat(a.pele));
      // Canela e pé presos no joelho, para a perna dobrar ao sentar.
      const joelho = new THREE.Group();
      joelho.position.y = -0.4;
      canela.position.y = -0.19;
      pe.position.set(0, -0.39, -0.1);
      joelho.add(canela, pe);
      joelhos[i] = joelho;
      quadril.add(coxa, joelho);
      corpo.add(quadril);
    });

    // ----- Cabeça e braços do corpo (só visto de fora) -----
    const pele = mat(a.pele);
    const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8), pele);
    pescoco.position.set(0, 1.39, 0.16);
    const rosto = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 2), pele);
    rosto.position.set(0, 1.5, 0.13);
    
    cabeca.add(pescoco, rosto);
    const escuro = mat('#2a1d16');
    for (const x of [-0.04, 0.04]) {
      const olho = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), escuro);
      olho.position.set(x, 1.52, 0.025);
      cabeca.add(olho);
    }
    const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 6), pele);
    nariz.rotation.x = -Math.PI / 2;
    nariz.position.set(0, 1.49, 0.005);
    const boca = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 4, 8, Math.PI), escuro);
    boca.position.set(0, 1.465, 0.016);
    boca.rotation.set(0.3, 0, Math.PI);
    cabeca.add(nariz, boca);
    // Cabelo: uma calota por cima, mais o que cada estilo tem.
    const corCabelo = mat(a.corCabelo);
    const calota = (r: number, ate: number): THREE.Mesh => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, ate), corCabelo);
      m.position.set(0, 1.52, 0.15);
      m.rotation.x = 0.35; // a frente é -z: assim a testa fica livre
      return m;
    };
    if (a.cabelo === 'curto') cabeca.add(calota(0.124, Math.PI * 0.5));
    if (a.cabelo === 'cacheado') {
      const c = calota(0.15, Math.PI * 0.58);
      c.position.y = 1.53;
      cabeca.add(c);
    }
    if (a.cabelo === 'comprido' || a.cabelo === 'coque' || a.cabelo === 'trancas') cabeca.add(calota(0.126, Math.PI * 0.55));
    if (a.cabelo === 'comprido') {
      const costas = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.06), corCabelo);
      costas.position.set(0, 1.36, 0.25);
      cabeca.add(costas);
    }
    if (a.cabelo === 'coque') {
      const coque = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), corCabelo);
      coque.position.set(0, 1.6, 0.25);
      cabeca.add(coque);
    }
    if (a.cabelo === 'trancas') {
      for (const x of [-0.09, 0.09]) {
        const tranca = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.32, 6), corCabelo);
        tranca.position.set(x, 1.32, 0.22);
        cabeca.add(tranca);
      }
    }
    // O que vai na cabeça.
    if (a.cabeca === 'chapeu' || a.cabeca === 'chapeu-palha') {
      const m = mat(a.cabeca === 'chapeu-palha' ? PALHA : a.corCabeca);
      const copa = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.11, 14), m);
      copa.position.set(0, 1.66, 0.13);
      const abaFora = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.015, 24), m);
      abaFora.position.set(0, 1.6, 0.13);
      cabeca.add(copa, abaFora);
    } else if (a.cabeca === 'bone' || a.cabeca === 'lenco') {
      const m = mat(a.corCabeca);
      const topo = new THREE.Mesh(new THREE.SphereGeometry(0.127, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), m);
      topo.position.set(0, 1.53, 0.13);
      cabeca.add(topo);
      if (a.cabeca === 'bone') {
        const pala = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.11), m);
        pala.position.set(0, 1.55, -0.02);
        cabeca.add(pala);
      }
    }
    if (a.oculos) {
      for (const x of [-0.043, 0.043]) {
        const lente = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 14), escuro);
        lente.position.set(x, 1.52, 0.012);
        cabeca.add(lente);
      }
    }
    // Braços pendurados nos ombros (giram no ombro).
    [-1, 1].forEach((lado, i) => {
      const g = bracosFora[i];
      g.position.set(lado * 0.2, 1.31, 0.2);
      const cima = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.3, 8), mat(a.camisa));
      cima.position.y = -0.15;
      const baixoBraco = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.038, 0.27, 8), mat(a.mangasCompridas ? a.camisa : a.pele));
      baixoBraco.position.y = -0.43;
      const maoFora = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 1), pele);
      maoFora.position.y = -0.61;
      const ombro = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), mat(a.camisa));
      ombro.position.x = -lado * 0.015;
      g.add(ombro, cima, baixoBraco, maoFora);
      g.rotation.z = lado * 0.08;
    });
    cabeca.visible = deFora;
    for (const b of bracosFora) b.visible = deFora;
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
    const s = Math.sin(p.fase) * p.passo;
    pernas[0].rotation.x = p.dobra * (Math.PI / 2) + s * 0.55;
    pernas[1].rotation.x = p.dobra * (Math.PI / 2) - s * 0.55;
    for (const j of joelhos) j.rotation.x = -p.dobra * (Math.PI / 2);
    // Braços: balançam ao contrário das pernas; sentado, as mãos vão para o colo.
    bracosFora[0].rotation.x = -s * 0.5 + p.dobra * 0.7;
    bracosFora[1].rotation.x = s * 0.5 + p.dobra * 0.7;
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
      cabeca.visible = sim;
      for (const b of bracosFora) b.visible = sim;
      bracos.visible = visivel && !sim;
    },
    quadro: (olho, frente, andou, olhos, parado, postura = 'pe') => {
      // O tranco das mãos (fogo) vai passando.
      bracos.position.set(0, -0.07 * assusta, 0.16 * assusta);
      assusta = assusta < 0.01 ? 0 : assusta * 0.9;
      const escala = olhos / 1.6;
      corpo.scale.setScalar(escala);
      // Descansando, os braços saem da frente da visão (dá para olhar o teto, o céu).
      bracos.visible = visivel && postura === 'pe' && !deFora;
      if (postura === 'deitado') {
        posar(poseDeitado(olho, frente, olhos));
        balanco = 0;
        return;
      }
      if (postura === 'sentado') {
        // Coxas para a frente, canelas para baixo.
        posar(poseSentado(olho, frente, olhos));
        balanco = 0;
        return;
      }
      grupo.rotation.set(0, Math.atan2(-frente.x, -frente.z), 0, 'YXZ');
      grupo.position.set(olho.x, olho.y - olhos, olho.z);
      for (const j of joelhos) j.rotation.x = 0;
      fase += andou * 5.5;
      // O balanço cresce quando se anda e some aos poucos ao parar.
      balanco += ((andou > 0.0005 && !parado ? 1 : 0) - balanco) * 0.15;
      const s = Math.sin(fase) * balanco;
      pernas[0].rotation.x = s * 0.55;
      pernas[1].rotation.x = -s * 0.55;
      bracoE.position.y = BY + Math.abs(Math.cos(fase)) * 0.012 * balanco;
      bracoD.position.y = BY + Math.abs(Math.sin(fase)) * 0.012 * balanco;
      bracoE.position.z = BZ + s * 0.03;
      bracoD.position.z = BZ - s * 0.03;
      // Segurando: larga, as mãos se abrem até os lados dela; pequena, a direita vem para o meio.
      // (A mão fica 3 cm para dentro do ombro, pelo giro do braço.)
      const dentro = MAO_X - BX;
      if (pega === null) {
        bracoE.position.x = -BX;
        bracoD.position.x = BX;
      } else if (pega >= UMA_MAO) {
        const x = Math.min(pega + 0.02, ABRE);
        bracoE.position.x = -(x - dentro);
        bracoD.position.x = x - dentro;
      } else {
        bracoE.position.x = -BX;
        bracoD.position.x = BX - 0.04;
      }
    },
  };
}
