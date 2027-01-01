import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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
      closeBundle() {
        const distDir = resolve(process.cwd(), 'dist');
        const swPath = resolve(distDir, 'sw.js');
        if (!existsSync(swPath)) return;
        const hash = createHash('sha256');
        for (const rel of [
          'index.js',
          'app.js',
          'index.html',
          'manifest.webmanifest',
          'modules/profile-diff.js',
          'modules/verification-lab.js',
          'modules/tithi-planner.js',
          'modules/eclipse-map.js',
          'modules/saait-card.js',
          'modules/custom-days.js',
          'modules/bhittepatro-print.js',
        ]) {
          const p = resolve(distDir, rel);
          if (existsSync(p)) hash.update(readFileSync(p));
        }
        const shortHash = hash.digest('hex').slice(0, 8);
        const sw = readFileSync(swPath, 'utf-8');
        const stamped = sw.replace(
          /const CACHE_NAME = '([^']+)';/,
          (_m, base) => `const CACHE_NAME = '${base.replace(/-[0-9a-f]{8}$/, '')}-${shortHash}';`
        );
        if (stamped !== sw) {
          writeFileSync(swPath, stamped, 'utf-8');
        }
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
