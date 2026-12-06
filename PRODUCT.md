# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite multi-página + TypeScript. Página inicial em React 19 com componentes próprios (sem biblioteca de componentes). Projetos 3D em Three.js, cada um independente na própria pasta, feito como se fosse um site sozinho. PWA (funciona sem internet depois da primeira visita).

## Users

Professores e alunos do 1º ano do fundamental ao 3º do médio, no Brasil. O professor usa na aula e o aluno usa sozinho, sem que um seja mais importante que o outro. Os dois chegam aos projetos de todos os jeitos: pelo índice da página inicial, buscando o assunto da aula ou abrindo um link direto que o professor mandou.

## Product Purpose

Cada matéria (Ciências, Geografia, História, Matemática) é um site próprio com projetos 3D interativos: lugares para mexer, girar, tocar peças e mudar a cena com controles. A página inicial é só o índice: as submatérias e os projetos de cada uma, para achar e abrir um projeto rápido. Sucesso é chegar ao projeto certo em poucos segundos, no computador ou no celular.

## Positioning

Não é curso, quiz nem aula guiada: só o interativo. Objetos 3D para explorar livremente, um por assunto do currículo, cada um funcionando sozinho; cada parte da peça tem um botãozinho que mostra o que ela é.

## Operating Context

Sala de aula (computador da escola, às vezes ligado a um projetor ou TV) e casa (celular). Internet da escola pode ser fraca: o site guarda tudo para uso offline.

## Capabilities and Constraints

- 119 projetos no catálogo, divididos em 4 sites. Só alguns estão prontos; o resto aparece como "em breve".
- URLs: `/` (índice) e `/<submatéria>/<projeto>/`. `/<submatéria>/` só redireciona para `/#<submatéria>`.
- Tema claro e escuro.
- O usuário pediu para tirar o modo projetor (2026-12-06).
- Projetos no índice são botões (fundo e hover, texto não selecionável). Os que não existem ainda aparecem apagados, sem clique, com hover cinza.
- Igualmente bom no computador e no celular.

## Brand Commitments

Nome de cada site: "<Matéria> 3D". Texto em português do Brasil, simples e direto, sem cara de texto gerado, e quase nenhum: nome da matéria, das submatérias e dos projetos, e uma linha por projeto. Tudo em Figtree. Ícones Puffy Filled (Icons8). Visual neutro de aplicativo, igual nos quatro sites: muda só um leve tom de cor por matéria. O mais colorido da tela é sempre a peça 3D.

## Evidence on Hand

Catálogo real em `inicio/catalogo.ts` (títulos e descrições). Capa de cada projeto pronto: `capa.webp` (ou .png/.jpg) na pasta dele, uma imagem da peça 3D. Não há depoimentos, números de uso nem escolas parceiras: não inventar.

## Product Principles

- Chegar ao projeto vem antes de qualquer enfeite.
- Só o necessário na tela.
- Informação conferida: nada de fato inventado.
- Cada projeto é independente; o site só aponta para ele.

## Accessibility & Inclusion

Público inclui crianças a partir de 6 anos: alvos de toque grandes, contraste alto, texto claro, respeito a movimento reduzido.
