import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { forTests } from './tools/for-tests.ts';
import { offline } from './tools/offline.ts';

// npm run build makes dist/, which is what goes live. npm run build:test makes dist-test/, the same app with its insides open to the tests
export default defineConfig(({ mode }) => ({
  base: './', // the site lives in a folder of danielriddell21.github.io
  plugins: [svelte(), offline(), mode === 'test' && forTests()],
  build: {
    target: 'safari16.4',
    outDir: mode === 'test' ? 'dist-test' : 'dist',
    minify: mode !== 'test',
    sourcemap: mode === 'test',
  },
}));
