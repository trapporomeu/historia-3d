/**
 * A dica do topo do palco ("Um dedo gira a visão…"): fica parada lá até a pessoa
 * começar a se mexer (girar, arrastar, aproximar, andar) e some 10 segundos depois.
 * Se o texto dela mudar (por exemplo, ao entrar em "Primeira pessoa"), volta a
 * aparecer e a conta recomeça.
 *
 * Aqui também se decide se a pessoa usa toque ou mouse (classe "toque" no <html>):
 * a dica escolhe o texto por isso, e a bolinha de andar aparece por isso, então
 * os dois nunca discordam. Começa pelo aparelho (tela de toque como jeito
 * principal) e muda com o que a pessoa usar de fato: tocou, é toque; clicou com
 * o mouse, é mouse.
 */
import { movimentoReduzido } from './preferencias';

const raiz = document.documentElement;
let toque = matchMedia('(pointer: coarse)').matches;
raiz.classList.toggle('toque', toque);
const ouvintes = new Set<() => void>();
const definirToque = (sim: boolean): void => {
  if (sim === toque) return;
  toque = sim;
  raiz.classList.toggle('toque', sim);
  for (const f of ouvintes) f();
};
addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'touch') definirToque(true);
    else if (e.pointerType === 'mouse') definirToque(false);
  },
  { capture: true },
);
/** A pessoa está usando toque (e não mouse)? */
export const usaToque = (): boolean => toque;
/** Avisa quando muda de toque para mouse ou o contrário. */
export const aoMudarToque = (f: () => void): void => {
  ouvintes.add(f);
};

/** Quanto tempo a dica fica depois do primeiro movimento. */
const ESPERA = 10_000;
/** Teclas que mexem a visão ou a pessoa. */
const MOVE = /^(Arrow|Key[WASDQE]$|Space$|Page)/;

export function dicaQueSome(palco: HTMLElement): void {
  const dica = palco.querySelector<HTMLElement>('.palco-dica');
  if (!dica) return;
  let relogio = 0;
  let contando = false;
  let texto = dica.textContent ?? '';

  const mexeu = (): void => {
    if (contando) return;
    contando = true;
    relogio = window.setTimeout(() => {
      dica.style.transition = movimentoReduzido() ? 'none' : '';
      dica.classList.add('sumida');
    }, ESPERA);
  };
  const mostrar = (): void => {
    clearTimeout(relogio);
    contando = false;
    dica.classList.remove('sumida');
  };

  // Fechada, a caixinha mostra só os dois primeiros itens numa linha; "Mais" abre o resto.
  const mais = document.createElement('button');
  mais.type = 'button';
  mais.className = 'dica-mais';
  const abrir = (sim: boolean): void => {
    dica.classList.toggle('aberta', sim);
    mais.textContent = sim ? 'Menos' : 'Mais';
    mais.setAttribute('aria-expanded', String(sim));
  };
  abrir(false);
  mais.addEventListener('click', () => abrir(!dica.classList.contains('aberta')));
  dica.append(mais);
  dica.removeAttribute('aria-hidden');

  // Arrastar na cena (ou na bolinha de andar) é se mexer; apertar um botão não é.
  palco.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target instanceof Element && e.target.closest('button, a, input, select, textarea, label')) return;
      mexeu();
    },
    { capture: true },
  );
  palco.addEventListener('wheel', mexeu, { capture: true, passive: true });
  addEventListener('keydown', (e) => {
    const el = e.target;
    if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (MOVE.test(e.code)) mexeu();
  });
  // Texto novo, dica nova: aparece de novo.
  new MutationObserver(() => {
    if (dica.textContent === texto) return;
    const soBotao = dica.textContent.replace(/(Mais|Menos)$/, '') === texto.replace(/(Mais|Menos)$/, '');
    texto = dica.textContent;
    if (soBotao) return;
    abrir(false);
    mostrar();
  }).observe(dica, { childList: true, subtree: true, characterData: true });
}
