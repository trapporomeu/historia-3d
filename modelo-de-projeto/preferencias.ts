/**
 * Preferências guardadas no navegador: tema claro/escuro, modo projetor e
 * movimento reduzido. Usa a mesma chave das páginas do site, então o que o
 * professor liga lá já vem ligado aqui (e vice-versa). Sem nada salvo, segue
 * a configuração do sistema.
 */
const CHAVE = 'sites3d:preferencias';

interface Prefs {
  tema: 'auto' | 'claro' | 'escuro';
  projetor: boolean;
  movimentoReduzido: boolean | null;
}

const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
const sistemaReduzido = matchMedia('(prefers-reduced-motion: reduce)');

function ler(): Prefs {
  try {
    return { tema: 'auto', projetor: false, movimentoReduzido: null, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return { tema: 'auto', projetor: false, movimentoReduzido: null };
  }
}

let prefs = ler();

export const temaEscuro = (): boolean => (prefs.tema === 'auto' ? sistemaEscuro.matches : prefs.tema === 'escuro');
export const projetor = (): boolean => prefs.projetor;
export const movimentoReduzido = (): boolean => prefs.movimentoReduzido ?? sistemaReduzido.matches;

export function aplicar(): void {
  const html = document.documentElement;
  html.dataset.tema = temaEscuro() ? 'escuro' : 'claro';
  html.classList.toggle('projetor', prefs.projetor);
  html.classList.toggle('sem-movimento', movimentoReduzido());
}

export function mudar(m: Partial<Prefs>): void {
  // Relê antes de gravar para não apagar outras preferências do site.
  prefs = { ...ler(), ...m };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(prefs));
  } catch {
    /* navegação privada: segue sem salvar */
  }
  aplicar();
}

for (const c of [sistemaEscuro, sistemaReduzido]) c.addEventListener('change', aplicar);
addEventListener('storage', (e) => {
  if (e.key !== CHAVE) return;
  prefs = ler();
  aplicar();
});
aplicar();
