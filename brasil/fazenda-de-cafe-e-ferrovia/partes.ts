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
/** As construções onde dá para entrar e andar por dentro. */
export type Casa = 'casa-grande' | 'senzala' | 'colonia' | 'tulha' | 'engenho' | 'estacao' | 'trem';

export interface Parte {
  id: string;
  nome: string;
  onde: Onde;
  tipo: Tipo;
  cor: string;
  texto: string;
  /** Só aparece dentro desta construção (no modo de andar por dentro). */
  dentro?: Casa;
}

export const TIPO_TEXTO: Record<Tipo, string> = {
  lugar: 'Lugares',
  pessoa: 'Pessoas',
  animal: 'Animais',
};

/** Título dos blocos da lista quando se está dentro de uma casa. */
export const TIPO_TEXTO_DENTRO: Record<Tipo, string> = {
  lugar: 'Cômodos e objetos',
  pessoa: 'Pessoas',
  animal: 'Animais',
};

/** Título da lista de partes quando se está dentro de cada lugar. */
export const CASA_TEXTO: Record<Casa, string> = {
  'casa-grande': 'Dentro da casa-grande',
  senzala: 'Dentro da senzala',
  colonia: 'Dentro da casa de colono',
  tulha: 'Dentro da tulha',
  engenho: 'Dentro do engenho',
  estacao: 'Na estação',
  trem: 'Na cabine da locomotiva',
};

/** Que parte da maquete leva para dentro de qual casa, e em que época dá para entrar. */
export const ENTRADAS: Record<string, { casa: Casa; onde: Onde }> = {
  'casa-grande': { casa: 'casa-grande', onde: 'ambas' },
  senzala: { casa: 'senzala', onde: 'escravidao' },
  colonia: { casa: 'colonia', onde: 'colonos' },
  tulha: { casa: 'tulha', onde: 'ambas' },
  engenho: { casa: 'engenho', onde: 'ambas' },
  estacao: { casa: 'estacao', onde: 'ambas' },
  trem: { casa: 'trem', onde: 'ambas' },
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
      'A sede da fazenda, onde morava a família do fazendeiro. Ficava num lugar de destaque, de frente para o terreiro e perto da senzala, de onde se vigiava o trabalho. Nas fazendas mais ricas do Vale do Paraíba era um casarão de dois andares: em cima, aonde se chegava por uma escada de pedra, a moradia; embaixo, o porão. Tinha muitas salas e quartos e objetos de luxo, muitos deles importados.',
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
      'A moradia das pessoas escravizadas: uma construção comprida, dividida em cômodos pequenos, cada um com sua porta. Algumas tinham uma varanda estreita em toda a frente. Ficava sempre perto da casa-grande e do terreiro, para que o fazendeiro e o feitor pudessem vigiar quem morava ali. Depois da abolição, em 1888, muitas senzalas viraram depósito ou foram derrubadas.',
  },
  {
    id: 'tulha',
    nome: 'Tulha',
    onde: 'ambas',
    tipo: 'lugar',
    cor: '#c7a77c',
    texto:
      'O depósito do café já seco. O assoalho de madeira ficava sobre um porão de pedra, longe da umidade do chão, e as aberturas dos dois lados deixavam o vento passar. Dali o café ia para o engenho, para ser descascado, e depois era ensacado para seguir até a estação.',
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
      'As casas dos colonos: uma fileira de moradias simples, da própria fazenda, com quintal para horta e criação de galinhas e porcos. O contrato costumava dar também à família o direito de plantar para si, sobretudo milho e feijão. Em São Paulo, as fazendas começaram a trazer imigrantes europeus, sobretudo italianos, ainda antes da abolição, e depois dela eles passaram a ser a maior parte dos trabalhadores do café.',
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
  // ---------- Dentro da casa-grande ----------
  // Fontes: Carrilho (Anais do Museu Paulista, 2006), que usa o inventário da
  // Fazenda Resgate (Bananal, 1878); Revista Pesquisa FAPESP, "Moradas do pretérito" (2008).
  {
    id: 'sala-entrada',
    nome: 'Sala de entrada',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#d9c9a8',
    texto:
      'A primeira sala, logo depois da porta, onde se recebia quem chegava. Não era só passagem: no inventário da Fazenda Resgate, em Bananal (1878), ela tinha um sofá, quatro cadeiras de braços e doze cadeiras simples.',
  },
  {
    id: 'sala-visitas',
    nome: 'Sala de visitas',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#b45a4a',
    texto:
      'A sala mais enfeitada, na frente da casa. Na Fazenda Resgate tinha piano, consolos com tampo de mármore e muitas cadeiras para os saraus, reuniões com música e poesia. As casas mais ricas tinham paredes pintadas à mão ou forradas com papel de parede, assoalho encerado e móveis importados.',
  },
  {
    id: 'piano',
    nome: 'Piano',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#3a2620',
    texto:
      'O piano mostrava a riqueza da família e era o centro dos saraus. Ter um piano numa fazenda do interior era caro: ele vinha de navio da Europa e subia a serra até a fazenda.',
  },
  {
    id: 'escritorio',
    nome: 'Escritório',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#5f7a5a',
    texto:
      'Onde o fazendeiro cuidava dos negócios: as contas da safra, as cartas para os comissários que vendiam o café no Rio de Janeiro ou em Santos, os papéis da fazenda. A casa da Fazenda Resgate tinha um escritório entre as salas.',
  },
  {
    id: 'alcovas',
    nome: 'Alcovas',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#c9bfae',
    texto:
      'Os quartos do meio da casa, entre as salas da frente e a sala de jantar. Muitas alcovas não tinham janela: eram escuras e abafadas, o jeito comum de construir na época. A vida da família, principalmente a das mulheres, ficava longe dos olhos das visitas.',
  },
  {
    id: 'sala-jantar',
    nome: 'Sala de jantar',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#c79a5a',
    texto:
      'No fundo da casa, a sala de jantar (também chamada de varanda) era o lugar de convivência da família. Na Fazenda Resgate tinha uma mesa de jantar com dezoito cadeiras e um consolo de mármore. Dela se passava para a cozinha.',
  },
  {
    id: 'oratorio',
    nome: 'Oratório',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#8a5a8a',
    texto:
      'Um armário com imagens de santos, onde a família rezava. As fazendas grandes costumavam ter também uma capela, e havia casas com um cômodo onde se rezava missa.',
  },
  {
    id: 'cozinha-casa',
    nome: 'Cozinha',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#8a6a4a',
    texto:
      'Ficava no puxado, nos fundos, separada das salas por causa do calor, da fumaça e do cheiro. Tinha fogão a lenha, panelas de ferro e de barro e potes de água. Até 1888, quem trabalhava ali eram pessoas escravizadas; depois, empregadas pagas.',
  },
  {
    id: 'senhora',
    nome: 'Esposa do fazendeiro',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#6a3a5a',
    texto:
      'Comandava a casa: dava as ordens do serviço doméstico, cuidava da educação das filhas e recebia as visitas. Os escravizados a chamavam de sinhá. Bordar e costurar eram tarefas esperadas das mulheres ricas da época.',
  },
  {
    id: 'moca-piano',
    nome: 'Filha ao piano',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#a85a7a',
    texto:
      'As moças das famílias ricas aprendiam piano, francês e bordado, muitas vezes com professores que iam morar na fazenda. Tocar nos saraus era uma forma de mostrar a educação da família.',
  },
  {
    id: 'fazendeiro-escritorio',
    nome: 'Fazendeiro no escritório',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#2a2a38',
    texto:
      'Fazendo as contas do café. O preço que o fazendeiro recebia dependia do mercado lá fora: o café brasileiro ia principalmente para os Estados Unidos e a Europa.',
  },
  {
    id: 'mucama',
    nome: 'Mucama',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#7a4a3a',
    texto:
      'Mulher escravizada que trabalhava dentro da casa-grande: servia a mesa, cuidava das roupas, acompanhava a sinhá e cuidava das crianças da família. Ficava perto dos senhores o dia inteiro, vigiada de perto e sem descanso certo.',
  },
  {
    id: 'cozinheira-casa',
    nome: 'Cozinheira escravizada',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#b0563f',
    texto:
      'Cozinhava para a família do fazendeiro desde antes de o dia clarear: acender o fogão, buscar água, socar o milho, preparar as refeições. Muitos pratos da cozinha brasileira nasceram do trabalho dessas mulheres.',
  },
  {
    id: 'empregada',
    nome: 'Empregada',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'casa-grande',
    cor: '#5a6a7a',
    texto:
      'Depois da abolição, o serviço da casa passou a ser feito por empregadas pagas, muitas delas mulheres que tinham sido escravizadas e as filhas delas. O salário era baixo e o dia de trabalho, longo.',
  },

  // ---------- Dentro da senzala ----------
  // Fontes: Carrilho (2006), com as recomendações dos manuais do século 19;
  // Jornal da USP (2026), sobre a arqueologia da senzala da Fazenda do Pinhal, em São Carlos (SP).
  {
    id: 'cubiculo',
    nome: 'Quarto da senzala',
    onde: 'escravidao',
    tipo: 'lugar',
    dentro: 'senzala',
    cor: '#8a6a48',
    texto:
      'A senzala era dividida em quartos pequenos, cada um com uma porta e às vezes uma janelinha. Um manual de fazendeiro do século 19 recomendava quartos de 24 palmos (uns 5 metros) de lado. Ali dormiam várias pessoas: um grupo de homens, de mulheres ou uma família. Não havia forro: dava para ver as telhas.',
  },
  {
    id: 'fogo-senzala',
    nome: 'Fogo no chão',
    onde: 'escravidao',
    tipo: 'lugar',
    dentro: 'senzala',
    cor: '#d9762a',
    texto:
      'No chão de terra batida de uma senzala da Fazenda do Pinhal, em São Carlos (SP), arqueólogos encontraram restos de nove fogueiras, com carvão, cinzas, ossos de animais e sementes queimadas. O fogo servia para cozinhar, aquecer, iluminar e reunir as pessoas.',
  },
  {
    id: 'esteiras',
    nome: 'Esteiras',
    onde: 'escravidao',
    tipo: 'lugar',
    dentro: 'senzala',
    cor: '#c9b07a',
    texto: 'Dormia-se no chão, sobre esteiras de palha, ou em estrados de madeira, com cobertas simples. Os poucos pertences ficavam num canto: roupas, uma cabaça, panelas de barro.',
  },
  {
    id: 'achados',
    nome: 'Cachimbos e contas',
    onde: 'escravidao',
    tipo: 'lugar',
    dentro: 'senzala',
    cor: '#3a6a8a',
    texto:
      'Na mesma senzala de São Carlos, os arqueólogos acharam cachimbos de barro, contas de colar e duas moedas de 1827. Os pesquisadores ligam os cachimbos e as contas a práticas de origem africana: mesmo na escravidão, as pessoas guardavam sua fé e seus costumes.',
  },
  {
    id: 'varanda-senzala',
    nome: 'Varanda da senzala',
    onde: 'escravidao',
    tipo: 'lugar',
    dentro: 'senzala',
    cor: '#a8845e',
    texto:
      'Na frente dos quartos, uma varanda coberta ligava uma porta à outra. Um manual do século 19 dizia que ela servia para a pessoa visitar o vizinho sem molhar os pés na chuva. A senzala ficava perto da casa-grande, para ser vigiada.',
  },
  {
    id: 'familia-senzala',
    nome: 'Família escravizada',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'senzala',
    cor: '#5a3a28',
    texto:
      'Mesmo na escravidão, muitas pessoas formavam famílias, que davam apoio e ajudavam a manter vivas a língua, a fé e as tradições africanas. Mas a família podia ser separada a qualquer momento, se o senhor vendesse um dos seus membros.',
  },

  // ---------- Dentro da casa de colono ----------
  // Fonte: Costa e Bortolucci, "Cotidiano do imigrante e estruturação espacial das
  // colônias nas fazendas de café de Ribeirão Preto-SP" (USP, São Carlos).
  {
    id: 'sala-colono',
    nome: 'Sala',
    onde: 'colonos',
    tipo: 'lugar',
    dentro: 'colonia',
    cor: '#c9a06a',
    texto:
      'As casas de colono tinham, em geral, uma sala, uma cozinha e alguns quartos. Muitas eram geminadas, uma colada na outra, e algumas eram antigas senzalas divididas em casas depois da abolição.',
  },
  {
    id: 'cozinha-colono',
    nome: 'Fogão a lenha',
    onde: 'colonos',
    tipo: 'lugar',
    dentro: 'colonia',
    cor: '#9a4a32',
    texto:
      'A cozinha dos imigrantes era a da roça de onde vieram. Nas casas de italianos, a polenta, um angu de milho, era comida de todo dia. A lenha vinha da própria fazenda.',
  },
  {
    id: 'quarto-colono',
    nome: 'Quartos',
    onde: 'colonos',
    tipo: 'lugar',
    dentro: 'colonia',
    cor: '#b8b0a0',
    texto:
      'O número de quartos variava, e às vezes famílias parentes dividiam a mesma casa. Uma moradora contou aos pesquisadores que morou com os sogros e a família de uma cunhada numa casa de quatro quartos. O baú trazido no navio guardava as roupas e os documentos.',
  },
  {
    id: 'telhado-colono',
    nome: 'Telhado sem forro',
    onde: 'colonos',
    tipo: 'lugar',
    dentro: 'colonia',
    cor: '#a9583a',
    texto:
      'Quase nenhum cômodo tinha forro: de dentro se viam as telhas de barro e a madeira do telhado. Isso ajudava a ventilar a casa, como recomendavam os médicos sanitaristas da época. As paredes eram de tijolo de barro e as portas e janelas, de madeira.',
  },
  {
    id: 'mae-colona',
    nome: 'Mãe colona',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'colonia',
    cor: '#8a4a3a',
    texto:
      'Além de cozinhar e cuidar dos filhos, também trabalhava no cafezal: no colonato, a família inteira era contratada, e o trabalho de cada um contava.',
  },
  {
    id: 'pai-colono',
    nome: 'Pai colono',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'colonia',
    cor: '#7a8fa8',
    texto:
      'Era quem assinava o contrato com a fazenda em nome da família. A casa era da fazenda: se a família saísse do trabalho, tinha de sair da casa também.',
  },
  {
    id: 'criancas-colono',
    nome: 'Crianças',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'colonia',
    cor: '#c9a04a',
    texto: 'Os filhos dos colonos ajudavam desde pequenos: na colheita, na capina, buscando água e lenha, cuidando dos irmãos menores e das galinhas.',
  },
  // ---------- Dentro da tulha ----------
  // Fonte: Carrilho (2006): as tulhas dos inventários eram "assoalhadas sobre porão".
  {
    id: 'cafe-em-coco',
    nome: 'Café em coco',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'tulha',
    cor: '#6a3e24',
    texto:
      'Depois de seco no terreiro, o café ainda com a casca, chamado café em coco, era guardado na tulha, em montes separados por tábuas. Ali esperava a vez de ir para o engenho, onde seria descascado.',
  },
  {
    id: 'porao-tulha',
    nome: 'Alçapão e porão',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'tulha',
    cor: '#7a5232',
    texto:
      'Nos inventários das fazendas, a tulha aparece quase sempre como uma construção assoalhada sobre porão: o piso de tábuas ficava acima do chão, com um vão embaixo. Assim o café ficava longe da umidade da terra, que podia estragar os grãos, e o ar corria por baixo. Em primeira pessoa, dá para descer pela escada do alçapão e ver o porão: o chão de terra, os esteios e os barrotes que seguram o assoalho. A altura variava de uma fazenda para outra; esta é um exemplo.',
  },
  // Fontes: sedes "sobre porão", que isolava a casa da umidade (Rosada, Fazenda Santa Thereza);
  // porão alto com portas e janelas (Fazenda Pau d'Alho, A Casa Senhorial); alicerce de pedra
  // e estrutura de madeira (Fazenda São Joaquim, Instituto Cidade Viva).
  {
    id: 'porao-casa',
    nome: 'Alçapão e porão da casa',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'casa-grande',
    cor: '#7a5232',
    texto:
      'Muitas sedes de fazenda de café foram construídas sobre porão: o assoalho ficava acima da terra, apoiado no alicerce de pedra e em esteios e barrotes de madeira. Assim a casa ficava longe da umidade do chão. Em algumas, o porão era alto, com portas e janelas, e podia ser usado. Em primeira pessoa, dá para descer pelo alçapão da sala de jantar e ver o porão por dentro. A altura e o jeito de entrar variavam de uma casa para outra; este é um exemplo.',
  },
  {
    id: 'balaios-tulha',
    nome: 'Balaios e rodo',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'tulha',
    cor: '#b08850',
    texto:
      'O café seco era juntado no terreiro com rodos de madeira e levado para a tulha em balaios, cestos de taquara, e em sacos.',
  },
  {
    id: 'escravizados-tulha',
    nome: 'Escravizados na tulha',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'tulha',
    cor: '#5a3a28',
    texto:
      'Carregavam o café do terreiro até a tulha, em balaios na cabeça ou nas costas, despejavam os grãos nos repartimentos e os puxavam com o rodo. Era um trabalho pesado, que se somava aos outros do dia.',
  },
  {
    id: 'camarada-tulha',
    nome: 'Camarada na tulha',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'tulha',
    cor: '#6a7a4a',
    texto:
      'Depois de 1888, o serviço da tulha e do engenho ficou com camaradas, trabalhadores livres pagos por dia ou por mês. Os colonos cuidavam do cafezal.',
  },

  // ---------- Dentro do engenho ----------
  // Fonte: L. C. Ribeiro, "A invenção como ofício", Anais do Museu Paulista (2006), com
  // anúncios do Jornal do Commercio (1873) e o relato do viajante J. J. von Tschudi.
  {
    id: 'piloes',
    nome: 'Pilões e eixo',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'engenho',
    cor: '#4a3424',
    texto:
      'O eixo da roda d’água entrava no engenho com ressaltos que, a cada volta, levantavam os pilões de madeira. Ao cair, o pilão batia no café em coco dentro do cocho e quebrava a casca seca. Anúncios de venda de fazendas nos jornais da década de 1870 gabavam o “engenho de socar café” tocado por água.',
  },
  {
    id: 'roda-dagua',
    nome: 'Roda d’água',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'engenho',
    cor: '#3a7aa0',
    texto:
      'A água do riacho, trazida por uma calha, caía sobre as pás e fazia a roda girar. Era essa força que movia o engenho. Algumas fazendas mais ricas passaram a usar máquinas a vapor no lugar da água.',
  },
  {
    id: 'abanador',
    nome: 'Abanador',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'engenho',
    cor: '#7a5232',
    texto:
      'Do pilão, os grãos saíam misturados com as cascas. No abanador, uma caixa com pás giradas por manivela, o vento levava embora a casca leve e deixava os grãos. Os anúncios de fazendas da época citavam o “abanador” ou o “ventilador” junto com o engenho.',
  },
  {
    id: 'sacas',
    nome: 'Sacas de café',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'engenho',
    cor: '#cdb88e',
    texto:
      'O café limpo ia para sacos de pano. O viajante suíço von Tschudi, que percorreu fazendas por volta de 1860, anotou que cada saca levava 5 arrobas, uns 73 quilos. As sacas seguiam em carros de boi ou em mulas até a estação.',
  },
  {
    id: 'escravizada-peneira',
    nome: 'Escravizada na peneira',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'engenho',
    cor: '#b0563f',
    texto:
      'Depois do engenho, o café ainda passava pela peneira, que completava a limpeza, como anotou von Tschudi. Grãos quebrados ou escuros eram escolhidos à mão; só na década de 1880 apareceram máquinas brasileiras para escolher o café.',
  },
  {
    id: 'escravizado-abanador',
    nome: 'Escravizado no abanador',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'engenho',
    cor: '#5a3a28',
    texto: 'Girava a manivela do abanador por horas e levava o café do cocho para a máquina e da máquina para os sacos.',
  },
  {
    id: 'camaradas-engenho',
    nome: 'Camaradas no engenho',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'engenho',
    cor: '#6a7a4a',
    texto:
      'Depois da abolição, o engenho passou a ser tocado por camaradas. Nessa época, muitas fazendas já tinham trocado os pilões por máquinas que descascavam, ventilavam e separavam o café, inventadas e vendidas desde os anos 1860.',
  },

  // ---------- Na estação ----------
  {
    id: 'sala-espera',
    nome: 'Sala de espera',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'estacao',
    cor: '#c8553d',
    texto:
      'Os passageiros esperavam o trem sentados em bancos de madeira, de olho no relógio. Com a ferrovia, uma viagem que levava dias no lombo de mula passou a levar horas.',
  },
  {
    id: 'bilheteria',
    nome: 'Bilheteria',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'estacao',
    cor: '#1e3a2a',
    texto:
      'Pela janelinha com grade, o agente da estação vendia as passagens e registrava as cargas que iam embarcar. Havia vagões de primeira e de segunda classe, com preços diferentes.',
  },
  {
    id: 'armazem-estacao',
    nome: 'Armazém de cargas',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'estacao',
    cor: '#cdb88e',
    texto:
      'Ao lado das estações ficavam os armazéns, onde as sacas de café esperavam o trem empilhadas em lugar seco e coberto. Em volta das estações do café surgiram também hotéis, oficinas e lojas.',
  },
  {
    id: 'plataforma',
    nome: 'Plataforma',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'estacao',
    cor: '#8a7a6a',
    texto:
      'Mais alta que os trilhos, a plataforma deixava passageiros e cargas na altura do piso dos vagões. A cobertura protegia do sol e da chuva.',
  },
  {
    id: 'agente',
    nome: 'Agente da estação',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'estacao',
    cor: '#2a3a5a',
    texto:
      'Era o responsável pela estação: vendia passagens, registrava as cargas, cuidava dos horários dos trens e comandava os outros empregados. Trabalhava para a companhia da estrada de ferro, não para a fazenda.',
  },
  {
    id: 'passageiros',
    nome: 'Passageiros',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'estacao',
    cor: '#5a3a5a',
    texto:
      'Fazendeiros, comerciantes e famílias viajavam de trem. A partir dos anos 1880, chegaram também muitos imigrantes: desembarcavam em Santos, subiam de trem até São Paulo e dali seguiam, também de trem, para as fazendas do interior.',
  },
  {
    id: 'carregadores-esc',
    nome: 'Carregadores escravizados',
    onde: 'escravidao',
    tipo: 'pessoa',
    dentro: 'estacao',
    cor: '#5a3a28',
    texto:
      'Até 1888, eram muitas vezes escravizados que levavam as pesadas sacas de café nos ombros, do carro de boi para o armazém e do armazém para o vagão.',
  },
  {
    id: 'carregadores-livres',
    nome: 'Carregadores',
    onde: 'colonos',
    tipo: 'pessoa',
    dentro: 'estacao',
    cor: '#7a8fa8',
    texto: 'Depois de 1888, o carregamento das sacas ficou com trabalhadores livres e assalariados, muitos deles ex-escravizados e seus filhos.',
  },

  // ---------- Na cabine da locomotiva ----------
  {
    id: 'fornalha',
    nome: 'Fornalha e caldeira',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'trem',
    cor: '#ff8a2a',
    texto:
      'Pela portinhola, o foguista jogava lenha na fornalha. O calor fervia a água da caldeira, na frente da cabine, e o vapor, preso sob pressão, empurrava os pistões que giravam as rodas.',
  },
  {
    id: 'comandos',
    nome: 'Manômetro e alavancas',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'trem',
    cor: '#c9a04a',
    texto:
      'O manômetro mostrava a pressão do vapor e o vidro de nível, quanta água havia na caldeira. Com a alavanca do regulador, o maquinista soltava mais ou menos vapor para os pistões; com a de reversão, escolhia ir para a frente ou para trás. Uma corda acionava o apito.',
  },
  {
    id: 'tender-lenha',
    nome: 'Tênder com lenha',
    onde: 'ambas',
    tipo: 'lugar',
    dentro: 'trem',
    cor: '#7a5232',
    texto:
      'O vagão engatado atrás da locomotiva levava a lenha e a água. As ferrovias gastavam tanta lenha que, no começo do século 20, a Companhia Paulista passou a plantar milhões de eucaliptos só para alimentar suas locomotivas.',
  },
  {
    id: 'maquinista-cabine',
    nome: 'Maquinista',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'trem',
    cor: '#2d4a6a',
    texto:
      'Dirigia a locomotiva olhando a linha pela janela, controlava o vapor e os freios e tocava o apito ao chegar nas estações e nas passagens.',
  },
  {
    id: 'foguista',
    nome: 'Foguista',
    onde: 'ambas',
    tipo: 'pessoa',
    dentro: 'trem',
    cor: '#6b4430',
    texto:
      'Alimentava a fornalha com lenha e cuidava da água da caldeira: sem água suficiente, a caldeira podia superaquecer e explodir. Era um trabalho quente e pesado, em pé numa cabine que sacudia o tempo todo.',
  },
];

export const parte = (id: string): Parte => PARTES.find((p) => p.id === id)!;
