import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const forbid = (patterns, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
});

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  ...tseslint.configs.recommended,
  { files: ['src/**/*.{ts,tsx}'], plugins: { 'react-hooks': reactHooks }, rules: { ...reactHooks.configs.recommended.rules } },
  {
    files: ['src/game/core/**', 'src/game/systems/**', 'src/config/**'],
    rules: {
      ...forbid(['phaser', 'react', 'react-dom', '**/render/**', '**/audio/**', '**/ui/**', '**/app/**'],
        'ゲームロジックは描画・音響・UIに依存させない'),
      'no-restricted-globals': ['error', 'window', 'document', 'performance', 'localStorage', 'requestAnimationFrame'],
    },
  },
  {
    files: ['src/game/render/**'],
    rules: forbid(['react', 'react-dom', '**/audio/**', '**/systems/**', '**/core/engine', '**/ui/**', '**/app/**'],
      '描画は contracts.ts の StageSource だけを読む'),
  },
  {
    files: ['src/game/audio/**'],
    rules: forbid(['phaser', 'react', 'react-dom', '**/render/**', '**/systems/**', '**/core/engine', '**/ui/**', '**/app/**'],
      '音響は contracts.ts の AudioPort を実装するだけにする'),
  },
);
