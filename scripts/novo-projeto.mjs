/**
 * Cria um projeto novo a partir do modelo-de-projeto/.
 *   npm run novo -- <submatéria>/<projeto>
 *   ex.: npm run novo -- fisica/movimento
 * Copia a pasta do modelo e preenche título, descrição e número com os dados
 * do catálogo (inicio/catalogo.ts). Depois disso o projeto é independente:
 * mudar o modelo não muda os projetos já criados.
 */
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..');
const alvo = process.argv[2]?.replace(/\\/g, '/').replace(/^\/|\/$/g, '');
if (!alvo || alvo.split('/').length !== 2) {
  console.error('Use: npm run novo -- <submatéria>/<projeto>   (ex.: fisica/movimento)');
  process.exit(1);
}
const [slugSub, slugProjeto] = alvo.split('/');

// O catálogo é um objeto JSON dentro de um arquivo .ts.
const fonte = readFileSync(join(raiz, 'inicio', 'catalogo.ts'), 'utf8');
const materia = JSON.parse(fonte.slice(fonte.indexOf('= {') + 2, fonte.lastIndexOf('}') + 1));
const sub = materia.submaterias.find((s) => s.slug === slugSub);
const projeto = sub?.projetos.find((p) => p.slug === slugProjeto);
if (!projeto) {
  console.error(`"${alvo}" não está no catálogo. Confira os nomes em inicio/catalogo.ts.`);
  process.exit(1);
}

const pasta = join(raiz, slugSub, slugProjeto);
if (existsSync(join(pasta, 'index.html'))) {
  console.error(`${alvo} já existe.`);
  process.exit(1);
}

const PREFIXO = { ciencias: 'Experimento', geografia: 'Prancha', historia: 'Acervo nº', matematica: 'Fig.' };
const valores = {
  MATERIA: materia.id,
  SITE: `${materia.nome} 3D`,
  SUBMATERIA: sub.nome,
  TITULO: projeto.titulo,
  DESCRICAO: projeto.descricao,
  NUMERO: `${PREFIXO[materia.id]} ${String(projeto.numero).padStart(3, '0')}`,
};

cpSync(join(raiz, 'modelo-de-projeto'), pasta, { recursive: true });
for (const nome of readdirSync(pasta)) {
  if (!/\.(html|ts|css|md)$/.test(nome)) continue;
  const caminho = join(pasta, nome);
  const html = nome.endsWith('.html');
  const escapar = (v) => (html ? v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;') : v);
  const texto = readFileSync(caminho, 'utf8').replace(/\{\{(\w+)\}\}/g, (tudo, chave) => (chave in valores ? escapar(valores[chave]) : tudo));
  writeFileSync(caminho, texto);
}
console.log(`Projeto criado em ${slugSub}/${slugProjeto}/ (${valores.NUMERO}: ${projeto.titulo}).`);
