import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS === 'true' ? '/np.date-and-time/' : '/',
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  plugins: [
    {
      name: 'serve-public-index',
      configureServer(server) {
        const indexPath = resolve(process.cwd(), 'public/index.html');
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0];
          if (req.method === 'GET' && url === '/index.js') {
            res.statusCode = 302;
            res.setHeader('Location', '/src/index.ts');
            res.end();
            return;
          }
          if (req.method === 'GET' && (url === '/' || url === '/index.html') && existsSync(indexPath)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(readFileSync(indexPath, 'utf-8'));
            return;
          }
          next();
        });
      },
      configurePreviewServer(server) {
        const indexPath = resolve(process.cwd(), 'dist/index.html');
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0];
          if (req.method === 'GET' && (url === '/' || url === '/index.html') && existsSync(indexPath)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(readFileSync(indexPath, 'utf-8'));
            return;
          }
          next();
        });
      },
    },
  ],
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'NmitiCore',
      formats: ['es'],
      fileName: 'index',
    },
    rollupOptions: {
      external: [],
    },
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
