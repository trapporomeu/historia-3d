/**
 * Monta a cena 3D da vitrine da página inicial e devolve o que a legenda mostra.
 * A legenda (texto, botões) é desenhada pela página, em React; aqui fica só o 3D
 * e o que vai por cima dele (retículo do microscópio, painel de Euler).
 * - Ciências: campo circular de microscópio, com retículo e as organelas;
 * - Geografia: bloco-diagrama com as cores do relevo;
 * - História: ampulheta numa vitrine de museu, com botão para virar;
 * - Matemática: os cinco poliedros de Platão e a relação de Euler.
 * Cada cena fica num arquivo separado, carregado só no site da matéria.
 */
import { h, preencher } from './comum/dom';
import { icone } from './comum/icones';
import type { Materia } from './tipos-catalogo';
import { criarVitrine, type OpcoesVitrine } from './vitrine';

const CAMERA: Record<Materia, OpcoesVitrine> = {
  ciencias: { camera: [3.4, 2.3, 4.3], fov: 34 },
  geografia: { camera: [4.6, 3.6, 4.6], fov: 34 },
  historia: { camera: [0, 0.5, 6], fov: 32, exposicao: 1.05 },
  matematica: { camera: [0, 0.6, 7.2], fov: 34 },
};

/** Escolha entre opções (os poliedros de Matemática). */
export interface EscolhaVitrine {
  rotulo: string;
  opcoes: string[];
  atual(): number;
  escolher(i: number): void;
  /** Avisa quando a opção muda (sozinha ou pelo usuário) e o texto que a descreve. */
  aoMudar(f: (i: number, texto: string) => void): void;
}

export interface InfoVitrine {
  titulo: string;
  texto?: string;
  legenda?: [string, string][];
  nota?: string;
  acao?: { rotulo: string; fazer(): void };
  escolha?: EscolhaVitrine;
}

/** Monta a cena no palco. Devolve null quando o navegador não mostra 3D. */
export async function montarVitrine(palco: HTMLElement, materia: Materia, dica: string): Promise<InfoVitrine | null> {
  const vitrine = criarVitrine(palco, CAMERA[materia]);
  if (!vitrine) return null;
  palco.append(h('p', { class: 'vitrine-dica', 'aria-hidden': 'true' }, icone('explorar'), dica));

  if (materia === 'ciencias') {
    const { montar, LEGENDA } = await import('./vitrines/ciencias');
    montar(vitrine);
    palco.append(reticulo());
    return { titulo: 'Célula animal em corte', legenda: LEGENDA, nota: 'Fora de escala, com cores ilustrativas.' };
  }

  if (materia === 'geografia') {
    const { montar, LEGENDA } = await import('./vitrines/geografia');
    montar(vitrine);
    return {
      titulo: 'Bloco-diagrama',
      texto: 'Um pedaço de terreno recortado: o relevo com curvas de nível em cima e as camadas de rocha dos lados.',
      legenda: LEGENDA,
    };
  }

  if (materia === 'historia') {
    const { montar } = await import('./vitrines/historia');
    const { virar } = montar(vitrine);
    return {
      titulo: 'Ampulheta',
      texto: 'Mede o tempo pela areia que passa de um bulbo para o outro. Aparece em registros europeus desde o século XIV, e nos navios marcava os turnos de vigia.',
      acao: { rotulo: 'Virar a ampulheta', fazer: virar },
    };
  }

  const { montar, SOLIDOS } = await import('./vitrines/matematica');
  const euler = h('p', { class: 'euler', 'aria-live': 'polite' });
  const ouvintes = new Set<(i: number, texto: string) => void>();
  let texto = '';
  const controle = montar(vitrine, ({ solido, vertices, arestas }) => {
    texto = `${solido.nome}: ${solido.faces} faces (${solido.formaDaFace})`;
    preencher(
      euler,
      h('span', { class: 'termo' }, h('b', {}, 'V'), ` = ${vertices}`),
      h('span', { class: 'termo' }, h('b', {}, 'A'), ` = ${arestas}`),
      h('span', { class: 'termo' }, h('b', {}, 'F'), ` = ${solido.faces}`),
      h('span', { class: 'conta' }, `V − A + F = ${vertices} − ${arestas} + ${solido.faces} = `, h('strong', {}, String(vertices - arestas + solido.faces))),
    );
    ouvintes.forEach((f) => f(SOLIDOS.indexOf(solido), texto));
  });
  // Troca de sólido sozinha até o usuário escolher um.
  const ciclo = window.setInterval(() => controle.mostrar((controle.atual() + 1) % SOLIDOS.length), 5000);
  const parar = (): void => window.clearInterval(ciclo);
  palco.addEventListener('pointerdown', parar);
  palco.append(euler);
  return {
    titulo: 'Os cinco poliedros de Platão',
    escolha: {
      rotulo: 'Escolher poliedro',
      opcoes: SOLIDOS.map((s) => s.nome.replace(/ \(.*\)/, '')),
      atual: () => controle.atual(),
      escolher: (i) => {
        parar();
        controle.mostrar(i);
      },
      aoMudar: (f) => {
        ouvintes.add(f);
        f(controle.atual(), texto);
      },
    },
  };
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
