import react from '@vitejs/plugin-react';
import { defineConfig, transformWithEsbuild } from 'vite';
import path from 'path';
import viteCompression from 'vite-plugin-compression';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!/src\/.*\.js$/.test(id)) {
          return null;
        }
        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'automatic',
        });
      },
    },
    react(),
    // gzip pre-compress static assets - nginx serves .gz with gzip_static
    viteCompression({
      verbose: false,
      disable: false,
      threshold: 1024,
      algorithm: 'gzip',
      ext: '.gz',
      deleteOriginFile: false,
    }),
    // brotli pre-compress static assets (browsers prefer .br when supported)
    viteCompression({
      verbose: false,
      disable: false,
      threshold: 1024,
      algorithm: 'brotliCompress',
      ext: '.br',
      deleteOriginFile: false,
    }),
  ],
  optimizeDeps: {
    force: true,
    esbuildOptions: {
      loader: { '.js': 'jsx', '.json': 'json' },
    },
  },
  build: {
    minify: 'esbuild',
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Only split heavy libraries that are independent enough to not break React context.
        // Everything else (including React + antd + semi + etc) goes to default vendor chunk
        // so Rollup can manage their initialization order correctly.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          // These are heavy AND only used in specific routes - safe to lazy-split
          if (id.includes('node_modules/mermaid')) return 'mermaid';
          if (id.includes('node_modules/cytoscape')) return 'cytoscape';
          if (id.includes('node_modules/@visactor')) return 'visactor';
          // Don't lump all lobehub icons into one chunk - let rollup create per-icon chunks
          // for each dynamic import() so first paint only loads what Home needs.
          if (id.includes('node_modules/@lobehub/icons')) return;
          // Let rollup default-bundle the rest into vendor (preserves React init order)
          return 'vendor';
        },
      },
    },
  },
  esbuild: {
    // J: strip console.* and debugger from production builds (smaller + cleaner)
    drop: ['console', 'debugger'],
    // Keep pure error+warn for crash debugging in prod
    pure: ['console.log', 'console.info', 'console.debug', 'console.trace'],
  },
  server: {
    host: '0.0.0.0',
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/mj': { target: 'http://localhost:3000', changeOrigin: true },
      '/pg': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
});
