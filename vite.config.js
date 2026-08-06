import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        panel: resolve(import.meta.dirname, 'panel.html'),
        admin: resolve(import.meta.dirname, 'admin.html'),
        propiedad: resolve(import.meta.dirname, 'propiedad.html'),
        keepAlive: resolve(import.meta.dirname, 'keep-alive.html'),
      },
    },
  },
  server: {
    // Middleware para redirección limpia de URLs (/panel -> panel.html, /keep-alive -> keep-alive.html)
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === '/panel' || url === '/gestion' || url === '/admin') {
          req.url = '/panel.html';
        } else if (url === '/keep-alive') {
          req.url = '/keep-alive.html';
        }
        next();
      });
    },
  },
});
