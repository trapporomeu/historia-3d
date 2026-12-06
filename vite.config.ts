import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const raiz = import.meta.dirname;
const IGNORAR = new Set(['node_modules', 'dist', 'dev-dist', 'public', '.git', 'modelo-de-projeto', 'scripts']);
/** Pastas da raiz que não são submatérias. */
const NAO_SUBMATERIA = new Set([...IGNORAR, 'inicio']);

/** Acha todas as páginas (index.html) do site, em qualquer profundidade. */
function acharPaginas(pasta: string): string[] {
  const paginas: string[] = [];
  for (const item of readdirSync(pasta, { withFileTypes: true })) {
    if (item.isDirectory() && !IGNORAR.has(item.name)) paginas.push(...acharPaginas(join(pasta, item.name)));
    else if (item.name === 'index.html') paginas.push(join(pasta, item.name));
  }
  return paginas;
}

const paginas = acharPaginas(raiz).map((p) => relative(raiz, p).split(sep).join('/'));
const entradas = Object.fromEntries(
  paginas.map((p) => [p === 'index.html' ? 'inicio' : p.replace(/\/index\.html$/, ''), resolve(raiz, p)]),
);

/** Projetos que já têm página ("submateria/projeto"): aparecem como "Disponível". */
const projetosProntos = paginas
  .map((p) => p.split('/'))
  .filter((partes) => partes.length === 3)
  .map(([sub, projeto]) => `${sub}/${projeto}`);

/**
 * Cada projeto (<submatéria>/<projeto>/) é independente, como se fosse um site sozinho:
 * só pode importar arquivos da própria pasta e pacotes do npm. Assim dá para mexer
 * num projeto sem quebrar outro, e copiar a pasta para outro lugar sem perder nada.
 * O modelo-de-projeto/ segue a mesma regra.
 */
function projetosIndependentes(): Plugin {
  const pastaDoProjeto = (arquivo: string): string | null => {
    const partes = relative(raiz, arquivo).split(sep);
    if (partes[0] === 'modelo-de-projeto') return join(raiz, 'modelo-de-projeto');
    if (partes.length < 3 || partes[0].startsWith('..') || NAO_SUBMATERIA.has(partes[0])) return null;
    return join(raiz, partes[0], partes[1]);
  };
  return {
    name: 'projetos-independentes',
    enforce: 'pre',
    resolveId(fonte, importador) {
      if (!importador || !fonte.startsWith('.')) return null; // pacotes do npm podem
      const origem = importador.split('?')[0];
      const pasta = pastaDoProjeto(origem);
      if (!pasta) return null;
      const alvo = resolve(dirname(origem), fonte.split('?')[0]);
      if (alvo !== pasta && !alvo.startsWith(pasta + sep)) {
        this.error(`${relative(raiz, origem)} importa "${fonte}", que fica fora da pasta do projeto. Cada projeto precisa ser independente: copie o arquivo para dentro da pasta dele.`);
      }
      return null;
    },
  };
}

/**
 * Endereço no GitHub Pages: https://trapporomeu.github.io/historia-3d/
 * O build usa esse caminho fixo (assim o PWA acha o manifest e o service worker
 * de qualquer página, até dentro dos projetos). Com domínio próprio, troque por '/'.
 */
const BASE_PUBLICADO = '/historia-3d/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? BASE_PUBLICADO : '/',
  define: { __PROJETOS_PRONTOS__: JSON.stringify(projetosProntos) },
  // Página inicial em React.
  oxc: { jsx: { runtime: 'automatic', importSource: 'react' } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // Ícones e imagens viram arquivos próprios (só baixa o que a página usa).
    assetsInlineLimit: 0,
    rollupOptions: { input: entradas },
  },
  plugins: [
    projetosIndependentes(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icone.svg'],
      manifest: {
        name: 'História 3D: projetos 3D interativos',
        short_name: 'História 3D',
        description: 'Da Pré-história ao mundo contemporâneo, com o Brasil no centro: lugares reconstruídos em 3D para percorrer e entender.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f8f9f8',
        theme_color: '#f8f9f8',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Código, estilos, fontes e ícones ficam guardados para uso offline.
        globPatterns: ['**/*.{html,js,css,woff2,png,svg,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // Modelos 3D e texturas são guardados conforme o aluno abre cada projeto.
        runtimeCaching: [
          {
            urlPattern: /\.(?:glb|gltf|bin|ktx2|jpg|jpeg|webp|hdr)$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'modelos-e-texturas', expiration: { maxEntries: 400 } },
          },
        ],
      },
    }),
  ],
}));
