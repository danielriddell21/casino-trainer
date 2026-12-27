import path from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { STYLES } from './apps/shell/page.ts';

// Only for npm run dev, which serves every part from its source. What goes live is put together by tools/build.ts
export default defineConfig({
  root: 'apps/shell',
  plugins: [svelte({ configFile: path.resolve('svelte.config.js') }), {
    name: 'page',
    transformIndexHtml: () => [
      ...STYLES.map(s => ({ tag: 'link', attrs: { rel: 'stylesheet', href: '/@fs' + path.resolve('apps', s) } })),
      { tag: 'script', attrs: { type: 'module', src: '/main.ts' } },
    ],
  }],
  server: { fs: { allow: [path.resolve('.')] } },
});
