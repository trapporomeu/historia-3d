/**
 * Barra de linha do tempo para animações GSAP: tocar, pausar, arrastar, mudar a velocidade
 * e pular para etapas marcadas (ex.: prófase, metáfase, anáfase...).
 */
import { h, preencher } from './dom';
import { icone } from './icones';

export interface Etapa {
  /** Rótulo (label) da timeline GSAP. */
  marcador: string;
  nome: string;
}

const VELOCIDADES = [0.5, 1, 2];

export class LinhaDoTempo {
  readonly el: HTMLElement;
  private readonly botaoTocar: HTMLButtonElement;
  private readonly controle: HTMLInputElement;
  private readonly botaoVelocidade: HTMLButtonElement;
  private readonly etapasEl: HTMLElement;
  private velocidade = 1;
  private arrastando = false;

  constructor(readonly tl: gsap.core.Timeline, private readonly etapas: Etapa[] = []) {
    tl.pause();
    this.botaoTocar = h('button', { class: 'botao-icone', type: 'button', onclick: () => this.alternar() });
    this.controle = h('input', {
      type: 'range',
      min: 0,
      max: 1000,
      value: 0,
      class: 'linha-controle',
      'aria-label': 'Posição da animação',
    });
    this.controle.addEventListener('input', () => {
      this.arrastando = true;
      tl.pause();
      tl.progress(Number(this.controle.value) / 1000);
      this.atualizar();
    });
    this.controle.addEventListener('change', () => (this.arrastando = false));
    this.botaoVelocidade = h('button', {
      class: 'botao-texto',
      type: 'button',
      title: 'Velocidade',
      onclick: () => this.trocarVelocidade(),
    });
    this.etapasEl = h('div', { class: 'linha-etapas' });

    this.el = h(
      'div',
      { class: 'linha-do-tempo', role: 'group', 'aria-label': 'Linha do tempo da animação' },
      this.botaoTocar,
      h('div', { class: 'linha-trilho' }, this.controle, this.etapasEl),
      this.botaoVelocidade,
    );

    tl.eventCallback('onUpdate', () => this.atualizar());
    tl.eventCallback('onComplete', () => this.atualizar());
    this.desenharEtapas();
    this.atualizar();
  }

  tocar(): void {
    if (this.tl.progress() >= 1) this.tl.progress(0);
    this.tl.timeScale(this.velocidade).play();
    this.atualizar();
  }

  pausar(): void {
    this.tl.pause();
    this.atualizar();
  }

  alternar(): void {
    if (this.tl.isActive()) this.pausar();
    else this.tocar();
  }

  /** Pula para uma etapa. Com `tocarDaqui`, segue a animação a partir dela. */
  irPara(marcador: string, tocarDaqui = false): void {
    this.tl.pause(marcador);
    if (tocarDaqui) this.tocar();
    this.atualizar();
  }

  private trocarVelocidade(): void {
    this.velocidade = VELOCIDADES[(VELOCIDADES.indexOf(this.velocidade) + 1) % VELOCIDADES.length];
    this.tl.timeScale(this.velocidade);
    this.atualizar();
  }

  private desenharEtapas(): void {
    const duracao = this.tl.duration() || 1;
    preencher(
      this.etapasEl,
      ...this.etapas.map((etapa) => {
        const posicao = (this.tl.labels[etapa.marcador] ?? 0) / duracao;
        const botao = h('button', { class: 'linha-etapa', type: 'button', onclick: () => this.irPara(etapa.marcador) }, etapa.nome);
        botao.style.left = `${posicao * 100}%`;
        // Nas pontas, alinha pela borda para o nome não sair da barra.
        botao.style.transform = posicao < 0.06 ? 'none' : posicao > 0.94 ? 'translateX(-100%)' : 'translateX(-50%)';
        return botao;
      }),
    );
  }

  private atualizar(): void {
    const tocando = this.tl.isActive();
    preencher(this.botaoTocar, icone(tocando ? 'pausa' : 'play'));
    this.botaoTocar.setAttribute('aria-label', tocando ? 'Pausar' : 'Tocar');
    this.botaoVelocidade.textContent = `${String(this.velocidade).replace('.', ',')}×`;
    if (!this.arrastando) this.controle.value = String(Math.round(this.tl.progress() * 1000));
    const agora = this.tl.time();
    let atual: string | null = null;
    for (const etapa of this.etapas) if ((this.tl.labels[etapa.marcador] ?? Infinity) <= agora + 1e-3) atual = etapa.marcador;
    this.etapasEl.querySelectorAll<HTMLElement>('.linha-etapa').forEach((b, i) => {
      b.classList.toggle('atual', this.etapas[i].marcador === atual);
    });
  }
}
