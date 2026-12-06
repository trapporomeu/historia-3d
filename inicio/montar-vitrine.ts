/**
 * Monta a vitrine 3D da página inicial com a moldura e a legenda de cada matéria:
 * - Ciências: campo circular de microscópio, com reticulo e legenda das organelas;
 * - Geografia: moldura de mapa (régua quadriculada) e legenda das cores do relevo;
 * - História: vitrine de museu escura, com etiqueta de acervo e botão para virar;
 * - Matemática: quadro quadriculado com os cinco poliedros e a relação de Euler.
 * Cada cena fica num arquivo separado, carregado só no site da matéria.
 */
import { h, preencher } from '../nucleo/dom';
import { icone } from '../nucleo/icones';
import type { Materia } from '../nucleo/tipos';
import { criarVitrine, type OpcoesVitrine } from './vitrine';

const CAMERA: Record<Materia, OpcoesVitrine> = {
  ciencias: { camera: [3.4, 2.3, 4.3], fov: 34 },
  geografia: { camera: [4.6, 3.6, 4.6], fov: 34 },
  historia: { camera: [0, 0.5, 6], fov: 32, exposicao: 1.05 },
  matematica: { camera: [0, 0.6, 7.2], fov: 34 },
};

function legenda(itens: [string, string][]): HTMLElement {
  return h('ul', { class: 'vitrine-legenda' }, ...itens.map(([nome, cor]) => h('li', {}, h('span', { class: 'ponto', style: `background:${cor}` }), nome)));
}

export async function montarVitrine(figura: HTMLElement, materia: Materia, dica: string): Promise<void> {
  const palco = h('div', { class: 'vitrine-palco' });
  const legendaEl = h('figcaption', { class: 'vitrine-legenda-bloco' });
  figura.append(palco, legendaEl);

  const vitrine = criarVitrine(palco, CAMERA[materia]);
  if (!vitrine) {
    figura.classList.add('sem-3d');
    preencher(legendaEl, h('p', { class: 'nota' }, 'Este navegador não conseguiu mostrar a cena 3D.'));
    return;
  }
  palco.append(h('p', { class: 'vitrine-dica', 'aria-hidden': 'true' }, icone('explorar'), dica));

  if (materia === 'ciencias') {
    const { montar, LEGENDA } = await import('./vitrines/ciencias');
    montar(vitrine);
    palco.append(reticulo());
    preencher(
      legendaEl,
      h('p', { class: 'vitrine-titulo' }, 'Célula animal em corte'),
      legenda(LEGENDA),
      h('p', { class: 'nota' }, 'Modelo didático: fora de escala, cores ilustrativas.'),
    );
  }

  if (materia === 'geografia') {
    const { montar, LEGENDA } = await import('./vitrines/geografia');
    montar(vitrine);
    preencher(
      legendaEl,
      h('p', { class: 'vitrine-titulo' }, 'Bloco-diagrama'),
      h('p', { class: 'vitrine-texto' }, 'Um recorte do terreno: o relevo na superfície, com curvas de nível, e as camadas de rocha nas laterais.'),
      legenda(LEGENDA),
      h('p', { class: 'nota' }, 'Relevo ilustrativo.'),
    );
  }

  if (materia === 'historia') {
    const { montar } = await import('./vitrines/historia');
    const { virar } = montar(vitrine);
    preencher(
      legendaEl,
      h('p', { class: 'etiqueta-acervo' }, 'Acervo · Instrumentos de medir o tempo'),
      h('p', { class: 'vitrine-titulo' }, 'Ampulheta'),
      h(
        'p',
        { class: 'vitrine-texto' },
        'Mede um intervalo de tempo pela areia que escorre de um bulbo para o outro. Aparece em registros europeus desde o século XIV e foi muito usada nos navios para marcar os turnos de vigia.',
      ),
      h('button', { class: 'botao', type: 'button', onclick: virar }, icone('reiniciar'), 'Virar a ampulheta'),
    );
  }

  if (materia === 'matematica') {
    const { montar, SOLIDOS } = await import('./vitrines/matematica');
    const nome = h('p', { class: 'vitrine-titulo' });
    const euler = h('p', { class: 'euler', 'aria-live': 'polite' });
    const botoes = SOLIDOS.map((s, i) =>
      h('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', onclick: () => { parar(); controle.mostrar(i); } }, s.nome.replace(/ \(.*\)/, '')),
    );
    const controle = montar(vitrine, ({ solido, vertices, arestas }) => {
      nome.textContent = `${solido.nome}: ${solido.faces} faces (${solido.formaDaFace})`;
      preencher(
        euler,
        h('span', { class: 'termo' }, h('b', {}, 'V'), ` = ${vertices}`),
        h('span', { class: 'termo' }, h('b', {}, 'A'), ` = ${arestas}`),
        h('span', { class: 'termo' }, h('b', {}, 'F'), ` = ${solido.faces}`),
        h('span', { class: 'conta' }, `V − A + F = ${vertices} − ${arestas} + ${solido.faces} = `, h('strong', {}, String(vertices - arestas + solido.faces))),
      );
      botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(SOLIDOS[i] === solido)));
    });
    // Troca de sólido sozinha até o usuário escolher um.
    const ciclo = window.setInterval(() => controle.mostrar((controle.atual() + 1) % SOLIDOS.length), 5000);
    const parar = (): void => window.clearInterval(ciclo);
    palco.addEventListener('pointerdown', parar);
    palco.append(euler);
    preencher(
      legendaEl,
      h('p', { class: 'etiqueta-figura' }, 'Os cinco poliedros de Platão'),
      nome,
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Escolher poliedro' }, ...botoes),
    );
  }
}

/** Retículo do microscópio: régua graduada e cruz no campo circular. */
function reticulo(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'reticulo');
  svg.setAttribute('aria-hidden', 'true');
  let d = 'M100 6V194M6 100H194';
  for (let i = -9; i <= 9; i++) {
    const x = 100 + i * 9;
    const alto = i % 5 === 0 ? 6 : 3;
    d += `M${x} ${100 - alto}V${100 + alto}`;
  }
  const caminho = document.createElementNS(ns, 'path');
  caminho.setAttribute('d', d);
  svg.append(caminho);
  return svg;
}
