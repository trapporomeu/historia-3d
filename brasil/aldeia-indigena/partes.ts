/**
 * As partes das duas aldeias. Textos conferidos em fontes como o site Povos
 * Indígenas no Brasil (ISA), estudos sobre a arquitetura do Alto Xingu e sobre
 * a casa coletiva yanomami. São dois exemplos entre mais de 300 povos
 * indígenas do Brasil, cada um com seu jeito de construir e de viver.
 */
export type Onde = 'xingu' | 'yanomami' | 'ambas';

export interface Parte {
  id: string;
  nome: string;
  onde: Onde;
  cor: string;
  texto: string;
}

export const ONDE_TEXTO: Record<Onde, string> = {
  xingu: 'Alto Xingu',
  yanomami: 'Yanomami',
  ambas: 'Nas duas aldeias',
};

export const PARTES: Parte[] = [
  {
    id: 'praca',
    nome: 'Praça central',
    onde: 'ambas',
    cor: '#d9c29a',
    texto:
      'O meio da aldeia é um terreiro aberto e limpo, onde acontecem reuniões, festas e rituais. No Alto Xingu é ali que se faz o Kuarup, cerimônia em homenagem a pessoas importantes que morreram. Entre os Yanomami, o pátio fica dentro do anel da casa coletiva.',
  },
  {
    id: 'casa-comunal',
    nome: 'Casa comunal',
    onde: 'xingu',
    cor: '#c9ac72',
    texto:
      'Casas grandes, de planta oval, com estrutura de troncos e varas coberta de sapé do chão até o alto. Ficam em roda, com uma porta para a praça e outra para os fundos. Em cada casa mora uma família extensa: vários casais parentes e seus filhos, que dormem em redes.',
  },
  {
    id: 'casa-flautas',
    nome: 'Casa das flautas',
    onde: 'xingu',
    cor: '#b3874f',
    texto:
      'Casa pequena no meio da praça, onde os homens se reúnem e guardam as flautas sagradas, usadas em rituais. Pela tradição de vários povos do Alto Xingu, as mulheres não podem ver essas flautas.',
  },
  {
    id: 'canoa',
    nome: 'Canoa',
    onde: 'xingu',
    cor: '#7a5434',
    texto:
      'Feita de uma só peça de casca de árvore, serve para pescar e andar pelos rios. No Alto Xingu, o peixe com o beiju de mandioca é a base da comida do dia a dia.',
  },
  {
    id: 'yano',
    nome: 'Casa coletiva (yano)',
    onde: 'yanomami',
    cor: '#a8905a',
    texto:
      'Uma casa só, em forma de anel, abriga a comunidade inteira, que pode ter dezenas de pessoas. O telhado de folhas de palmeira é alto do lado do pátio e desce até perto do chão do lado de fora. Hoje, algumas comunidades yanomami vivem em casas separadas em volta do pátio.',
  },
  {
    id: 'fogos',
    nome: 'Fogo e redes da família',
    onde: 'yanomami',
    cor: '#ffb347',
    texto:
      'Cada família tem o seu pedaço da casa, com um fogo e as redes em volta. Ali se cozinha, se conversa e se dorme, e o fogo aceso esquenta as redes à noite.',
  },
  {
    id: 'roca',
    nome: 'Roça',
    onde: 'ambas',
    cor: '#5f8f3e',
    texto:
      'Aberta na mata perto da aldeia. No Alto Xingu, planta-se sobretudo mandioca, que vira beiju; os Yanomami plantam muita banana-da-terra, além de mandioca. Depois de alguns anos a roça descansa e a mata volta a crescer.',
  },
  {
    id: 'rio',
    nome: 'Rio',
    onde: 'ambas',
    cor: '#4f8fb8',
    texto:
      'As aldeias ficam perto de rios ou igarapés: dali vêm a água, o banho e a pesca. Um caminho de terra liga a praça à beira do rio.',
  },
  {
    id: 'mata',
    nome: 'Floresta',
    onde: 'ambas',
    cor: '#3f7a46',
    texto:
      'A floresta em volta dá caça, frutas, remédios, madeira e palha para as casas. As terras indígenas estão entre as áreas de mata mais preservadas do Brasil.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
