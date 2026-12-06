/**
 * Preferências do usuário, guardadas no navegador e compartilhadas por todos os sites.
 * Ex.: se o professor liga o Modo Projetor num site, os outros já abrem assim.
 */

export type Tema = 'auto' | 'claro' | 'escuro';
export type NivelQualidade = 'auto' | 'baixa' | 'media' | 'alta';

export interface Preferencias {
  tema: Tema;
  projetor: boolean;
  qualidade: NivelQualidade;
  /** null = segue a configuração do sistema operacional. */
  movimentoReduzido: boolean | null;
  rotulos: boolean;
}

const CHAVE = 'sites3d:preferencias';
const PADRAO: Preferencias = {
  tema: 'auto',
  projetor: false,
  qualidade: 'auto',
  movimentoReduzido: null,
  rotulos: true,
};

type Ouvinte = (p: Preferencias) => void;
const ouvintes = new Set<Ouvinte>();

function ler(): Preferencias {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return { ...PADRAO };
  }
}

let atuais = ler();

export function preferencias(): Preferencias {
  return atuais;
}

export function mudarPreferencias(mudancas: Partial<Preferencias>): void {
  atuais = { ...atuais, ...mudancas };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atuais));
  } catch {
    /* navegação privada: segue sem salvar */
  }
  aplicarNoDocumento();
  ouvintes.forEach((f) => f(atuais));
}

export function aoMudarPreferencias(f: Ouvinte): () => void {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
const sistemaReduzido = matchMedia('(prefers-reduced-motion: reduce)');

export function temaEfetivo(): 'claro' | 'escuro' {
  if (atuais.tema !== 'auto') return atuais.tema;
  return sistemaEscuro.matches ? 'escuro' : 'claro';
}

export function movimentoReduzido(): boolean {
  return atuais.movimentoReduzido ?? sistemaReduzido.matches;
}

/** Reflete as preferências como atributos no <html>, para o CSS reagir. */
export function aplicarNoDocumento(): void {
  const raiz = document.documentElement;
  raiz.dataset.tema = temaEfetivo();
  raiz.classList.toggle('projetor', atuais.projetor);
  raiz.classList.toggle('sem-movimento', movimentoReduzido());
  raiz.classList.toggle('sem-rotulos', !atuais.rotulos);
}

for (const consulta of [sistemaEscuro, sistemaReduzido]) {
  consulta.addEventListener('change', () => {
    aplicarNoDocumento();
    ouvintes.forEach((f) => f(atuais));
  });
}

addEventListener('storage', (e) => {
  if (e.key !== CHAVE) return;
  atuais = ler();
  aplicarNoDocumento();
  ouvintes.forEach((f) => f(atuais));
});
