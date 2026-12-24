import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BALANCE } from '../../../src/config/balance';
import { minScoreOf } from '../../../src/game/systems/score';
import { seededRng, setup } from '../logic/helpers';

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const C = '00000000-0000-4000-8000-00000000000c';
let db: PGlite;

const one = async <T>(sql: string, args: unknown[] = []) => Object.values((await db.query(sql, args)).rows[0] as object)[0] as T;
const asOwner = async (sql: string) => {
  await db.exec('reset role');
  await db.exec(sql);
  await db.exec('set role anon');
};
/** seconds 秒前に始めたゲームを、公開された役割 anon として送信する */
async function submit(player: string, name: string, score: number, seconds = 100) {
  const run = await one<string>('select public.start_run()');
  await asOwner(`update ranking.runs set started_at = now() - interval '${seconds} seconds' where id = '${run}'`);
  return one<{ rank: number; best: number }>('select public.submit_score($1, $2, $3, $4)', [run, player, name, score]);
}
interface Row { rank: number; name: string; score: number; mine: boolean }
const ranking = (player: string | null = null) => one<{ top: Row[]; me: Row | null }>('select public.get_ranking($1)', [player]);

beforeAll(async () => {
  db = new PGlite();
  // Supabase が最初から用意している役割
  await db.exec('create role anon; create role authenticated;');
  await db.exec(readFileSync('supabase/migrations/20261224000000_ranking.sql', 'utf8'));
}, 60_000);
beforeEach(() => asOwner('truncate ranking.runs, ranking.scores'));

describe('ランキングのDB', () => {
  it('スコアの高い順に並び、自分の行だけに印が付く', async () => {
    expect(await submit(A, 'あ', 100)).toEqual({ rank: 1, best: 100 });
    expect(await submit(B, 'い', 300)).toEqual({ rank: 1, best: 300 });
    expect(await submit(C, 'う', 200)).toEqual({ rank: 2, best: 200 });
    const { top, me } = await ranking(C);
    expect(top.map((r) => [r.rank, r.name, r.score, r.mine])).toEqual([[1, 'い', 300, false], [2, 'う', 200, true], [3, 'あ', 100, false]]);
    expect(me).toMatchObject({ rank: 2, name: 'う' });
    expect(JSON.stringify(await ranking(C))).not.toContain('00000000-0000');
  });

  it('同点は先に出した人が上になる', async () => {
    await submit(B, 'さき', 100);
    expect((await submit(A, 'あと', 100)).rank).toBe(2);
  });

  it('1人1行で、低いスコアを送っても自己ベストは下がらない', async () => {
    await submit(A, 'あ', 300);
    expect(await submit(A, '新しい名前', 50)).toEqual({ rank: 1, best: 300 });
    expect((await ranking()).top).toHaveLength(1);
    expect((await ranking()).top[0].name).toBe('新しい名前');
  });

  it('上位100人までを返し、圏外でも自分の順位は分かる', async () => {
    await asOwner(`insert into ranking.scores (player_id, name, score) select gen_random_uuid(), 'x', 1000 + i from generate_series(1, 120) i`);
    await submit(A, 'あ', 10);
    const { top, me } = await ranking(A);
    expect(top).toHaveLength(100);
    expect(me?.rank).toBe(121);
  });

  it('同じプレイを二度送れず、開始していないプレイも送れない', async () => {
    const run = await one<string>('select public.start_run()');
    const send = () => one('select public.submit_score($1, $2, $3, $4)', [run, A, 'あ', 10]);
    await send();
    await expect(send()).rejects.toThrow('invalid run');
    await expect(one('select public.submit_score($1, $2, $3, $4)', [B, A, 'あ', 10])).rejects.toThrow('invalid run');
  });

  it('プレイ時間に見合わないスコアを拒否する', async () => {
    await expect(submit(A, 'あ', 5000, 10)).rejects.toThrow('invalid score');
    await expect(submit(A, 'あ', 100_000, 20_000)).rejects.toThrow('invalid score');
    await expect(submit(A, 'あ', 0)).rejects.toThrow('invalid score');
    expect((await ranking()).top).toEqual([]);
  });

  it.each([['', '空'], ['   ', '空白だけ'], ['\u200b\u202e', '見えない文字だけ'], ['1234567890123', '13文字']])('名前 %j を拒否する (%s)', async (name) => {
    await expect(submit(A, name, 10)).rejects.toThrow('invalid name');
  });

  it('名前の余分な空白と見えない文字を取り除き、変更もできる', async () => {
    await submit(A, ' サボ\u202eり　 王\n', 10);
    expect((await ranking()).top[0].name).toBe('サボり 王');
    await db.query('select public.rename_player($1, $2)', [A, '🕺ダンス']);
    expect((await ranking()).top[0].name).toBe('🕺ダンス');
  });

  it('外からテーブルや内部の関数に直接触れない', async () => {
    for (const sql of [
      'select * from ranking.scores', 'select * from ranking.runs', `delete from ranking.scores`,
      `insert into ranking.scores (player_id, name, score) values ('${A}', 'x', 1)`, 'select ranking.max_score(1)',
    ]) await expect(db.query(sql)).rejects.toThrow('permission denied');
  });
});

describe('得点の上限', () => {
  const ask = async (fn: string, seconds: number) => {
    await db.exec('reset role');
    const v = Number(await one(`select ranking.${fn}($1)`, [seconds]));
    await db.exec('set role anon');
    return v;
  };
  const max = (seconds: number) => ask('max_score', seconds);

  it('ゲーム側の得点とレベルの設定に一致する', async () => {
    const secondsAt = (level: number) => [0, 1, 3, 6, 10, 15][level - 1] ?? 15 + (level - 6) * BALANCE.endlessLevelSeconds;
    for (const level of [1, 2, 3, 4, 5, 6, 7, 12, 30]) expect(await ask('points_after', secondsAt(level))).toBeCloseTo(minScoreOf(level, BALANCE), 6);
  });

  it('上手に遊んでも、正当なスコアは拒否されない', async () => {
    let longest = 0;
    for (let seed = 1; seed <= 60; seed++) {
      // 足音のぎりぎりまで粘り、神回避を取り続ける
      const { g, s } = setup(seededRng(seed));
      let sec = 0;
      for (; !s.over; sec += 1 / 60) {
        if (s.boss.phase === 'RETURN_WARNING' && s.boss.duration - s.boss.elapsed < 0.05) g.release();
        else if (g.canSlack) g.press();
        g.update(1 / 60);
      }
      longest = Math.max(longest, sec);
      expect(s.score.points).toBeLessThanOrEqual(await max(sec));
    }
    expect(longest).toBeLessThan(180);
  });
});
