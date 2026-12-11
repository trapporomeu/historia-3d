/** As quatro matérias (cada uma é um site). */
export type Materia = 'ciencias' | 'geografia' | 'historia' | 'matematica';

/** Um projeto (site 3D) dentro de uma submatéria. A URL é /<submatéria>/<projeto>/. */
export interface Projeto {
  /** Número na lista geral de 1 a 232. */
  numero: number;
  slug: string;
  titulo: string;
  descricao: string;
  /** Tema do ensino médio (aparece com o selo "Ensino médio"). */
  medio?: boolean;
}

export interface Submateria {
  slug: string;
  nome: string;
  descricao: string;
  projetos: Projeto[];
}

export interface MateriaCatalogo {
  id: Materia;
  nome: string;
  /** Título da página inicial: [antes, destaque em itálico, depois]. */
  chamada: [string, string, string];
  frase: string;
  submaterias: Submateria[];
}
