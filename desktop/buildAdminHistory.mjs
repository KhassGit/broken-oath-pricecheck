import { build } from 'vite';
import { resolve } from 'node:path';

if (!process.env.OATH_ADMIN_ASSETS)
  throw new Error('Set OATH_ADMIN_ASSETS to the admin asset directory.');
await build({
  base: '/',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    copyPublicDir: false,
    outDir: resolve(process.env.OATH_ADMIN_ASSETS, 'rift-ui'),
    emptyOutDir: false,
    lib: {
      entry: 'adminHistory.js',
      formats: ['es'],
      fileName: () => 'history.js',
      cssFileName: 'style',
    },
  },
});
