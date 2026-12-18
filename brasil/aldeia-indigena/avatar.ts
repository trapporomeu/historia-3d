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
/** A mesma cor (#rrggbb), mais escura: f = 0,2 tira 20% da luz. */
function escurecer(cor: string, f: number): string {
  const n = parseInt(cor.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)));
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

/** A pessoa de frente, desenhada em SVG (cabe em qualquer tamanho). */
export function desenharAvatar(a: Avatar): string {
  const p = a.pele;
  const sombraPele = escurecer(p, 0.18);
  const partes: string[] = [];
  const add = (s: string): number => partes.push(s);
  add(`<ellipse cx="60" cy="193" rx="30" ry="4" fill="currentColor" opacity=".12"/>`);

  // Cabelo de trás (comprido, black, tranças): antes da cabeça.
  if (a.cabelo === 'comprido') add(`<path d="M38 34 Q36 74 44 82 L76 82 Q84 74 82 34 Z" fill="${a.corCabelo}"/>`);
  if (a.cabelo === 'cacheado') add(`<circle cx="60" cy="33" r="27" fill="${a.corCabelo}"/>`);
  if (a.cabelo === 'trancas')
    for (const x of [41, 79]) {
      add(`<rect x="${x - 4}" y="34" width="8" height="44" rx="4" fill="${a.corCabelo}"/>`);
      for (let y = 42; y < 76; y += 8) add(`<rect x="${x - 4.5}" y="${y}" width="9" height="2" rx="1" fill="${escurecer(a.corCabelo, 0.3)}"/>`);
    }

  // Pernas e parte de baixo.
  const perna = (cx: number, y0: number, y1: number, r0: number, r1: number, cor: string): number =>
    add(solido(cx, [[y0, r0], [(y0 + y1) / 2, (r0 + r1) / 2], [y1, r1]], cor, 3));
  const pernaPele = (x: number, y0: number): number => perna(x + 6, y0, 182, 6, 5, p);
  if (a.baixo === 'calca') {
    perna(52, 106, 182, 7.5, 6, a.corBaixo);
    perna(68, 106, 182, 7.5, 6, a.corBaixo);
  } else if (a.baixo === 'bermuda') {
    pernaPele(47, 130);
    pernaPele(61, 130);
    perna(52.5, 106, 144, 7.5, 7.5, a.corBaixo);
    perna(67.5, 106, 144, 7.5, 7.5, a.corBaixo);
  } else {
    pernaPele(48, 150);
    pernaPele(60, 150);
    add(solido(60, [[106, 17], [136, 21], [166, 26]], a.corBaixo));
  }
  // Pés.
  for (const [x, lado] of [
    [52.5, -1],
    [67.5, 1],
  ] as const) {
    const cor = a.sapato ?? p;
    add(`<rect x="${x - 9 + lado * 2}" y="${a.sapato ? 179 : 180}" width="18" height="${a.sapato ? 10 : 8}" rx="2" fill="${cor}"/>`);
  }

  // Braços (atrás do tronco nos ombros).
  for (const lado of [-1, 1]) {
    const cx = lado < 0 ? 35 : 85;
    add(solido(cx, [[72, 5.5], [92, 5], [112, 4.5]], a.mangasCompridas ? a.camisa : p, 3));
    add(bola(cx, 117, 6.5, p, 3, 3));
    add(bola(cx, 73, 9, a.camisa));
  }
  if (a.pulseira) add(`<rect x="78.5" y="106" width="13" height="4" rx="2" fill="#d4a23a"/>`);

  // Tronco, pescoço, cabeça.
  add(`<rect x="54" y="50" width="12" height="16" fill="${sombraPele}"/>`);
  add(solido(60, [[62, 11], [72, 18.5], [86, 22.5], [98, 23], [108, 19], [113, 14]], a.camisa));
  if (a.colar) {
    add(`<path d="M50 63 Q60 76 70 63" fill="none" stroke="#c9a04a" stroke-width="2"/>`);
    add(`<circle cx="60" cy="71" r="2.6" fill="#b0563f"/>`);
  }
  add(bola(60, 36, 19, p, 6, 6));
  add(`<circle cx="53" cy="37" r="2.1" fill="#1d1712"/><circle cx="67" cy="37" r="2.1" fill="#1d1712"/>`);
  add(`<path d="M54 45 Q60 49 66 45" fill="none" stroke="#1d1712" stroke-width="1.6" stroke-linecap="round"/>`);
  if (a.oculos)
    add(
      `<g fill="none" stroke="#2a2a30" stroke-width="1.6"><circle cx="53" cy="37" r="5.2"/><circle cx="67" cy="37" r="5.2"/><path d="M58.2 37 h3.6 M42 36 h5.8 M72.2 36 h5.8"/></g>`,
    );

  // Cabelo da frente.
  const topo = `M42 34 Q42 16 60 16 Q78 16 78 34 Q72 25 60 25 Q48 25 42 34 Z`;
  if (a.cabelo === 'curto' || a.cabelo === 'comprido' || a.cabelo === 'trancas') add(`<path d="${topo}" fill="${a.corCabelo}"/>`);
  if (a.cabelo === 'cacheado') add(`<path d="M40 33 Q42 14 60 14 Q78 14 80 33 Q72 24 60 24 Q48 24 40 33 Z" fill="${a.corCabelo}"/>`);
  if (a.cabelo === 'coque') {
    add(`<circle cx="60" cy="13" r="8" fill="${a.corCabelo}"/>`);
    add(`<path d="${topo}" fill="${a.corCabelo}"/>`);
  }

  // Na cabeça.
  const c = a.cabeca === 'chapeu-palha' ? '#d8c27a' : a.corCabeca;
  if (a.cabeca === 'chapeu-palha' || a.cabeca === 'chapeu') {
    add(`<ellipse cx="60" cy="24" rx="31" ry="5" fill="${c}"/>`);
    add(`<path d="M46 24 L48 8 Q60 4 72 8 L74 24 Z" fill="${c}"/>`);
    add(`<rect x="46.5" y="17" width="27" height="4" fill="${escurecer(c, 0.35)}"/>`);
  } else if (a.cabeca === 'bone') {
    add(`<path d="M42 27 Q42 12 60 12 Q78 12 78 27 Z" fill="${c}"/>`);
    add(`<path d="M60 25 L90 25 Q90 30 82 30 L60 30 Z" fill="${escurecer(c, 0.2)}"/>`);
  } else if (a.cabeca === 'lenco') {
    add(`<path d="M41 32 Q41 14 60 14 Q79 14 79 32 Q70 24 60 24 Q50 24 41 32 Z" fill="${c}"/>`);
    add(`<path d="M76 24 L88 18 L86 30 Z" fill="${escurecer(c, 0.15)}"/>`);
  }

  return `<svg viewBox="0 0 120 200" xmlns="${SVG}" role="img" aria-label="Prévia do personagem">${partes.join('')}</svg>`;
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
