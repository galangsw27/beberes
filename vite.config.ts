import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Hasil build satu berkas HTML berisi semua aset, jadi bisa dipasang di mana saja.
export default defineConfig({ base: './', assetsInclude: ['**/*.glb'], plugins: [viteSingleFile()], build: { target: 'es2022', chunkSizeWarningLimit: 9000 } });
