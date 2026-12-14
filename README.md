# História 3D

Da Pré-história ao mundo contemporâneo, com o Brasil no centro: lugares reconstruídos em 3D para percorrer e entender.

Projetos 3D interativos para professores e alunos, do 1º ano do fundamental ao 3º do médio. Cada projeto é um lugar para mexer: girar, tocar nas partes e mudar valores para ver o que acontece. Não há modos nem quiz.

## Endereços

- `/`: página inicial, o índice: cada submatéria com os botões dos projetos dela (`/#<submatéria>` vai direto para a submatéria)
- `/<submatéria>/`: só redireciona para `/#<submatéria>`
- `/<submatéria>/<projeto>/`: o projeto 3D, independente (um site completo dentro da pasta)

- `/pre-historia-e-antiguidade/` · **Pré-história e Antiguidade** (6): `pre-historia`, `sitios-arqueologicos-brasileiros`, `egito-antigo`, `mesopotamia`, `grecia-antiga`, `roma-antiga`
- `/idade-media-e-moderna/` · **Idade Média e Moderna** (4): `castelo-e-feudo-medieval`, `catedral-romanica-e-gotica`, `grandes-navegacoes`, `astecas-incas-e-maias`
- `/brasil/` · **Brasil** (10): `aldeia-indigena`, `chegada-dos-portugueses`, `engenho-de-acucar-colonial`, `escravidao-e-resistencia`, `ciclo-do-ouro`, `missoes-jesuiticas-e-bandeirantes`, `rio-de-janeiro-1808`, `fazenda-de-cafe-e-ferrovia`, `canudos`, `construcao-de-brasilia`
- `/mundo-contemporaneo/` · **Mundo contemporâneo** (6): `revolucao-industrial`, `revolucao-francesa`, `primeira-guerra-mundial`, `segunda-guerra-mundial`, `guerra-fria`, `linha-do-tempo-geral`

## Comandos

```powershell
npm install      # primeira vez
npm run dev      # servidor local com recarga automática
npm run build    # checa os tipos e gera a versão final em dist/
npm run preview  # abre a versão final localmente (com modo offline)
```

## Estrutura

```
index.html, inicio/        página inicial e páginas de submatéria (catálogo em inicio/catalogo.ts)
  comum/                   estilos, ícones e preferências das páginas do site
modelo-de-projeto/         ponto de partida de cada projeto novo (não é publicado)
<submatéria>/<projeto>/    o projeto: index.html, main.ts, partes.ts, palco.ts, controles.ts, estilo.css, tema.css...
scripts/novo-projeto.mjs   cria um projeto a partir do modelo
```

## Projetos independentes

Cada projeto é um site sozinho: só usa arquivos da própria pasta e pacotes do npm. O build recusa um projeto que importe algo de fora da pasta dele, então mexer num projeto nunca quebra outro. O site só aponta para o projeto pelo endereço.

## Como criar um projeto

```powershell
npm run novo -- <submatéria>/<projeto>
```

1. O comando copia o `modelo-de-projeto/` para a pasta do projeto e preenche título, descrição e número com os dados do catálogo.
2. Troque o exemplo pela cena de verdade. Em `partes.ts` vai a lista de partes (nome, cor, texto). No `main.ts`, `palco.peca(objeto, id, nome)` deixa uma peça tocável: tocar nela ou na lista abre a ficha da parte. Se o projeto precisar, `grupo`, `deslizante`, `interruptor`, `escolha` e `acao` (em `controles.ts`) põem controles embaixo da lista. Modelo pronto para copiar ideias: `celula-e-microscopia/celula-animal-e-vegetal` no site de Ciências.
3. Estilo, tema e fontes são do projeto: dá para mudar sem afetar os outros.
   - **Primeira pessoa só onde dá para andar.** O botão "Primeira pessoa" (andar com WASD/setas, olhar com o mouse, vestir o personagem escolhido no botão do bonequinho) entra apenas em projetos que são um lugar onde uma pessoa caberia: uma fazenda, uma cidade, uma aldeia, um castelo, um vale. Numa célula, num átomo, num órgão, num gráfico ou num sólido geométrico não tem: lá a peça é para girar e examinar de fora. Na dúvida, fica sem. Quem tem, copia `primeira-pessoa.ts`, `corpo.ts`, `ruas.ts` e `avatar.ts` de `historia/brasil/fazenda-de-cafe-e-ferrovia` (aí o projeto ganha também o botão do personagem no topo).
4. Confira cada informação em fontes confiáveis antes de publicar. Créditos de modelos, texturas e dados vão no comentário do topo do `main.ts`.
5. A página inicial marca o projeto como "Disponível" sozinha.

## Créditos

Ícones Puffy Filled por [Icons8](https://icons8.com). Página inicial em React (MIT), com componentes próprios. 3D com Three.js (MIT), câmera com camera-controls (MIT). Fonte Figtree (SIL OFL).

## Publicar (GitHub Pages)

O site sai em https://trapporomeu.github.io/historia-3d/ e é publicado sozinho a cada push na `main` (`.github/workflows/publicar.yml` roda `npm ci` e `npm run build` e manda a pasta `dist`).

- Uma vez só, no GitHub: Settings → Pages → Source: **GitHub Actions**.
- O caminho `/historia-3d/` está em `BASE_PUBLICADO` no `vite.config.ts`. Com domínio próprio, troque por `'/'`.

## Licença

Código sob a licença MIT: veja o arquivo [LICENSE](LICENSE).
