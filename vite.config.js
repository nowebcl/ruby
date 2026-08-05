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
      },
    },
  },
  server: {
    // Middleware para redirección limpia de URLs (/panel -> panel.html, /gestion -> panel.html, /admin -> panel.html)
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === '/panel' || url === '/gestion' || url === '/admin') {
          req.url = '/panel.html';
        }
        next();
      });
    },
  },
});
