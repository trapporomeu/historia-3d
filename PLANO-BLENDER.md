# Plano: o que falta fazer no Blender

Escrito em 18/12/2026. Nada daqui foi feito ainda. Vale para os dois projetos com primeira pessoa
(`aldeia-indigena` e `fazenda-de-cafe-e-ferrovia`) e serve de modelo para os próximos.

## Como está hoje

Já no Blender: o lado de fora das construções (`scripts/blender/fazenda.py` e `aldeia.py`, que geram
`modelos/construcoes.glb` e `modelos/casas.glb`). O resto é desenhado por código: pessoas, mãos, animais,
plantas, trem, interiores e objetos.

## Ordem

| Etapa | O quê | Por que nesta ordem |
|---|---|---|
| 1 | Corpo das pessoas | Aparece em tudo; define o estilo do resto |
| 2 | Mão e braço da primeira pessoa | Sai do mesmo corpo |
| 3 | Arbustos, cafezal, roça e árvores | Aparecem em quase toda vista |
| 4 | Objetos que se pegam | São vistos de perto, na mão e no inventário |
| 5 | Interiores | A parte maior; usa os objetos da etapa 4 |
| 6 | Trem, canoa e máquinas | Peças únicas |
| 7 | Animais | Pequenos na cena |

Cada etapa vai ao ar sozinha, com print de antes e depois.

## 1. Corpo das pessoas

### Medidas

Conferidas em 18/12/2026 nos quadros dos vídeos (a primeira versão deste plano, feita a olho, errava ao
pedir bola no quadril, no joelho e no cotovelo). Para 1,75 m de altura:

- **Cabeça**: bola facetada de 36 cm de largura por 34 de altura, apoiada direto no tronco, **sem pescoço**.
- **Rosto**: olhos pretos de 5,5 cm com brilho branco, nariz e orelhas em bola, boca fina. **Sem sobrancelha.**
- **Tronco**: cápsula de 12 lados, 42 cm de largura, de 79 cm a 1,42 m do chão. Reto, **sem barriga**, redondo nas pontas.
- **Ombros**: bola de 15 cm, um pouco solta do tronco.
- **Braços**: dois tubos de 10,5 cm de grossura, sem bola no cotovelo. Mão em bola, na altura do quadril.
- **Pernas**: coxa em cápsula de 17 cm, uma solta da outra; canela em tubo de 11,5 cm. **Sem bola no quadril nem no joelho.**
- **Pés**: sapato baixo de 20 cm. Descalço: o mesmo bloco na cor da pele.

É referência de estilo. Capacete, óculos, gravata e rosto são do personagem do canal e não entram.

Esse corpo já existe no banco de assets (`blender/corpo.py`, `esqueleto.py` e `animacoes.py`). Aqui falta a roupa de
época e trocar o boneco dos projetos.

### O que muda em relação ao nosso boneco

| Parte | Hoje (`gente.ts`) | Vai ser |
|---|---|---|
| Cabeça | Com pescoço | Apoiada no tronco |
| Tronco | Ovo com a barriga saliente | Cápsula reta |
| Cintura da calça | Anel que engrossa o quadril | Sai; a cor da calça começa na coxa |
| Pernas | Coxa enfiada no tronco | Duas cápsulas soltas, sem bola no joelho |
| Braços | Finos, sem cotovelo | Mais grossos, com a dobra marcada por uma risca |
| Movimento | Balanço | Perna quase reta, gesto rápido que para |

### Tipos de corpo

Três troncos no mesmo arquivo: **reto** (padrão), **magro** e **gordo**. Na fazenda, o gordo serve no máximo para
uma ou duas pessoas. Os escravizados ficam no reto ou no magro. Crianças têm a cabeça maior em relação ao corpo.

### Como fazer

- `scripts/blender/pessoas.py`, partindo de `corpo.py` do banco, gera `pessoas.glb` com peças soltas: cabeça, troncos,
  ombro, braço, antebraço, mão, coxa, canela, pé, saia, chapéu, lenço e cabelos.
- `boneco()` continua com os mesmos nomes e as mesmas juntas (ombro, quadril, joelho), só troca as peças. Assim as
  animações e as poses sentadas não quebram.
- Trocar junto `avatar.ts` (nos 4 sites) e `corpo.ts` (o corpo visto por quem anda).
- Pinturas e enfeites dos povos indígenas: conferir em fotos antes de refazer.

**Conferir:** de frente, de lado e sentado; saia sem perna atravessando; ninguém flutuando nem afundado no banco.

## 2. Mão da primeira pessoa

Hoje a mão é uma bola amassada com uma caixa de polegar. De perto, fica enorme e sem forma.

- Modelar no Blender uma mão facetada: palma, quatro dedos em um ou dois blocos, polegar com uma dobra, punho.
- Três poses: **solta** (dedos meio fechados), **segurando com uma mão** (remo, prato) e **segurando pelos lados**
  (balaio, panela). A mão esquerda é o espelho da direita.
- Braço mais fino perto da mão e mais baixo na tela. Com a mão vazia, as mãos ocupam menos de 1/5 da altura da tela,
  também no celular.
- A cor da pele e da manga continua vindo do personagem escolhido.

**Conferir:** com cada objeto do inventário na mão, encostado numa parede, no celular em pé e deitado.

## 3. Arbustos e plantas

Hoje arbusto, pé de café e copa são bolas facetadas.

- `scripts/blender/plantas.py`, com 3 formas de cada planta para não repetir.
- **Pé de café**: galhos em camadas, folhas em tufos e frutos vermelhos em cachos junto do galho.
- **Arbusto**: 4 ou 5 tufos de tamanhos diferentes, base mais escura, alguns galhos à mostra.
- **Árvores**: tronco com galhos; a Mata Atlântica e a floresta amazônica com copas diferentes; palmeiras.
- **Roça**: mandioca, milho e bananeira com a folha certa de cada uma.
- Continuar repetindo a mesma forma na placa de vídeo (instâncias), com até 150 triângulos por arbusto.

**Conferir:** fotos de cada planta antes de modelar; tempo de desenho igual ao de hoje num celular simples.

## 4. Objetos que se pegam

Remo, panela, banco, cesto, cacho de banana, balaio e prato. Refazer em `objetos.glb` com o mesmo tamanho e a mesma
origem, para mão, inventário, quebrar e queimar continuarem certos. É também a hora de pôr mais coisas para
pegar, como cabaça, peneira, enxada, lampião, caneca e livro.

## 5. Interiores

Um arquivo por construção, carregado só quando a pessoa chega perto ou entra, para a página não abrir mais devagar.

1. **Casa do Alto Xingu**: estrutura curva de madeira, sapé, redes, jiraus, panelas, bancos.
2. **Yano yanomami**: esteios, fogos de cada família, redes, cachos pendurados.
3. **Senzala**: a menor da fazenda, boa para acertar o método.
4. **Casa-grande**: salas, escritório, alcovas, jantar, oratório, cozinha e porão.
5. **Tulha** (com porão), **engenho**, **estação**, **vagão** e **casa de colono**.

Paredes, portas, pisos e áreas de andar ficam nas medidas de agora; mudam os móveis e os acabamentos.

**Conferir:** entrar e sair por todas as portas, chegar a todos os cômodos, sentar e deitar em tudo o que já dá,
e nenhuma quina atravessando a visão.

## 6. Trem, canoa e máquinas

Locomotiva (caldeira, chaminé, cabine, limpa-trilhos, rodas que giram), vagões, trilhos, canoa, pilões do engenho.
O que se mexe vem em peça separada, com o eixo no lugar certo.

## 7. Animais

Cavalo, mula, boi, cachorro, galinha, arara e os demais da aldeia. Cabeça e rabo em peças separadas para continuarem
se mexendo. Mesmo jeito das pessoas: formas simples, facetadas, patas com a junta em bola.

## Regras para todas as etapas

- Pesquisar fotos e textos de várias fontes antes de modelar.
- Um script por assunto em `scripts/blender/`, usando `lowpoly.py`; nada feito à mão que não dê para gerar de novo.
- Tirar do código o desenho antigo assim que o novo entrar.
- Antes de publicar: tipos, build, andar por tudo, celular, tema escuro e capa refeita se a vista de fora mudou.
