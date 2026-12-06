/**
 * Interface do projeto em volta do palco 3D:
 * - botões da barra (recomeçar, tema, projetor, tela cheia);
 * - a bancada: o painel com os controles que a pessoa mexe;
 * - a ficha que aparece quando alguém toca numa peça.
 * Não há modos, nem quiz: o projeto é um lugar para mexer e ver o que acontece.
 */
import { mudar, projetor, temaEscuro } from './preferencias';
import type { InfoPeca, Palco } from './palco';

const icones = import.meta.glob<string>('./icones/*.png', { eager: true, query: '?url', import: 'default' });

export function icone(nome: string): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = 'icone';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--icone', `url("${icones[`./icones/${nome}.png`] ?? ''}")`);
  return el;
}

function botaoIcone(nomeIcone: string, rotulo: string, acao: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'botao-icone';
  b.title = rotulo;
  b.setAttribute('aria-label', rotulo);
  b.append(icone(nomeIcone));
  b.addEventListener('click', acao);
  return b;
}

/** Monta os botões da barra do topo e a ficha das peças. */
export function montarInterface(palco: Palco, opcoes: { aoRecomecar: () => void }): void {
  const acoes = document.querySelector<HTMLElement>('.barra-acoes')!;

  const recomecar = botaoIcone('reiniciar', 'Recomeçar', () => {
    palco.selecionar(null);
    opcoes.aoRecomecar();
    palco.enquadrar();
  });
  const tema = botaoIcone(temaEscuro() ? 'sol' : 'lua', '', () => mudar({ tema: temaEscuro() ? 'claro' : 'escuro' }));
  const proj = botaoIcone('projetor', 'Modo projetor (letras e controles maiores)', () => mudar({ projetor: !projetor() }));
  proj.classList.add('alternavel');
  const cheia = botaoIcone('tela-cheia', 'Tela cheia', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  });
  const atualizar = (): void => {
    tema.replaceChildren(icone(temaEscuro() ? 'sol' : 'lua'));
    const r = temaEscuro() ? 'Usar tema claro' : 'Usar tema escuro';
    tema.title = r;
    tema.setAttribute('aria-label', r);
    proj.setAttribute('aria-pressed', String(projetor()));
  };
  new MutationObserver(atualizar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'class'] });
  atualizar();
  acoes.append(recomecar, tema, proj, cheia);

  // Bancada recolhível no celular.
  const bancada = document.querySelector<HTMLElement>('.bancada')!;
  const alternar = document.querySelector<HTMLButtonElement>('.bancada-alternar');
  alternar?.addEventListener('click', () => {
    const aberta = bancada.classList.toggle('aberta');
    alternar.setAttribute('aria-expanded', String(aberta));
  });

  // Ficha da peça tocada.
  const ficha = document.querySelector<HTMLElement>('.ficha')!;
  const fichaNome = ficha.querySelector('h2')!;
  const fichaTexto = ficha.querySelector('p')!;
  ficha.querySelector('button')?.addEventListener('click', () => palco.selecionar(null));
  palco.aoSelecionar((info: InfoPeca | null) => {
    ficha.hidden = !info;
    if (!info) return;
    fichaNome.textContent = info.nome;
    fichaTexto.textContent = info.texto ?? '';
    fichaTexto.hidden = !info.texto;
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') palco.selecionar(null);
  });
}

// ---------- Controles da bancada ----------

/** Um grupo de controles com título, dentro da bancada. */
export function grupo(titulo: string, ...controles: HTMLElement[]): HTMLElement {
  const sec = document.createElement('section');
  sec.className = 'grupo';
  const h = document.createElement('h3');
  h.textContent = titulo;
  sec.append(h, ...controles);
  document.querySelector('.bancada-controles')!.append(sec);
  return sec;
}

export interface Deslizante extends HTMLElement {
  definir(valor: number): void;
}

/** Controle deslizante com o valor escrito ao lado (ex.: "Massa 2,5 kg"). */
export function deslizante(
  rotulo: string,
  o: { min: number; max: number; passo?: number; valor: number; unidade?: string; casas?: number },
  aoMudar: (v: number) => void,
): Deslizante {
  const el = document.createElement('label') as unknown as Deslizante;
  el.className = 'controle deslizante';
  const topo = document.createElement('span');
  topo.className = 'controle-topo';
  const nome = document.createElement('span');
  nome.textContent = rotulo;
  const saida = document.createElement('output');
  topo.append(nome, saida);
  const entrada = document.createElement('input');
  entrada.type = 'range';
  Object.assign(entrada, { min: String(o.min), max: String(o.max), step: String(o.passo ?? (o.max - o.min) / 100) });
  const formato = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: o.casas ?? 1, minimumFractionDigits: o.casas ?? 0 });
  const mostrar = (): void => {
    const v = Number(entrada.value);
    saida.textContent = `${formato.format(v)}${o.unidade ? ` ${o.unidade}` : ''}`;
    entrada.style.setProperty('--progresso', `${((v - o.min) / (o.max - o.min)) * 100}%`);
  };
  entrada.addEventListener('input', () => {
    mostrar();
    aoMudar(Number(entrada.value));
  });
  el.definir = (v) => {
    entrada.value = String(v);
    mostrar();
    aoMudar(v);
  };
  entrada.value = String(o.valor);
  mostrar();
  el.append(topo, entrada);
  return el;
}

export interface Interruptor extends HTMLElement {
  definir(ligado: boolean): void;
}

/** Liga/desliga (ex.: "Mostrar nomes"). */
export function interruptor(rotulo: string, ligado: boolean, aoMudar: (v: boolean) => void): Interruptor {
  const el = document.createElement('label') as unknown as Interruptor;
  el.className = 'controle interruptor';
  const entrada = document.createElement('input');
  entrada.type = 'checkbox';
  entrada.setAttribute('role', 'switch');
  entrada.checked = ligado;
  entrada.addEventListener('change', () => aoMudar(entrada.checked));
  const trilho = document.createElement('span');
  trilho.className = 'trilho';
  trilho.setAttribute('aria-hidden', 'true');
  const nome = document.createElement('span');
  nome.textContent = rotulo;
  el.definir = (v) => {
    entrada.checked = v;
    aoMudar(v);
  };
  el.append(nome, entrada, trilho);
  return el;
}

export interface Escolha extends HTMLElement {
  definir(valor: string): void;
}

/** Escolha entre poucas opções, em botões lado a lado. */
export function escolha(rotulo: string, opcoes: [valor: string, nome: string][], atual: string, aoMudar: (v: string) => void): Escolha {
  const el = document.createElement('div') as unknown as Escolha;
  el.className = 'controle escolha';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', rotulo);
  const nome = document.createElement('span');
  nome.className = 'controle-topo';
  nome.textContent = rotulo;
  const linha = document.createElement('div');
  linha.className = 'opcoes';
  const botoes = opcoes.map(([valor, texto]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.addEventListener('click', () => el.definir(valor));
    linha.append(b);
    return [valor, b] as const;
  });
  el.definir = (v) => {
    botoes.forEach(([valor, b]) => b.setAttribute('aria-pressed', String(valor === v)));
    aoMudar(v);
  };
  botoes.forEach(([valor, b]) => b.setAttribute('aria-pressed', String(valor === atual)));
  el.append(nome, linha);
  return el;
}

/** Botão de ação (ex.: "Soltar a bola"). */
export function acao(texto: string, fazer: () => void, nomeIcone?: string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'botao';
  if (nomeIcone) b.append(icone(nomeIcone));
  b.append(texto);
  b.addEventListener('click', fazer);
  return b;
}
