# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite multi-página + TypeScript. Páginas de navegação (inicial e submatérias) em React 19 com componentes do Astryx (`@astryxdesign/core`), sem os temas de cor do Astryx: as cores e fontes são as da matéria. Projetos 3D em Three.js, cada um independente na própria pasta. PWA (funciona sem internet depois da primeira visita).

## Users

Professores e alunos do 1º ano do fundamental ao 3º do médio, no Brasil. O professor usa na aula e o aluno usa sozinho, sem que um seja mais importante que o outro. Os dois chegam aos projetos de todos os jeitos: navegando pela submatéria, buscando o assunto da aula ou abrindo um link direto que o professor mandou.

## Product Purpose

Cada matéria (Ciências, Geografia, História, Matemática) é um site próprio com projetos 3D interativos: lugares para mexer, girar, tocar peças e mudar a cena com controles. A página inicial e as de submatéria existem para achar e abrir um projeto rápido. Sucesso é chegar ao projeto certo em poucos segundos, no computador ou no celular.

## Positioning

Não é curso, quiz nem aula guiada: são objetos 3D para explorar livremente, um por assunto do currículo, cada um funcionando sozinho.

## Operating Context

Sala de aula (computador da escola, às vezes ligado a um projetor ou TV) e casa (celular). Internet da escola pode ser fraca: o site guarda tudo para uso offline.

## Capabilities and Constraints

- 119 projetos no catálogo, divididos em 4 sites. Só alguns estão prontos; o resto aparece como "em breve".
- URLs: `/`, `/<submatéria>/`, `/<submatéria>/<projeto>/`.
- Tema claro e escuro.
- O usuário pediu para tirar o modo projetor (2026-12-06).
- Igualmente bom no computador e no celular.

## Brand Commitments

Nome de cada site: "<Matéria> 3D". Texto em português do Brasil, simples e direto, sem cara de texto gerado. Texto corrido em Figtree. Ícones Puffy Filled (Icons8). Cada matéria tem a própria paleta e a própria fonte de títulos.

## Evidence on Hand

Catálogo real em `inicio/catalogo.ts` (títulos e descrições). Vitrine 3D da página inicial de cada matéria. Não há depoimentos, números de uso nem escolas parceiras: não inventar.

## Product Principles

- Chegar ao projeto vem antes de qualquer enfeite.
- Só o necessário na tela.
- Informação conferida: nada de fato inventado.
- Cada projeto é independente; o site só aponta para ele.

## Accessibility & Inclusion

Público inclui crianças a partir de 6 anos: alvos de toque grandes, contraste alto, texto claro, respeito a movimento reduzido.
