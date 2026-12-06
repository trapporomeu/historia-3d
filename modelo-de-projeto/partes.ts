/**
 * As partes do projeto: nome, grupo (aparece em cima do nome, na ficha), cor
 * na lista e o que é. EXEMPLO: troque pelas partes de verdade e confira cada
 * texto em fontes confiáveis antes de publicar.
 */
export interface Parte {
  id: string;
  nome: string;
  /** Linha curta em cima do nome na ficha (ex.: "Só na célula vegetal"). Opcional. */
  grupo?: string;
  cor: string;
  texto: string;
}

export const PARTES: Parte[] = [
  {
    id: 'cubo',
    nome: 'Cubo',
    grupo: 'Poliedro',
    cor: '#2f6fd6',
    texto: 'Tem 6 faces quadradas iguais, 12 arestas e 8 vértices.',
  },
  {
    id: 'esfera',
    nome: 'Esfera',
    grupo: 'Corpo redondo',
    cor: '#1f9a6f',
    texto: 'Todos os pontos da superfície ficam à mesma distância do centro.',
  },
  {
    id: 'cone',
    nome: 'Cone',
    grupo: 'Corpo redondo',
    cor: '#e0782c',
    texto: 'Tem uma base circular e um vértice no topo, ligados por uma superfície curva.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
