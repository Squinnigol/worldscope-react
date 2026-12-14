import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxyBancoMundial = {
    '/api/worldbank': {
        target: 'https://api.worldbank.org',
        changeOrigin: true,
        rewrite: ruta => ruta.replace(/^\/api\/worldbank/, ''),
    },
};

export default defineConfig({
    plugins: [react()],
    base: './',
    server: { proxy: proxyBancoMundial },
    preview: { proxy: proxyBancoMundial },
});
