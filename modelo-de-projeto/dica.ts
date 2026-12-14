/**
 * A dica do topo do palco ("Um dedo gira a visão…"): fica parada lá até a pessoa
 * começar a se mexer (girar, arrastar, aproximar, andar) e some 10 segundos depois.
 * Se o texto dela mudar (por exemplo, ao entrar em "Primeira pessoa"), volta a
 * aparecer e a conta recomeça.
 */
import { movimentoReduzido } from './preferencias';

/** Quanto tempo a dica fica depois do primeiro movimento. */
const ESPERA = 10_000;
/** Teclas que mexem a visão ou a pessoa. */
const MOVE = /^(Arrow|Key[WASDQE]$|Space$|Page)/;

export function dicaQueSome(palco: HTMLElement): void {
  const dica = palco.querySelector<HTMLElement>('.palco-dica');
  if (!dica) return;
  let relogio = 0;
  let contando = false;
  let texto = dica.textContent;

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
    texto = dica.textContent;
    mostrar();
  }).observe(dica, { childList: true, subtree: true, characterData: true });
}
