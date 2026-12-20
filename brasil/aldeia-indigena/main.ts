/*
 * CRÉDITOS deste projeto
 * - 3D: Three.js (MIT), camera-controls (MIT). Casas, plantas,
 *   pessoas, bichos e objetos modelados no Blender, por script.
 * - Fonte: Figtree (SIL Open Font License).
 * - Ícones: Puffy Filled, por Icons8 (https://icons8.com).
 * - Textos: conferidos em Povos Indígenas no Brasil (Instituto Socioambiental)
 *   e em estudos sobre a arquitetura do Alto Xingu e a casa coletiva yanomami.
 * - Casa yanomami por dentro (casa-yanomami.ts), conferida em:
 *   https://en.wikipedia.org/wiki/Shabono
 *   https://portalamazonia.com/cultura/conheca-os-xaponos-moradias-comunais-dos-indigenas-yanomami
 *   https://documentacao.socioambiental.org/noticias/anexo_noticia/47934_20181114_150139.PDF
 *   https://www.teses.usp.br/teses/disponiveis/8/8134/tde-09032021-171034/
 * - Casa do Alto Xingu por dentro (casa-xinguana.ts), conferida em:
 *   https://pib.socioambiental.org/pt/Povo:Kuikuro
 *   https://pib.socioambiental.org/pt/Povo:Wauja
 *   https://pt.wikipedia.org/wiki/Arquitetura_ind%C3%ADgena_do_Brasil
 *   https://econtents.sbu.unicamp.br/inpec/index.php/tematicas/article/download/11477/6687/20199
 *   https://periodicos.unemat.br/index.php/zeiki/article/download/4453/pdf/17398
 *   http://etnolinguistica.wdfiles.com/local--files/biblio:sa-1979-habitacao/Sa&Correa_1979_Habitacao_indigena_no_Alto_Xingu.pdf
 * - Objetos (panelas de até 1,15 m de boca, pá de beiju, bancos, cestos), conferidos em:
 *   https://repositorio.ufu.br/bitstream/123456789/35829/1/Cer%c3%a2micaWaujaArte.pdf
 *   https://arquivocentral.unb.br/images/Artigos/exposicoes/2023-berta_ribeiro/documentos/inventario_objetos_coletados_berta.pdf
 *   e em fotos da Wikimedia Commons.
 */

/**
 * Aldeia indígena. Duas aldeias, de dois povos diferentes, para mostrar que não
 * existe "a" aldeia indígena: no Alto Xingu, casas ovais em roda em volta da
 * praça; entre os Yanomami, uma só casa em anel aberta para o pátio. Tocar numa
 * parte, no 3D ou na lista, abre a ficha dela. No modo primeira pessoa, anda-se
 * pela aldeia como num jogo, vestido com o personagem escolhido no topo; no
 * Alto Xingu, pisar na porta de uma casa leva para dentro dela, em tamanho real;
 * entre os Yanomami, pisar na passagem do lado do rio leva para dentro do yano.
 * O estilo (com a fonte) vem pelo <link> do index.html, não por import aqui.
 */
import * as THREE from 'three';
import { RAIO, criarAldeias } from './aldeia';
import { criarAndares, lerPorta } from './andar';
import { criarCasaXinguana, type Interior, type Porta } from './casa-xinguana';
import { criarCasaYanomami } from './casa-yanomami';
import { abrirAvatar } from './avatar';
import { criarCorpo } from './corpo';
import { avisarFalha, carregarModelos } from './modelos';
import { prepararMoveis } from './moveis';
import { escolher, plantar, type Pe } from './plantar';
import { criarPalco } from './palco';
import { criarInventario } from './inventario';
import { prepararGente } from './pessoa';
import { criarPrimeiraPessoa } from './primeira-pessoa';
import { criarBotoesAndar } from './botoes-andar';
import { ONDE_TEXTO, PARTES, TIPO_TEXTO, parte } from './partes';
import { icone } from './controles';
import { movimentoReduzido, mudar, temaEscuro } from './preferencias';
import { dicaQueSome } from './dica';

type Modo = 'xingu' | 'yanomami';
const telaPequena = (): boolean => matchMedia('(max-width: 820px)').matches;
document.querySelectorAll<HTMLElement>('[data-icone]').forEach((el) => el.replaceWith(icone(el.dataset.icone!)));

// Modo capa (?capa): só a maquete, sem interface, para gerar a imagem do índice (capa.png).
const capa = new URLSearchParams(location.search).has('capa');
if (capa) document.documentElement.classList.add('capa');

const palco = criarPalco(document.getElementById('palco')!);
// Casas, plantas, objetos, bichos e pessoas vêm do Blender: a cena começa quando os arquivos chegam.
const [modelos, plantas] = await Promise.all([
  carregarModelos(new URL('./modelos/casas.glb', import.meta.url).href),
  carregarModelos(new URL('./modelos/plantas.glb', import.meta.url).href),
  prepararGente(),
  prepararMoveis(),
]).catch((e: unknown) => {
  avisarFalha(document.getElementById('palco')!);
  throw e;
});
const aldeias = criarAldeias(modelos, plantas);
palco.scene.add(aldeias.comum, aldeias.xingu, aldeias.yanomami);
for (const p of aldeias.pecas) palco.peca(p.objeto, p.id, parte(p.id).nome, p.ancora);
// Não deixa a câmera ir para baixo da maquete.
palco.controles.maxPolarAngle = Math.PI * 0.46;
palco.controles.minDistance = 1.5;
palco.controles.maxDistance = 70;

// ---------- Primeira pessoa ----------
// O corpo de quem anda: os braços vão presos na câmera.
const corpo = criarCorpo();
palco.scene.add(corpo.grupo, palco.camera);
palco.camera.add(corpo.bracos);
// As casas do Alto Xingu têm um interior em tamanho real, longe da maquete: entra-se pela
// porta da frente ou dos fundos de qualquer casa da roda (são parecidas por dentro).
// O yano também tem o seu, onde se entra pela passagem do lado do rio.
const casaXingu = criarCasaXinguana(modelos);
const casaYano = criarCasaYanomami(plantas);
for (const c of [casaXingu, casaYano]) {
  c.grupo.visible = false;
  palco.scene.add(c.grupo);
  for (const p of c.pecas) palco.peca(p.objeto, p.id, parte(p.id).nome, p.ancora);
}
// O que se pega fica guardado numa fileira embaixo da tela (e, nos três pontinhos, na grade toda).
const inventario = criarInventario(document.getElementById('palco')!, palco.renderer, () => andar.soltarMouse());
const andar = criarPrimeiraPessoa(palco.controles, palco.renderer.domElement, {
  corpo,
  inventario,
  aoSairPelaPorta: () => sairDeDentro(dentro?.portaDaSaida() ?? 'frente'),
  aoEntrarPor: (valor) => entrarEm(valor),
  cena: palco.scene,
  porCima: palco.porCima,
});
// Os braços também vão por cima (e, em corpo.ts, depois do que está na mão: as mãos seguram).
palco.porCima(corpo.bracos, true);
// Ninguém pisa em gente nem em bicho (pulando, dá para subir em bancos, camas, mesas…).
for (const p of [...aldeias.pecas, ...casaXingu.pecas, ...casaYano.pecas]) {
  const t = parte(p.id).tipo;
  if (t === 'pessoa' || t === 'animal') p.objeto.userData.semPiso = true;
}

// No toque: a bolinha de direção e o pular. Perto de uma rede, cama ou banco: deitar, sentar e levantar.
const botoesAndar = criarBotoesAndar(document.getElementById('palco')!, andar);
const andares = criarAndares(aldeias);
andares.xingu.grupo = aldeias.xingu;
andares.yanomami.grupo = aldeias.yanomami;
let pessoa = false;
/** A casa em tamanho real onde se está (null: andando pela aldeia ou vendo a maquete). */
let dentro: Interior | null = null;
let casaAtual = 0;
let portaAtual: Porta = 'frente';
// Dentro da casa, a luz do dia chega fraca (só pelas portas e pela palha).
const luzes: { luz: THREE.Light; base: number }[] = [];
palco.scene.traverse((o) => {
  if (o instanceof THREE.DirectionalLight || o instanceof THREE.HemisphereLight) luzes.push({ luz: o, base: o.intensity });
});

// Para andar pela aldeia: céu, neblina ao longe, o campo e uma mata em volta da maquete.
const arredores = new THREE.Group();
const campo = new THREE.Mesh(
  new THREE.RingGeometry(RAIO - 0.05, 260, 96, 1),
  new THREE.MeshStandardMaterial({ color: '#7f9a56', roughness: 1, flatShading: true }),
);
campo.rotation.x = -Math.PI / 2;
arredores.add(campo);
{
  // Mata fechada além da borda (a aldeia fica numa clareira): as árvores de perto
  // são as do Blender; as de longe, só tronco e copa, que bastam.
  let a = 7;
  const r = (): number => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
  const n = 520;
  const perto: Pe[] = [];
  const longe: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const ang = r() * Math.PI * 2;
    const d = RAIO + 1.5 + Math.sqrt(r()) * 34;
    const x = Math.cos(ang) * d;
    const z = Math.sin(ang) * d;
    if (d < RAIO + 12) perto.push({ x, z, forma: escolher(r, [['arvore-da-mata', 5], ['castanheira', 3], ['samauma', 2], ['acai', 1]]), tam: 1 + r() * 0.5 });
    else longe.push(new THREE.Vector2(x, z));
  }
  arredores.add(plantar(plantas, perto, r));
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.22, 1, 5), new THREE.MeshStandardMaterial({ color: '#6f4a2d', flatShading: true }), longe.length);
  const copas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }), longe.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const verde = new THREE.Color('#33703f');
  longe.forEach(({ x, y: z }, i) => {
    const alt = 3 + r() * 4;
    const larg = 1.3 + r() * 1.3;
    m.compose(new THREE.Vector3(x, alt / 2, z), q.identity(), new THREE.Vector3(1.4, alt, 1.4));
    troncos.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, alt + larg * 0.4, z), q.setFromEuler(new THREE.Euler(r(), r() * 3, r())), new THREE.Vector3(larg, larg * 1.1, larg));
    copas.setMatrixAt(i, m);
    copas.setColorAt(i, verde.clone().offsetHSL((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.12));
  });
  arredores.add(troncos, copas);
}
arredores.traverse((o) => (o.raycast = () => {}));
arredores.visible = false;
palco.scene.add(arredores);
const ceu = new THREE.Color();
/** Céu, neblina e luz de cada situação: maquete, andando pela aldeia ou dentro da casa. */
function ambiente(): void {
  arredores.visible = pessoa && !dentro;
  casaXingu.grupo.visible = dentro === casaXingu;
  casaYano.grupo.visible = dentro === casaYano;
  // A casa do Xingu é fechada (escura); o yano tem o pátio aberto para o céu.
  for (const l of luzes) l.luz.intensity = l.base * (dentro === casaXingu ? 0.3 : dentro ? 0.8 : 1);
  if (!pessoa) {
    palco.scene.background = null;
    palco.scene.fog = null;
    return;
  }
  ceu.set(temaEscuro() ? '#1d2a33' : '#cfe2ec');
  palco.scene.background = ceu;
  palco.scene.fog = dentro ? null : new THREE.Fog(ceu, 30, 120);
}

// ---------- Estado ----------
let modo: Modo = 'xingu';
let corte = true;
const escondidas = new Set<string>();
/** A parte está no lugar onde se está (maquete ou dentro da casa)? */
const noLugar = (id: string): boolean => (parte(id).dentro ?? null) === (dentro?.qual ?? null);
const existe = (id: string): boolean => noLugar(id) && (parte(id).onde === 'ambas' || parte(id).onde === modo);

// ---------- Lista de partes ----------
const lista = document.querySelector<HTMLUListElement>('.partes-lista')!;
const linhas = new Map<string, { li: HTMLLIElement; botao: HTMLButtonElement; olho: HTMLButtonElement; selo: HTMLSpanElement }>();
const titulos: { li: HTMLLIElement; dentro: string | null }[] = [];
let tipoAnterior = '';
for (const p of PARTES) {
  // Título de cada bloco da lista: Lugares, Pessoas, Animais (os de dentro da casa têm os seus).
  if (`${p.dentro}${p.tipo}` !== tipoAnterior) {
    tipoAnterior = `${p.dentro}${p.tipo}`;
    const titulo = document.createElement('li');
    titulo.className = 'partes-grupo';
    titulo.textContent = TIPO_TEXTO[p.tipo];
    lista.append(titulo);
    titulos.push({ li: titulo, dentro: p.dentro ?? null });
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
  fichaOnde.textContent = p.dentro ? CASA_TEXTO[p.dentro] : ONDE_TEXTO[p.onde];
  fichaNome.textContent = p.nome;
  fichaTexto.textContent = p.texto;
  ficha.style.setProperty('--cor-parte', p.cor);
});

// ---------- Troca de aldeia ----------
const trocas = [...document.querySelectorAll<HTMLButtonElement>('.troca [data-modo]')];
function mudarModo(m: Modo): void {
  modo = m;
  aldeias.xingu.visible = m === 'xingu';
  aldeias.yanomami.visible = m === 'yanomami';
  aldeias.trocarRoca(m);
  trocas.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === m)));
  // Andando, trocar de aldeia leva para o começo da outra.
  if (pessoa && !dentro && andar.ativo() !== andares[m]) andar.entrar(andares[m]);
  const sel = palco.selecionada();
  if (sel && !existe(sel)) palco.selecionar(null);
  else if (sel) palco.selecionar(sel); // a ficha e o brilho passam para a peça da outra aldeia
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
  const largura = emPe ? 41 : 40;
  const dist = Math.max(26 / 2 / Math.tan(vfov / 2), largura / 2 / Math.tan(hfov / 2)) * (capa ? 1.24 : 1.05);
  const d = { x: 0.42, y: 0.68, z: 0.6 };
  const n = Math.hypot(d.x, d.y, d.z);
  void palco.controles.setLookAt((dist * d.x) / n, (dist * d.y) / n, (dist * d.z) / n, 0, -1, 0, suave && !movimentoReduzido());
}

// ---------- Ferramentas ----------
const ferramenta = (acao: string): HTMLButtonElement => document.querySelector(`.ferramenta[data-acao="${acao}"]`)!;
ferramenta('corte').addEventListener('click', () => {
  corte = !corte;
  atualizar();
});
ferramenta('pessoa').addEventListener('click', () => (pessoa ? desligarPessoa() : ligarPessoa()));

// ---------- Ligar e desligar a primeira pessoa ----------
const dicaMouse = document.querySelector<HTMLElement>('.dica-mouse')!;
const dicaToque = document.querySelector<HTMLElement>('.dica-toque')!;
const fora = { mouse: dicaMouse.innerHTML, toque: dicaToque.innerHTML };
/** Itens da caixinha de instruções: [o que fazer, como]. */
const itensDica = (xs: [string, string][]): string =>
  xs.map(([o, c]) => `<span class="dica-item"><b>${o}</b> ${c}</span>`).join('');
const DICA_PESSOA_MOUSE = itensDica([
  ['Andar', 'setas ou WASD'],
  ['Olhar', 'clique e mexa o mouse'],
  ['Pular e subir', 'espaço'],
  ['Pegar', 'segure o clique numa panela, banco ou cesto (ou F)'],
  ['Pôr ou jogar', 'com algo na mão, segure o clique em outro lugar'],
  ['Trocar o que está na mão', '1 a 8; os três pontinhos (ou I) abrem o inventário'],
  ['Soltar', 'G'],
  ['Deitar ou sentar', 'F perto de rede, esteira ou banco'],
  ['Entrar', 'pela porta no Xingu; no yano, pela passagem do lado do rio'],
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
  ['Entrar', 'pela porta no Xingu; no yano, pela passagem do lado do rio'],
  ['Cuidado', 'o fogo queima'],
]);
const partesTitulo = document.getElementById('partes-titulo')!;
const partesNota = document.querySelector<HTMLElement>('.partes-nota')!;
const foraNota = partesNota.textContent!;
const CASA_TEXTO = { xingu: 'Casa do Alto Xingu', yanomami: 'Casa yanomami' };
const NOTA_DENTRO = {
  xingu: 'Em tamanho real. Uma casa grande do Alto Xingu passa de 20 m de comprimento; cada povo arruma a sua do seu jeito, e esta é um exemplo.',
  yanomami: 'Em tamanho real: 40 m de uma beirada à outra. Há yanos bem menores e bem maiores; cada comunidade faz o seu, e este é um exemplo.',
};
const mira = document.querySelector<HTMLElement>('.mira')!;
document.addEventListener('pointerlockchange', () => (mira.hidden = !andar.mousePreso()));

/** Lá dentro, o nome de uma peça some quando está longe ou com o sapé na frente. */
const parede = new THREE.Raycaster();
const direcao = new THREE.Vector3();
function tapado(ponto: THREE.Vector3): boolean {
  const olho = palco.camera.position;
  const d = olho.distanceTo(ponto);
  if (!dentro) return d > 16;
  if (d > 12) return true;
  parede.set(olho, direcao.subVectors(ponto, olho).normalize());
  parede.far = Math.max(0, d - 0.25);
  return parede.intersectObjects(dentro.paredes, false).length > 0;
}

/** Vira o rosto para a peça (escolhida na lista). */
function olharPara(id: string): void {
  const p = dentro?.pecas.find((x) => x.id === id);
  if (!p) return;
  const alvo = p.objeto.localToWorld(p.ancora.clone());
  void palco.controles.lookInDirectionOf(alvo.x, alvo.y - 0.5, alvo.z, !movimentoReduzido());
}

function arrumarTela(): void {
  ferramenta('sair').hidden = !dentro;
  document.querySelector<HTMLElement>('.troca')!.hidden = !!dentro;
  partesTitulo.textContent = dentro ? CASA_TEXTO[dentro.qual] : 'Partes';
  partesNota.textContent = dentro ? NOTA_DENTRO[dentro.qual] : foraNota;
  palco.bloquearToque(dentro ? dentro.paredes : []);
  ferramenta('pessoa').setAttribute('aria-pressed', String(pessoa));
  botoesAndar.mostrar(pessoa);
  inventario.mostrar(pessoa);
  isolar.hidden = pessoa;
  dicaMouse.innerHTML = pessoa ? DICA_PESSOA_MOUSE : fora.mouse;
  dicaToque.innerHTML = pessoa ? DICA_PESSOA_TOQUE : fora.toque;
  // Andando, só os nomes do que está por perto (e, na casa, do que não tem palha na frente).
  palco.ocultarRotuloSe(pessoa ? tapado : null);
  ambiente();
  atualizar();
}

/** Liga o modo primeira pessoa: começa na praça da aldeia que está na tela. */
function ligarPessoa(): void {
  if (pessoa) return;
  palco.selecionar(null);
  palco.isolar(null);
  escondidas.clear();
  pessoa = true;
  andar.entrar(andares[modo]);
  arrumarTela();
}

/** Desliga: volta para a maquete vista de cima, de onde estava. */
function desligarPessoa(): void {
  if (!pessoa) return;
  palco.selecionar(null);
  pessoa = false;
  dentro = null;
  andar.sair();
  arrumarTela();
}

/** Pisou na porta de uma casa do Xingu ("3:frente") ou na passagem do yano ("yano"): entra, logo depois da porta. */
function entrarEm(valor: string): void {
  palco.selecionar(null);
  palco.isolar(null);
  escondidas.clear();
  if (valor === 'yano') {
    dentro = casaYano;
    portaAtual = 'frente';
  } else {
    const { casa, porta } = lerPorta(valor);
    dentro = casaXingu;
    casaAtual = casa;
    portaAtual = porta;
  }
  andar.entrar(dentro, dentro.chegada(portaAtual));
  arrumarTela();
}

/** Volta para a aldeia, na frente da porta (ou da passagem) por onde saiu. */
function sairDeDentro(porta: Porta): void {
  if (!dentro) return;
  const era = dentro;
  palco.selecionar(null);
  escondidas.clear();
  dentro = null;
  if (era === casaYano) andar.entrar(andares.yanomami, andares.saidaYano());
  else andar.entrar(andares.xingu, andares.saida(casaAtual, porta));
  arrumarTela();
}
ferramenta('sair').addEventListener('click', () => sairDeDentro(portaAtual));

// Tocar no chão (sem pegar nenhuma peça) anda até lá.
const chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
palco.aoTocarVazio((raio) => {
  if (!pessoa || andar.mousePreso()) return;
  const p = raio.ray.intersectPlane(chao, new THREE.Vector3());
  if (p) andar.irPara(p);
});

const painel = document.querySelector<HTMLElement>('.partes')!;
function abrirLista(sim: boolean): void {
  painel.classList.toggle('aberta', sim);
  ferramenta('partes').setAttribute('aria-expanded', String(sim));
}
ferramenta('partes').addEventListener('click', () => abrirLista(!painel.classList.contains('aberta')));
document.querySelector('.partes-fechar')!.addEventListener('click', () => abrirLista(false));

function atualizar(): void {
  // O Corte só faz sentido na casa yanomami (o telhado esconde o fogo e as redes).
  // Andando, a casa fica inteira: dá para entrar embaixo do telhado.
  ferramenta('corte').hidden = modo !== 'yanomami' || pessoa;
  ferramenta('corte').setAttribute('aria-pressed', String(corte));
  aldeias.cortar(corte && !pessoa);
  for (const t of titulos) t.li.hidden = t.dentro !== (dentro?.qual ?? null);
  for (const p of PARTES) {
    const l = linhas.get(p.id)!;
    const tem = existe(p.id);
    l.li.hidden = !noLugar(p.id);
    const escondida = escondidas.has(p.id);
    palco.mostrarParte(p.id, !escondida);
    l.li.classList.toggle('ausente', !tem);
    l.li.classList.toggle('escondida', escondida);
    l.botao.disabled = !tem;
    l.olho.disabled = !tem;
    l.selo.textContent = tem ? '' : p.onde === 'xingu' ? 'Só no Xingu' : 'Só Yanomami';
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
  if (pessoa) ambiente();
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
  // Andando, a visão fica mais aberta (como a dos olhos).
  const { camera } = palco;
  const fov = pessoa ? (camera.aspect < 0.8 ? 72 : 62) : camera.aspect < 0.8 ? 50 : 38;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  andar.quadro(dt);
  botoesAndar.quadro();
  dentro?.animar(t, !movimentoReduzido());
  aldeias.animar(dt, t, !movimentoReduzido() && !capa);
});

mudarModo('xingu');
enquadrar(false);
// Na capa, enquadra de novo quando a janela ganha o tamanho final.
if (capa) new ResizeObserver(() => enquadrar(false)).observe(document.getElementById('palco')!);

dicaQueSome(document.getElementById('palco')!);

// Só no servidor de desenvolvimento: para conferir a cena pelo console.
if (import.meta.env.DEV) Object.assign(window, { palco, andar, THREE, entrarEm, pecasTeste: Object.fromEntries([...aldeias.pecas, ...casaXingu.pecas, ...casaYano.pecas].map((p) => [p.id, p.objeto])) });
