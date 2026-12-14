/*
 * CRÉDITOS deste projeto
 * - 3D: Three.js (MIT), camera-controls (MIT).
 * - Fonte: Figtree (SIL Open Font License).
 * - Ícones: Puffy Filled, por Icons8 (https://icons8.com).
 * - Modelos, texturas e dados de terceiros: liste aqui (autor, fonte, licença).
 */

/**
 * PROJETO INDEPENDENTE
 * Esta pasta é um site completo e sozinho: só usa arquivos dela mesma e pacotes
 * do npm (o build recusa importar de fora). Mude o que quiser aqui sem medo de
 * quebrar outro projeto.
 *
 * A tela: palco 3D ocupando tudo, barra fina no topo, lista de partes ao lado
 * (no celular, uma gaveta) e ferramentas flutuando embaixo. Tocar numa parte,
 * no 3D ou na lista, abre a ficha dela. Modelo pronto: célula animal × vegetal.
 *
 * O que está abaixo é um EXEMPLO (três formas): troque pela cena de verdade.
 * O estilo (com a fonte) vem pelo <link> do index.html, não por import aqui.
 */
import * as THREE from 'three';
import { criarPalco } from './palco';
import { PARTES, parte } from './partes';
import { deslizante, grupo, icone, interruptor } from './controles';
import { movimentoReduzido, mudar, temaEscuro } from './preferencias';
import { dicaQueSome } from './dica';

const telaPequena = (): boolean => matchMedia('(max-width: 820px)').matches;
document.querySelectorAll<HTMLElement>('[data-icone]').forEach((el) => el.replaceWith(icone(el.dataset.icone!)));

// Modo capa (?capa): só a peça 3D, sem interface, para gerar a imagem do índice (capa.png).
const capa = new URLSearchParams(location.search).has('capa');
if (capa) document.documentElement.classList.add('capa');

const palco = criarPalco(document.getElementById('palco')!);

// ---------- Cena (exemplo) ----------
const formas = new THREE.Group();
palco.scene.add(formas);
const material = (id: string): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color: parte(id).cor, roughness: 0.45 });
const cubo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material('cubo'));
cubo.position.set(-1.4, 0, 0);
const esfera = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), material('esfera'));
esfera.position.set(0, 0.1, 0.3);
const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 48), material('cone'));
cone.position.set(1.4, 0.15, 0);
formas.add(cubo, esfera, cone);
// Cada peça tem uma chave (id): várias peças com a mesma chave acendem juntas.
for (const [obj, id] of [[cubo, 'cubo'], [esfera, 'esfera'], [cone, 'cone']] as const) palco.peca(obj, id, parte(id).nome);

// ---------- Estado ----------
let nomes = true;
let girando = true;
let velocidade = 0.1;
const escondidas = new Set<string>();

// ---------- Lista de partes ----------
const lista = document.querySelector<HTMLUListElement>('.partes-lista')!;
const linhas = new Map<string, { li: HTMLLIElement; botao: HTMLButtonElement; olho: HTMLButtonElement }>();
for (const p of PARTES) {
  const li = document.createElement('li');
  li.className = 'parte';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'parte-botao';
  botao.setAttribute('aria-pressed', 'false');
  const amostra = document.createElement('span');
  amostra.className = 'parte-cor';
  amostra.style.background = p.cor;
  const nome = document.createElement('span');
  nome.className = 'parte-nome';
  nome.textContent = p.nome;
  botao.append(amostra, nome);
  botao.addEventListener('click', () => {
    palco.selecionar(palco.selecionada() === p.id ? null : p.id);
    if (telaPequena()) abrirLista(false);
  });
  const olho = document.createElement('button');
  olho.type = 'button';
  olho.className = 'parte-olho';
  olho.addEventListener('click', () => {
    if (escondidas.has(p.id)) escondidas.delete(p.id);
    else escondidas.add(p.id);
    atualizar();
  });
  li.append(botao, olho);
  lista.append(li);
  linhas.set(p.id, { li, botao, olho });
}

// ---------- Ficha ----------
const ficha = document.querySelector<HTMLElement>('.ficha')!;
const fichaGrupo = ficha.querySelector<HTMLElement>('.ficha-onde')!;
const fichaNome = ficha.querySelector('h2')!;
const fichaTexto = ficha.querySelector<HTMLElement>('.ficha-texto')!;
const isolar = ficha.querySelector<HTMLButtonElement>('.ficha-isolar')!;
let isolada = false;
ficha.querySelector('.ficha-fechar')!.addEventListener('click', () => palco.selecionar(null));
isolar.addEventListener('click', () => {
  isolada = !isolada;
  palco.isolar(isolada ? palco.selecionada() : null);
  isolar.setAttribute('aria-pressed', String(isolada));
  isolar.textContent = isolada ? 'Mostrar tudo' : 'Ver só esta parte';
});

palco.aoSelecionar((id) => {
  isolada = false;
  isolar.setAttribute('aria-pressed', 'false');
  isolar.textContent = 'Ver só esta parte';
  ficha.hidden = !id;
  for (const [pid, l] of linhas) l.botao.setAttribute('aria-pressed', String(pid === id));
  if (!id) return;
  const p = parte(id);
  if (escondidas.delete(id)) atualizar();
  fichaGrupo.textContent = p.grupo ?? '';
  fichaGrupo.hidden = !p.grupo;
  fichaNome.textContent = p.nome;
  fichaTexto.textContent = p.texto;
  ficha.style.setProperty('--cor-parte', p.cor);
});

// ---------- Controles (opcional; exemplo) ----------
const giro = interruptor('Girar sozinho', girando, (v) => (girando = v));
const vel = deslizante('Velocidade do giro', { min: 0, max: 1, passo: 0.05, valor: velocidade, unidade: 'volta/s', casas: 2 }, (v) => (velocidade = v));
grupo('Movimento', giro, vel);

// ---------- Ferramentas ----------
const ferramenta = (acao: string): HTMLButtonElement => document.querySelector(`.ferramenta[data-acao="${acao}"]`)!;
ferramenta('nomes').addEventListener('click', () => {
  nomes = !nomes;
  atualizar();
});
ferramenta('recomecar').addEventListener('click', () => {
  palco.selecionar(null);
  palco.isolar(null);
  escondidas.clear();
  giro.definir(true);
  vel.definir(0.1);
  formas.rotation.set(0, 0, 0);
  nomes = !telaPequena();
  atualizar();
  palco.enquadrar(formas, !movimentoReduzido());
});

const painel = document.querySelector<HTMLElement>('.partes')!;
function abrirLista(sim: boolean): void {
  painel.classList.toggle('aberta', sim);
  ferramenta('partes').setAttribute('aria-expanded', String(sim));
}
ferramenta('partes').addEventListener('click', () => abrirLista(!painel.classList.contains('aberta')));
document.querySelector('.partes-fechar')!.addEventListener('click', () => abrirLista(false));

function atualizar(): void {
  ferramenta('nomes').setAttribute('aria-pressed', String(nomes));
  palco.mostrarRotulos(nomes);
  for (const p of PARTES) {
    const l = linhas.get(p.id)!;
    const escondida = escondidas.has(p.id);
    palco.mostrarParte(p.id, !escondida);
    l.li.classList.toggle('escondida', escondida);
    const rotulo = escondida ? `Mostrar ${p.nome}` : `Esconder ${p.nome}`;
    l.olho.setAttribute('aria-label', rotulo);
    l.olho.title = rotulo;
    l.olho.replaceChildren(icone(escondida ? 'escondido' : 'visivel'));
  }
}

// ---------- Barra do topo ----------
function botaoIcone(nome: string, rotulo: string, acao: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'botao-icone';
  b.title = rotulo;
  b.setAttribute('aria-label', rotulo);
  b.append(icone(nome));
  b.addEventListener('click', acao);
  return b;
}
const tema = botaoIcone('lua', '', () => mudar({ tema: temaEscuro() ? 'claro' : 'escuro' }));
const cheia = botaoIcone('tela-cheia', 'Tela cheia', () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
});
document.querySelector('.barra-acoes')!.append(tema, cheia);
palco.aoMudarTema((t) => {
  const escuro = t === 'escuro';
  tema.replaceChildren(icone(escuro ? 'sol' : 'lua'));
  const r = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  tema.title = r;
  tema.setAttribute('aria-label', r);
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    palco.selecionar(null);
    abrirLista(false);
  }
});

palco.aoQuadro((dt) => {
  if (girando && !movimentoReduzido() && !capa) formas.rotation.y += dt * velocidade * Math.PI * 2;
});

// No celular começa só com os pontos, para não cobrir a cena.
nomes = !telaPequena();
atualizar();
palco.enquadrar(formas, false, 1.25);

dicaQueSome(document.getElementById('palco')!);
