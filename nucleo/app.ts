/**
 * Ponto de entrada de todo site: monta a interface padrão (topo, palco 3D, painel,
 * linha do tempo), os três modos (Explorar, Aula guiada, Quiz) e as configurações.
 *
 * Uso, no main.ts de um site:
 *   criarSite({ conteudo, montar: (ctx) => { ...cria os objetos 3D e chama ctx.peca(...) } });
 */
import * as THREE from 'three';
import '@fontsource-variable/lexend';
import '@fontsource-variable/fraunces';
import './estilos/base.css';
import './estilos/site.css';
import { Cena, type OpcoesCena } from './cena';
import { h, preencher } from './dom';
import { icone } from './icones';
import { LinhaDoTempo, type Etapa } from './linha-do-tempo';
import { Camadas, Corte, Pecas, rotular, type OpcoesCorte } from './pecas';
import { aplicarNoDocumento, aoMudarPreferencias, mudarPreferencias, preferencias, type Preferencias } from './preferencias';
import { Quiz } from './quiz';
import type { Conteudo, Materia, Vetor3 } from './tipos';

export const NOMES_MATERIAS: Record<Materia, string> = {
  ciencias: 'Ciências',
  geografia: 'Geografia',
  historia: 'História',
  matematica: 'Matemática',
};

/** O que o site recebe para montar a própria cena. */
export interface Contexto {
  cena: Cena;
  pecas: Pecas;
  camadas: Camadas;
  conteudo: Conteudo;
  /** Registra um objeto como peça clicável, com rótulo do nome (a menos que rotulo seja false). */
  peca(id: string, obj: THREE.Object3D, rotulo?: { deslocamento?: Vetor3 } | false): void;
  /** Registra um grupo que pode ser ligado e desligado no painel. */
  camada(id: string, obj: THREE.Object3D): void;
  /** Liga o controle de corte para ver o interior dos objetos. */
  corte(opcoes: OpcoesCorte): Corte;
  /** Mostra a barra de linha do tempo para uma animação GSAP. */
  linhaDoTempo(tl: gsap.core.Timeline, etapas?: Etapa[]): LinhaDoTempo;
  /** Ação nomeada que a aula guiada pode disparar (campo "acao" do passo). */
  acao(nome: string, f: () => void): void;
}

export interface OpcoesSite {
  conteudo: Conteudo;
  /** Caminho até a página inicial da matéria. Padrão: duas pastas acima (submatéria/projeto/). */
  raiz?: string;
  cena?: OpcoesCena;
  montar(ctx: Contexto): void | Promise<void>;
}

type Modo = 'explorar' | 'aula' | 'quiz';

export async function criarSite(opcoes: OpcoesSite): Promise<void> {
  const { conteudo } = opcoes;
  const raiz = opcoes.raiz ?? '../../';
  const nomeSite = `${NOMES_MATERIAS[conteudo.materia]} 3D`;
  aplicarNoDocumento();
  document.title = `${conteudo.titulo} · ${nomeSite}`;
  document.documentElement.dataset.materia = conteudo.materia;
  document.documentElement.lang = 'pt-BR';

  const nomeDaPeca = (id: string): string => conteudo.pecas.find((p) => p.id === id)?.nome ?? id;

  // ---------- Estrutura ----------
  const palco = h('main', { class: 'palco', id: 'palco' });
  const painel = h('aside', { class: 'painel', 'aria-label': 'Informações' });
  const rodape = h('footer', { class: 'rodape', hidden: true });
  const botoesModo = {} as Record<Modo, HTMLButtonElement>;
  const criarBotaoModo = (modo: Modo, nome: string, ic: 'explorar' | 'aula' | 'quiz', disponivel: boolean) =>
    (botoesModo[modo] = h(
      'button',
      { class: 'modo', type: 'button', role: 'tab', 'aria-selected': 'false', disabled: !disponivel, onclick: () => trocarModo(modo) },
      icone(ic),
      h('span', {}, nome),
    ));

  const dialogoConfig = criarDialogoConfig();
  const dialogoCreditos = criarDialogoCreditos(conteudo);

  const topo = h(
    'header',
    { class: 'topo' },
    h('a', { class: 'topo-voltar', href: '../', title: `Voltar para ${conteudo.submateria}` }, icone('voltar'), h('span', {}, conteudo.submateria)),
    h(
      'div',
      { class: 'topo-titulo' },
      h('a', { class: 'selo-materia', href: raiz, title: `Página inicial de ${nomeSite}` }, icone(conteudo.materia), nomeSite),
      h('h1', {}, conteudo.titulo),
    ),
    h(
      'nav',
      { class: 'modos', role: 'tablist', 'aria-label': 'Modo' },
      criarBotaoModo('explorar', 'Explorar', 'explorar', true),
      criarBotaoModo('aula', 'Aula guiada', 'aula', !!conteudo.aula?.length),
      criarBotaoModo('quiz', 'Quiz', 'quiz', !!conteudo.quiz?.length),
    ),
    h(
      'div',
      { class: 'topo-acoes' },
      botaoAlternavel('projetor', 'Modo projetor', () => preferencias().projetor, (v) => mudarPreferencias({ projetor: v })),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Configurações', title: 'Configurações', onclick: () => dialogoConfig.showModal() }, icone('config')),
      h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Tela cheia', title: 'Tela cheia', onclick: alternarTelaCheia }, icone('tela-cheia')),
    ),
  );

  const site = h('div', { class: 'site', 'data-materia': conteudo.materia }, topo, h('div', { class: 'corpo' }, palco, painel), rodape);
  document.body.append(site, dialogoConfig, dialogoCreditos);

  const carregando = h(
    'div',
    { class: 'carregando', role: 'status' },
    h('div', { class: 'carregando-cubo', 'aria-hidden': 'true' }),
    h('p', {}, 'Montando a cena 3D…'),
    h('div', { class: 'carregando-barra' }, h('span', {})),
  );
  palco.append(carregando);
  THREE.DefaultLoadingManager.onProgress = (_url, feitos, total) => {
    (carregando.querySelector('.carregando-barra span') as HTMLElement).style.width = `${(feitos / total) * 100}%`;
  };

  // ---------- Cena ----------
  let cena: Cena;
  try {
    cena = new Cena(palco, opcoes.cena);
  } catch (erro) {
    console.error(erro);
    preencher(
      carregando,
      h('p', { class: 'erro' }, 'Este navegador ou computador não conseguiu abrir a cena 3D.'),
      h('p', { class: 'nota' }, 'Tente atualizar o navegador (Chrome, Edge ou Firefox) ou ativar a aceleração por hardware nas configurações dele.'),
    );
    return;
  }
  const pecas = new Pecas(cena);
  const camadas = new Camadas();
  // Em desenvolvimento, deixa a cena acessível no console para depurar.
  if (import.meta.env.DEV) Object.assign(window, { __sites3d: { cena, pecas, THREE } });
  const acoes = new Map<string, () => void>();
  let linha: LinhaDoTempo | null = null;
  let corte: Corte | null = null;

  const ctx: Contexto = {
    cena,
    pecas,
    camadas,
    conteudo,
    peca(id, obj, rotulo = {}) {
      pecas.registrar(id, obj);
      if (rotulo !== false) rotular(obj, nomeDaPeca(id), rotulo.deslocamento);
    },
    camada(id, obj) {
      camadas.registrar(id, obj, conteudo.camadas?.find((c) => c.id === id)?.ligada ?? true);
    },
    corte(op) {
      corte = new Corte(op);
      return corte;
    },
    linhaDoTempo(tl, etapas) {
      linha = new LinhaDoTempo(tl, etapas);
      preencher(rodape, linha.el);
      rodape.hidden = false;
      return linha;
    },
    acao(nome, f) {
      acoes.set(nome, f);
    },
  };

  await opcoes.montar(ctx);
  carregando.classList.add('saindo');
  setTimeout(() => carregando.remove(), 500);

  // ---------- Ferramentas sobre o palco ----------
  const ferramentas = h(
    'div',
    { class: 'palco-ferramentas', role: 'toolbar', 'aria-label': 'Câmera' },
    h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Aproximar', title: 'Aproximar', onclick: () => cena.zoom(0.75) }, icone('zoom-mais')),
    h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Afastar', title: 'Afastar', onclick: () => cena.zoom(1.33) }, icone('zoom-menos')),
    h('button', { class: 'botao-icone', type: 'button', 'aria-label': 'Vista inicial', title: 'Vista inicial', onclick: () => { pecas.selecionar(null); void cena.vistaInicial(); } }, icone('enquadrar')),
    botaoAlternavel('rotulos', 'Mostrar nomes', () => preferencias().rotulos, (v) => mudarPreferencias({ rotulos: v })),
  );
  palco.append(ferramentas);

  if (corte) {
    const c = corte as Corte;
    const deslizante = h('input', { type: 'range', min: 0, max: 1000, value: 500, class: 'corte-deslizante', 'aria-label': 'Profundidade do corte' });
    const controleCorte = h('div', { class: 'corte-controle', hidden: true }, h('span', {}, 'Corte'), deslizante);
    deslizante.addEventListener('input', () => c.posicionar(Number(deslizante.value) / 1000));
    ferramentas.append(
      botaoAlternavel('corte', 'Corte', () => c.ligado, (v) => {
        c.ligar(v);
        controleCorte.hidden = !v;
        c.posicionar(Number(deslizante.value) / 1000);
      }),
    );
    palco.append(controleCorte);
    acoes.set('corte-ligar', () => {
      if (!c.ligado) (ferramentas.querySelector('[data-chave="corte"]') as HTMLButtonElement).click();
    });
    acoes.set('corte-desligar', () => {
      if (c.ligado) (ferramentas.querySelector('[data-chave="corte"]') as HTMLButtonElement).click();
    });
  }

  // ---------- Modos ----------
  let modo: Modo = 'explorar';
  let quiz: Quiz | null = null;
  let passo = 0;

  function trocarModo(novo: Modo): void {
    quiz?.parar();
    modo = novo;
    for (const [m, b] of Object.entries(botoesModo)) b.setAttribute('aria-selected', String(m === novo));
    site.dataset.modo = novo;
    if (novo === 'explorar') desenharExplorar();
    if (novo === 'aula') irParaPasso(0);
    if (novo === 'quiz') {
      quiz = new Quiz(conteudo.quiz ?? [], pecas, nomeDaPeca);
      preencher(painel, h('div', { class: 'painel-secao' }, h('h2', { class: 'painel-titulo' }, icone('quiz'), 'Quiz'), quiz.el));
      quiz.iniciar();
    }
  }

  function desenharExplorar(): void {
    const id = pecas.atual;
    const peca = id ? conteudo.pecas.find((p) => p.id === id) : undefined;
    const detalhe = peca
      ? h(
          'article',
          { class: 'detalhe' },
          h('p', { class: 'detalhe-sobretitulo' }, 'Peça selecionada'),
          h('h2', { class: 'detalhe-nome' }, peca.nome),
          h('p', { class: 'detalhe-texto' }, peca.descricao),
          peca.curiosidade && h('div', { class: 'curiosidade' }, h('strong', {}, 'Você sabia?'), h('p', {}, peca.curiosidade)),
          h(
            'div',
            { class: 'detalhe-acoes' },
            h('button', { class: 'botao', type: 'button', onclick: () => { const o = pecas.objeto(peca.id); if (o) void cena.enquadrar(o); } }, icone('zoom-mais'), 'Ver de perto'),
            h('button', { class: 'botao discreto', type: 'button', onclick: () => pecas.selecionar(null) }, icone('fechar'), 'Fechar'),
          ),
        )
      : h(
          'article',
          { class: 'detalhe intro' },
          h('p', { class: 'detalhe-texto' }, conteudo.resumo),
          h('p', { class: 'dica' }, icone('explorar'), 'Arraste para girar, use a roda do mouse (ou dois dedos) para aproximar e clique numa peça para saber mais.'),
          conteudo.bncc.length > 0 && h('p', { class: 'bncc' }, h('span', {}, 'BNCC'), ...conteudo.bncc.map((c) => h('code', {}, c))),
        );

    const registradas = conteudo.pecas.filter((p) => pecas.objeto(p.id));
    const lista = h(
      'section',
      { class: 'painel-secao' },
      h('h3', { class: 'painel-subtitulo' }, 'Peças'),
      h(
        'ul',
        { class: 'lista-pecas' },
        ...registradas.map((p) =>
          h('li', {}, h('button', { type: 'button', class: p.id === id ? 'atual' : '', 'aria-current': p.id === id ? 'true' : undefined, onclick: () => pecas.selecionar(p.id, true) }, p.nome)),
        ),
      ),
    );

    const listaCamadas = conteudo.camadas?.length
      ? h(
          'section',
          { class: 'painel-secao' },
          h('h3', { class: 'painel-subtitulo' }, icone('camadas'), 'Camadas'),
          h(
            'ul',
            { class: 'lista-camadas' },
            ...conteudo.camadas.map((c) => {
              const entrada = h('input', { type: 'checkbox', checked: camadas.ligada(c.id) });
              entrada.addEventListener('change', () => camadas.alternar(c.id, entrada.checked));
              return h('li', {}, h('label', { class: 'interruptor' }, entrada, h('span', { class: 'interruptor-trilho', 'aria-hidden': 'true' }), c.nome));
            }),
          ),
        )
      : null;

    preencher(
      painel,
      detalhe,
      registradas.length > 0 && lista,
      listaCamadas,
      h('button', { class: 'link-creditos', type: 'button', onclick: () => dialogoCreditos.showModal() }, icone('creditos'), 'Créditos e licenças'),
    );
    if (peca) painel.scrollTop = 0;
  }

  function irParaPasso(n: number): void {
    const passos = conteudo.aula ?? [];
    passo = Math.max(0, Math.min(passos.length - 1, n));
    const p = passos[passo];
    if (p.foco) pecas.selecionar(p.foco, true);
    else pecas.selecionar(null);
    if (p.camera) void cena.irPara(p.camera.posicao, p.camera.alvo);
    if (p.marcador) (linha as LinhaDoTempo | null)?.irPara(p.marcador, true);
    if (p.acao) acoes.get(p.acao)?.();

    preencher(
      painel,
      h(
        'article',
        { class: 'aula' },
        h('p', { class: 'aula-contador' }, `Passo ${passo + 1} de ${passos.length}`),
        h('div', { class: 'aula-pontos', 'aria-hidden': 'true' }, ...passos.map((_, i) => h('span', { class: i === passo ? 'atual' : i < passo ? 'feito' : '' }))),
        h('h2', { class: 'aula-titulo' }, p.titulo),
        h('p', { class: 'aula-texto' }, p.texto),
        h(
          'div',
          { class: 'aula-navegacao' },
          h('button', { class: 'botao discreto', type: 'button', disabled: passo === 0, onclick: () => irParaPasso(passo - 1) }, icone('voltar'), 'Anterior'),
          passo < passos.length - 1
            ? h('button', { class: 'botao principal', type: 'button', onclick: () => irParaPasso(passo + 1) }, 'Próximo', icone('avancar'))
            : h('button', { class: 'botao principal', type: 'button', disabled: !conteudo.quiz?.length, onclick: () => trocarModo('quiz') }, 'Ir para o quiz', icone('quiz')),
        ),
        h('p', { class: 'nota' }, 'Dica: use as setas ← → do teclado para avançar.'),
      ),
    );
  }

  pecas.aoSelecionar(() => {
    if (modo === 'explorar') desenharExplorar();
  });

  addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input, textarea, dialog')) return;
    if (e.key === 'Escape' && modo === 'explorar') pecas.selecionar(null);
    if (modo === 'aula' && e.key === 'ArrowRight') irParaPasso(passo + 1);
    if (modo === 'aula' && e.key === 'ArrowLeft') irParaPasso(passo - 1);
  });

  trocarModo('explorar');
}

/** Botão liga/desliga ligado a uma preferência ou estado. */
function botaoAlternavel(chave: 'projetor' | 'rotulos' | 'corte', rotulo: string, ler: () => boolean, escrever: (v: boolean) => void): HTMLButtonElement {
  const icones = { projetor: 'projetor', rotulos: 'rotulos', corte: 'corte' } as const;
  const botao = h('button', { class: 'botao-icone alternavel', type: 'button', 'aria-label': rotulo, title: rotulo, 'data-chave': chave }, icone(icones[chave]));
  const atualizar = (): void => botao.setAttribute('aria-pressed', String(ler()));
  botao.addEventListener('click', () => {
    escrever(!ler());
    atualizar();
  });
  aoMudarPreferencias(atualizar);
  atualizar();
  return botao;
}

function alternarTelaCheia(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}

function criarDialogoConfig(): HTMLDialogElement {
  const grupo = <K extends keyof Preferencias>(titulo: string, chave: K, opcoes: [Preferencias[K], string][]) => {
    const nome = `pref-${chave}`;
    return h(
      'fieldset',
      { class: 'config-grupo' },
      h('legend', {}, titulo),
      h(
        'div',
        { class: 'segmentado' },
        ...opcoes.map(([valor, texto]) => {
          const entrada = h('input', { type: 'radio', name: nome, value: String(valor), checked: preferencias()[chave] === valor });
          entrada.addEventListener('change', () => mudarPreferencias({ [chave]: valor } as Partial<Preferencias>));
          return h('label', {}, entrada, h('span', {}, texto));
        }),
      ),
    );
  };
  const dialogo = h(
    'dialog',
    { class: 'dialogo', 'aria-labelledby': 'titulo-config' },
    h(
      'form',
      { method: 'dialog' },
      h('header', {}, h('h2', { id: 'titulo-config' }, 'Configurações'), h('button', { class: 'botao-icone', 'aria-label': 'Fechar', value: 'fechar' }, icone('fechar'))),
      grupo('Tema', 'tema', [['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']]),
      grupo('Qualidade dos gráficos', 'qualidade', [['auto', 'Automática'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]),
      grupo('Animações', 'movimentoReduzido', [[null, 'Como no sistema'], [false, 'Completas'], [true, 'Reduzidas']]),
      grupo('Modo projetor (letras maiores e mais contraste)', 'projetor', [[false, 'Desligado'], [true, 'Ligado']]),
      h('p', { class: 'nota' }, 'Essas escolhas valem para todos os sites e ficam salvas neste navegador.'),
    ),
  );
  aoMudarPreferencias((p) => {
    dialogo.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach((entrada) => {
      const chave = entrada.name.replace('pref-', '') as keyof Preferencias;
      entrada.checked = String(p[chave]) === entrada.value;
    });
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close();
  });
  return dialogo;
}

function criarDialogoCreditos(conteudo: Conteudo): HTMLDialogElement {
  const dialogo = h(
    'dialog',
    { class: 'dialogo', 'aria-labelledby': 'titulo-creditos' },
    h(
      'form',
      { method: 'dialog' },
      h('header', {}, h('h2', { id: 'titulo-creditos' }, 'Créditos e licenças'), h('button', { class: 'botao-icone', 'aria-label': 'Fechar', value: 'fechar' }, icone('fechar'))),
      h(
        'ul',
        { class: 'creditos' },
        ...(conteudo.creditos ?? []).map((c) =>
          h('li', {}, h('strong', {}, c.obra), ` · ${c.autor} · ${c.licenca}`, c.url && h('a', { href: c.url, target: '_blank', rel: 'noopener' }, ' (fonte)')),
        ),
        h('li', {}, h('strong', {}, 'Ícones'), ' · estilo Puffy Filled por ', h('a', { href: 'https://icons8.com', target: '_blank', rel: 'noopener' }, 'Icons8')),
        h('li', {}, h('strong', {}, 'Motor 3D'), ' · Three.js (MIT), GSAP, camera-controls (MIT), postprocessing (Zlib)'),
        h('li', {}, h('strong', {}, 'Fontes'), ' · Lexend e Fraunces (SIL Open Font License)'),
      ),
    ),
  );
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close();
  });
  return dialogo;
}
