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
  /** Só existe dentro de uma casa em tamanho real (na primeira pessoa): a do Alto Xingu ou a yanomami. */
  dentro?: 'xingu' | 'yanomami';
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
      'Casas compridas, de pontas arredondadas, com estrutura de troncos e varas coberta de sapé da cumeeira até perto do chão. Uma casa do povo waurá pode ter de 16 a 30 metros de comprimento. Ficam em roda, com uma porta para a praça e outra para os fundos. Em cada casa mora uma família extensa: vários casais parentes e seus filhos, que dormem em redes.',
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
      'Aberta na mata perto da aldeia. No Alto Xingu, planta-se sobretudo mandioca, que vira beiju, e também pequizeiros, cuidados por muitos anos; os Yanomami plantam muita banana-da-terra, além de mandioca. Depois de alguns anos a roça descansa e a mata volta a crescer.',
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
  // ---------- Dentro da casa do Alto Xingu (primeira pessoa) ----------
  {
    id: 'casa-estrutura',
    nome: 'Esteios e cumeeira',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#5e4430',
    texto:
      'Dois troncos grossos no meio da casa seguram a cumeeira, a viga lá no alto. Dela descem varas finas e flexíveis, amarradas em arcos, que formam o esqueleto oval. Por cima vai o sapé, do chão até o topo, sem janelas: a luz entra pelas duas portas e um pouco pela palha. A casa pode passar de 30 m de comprimento.',
  },
  {
    id: 'centro-casa',
    nome: 'Meio da casa',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#c8a465',
    texto:
      'O espaço entre as duas portas é a parte mais aberta da casa: é ali que se trabalha, se conversa e se recebem as visitas. As famílias dormem nas pontas, que são a parte mais reservada.',
  },
  {
    id: 'redes',
    nome: 'Redes das famílias',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#ece2cc',
    texto:
      'Cada ponta da casa é de uma ou mais famílias. As redes de algodão ficam presas entre o tronco do meio, o mais forte, e os mourões da beirada. Numa casa moram vários casais parentes, e é comum o rapaz que se casa ir morar na casa dos pais da esposa.',
  },
  {
    id: 'torrador',
    nome: 'Chapa de beiju',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#6e4a33',
    texto:
      'Uma chapa grande e redonda de barro, sobre três suportes, com o fogo embaixo. Nela se assa o beiju, feito da massa ou do polvilho da mandioca. Os Wauja são conhecidos por fazer essas chapas, os suportes e as panelas de cerâmica, que trocam com os outros povos do Alto Xingu.',
  },
  {
    id: 'panelas',
    nome: 'Panelas de barro',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#7a3e26',
    texto:
      'Panelas grandes de cerâmica, usadas para ferver o caldo da mandioca, cozinhar o peixe e guardar água. A mandioca brava tem veneno: é preciso ralar, espremer e ferver para poder comer.',
  },
  {
    id: 'mandioca',
    nome: 'Mandioca e polvilho',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#8a5a34',
    texto:
      'A mandioca chega da roça em cestos e fica guardada dentro de casa, junto com o polvilho seco, que dura muito tempo. É a base da comida do Alto Xingu.',
  },
  {
    id: 'bancos',
    nome: 'Bancos de madeira',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#7a5634',
    texto:
      'Bancos baixos, esculpidos num bloco só de madeira, muitas vezes com a forma de um bicho (ave, onça, tatu). São para sentar, para receber visitas e também são usados em rituais.',
  },
  {
    id: 'arcos',
    nome: 'Arcos e flechas',
    onde: 'xingu',
    tipo: 'lugar',
    dentro: 'xingu',
    cor: '#6b4a2b',
    texto: 'Ficam guardados dentro de casa, encostados no tronco ou presos na palha. Os homens usam arco e flecha para pescar e caçar.',
  },
  {
    id: 'dono-casa',
    nome: 'Dono da casa',
    onde: 'xingu',
    tipo: 'pessoa',
    dentro: 'xingu',
    cor: '#22303a',
    texto:
      'Toda casa tem um dono, o homem que organizou a construção e chamou os parentes para ajudar. Fazer uma casa grande leva meses de trabalho coletivo, e ela dura de 7 a 20 anos.',
  },
  {
    id: 'mulher-torrador',
    nome: 'Mulher assando beiju',
    onde: 'xingu',
    tipo: 'pessoa',
    dentro: 'xingu',
    cor: '#efe3c4',
    texto: 'Espalha a massa de mandioca na chapa quente, vira o beiju com uma pá de madeira e o empilha. O beiju é comido com peixe ou desmanchado em bebidas.',
  },
  {
    id: 'criancas-casa',
    nome: 'Crianças brincando',
    onde: 'xingu',
    tipo: 'pessoa',
    dentro: 'xingu',
    cor: '#e07a5f',
    texto: 'Dentro de casa estão sempre perto dos parentes: dos pais, dos avós e dos tios que moram na mesma casa.',
  },
  {
    id: 'papagaio',
    nome: 'Papagaio manso',
    onde: 'xingu',
    tipo: 'animal',
    dentro: 'xingu',
    cor: '#3c9a46',
    texto: 'Muitas famílias criam papagaios e araras, que vivem soltos ou num poleiro perto da porta. As penas também enfeitam adornos.',
  },
  // ---------- Dentro da casa yanomami (primeira pessoa) ----------
  {
    id: 'yano-telhado',
    nome: 'Telhado de folhas',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#7d6a3e',
    texto:
      'O yano tem a forma de um cone com o meio aberto. O telhado de folhas de palmeira sobe da beirada do pátio até a parte mais alta e desce até uma parede baixa do lado de fora. Cada família faz o seu pedaço, separado do vizinho por esteios. Há casas de uns 15 a mais de 60 m de uma beirada à outra; esta tem 40 m.',
  },
  {
    id: 'yano-patio',
    nome: 'Pátio',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#a07a52',
    texto:
      'O meio da casa fica a céu aberto. É ali que se dança e se canta nas festas, que os xamãs trabalham e que as crianças brincam. A faixa coberta mais perto do pátio é um corredor por onde todos passam.',
  },
  {
    id: 'yano-fogo',
    nome: 'Fogo de cada família',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#e0782a',
    texto:
      'Cada família tem o seu fogo, onde se cozinha de dia e que fica aceso a noite toda para esquentar quem dorme nas redes. Quando um casal se forma, a mulher pendura a rede perto da do marido e acende um fogo novo.',
  },
  {
    id: 'yano-redes',
    nome: 'Redes',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#ede4cf',
    texto: 'As redes ficam penduradas em volta do fogo, entre os esteios, na parte mais funda da casa, onde o telhado é baixo. São de algodão ou de fibras do mato.',
  },
  {
    id: 'yano-bananas',
    nome: 'Cachos de banana',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#9bb04a',
    texto: 'A banana é uma das plantas mais importantes das roças yanomami. Os cachos ficam pendurados no telhado até amadurecer; a banana verde é assada ou cozida no fogo.',
  },
  {
    id: 'yano-cesto',
    nome: 'Cesto cargueiro',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#a7793f',
    texto: 'Trançado pelas mulheres, é carregado nas costas com a alça apoiada na testa. Traz da roça e da mata bananas, mandioca, lenha e frutos.',
  },
  {
    id: 'yano-flechas',
    nome: 'Arcos e flechas',
    onde: 'yanomami',
    tipo: 'lugar',
    dentro: 'yanomami',
    cor: '#6b4a2b',
    texto: 'Os arcos e as flechas dos Yanomami são bem compridos, quase da altura de um homem ou mais. As pontas mudam conforme o bicho caçado.',
  },
  {
    id: 'yano-xama',
    nome: 'Xamã no pátio',
    onde: 'yanomami',
    tipo: 'pessoa',
    dentro: 'yanomami',
    cor: '#b8322a',
    texto: 'Canta e dança no pátio chamando os xapiri, os espíritos que ajudam a curar os doentes e a proteger a comunidade.',
  },
  {
    id: 'yano-mulher',
    nome: 'Mulher no fogo',
    onde: 'yanomami',
    tipo: 'pessoa',
    dentro: 'yanomami',
    cor: '#c23a2a',
    texto: 'Cozinha no fogo da família: banana assada, mandioca, peixe ou caça. A comida é repartida com os parentes que moram perto, na mesma casa.',
  },
  {
    id: 'yano-homem',
    nome: 'Homem fazendo flechas',
    onde: 'yanomami',
    tipo: 'pessoa',
    dentro: 'yanomami',
    cor: '#6b4a2b',
    texto: 'Endireita a haste da flecha esquentando-a no fogo. Os homens fazem e consertam os próprios arcos e flechas.',
  },
  {
    id: 'yano-criancas',
    nome: 'Crianças',
    onde: 'yanomami',
    tipo: 'pessoa',
    dentro: 'yanomami',
    cor: '#e07a5f',
    texto: 'Brincam no pátio, a salvo, com toda a comunidade em volta. Aprendem vendo e ajudando os adultos.',
  },
  {
    id: 'yano-cachorro',
    nome: 'Cachorro',
    onde: 'yanomami',
    tipo: 'animal',
    dentro: 'yanomami',
    cor: '#7a5a3a',
    texto: 'Dorme perto do fogo da família e acompanha os caçadores na mata.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
