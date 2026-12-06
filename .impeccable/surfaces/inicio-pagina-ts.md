---
version: 1
slug: "inicio-pagina-ts"
primary_target: "inicio/pagina.ts"
related_targets: []
---

# Páginas de navegação (inicial e submatéria)

Modo: Operate. Achar e abrir um projeto em poucos segundos, no computador e no celular, por submatéria, por busca ou vindo de link direto.

## Direction contract

seed: 044e3131 (surface, dealt lead: abas por submatéria)

THESIS: A matéria é um caderno com divisórias. Uma submatéria aberta por vez, projetos grandes e legíveis; recusa a página longa com todas as seções empilhadas e a grade de cartões iguais repetida cinco vezes.

OWN-WORLD: Paleta e fonte de títulos de cada matéria (temas.css), texto em Figtree. Componentes Astryx (TabList, TextInput, ClickableCard, Card, Badge, IconButton, Tooltip, EmptyState, Breadcrumbs) com os tokens do Astryx apontando para as cores da matéria; nenhum tema de cor do Astryx.

STORY: Primeiro viewport diz qual matéria é e mostra a vitrine 3D; logo abaixo, as divisórias. O visitante toca numa submatéria e vê só os projetos dela; prontos se destacam, os outros dizem "Em breve". A busca atravessa todas as divisórias.

FIRST VIEWPORT: Título com a chamada da matéria à esquerda, vitrine 3D à direita, e a faixa de abas já visível na base da tela em 1280×800.

SIGNATURE: Trocar de aba troca a grade com uma transição curta e atualiza o endereço (#submatéria), para o link poder ser mandado.

RISK: Abas escondem conteúdo; a busca precisa mostrar resultados de todas as submatérias, agrupados.
