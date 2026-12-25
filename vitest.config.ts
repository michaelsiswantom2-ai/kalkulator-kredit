import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Berkas tes berbagi satu database.
  test: { fileParallelism: false },
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } }
});
