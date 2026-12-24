// Windows でドライブ名が小文字 (c:) のまま起動すると、Vitest が自分自身を二重に読み込んで失敗する。
// 正式な表記のパスで起動し直す
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

const root = realpathSync.native(process.cwd());
const { status } = spawnSync(process.execPath, [`${root}/node_modules/vitest/vitest.mjs`, 'run', ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
});
process.exit(status ?? 1);
