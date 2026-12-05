/**
 * Ícones Puffy Filled (Icons8), copiados do banco de ícones do projeto.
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
  | 'voltar' | 'avancar' | 'subir' | 'descer' | 'buscar' | 'play' | 'pausa' | 'reiniciar'
  | 'camadas' | 'corte' | 'visivel' | 'oculto' | 'info' | 'quiz' | 'aula' | 'explorar'
  | 'config' | 'projetor' | 'sol' | 'lua' | 'zoom-mais' | 'zoom-menos' | 'enquadrar'
  | 'fechar' | 'tela-cheia' | 'certo' | 'rotulos' | 'velocidade' | 'embaralhar'
  | 'creditos' | 'inicio' | 'trofeu' | 'ciencias' | 'geografia' | 'historia' | 'matematica';

export function urlIcone(nome: NomeIcone): string {
  return urls[nome] ?? '';
}

/** Ícone decorativo (aria-hidden). O texto acessível fica no botão que o contém. */
export function icone(nome: NomeIcone, classe = ''): HTMLSpanElement {
  const el = h('span', { class: `icone ${classe}`.trim(), 'aria-hidden': 'true' });
  el.style.setProperty('--icone', `url("${urlIcone(nome)}")`);
  return el;
}
