/**
 * Efeitos de joguinho da primeira pessoa: um aviso curto na tela, o ardor
 * vermelho de quem põe a mão no fogo, coisas de barro ou louça que se partem
 * em cacos quando caem com força e coisas de palha ou madeira que pegam fogo
 * (ou, se for fruta, assam). Ao sair da primeira pessoa, tudo volta a ser
 * como era: a cena é uma reconstrução e não fica estragada.
 */
import * as THREE from 'three';
import { movimentoReduzido } from './preferencias';

export interface Efeitos {
  aviso(texto: string): void;
  /** O ardor na tela (e uma vibradinha no celular). */
  queimou(): void;
  quebrar(o: THREE.Object3D): void;
  /** 'some': queima até virar cinza; 'assa': escurece e fica. */
  queimar(o: THREE.Object3D, fim: 'some' | 'assa'): void;
  /** Anéis e gotas na água, em `p` (no mundo), dentro de `pai` (a cena). */
  respingo(pai: THREE.Object3D, p: THREE.Vector3, forte?: boolean): void;
  /** A coisa caiu na água (boiando ou no fundo): volta para o lugar ao sair. */
  molhou(o: THREE.Object3D): void;
  quadro(dt: number): void;
  /** Desfaz cacos e queimados; devolve as coisas que voltaram a ser inteiras. */
  restaurar(): THREE.Object3D[];
}

const GRAVIDADE = 9.8;
const CARVAO = new THREE.Color('#1c1612');
const ASSADO = new THREE.Color('#3a2414');

interface Caco {
  m: THREE.Mesh;
  /** No mundo. */
  p: THREE.Vector3;
  v: THREE.Vector3;
  gira: THREE.Vector3;
  chao: number;
  parado: boolean;
}

interface Queimando {
  o: THREE.Object3D;
  fim: 'some' | 'assa';
  t: number;
  pecas: { m: THREE.Mesh; antes: THREE.Material | THREE.Material[]; cor0: THREE.Color | null }[];
  chamas: THREE.Group;
  escala0: THREE.Vector3;
}

export function criarEfeitos(palco: HTMLElement): Efeitos {
  const caixaAviso = document.createElement('div');
  caixaAviso.className = 'aviso-jogo';
  caixaAviso.setAttribute('role', 'status');
  caixaAviso.setAttribute('aria-live', 'polite');
  const ardor = document.createElement('div');
  ardor.className = 'ardor';
  ardor.setAttribute('aria-hidden', 'true');
  palco.append(caixaAviso, ardor);
  let avisoAte = 0;

  const quebrados: { o: THREE.Object3D; cacos: Caco[] }[] = [];
  const molhados = new Set<THREE.Object3D>();
  /** Anéis que crescem e somem na água. */
  const aneis: { m: THREE.Mesh; t: number; dur: number; ate: number }[] = [];
  const gotas: { m: THREE.Mesh; v: THREE.Vector3; y0: number }[] = [];
  const corAnel = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false });
  const geoAnel = new THREE.RingGeometry(0.85, 1, 28);
  geoAnel.rotateX(-Math.PI / 2);
  const geoGota = new THREE.SphereGeometry(0.025, 5, 4);
  const corGota = new THREE.MeshBasicMaterial({ color: '#e8f4ff' });
  const respingo = (pai: THREE.Object3D, p: THREE.Vector3, forte = false): void => {
    const n = forte ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geoAnel, corAnel.clone());
      m.position.set(p.x, p.y + 0.012, p.z);
      m.scale.setScalar(0.05);
      m.renderOrder = 2;
      pai.add(m);
      aneis.push({ m, t: -i * 0.18, dur: forte ? 1.3 : 0.9, ate: forte ? 0.9 : 0.5 });
    }
    if (!forte || movimentoReduzido()) return;
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Mesh(geoGota, corGota);
      g.position.copy(p);
      const a = Math.random() * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a) * (0.4 + Math.random() * 0.6), 1.6 + Math.random() * 1.4, Math.sin(a) * (0.4 + Math.random() * 0.6));
      pai.add(g);
      gotas.push({ m: g, v, y0: p.y });
    }
  };
  const molhou = (o: THREE.Object3D): void => void molhados.add(o);
  const queimados: Queimando[] = [];
  const centro = new THREE.Vector3();
  const tamanho = new THREE.Vector3();

  const aviso = (texto: string): void => {
    caixaAviso.textContent = texto;
    caixaAviso.classList.add('visivel');
    avisoAte = performance.now() + 2600;
  };

  const queimou = (): void => {
    ardor.classList.remove('agora');
    void ardor.offsetWidth; // recomeça a animação
    ardor.classList.add('agora');
    navigator.vibrate?.(180);
  };

  const quebrar = (o: THREE.Object3D): void => {
    const pai = o.parent;
    if (!pai || o.userData.quebrado) return;
    o.updateWorldMatrix(true, true);
    const caixa = new THREE.Box3().setFromObject(o);
    caixa.getCenter(centro);
    caixa.getSize(tamanho);
    let material: THREE.Material | null = null;
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (!material && m.isMesh) material = Array.isArray(m.material) ? m.material[0] : m.material;
    });
    if (!material) return;
    o.visible = false;
    o.userData.quebrado = true;
    const lado = Math.max(tamanho.x, tamanho.y, tamanho.z);
    const cacos: Caco[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.TetrahedronGeometry(lado * (0.09 + Math.random() * 0.1)), material);
      m.raycast = () => {};
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const a = Math.random() * Math.PI * 2;
      const forca = movimentoReduzido() ? 0.4 : 1.2 + Math.random() * 1.3;
      const p = centro.clone().add(new THREE.Vector3(Math.cos(a) * tamanho.x * 0.25, (Math.random() - 0.3) * tamanho.y * 0.4, Math.sin(a) * tamanho.z * 0.25));
      pai.add(m);
      m.position.copy(pai.worldToLocal(p.clone()));
      cacos.push({
        m,
        p,
        v: new THREE.Vector3(Math.cos(a) * forca, movimentoReduzido() ? 0 : 1.2 + Math.random() * 1.6, Math.sin(a) * forca),
        gira: new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
        chao: caixa.min.y + 0.02,
        parado: false,
      });
    }
    quebrados.push({ o, cacos });
  };

  const queimar = (o: THREE.Object3D, fim: 'some' | 'assa'): void => {
    if (o.userData.queimando || o.userData.queimado) return;
    o.userData.queimando = true;
    const pecas: Queimando['pecas'] = [];
    // Cada peça ganha o seu material (outros objetos podem usar o mesmo e não devem escurecer junto).
    o.traverse((x) => {
      const m = x as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      const antes = m.material;
      const novo = antes.clone();
      m.material = novo;
      const cor = (novo as THREE.MeshStandardMaterial).color;
      pecas.push({ m, antes, cor0: cor ? cor.clone() : null });
    });
    o.updateWorldMatrix(true, true);
    const caixa = new THREE.Box3().setFromObject(o);
    caixa.getCenter(centro);
    caixa.getSize(tamanho);
    const chamas = new THREE.Group();
    const cores = ['#ffb347', '#ff7a2a', '#ffd27a'];
    const r = Math.max(0.08, Math.max(tamanho.x, tamanho.z) * 0.3);
    for (let i = 0; i < 3; i++) {
      const ch = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.6, r * 2.2, 7),
        new THREE.MeshBasicMaterial({ color: cores[i], transparent: true, opacity: 0.85, depthWrite: false }),
      );
      ch.raycast = () => {};
      ch.position.set((i - 1) * r * 0.5, r * 1.1, ((i % 2) - 0.5) * r * 0.5);
      chamas.add(ch);
    }
    const pai = o.parent ?? o;
    pai.add(chamas);
    chamas.position.copy(pai.worldToLocal(new THREE.Vector3(centro.x, caixa.max.y - tamanho.y * 0.3, centro.z)));
    queimados.push({ o, fim, t: 0, pecas, chamas, escala0: o.scale.clone() });
  };

  const quadro = (dt: number): void => {
    for (let i = aneis.length - 1; i >= 0; i--) {
      const a = aneis[i];
      a.t += dt;
      if (a.t < 0) continue;
      const k = Math.min(1, a.t / a.dur);
      a.m.scale.setScalar(0.05 + a.ate * (1 - (1 - k) * (1 - k)));
      (a.m.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - k);
      if (k >= 1) {
        a.m.removeFromParent();
        (a.m.material as THREE.Material).dispose();
        aneis.splice(i, 1);
      }
    }
    for (let i = gotas.length - 1; i >= 0; i--) {
      const g = gotas[i];
      g.v.y -= GRAVIDADE * dt;
      g.m.position.addScaledVector(g.v, dt);
      if (g.m.position.y < g.y0) {
        g.m.removeFromParent();
        gotas.splice(i, 1);
      }
    }
    if (avisoAte && performance.now() > avisoAte) {
      caixaAviso.classList.remove('visivel');
      avisoAte = 0;
    }
    for (const q of quebrados) {
      const pai = q.o.parent;
      if (!pai) continue;
      for (const c of q.cacos) {
        if (c.parado) continue;
        c.v.y -= GRAVIDADE * dt;
        c.p.addScaledVector(c.v, dt);
        if (c.p.y <= c.chao) {
          c.p.y = c.chao;
          c.v.set(c.v.x * 0.45, -c.v.y * 0.3, c.v.z * 0.45);
          c.gira.multiplyScalar(0.5);
          if (Math.abs(c.v.y) < 0.35) c.parado = true;
        }
        c.m.rotation.x += c.gira.x * dt;
        c.m.rotation.y += c.gira.y * dt;
        c.m.rotation.z += c.gira.z * dt;
        c.m.position.copy(pai.worldToLocal(c.p.clone()));
      }
    }
    for (const q of queimados) {
      if (!q.o.userData.queimando) continue;
      q.t += dt;
      const QUEIMA = 2.4;
      const k = Math.min(1, q.t / QUEIMA);
      const alvo = q.fim === 'some' ? CARVAO : ASSADO;
      const quanto = q.fim === 'some' ? k : k * 0.65;
      for (const p of q.pecas) {
        const cor = (p.m.material as THREE.MeshStandardMaterial).color;
        if (cor && p.cor0) cor.copy(p.cor0).lerp(alvo, quanto);
      }
      // As chamas tremem.
      q.chamas.children.forEach((ch, i) => {
        const s = 0.75 + 0.35 * Math.sin(q.t * 13 + i * 2.1) + (q.fim === 'assa' ? -0.2 * k : 0);
        ch.scale.set(1, Math.max(0.05, s), 1);
      });
      if (q.fim === 'assa' && q.t >= QUEIMA) {
        q.chamas.visible = false;
        q.o.userData.queimando = false;
        q.o.userData.assado = true;
      }
      if (q.fim === 'some' && q.t >= QUEIMA) {
        // Vira cinza e some.
        const k2 = Math.min(1, (q.t - QUEIMA) / 0.9);
        q.o.scale.copy(q.escala0).multiplyScalar(Math.max(0.001, 1 - k2));
        q.chamas.scale.setScalar(Math.max(0.001, 1 - k2));
        if (k2 >= 1) {
          q.o.visible = false;
          q.chamas.visible = false;
          q.o.userData.queimando = false;
          q.o.userData.queimado = true;
        }
      }
    }
  };

  const restaurar = (): THREE.Object3D[] => {
    const voltaram = [...quebrados.map((q) => q.o), ...queimados.map((q) => q.o), ...molhados];
    molhados.clear();
    for (const a of aneis) {
      a.m.removeFromParent();
      (a.m.material as THREE.Material).dispose();
    }
    aneis.length = 0;
    for (const g of gotas) g.m.removeFromParent();
    gotas.length = 0;
    for (const q of quebrados) {
      for (const c of q.cacos) {
        c.m.removeFromParent();
        c.m.geometry.dispose();
      }
      q.o.visible = true;
      delete q.o.userData.quebrado;
    }
    quebrados.length = 0;
    for (const q of queimados) {
      for (const p of q.pecas) {
        (p.m.material as THREE.Material).dispose();
        p.m.material = p.antes;
      }
      q.chamas.removeFromParent();
      q.chamas.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        }
      });
      q.o.scale.copy(q.escala0);
      q.o.visible = true;
      delete q.o.userData.queimando;
      delete q.o.userData.queimado;
      delete q.o.userData.assado;
    }
    queimados.length = 0;
    caixaAviso.classList.remove('visivel');
    avisoAte = 0;
    return voltaram;
  };

  return { aviso, queimou, quebrar, queimar, respingo, molhou, quadro, restaurar };
}
