/*
 * CRÉDITOS desta página: ícones Puffy Filled por Icons8 (https://icons8.com);
 * 3D com Three.js (MIT); texto em Figtree e títulos em Bricolage Grotesque,
 * Source Serif 4, EB Garamond ou Space Grotesk, todas sob a SIL Open Font License.
 */

/**
 * Páginas de navegação do site da matéria:
 * - página inicial (/): vitrine 3D, busca e todos os projetos por submatéria;
 * - página de submatéria (/<submateria>/): os projetos daquela submatéria.
 * Cada projeto é independente: esta página só aponta para a pasta dele.
 */
import './fontes';
import './comum/estilos/base.css';
import './inicio.css';
import { h, normalizar, preencher } from './comum/dom';
import { icone, iconeSubmateria } from './comum/icones';
import { aoMudarPreferencias, aplicarNoDocumento, mudarPreferencias, preferencias, temaEfetivo } from './comum/preferencias';
import { MATERIA } from './catalogo';
import type { Materia, Projeto, Submateria } from './tipos-catalogo';

aplicarNoDocumento();
document.documentElement.dataset.materia = MATERIA.id;

/** Dica que aparece sobre a vitrine 3D de cada matéria. */
const DICA: Record<Materia, string> = {
  ciencias: 'Arraste para girar a célula',
  geografia: 'Arraste para girar o terreno',
  historia: 'Toque na ampulheta para virar',
  matematica: 'Arraste para girar o sólido',
};

const nomeSite = `${MATERIA.nome} 3D`;
const prontos = new Set(__PROJETOS_PRONTOS__);
const slugSub = document.body.dataset.submateria;
const subAtual = MATERIA.submaterias.find((s) => s.slug === slugSub);
/** Caminho até a página inicial: '../' numa submatéria, './' na inicial. */
const raiz = subAtual ? '../' : './';
const estaPronto = (sub: Submateria, p: Projeto): boolean => prontos.has(`${sub.slug}/${p.slug}`);

let busca = '';

// ---------- Topo ----------
const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><g stroke-linejoin="round" stroke-width="26" stroke="currentColor"><path d="M256 72 424 166 256 260 88 166Z" fill="var(--destaque)"/><path d="M88 166 256 260 256 448 88 354Z" fill="var(--acento)"/><path d="M424 166 256 260 256 448 424 354Z" fill="var(--superficie)"/></g></svg>`;

const botaoTema = h('button', { class: 'botao-icone', type: 'button', onclick: () => mudarPreferencias({ tema: temaEfetivo() === 'escuro' ? 'claro' : 'escuro' }) });
const botaoProjetor = h(
  'button',
  { class: 'botao-icone alternavel', type: 'button', 'aria-label': 'Modo projetor', title: 'Modo projetor: letras maiores', onclick: () => mudarPreferencias({ projetor: !preferencias().projetor }) },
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
const marca = h('a', { class: 'marca', href: raiz }, logo, h('span', { class: 'marca-nome' }, nomeSite));
const topo = h('header', { class: 'portal-topo' }, marca, h('div', { class: 'portal-topo-acoes' }, botaoProjetor, botaoTema));

// ---------- Abertura ----------
const vitrineEl = h('figure', { class: `vitrine vitrine-${MATERIA.id}` });

const abertura = subAtual
  ? h(
      'section',
      { class: 'abertura compacta' },
      h('a', { class: 'trilha', href: raiz }, icone('voltar'), nomeSite),
      h('h1', {}, h('span', { class: 'abertura-icone' }, iconeSubmateria(subAtual.slug)), subAtual.nome),
      h('p', { class: 'abertura-texto' }, subAtual.descricao),
    )
  : h(
      'section',
      { class: 'abertura' },
      h(
        'div',
        { class: 'abertura-texto-bloco' },
        h('h1', {}, MATERIA.chamada[0], h('em', {}, MATERIA.chamada[1]), MATERIA.chamada[2]),
        h('p', { class: 'abertura-texto' }, MATERIA.frase),
      ),
      vitrineEl,
    );

// ---------- Busca e atalhos ----------
const campoBusca = h('input', { type: 'search', class: 'busca-campo', placeholder: 'Buscar projeto', 'aria-label': 'Buscar projeto' });
campoBusca.addEventListener('input', () => {
  busca = normalizar(campoBusca.value.trim());
  desenhar();
});

const atalhos = subAtual
  ? null
  : h(
      'nav',
      { class: 'atalhos', 'aria-label': 'Ir para a submatéria' },
      ...MATERIA.submaterias.map((s) => h('a', { class: 'atalho', href: `#${s.slug}` }, iconeSubmateria(s.slug), s.nome)),
    );

const filtros = h('div', { class: 'filtros' }, h('label', { class: 'busca' }, icone('buscar'), campoBusca), atalhos);

// ---------- Lista ----------
const lista = h('div', { class: 'lista' });
const contagem = h('p', { class: 'contagem', role: 'status', 'aria-live': 'polite' });

function cartao(sub: Submateria, p: Projeto): HTMLElement {
  if (estaPronto(sub, p)) {
    const href = subAtual ? `./${p.slug}/` : `./${sub.slug}/${p.slug}/`;
    return h(
      'a',
      { class: 'cartao pronto', href },
      h('h3', { class: 'cartao-titulo' }, p.titulo),
      h('p', { class: 'cartao-texto' }, p.descricao),
      h('span', { class: 'cartao-abrir' }, 'Abrir', icone('avancar')),
    );
  }
  return h(
    'div',
    { class: 'cartao' },
    h('h3', { class: 'cartao-titulo' }, p.titulo),
    h('p', { class: 'cartao-texto' }, p.descricao),
    h('span', { class: 'cartao-breve' }, 'Em breve'),
  );
}

function desenhar(): void {
  let visiveis = 0;
  const subs = subAtual ? [subAtual] : MATERIA.submaterias;
  const secoes = subs.flatMap((sub) => {
    const projetos = sub.projetos.filter((p) => !busca || normalizar(`${p.titulo} ${p.descricao} ${sub.nome}`).includes(busca));
    if (!projetos.length) return [];
    visiveis += projetos.length;
    const grade = h('div', { class: 'grade' }, ...projetos.map((p) => cartao(sub, p)));
    if (subAtual) return [grade];
    return [
      h(
        'section',
        { class: 'sub', id: sub.slug },
        h(
          'header',
          { class: 'sub-topo' },
          h('h2', {}, h('a', { href: `./${sub.slug}/` }, h('span', { class: 'sub-icone' }, iconeSubmateria(sub.slug)), sub.nome)),
          h('p', { class: 'sub-descricao' }, sub.descricao),
        ),
        grade,
      ),
    ];
  });

  contagem.textContent = busca && visiveis ? `${visiveis} ${visiveis === 1 ? 'projeto encontrado' : 'projetos encontrados'}` : '';
  preencher(lista, ...(secoes.length ? secoes : [h('p', { class: 'vazio' }, `Nenhum projeto com “${campoBusca.value.trim()}”.`)]));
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
          .map((s) => h('li', {}, h('a', { href: `../${s.slug}/` }, iconeSubmateria(s.slug), s.nome))),
      ),
    )
  : null;

const rodape = h('footer', { class: 'portal-rodape' }, h('p', {}, 'Depois de aberto uma vez, o site funciona sem internet.'));

document.title = subAtual ? `${subAtual.nome} · ${nomeSite}` : nomeSite;
document.body.append(h('div', { class: 'portal' }, topo, h('main', {}, abertura, filtros, contagem, lista, outras), rodape));
desenhar();

// ---------- Fundo com curvas de nível (Geografia) ----------
if (MATERIA.id === 'geografia' && !subAtual) {
  void import('./vitrines/curvas').then(({ fundoCurvasDeNivel }) => fundoCurvasDeNivel(abertura));
}

// ---------- Vitrine 3D (só na página inicial; carregada depois do resto) ----------
if (!subAtual) void import('./montar-vitrine').then(({ montarVitrine }) => montarVitrine(vitrineEl, MATERIA.id, DICA[MATERIA.id]));
