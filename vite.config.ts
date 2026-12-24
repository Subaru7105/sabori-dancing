import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** カード画像は絶対URLでないと表示されないため、公開先が分かるビルドでだけ埋め込む */
function socialCard(): Plugin {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    name: 'social-card',
    transformIndexHtml: (_html, page) =>
      host && page.path === '/index.html'
        ? [
            { tag: 'meta', attrs: { property: 'og:url', content: `https://${host}/` }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:image', content: `https://${host}/ogp.png` }, injectTo: 'head' },
          ]
        : [],
  };
}

/** ブラウザに渡してよい2つだけを名指しで埋め込む。名前は Vercel の Supabase 連携が設定するものに合わせた */
function rankingEnv(mode: string) {
  const env = loadEnv(mode, process.cwd(), 'SUPABASE_');
  const key = env.SUPABASE_PUBLISHABLE_KEY ?? '';
  if (key.startsWith('sb_secret_')) throw new Error('SUPABASE_PUBLISHABLE_KEY に秘密鍵が設定されています');
  return {
    __RANKING_URL__: JSON.stringify((env.SUPABASE_URL ?? '').replace(/\/+$/, '')),
    __RANKING_KEY__: JSON.stringify(key),
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  define: rankingEnv(mode),
  plugins: [react(), socialCard()],
  // Phaser は単体で 1MB を超えるため、遅延読み込みの別チャンクにしている
  build: { chunkSizeWarningLimit: 1600, rollupOptions: { input: ['index.html', 'admin.html'] } },
}));
