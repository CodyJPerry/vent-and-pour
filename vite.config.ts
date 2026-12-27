import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the built game run from any folder on a static host.
  base: './',
  plugins: [react()],
  // The libraries' and fonts' licenses ask for their notices to go wherever the game goes.
  build: { license: { fileName: 'licenses.md' } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/testSetup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
