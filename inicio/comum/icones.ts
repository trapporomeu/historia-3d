/**
 * Ícones Puffy Filled (Icons8) das páginas do site, copiados do banco de ícones.
 * São PNGs pretos usados como máscara: a cor vem do CSS (currentColor).
 */
import { h } from './dom';

const arquivos = import.meta.glob<string>('./icones/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

const urls: Record<string, string> = {};
for (const [caminho, url] of Object.entries(arquivos)) {
  urls[caminho.replace('./icones/', '').replace('.png', '')] = url;
}

export type NomeIcone =
  | 'voltar' | 'avancar' | 'buscar' | 'reiniciar' | 'explorar' | 'sol' | 'lua'
  | 'ciencias' | 'geografia' | 'historia' | 'matematica';

export function urlIcone(nome: NomeIcone): string {
  return urls[nome] ?? '';
}

/** Ícone decorativo (aria-hidden). O texto acessível fica no botão que o contém. */
export function icone(nome: NomeIcone, classe = ''): HTMLSpanElement {
  return criarIcone(urlIcone(nome), classe);
}

/** Endereço do ícone de uma submatéria (arquivos icones/sub-<slug>.png). */
export function urlSubmateria(slug: string): string {
  return urls[`sub-${slug}`] ?? urlIcone('explorar');
}

/** Ícone de uma submatéria (arquivos icones/sub-<slug>.png). */
export function iconeSubmateria(slug: string, classe = ''): HTMLSpanElement {
  return criarIcone(urlSubmateria(slug), classe);
}

function criarIcone(url: string, classe: string): HTMLSpanElement {
  const el = h('span', { class: `icone ${classe}`.trim(), 'aria-hidden': 'true' });
  el.style.setProperty('--icone', `url("${url}")`);
  return el;
}
