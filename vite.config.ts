import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react()],
  // Phaser は単体で 1MB を超えるため、遅延読み込みの別チャンクにしている
  build: { chunkSizeWarningLimit: 1600 },
});
