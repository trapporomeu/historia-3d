/** Utilitários pequenos para montar a interface sem framework. */

type Filho = Node | string | number | false | null | undefined;
type Atributos = Record<string, string | number | boolean | EventListener | undefined>;

/** Cria um elemento: h('button', { class: 'botao', onclick: fn }, 'Texto'). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  atributos: Atributos = {},
  ...filhos: Filho[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === false) continue;
    if (chave.startsWith('on') && typeof valor === 'function') {
      el.addEventListener(chave.slice(2), valor as EventListener);
    } else if (valor === true) {
      el.setAttribute(chave, '');
    } else {
      el.setAttribute(chave, String(valor));
    }
  }
  for (const filho of filhos) {
    if (filho === false || filho === null || filho === undefined) continue;
    el.append(filho instanceof Node ? filho : String(filho));
  }
  return el;
}

/** Troca todo o conteúdo de um elemento. */
export function preencher(el: Element, ...filhos: Filho[]): void {
  el.replaceChildren();
  for (const filho of filhos) {
    if (filho === false || filho === null || filho === undefined) continue;
    el.append(filho instanceof Node ? filho : String(filho));
  }
}

/** Embaralha uma cópia do vetor (Fisher-Yates). */
export function embaralhar<T>(itens: readonly T[]): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Remove acentos e deixa minúsculo, para buscas. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
