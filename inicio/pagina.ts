/**
 * Páginas de navegação do site da matéria:
 * - página inicial (/): todas as submatérias e projetos, com busca e filtros;
 * - página de submatéria (/<submateria>/): os projetos daquela submatéria.
 * Projetos ainda não criados aparecem como "Em breve".
 */
import '@fontsource-variable/lexend';
import '@fontsource-variable/fraunces';
import '../nucleo/estilos/base.css';
import './inicio.css';
import { h, normalizar, preencher } from '../nucleo/dom';
import { icone } from '../nucleo/icones';
import { aoMudarPreferencias, aplicarNoDocumento, mudarPreferencias, preferencias, temaEfetivo } from '../nucleo/preferencias';
import { MATERIA } from './catalogo';
import type { Projeto, Submateria } from './tipos-catalogo';

aplicarNoDocumento();
document.documentElement.dataset.materia = MATERIA.id;

const nomeSite = `${MATERIA.nome} 3D`;
const prontos = new Set(__PROJETOS_PRONTOS__);
const slugSub = document.body.dataset.submateria;
const subAtual = MATERIA.submaterias.find((s) => s.slug === slugSub);
/** Caminho até a página inicial: '../' numa submatéria, './' na inicial. */
const raiz = subAtual ? '../' : './';
const estaPronto = (sub: Submateria, p: Projeto): boolean => prontos.has(`${sub.slug}/${p.slug}`);
const total = MATERIA.submaterias.reduce((n, s) => n + s.projetos.length, 0);

let filtroSub = 'todas';
let soDisponiveis = false;
let busca = '';

// ---------- Topo ----------
const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><g stroke-linejoin="round" stroke-width="26" stroke="currentColor"><path d="M256 72 424 166 256 260 88 166Z" fill="var(--destaque)"/><path d="M88 166 256 260 256 448 88 354Z" fill="var(--acento)"/><path d="M424 166 256 260 256 448 424 354Z" fill="color-mix(in srgb, var(--acento) 55%, var(--tinta))"/></g></svg>`;

const botaoTema = h('button', { class: 'botao-icone', type: 'button', onclick: () => mudarPreferencias({ tema: temaEfetivo() === 'escuro' ? 'claro' : 'escuro' }) });
const botaoProjetor = h(
  'button',
  { class: 'botao-icone alternavel', type: 'button', 'aria-label': 'Modo projetor', title: 'Modo projetor (letras maiores)', onclick: () => mudarPreferencias({ projetor: !preferencias().projetor }) },
  icone('projetor'),
);
const atualizarTopo = (): void => {
  const escuro = temaEfetivo() === 'escuro';
  preencher(botaoTema, icone(escuro ? 'sol' : 'lua'));
  botaoTema.setAttribute('aria-label', escuro ? 'Usar tema claro' : 'Usar tema escuro');
  botaoTema.title = botaoTema.getAttribute('aria-label')!;
  botaoProjetor.setAttribute('aria-pressed', String(preferencias().projetor));
};
aoMudarPreferencias(atualizarTopo);
atualizarTopo();

const logo = h('span', { class: 'marca-logo' });
logo.innerHTML = LOGO;
const marca = h('a', { class: 'marca', href: raiz }, logo, h('span', {}, nomeSite));
const topo = h('header', { class: 'portal-topo' }, marca, h('div', { class: 'portal-topo-acoes' }, botaoProjetor, botaoTema));

// ---------- Abertura ----------
function numeros(itens: [string, number][]): HTMLElement {
  return h('dl', { class: 'abertura-numeros' }, ...itens.map(([rotulo, valor]) => h('div', {}, h('dt', {}, rotulo), h('dd', {}, String(valor)))));
}

const abertura = subAtual
  ? h(
      'section',
      { class: 'abertura compacta' },
      h('nav', { class: 'trilha', 'aria-label': 'Você está em' }, h('a', { href: raiz }, nomeSite), h('span', { 'aria-hidden': 'true' }, '/'), h('span', { 'aria-current': 'page' }, subAtual.nome)),
      h('h1', {}, subAtual.nome),
      h('p', { class: 'abertura-texto' }, subAtual.descricao),
      numeros([
        ['projetos', subAtual.projetos.length],
        ['já disponíveis', subAtual.projetos.filter((p) => estaPronto(subAtual, p)).length],
      ]),
    )
  : h(
      'section',
      { class: 'abertura' },
      h('p', { class: 'abertura-sobre' }, h('span', { class: 'abertura-icone' }, icone(MATERIA.id)), 'Do 1º ano do fundamental ao 3º do médio'),
      h('h1', {}, MATERIA.chamada[0], h('em', {}, MATERIA.chamada[1]), MATERIA.chamada[2]),
      h(
        'p',
        { class: 'abertura-texto' },
        `${MATERIA.frase} São ${total} projetos 3D interativos. Cada um tem três modos: explorar livremente, seguir uma aula guiada e responder a um quiz. Funcionam no computador da sala, no projetor, no tablet e no celular.`,
      ),
      numeros([
        ['projetos', total],
        ['já disponíveis', MATERIA.submaterias.reduce((n, s) => n + s.projetos.filter((p) => estaPronto(s, p)).length, 0)],
        ['submatérias', MATERIA.submaterias.length],
      ]),
    );

// ---------- Filtros (só na página inicial) ----------
const campoBusca = h('input', { type: 'search', class: 'busca-campo', placeholder: 'Buscar projeto…', 'aria-label': 'Buscar projeto' });
campoBusca.addEventListener('input', () => {
  busca = normalizar(campoBusca.value.trim());
  desenhar();
});

const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar por submatéria' });
function desenharChips(): void {
  const opcoes: [string, string][] = [['todas', 'Todas'], ...MATERIA.submaterias.map((s) => [s.slug, s.nome] as [string, string])];
  preencher(
    chips,
    ...opcoes.map(([slug, nome]) =>
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(filtroSub === slug), onclick: () => { filtroSub = slug; desenharChips(); desenhar(); } }, nome),
    ),
  );
}

const entradaDisponiveis = h('input', { type: 'checkbox' });
entradaDisponiveis.addEventListener('change', () => {
  soDisponiveis = entradaDisponiveis.checked;
  desenhar();
});

const filtros = h(
  'div',
  { class: 'filtros' },
  h('label', { class: 'busca' }, icone('buscar'), campoBusca),
  !subAtual && chips,
  h('label', { class: 'interruptor pequeno' }, entradaDisponiveis, h('span', { class: 'interruptor-trilho', 'aria-hidden': 'true' }), 'Só os disponíveis'),
);
if (!subAtual) desenharChips();

// ---------- Lista ----------
const lista = h('div', { class: 'lista' });
const contagem = h('p', { class: 'contagem', role: 'status', 'aria-live': 'polite' });

function cartao(sub: Submateria, p: Projeto): HTMLElement {
  const pronto = estaPronto(sub, p);
  const filhos = [
    h('span', { class: 'cartao-numero' }, String(p.numero).padStart(3, '0')),
    h('h3', { class: 'cartao-titulo' }, p.titulo),
    h('p', { class: 'cartao-texto' }, p.descricao),
    h('span', { class: 'cartao-status' }, pronto ? 'Abrir' : 'Em breve', pronto && icone('avancar')),
  ];
  const href = subAtual ? `./${p.slug}/` : `./${sub.slug}/${p.slug}/`;
  return pronto ? h('a', { class: 'cartao pronto', href }, ...filhos) : h('div', { class: 'cartao', 'aria-disabled': 'true' }, ...filhos);
}

function desenhar(): void {
  let visiveis = 0;
  const subs = subAtual ? [subAtual] : MATERIA.submaterias.filter((s) => filtroSub === 'todas' || s.slug === filtroSub);
  const secoes = subs.flatMap((sub) => {
    const projetos = sub.projetos.filter((p) => {
      if (soDisponiveis && !estaPronto(sub, p)) return false;
      return !busca || normalizar(`${p.titulo} ${p.descricao} ${sub.nome} ${p.numero}`).includes(busca);
    });
    if (!projetos.length) return [];
    visiveis += projetos.length;
    const grade = h('div', { class: 'grade' }, ...projetos.map((p) => cartao(sub, p)));
    if (subAtual) return [grade];
    return [
      h(
        'section',
        { class: 'sub', id: sub.slug },
        h('header', { class: 'sub-topo' }, h('h2', {}, h('a', { href: `./${sub.slug}/` }, sub.nome)), h('span', { class: 'sub-total' }, `${projetos.length}`)),
        h('p', { class: 'sub-descricao' }, sub.descricao),
        grade,
      ),
    ];
  });

  const filtrando = busca || soDisponiveis || filtroSub !== 'todas';
  contagem.textContent = visiveis && filtrando ? `${visiveis} ${visiveis === 1 ? 'projeto encontrado' : 'projetos encontrados'}` : '';
  preencher(
    lista,
    ...(secoes.length
      ? secoes
      : [h('div', { class: 'vazio' }, h('p', {}, 'Nenhum projeto encontrado.'), h('p', { class: 'nota' }, soDisponiveis ? 'Desligue "Só os disponíveis" para ver também os que estão a caminho.' : 'Tente outra palavra.'))]),
  );
}

// ---------- Outras submatérias (na página de submatéria) ----------
const outras = subAtual
  ? h(
      'nav',
      { class: 'outras', 'aria-label': `Outras partes de ${MATERIA.nome}` },
      h('h2', {}, `Mais em ${nomeSite}`),
      h(
        'ul',
        {},
        ...MATERIA.submaterias
          .filter((s) => s !== subAtual)
          .map((s) => h('li', {}, h('a', { href: `../${s.slug}/` }, h('strong', {}, s.nome), h('span', {}, `${s.projetos.length} projetos`)))),
      ),
    )
  : null;

const rodape = h(
  'footer',
  { class: 'portal-rodape' },
  h('p', {}, 'Depois de abertos uma vez com internet, os projetos continuam funcionando sem conexão.'),
  h('p', { class: 'nota' }, 'Ícones Puffy Filled por ', h('a', { href: 'https://icons8.com', target: '_blank', rel: 'noopener' }, 'Icons8'), '. 3D com Three.js.'),
);

document.title = subAtual ? `${subAtual.nome} · ${nomeSite}` : `${nomeSite} · projetos 3D interativos`;
document.body.append(h('div', { class: 'portal' }, topo, h('main', {}, abertura, filtros, contagem, lista, outras), rodape));
desenhar();
