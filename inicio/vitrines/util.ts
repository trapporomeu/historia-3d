/** Utilitários das vitrines: números pseudoaleatórios com semente e ruído suave. */

/** Gerador com semente (mulberry32): a cena sai sempre igual. */
export function aleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruído de valor 2D suave, entre 0 e 1. */
export function ruido2d(semente: number): (x: number, y: number) => number {
  const rnd = aleatorio(semente);
  const tabela = Array.from({ length: 256 }, () => rnd());
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const v = (x: number, y: number): number => tabela[perm[(perm[x & 255] + y) & 255]];
  const suave = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = suave(x - xi);
    const fy = suave(y - yi);
    const a = v(xi, yi) + (v(xi + 1, yi) - v(xi, yi)) * fx;
    const b = v(xi, yi + 1) + (v(xi + 1, yi + 1) - v(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
}

/** Soma de oitavas de ruído (fbm), entre ~0 e 1. */
export function fbm(ruido: (x: number, y: number) => number, x: number, y: number, oitavas = 5): number {
  let soma = 0;
  let amp = 0.5;
  let freq = 1;
  let total = 0;
  for (let i = 0; i < oitavas; i++) {
    soma += ruido(x * freq, y * freq) * amp;
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return soma / total;
}
