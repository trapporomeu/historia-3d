/**
 * Fundo de curvas de nível para Geografia: desenha isolinhas de um relevo
 * imaginário num <canvas> atrás do conteúdo, como num mapa topográfico.
 */
import { aoMudarPreferencias } from '../../nucleo/preferencias';
import { fbm, ruido2d } from './util';

export function fundoCurvasDeNivel(alvo: HTMLElement): void {
  const tela = document.createElement('canvas');
  tela.className = 'curvas-de-nivel';
  tela.setAttribute('aria-hidden', 'true');
  alvo.prepend(tela);
  const ruido = ruido2d(5);

  const desenhar = (): void => {
    const escala = 0.5; // desenha em meia resolução: é só um fundo
    const l = Math.max(1, Math.round(alvo.clientWidth * escala));
    const a = Math.max(1, Math.round(alvo.clientHeight * escala));
    tela.width = l;
    tela.height = a;
    const ctx = tela.getContext('2d')!;
    const img = ctx.createImageData(l, a);
    const cor = getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#b2621a';
    const [r, g, b] = hexParaRgb(cor);
    // Altura em cada ponto; a linha aparece onde a altura cruza um múltiplo de 1/14.
    const alturas = new Float32Array(l * a);
    for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) alturas[y * l + x] = fbm(ruido, x / 180 / escala * 0.5, y / 180 / escala * 0.5, 4) * 14;
    for (let y = 1; y < a - 1; y++) {
      for (let x = 1; x < l - 1; x++) {
        const i = y * l + x;
        const h = alturas[i];
        const vizinhos = [alturas[i + 1], alturas[i + l]];
        const cruza = vizinhos.some((v) => Math.floor(v) !== Math.floor(h));
        if (!cruza) continue;
        const mestra = Math.floor(Math.max(h, ...vizinhos)) % 5 === 0;
        const o = i * 4;
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = mestra ? 120 : 60;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  let espera = 0;
  new ResizeObserver(() => {
    clearTimeout(espera);
    espera = window.setTimeout(desenhar, 120);
  }).observe(alvo);
  aoMudarPreferencias(desenhar);
}

function hexParaRgb(cor: string): [number, number, number] {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(cor);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [178, 98, 26];
}
