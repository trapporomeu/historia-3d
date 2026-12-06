/**
 * As partes das duas aldeias. Textos conferidos em fontes como o site Povos
 * Indígenas no Brasil (ISA), estudos sobre a arquitetura do Alto Xingu e sobre
 * a casa coletiva yanomami. São dois exemplos entre mais de 300 povos
 * indígenas do Brasil, cada um com seu jeito de construir e de viver.
 */
export type Onde = 'xingu' | 'yanomami' | 'ambas';
export type Tipo = 'lugar' | 'pessoa' | 'animal';

export interface Parte {
  id: string;
  nome: string;
  onde: Onde;
  /** Lugar, pessoa ou animal: a lista de partes vem separada assim. */
  tipo: Tipo;
  cor: string;
  texto: string;
}

export const TIPO_TEXTO: Record<Tipo, string> = {
  lugar: 'Lugares',
  pessoa: 'Pessoas',
  animal: 'Animais',
};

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
    tipo: 'lugar',
    cor: '#d9c29a',
    texto:
      'O meio da aldeia é um terreiro aberto e limpo, onde acontecem reuniões, festas e rituais. No Alto Xingu é ali que se faz o Kuarup, cerimônia em homenagem a pessoas importantes que morreram. Entre os Yanomami, o pátio fica dentro do anel da casa coletiva.',
  },
  {
    id: 'casa-comunal',
    nome: 'Casa comunal',
    onde: 'xingu',
    tipo: 'lugar',
    cor: '#c9ac72',
    texto:
      'Casas grandes, de planta oval, com estrutura de troncos e varas coberta de sapé do chão até o alto. Ficam em roda, com uma porta para a praça e outra para os fundos. Em cada casa mora uma família extensa: vários casais parentes e seus filhos, que dormem em redes.',
  },
  {
    id: 'casa-flautas',
    nome: 'Casa das flautas',
    onde: 'xingu',
    tipo: 'lugar',
    cor: '#b3874f',
    texto:
      'Casa pequena no meio da praça, onde os homens se reúnem e guardam as flautas sagradas, usadas em rituais. Pela tradição de vários povos do Alto Xingu, as mulheres não podem ver essas flautas.',
  },
  {
    id: 'canoa',
    nome: 'Canoa',
    onde: 'xingu',
    tipo: 'lugar',
    cor: '#7a5434',
    texto:
      'Feita de uma só peça de casca de árvore, serve para pescar e andar pelos rios. No Alto Xingu, o peixe com o beiju de mandioca é a base da comida do dia a dia.',
  },
  {
    id: 'yano',
    nome: 'Casa coletiva (yano)',
    onde: 'yanomami',
    tipo: 'lugar',
    cor: '#a8905a',
    texto:
      'Uma casa só, em forma de anel, abriga a comunidade inteira, que pode ter dezenas de pessoas. O telhado de folhas de palmeira é alto do lado do pátio e desce até perto do chão do lado de fora. Hoje, algumas comunidades yanomami vivem em casas separadas em volta do pátio.',
  },
  {
    id: 'fogos',
    nome: 'Fogo e redes da família',
    onde: 'yanomami',
    tipo: 'lugar',
    cor: '#ffb347',
    texto:
      'Cada família tem o seu pedaço da casa, com um fogo e as redes em volta. Ali se cozinha, se conversa e se dorme, e o fogo aceso esquenta as redes à noite.',
  },
  {
    id: 'roca',
    nome: 'Roça',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#5f8f3e',
    texto:
      'Aberta na mata perto da aldeia. No Alto Xingu, planta-se sobretudo mandioca, que vira beiju; os Yanomami plantam muita banana-da-terra, além de mandioca. Depois de alguns anos a roça descansa e a mata volta a crescer.',
  },
  {
    id: 'rio',
    nome: 'Rio',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#4f8fb8',
    texto:
      'As aldeias ficam perto de rios ou igarapés: dali vêm a água, o banho e a pesca. Um caminho de terra liga a praça à beira do rio.',
  },
  {
    id: 'mata',
    nome: 'Floresta',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#3f7a46',
    texto:
      'A floresta em volta dá caça, frutas, remédios, madeira e palha para as casas. As terras indígenas estão entre as áreas de mata mais preservadas do Brasil.',
  },
  // ---------- Pessoas ----------
  {
    id: 'cacique',
    nome: 'Cacique',
    onde: 'xingu',
    tipo: 'pessoa',
    cor: '#f2c230',
    texto:
      'O chefe da aldeia. Fala na praça para todos, dá conselhos, organiza as festas e os trabalhos em grupo e recebe os visitantes. No Alto Xingu, o cargo costuma passar de pais para filhos, mas o chefe precisa ser generoso e saber falar bem para ser respeitado.',
  },
  {
    id: 'pescador',
    nome: 'Pescador',
    onde: 'xingu',
    tipo: 'pessoa',
    cor: '#22303a',
    texto:
      'Os homens pescam com arco e flecha, de pé na canoa, e também com redes e armadilhas. O peixe é a principal carne do dia a dia no Alto Xingu: muitos povos de lá quase não comem carne de caça.',
  },
  {
    id: 'mulher-beiju',
    nome: 'Mulher fazendo beiju',
    onde: 'xingu',
    tipo: 'pessoa',
    cor: '#efe3c4',
    texto:
      'As mulheres cuidam da mandioca: descascam, ralam e espremem a massa para tirar o veneno da mandioca brava. Depois assam o beiju numa grande chapa de barro sobre o fogo. Beiju com peixe é a refeição mais comum da aldeia.',
  },
  {
    id: 'paje',
    nome: 'Pajé',
    onde: 'xingu',
    tipo: 'pessoa',
    cor: '#a0703f',
    texto:
      'Cuida da saúde do corpo e do espírito. Com o tabaco e o maracá, canta e conversa com os espíritos para curar doenças e proteger a aldeia. Aprende o ofício durante anos com um pajé mais velho.',
  },
  {
    id: 'xama',
    nome: 'Xamã',
    onde: 'yanomami',
    tipo: 'pessoa',
    cor: '#b8322a',
    texto:
      'O xamã (pajé) yanomami aspira o pó de yãkoana para ver e chamar os xapiri, espíritos que ajudam a curar os doentes e a proteger a comunidade. Em transe, canta e dança no pátio.',
  },
  {
    id: 'cacador',
    nome: 'Caçador',
    onde: 'yanomami',
    tipo: 'pessoa',
    cor: '#6b4a2b',
    texto:
      'Os homens caçam na mata com arco e flechas compridas, às vezes por vários dias. Entre os Yanomami, o caçador não come a própria caça: ele a reparte com os parentes e os outros moradores. Dividir é uma regra importante.',
  },
  {
    id: 'mulher-cesto',
    nome: 'Mulher com cesto',
    onde: 'yanomami',
    tipo: 'pessoa',
    cor: '#a7793f',
    texto:
      'As mulheres trabalham na roça e trazem bananas, mandioca, lenha, frutos e pequenos animais num cesto carregado nas costas, preso por uma alça apoiada na testa. Elas também trançam os cestos.',
  },
  {
    id: 'criancas',
    nome: 'Crianças',
    onde: 'ambas',
    tipo: 'pessoa',
    cor: '#e07a5f',
    texto:
      'Brincam na praça, no rio e na mata e aprendem acompanhando os adultos no dia a dia: na roça, na pesca, em casa e nas festas. Muito do que sabem vem das histórias contadas pelos mais velhos.',
  },
  // ---------- Animais ----------
  {
    id: 'peixes',
    nome: 'Peixes',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#9fb3a8',
    texto:
      'Os rios da Amazônia têm muitos peixes, como o pacu, a piranha e o tucunaré. Pescar é uma das atividades mais importantes da aldeia.',
  },
  {
    id: 'arara',
    nome: 'Arara',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#d42a2a',
    texto:
      'Vive na mata e come frutos e sementes. As penas coloridas enfeitam cocares e outros adornos, e muitas aldeias criam araras e papagaios como bichos de estimação.',
  },
  {
    id: 'cachorro',
    nome: 'Cachorro',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#b98a55',
    texto: 'Muitas aldeias criam cachorros, que acompanham os caçadores na mata e avisam quando chega alguém.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
