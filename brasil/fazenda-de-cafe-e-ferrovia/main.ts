/*
 * CRÉDITOS deste projeto
 * - 3D: Three.js (MIT), camera-controls (MIT). Construções, plantas,
 *   pessoas, bichos, móveis e trem modelados no Blender, por script.
 * - Fonte: Figtree (SIL Open Font License).
 * - Ícones: Puffy Filled, por Icons8 (https://icons8.com).
 * - Textos conferidos em:
 *   - Marcos J. Carrilho, "Fazendas de café oitocentistas no Vale do Paraíba",
 *     Anais do Museu Paulista, v. 14, n. 1, 2006 (e reportagem da Revista
 *     Pesquisa FAPESP sobre o estudo);
 *   - Luiz Cláudio Ribeiro, "A invenção como ofício: as máquinas de preparo e
 *     benefício do café no século XIX", Anais do Museu Paulista, 2006;
 *   - Paulo Cesar Gonçalves, Revista Brasileira de História (2014), e resenha
 *     de Maísa F. da Cunha sobre o colonato, revista História (Unesp, 2020);
 *   - UNESCO, lista indicativa: São Paulo Railway (1867) e o sistema funicular;
 *   - Revista Pesquisa FAPESP: Companhia Paulista de Estradas de Ferro (1868);
 *   - Lei 581/1850 (Eusébio de Queirós) e Lei 3.353/1888 (Lei Áurea).
 * - Por dentro das casas:
 *   - Carrilho (2006): arrumação dos cômodos da casa-grande, inventário da
 *     Fazenda Resgate (Bananal, 1878) e as senzalas em quartos com varanda;
 *   - Revista Pesquisa FAPESP, "Moradas do pretérito": pinturas nas paredes,
 *     papel de parede, pianos e saraus;
 *   - Jornal da USP: arqueologia da senzala da Fazenda do Pinhal (São Carlos),
 *     com fogueiras no chão de terra, cachimbos, contas e moedas de 1827;
 *   - Costa e Bortolucci (IAU/USP): as casas de colono nas fazendas de
 *     Ribeirão Preto (sala, cozinha, quartos, sem forro);
 *   - L. C. Ribeiro, "A invenção como ofício", Anais do Museu Paulista (2006):
 *     engenho de socar café tocado por água, abanador, peneira, sacas de
 *     5 arrobas (von Tschudi) e as máquinas de beneficiar dos anos 1860-80;
 *   - Secretaria de Meio Ambiente de SP e Edmundo Navarro de Andrade: os
 *     eucaliptos plantados pela Companhia Paulista para virar lenha;
 *   - móveis, máquinas, trem e animais: fotos da Wikimedia Commons, entre elas
 *     as de Marc Ferrez e a da locomotiva Baroneza.
 */

/**
 * Fazenda de café e ferrovia. Uma fazenda do século 19 (inventada, juntando o
 * que era comum no Vale do Paraíba e no Oeste Paulista) em duas épocas: até
 * 1888, com trabalho escravo, e depois, com colonos imigrantes. Na frente, a
 * estrada de ferro que levava o café até o porto. Tocar numa parte, no 3D ou na
 * lista, abre a ficha dela. No modo primeira pessoa, anda-se pela fazenda como
 * num jogo e, passando pelas portas, entra-se nas construções (em tamanho real).
 * O estilo (com a fonte) vem pelo <link> do index.html, não por import aqui.
 */
import * as THREE from 'three';
import { abrirAvatar } from './avatar';
import { criarCorpo } from './corpo';
import { RAIO, criarFazenda } from './fazenda';
import { moverGente, prepararGente } from './gente';
import { criarInteriores, type Interior } from './interiores';
import { criarInterioresDoTrabalho } from './interiores-trabalho';
import { avisarFalha, carregarModelos } from './modelos';
import { prepararMoveis } from './moveis';
import { criarPalco } from './palco';
import { criarInventario } from './inventario';
import { criarPrimeiraPessoa } from './primeira-pessoa';
import { criarBotoesAndar } from './botoes-andar';
import { criarRuas } from './ruas';
import { CASA_TEXTO, ENTRADAS, ONDE_TEXTO, PARTES, TIPO_TEXTO, TIPO_TEXTO_DENTRO, parte, type Casa } from './partes';
import { icone } from './controles';
import { movimentoReduzido, mudar, temaEscuro } from './preferencias';
import { dicaQueSome } from './dica';

type Modo = 'escravidao' | 'colonos';
const telaPequena = (): boolean => matchMedia('(max-width: 820px)').matches;
document.querySelectorAll<HTMLElement>('[data-icone]').forEach((el) => el.replaceWith(icone(el.dataset.icone!)));

// Modo capa (?capa): só a maquete, sem interface, para gerar a imagem do índice (capa.png).
const capa = new URLSearchParams(location.search).has('capa');
if (capa) document.documentElement.classList.add('capa');

const palco = criarPalco(document.getElementById('palco')!);
// Construções, plantas, móveis, bichos e pessoas vêm do Blender: a cena começa quando os arquivos chegam.
const [modelos, plantas] = await Promise.all([
  carregarModelos(new URL('./modelos/construcoes.glb', import.meta.url).href),
  carregarModelos(new URL('./modelos/plantas.glb', import.meta.url).href),
  prepararGente(),
  prepararMoveis(),
]).catch((e: unknown) => {
  avisarFalha(document.getElementById('palco')!);
  throw e;
});
const fazenda = criarFazenda(modelos, plantas);
palco.scene.add(fazenda.comum, fazenda.escravidao, fazenda.colonos);
for (const p of fazenda.pecas) palco.peca(p.objeto, p.id, parte(p.id).nome, p.ancora);
// Não deixa a câmera ir para baixo da maquete.
palco.controles.maxPolarAngle = Math.PI * 0.46;
palco.controles.minDistance = 1.5;
palco.controles.maxDistance = 70;

// Por dentro: as três casas em tamanho real, longe da maquete, escondidas até entrar.
const visivel = (o: THREE.Object3D | null): boolean => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
/** Materiais só da peça, para ela acender sozinha (sem acender os móveis iguais). */
function materiaisProprios(objeto: THREE.Object3D): void {
  objeto.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !Array.isArray(m.material) && !m.material.userData.propria) m.material = m.material.clone();
  });
}
const interiores = [...criarInteriores(), ...criarInterioresDoTrabalho(plantas)];
for (const i of interiores) {
  palco.scene.add(i.grupo);
  for (const p of i.pecas) {
    materiaisProprios(p.objeto);
    palco.peca(p.objeto, p.id, parte(p.id).nome, p.ancora);
  }
}
// O corpo de quem anda em primeira pessoa: os braços vão presos na câmera.
const corpo = criarCorpo();
palco.scene.add(corpo.grupo, palco.camera);
palco.camera.add(corpo.bracos);
// O que se pega fica guardado numa fileira embaixo da tela (e, nos três pontinhos, na grade toda).
const inventario = criarInventario(document.getElementById('palco')!, palco.renderer, () => andar.soltarMouse());
const andar = criarPrimeiraPessoa(palco.controles, palco.renderer.domElement, {
  corpo,
  inventario,
  aoSairPelaPorta: () => sairDeDentro(),
  aoEntrarPor: (casa) => entrarEm(casa),
  cena: palco.scene,
  porCima: palco.porCima,
});
// Os braços também vão por cima (e, em corpo.ts, depois do que está na mão: as mãos seguram).
palco.porCima(corpo.bracos, true);
// Ninguém pisa em gente nem em bicho (pulando, dá para subir em bancos, camas, mesas…).
for (const p of [...fazenda.pecas, ...interiores.flatMap((i) => i.pecas)]) {
  const t = parte(p.id).tipo;
  if (t === 'pessoa' || t === 'animal') p.objeto.userData.semPiso = true;
}

// No toque: a bolinha de direção e o pular. Perto de uma rede, cama ou banco: deitar, sentar e levantar.
const botoesAndar = criarBotoesAndar(document.getElementById('palco')!, andar);
let dentro: Interior | null = null;
/** Modo primeira pessoa ligado (andando pela fazenda ou dentro de uma construção). */
let pessoa = false;
const pode = (casa: Casa): boolean => {
  const e = Object.values(ENTRADAS).find((x) => x.casa === casa);
  return !!e && (e.onde === 'ambas' || e.onde === modo);
};
const ruas = criarRuas(fazenda, pode);
ruas.grupo = fazenda.comum;

// Para andar pela fazenda: céu, neblina ao longe e o campo em volta da maquete.
const campo = new THREE.Mesh(
  new THREE.RingGeometry(RAIO - 0.05, 260, 96, 1),
  new THREE.MeshStandardMaterial({ color: '#8a9c58', roughness: 1, flatShading: true }),
);
campo.rotation.x = -Math.PI / 2;
campo.raycast = () => {};
campo.visible = false;
palco.scene.add(campo);
const ceu = new THREE.Color();
function ambienteDeFora(sim: boolean): void {
  campo.visible = sim;
  if (!sim) {
    palco.scene.background = null;
    palco.scene.fog = null;
    return;
  }
  ceu.set(temaEscuro() ? '#1d2a33' : '#cfe2ec');
  palco.scene.background = ceu;
  palco.scene.fog = new THREE.Fog(ceu, 35, 140);
}

// ---------- Estado ----------
let modo: Modo = 'escravidao';
const escondidas = new Set<string>();
const noLugar = (id: string): boolean => parte(id).dentro === dentro?.casa;
const existe = (id: string): boolean => noLugar(id) && (parte(id).onde === 'ambas' || parte(id).onde === modo);

// ---------- Lista de partes ----------
const lista = document.querySelector<HTMLUListElement>('.partes-lista')!;
const linhas = new Map<string, { li: HTMLLIElement; botao: HTMLButtonElement; olho: HTMLButtonElement; selo: HTMLSpanElement }>();
const titulos: { li: HTMLLIElement; casa: Casa | undefined }[] = [];
let blocoAnterior = '';
for (const p of PARTES) {
  // Título de cada bloco da lista: Lugares, Pessoas, Animais (ou, dentro de uma casa, Cômodos e objetos, Pessoas).
  const bloco = `${p.dentro ?? ''}|${p.tipo}`;
  if (bloco !== blocoAnterior) {
    blocoAnterior = bloco;
    const titulo = document.createElement('li');
    titulo.className = 'partes-grupo';
    titulo.textContent = p.dentro ? TIPO_TEXTO_DENTRO[p.tipo] : TIPO_TEXTO[p.tipo];
    lista.append(titulo);
    titulos.push({ li: titulo, casa: p.dentro });
  }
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
  const selo = document.createElement('span');
  selo.className = 'parte-selo';
  botao.append(amostra, nome, selo);
  botao.addEventListener('click', () => {
    palco.selecionar(palco.selecionada() === p.id ? null : p.id);
    if (dentro && palco.selecionada() === p.id) olharPara(p.id);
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
  linhas.set(p.id, { li, botao, olho, selo });
}

// ---------- Ficha ----------
const ficha = document.querySelector<HTMLElement>('.ficha')!;
const fichaOnde = ficha.querySelector<HTMLElement>('.ficha-onde')!;
const fichaNome = ficha.querySelector('h2')!;
const fichaTexto = ficha.querySelector<HTMLElement>('.ficha-texto')!;
const isolar = ficha.querySelector<HTMLButtonElement>('.ficha-isolar')!;
const entrar = ficha.querySelector<HTMLButtonElement>('.ficha-entrar')!;
const entrarTexto = entrar.querySelector<HTMLElement>('.ficha-entrar-texto')!;
const ENTRAR_TEXTO: Record<Casa, string> = {
  'casa-grande': 'Entrar na casa-grande',
  senzala: 'Entrar na senzala',
  colonia: 'Entrar numa casa de colono',
  tulha: 'Entrar na tulha',
  engenho: 'Entrar no engenho',
  estacao: 'Ir para a plataforma',
  trem: 'Subir na locomotiva',
};
entrar.addEventListener('click', () => {
  const e = ENTRADAS[palco.selecionada() ?? ''];
  if (e) entrarEm(e.casa);
});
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
  const e = ENTRADAS[id];
  entrar.hidden = !e || dentro !== null || !pode(e.casa);
  if (e) entrarTexto.textContent = ENTRAR_TEXTO[e.casa];
  isolar.hidden = pessoa;
  fichaOnde.textContent = ONDE_TEXTO[p.onde];
  fichaNome.textContent = p.nome;
  fichaTexto.textContent = p.texto;
  ficha.style.setProperty('--cor-parte', p.cor);
});

// ---------- Troca de época ----------
const trocas = [...document.querySelectorAll<HTMLButtonElement>('.troca [data-modo]')];
function mudarModo(m: Modo): void {
  modo = m;
  fazenda.comum.visible = !dentro;
  fazenda.escravidao.visible = !dentro && m === 'escravidao';
  fazenda.colonos.visible = !dentro && m === 'colonos';
  for (const i of interiores) {
    i.grupo.visible = i === dentro;
    i.escravidao.visible = m === 'escravidao';
    i.colonos.visible = m === 'colonos';
  }
  trocas.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === m)));
  const sel = palco.selecionada();
  if (sel && !existe(sel)) palco.selecionar(null);
  else if (sel) palco.selecionar(sel); // a ficha e o brilho passam para a peça da outra época
  atualizar();
}
trocas.forEach((b) => b.addEventListener('click', () => mudarModo(b.dataset.modo as Modo)));
document.querySelector('.troca')!.addEventListener('keydown', (e) => {
  const k = (e as KeyboardEvent).key;
  if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
  const i = trocas.findIndex((b) => b.dataset.modo === modo);
  const prox = trocas[(i + (k === 'ArrowRight' ? 1 : trocas.length - 1)) % trocas.length];
  prox.focus();
  mudarModo(prox.dataset.modo as Modo);
});

function enquadrar(suave = true): void {
  // De cima e de frente, longe o bastante para caber a maquete inteira.
  const { camera } = palco;
  const emPe = camera.aspect < 0.8;
  const vfov = (camera.fov * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const largura = emPe ? 35 : 40;
  const dist = Math.max(33 / 2 / Math.tan(vfov / 2), largura / 2 / Math.tan(hfov / 2)) * (capa ? 1.2 : 1.05);
  // De frente e um pouco pela direita: a linha do trem fica quase deitada na tela.
  const d = { x: 0.26, y: 0.72, z: 0.64 };
  const n = Math.hypot(d.x, d.y, d.z);
  void palco.controles.setLookAt((dist * d.x) / n, (dist * d.y) / n, (dist * d.z) / n + 2.5, 0, -1, 2.5, suave && !movimentoReduzido());
}

// ---------- Ferramentas ----------
const ferramenta = (acao: string): HTMLButtonElement => document.querySelector(`.ferramenta[data-acao="${acao}"]`)!;
ferramenta('pessoa').addEventListener('click', () => (pessoa ? desligarPessoa() : ligarPessoa()));

// ---------- Entrar e sair das casas ----------
const troca = document.querySelector<HTMLElement>('.troca')!;
const partesTitulo = document.getElementById('partes-titulo')!;
const partesNota = document.querySelector<HTMLElement>('.partes-nota')!;
const dicaMouse = document.querySelector<HTMLElement>('.dica-mouse')!;
const dicaToque = document.querySelector<HTMLElement>('.dica-toque')!;
const fora = { nota: partesNota.textContent!, mouse: dicaMouse.innerHTML, toque: dicaToque.innerHTML };
/** Itens da caixinha de instruções: [o que fazer, como]. */
const itensDica = (xs: [string, string][]): string =>
  xs.map(([o, c]) => `<span class="dica-item"><b>${o}</b> ${c}</span>`).join('');
const DICA_PESSOA_MOUSE = itensDica([
  ['Andar', 'setas ou WASD'],
  ['Olhar', 'clique e mexa o mouse'],
  ['Pular e subir', 'espaço'],
  ['Pegar', 'segure o clique num prato, balaio ou panela (ou F)'],
  ['Pôr ou jogar', 'com algo na mão, segure o clique em outro lugar'],
  ['Trocar o que está na mão', '1 a 8; os três pontinhos (ou I) abrem o inventário'],
  ['Soltar', 'G'],
  ['Deitar ou sentar', 'F perto de cama, esteira, cadeira ou banco'],
  ['Entrar e sair', 'passe por uma porta'],
  ['Soltar o mouse', 'Esc'],
  ['Cuidado', 'o fogo queima'],
]);
const DICA_PESSOA_TOQUE = itensDica([
  ['Andar', 'a bolinha'],
  ['Olhar', 'arraste a tela'],
  ['Pular e subir', 'a seta'],
  ['Pegar', 'segure o dedo numa coisa'],
  ['Pôr ou jogar', 'com algo na mão, segure em outro lugar'],
  ['Trocar o que está na mão', 'toque num espaço da fileira; os três pontinhos abrem o inventário'],
  ['Deitar ou sentar', 'o botão do meio'],
  ['Entrar e sair', 'passe por uma porta'],
  ['Cuidado', 'o fogo queima'],
]);
const mira = document.querySelector<HTMLElement>('.mira')!;
document.addEventListener('pointerlockchange', () => (mira.hidden = !andar.mousePreso()));
const NOTA_DENTRO: Record<Casa, string> = {
  'casa-grande':
    'Em tamanho real. Os cômodos seguem a arrumação comum nas casas-grandes do Vale do Paraíba, e os móveis, o inventário da Fazenda Resgate (Bananal, 1878).',
  senzala:
    'Em tamanho real. Um quarto de senzala do tamanho que os manuais do século 19 recomendavam, com o que a arqueologia achou numa senzala de São Carlos (SP).',
  colonia: 'Em tamanho real. Uma casa de colono como as estudadas nas fazendas de café de Ribeirão Preto (SP).',
  tulha: 'Em tamanho real. Uma tulha como as descritas nos inventários das fazendas do Vale do Paraíba: um depósito assoalhado sobre porão.',
  engenho: 'Em tamanho real. Um engenho de socar café tocado por roda d’água, como os anunciados nos jornais da década de 1870.',
  estacao: 'Em tamanho real. Uma pequena estação inventada, com sala de espera, bilheteria, armazém de cargas e plataforma.',
  trem: 'Em tamanho real. A cabine de uma locomotiva a lenha do fim do século 19, com o trem andando entre os cafezais.',
};
const parede = new THREE.Raycaster();
const direcao = new THREE.Vector3();

/** Lá dentro, o botão de uma peça some quando uma parede está na frente ou ela está longe. */
function tapadoPorParede(ponto: THREE.Vector3): boolean {
  const olho = palco.camera.position;
  const d = olho.distanceTo(ponto);
  // Andando pela fazenda, só os nomes do que está por perto.
  if (!dentro) return pessoa && d > 16;
  if (d > 9) return true;
  parede.set(olho, direcao.subVectors(ponto, olho).normalize());
  parede.far = Math.max(0, d - 0.25);
  return parede.intersectObjects(dentro.paredes, false).length > 0;
}

/** Vira o rosto para a peça (escolhida na lista). */
function olharPara(id: string): void {
  const p = dentro?.pecas.find((x) => x.id === id && visivel(x.objeto));
  if (!p) return;
  const alvo = p.objeto.localToWorld(p.ancora.clone());
  void palco.controles.lookInDirectionOf(alvo.x, alvo.y - 0.5, alvo.z, !movimentoReduzido());
}

/** Mostra os botões e textos de cada situação: maquete, andando pela fazenda ou dentro de uma casa. */
function arrumarTela(): void {
  // A senzala e a casa de colono só existem numa das épocas.
  troca.hidden = dentro?.casa === 'senzala' || dentro?.casa === 'colonia';
  ferramenta('sair').hidden = !dentro;
  ferramenta('pessoa').setAttribute('aria-pressed', String(pessoa));
  botoesAndar.mostrar(pessoa);
  inventario.mostrar(pessoa);
  partesTitulo.textContent = dentro ? CASA_TEXTO[dentro.casa] : 'Partes';
  partesNota.textContent = dentro ? NOTA_DENTRO[dentro.casa] : fora.nota;
  dicaMouse.innerHTML = pessoa ? DICA_PESSOA_MOUSE : fora.mouse;
  dicaToque.innerHTML = pessoa ? DICA_PESSOA_TOQUE : fora.toque;
  palco.bloquearToque(dentro ? dentro.paredes : []);
  palco.ocultarRotuloSe(pessoa ? tapadoPorParede : null);
  ambienteDeFora(pessoa && !dentro);
  mudarModo(modo);
}

/** Liga o modo primeira pessoa: começa no terreiro, de frente para a casa-grande. */
function ligarPessoa(): void {
  if (pessoa) return;
  palco.selecionar(null);
  palco.isolar(null);
  escondidas.clear();
  pessoa = true;
  andar.entrar(ruas);
  arrumarTela();
}

/** Desliga: volta para a maquete vista de cima, de onde estava. */
function desligarPessoa(): void {
  if (!pessoa) return;
  palco.selecionar(null);
  escondidas.clear();
  pessoa = false;
  dentro = null;
  andar.sair();
  arrumarTela();
}

function entrarEm(casa: Casa): void {
  palco.selecionar(null);
  palco.isolar(null);
  escondidas.clear();
  pessoa = true;
  dentro = interiores.find((i) => i.casa === casa)!;
  andar.entrar(dentro);
  arrumarTela();
}

/** Sai da construção para a rua, na frente da porta dela. */
function sairDeDentro(): void {
  if (!dentro) return;
  const casa = dentro.casa;
  palco.selecionar(null);
  escondidas.clear();
  dentro = null;
  andar.entrar(ruas, ruas.saida(casa));
  arrumarTela();
}

ferramenta('sair').addEventListener('click', sairDeDentro);
const chaoDaRua = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
palco.aoTocarVazio((raio) => {
  if (!pessoa || andar.mousePreso()) return;
  if (!dentro) {
    const p = raio.ray.intersectPlane(chaoDaRua, new THREE.Vector3());
    if (p) andar.irPara(p);
    return;
  }
  const hit = raio.intersectObject(dentro.grupo, true).find((h) => visivel(h.object));
  if (hit?.object.userData.chao) andar.irPara(hit.point);
});

const painel = document.querySelector<HTMLElement>('.partes')!;
function abrirLista(sim: boolean): void {
  painel.classList.toggle('aberta', sim);
  ferramenta('partes').setAttribute('aria-expanded', String(sim));
}
ferramenta('partes').addEventListener('click', () => abrirLista(!painel.classList.contains('aberta')));
document.querySelector('.partes-fechar')!.addEventListener('click', () => abrirLista(false));

function atualizar(): void {
  for (const t of titulos) t.li.hidden = t.casa !== dentro?.casa;
  for (const p of PARTES) {
    const l = linhas.get(p.id)!;
    l.li.hidden = !noLugar(p.id);
    const tem = existe(p.id);
    const escondida = escondidas.has(p.id);
    palco.mostrarParte(p.id, !escondida);
    l.li.classList.toggle('ausente', !tem);
    l.li.classList.toggle('escondida', escondida);
    l.botao.disabled = !tem;
    l.olho.disabled = !tem;
    l.selo.textContent = tem ? '' : p.onde === 'escravidao' ? 'Só até 1888' : 'Só depois de 1888';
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
const personagem = botaoIcone('avatar', 'Seu personagem', () => {
  andar.soltarMouse();
  abrirAvatar();
});
document.querySelector('.barra-acoes')!.append(personagem, tema, cheia);
palco.aoMudarTema((t) => {
  const escuro = t === 'escuro';
  tema.replaceChildren(icone(escuro ? 'sol' : 'lua'));
  if (pessoa && !dentro) ambienteDeFora(true);
  const r = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  tema.title = r;
  tema.setAttribute('aria-label', r);
});

addEventListener('keydown', (e) => {
  // Com o mouse preso, o Esc só solta o mouse (o navegador cuida disso).
  if (e.key === 'Escape' && !andar.mousePreso()) {
    palco.selecionar(null);
    abrirLista(false);
  }
});

palco.aoQuadro((dt, t) => {
  // Lá dentro, a visão fica mais aberta (como a dos olhos), para caber o cômodo.
  const { camera } = palco;
  const fov = pessoa ? (camera.aspect < 0.8 ? 72 : 62) : camera.aspect < 0.8 ? 50 : 38;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  andar.quadro(dt);
  botoesAndar.quadro();
  if (dentro) {
    dentro.animar(t, !movimentoReduzido());
    moverGente(dt, !movimentoReduzido());
  } else fazenda.animar(dt, t, !movimentoReduzido() && !capa);
});

mudarModo('escravidao');
enquadrar(false);
// Na capa, enquadra de novo quando a janela ganha o tamanho final.
if (capa) new ResizeObserver(() => enquadrar(false)).observe(document.getElementById('palco')!);

dicaQueSome(document.getElementById('palco')!);

// Só no servidor de desenvolvimento: para conferir a cena pelo console.
if (import.meta.env.DEV) Object.assign(window, { palco, andar, THREE, entrarEm, pecasTeste: Object.fromEntries([...fazenda.pecas, ...interiores.flatMap((i) => i.pecas)].map((p) => [p.id, p.objeto])) });
