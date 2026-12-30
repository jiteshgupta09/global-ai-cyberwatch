import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * Serves canonical JSON files from /data during development and copies them
 * into dist/data during production builds so GitHub Actions updates and
 * Cloudflare Pages static deployments read from one single source of truth.
 */
function serveAndCopyDataDir(): Plugin {
  const dataDir = path.resolve(__dirname, 'data');

  return {
    name: 'serve-and-copy-data-json',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const cleanPath = (req.url || '/').split('?')[0];
        if (!cleanPath.endsWith('.json')) {
          next();
          return;
        }
        const safeFile = path.basename(cleanPath);
        const fullPath = path.join(dataDir, safeFile);
        if (!fs.existsSync(fullPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({error: 'Dataset file not found'}));
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(fs.readFileSync(fullPath, 'utf-8'));
      });
    },
    closeBundle(error?: Error): void {
      if (error) {
        return;
      }
      const distDir = path.resolve(__dirname, 'dist');
      const distData = path.join(distDir, 'data');
      if (fs.existsSync(distDir) && fs.existsSync(dataDir)) {
        fs.cpSync(dataDir, distData, {recursive: true, force: true});
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      serveAndCopyDataDir(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
