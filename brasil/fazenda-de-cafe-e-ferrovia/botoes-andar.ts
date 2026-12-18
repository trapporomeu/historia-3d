/**
 * Botões de quem anda em primeira pessoa:
 * - no celular e no tablet sem teclado, como num joguinho, a bolinha de direção
 *   (embaixo, à esquerda) e o botão de pular (embaixo, à direita);
 * - no meio, acima da barra, o que dá para fazer ali: "Pegar a panela" olhando
 *   para uma coisa solta, "Soltar a panela" com ela na mão (a tecla G também), "Deitar na rede" ou
 *   "Sentar no banco" perto de um lugar assim, e "Levantar" deitado ou sentado
 *   (no teclado, a tecla F faz o mesmo), e "Descer ao porão" ou "Subir" perto
 *   de uma escada para outro andar.
 */
import { icone } from './controles';
import { aoMudarToque, usaToque } from './dica';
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
const CHAVE_TECLADO = 'tem-teclado';

export function criarBotoesAndar(palco: HTMLElement, andar: PrimeiraPessoa): BotoesAndar {
  let ligado = false;
  // A bolinha e o pular são para quem usa toque (dica.ts decide, o mesmo que escolhe o texto da dica)…
  // …sem teclado. O navegador não conta se há um teclado ligado: a primeira tecla
  // apertada fora de um campo de texto mostra que há (e vale até fechar a aba).
  let teclado = false;
  try {
    teclado = sessionStorage.getItem(CHAVE_TECLADO) === '1';
  } catch {
    // Sem sessionStorage (modo privado em alguns navegadores): começa sem teclado.
  }
  document.documentElement.classList.toggle('com-teclado', teclado);

  // Os botões começam escondidos, e a imagem de um ícone só carrega quando ele aparece:
  // carrega já, para o botão não surgir vazio enquanto ela chega.
  for (const nome of ['pular', 'deitar', 'sentar', 'levantar', 'pegar', 'soltar', 'descer', 'subir']) {
    const url = /url\("(.+)"\)/.exec(icone(nome).style.getPropertyValue('--icone'))?.[1];
    if (url) new Image().src = url;
  }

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
    base.hidden = pular.hidden = !(ligado && usaToque() && !teclado);
  };
  aoMudarToque(() => arrumar());
  addEventListener(
    'keydown',
    (e) => {
      if (teclado || !e.isTrusted || e.key === 'Unidentified' || e.key === 'Process') return;
      // O teclado da tela só digita em campos de texto: tecla fora deles é de um teclado de verdade.
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      teclado = true;
      try {
        sessionStorage.setItem(CHAVE_TECLADO, '1');
      } catch {
        // Sem sessionStorage: vale só nesta página.
      }
      document.documentElement.classList.add('com-teclado');
      if (dedo !== null) soltar();
      arrumar();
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
  /** O botão do meio (e a tecla F): levantar, pegar o que se olha, usar a escada, soltar o que está na mão, ou deitar e sentar. */
  const trocar = (): void => {
    if (andar.animando()) return;
    if (andar.descansando()) andar.levantar();
    else {
      const c = andar.coisaNaMira();
      const e = andar.pertoDePassagem();
      const p = andar.pertoDeDescanso();
      if (c) andar.pegar(c);
      else if (e) andar.passar(e);
      else if (andar.segurando()) andar.soltar();
      else if (p) andar.descansar(p);
    }
  };
  descansar.addEventListener('click', trocar);
  addEventListener('keydown', (e) => {
    if (!ligado || (e.code !== 'KeyF' && e.code !== 'KeyG') || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target;
    if (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    e.preventDefault();
    // G sempre solta, mesmo olhando para outra coisa que dá para pegar.
    if (e.code === 'KeyF') trocar();
    else if (!andar.animando() && andar.segurando()) andar.soltar();
  });

  const quadro = (): void => {
    let rotulo = '';
    let curtoTexto = '';
    let nome = '';
    if (ligado && !andar.animando()) {
      const s = andar.segurando();
      const d = andar.descansando();
      const c = d ? null : andar.coisaNaMira();
      const e = d || c ? null : andar.pertoDePassagem();
      const p = s || d || c || e ? null : andar.pertoDeDescanso();
      if (d) {
        rotulo = curtoTexto = 'Levantar';
        nome = 'levantar';
      } else if (c) {
        rotulo = `Pegar ${c.nome}`;
        curtoTexto = 'Pegar';
        nome = 'pegar';
      } else if (e) {
        rotulo = e.rotulo;
        curtoTexto = e.sentido === 'descer' ? 'Descer' : 'Subir';
        nome = e.sentido;
      } else if (s) {
        rotulo = `Soltar ${s.nome}`;
        curtoTexto = 'Soltar';
        nome = 'soltar';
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
