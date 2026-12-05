# História 3D

Da Pré-história ao mundo contemporâneo, com o Brasil no centro: lugares reconstruídos em 3D para percorrer e entender.

Projetos 3D interativos para professores e alunos, do 1º ano do fundamental ao 3º do médio. Cada projeto tem três modos: **Explorar**, **Aula guiada** e **Quiz**.

## Endereços

- `/`: página inicial, com todas as submatérias e projetos
- `/<submatéria>/`: os projetos de uma submatéria
- `/<submatéria>/<projeto>/`: o projeto 3D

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
index.html, inicio/      página inicial e páginas de submatéria (catálogo em inicio/catalogo.ts)
nucleo/                  base compartilhada dos projetos (igual nos sites de Ciências, Geografia, História e Matemática)
  app.ts                 criarSite(): interface e modos Explorar / Aula guiada / Quiz
  cena.ts                cena 3D, câmera, luz, contorno de seleção, qualidade automática
  pecas.ts               peças clicáveis, rótulos, camadas e corte
  linha-do-tempo.ts      barra para animações GSAP
  quiz.ts                quiz (clique na peça, múltipla escolha, ordenar)
  tipos.ts               formato do conteudo.json
  icones/                ícones Puffy Filled (Icons8)
  demo/                  página de teste do núcleo (não aparece na página inicial)
<submatéria>/<projeto>/  index.html, main.ts, conteudo.json, modelos/
```

## Como criar um projeto

1. Na pasta do projeto, crie `index.html`, `main.ts` e `conteudo.json`, usando `nucleo/demo/` como modelo.
2. Todo texto que o aluno lê vai no `conteudo.json`: peças, camadas, passos da aula, quiz, códigos da BNCC e créditos. Confira cada informação em fontes confiáveis antes de publicar.
3. No `main.ts`, monte a cena 3D e registre as peças com `ctx.peca('id', objeto)`.
4. A página inicial marca o projeto como "Disponível" sozinha.

## Créditos

Ícones Puffy Filled por [Icons8](https://icons8.com). 3D com Three.js (MIT), animações com GSAP, câmera com camera-controls (MIT), efeitos com postprocessing (Zlib). Fontes Lexend e Fraunces (SIL OFL).
