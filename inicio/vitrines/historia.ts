/**
 * Vitrine de História: uma ampulheta exposta como peça de museu.
 * A areia escorre de verdade; o botão (ou um clique na peça) vira a ampulheta.
 * Ampulhetas aparecem em registros europeus desde o século XIV (o afresco de
 * Ambrogio Lorenzetti em Siena, de 1338, é um dos mais antigos) e foram muito
 * usadas nos navios para marcar os turnos de vigia e medir a velocidade.
 */
import * as THREE from 'three';
import type { Vitrine } from '../vitrine';
import { movimentoReduzido } from '../../nucleo/preferencias';

const DURACAO = 14; // segundos para a areia passar toda
const ALTURA_BULBO = 0.62;

export function montar(v: Vitrine): { virar(): void } {
  v.camera.position.set(0, 0.5, 6);
  v.camera.lookAt(0, 0, 0);
  v.inclinacao = { atual: 0.06, min: -0.2, max: 0.35 };

  // Luz de vitrine: foco quente de cima.
  const foco = new THREE.SpotLight(0xffe2b8, 40, 12, 0.5, 0.6, 1.2);
  foco.position.set(0.8, 4.5, 2.2);
  foco.target.position.set(0, 0, 0);
  v.scene.add(foco, foco.target);

  const madeira = new THREE.MeshPhysicalMaterial({ color: '#6e3f1f', roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const latao = new THREE.MeshStandardMaterial({ color: '#c9a04f', metalness: 0.85, roughness: 0.3 });
  const vidro = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.04,
    transmission: 1,
    thickness: 0.15,
    ior: 1.5,
    transparent: true,
    opacity: 1,
    specularIntensity: 1,
  });
  const areia = new THREE.MeshStandardMaterial({ color: '#d8ae62', roughness: 1 });

  const ampulheta = new THREE.Group();
  v.objeto.add(ampulheta);

  // Base e tampo torneados.
  const perfilTampo = [
    new THREE.Vector2(0, -0.08),
    new THREE.Vector2(0.78, -0.08),
    new THREE.Vector2(0.82, -0.04),
    new THREE.Vector2(0.82, 0.03),
    new THREE.Vector2(0.74, 0.08),
    new THREE.Vector2(0, 0.08),
  ];
  const geoTampo = new THREE.LatheGeometry(perfilTampo, 64);
  for (const y of [-1.0, 1.0]) {
    const tampo = new THREE.Mesh(geoTampo, madeira);
    tampo.position.y = y;
    ampulheta.add(tampo);
  }
  // Três colunas torneadas.
  const perfilColuna: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = -0.92 + t * 1.84;
    const r = 0.045 + 0.02 * Math.cos(t * Math.PI * 6) ** 2 + (t < 0.06 || t > 0.94 ? 0.02 : 0);
    perfilColuna.push(new THREE.Vector2(r, y));
  }
  const geoColuna = new THREE.LatheGeometry(perfilColuna, 16);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const coluna = new THREE.Mesh(geoColuna, madeira);
    coluna.position.set(Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66);
    ampulheta.add(coluna);
  }
  // Anéis de latão no gargalo dos bulbos.
  for (const y of [-0.9, 0.9]) {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 10, 40), latao);
    anel.rotation.x = Math.PI / 2;
    anel.position.y = y;
    ampulheta.add(anel);
  }

  // Vidro: dois bulbos unidos por um gargalo estreito.
  const raioVidro = (y: number): number => {
    const t = Math.abs(y) / 0.9; // 0 no gargalo, 1 nas pontas
    return 0.045 + 0.5 * Math.sin(Math.min(t, 1) * Math.PI * 0.62) ** 1.4 * (t > 0.92 ? 1 - (t - 0.92) * 6 : 1);
  };
  const perfilVidro: THREE.Vector2[] = [];
  for (let i = 0; i <= 80; i++) {
    const y = -0.9 + (i / 80) * 1.8;
    perfilVidro.push(new THREE.Vector2(raioVidro(y), y));
  }
  ampulheta.add(new THREE.Mesh(new THREE.LatheGeometry(perfilVidro, 64), vidro));

  // Areia: monte de cima (nível que baixa) e monte de baixo (cone que cresce).
  const perfilCima: THREE.Vector2[] = [];
  for (let i = 0; i <= 30; i++) {
    const y = 0.03 + (i / 30) * ALTURA_BULBO;
    perfilCima.push(new THREE.Vector2(raioVidro(y) * 0.93, y));
  }
  perfilCima.push(new THREE.Vector2(0, 0.03 + ALTURA_BULBO));
  perfilCima.unshift(new THREE.Vector2(0, 0.03));
  const areiaCima = new THREE.Mesh(new THREE.LatheGeometry(perfilCima, 48), areia);
  ampulheta.add(areiaCima);

  const areiaBaixo = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.4, 48, 1, false), areia);
  ampulheta.add(areiaBaixo);
  const filete = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8), areia);
  filete.position.y = -0.45;
  ampulheta.add(filete);

  // Pedestal de museu.
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.5, 2.1),
    new THREE.MeshStandardMaterial({ color: '#e6dccb', roughness: 0.85 }),
  );
  pedestal.position.y = -1.33;
  v.objeto.add(pedestal);
  v.scene.position.y = 0.12;

  // ---------- Areia escorrendo ----------
  let progresso = 0.35; // 0 = toda em cima, 1 = toda embaixo
  let virando = false;
  let giro = 0;

  const aplicarAreia = (): void => {
    const cima = 1 - progresso;
    // O nível de cima baixa: achata o monte a partir do gargalo.
    areiaCima.scale.set(1, Math.max(cima, 0.001), 1);
    areiaCima.visible = cima > 0.01;
    // O monte de baixo cresce como um cone (volume ∝ tamanho³).
    const s = Math.cbrt(progresso);
    areiaBaixo.scale.set(s, s, s);
    areiaBaixo.position.y = -0.88 + 0.2 * s;
    areiaBaixo.visible = progresso > 0.01;
    filete.visible = !virando && progresso < 0.995;
  };
  aplicarAreia();

  v.aoQuadro((dt) => {
    if (virando) {
      const passo = Math.min(dt * 3.2, Math.PI - giro);
      giro += passo;
      ampulheta.rotation.z = giro;
      if (giro >= Math.PI - 1e-4) {
        // Terminou de virar: a areia que estava embaixo agora está em cima.
        virando = false;
        giro = 0;
        ampulheta.rotation.z = 0;
        progresso = 1 - progresso;
      }
    } else if (!movimentoReduzido()) {
      progresso = Math.min(1, progresso + dt / DURACAO);
    }
    aplicarAreia();
  });

  const virar = (): void => {
    if (virando) return;
    if (movimentoReduzido()) {
      progresso = 1 - progresso;
      aplicarAreia();
      return;
    }
    virando = true;
  };

  // Clique (sem arrastar) na peça também vira.
  let inicio = { x: 0, y: 0 };
  v.renderer.domElement.addEventListener('pointerdown', (e) => (inicio = { x: e.clientX, y: e.clientY }));
  v.renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 5) virar();
  });
  return { virar };
}
