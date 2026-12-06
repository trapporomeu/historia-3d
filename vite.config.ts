import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const raiz = import.meta.dirname;
const IGNORAR = new Set(['node_modules', 'dist', 'dev-dist', 'public', '.git']);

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
  .filter((partes) => partes.length === 3 && partes[0] !== 'nucleo')
  .map(([sub, projeto]) => `${sub}/${projeto}`);

export default defineConfig({
  base: './',
  define: { __PROJETOS_PRONTOS__: JSON.stringify(projetosProntos) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // Ícones e imagens viram arquivos próprios (só baixa o que a página usa).
    assetsInlineLimit: 0,
    rollupOptions: { input: entradas },
  },
  plugins: [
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
        background_color: '#f6f1e7',
        theme_color: '#b0412c',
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
});
