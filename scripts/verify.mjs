// 互いに独立した検証を同時に走らせ、最後にまとめて結果を出す
import { spawn } from 'node:child_process';

const run = (name) =>
  new Promise((resolve) => {
    const started = Date.now();
    const p = spawn(`npm run --silent ${name}`, { shell: true });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code) => {
      console.log(`${code === 0 ? 'OK  ' : 'FAIL'} ${name} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      if (code !== 0) console.log(out);
      resolve(code === 0);
    });
  });

const quick = await Promise.all(['lint', 'typecheck', 'test', 'bundle'].map(run));
// ブラウザテストは時間に敏感なので、CPUが空いてから走らせる
const e2e = process.argv.includes('--quick') ? true : await run('e2e');
process.exit(quick.every(Boolean) && e2e ? 0 : 1);
