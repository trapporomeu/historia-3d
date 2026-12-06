/*
 * CRÉDITOS desta página: React (MIT); ícones Puffy Filled por Icons8
 * (https://icons8.com); texto em Figtree (SIL Open Font License).
 */

/** Entrada da página inicial: estilos, preferências e o índice em React. */
import '@fontsource-variable/figtree';
import './comum/estilos/base.css';
import './inicio.css';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { aplicarNoDocumento } from './comum/preferencias';
import { MATERIA } from './catalogo';
import { Indice } from './Indice';

document.documentElement.dataset.materia = MATERIA.id;
aplicarNoDocumento();

const raiz = document.createElement('div');
raiz.id = 'app';
document.body.prepend(raiz);
createRoot(raiz).render(createElement(Indice));
