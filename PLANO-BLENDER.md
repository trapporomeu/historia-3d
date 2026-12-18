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

### O que a imagem de referência mostra

Medidas tiradas a olho da imagem (altura total = 100%, sem o capacete):

- **Cabeça**: grande, perto de 1/4 da altura, facetada, quase sem pescoço.
- **Tronco**: um barril liso. Ombros largos, lados e frente quase retos, **sem barriga para a frente**; só a
  parte de baixo fecha arredondada, como a ponta de um ovo. Perto de 1/3 da altura.
- **Ombros**: uma bola de cada lado, separada do tronco.
- **Braços**: tubos retos, um pouco afastados do corpo, com punho. Mão em bola com polegar curto.
- **Pernas**: perto de 45% da altura. Dois tubos retos, separados um do outro. **Não grudam no tronco**: no alto
  de cada perna há uma bola (o quadril), e no joelho há outra.
- **Pés**: sapatos pequenos e baixos.

É referência de estilo. Capacete, óculos, gravata e rosto são do personagem do canal e não entram.

### O que muda em relação ao nosso boneco

| Parte | Hoje (`gente.ts`) | Vai ser |
|---|---|---|
| Tronco | Ovo com a barriga saliente | Barril reto, fechado embaixo |
| Cintura da calça | Anel que engrossa o quadril | Sai; a cor da calça começa na bola do quadril |
| Pernas | Coxa enfiada no tronco | Bola no quadril e bola no joelho, com vão à mostra |
| Comprimento das pernas | 46% | 45 a 47%, agora visíveis inteiras |
| Braços | Finos, sem cotovelo | Um pouco mais grossos, com bola no cotovelo |

### Tipos de corpo

Três troncos no mesmo arquivo: **reto** (padrão), **magro** e **gordo**. Na fazenda, o gordo serve no máximo para
uma ou duas pessoas. Os escravizados ficam no reto ou no magro. Crianças têm a cabeça maior em relação ao corpo.

### Como fazer

- `scripts/blender/pessoas.py` gera `pessoas.glb` com peças soltas: cabeça, troncos, bola, braço, antebraço, mão,
  coxa, canela, pé, saia, chapéu, lenço e cabelos.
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
