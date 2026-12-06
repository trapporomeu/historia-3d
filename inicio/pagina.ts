/*
 * CRÉDITOS desta página: componentes do Astryx (Meta, MIT), React (MIT);
 * ícones Puffy Filled por Icons8 (https://icons8.com); 3D com Three.js (MIT);
 * texto em Figtree e títulos em Bricolage Grotesque, Source Serif 4, EB Garamond
 * ou Space Grotesk, todas sob a SIL Open Font License.
 */

/** Entrada das páginas de navegação: estilos, preferências e a página em React. */
import './fontes';
import '@astryxdesign/core/astryx.css';
import './comum/estilos/base.css';
import './inicio.css';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { aplicarNoDocumento } from './comum/preferencias';
import { MATERIA } from './catalogo';
import { Pagina } from './PaginaSite';

aplicarNoDocumento();
document.documentElement.dataset.materia = MATERIA.id;

const raiz = document.createElement('div');
raiz.id = 'app';
document.body.prepend(raiz);
createRoot(raiz).render(createElement(Pagina, { slugSub: document.body.dataset.submateria }));
