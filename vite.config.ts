import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Publica /version.json con el commit y la fecha de compilación: así se sabe qué versión está desplegada. */
function version(): Plugin {
  return {
    name: 'campodirecto-version',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ version: process.env.VITE_VERSION || 'local', construido: new Date().toISOString() }, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig({ plugins: [react(), tailwindcss(), version()] });
