import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  base: './',
  publicDir: false,
  define: { 'import.meta.env.XHS': 'true' },
  plugins: [vue(), vueJsx()],
  resolve: {
    alias: [
      { find: '@/components/editor/ExportActions.vue', replacement: local('./src/xhs/components/XhsExportActions.vue') },
      { find: '@/composables/useCardExportWorkflow', replacement: local('./src/xhs/useCardExportWorkflow.ts') },
      { find: '@', replacement: local('./src') }
    ]
  },
  build: {
    outDir: 'dist-xhs',
    target: ['es2017', 'chrome61'],
    cssTarget: 'chrome61',
    cssMinify: false,
    cssCodeSplit: false,
    sourcemap: false,
    // Keep the SDK click boundary easy to inspect in the service's security review.
    minify: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: local('./src/xhs/main.ts'),
      output: {
        format: 'iife',
        name: 'MembersCard',
        entryFileNames: 'app.js',
        assetFileNames: (asset) => asset.names.includes('style.css') ? 'style.css' : 'assets/[name]-[hash][extname]',
        comments: false
      }
    }
  }
});
