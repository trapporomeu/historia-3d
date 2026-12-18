/**
 * Inventário da primeira pessoa, como num joguinho de blocos: uma fileira de
 * espaços embaixo da tela e, no último, três pontinhos que abrem a grade toda.
 * - O que está no espaço escolhido da fileira vai na mão (primeira-pessoa.ts).
 * - Coisas iguais se juntam num espaço só, com o número no canto.
 * - Com a grade aberta, toque numa coisa e depois no espaço para onde ela vai
 *   (toque, mouse ou teclado: sem arrastar, para servir em qualquer aparelho).
 * - Teclado: 1, 2, 3… escolhem o espaço; o número dos três pontinhos, ou I, abre a grade.
 * Em tela estreita a fileira tem menos espaços; os outros continuam na grade.
 */
import * as THREE from 'three';
import { icone } from './controles';
import type { Coisa } from './descanso';

export interface Inventario {
  mostrar(sim: boolean): void;
  /** Guarda a coisa (junto das iguais, ou num espaço vazio). false: não cabe. */
  guardar(c: Coisa): boolean;
  /** Tira a coisa (foi posta em algum lugar ou jogada). */
  tirar(c: Coisa): void;
  /** O que vai na mão: a coisa do espaço escolhido (null: mão vazia). */
  naMao(): Coisa | null;
}

/** Espaços no total: 8 + 27 (9 por linha) ou 5 + 30 (6 por linha). */
const TOTAL = 35;
const FILEIRA_LARGA = 8;
const FILEIRA_ESTREITA = 5;
/** Largura do palco (px) a partir da qual cabem 8 espaços. */
const LARGO = 760;

/** "a panela de barro" → "Panela de barro". */
const nomeDe = (c: Coisa): string => {
  const s = c.nome.replace(/^(a|o|as|os) /, '');
  return s.charAt(0).toUpperCase() + s.slice(1) + (c.objeto.userData.assado ? ' (assado)' : '');
};

/** Faz o retrato de uma coisa 3D, para mostrar no espaço dela. */
function criarRetratista(renderer: THREE.WebGLRenderer): (o: THREE.Object3D) => string {
  const LADO = 112;
  const feitos = new Map<string, string>();
  const cena = new THREE.Scene();
  const sol = new THREE.DirectionalLight(0xffffff, 2);
  sol.position.set(1.5, 3, 2.5);
  cena.add(sol, new THREE.HemisphereLight(0xffffff, 0x8a8278, 1));
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  const meio = new THREE.Vector3();
  return (o) => {
    const chave = `${o.uuid}|${o.userData.assado ? 'assado' : ''}`;
    const pronto = feitos.get(chave);
    if (pronto) return pronto;
    const copia = o.clone(true);
    copia.visible = true;
    copia.position.set(0, 0, 0);
    copia.traverse((x) => x.layers.set(0));
    const suporte = new THREE.Group();
    suporte.add(copia);
    cena.add(suporte);
    // Centra a coisa e encosta nas bordas do retrato.
    const caixa = new THREE.Box3();
    const lados = new THREE.Vector3();
    let maior = 0;
    let fina = false;
    const medir = (): void => {
      suporte.updateMatrixWorld(true);
      caixa.setFromObject(suporte).getSize(lados);
      maior = Math.max(lados.x, lados.y, lados.z);
      fina = lados.x + lados.y + lados.z - maior < maior * 0.4;
    };
    // Comprida e fina (remo): aparece inclinada e mais grossa, senão vira um risco.
    // Mede sem o giro que ela tem na cena; se não for fina, fica com ele.
    const giro = copia.quaternion.clone();
    copia.quaternion.identity();
    medir();
    if (!fina) {
      copia.quaternion.copy(giro);
      medir();
    }
    const raio = lados.length() / 2 || 1;
    if (fina) suporte.scale.set(lados.x === maior ? 1 : 2.4, lados.y === maior ? 1 : 2.4, lados.z === maior ? 1 : 2.4);
    caixa.getCenter(meio);
    suporte.position.copy(meio).multiply(suporte.scale).negate();
    camera.up.set(fina ? -1 : 0, 1, 0);
    camera.left = camera.bottom = -raio * 0.92;
    camera.right = camera.top = raio * 0.92;
    camera.far = raio * 8;
    camera.position.set(1, 0.85, 1.3).setLength(raio * 3);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const alvo = new THREE.WebGLRenderTarget(LADO, LADO, { samples: 4 });
    const antes = { alvo: renderer.getRenderTarget(), cor: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha() };
    renderer.setRenderTarget(alvo);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(cena, camera);
    const pixels = new Uint8Array(LADO * LADO * 4);
    renderer.readRenderTargetPixels(alvo, 0, 0, LADO, LADO, pixels);
    renderer.setRenderTarget(antes.alvo);
    renderer.setClearColor(antes.cor, antes.alfa);
    alvo.dispose();
    cena.remove(suporte);
    const tela = document.createElement('canvas');
    tela.width = tela.height = LADO;
    const ctx = tela.getContext('2d')!;
    const img = ctx.createImageData(LADO, LADO);
    // O desenho sai de cabeça para baixo, em cores lineares e já multiplicadas pela transparência.
    for (let y = 0; y < LADO; y++)
      for (let x = 0; x < LADO; x++) {
        const de = ((LADO - 1 - y) * LADO + x) * 4;
        const para = (y * LADO + x) * 4;
        const a = pixels[de + 3] / 255;
        for (let k = 0; k < 3; k++) {
          const c = a ? Math.min(1, pixels[de + k] / 255 / a) : 0;
          img.data[para + k] = 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
        }
        img.data[para + 3] = pixels[de + 3];
      }
    ctx.putImageData(img, 0, 0);
    const url = tela.toDataURL();
    feitos.set(chave, url);
    return url;
  };
}

/** `soltarMouse`: solta o mouse preso na cena, para dar para clicar na grade. */
export function criarInventario(palco: HTMLElement, renderer: THREE.WebGLRenderer, soltarMouse: () => void): Inventario {
  const retrato = criarRetratista(renderer);
  /** Cada espaço: as coisas iguais guardadas nele (a primeira é a que vai na mão). */
  const espacos: Coisa[][] = Array.from({ length: TOTAL }, () => []);
  let fileira = FILEIRA_LARGA;
  let escolhido = 0;
  let aberta = false;
  let ligado = false;
  /** Com a grade aberta: o espaço tocado, cuja coisa vai para o próximo tocado. */
  let movendo: number | null = null;

  const barra = document.createElement('div');
  barra.className = 'inventario';
  barra.setAttribute('role', 'toolbar');
  barra.setAttribute('aria-label', 'Inventário');
  barra.hidden = true;
  const grade = document.createElement('section');
  grade.className = 'inventario-grade';
  grade.id = 'inventario-grade';
  grade.setAttribute('aria-label', 'Tudo o que você guardou');
  grade.hidden = true;
  const dica = document.createElement('p');
  dica.className = 'inventario-dica';
  dica.setAttribute('aria-live', 'polite');
  const lugares = document.createElement('div');
  lugares.className = 'inventario-lugares';
  grade.append(dica, lugares);

  const pontinhos = document.createElement('button');
  pontinhos.type = 'button';
  pontinhos.className = 'espaco espaco-mais';
  pontinhos.setAttribute('aria-controls', grade.id);
  pontinhos.append(icone('mais'));
  pontinhos.addEventListener('click', () => abrir(!aberta));

  const botoes = espacos.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'espaco';
    b.addEventListener('click', () => tocar(i));
    return b;
  });
  palco.append(grade, barra);

  const desenhar = (): void => {
    botoes.forEach((b, i) => {
      const pilha = espacos[i];
      const naBarra = i < fileira;
      const c = pilha[0];
      const url = c ? retrato(c.objeto) : '';
      if (b.dataset.retrato !== url) {
        b.dataset.retrato = url;
        b.replaceChildren();
        if (url) {
          const img = new Image();
          img.src = url;
          img.alt = '';
          img.draggable = false;
          b.append(img);
        }
      }
      b.querySelector('.espaco-conta')?.remove();
      if (pilha.length > 1) {
        const conta = document.createElement('span');
        conta.className = 'espaco-conta';
        conta.textContent = String(pilha.length);
        b.append(conta);
      }
      const nome = c ? `${nomeDe(c)}${pilha.length > 1 ? `, ${pilha.length}` : ''}` : 'vazio';
      b.setAttribute('aria-label', `Espaço ${i + 1}: ${nome}`);
      b.title = c ? nomeDe(c) : '';
      b.setAttribute('aria-pressed', String(movendo === i || (naBarra && escolhido === i)));
      b.classList.toggle('escolhido', naBarra && escolhido === i);
      b.classList.toggle('movendo', movendo === i);
    });
    const rotulo = aberta ? 'Fechar o inventário' : 'Abrir o inventário todo';
    pontinhos.setAttribute('aria-label', rotulo);
    pontinhos.setAttribute('aria-expanded', String(aberta));
    pontinhos.title = `${rotulo} (tecla I)`;
    if (movendo !== null) dica.textContent = `${nomeDe(espacos[movendo][0])}: toque no espaço para onde vai.`;
    else if (espacos.some((p) => p.length)) dica.textContent = 'Toque numa coisa e depois no espaço para onde ela vai.';
    else dica.textContent = 'Nada guardado ainda. O que você pegar vem para cá.';
  };

  const abrir = (sim: boolean): void => {
    if (sim === aberta) return;
    aberta = sim;
    movendo = null;
    grade.hidden = !sim;
    if (sim) soltarMouse();
    desenhar();
  };

  const iguais = (a: Coisa, b: Coisa): boolean => a.feito === b.feito && nomeDe(a) === nomeDe(b);

  /** Tocou num espaço: fechada a grade, escolhe; aberta, leva a coisa de um espaço para outro. */
  const tocar = (i: number): void => {
    if (!aberta) {
      if (i >= fileira) return;
      escolhido = i;
      desenhar();
      return;
    }
    if (movendo === null) {
      if (espacos[i].length) movendo = i;
      if (i < fileira) escolhido = i;
    } else {
      const de = movendo;
      movendo = null;
      if (de !== i) {
        if (espacos[i].length && iguais(espacos[i][0], espacos[de][0])) espacos[i].push(...espacos[de].splice(0));
        else [espacos[i], espacos[de]] = [espacos[de], espacos[i]];
        if (i < fileira) escolhido = i;
      }
    }
    desenhar();
  };

  /** Põe cada espaço na fileira ou na grade, conforme a largura do palco. */
  const arrumar = (): void => {
    fileira = palco.clientWidth >= LARGO ? FILEIRA_LARGA : FILEIRA_ESTREITA;
    escolhido = Math.min(escolhido, fileira - 1);
    barra.replaceChildren(...botoes.slice(0, fileira), pontinhos);
    lugares.replaceChildren(...botoes.slice(fileira));
    lugares.style.setProperty('--colunas', String(fileira + 1));
    desenhar();
  };
  arrumar();
  new ResizeObserver(() => {
    if ((palco.clientWidth >= LARGO ? FILEIRA_LARGA : FILEIRA_ESTREITA) !== fileira) arrumar();
  }).observe(palco);

  addEventListener('keydown', (e) => {
    if (!ligado || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target;
    if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (n && Number(n[1]) <= fileira) tocar(Number(n[1]) - 1);
    else if (e.code === 'KeyI' || (n && Number(n[1]) === fileira + 1)) abrir(!aberta);
    else if (e.key === 'Escape' && aberta) abrir(false);
    else return;
    e.preventDefault();
  });
  // Tocou na cena: volta a andar, e a grade se fecha.
  palco.addEventListener('pointerdown', (e) => {
    if (aberta && e.target instanceof HTMLCanvasElement) abrir(false);
  });

  return {
    mostrar: (sim) => {
      ligado = sim;
      barra.hidden = !sim;
      palco.classList.toggle('com-inventario', sim);
      if (sim) desenhar();
      else abrir(false);
    },
    guardar: (c) => {
      let i = espacos.findIndex((p) => p.length > 0 && iguais(p[0], c));
      if (i < 0 && !espacos[escolhido].length) i = escolhido;
      if (i < 0) i = espacos.findIndex((p) => !p.length);
      if (i < 0) return false;
      espacos[i].push(c);
      // De mão vazia, o que se pega vai para a mão; com algo nela, fica guardado.
      if (i < fileira && !espacos[escolhido].length) escolhido = i;
      desenhar();
      botoes[i].classList.remove('chegou');
      void botoes[i].offsetWidth;
      botoes[i].classList.add('chegou');
      return true;
    },
    tirar: (c) => {
      for (const p of espacos) {
        const k = p.indexOf(c);
        if (k >= 0) p.splice(k, 1);
      }
      if (movendo !== null && !espacos[movendo].length) movendo = null;
      desenhar();
    },
    naMao: () => espacos[escolhido][0] ?? null,
  };
}
