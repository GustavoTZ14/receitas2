// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.fazreceitas.org',
  trailingSlash: 'never',
  integrations: [react(), sitemap()],

  vite: {
    server: {
      proxy: {
        '/api/avaliacoes': {
          target: 'http://127.0.0.1:8788',
          changeOrigin: true,
          configure(proxy) {
            proxy.on('proxyReq', (outgoing, incoming) => {
              if (incoming.headers.origin === 'http://' + incoming.headers.host) {
                outgoing.setHeader('origin', 'http://127.0.0.1:8788');
              }
            });
          },
        },
      },
    },
    plugins: [tailwindcss()]
  }
});
