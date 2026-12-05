/**
 * Quiz com três tipos de pergunta:
 * - clique: o aluno clica na peça certa na cena 3D;
 * - escolha: múltipla escolha;
 * - ordenar: colocar etapas na ordem certa.
 */
import { embaralhar, h, preencher } from './dom';
import { icone } from './icones';
import type { Pecas } from './pecas';
import type { Pergunta } from './tipos';

export class Quiz {
  readonly el = h('div', { class: 'quiz' });
  private indice = 0;
  private acertos = 0;
  private respondida = false;
  private errouAntes = false;
  private cancelarClique: (() => void) | null = null;
  private ordem: number[] = [];

  constructor(
    private readonly perguntas: Pergunta[],
    private readonly pecas: Pecas,
    private readonly nomeDaPeca: (id: string) => string,
  ) {}

  iniciar(): void {
    this.indice = 0;
    this.acertos = 0;
    this.mostrar();
  }

  parar(): void {
    this.cancelarClique?.();
    this.cancelarClique = null;
  }

  private get pergunta(): Pergunta {
    return this.perguntas[this.indice];
  }

  private mostrar(): void {
    this.parar();
    this.respondida = false;
    this.errouAntes = false;
    if (this.indice >= this.perguntas.length) return this.mostrarResultado();
    const p = this.pergunta;
    const corpo = h('div', { class: 'quiz-corpo' });
    const retorno = h('p', { class: 'quiz-retorno', role: 'status', 'aria-live': 'polite' });
    const proxima = h(
      'button',
      { class: 'botao principal', type: 'button', hidden: true, onclick: () => this.avancar() },
      this.indice === this.perguntas.length - 1 ? 'Ver resultado' : 'Próxima pergunta',
      icone('avancar'),
    );

    const concluir = (acertou: boolean, mensagem: string): void => {
      if (this.respondida) return;
      this.respondida = true;
      if (acertou && !this.errouAntes) this.acertos++;
      retorno.className = `quiz-retorno ${acertou ? 'certo' : 'errado'}`;
      preencher(retorno, h('strong', {}, acertou ? 'Isso mesmo! ' : 'Quase. '), [mensagem, p.explicacao].filter(Boolean).join(' '));
      proxima.hidden = false;
      proxima.focus();
    };

    if (p.tipo === 'clique') {
      this.pecas.selecionar(null);
      preencher(corpo, h('p', { class: 'quiz-dica' }, icone('explorar'), 'Clique na peça certa na cena 3D.'));
      this.cancelarClique = this.pecas.aoSelecionar((id) => {
        if (!id || this.respondida) return;
        if (id === p.resposta) {
          concluir(true, `Você achou: ${this.nomeDaPeca(id)}.`);
        } else {
          this.errouAntes = true;
          retorno.className = 'quiz-retorno errado';
          preencher(retorno, `Isso é ${this.nomeDaPeca(id)}. Tente de novo.`);
        }
      });
    } else if (p.tipo === 'escolha') {
      const botoes = p.alternativas.map((texto, i) =>
        h('button', {
          class: 'quiz-alternativa',
          type: 'button',
          onclick: () => {
            if (this.respondida) return;
            botoes.forEach((b, j) => {
              b.disabled = true;
              if (j === p.correta) b.classList.add('certo');
            });
            if (i !== p.correta) {
              botoes[i].classList.add('errado');
              concluir(false, `A resposta certa é: ${p.alternativas[p.correta]}.`);
            } else {
              concluir(true, '');
            }
          },
        }, h('span', { class: 'quiz-letra' }, String.fromCharCode(65 + i)), texto),
      );
      preencher(corpo, h('div', { class: 'quiz-alternativas' }, ...botoes));
    } else {
      this.ordem = embaralhar(p.itens.map((_, i) => i));
      // Evita começar já na ordem certa.
      if (this.ordem.every((v, i) => v === i) && this.ordem.length > 1) this.ordem.reverse();
      const lista = h('ol', { class: 'quiz-ordenar' });
      const desenhar = (): void => {
        preencher(
          lista,
          ...this.ordem.map((item, pos) =>
            h('li', { class: 'quiz-item' },
              h('span', { class: 'quiz-item-texto' }, p.itens[item]),
              h('button', { class: 'botao-icone pequeno', type: 'button', 'aria-label': `Subir "${p.itens[item]}"`, disabled: pos === 0 || this.respondida, onclick: () => mover(pos, -1) }, icone('subir')),
              h('button', { class: 'botao-icone pequeno', type: 'button', 'aria-label': `Descer "${p.itens[item]}"`, disabled: pos === this.ordem.length - 1 || this.respondida, onclick: () => mover(pos, 1) }, icone('descer')),
            ),
          ),
        );
      };
      const mover = (pos: number, direcao: number): void => {
        const alvo = pos + direcao;
        [this.ordem[pos], this.ordem[alvo]] = [this.ordem[alvo], this.ordem[pos]];
        desenhar();
        (lista.children[alvo]?.querySelector(`button:nth-of-type(${direcao < 0 ? 1 : 2})`) as HTMLButtonElement | null)?.focus();
      };
      const conferir = h('button', {
        class: 'botao principal',
        type: 'button',
        onclick: () => {
          const certos = this.ordem.map((v, i) => v === i);
          if (certos.every(Boolean)) {
            conferir.hidden = true;
            concluir(true, 'A ordem está correta.');
            desenhar();
            [...lista.children].forEach((li) => li.classList.add('certo'));
          } else {
            this.errouAntes = true;
            [...lista.children].forEach((li, i) => li.classList.toggle('errado', !certos[i]));
            retorno.className = 'quiz-retorno errado';
            preencher(retorno, `${certos.filter(Boolean).length} de ${certos.length} no lugar certo. Ajuste e confira de novo.`);
          }
        },
      }, icone('certo'), 'Conferir ordem');
      desenhar();
      preencher(corpo, lista, conferir);
    }

    preencher(
      this.el,
      h('div', { class: 'quiz-progresso' },
        h('span', {}, `Pergunta ${this.indice + 1} de ${this.perguntas.length}`),
        h('span', { class: 'quiz-barra' }, h('span', { style: `width:${(this.indice / this.perguntas.length) * 100}%` })),
      ),
      h('h3', { class: 'quiz-enunciado' }, p.enunciado),
      corpo,
      retorno,
      proxima,
    );
  }

  private avancar(): void {
    this.indice++;
    this.mostrar();
  }

  private mostrarResultado(): void {
    const total = this.perguntas.length;
    const fracao = this.acertos / total;
    const frase =
      fracao === 1 ? 'Gabaritou!' : fracao >= 0.7 ? 'Muito bem!' : fracao >= 0.4 ? 'Bom começo. Vale explorar mais um pouco.' : 'Explore a cena de novo e tente outra vez.';
    preencher(
      this.el,
      h('div', { class: 'quiz-resultado' },
        icone('trofeu', 'grande'),
        h('p', { class: 'quiz-placar' }, h('strong', {}, String(this.acertos)), ` de ${total}`),
        h('p', {}, frase),
        h('p', { class: 'nota' }, 'Só conta como acerto a resposta certa na primeira tentativa.'),
        h('button', { class: 'botao principal', type: 'button', onclick: () => this.iniciar() }, icone('reiniciar'), 'Refazer o quiz'),
      ),
    );
  }
}
