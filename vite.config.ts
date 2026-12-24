import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** カード画像は絶対URLでないと表示されないため、公開先が分かるビルドでだけ埋め込む */
function socialCard(): Plugin {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    name: 'social-card',
    transformIndexHtml: () =>
      host
        ? [
            { tag: 'meta', attrs: { property: 'og:url', content: `https://${host}/` }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:image', content: `https://${host}/ogp.png` }, injectTo: 'head' },
          ]
        : [],
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), socialCard()],
  // Phaser は単体で 1MB を超えるため、遅延読み込みの別チャンクにしている
  build: { chunkSizeWarningLimit: 1600 },
});
