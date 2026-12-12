/**
 * As partes da fazenda de café. Textos conferidos em: Marcos J. Carrilho,
 * "Fazendas de café oitocentistas no Vale do Paraíba" (Anais do Museu Paulista,
 * 2006) e a reportagem da Revista Pesquisa FAPESP sobre ele; L. C. Ribeiro,
 * "A invenção como ofício: as máquinas de preparo e benefício do café no
 * século XIX" (Anais do Museu Paulista, 2006); estudos sobre escravidão,
 * imigração e colonato publicados na Revista Brasileira de História, na
 * revista História (Unesp) e em teses da USP; e, sobre as ferrovias, a lista
 * indicativa da UNESCO (São Paulo Railway) e a Revista Pesquisa FAPESP
 * (Companhia Paulista).
 */
export type Onde = 'escravidao' | 'colonos' | 'ambas';
export type Tipo = 'lugar' | 'pessoa' | 'animal';

export interface Parte {
  id: string;
  nome: string;
  onde: Onde;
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
  escravidao: 'Até 1888: trabalho escravo',
  colonos: 'Depois de 1888: colonos',
  ambas: 'Nas duas épocas',
};

export const PARTES: Parte[] = [
  // ---------- Lugares ----------
  {
    id: 'casa-grande',
    nome: 'Casa-grande',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#efe6d2',
    texto:
      'A sede da fazenda, onde morava a família do fazendeiro. Ficava num lugar de destaque, de frente para o terreiro e perto da senzala, de onde se vigiava o trabalho. Nas fazendas mais ricas do Vale do Paraíba era um casarão de dois andares, com muitas salas e quartos e objetos de luxo, muitos deles importados.',
  },
  {
    id: 'terreiro',
    nome: 'Terreiro de secagem',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#b98b5e',
    texto:
      'O grande pátio no centro da fazenda, de terra batida ou calçado de pedra, onde o café colhido era espalhado para secar ao sol. Os grãos eram revirados com rodos várias vezes por dia e juntados em montes cobertos à noite ou quando ameaçava chover. A secagem levava algumas semanas.',
  },
  {
    id: 'senzala',
    nome: 'Senzala',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#a8845e',
    texto:
      'A moradia das pessoas escravizadas: uma construção comprida, dividida em cômodos pequenos, cada um com sua porta. Ficava sempre perto da casa-grande e do terreiro, para que o fazendeiro e o feitor pudessem vigiar quem morava ali. Depois da abolição, em 1888, muitas senzalas viraram depósito ou foram derrubadas.',
  },
  {
    id: 'tulha',
    nome: 'Tulha',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#c7a77c',
    texto:
      'O depósito do café já seco, alto e bem fechado para proteger os grãos da chuva e da umidade. Dali o café ia para o engenho, para ser descascado, e depois era ensacado para seguir até a estação.',
  },
  {
    id: 'engenho',
    nome: 'Engenho de pilões',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#8f6b48',
    texto:
      'Onde o café seco era descascado. A água do riacho girava uma roda d’água, e o eixo da roda levantava e soltava pesados pilões de madeira, que batiam nos grãos. Essa máquina se espalhou pelas fazendas por volta de 1830. Antes dela, e nas fazendas pequenas, o café era socado no monjolo ou no pilão de mão.',
  },
  {
    id: 'cafezal',
    nome: 'Cafezal',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#2f6b3a',
    texto:
      'Os pés de café eram plantados em fileiras, muitas vezes morro abaixo. Esse jeito facilitava vigiar o trabalho, mas deixava a chuva levar a terra boa, e o solo se esgotava em algumas décadas. O café chegou ao Vale do Paraíba por volta de 1790 e, ao longo do século 19, virou o produto mais exportado pelo Brasil.',
  },
  {
    id: 'mata',
    nome: 'Mata Atlântica',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#3f7a46',
    texto:
      'Antes do café, a Mata Atlântica cobria o vale. Para abrir cafezais, a floresta era derrubada e queimada; quando a terra cansava, a fazenda avançava sobre mais mata. Foi assim que o café saiu do Vale do Paraíba e seguiu para o Oeste Paulista e, depois, para o Paraná.',
  },
  {
    id: 'colonia',
    nome: 'Colônia',
    onde: 'colonos',
    tipo: 'lugar',
    cor: '#d9a066',
    texto:
      'As casas dos colonos: uma fileira de moradias simples, da própria fazenda, com quintal para horta e criação de galinhas e porcos. Em São Paulo, as fazendas começaram a trazer imigrantes europeus, sobretudo italianos, ainda antes da abolição, e depois dela eles passaram a ser a maior parte dos trabalhadores do café.',
  },
  {
    id: 'estacao',
    nome: 'Estação de trem',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#c8553d',
    texto:
      'Aqui chegavam as sacas de café trazidas das fazendas em carros de boi ou em tropas de mulas, para seguir de trem até o porto. Em volta de muitas estações nasceram vilas que viraram cidades.',
  },
  {
    id: 'ferrovia',
    nome: 'Estrada de ferro',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#6d6a66',
    texto:
      'A primeira ferrovia paulista, a São Paulo Railway, foi aberta em 1867 entre Jundiaí e o porto de Santos. Para vencer a Serra do Mar, os vagões subiam e desciam presos a cabos de aço puxados por máquinas a vapor fixas. Depois vieram muitas outras linhas, várias fundadas por fazendeiros de café, como a Companhia Paulista, de 1868. Os trilhos levavam o café ao porto bem mais rápido e mais barato que as mulas.',
  },
  {
    id: 'trem',
    nome: 'Locomotiva a vapor',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#2f3640',
    texto:
      'A locomotiva queimava lenha (ou carvão) na fornalha para ferver a água da caldeira. O vapor empurrava os pistões, que giravam as rodas. Atrás dela vinha o tênder, com lenha e água, e os vagões carregados de sacas de café.',
  },

  // ---------- Pessoas ----------
  {
    id: 'fazendeiro',
    nome: 'Fazendeiro',
    onde: 'ambas',
    tipo: 'pessoa',
    cor: '#3d3a52',
    texto:
      'O dono das terras, da casa-grande e, até 1888, das pessoas escravizadas. Os mais ricos do Vale do Paraíba receberam do imperador títulos de nobreza, como o de barão, e ficaram conhecidos como barões do café. Também mandavam na política da região.',
  },
  {
    id: 'escravizados',
    nome: 'Escravizados na colheita',
    onde: 'escravidao',
    tipo: 'pessoa',
    cor: '#6b4a32',
    texto:
      'Africanos trazidos à força e seus descendentes faziam quase todo o trabalho: derrubar a mata, plantar, capinar e colher. Na colheita, os frutos eram derriçados, puxados do galho com as mãos, e levados em balaios até o terreiro. O tráfico de africanos foi proibido em 1850 (Lei Eusébio de Queirós), mas a escravidão só acabou em 1888, com a Lei Áurea.',
  },
  {
    id: 'trabalho-terreiro',
    nome: 'Trabalho no terreiro',
    onde: 'escravidao',
    tipo: 'pessoa',
    cor: '#8a5a3c',
    texto:
      'Escravizados espalhavam o café no terreiro, reviravam os grãos com o rodo para secarem por igual e, no fim do dia, juntavam tudo em montes. Também levavam o café seco para a tulha e trabalhavam no engenho.',
  },
  {
    id: 'cozinheira',
    nome: 'Cozinheira escravizada',
    onde: 'escravidao',
    tipo: 'pessoa',
    cor: '#b0563f',
    texto:
      'O serviço da casa-grande também era feito por pessoas escravizadas: cozinhar, buscar água, lavar a roupa, limpar e cuidar das crianças da família do fazendeiro.',
  },
  {
    id: 'feitor',
    nome: 'Feitor',
    onde: 'escravidao',
    tipo: 'pessoa',
    cor: '#5a4a3a',
    texto:
      'Vigiava o trabalho dos escravizados no cafezal e no terreiro, dava as ordens e aplicava os castigos. Respondia ao fazendeiro ou ao administrador. A violência e o castigo físico faziam parte do sistema escravista.',
  },
  {
    id: 'tropeiro',
    nome: 'Tropeiro',
    onde: 'escravidao',
    tipo: 'pessoa',
    cor: '#7a6a4a',
    texto:
      'Conduzia a tropa de mulas carregada de café. Antes das ferrovias, as tropas desciam a serra até os portos do Rio de Janeiro e de Santos; com os trilhos, passaram a levar o café só até a estação mais próxima.',
  },
  {
    id: 'colonos',
    nome: 'Família de colonos',
    onde: 'colonos',
    tipo: 'pessoa',
    cor: '#c27c3a',
    texto:
      'Imigrantes, em geral italianos. No colonato, o fazendeiro contratava a família inteira, que cuidava de um número de pés de café combinado em contrato e fazia a colheita. Ganhava pelos pés cuidados e pelo café colhido, e podia plantar milho e feijão para comer entre as fileiras ou em terras da fazenda.',
  },
  {
    id: 'administrador',
    nome: 'Administrador',
    onde: 'colonos',
    tipo: 'pessoa',
    cor: '#4a5a6a',
    texto:
      'Tomava conta da fazenda no lugar do dono, que muitas vezes morava na cidade. Controlava o trabalho dos colonos, as contas e a venda do café.',
  },
  {
    id: 'camarada',
    nome: 'Camarada',
    onde: 'colonos',
    tipo: 'pessoa',
    cor: '#6a7a4a',
    texto:
      'Trabalhador livre pago por dia ou por mês para os serviços fora do cafezal: o terreiro, o engenho, o transporte. Muitos eram brasileiros pobres, entre eles ex-escravizados e seus filhos.',
  },
  {
    id: 'carreiro',
    nome: 'Carreiro',
    onde: 'ambas',
    tipo: 'pessoa',
    cor: '#8a6a3a',
    texto:
      'Guiava o carro de boi, andando à frente dos animais com uma vara comprida. O carro levava sacas de café, lenha e outras cargas pelas estradas de terra, da fazenda até a estação.',
  },
  {
    id: 'maquinista',
    nome: 'Maquinista',
    onde: 'ambas',
    tipo: 'pessoa',
    cor: '#2d4a6a',
    texto:
      'Dirigia a locomotiva: controlava o vapor, a velocidade e os freios. Junto dele trabalhava o foguista, que jogava lenha na fornalha para manter o fogo aceso.',
  },

  // ---------- Animais ----------
  {
    id: 'mulas',
    nome: 'Tropa de mulas',
    onde: 'escravidao',
    tipo: 'animal',
    cor: '#7a5a42',
    texto:
      'A mula é filha de jumento com égua: forte, resistente e de passo firme nas trilhas de serra. Cada uma levava a carga dividida em dois volumes, um de cada lado do lombo. As tropas andavam em fila, com a mula madrinha à frente.',
  },
  {
    id: 'bois',
    nome: 'Bois do carro',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#a8896a',
    texto:
      'Puxavam o carro de boi em juntas, presos pelo pescoço a uma peça de madeira, a canga. As rodas de madeira maciça rangiam pela estrada: é o "canto" do carro de boi.',
  },
  {
    id: 'cavalo',
    nome: 'Cavalo',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#5a3a28',
    texto:
      'O meio de transporte do fazendeiro, do feitor e do administrador para percorrer a fazenda e ir até a cidade.',
  },
  {
    id: 'galinhas',
    nome: 'Galinhas',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#e8dcc0',
    texto:
      'Criadas soltas perto das casas, davam ovos e carne. Na época dos colonos, cada família criava as suas no quintal.',
  },
  {
    id: 'cachorro',
    nome: 'Cachorro',
    onde: 'ambas',
    tipo: 'animal',
    cor: '#b98a55',
    texto: 'Guardava as casas e acompanhava as pessoas pelas estradas e pelo terreiro.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
