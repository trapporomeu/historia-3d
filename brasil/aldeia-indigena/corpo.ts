/**
 * O corpo de quem anda em primeira pessoa, vestido como o personagem escolhido
 * (avatar.ts): os braços e as mãos ficam sempre na parte de baixo da tela
 * (presos na câmera) e balançam ao andar; a aba do chapéu ou do boné aparece
 * em cima; o tronco, as pernas e os pés acompanham para onde se olha e
 * aparecem quando se olha para baixo.
 */
import * as THREE from 'three';
import { aoMudarAvatar, avatar, type Avatar } from './avatar';

const mat = (cor: string, porCima = false): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, depthTest: !porCima });

// Onde ficam os braços, no espaço da câmera (dentro da visão, na parte de baixo).
const BX = 0.21;
const BY = -0.15;
const BZ = -0.36;
const OURO = '#d4a23a';
const PALHA = '#d8c27a';

export interface Corpo {
  /** O tronco e as pernas (vai na cena). */
  grupo: THREE.Group;
  /** Os braços e a aba do chapéu (vão presos na câmera). */
  bracos: THREE.Group;
  mostrar(sim: boolean): void;
  /**
   * olho: onde estão os olhos; frente: para onde se olha (no chão); andou: metros
   * andados neste quadro; olhos: altura dos olhos acima do chão.
   */
  quadro(olho: THREE.Vector3, frente: THREE.Vector3, andou: number, olhos: number, parado: boolean): void;
}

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

  /** Monta tudo de novo com a roupa do personagem. */
  const vestir = (a: Avatar): void => {
    for (const g of [bracoE, bracoD, aba, corpo, ...pernas]) esvaziar(g);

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
      const mao = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.11), mat(a.pele, true));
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
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.55, 10), mat(a.camisa));
    tronco.position.set(0, 1.08, 0.2);
    corpo.add(tronco);
    if (a.colar) {
      const colar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20), mat(OURO));
      colar.rotation.x = -Math.PI / 2 + 0.5;
      colar.position.set(0, 1.33, 0.14);
      corpo.add(colar);
    }
    const cintura = a.baixo === 'saia' ? a.corBaixo : '#4a3626';
    const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.06, 10), mat(cintura));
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
      pe.position.set(0, -0.79, -0.1);
      quadril.add(coxa, canela, pe);
      corpo.add(quadril);
    });
    // Não é tocável: só aparece.
    grupo.traverse((o) => (o.raycast = () => {}));
    bracos.traverse((o) => (o.raycast = () => {}));
  };
  vestir(avatar());
  aoMudarAvatar(vestir);

  let fase = 0;
  let balanco = 0;
  const mostrar = (sim: boolean): void => {
    grupo.visible = sim;
    bracos.visible = sim;
  };
  mostrar(false);

  return {
    grupo,
    bracos,
    mostrar,
    quadro: (olho, frente, andou, olhos, parado) => {
      const escala = olhos / 1.6;
      corpo.scale.setScalar(escala);
      grupo.position.set(olho.x, olho.y - olhos, olho.z);
      grupo.rotation.y = Math.atan2(-frente.x, -frente.z);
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
    },
  };
}
