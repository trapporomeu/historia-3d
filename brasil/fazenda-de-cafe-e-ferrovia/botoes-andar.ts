/**
 * Botões de quem anda em primeira pessoa:
 * - no toque, a bolinha de direção (embaixo, à esquerda) e o botão de pular
 *   (embaixo, à direita);
 * - no meio, acima da barra, "Deitar na rede", "Sentar no banco"… quando há um
 *   lugar assim por perto, e "Levantar" quando se está deitado ou sentado
 *   (no teclado, a tecla F faz o mesmo).
 */
import { icone } from './controles';
import type { PrimeiraPessoa } from './primeira-pessoa';

export interface BotoesAndar {
  /** Liga ou desliga (junto com a primeira pessoa). */
  mostrar(sim: boolean): void;
  /** A cada quadro: troca o botão de descanso conforme o que há por perto. */
  quadro(): void;
}

/** Até onde a ponta da bolinha vai, em px, a partir do meio. */
const RAIO = 38;
/** Puxada menor que isso não anda (para o dedo poder descansar). */
const FOLGA = 0.14;

export function criarBotoesAndar(palco: HTMLElement, andar: PrimeiraPessoa): BotoesAndar {
  let ligado = false;
  // Aparecem quando o toque é o jeito principal de mexer (celular, tablet), ou depois do primeiro toque na tela.
  let toque = matchMedia('(pointer: coarse)').matches;

  const base = document.createElement('div');
  base.className = 'bolinha';
  base.setAttribute('aria-hidden', 'true');
  base.hidden = true;
  const ponta = document.createElement('div');
  ponta.className = 'bolinha-ponta';
  base.append(ponta);

  const pular = document.createElement('button');
  pular.type = 'button';
  pular.className = 'pular';
  pular.setAttribute('aria-label', 'Pular');
  pular.title = 'Pular';
  pular.hidden = true;
  pular.append(icone('pular'));
  const descansar = document.createElement('button');
  descansar.type = 'button';
  descansar.className = 'descansar';
  descansar.hidden = true;
  const longo = document.createElement('span');
  longo.className = 'texto-longo';
  const curto = document.createElement('span');
  curto.className = 'texto-curto';
  const tecla = document.createElement('kbd');
  tecla.className = 'tecla';
  tecla.textContent = 'F';
  tecla.setAttribute('aria-hidden', 'true');
  descansar.append(icone('deitar'), longo, curto, tecla);
  palco.append(base, pular, descansar);

  const arrumar = (): void => {
    base.hidden = pular.hidden = !(ligado && toque);
  };
  addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' && !toque) {
        toque = true;
        arrumar();
      }
    },
    { capture: true },
  );

  // ----- Bolinha de direção -----
  let dedo: number | null = null;
  const soltar = (): void => {
    dedo = null;
    ponta.style.transform = '';
    base.classList.remove('puxada');
    andar.mexer(0, 0);
  };
  const puxar = (e: PointerEvent): void => {
    const r = base.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > RAIO) {
      dx *= RAIO / d;
      dy *= RAIO / d;
    }
    ponta.style.transform = `translate(${dx}px, ${dy}px)`;
    // Tira a folga do meio e reparte o resto de 0 a 1.
    const forca = Math.min(1, d / RAIO);
    const k = forca < FOLGA ? 0 : (forca - FOLGA) / (1 - FOLGA) / (forca || 1);
    andar.mexer((dx / RAIO) * k, (-dy / RAIO) * k);
  };
  base.addEventListener('pointerdown', (e) => {
    if (dedo !== null) return;
    e.preventDefault();
    dedo = e.pointerId;
    base.setPointerCapture(e.pointerId);
    base.classList.add('puxada');
    puxar(e);
  });
  base.addEventListener('pointermove', (e) => {
    if (e.pointerId === dedo) puxar(e);
  });
  for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    base.addEventListener(tipo, (e) => {
      if (e.pointerId === dedo) soltar();
    });

  // ----- Pular: na hora do toque (sem esperar o dedo sair) -----
  pular.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    andar.pular();
  });
  pular.addEventListener('click', (e) => {
    // Teclado (Enter ou espaço com o botão em foco).
    if (e.detail === 0) andar.pular();
  });

  // ----- Deitar / sentar / levantar -----
  let mostrado = '';
  const trocar = (): void => {
    if (andar.descansando()) andar.levantar();
    else {
      const p = andar.pertoDeDescanso();
      if (p) andar.descansar(p);
    }
  };
  descansar.addEventListener('click', trocar);
  addEventListener('keydown', (e) => {
    if (!ligado || e.code !== 'KeyF' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target;
    if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    e.preventDefault();
    trocar();
  });

  const quadro = (): void => {
    let rotulo = '';
    let curtoTexto = '';
    let nome = '';
    if (ligado) {
      const d = andar.descansando();
      const p = d ? null : andar.pertoDeDescanso();
      if (d) {
        rotulo = curtoTexto = 'Levantar';
        nome = 'levantar';
      } else if (p) {
        rotulo = p.rotulo;
        curtoTexto = p.descanso.jeito === 'deitar' ? 'Deitar' : 'Sentar';
        nome = p.descanso.jeito;
      }
    }
    const chave = `${rotulo}|${nome}`;
    if (chave === mostrado) return;
    mostrado = chave;
    descansar.hidden = !rotulo;
    if (!rotulo) return;
    longo.textContent = rotulo;
    curto.textContent = curtoTexto;
    descansar.setAttribute('aria-label', rotulo);
    descansar.title = `${rotulo} (tecla F)`;
    descansar.querySelector('.icone')?.replaceWith(icone(nome));
  };

  return {
    mostrar: (sim) => {
      ligado = sim;
      if (!sim && dedo !== null) soltar();
      arrumar();
      quadro();
    },
    quadro,
  };
}
