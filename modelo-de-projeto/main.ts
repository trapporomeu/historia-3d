/*
 * CRÉDITOS deste projeto
 * - 3D: Three.js (MIT), camera-controls (MIT).
 * - Fontes: Atkinson Hyperlegible Next e Mono (Braille Institute) e a fonte de
 *   títulos da matéria, todas sob a SIL Open Font License.
 * - Ícones: Puffy Filled, por Icons8 (https://icons8.com).
 * - Modelos, texturas e dados de terceiros: liste aqui (autor, fonte, licença).
 */

/**
 * PROJETO INDEPENDENTE
 * Esta pasta é um site completo e sozinho: só usa arquivos dela mesma e pacotes
 * do npm (o build recusa importar de fora). Mude o que quiser aqui sem medo de
 * quebrar outro projeto.
 *
 * O que está abaixo é só um EXEMPLO de como montar o projeto: troque tudo pela
 * cena de verdade. A ideia é um lugar para mexer: peças que se tocam para saber
 * o que são, e controles na bancada que mudam a cena na hora.
 * Confira cada informação em fontes confiáveis antes de publicar.
 */
import './fontes';
import './estilo.css';
import * as THREE from 'three';
import { criarPalco } from './palco';
import { acao, deslizante, escolha, grupo, interruptor, montarInterface } from './bancada';
import { movimentoReduzido } from './preferencias';

const palco = criarPalco(document.getElementById('palco')!);

// ---------- Cena (exemplo) ----------
const mesa = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.2, 0.16, 96),
  new THREE.MeshStandardMaterial({ color: '#d9d2c3', roughness: 0.9 }),
);
mesa.position.y = -0.08;
mesa.receiveShadow = true;
palco.scene.add(mesa);

const cores = { azul: '#2f6fd6', verde: '#1f9a6f', laranja: '#e0782c' };
const material = new THREE.MeshStandardMaterial({ color: cores.azul, roughness: 0.45 });
const formas = new THREE.Group();
palco.scene.add(formas);

const cubo = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
cubo.position.set(-1.4, 0.5, 0);
const esfera = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), material);
esfera.position.set(0, 0.6, 0.3);
const cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 48), material);
cone.position.set(1.4, 0.65, 0);
for (const m of [cubo, esfera, cone]) {
  m.castShadow = true;
  formas.add(m);
}
palco.peca(cubo, { nome: 'Cubo', texto: '6 faces quadradas, 12 arestas e 8 vértices.' });
palco.peca(esfera, { nome: 'Esfera', texto: 'Todos os pontos da superfície ficam à mesma distância do centro.' });
palco.peca(cone, { nome: 'Cone', texto: 'Uma base circular e um vértice no topo.' });

// ---------- Bancada (exemplo) ----------
let girando = true;
let velocidade = 0.1;

const tamanho = deslizante('Tamanho', { min: 0.5, max: 1.6, passo: 0.05, valor: 1, unidade: '×', casas: 2 }, (v) => formas.scale.setScalar(v));
const vel = deslizante('Velocidade do giro', { min: 0, max: 1, passo: 0.05, valor: velocidade, unidade: 'volta/s', casas: 2 }, (v) => (velocidade = v));
const giro = interruptor('Girar sozinho', girando, (v) => (girando = v));
const cor = escolha('Cor', [['azul', 'Azul'], ['verde', 'Verde'], ['laranja', 'Laranja']], 'azul', (v) => {
  // Cada peça tem a própria cópia do material (por causa do destaque): muda uma por uma.
  for (const m of [cubo, esfera, cone]) (m.material as THREE.MeshStandardMaterial).color.set(cores[v as keyof typeof cores]);
});
const nomes = interruptor('Mostrar nomes', true, (v) => palco.mostrarRotulos(v));

grupo('Formas', tamanho, cor);
grupo('Movimento', giro, vel, acao('Dar meia-volta', () => (formas.rotation.y += Math.PI)));
grupo('Ver', nomes);

palco.aoQuadro((dt) => {
  if (girando && !movimentoReduzido()) formas.rotation.y += dt * velocidade * Math.PI * 2;
});

palco.aoMudarTema((tema) => mesa.material.color.set(tema === 'escuro' ? '#3a3631' : '#d9d2c3'));

montarInterface(palco, {
  aoRecomecar: () => {
    tamanho.definir(1);
    vel.definir(0.1);
    giro.definir(true);
    cor.definir('azul');
    nomes.definir(true);
    formas.rotation.set(0, 0, 0);
  },
});
palco.enquadrar(undefined, false);
