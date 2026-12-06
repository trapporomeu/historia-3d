/**
 * Ícones Puffy Filled (Icons8) da página inicial, copiados do banco de ícones.
 * São PNGs pretos usados como máscara: a cor vem do CSS (currentColor).
 */
const arquivos = import.meta.glob<string>('./icones/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

const urls: Record<string, string> = {};
for (const [caminho, url] of Object.entries(arquivos)) {
  urls[caminho.replace('./icones/', '').replace('.png', '')] = url;
}

/** Endereço de um ícone pelo nome do arquivo (sem .png). Vazio se não existir. */
export function urlIcone(nome: string): string {
  return urls[nome] ?? '';
}
