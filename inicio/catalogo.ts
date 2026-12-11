/**
 * Catálogo de História 3D: submatérias e projetos, na ordem da lista geral (1 a 169; do 120 em diante, os temas acrescentados depois).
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
        }
      ]
    }
  ]
};
