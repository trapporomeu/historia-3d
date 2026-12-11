/**
 * Catálogo de História 3D: submatérias e projetos, na ordem da lista geral (1 a 323; do 120 em diante, os temas acrescentados depois).
 * A URL de cada projeto é /<submatéria>/<projeto>/, igual às pastas.
 * Um projeto aparece como "Disponível" assim que a pasta dele ganha um index.html.
 */
import type { MateriaCatalogo } from './tipos-catalogo';

export const MATERIA: MateriaCatalogo = {
  "id": "historia",
  "nome": "História",
  "chamada": [
    "Entrar nos lugares onde ",
    "a história aconteceu",
    "."
  ],
  "frase": "Da Pré-história ao mundo contemporâneo, com o Brasil no centro: lugares reconstruídos em 3D para percorrer e entender.",
  "submaterias": [
    {
      "slug": "pre-historia-e-antiguidade",
      "nome": "Pré-história e Antiguidade",
      "descricao": "Pré-história, sítios arqueológicos brasileiros, Egito, Mesopotâmia, Grécia e Roma.",
      "projetos": [
        {
          "numero": 74,
          "slug": "pre-historia",
          "titulo": "Pré-história",
          "descricao": "Caverna, pinturas rupestres, ferramentas e o domínio do fogo."
        },
        {
          "numero": 75,
          "slug": "sitios-arqueologicos-brasileiros",
          "titulo": "Sítios arqueológicos brasileiros",
          "descricao": "Serra da Capivara e Luzia."
        },
        {
          "numero": 76,
          "slug": "egito-antigo",
          "titulo": "Egito Antigo",
          "descricao": "Pirâmide por dentro, mumificação e o Rio Nilo."
        },
        {
          "numero": 77,
          "slug": "mesopotamia",
          "titulo": "Mesopotâmia",
          "descricao": "Zigurate, escrita cuneiforme e Código de Hamurábi."
        },
        {
          "numero": 78,
          "slug": "grecia-antiga",
          "titulo": "Grécia Antiga",
          "descricao": "Ágora, Partenon e Olimpíadas."
        },
        {
          "numero": 79,
          "slug": "roma-antiga",
          "titulo": "Roma Antiga",
          "descricao": "Coliseu, aquedutos e fórum."
        },
        {
          "numero": 147,
          "slug": "china-antiga",
          "titulo": "China Antiga",
          "descricao": "Dinastias, a Grande Muralha, a seda e o papel."
        },
        {
          "numero": 206,
          "slug": "hebreus-fenicios-e-persas",
          "titulo": "Hebreus, fenícios e persas",
          "descricao": "Povos do Oriente antigo: religião, comércio e impérios."
        },
        {
          "numero": 285,
          "slug": "india-antiga",
          "titulo": "Índia Antiga",
          "descricao": "O vale do Indo, as castas, o hinduísmo e o budismo."
        },
        {
          "numero": 286,
          "slug": "primeiros-povos-da-america",
          "titulo": "Primeiros povos da América",
          "descricao": "Como os humanos chegaram ao continente e a Luzia."
        }
      ]
    },
    {
      "slug": "idade-media-e-moderna",
      "nome": "Idade Média e Moderna",
      "descricao": "Castelos e feudos, catedrais, grandes navegações e os povos pré-colombianos.",
      "projetos": [
        {
          "numero": 80,
          "slug": "castelo-e-feudo-medieval",
          "titulo": "Castelo e feudo medieval",
          "descricao": "A sociedade estamental: quem vivia onde."
        },
        {
          "numero": 81,
          "slug": "catedral-romanica-e-gotica",
          "titulo": "Catedral românica e gótica",
          "descricao": "Compare os dois estilos por dentro e por fora."
        },
        {
          "numero": 82,
          "slug": "grandes-navegacoes",
          "titulo": "Grandes navegações",
          "descricao": "Caravela por dentro e rotas no globo."
        },
        {
          "numero": 83,
          "slug": "astecas-incas-e-maias",
          "titulo": "Astecas, incas e maias",
          "descricao": "Tenochtitlán, Machu Picchu e cidades maias."
        },
        {
          "numero": 148,
          "slug": "reinos-africanos",
          "titulo": "Reinos africanos",
          "descricao": "Kush, Gana, Mali e o Congo: cidades, ouro e comércio."
        },
        {
          "numero": 149,
          "slug": "renascimento",
          "titulo": "Renascimento",
          "descricao": "Arte, ciência e a cidade de Florença."
        },
        {
          "numero": 150,
          "slug": "reforma-protestante",
          "titulo": "Reformas religiosas",
          "descricao": "Lutero, a imprensa e a Contrarreforma."
        },
        {
          "numero": 207,
          "slug": "bizantinos-e-islamicos",
          "titulo": "Império Bizantino e mundo islâmico",
          "descricao": "Constantinopla, a expansão do Islã e Al-Andalus."
        },
        {
          "numero": 208,
          "slug": "cruzadas",
          "titulo": "Cruzadas",
          "descricao": "As expedições à Terra Santa e o contato entre culturas."
        },
        {
          "numero": 209,
          "slug": "absolutismo-e-mercantilismo",
          "titulo": "Absolutismo e mercantilismo",
          "descricao": "O rei com todo o poder e a economia das metrópoles."
        },
        {
          "numero": 210,
          "slug": "revolucoes-inglesas",
          "titulo": "Revoluções inglesas",
          "descricao": "O Parlamento contra o rei no século 17."
        },
        {
          "numero": 287,
          "slug": "vikings",
          "titulo": "Vikings",
          "descricao": "Navegadores e comerciantes do norte da Europa."
        },
        {
          "numero": 288,
          "slug": "peste-negra",
          "titulo": "Peste negra e crise do século 14",
          "descricao": "A epidemia que matou milhões na Europa."
        },
        {
          "numero": 289,
          "slug": "conquista-da-america",
          "titulo": "Conquista da América",
          "descricao": "O choque com os povos americanos e a colonização espanhola."
        },
        {
          "numero": 290,
          "slug": "trafico-atlantico",
          "titulo": "Tráfico atlântico de escravizados",
          "descricao": "A rota entre África, América e Europa."
        }
      ]
    },
    {
      "slug": "brasil",
      "nome": "Brasil",
      "descricao": "Povos indígenas, colonização, engenhos, escravidão e resistência, ouro, café, Canudos e Brasília.",
      "projetos": [
        {
          "numero": 84,
          "slug": "aldeia-indigena",
          "titulo": "Aldeia indígena",
          "descricao": "Modos de vida e a diversidade dos povos indígenas."
        },
        {
          "numero": 85,
          "slug": "chegada-dos-portugueses",
          "titulo": "Chegada dos portugueses",
          "descricao": "O primeiro contato em 1500."
        },
        {
          "numero": 86,
          "slug": "engenho-de-acucar-colonial",
          "titulo": "Engenho de açúcar colonial",
          "descricao": "Casa-grande, senzala, moenda e casa de purgar: o dia a dia no engenho."
        },
        {
          "numero": 87,
          "slug": "escravidao-e-resistencia",
          "titulo": "Escravidão e resistência",
          "descricao": "O Quilombo dos Palmares e outras formas de resistência."
        },
        {
          "numero": 88,
          "slug": "ciclo-do-ouro",
          "titulo": "Ciclo do ouro",
          "descricao": "Vila Rica e o barroco mineiro."
        },
        {
          "numero": 89,
          "slug": "missoes-jesuiticas-e-bandeirantes",
          "titulo": "Missões jesuíticas e bandeirantes",
          "descricao": "A ocupação do interior."
        },
        {
          "numero": 90,
          "slug": "rio-de-janeiro-1808",
          "titulo": "Rio de Janeiro em 1808",
          "descricao": "A cidade quando a Corte portuguesa chegou."
        },
        {
          "numero": 91,
          "slug": "fazenda-de-cafe-e-ferrovia",
          "titulo": "Fazenda de café e ferrovia",
          "descricao": "O café e os trilhos no Império."
        },
        {
          "numero": 92,
          "slug": "canudos",
          "titulo": "Canudos",
          "descricao": "O arraial e a guerra no sertão baiano."
        },
        {
          "numero": 93,
          "slug": "construcao-de-brasilia",
          "titulo": "Construção de Brasília",
          "descricao": "O plano piloto saindo do papel."
        },
        {
          "numero": 151,
          "slug": "independencia-do-brasil",
          "titulo": "Independência do Brasil",
          "descricao": "De 1808 a 1822: como o Brasil deixou de ser colônia."
        },
        {
          "numero": 152,
          "slug": "proclamacao-da-republica",
          "titulo": "Proclamação da República",
          "descricao": "O fim do Império em 1889."
        },
        {
          "numero": 153,
          "slug": "era-vargas",
          "titulo": "Era Vargas",
          "descricao": "Indústria, leis trabalhistas e o Estado Novo."
        },
        {
          "numero": 154,
          "slug": "ditadura-e-redemocratizacao",
          "titulo": "Ditadura militar e redemocratização",
          "descricao": "De 1964 às Diretas Já e à Constituição de 1988."
        },
        {
          "numero": 211,
          "slug": "revoltas-coloniais",
          "titulo": "Inconfidência e revoltas coloniais",
          "descricao": "Beckman, Mascates, Inconfidência Mineira e Conjuração Baiana."
        },
        {
          "numero": 212,
          "slug": "brasil-imperio",
          "titulo": "Brasil Império",
          "descricao": "Primeiro Reinado, Regência e Segundo Reinado."
        },
        {
          "numero": 213,
          "slug": "imigracao",
          "titulo": "Imigração no Brasil",
          "descricao": "Italianos, japoneses, alemães, árabes e outros povos."
        },
        {
          "numero": 214,
          "slug": "povos-indigenas-hoje",
          "titulo": "Povos indígenas hoje",
          "descricao": "Terras, direitos e culturas vivas no Brasil atual."
        },
        {
          "numero": 215,
          "slug": "primeira-republica",
          "titulo": "Primeira República",
          "descricao": "Coronelismo, política do café com leite e revoltas."
        },
        {
          "numero": 291,
          "slug": "quilombo-dos-palmares",
          "titulo": "Quilombo dos Palmares",
          "descricao": "Zumbi, Dandara e a maior comunidade quilombola."
        },
        {
          "numero": 292,
          "slug": "brasil-holandes",
          "titulo": "Brasil holandês",
          "descricao": "Nassau e o Recife no século 17."
        },
        {
          "numero": 293,
          "slug": "guerra-do-paraguai",
          "titulo": "Guerra do Paraguai",
          "descricao": "O maior conflito da América do Sul."
        },
        {
          "numero": 294,
          "slug": "abolicao",
          "titulo": "Abolição da escravidão",
          "descricao": "Leis, lutas abolicionistas e a Lei Áurea."
        },
        {
          "numero": 295,
          "slug": "cultura-afro-brasileira",
          "titulo": "Cultura afro-brasileira",
          "descricao": "Religiões, música, capoeira e comida de origem africana."
        },
        {
          "numero": 296,
          "slug": "republica-de-1945-a-1964",
          "titulo": "Brasil de 1945 a 1964",
          "descricao": "Vargas, JK, Jango e o caminho até o golpe."
        }
      ]
    },
    {
      "slug": "mundo-contemporaneo",
      "nome": "Mundo contemporâneo",
      "descricao": "Revoluções, guerras mundiais, Guerra Fria e uma linha do tempo geral.",
      "projetos": [
        {
          "numero": 94,
          "slug": "revolucao-industrial",
          "titulo": "Revolução Industrial",
          "descricao": "Fábrica têxtil e máquina a vapor funcionando."
        },
        {
          "numero": 95,
          "slug": "revolucao-francesa",
          "titulo": "Revolução Francesa",
          "descricao": "Paris em 1789."
        },
        {
          "numero": 96,
          "slug": "primeira-guerra-mundial",
          "titulo": "Primeira Guerra Mundial",
          "descricao": "A vida nas trincheiras."
        },
        {
          "numero": 97,
          "slug": "segunda-guerra-mundial",
          "titulo": "Segunda Guerra Mundial",
          "descricao": "Mapa 3D animado das frentes de batalha."
        },
        {
          "numero": 98,
          "slug": "guerra-fria",
          "titulo": "Guerra Fria",
          "descricao": "Muro de Berlim e corrida espacial."
        },
        {
          "numero": 99,
          "slug": "linha-do-tempo-geral",
          "titulo": "Linha do tempo da História",
          "descricao": "Navegue pelas eras em 3D."
        },
        {
          "numero": 155,
          "slug": "iluminismo",
          "titulo": "Iluminismo",
          "descricao": "As ideias de liberdade, razão e direitos."
        },
        {
          "numero": 156,
          "slug": "independencia-dos-eua",
          "titulo": "Independência dos Estados Unidos",
          "descricao": "As Treze Colônias e a Declaração de 1776."
        },
        {
          "numero": 157,
          "slug": "revolucao-russa",
          "titulo": "Revolução Russa",
          "descricao": "O fim do czar e o nascimento da União Soviética."
        },
        {
          "numero": 158,
          "slug": "descolonizacao",
          "titulo": "Descolonização da África e da Ásia",
          "descricao": "Como dezenas de países conquistaram a independência no século 20."
        },
        {
          "numero": 216,
          "slug": "independencias-hispano-americanas",
          "titulo": "Independências da América espanhola",
          "descricao": "Bolívar, San Martín e as novas repúblicas."
        },
        {
          "numero": 217,
          "slug": "crise-de-1929-e-totalitarismos",
          "titulo": "Crise de 1929 e totalitarismos",
          "descricao": "A quebra da Bolsa, o fascismo e o nazismo."
        },
        {
          "numero": 218,
          "slug": "imperialismo",
          "titulo": "Imperialismo e partilha da África",
          "descricao": "A Conferência de Berlim e a dominação europeia."
        },
        {
          "numero": 219,
          "slug": "nova-ordem-mundial",
          "titulo": "O mundo depois da Guerra Fria",
          "descricao": "Globalização, novos conflitos e potências."
        },
        {
          "numero": 297,
          "slug": "revolucao-haitiana",
          "titulo": "Revolução Haitiana",
          "descricao": "A primeira independência feita por escravizados."
        },
        {
          "numero": 298,
          "slug": "movimento-operario",
          "titulo": "Movimento operário e socialismo",
          "descricao": "Sindicatos, greves e as ideias do século 19."
        },
        {
          "numero": 299,
          "slug": "direitos-das-mulheres",
          "titulo": "Luta pelos direitos das mulheres",
          "descricao": "Do voto feminino às conquistas de hoje."
        },
        {
          "numero": 300,
          "slug": "holocausto",
          "titulo": "Holocausto",
          "descricao": "A perseguição e o extermínio de judeus e outros grupos."
        },
        {
          "numero": 301,
          "slug": "direitos-civis-e-apartheid",
          "titulo": "Direitos civis e apartheid",
          "descricao": "Martin Luther King, Mandela e a luta contra o racismo."
        },
        {
          "numero": 302,
          "slug": "corrida-espacial",
          "titulo": "Corrida espacial",
          "descricao": "Sputnik, Gagarin e a chegada à Lua."
        },
        {
          "numero": 303,
          "slug": "ditaduras-na-america-latina",
          "titulo": "Ditaduras na América Latina",
          "descricao": "Chile, Argentina e outros países no século 20."
        }
      ]
    }
  ]
};
