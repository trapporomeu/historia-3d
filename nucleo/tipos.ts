/**
 * Formato do arquivo conteudo.json de cada site.
 * Todo o texto que o aluno lê fica aqui, para poder ser corrigido sem mexer no código.
 */

export type Materia = 'ciencias' | 'geografia' | 'historia' | 'matematica';

export type Vetor3 = [number, number, number];

/** Uma parte clicável da cena: organela, osso, camada da Terra, cômodo do engenho... */
export interface Peca {
  id: string;
  nome: string;
  descricao: string;
  curiosidade?: string;
}

/** Grupo que o aluno liga e desliga (ex.: "Sistema ósseo"). */
export interface Camada {
  id: string;
  nome: string;
  /** Começa visível? Padrão: sim. */
  ligada?: boolean;
}

export interface PassoAula {
  titulo: string;
  texto: string;
  /** Peça para destacar e enquadrar neste passo. */
  foco?: string;
  /** Posição fixa da câmera, quando o passo não foca uma peça. */
  camera?: { posicao: Vetor3; alvo: Vetor3 };
  /** Nome de uma ação registrada pelo site (ex.: "abrir-corte"). */
  acao?: string;
  /** Rótulo da linha do tempo para onde pular. */
  marcador?: string;
}

export type Pergunta =
  | { tipo: 'clique'; enunciado: string; resposta: string; explicacao?: string }
  | { tipo: 'escolha'; enunciado: string; alternativas: string[]; correta: number; explicacao?: string }
  | { tipo: 'ordenar'; enunciado: string; itens: string[]; explicacao?: string };

export interface Credito {
  obra: string;
  autor: string;
  licenca: string;
  url?: string;
}

export interface Conteudo {
  numero: number;
  titulo: string;
  materia: Materia;
  submateria: string;
  resumo: string;
  /** Códigos da BNCC que o site cobre, ex.: "EF06CI05". */
  bncc: string[];
  pecas: Peca[];
  camadas?: Camada[];
  aula?: PassoAula[];
  quiz?: Pergunta[];
  creditos?: Credito[];
}
