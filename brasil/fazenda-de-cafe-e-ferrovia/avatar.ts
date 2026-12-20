/**
 * O personagem de quem usa o site: a pessoa que anda no modo primeira pessoa
 * dos projetos. Fica guardado neste navegador (vale para todas as páginas do
 * site) e se escolhe numa janela com uma prévia desenhada.
 *
 * Este arquivo existe igual na página inicial (inicio/comum/avatar.ts) e em
 * cada projeto que tem primeira pessoa: os projetos são independentes e não
 * importam nada de fora da própria pasta. Mudou um, copie para os outros.
 */

export type EstiloCabelo = 'careca' | 'curto' | 'cacheado' | 'comprido' | 'coque' | 'trancas';
export type NaCabeca = 'nada' | 'chapeu-palha' | 'chapeu' | 'bone' | 'lenco';
export type ParteDeBaixo = 'calca' | 'bermuda' | 'saia';

export interface Avatar {
  pele: string;
  cabelo: EstiloCabelo;
  corCabelo: string;
  cabeca: NaCabeca;
  corCabeca: string;
  camisa: string;
  mangasCompridas: boolean;
  baixo: ParteDeBaixo;
  corBaixo: string;
  /** Cor do sapato; null = descalço. */
  sapato: string | null;
  oculos: boolean;
  colar: boolean;
  pulseira: boolean;
}

interface Opcao<T> {
  valor: T;
  nome: string;
}

export const PELES: Opcao<string>[] = [
  { valor: '#f3cfae', nome: 'Pele bem clara' },
  { valor: '#e2b08a', nome: 'Pele clara' },
  { valor: '#c88d63', nome: 'Pele morena clara' },
  { valor: '#a56c45', nome: 'Pele morena' },
  { valor: '#7c4c2e', nome: 'Pele negra' },
  { valor: '#52321f', nome: 'Pele negra escura' },
];
export const CORES_CABELO: Opcao<string>[] = [
  { valor: '#1d1712', nome: 'Preto' },
  { valor: '#5a3a22', nome: 'Castanho' },
  { valor: '#a4482a', nome: 'Ruivo' },
  { valor: '#d6b25e', nome: 'Loiro' },
  { valor: '#b4b0a8', nome: 'Grisalho' },
];
export const CORES_ROUPA: Opcao<string>[] = [
  { valor: '#e8e0cf', nome: 'Algodão cru' },
  { valor: '#f6f4ef', nome: 'Branco' },
  { valor: '#c8553d', nome: 'Vermelho' },
  { valor: '#d8a73a', nome: 'Amarelo' },
  { valor: '#3e6a3a', nome: 'Verde' },
  { valor: '#2f5a8a', nome: 'Azul' },
  { valor: '#6a4a8a', nome: 'Roxo' },
  { valor: '#8a6a4a', nome: 'Marrom' },
  { valor: '#2a2a30', nome: 'Preto' },
];
export const CORES_SAPATO: Opcao<string>[] = [
  { valor: '#5a3a22', nome: 'Marrom' },
  { valor: '#1e1e22', nome: 'Preto' },
  { valor: '#e9e6df', nome: 'Branco' },
  { valor: '#9a2f24', nome: 'Vermelho' },
];
const ESTILOS_CABELO: Opcao<EstiloCabelo>[] = [
  { valor: 'careca', nome: 'Raspado' },
  { valor: 'curto', nome: 'Curto' },
  { valor: 'cacheado', nome: 'Black' },
  { valor: 'comprido', nome: 'Comprido' },
  { valor: 'coque', nome: 'Coque' },
  { valor: 'trancas', nome: 'Tranças' },
];
const NA_CABECA: Opcao<NaCabeca>[] = [
  { valor: 'nada', nome: 'Nada' },
  { valor: 'chapeu-palha', nome: 'Chapéu de palha' },
  { valor: 'chapeu', nome: 'Chapéu' },
  { valor: 'bone', nome: 'Boné' },
  { valor: 'lenco', nome: 'Lenço' },
];
const PARTES_DE_BAIXO: Opcao<ParteDeBaixo>[] = [
  { valor: 'calca', nome: 'Calça' },
  { valor: 'bermuda', nome: 'Bermuda' },
  { valor: 'saia', nome: 'Saia' },
];

export const AVATAR_PADRAO: Avatar = {
  pele: '#c88d63',
  cabelo: 'curto',
  corCabelo: '#1d1712',
  cabeca: 'nada',
  corCabeca: '#2f5a8a',
  camisa: '#e8e0cf',
  mangasCompridas: true,
  baixo: 'calca',
  corBaixo: '#8a6a4a',
  sapato: '#5a3a22',
  oculos: false,
  colar: false,
  pulseira: false,
};

// ---------- Guardar e avisar ----------

const CHAVE = 'sites3d:avatar';
type Ouvinte = (a: Avatar) => void;
const ouvintes = new Set<Ouvinte>();

function ler(): Avatar {
  try {
    return { ...AVATAR_PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return { ...AVATAR_PADRAO };
  }
}
let atual = ler();

export const avatar = (): Avatar => atual;

export function mudarAvatar(m: Partial<Avatar>): void {
  atual = { ...atual, ...m };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atual));
  } catch {
    /* navegação privada: vale só até fechar a página */
  }
  ouvintes.forEach((f) => f(atual));
}

export function aoMudarAvatar(f: Ouvinte): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

// Mudou em outra aba: atualiza aqui também.
addEventListener('storage', (e) => {
  if (e.key !== CHAVE) return;
  atual = ler();
  ouvintes.forEach((f) => f(atual));
});

// ---------- Desenho (a prévia) ----------

const SVG = 'http://www.w3.org/2000/svg';
/** A mesma cor (#rrggbb), mais escura: f = 0,2 tira 20% da luz; negativo clareia. */
export function escurecer(cor: string, f: number): string {
  const n = parseInt(cor.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, v * (1 - f))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Facetas de luz e sombra sobre uma forma, para o desenho parecer feito de
 * polígonos como os bonecos 3D: faixas (linhas) e gomos (colunas) de um ovo.
 */
function facetas(cx: number, linhas: [y: number, raio: number][], gomos = 6): string {
  let s = '';
  const x = (raio: number, i: number): number => cx - raio * Math.cos((i / gomos) * Math.PI);
  for (let l = 0; l < linhas.length - 1; l++) {
    const [y0, r0] = linhas[l];
    const [y1, r1] = linhas[l + 1];
    for (let i = 0; i < gomos; i++) {
      // Luz de cima e da esquerda; embaixo e à direita, sombra.
      const luz = 0.16 - (i / (gomos - 1)) * 0.2 - (l / Math.max(1, linhas.length - 2)) * 0.14 + ((i + l) % 2) * 0.03;
      const pts = [[x(r0, i), y0], [x(r0, i + 1), y0], [x(r1, i + 1), y1], [x(r1, i), y1]];
      s += `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${luz > 0 ? '#fff' : '#000'}" opacity="${Math.abs(luz).toFixed(2)}"/>`;
    }
  }
  return s;
}
/** Contorno cheio das mesmas linhas, na cor da peça, com as facetas por cima. */
function solido(cx: number, linhas: [y: number, raio: number][], cor: string, gomos = 6): string {
  const esq = linhas.map(([y, r]) => `${(cx - r).toFixed(1)},${y}`);
  const dir = [...linhas].reverse().map(([y, r]) => `${(cx + r).toFixed(1)},${y}`);
  return `<polygon points="${[...esq, ...dir].join(' ')}" fill="${cor}" stroke="${cor}" stroke-width=".6"/>${facetas(cx, linhas, gomos)}`;
}
/** Bola facetada (cabeça, ombro, mão). */
const bola = (cx: number, cy: number, r: number, cor: string, faixas = 4, gomos = 4): string =>
  solido(
    cx,
    Array.from({ length: faixas + 1 }, (_, i): [number, number] => {
      const a = (i / faixas) * Math.PI;
      return [+(cy - r * Math.cos(a)).toFixed(1), Math.max(r * 0.3, r * Math.sin(a))];
    }),
    cor,
    gomos,
  );

// As medidas são as das pessoas 3D (vestir.ts), em metros: x a partir do meio, y a partir do chão.
const ESCALA = 106;
const X = (x: number): number => +(60 + x * ESCALA).toFixed(1);
const Y = (h: number): number => +(190 - h * ESCALA).toFixed(1);
/** Forma redonda em pé no meio x, pelo perfil [altura, meia largura] de cima para baixo. */
const emPe = (x: number, perfil: [number, number][], cor: string, gomos = 6): string =>
  solido(X(x), perfil.map(([h, r]): [number, number] => [Y(h), r * ESCALA]), cor, gomos);
/** Tubo de pontas redondas entre as alturas h0 (em cima) e h1. */
const tubo = (x: number, h0: number, h1: number, r: number, cor: string): string =>
  emPe(x, [[h0 + r, r * 0.4], [h0 + r * 0.6, r * 0.85], [h0, r], [(h0 + h1) / 2, r], [h1, r], [h1 - r * 0.6, r * 0.85], [h1 - r, r * 0.4]], cor, 3);
/** Linha que passa pelos pontos (metros) e fecha. */
const forma = (pontos: [number, number][], cor: string): string =>
  `<polygon points="${pontos.map(([x, h]) => `${X(x)},${Y(h)}`).join(' ')}" fill="${cor}" stroke="${cor}" stroke-width="1" stroke-linejoin="round"/>`;
/** Dos dois lados: repete os pontos espelhados, do outro lado para cá. */
const dosDoisLados = (pontos: [number, number][]): [number, number][] => [...pontos, ...[...pontos].reverse().map(([x, h]): [number, number] => [-x, h])];

/** A pessoa de frente, desenhada em SVG (cabe em qualquer tamanho). */
export function desenharAvatar(a: Avatar): string {
  const p = a.pele;
  const cab = a.corCabelo;
  const fundoCab = escurecer(cab, 0.22);
  const partes: string[] = [];
  const add = (s: string): number => partes.push(s);
  const comChapeu = a.cabeca !== 'nada';
  add(`<ellipse cx="60" cy="191" rx="30" ry="4" fill="currentColor" opacity=".12"/>`);

  // Cabelo de trás: antes do corpo.
  if (a.cabelo === 'comprido') add(forma(dosDoisLados([[0.2, 1.62], [0.21, 1.4], [0.17, 1.24]]), fundoCab));
  if (a.cabelo === 'cacheado' && !comChapeu) add(bola(60, Y(1.62), 25, cab, 5, 6));
  if (a.cabelo === 'coque' && !comChapeu) add(bola(60, Y(1.775), 7.5, cab, 4, 4));

  // Pernas, parte de baixo e pés.
  for (const lado of [-1, 1]) {
    const x = lado * 0.104;
    if (a.baixo === 'calca') add(tubo(x, 0.83, 0.09, 0.078, a.corBaixo));
    else {
      add(tubo(x, 0.46, 0.09, 0.056, p));
      if (a.baixo === 'bermuda') add(tubo(x, 0.83, 0.42, 0.084, a.corBaixo));
    }
    const pe: [number, number][] = [[x - 0.06, 0.01], [x - 0.055, 0.07], [x - 0.035, 0.095], [x + 0.035, 0.095], [x + 0.055, 0.07], [x + 0.06, 0.01]];
    add(forma(pe, a.sapato ?? p) + forma([pe[0], pe[1], pe[4], pe[5]], escurecer(a.sapato ?? p, 0.12)));
  }
  if (a.baixo === 'saia') add(emPe(0, [[0.86, 0.2], [0.66, 0.225], [0.42, 0.25]], a.corBaixo));

  // Braços em tubo, com a mão em bola, e os ombros.
  for (const lado of [-1, 1]) {
    add(tubo(lado * 0.278, 1.3, 0.83, 0.053, a.mangasCompridas ? a.camisa : p));
    if (a.mangasCompridas) add(emPe(lado * 0.282, [[0.875, 0.058], [0.83, 0.058]], escurecer(a.camisa, 0.14), 3));
    add(bola(X(lado * 0.2865), Y(0.772), 6.4, p, 4, 3));
    add(bola(X(lado * 0.268), Y(1.326), 8, a.camisa));
  }
  if (a.pulseira) add(emPe(0.282, [[0.848, 0.06], [0.826, 0.06]], '#d4a23a', 3));

  // Tronco em cápsula e, logo em cima (sem pescoço), a cabeça grande.
  add(emPe(0, [[1.418, 0.11], [1.397, 0.152], [1.362, 0.186], [1.3, 0.208], [1.15, 0.213], [0.98, 0.213], [0.87, 0.2], [0.81, 0.15], [0.787, 0.07]], a.camisa));
  if (a.colar) add(`<path d="M${X(-0.13)} ${Y(1.4)} Q60 ${Y(1.27)} ${X(0.13)} ${Y(1.4)}" fill="none" stroke="#d4a23a" stroke-width="2.4" stroke-linecap="round"/>`);
  if (a.cabelo === 'trancas')
    for (const x of [-0.175, 0.175]) {
      for (let k = 0; k < 4; k++) add(bola(X(x * (1 + k * 0.04)), Y(1.47 - k * 0.075), 4.6 - k * 0.4, k % 2 ? fundoCab : cab, 3, 3));
      add(bola(X(x * 1.17), Y(1.2), 2.6, '#d42a2a', 2, 2));
    }
  for (const x of [-0.185, 0.185]) add(bola(X(x), Y(1.57), 3.8, p, 3, 3));
  const cy = 1.56;
  add(
    solido(
      60,
      Array.from({ length: 7 }, (_, i): [number, number] => [Y(cy + 0.17 * Math.cos((i / 6) * Math.PI)), Math.max(5, 0.181 * ESCALA * Math.sin((i / 6) * Math.PI))]),
      p,
      6,
    ),
  );

  // Rosto: olhos pretos com um brilho, nariz em bola e o sorriso.
  for (const x of [-0.07, 0.07]) {
    add(`<ellipse cx="${X(x)}" cy="${Y(1.586)}" rx="3" ry="3.5" fill="#16110e"/>`);
    add(`<circle cx="${X(x) - 0.9}" cy="${Y(1.586) - 1.3}" r="1" fill="#fff"/>`);
  }
  add(bola(60, Y(1.548), 2.2, escurecer(p, 0.06), 3, 3));
  add(`<path d="M${X(-0.05)} ${Y(1.505)} Q60 ${Y(1.465)} ${X(0.05)} ${Y(1.505)}" fill="none" stroke="#5a1f1a" stroke-width="1.7" stroke-linecap="round"/>`);
  if (a.oculos)
    add(
      `<g fill="none" stroke="#26211e" stroke-width="1.5"><circle cx="${X(-0.07)}" cy="${Y(1.586)}" r="5.4"/><circle cx="${X(0.07)}" cy="${Y(1.586)}" r="5.4"/><path d="M${X(-0.02)} ${Y(1.59)} H${X(0.02)} M${X(-0.121)} ${Y(1.59)} H${X(-0.19)} M${X(0.121)} ${Y(1.59)} H${X(0.19)}"/></g>`,
    );

  // Cabelo da frente: um casco em cima da cabeça.
  if (a.cabelo !== 'careca' && !comChapeu) {
    const casco = forma(dosDoisLados([[0.0, 1.765], [0.075, 1.755], [0.15, 1.7], [0.192, 1.62], [0.19, 1.575], [0.165, 1.6], [0.13, 1.655], [0.0, 1.675]]), cab);
    const luz = forma([[-0.14, 1.695], [-0.07, 1.75], [0.03, 1.755], [-0.02, 1.7]], escurecer(cab, -0.14));
    add(casco + luz);
  } else if (a.cabelo !== 'careca') for (const l of [-1, 1]) add(forma([[l * 0.19, 1.64], [l * 0.194, 1.575], [l * 0.165, 1.6], [l * 0.15, 1.64]], cab));

  // Na cabeça.
  const c = a.cabeca === 'chapeu-palha' ? '#d9c07a' : a.corCabeca;
  const fita = a.cabeca === 'chapeu-palha' ? '#5a3a26' : escurecer(c, 0.45);
  if (a.cabeca === 'chapeu-palha' || a.cabeca === 'chapeu') {
    add(emPe(0, [[1.825, 0.1], [1.8, 0.14], [1.68, 0.165]], c));
    add(emPe(0, [[1.715, 0.163], [1.68, 0.167]], fita));
    add(forma(dosDoisLados([[0.16, 1.685], [0.31, 1.665], [0.31, 1.65], [0.15, 1.64]]), c));
    add(forma(dosDoisLados([[0.31, 1.65], [0.15, 1.64], [0.05, 1.636]]), escurecer(c, 0.18)));
  } else if (a.cabeca === 'bone') {
    add(emPe(0, [[1.765, 0.06], [1.75, 0.11], [1.7, 0.165], [1.64, 0.19]], c));
    add(forma(dosDoisLados([[0.15, 1.655], [0.135, 1.62], [0.06, 1.612]]), escurecer(c, 0.2)));
  } else if (a.cabeca === 'lenco') {
    add(forma([[0.17, 1.64], [0.25, 1.67], [0.24, 1.6]], escurecer(c, 0.2)));
    add(emPe(0, [[1.755, 0.07], [1.735, 0.12], [1.69, 0.17], [1.635, 0.192]], c));
  }

  return `<svg viewBox="0 -8 120 206" xmlns="${SVG}" role="img" aria-label="Prévia do personagem">${partes.join('')}</svg>`;
}

// ---------- Janela para escolher ----------

const ESTILO = `
.avatar-janela {
  width: min(46rem, calc(100vw - 1.5rem));
  max-height: min(42rem, calc(100dvh - 1.5rem));
  padding: 0;
  border: 0;
  border-radius: 20px;
  color: var(--texto);
  background: var(--fundo);
  box-shadow: var(--sombra);
  font-family: var(--fonte, inherit);
  overflow: hidden;
}
.avatar-janela::backdrop { background: rgb(0 0 0 / 0.35); }
.avatar-janela[open] { display: flex; flex-direction: column; }
.avatar-topo { display: flex; align-items: center; gap: 0.75rem; padding: 1rem 1rem 0.5rem 1.25rem; }
.avatar-topo h2 { margin: 0; font-size: 1.15rem; flex: 1; }
.avatar-fechar {
  width: 2.25rem; height: 2.25rem; border: 0; border-radius: 999px;
  background: var(--botao); color: var(--texto); font-size: 1.3rem; line-height: 1; cursor: pointer;
}
.avatar-fechar:hover { background: var(--botao-hover); }
.avatar-corpo { display: grid; grid-template-columns: 13rem 1fr; gap: 1rem; padding: 0 1.25rem; min-height: 0; flex: 1; }
.avatar-previa {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem;
  border-radius: 16px; background: var(--botao); color: var(--texto); padding: 1rem 0.5rem;
}
.avatar-previa svg { width: 100%; max-height: 17rem; }
.avatar-previa p { margin: 0; font-size: 0.8rem; color: var(--texto-2); text-align: center; }
.avatar-opcoes { overflow-y: auto; padding-bottom: 0.5rem; }
.avatar-grupo { margin: 0 0 0.9rem; padding: 0; border: 0; }
.avatar-grupo legend { padding: 0; margin-bottom: 0.35rem; font-size: 0.82rem; font-weight: 700; color: var(--texto-2); }
.avatar-linha { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.avatar-linha + .avatar-linha { margin-top: 0.4rem; }
.avatar-chip {
  height: 2.1rem; padding: 0 0.8rem; border: 0; border-radius: 999px;
  background: var(--botao); color: var(--texto); font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer;
}
.avatar-chip:hover { background: var(--botao-hover); }
.avatar-chip[aria-pressed='true'] { background: var(--texto); color: var(--fundo); }
.avatar-cor {
  width: 2.1rem; height: 2.1rem; border-radius: 50%; cursor: pointer;
  border: 2px solid color-mix(in oklch, var(--texto) 14%, transparent);
  background: var(--amostra);
}
.avatar-cor[aria-pressed='true'] { outline: 2.5px solid var(--texto); outline-offset: 2px; }
.avatar-cor:focus-visible, .avatar-chip:focus-visible, .avatar-fechar:focus-visible, .avatar-acoes button:focus-visible {
  outline: 2.5px solid var(--acento); outline-offset: 2px;
}
.avatar-acoes { display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.75rem 1.25rem 1rem; border-top: 1px solid var(--linha); }
.avatar-acoes button {
  height: 2.5rem; padding: 0 1.1rem; border: 0; border-radius: 999px; font: inherit; font-weight: 700; cursor: pointer;
  background: var(--botao); color: var(--texto);
}
.avatar-acoes button:hover { background: var(--botao-hover); }
.avatar-acoes .avatar-pronto { background: var(--texto); color: var(--fundo); }
.avatar-acoes .avatar-pronto:hover { background: var(--texto-2); }
@media (max-width: 620px) {
  .avatar-corpo { grid-template-columns: 1fr; }
  .avatar-previa { flex-direction: row; padding: 0.5rem; }
  .avatar-previa svg { width: 5.5rem; max-height: 9rem; }
  .avatar-previa p { text-align: left; }
}
`;

let janela: HTMLDialogElement | null = null;

function botao(classe: string, rotulo: string, apertado: boolean, aoClicar: () => void, cor?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.setAttribute('aria-pressed', String(apertado));
  if (cor) {
    b.style.setProperty('--amostra', cor);
    b.setAttribute('aria-label', rotulo);
    b.title = rotulo;
  } else b.textContent = rotulo;
  b.addEventListener('click', aoClicar);
  return b;
}

function grupo(titulo: string, ...linhas: HTMLElement[]): HTMLFieldSetElement {
  const f = document.createElement('fieldset');
  f.className = 'avatar-grupo';
  const l = document.createElement('legend');
  l.textContent = titulo;
  f.append(l, ...linhas);
  return f;
}

function linha(...itens: HTMLElement[]): HTMLDivElement {
  const d = document.createElement('div');
  d.className = 'avatar-linha';
  d.append(...itens);
  return d;
}

const cores = (lista: Opcao<string>[], escolhida: string | null, f: (v: string) => void): HTMLDivElement =>
  linha(...lista.map((o) => botao('avatar-cor', o.nome, o.valor === escolhida, () => f(o.valor), o.valor)));
const chips = <T>(lista: Opcao<T>[], escolhida: T, f: (v: T) => void): HTMLDivElement =>
  linha(...lista.map((o) => botao('avatar-chip', o.nome, o.valor === escolhida, () => f(o.valor))));

function montar(corpo: HTMLElement, previa: HTMLElement): void {
  const a = avatar();
  previa.innerHTML = desenharAvatar(a);
  const m = (x: Partial<Avatar>): void => mudarAvatar(x);
  const cabecaComCor = a.cabeca !== 'nada' && a.cabeca !== 'chapeu-palha';
  const grupos = [
    grupo('Pele', cores(PELES, a.pele, (v) => m({ pele: v }))),
    grupo(
      'Cabelo',
      chips(ESTILOS_CABELO, a.cabelo, (v) => m({ cabelo: v })),
      ...(a.cabelo === 'careca' ? [] : [cores(CORES_CABELO, a.corCabelo, (v) => m({ corCabelo: v }))]),
    ),
    grupo('Na cabeça', chips(NA_CABECA, a.cabeca, (v) => m({ cabeca: v })), ...(cabecaComCor ? [cores(CORES_ROUPA, a.corCabeca, (v) => m({ corCabeca: v }))] : [])),
    grupo(
      'Camisa',
      chips(
        [
          { valor: true, nome: 'Manga comprida' },
          { valor: false, nome: 'Manga curta' },
        ],
        a.mangasCompridas,
        (v) => m({ mangasCompridas: v }),
      ),
      cores(CORES_ROUPA, a.camisa, (v) => m({ camisa: v })),
    ),
    grupo('Parte de baixo', chips(PARTES_DE_BAIXO, a.baixo, (v) => m({ baixo: v })), cores(CORES_ROUPA, a.corBaixo, (v) => m({ corBaixo: v }))),
    grupo(
      'Sapatos',
      linha(
        ...CORES_SAPATO.map((o) => botao('avatar-cor', o.nome, o.valor === a.sapato, () => m({ sapato: o.valor }), o.valor)),
        botao('avatar-chip', 'Descalço', a.sapato === null, () => m({ sapato: null })),
      ),
    ),
    grupo(
      'Acessórios',
      linha(
        botao('avatar-chip', 'Óculos', a.oculos, () => m({ oculos: !a.oculos })),
        botao('avatar-chip', 'Colar', a.colar, () => m({ colar: !a.colar })),
        botao('avatar-chip', 'Pulseira', a.pulseira, () => m({ pulseira: !a.pulseira })),
      ),
    ),
  ];
  // Mantém o foco no mesmo botão depois de redesenhar (para quem usa o teclado).
  const focado = document.activeElement instanceof HTMLElement && corpo.contains(document.activeElement) ? [...corpo.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement) : -1;
  const rolagem = corpo.scrollTop;
  corpo.replaceChildren(...grupos);
  corpo.scrollTop = rolagem;
  if (focado >= 0) corpo.querySelectorAll('button')[focado]?.focus();
}

const sortear = <T>(l: Opcao<T>[]): T => l[Math.floor(Math.random() * l.length)].valor;

/** Abre a janela para escolher o personagem. */
export function abrirAvatar(): void {
  if (!janela) {
    const estilo = document.createElement('style');
    estilo.textContent = ESTILO;
    document.head.append(estilo);
    janela = document.createElement('dialog');
    janela.className = 'avatar-janela';
    janela.setAttribute('aria-labelledby', 'avatar-titulo');
    janela.innerHTML = `
      <div class="avatar-topo"><h2 id="avatar-titulo">Seu personagem</h2><button type="button" class="avatar-fechar" aria-label="Fechar">×</button></div>
      <div class="avatar-corpo">
        <div class="avatar-previa"><div class="avatar-desenho"></div><p>É quem anda pelos lugares no modo primeira pessoa. Fica guardado neste navegador.</p></div>
        <div class="avatar-opcoes"></div>
      </div>
      <div class="avatar-acoes"><button type="button" class="avatar-sortear">Sortear</button><button type="button" class="avatar-pronto">Pronto</button></div>`;
    document.body.append(janela);
    const j = janela;
    const opcoes = j.querySelector<HTMLElement>('.avatar-opcoes')!;
    const desenho = j.querySelector<HTMLElement>('.avatar-desenho')!;
    j.querySelector('.avatar-fechar')!.addEventListener('click', () => j.close());
    j.querySelector('.avatar-pronto')!.addEventListener('click', () => j.close());
    j.querySelector('.avatar-sortear')!.addEventListener('click', () =>
      mudarAvatar({
        pele: sortear(PELES),
        cabelo: sortear(ESTILOS_CABELO),
        corCabelo: sortear(CORES_CABELO),
        cabeca: sortear(NA_CABECA),
        corCabeca: sortear(CORES_ROUPA),
        camisa: sortear(CORES_ROUPA),
        mangasCompridas: Math.random() < 0.5,
        baixo: sortear(PARTES_DE_BAIXO),
        corBaixo: sortear(CORES_ROUPA),
        sapato: Math.random() < 0.2 ? null : sortear(CORES_SAPATO),
        oculos: Math.random() < 0.3,
        colar: Math.random() < 0.3,
        pulseira: Math.random() < 0.3,
      }),
    );
    // Clicar fora da janela fecha.
    j.addEventListener('click', (e) => {
      if (e.target === j) j.close();
    });
    aoMudarAvatar(() => j.open && montar(opcoes, desenho));
  }
  montar(janela.querySelector('.avatar-opcoes')!, janela.querySelector('.avatar-desenho')!);
  janela.showModal();
}
