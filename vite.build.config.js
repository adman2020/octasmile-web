import react from '@vitejs/plugin-react';
import { defineConfig, transformWithEsbuild } from 'vite';
import pkg from '@douyinfe/vite-plugin-semi';
import path from 'path';
const { vitePluginSemi } = pkg;

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!/src\/.*\.js$/.test(id)) return null;
        return transformWithEsbuild(code, id, { loader: 'jsx', jsx: 'automatic' });
      },
    },
    react(),
    vitePluginSemi({ cssLayer: true }),
  ],
  optimizeDeps: {
    force: true,
    esbuildOptions: { loader: { '.js': 'jsx', '.json': 'json' } },
  },
  build: {
    sourcemap: false,
    minify: false,
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('scheduler')) return 'vendor-react';
            if (id.includes('@douyinfe')) return 'vendor-semi';
            if (id.includes('lucide') || id.includes('@lobehub')) return 'vendor-icons';
            return 'vendor';
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
});
