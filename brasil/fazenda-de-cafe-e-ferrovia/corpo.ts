/**
 * O corpo de quem anda em primeira pessoa: os braços e as mãos ficam sempre na
 * parte de baixo da tela (presos na câmera) e balançam ao andar; o tronco, as
 * pernas e os pés acompanham para onde se olha e aparecem quando se olha para
 * baixo.
 */
import * as THREE from 'three';

const mat = (cor: string, porCima = false): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true, depthTest: !porCima });

const PELE = '#b97f58';
// Onde ficam os braços, no espaço da câmera (dentro da visão, na parte de baixo).
const BX = 0.21;
const BY = -0.15;
const BZ = -0.36;
const CAMISA = '#d9cdb0';
const CALCA = '#6d6250';
const SAPATO = '#3a2a1e';

export interface Corpo {
  /** O tronco e as pernas (vai na cena). */
  grupo: THREE.Group;
  /** Os braços (vão presos na câmera). */
  bracos: THREE.Group;
  mostrar(sim: boolean): void;
  /**
   * olho: onde estão os olhos; frente: para onde se olha (no chão); andou: metros
   * andados neste quadro; olhos: altura dos olhos acima do chão.
   */
  quadro(olho: THREE.Vector3, frente: THREE.Vector3, andou: number, olhos: number, parado: boolean): void;
}

export function criarCorpo(): Corpo {
  // ----- Braços, no espaço da câmera (olhando para -z) -----
  const bracos = new THREE.Group();
  const braco = (lado: number): THREE.Group => {
    const g = new THREE.Group();
    // A manga sai de baixo da tela e vai para a frente; a mão fica na ponta.
    const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), mat(CAMISA, true));
    manga.rotation.x = -Math.PI / 2 + 0.35;
    manga.position.set(0, -0.02, 0.1);
    const pulso = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.12, 8), mat(PELE, true));
    pulso.rotation.x = -Math.PI / 2 + 0.35;
    pulso.position.set(0, -0.09, -0.15);
    const mao = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.11), mat(PELE, true));
    mao.position.set(0, -0.11, -0.24);
    mao.rotation.set(0.35, 0, lado * 0.25);
    const dedao = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.06), mat(PELE, true));
    dedao.position.set(-lado * 0.05, -0.1, -0.22);
    g.add(manga, pulso, mao, dedao);
    g.position.set(lado * BX, BY, BZ);
    g.rotation.y = lado * 0.12;
    // Por cima de tudo: o braço nunca entra na parede.
    g.traverse((o) => (o.renderOrder = 10));
    bracos.add(g);
    return g;
  };
  const bracoE = braco(-1);
  const bracoD = braco(1);

  // ----- Tronco, pernas e pés (feitos para olhos a 1,6 m; a escala acompanha) -----
  const grupo = new THREE.Group();
  const corpo = new THREE.Group();
  grupo.add(corpo);
  const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.55, 10), mat(CAMISA));
  tronco.position.set(0, 1.08, 0.2);
  const cinto = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.06, 10), mat('#4a3626'));
  cinto.position.set(0, 0.83, 0.2);
  corpo.add(tronco, cinto);
  const pernas: THREE.Group[] = [];
  for (const x of [-0.085, 0.085]) {
    const quadril = new THREE.Group();
    quadril.position.set(x, 0.82, 0.17);
    const perna = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.78, 8), mat(CALCA));
    perna.position.y = -0.39;
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), mat(SAPATO));
    pe.position.set(0, -0.79, -0.1);
    quadril.add(perna, pe);
    corpo.add(quadril);
    pernas.push(quadril);
  }
  // Não é tocável nem faz sombra no toque: só aparece.
  grupo.traverse((o) => (o.raycast = () => {}));
  bracos.traverse((o) => (o.raycast = () => {}));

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
