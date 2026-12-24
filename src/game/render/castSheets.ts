/** 人物のコマ。描くのに時間がかかるため、一度描いたら使い回し、別の舞台の分も暇なうちに描いておく */
import type { ThemeId } from '../../config/themes';
import { drawPerson } from './people';
import type { Pose } from './people';
import { packFrames } from './pixel';
import type { Px } from './pixel';
import { AMPS, DANCE_STEPS, DANCES, DASH, FROZEN, SLUMP, workPoses } from './poses';
import { SETS } from './sets';

export const SHEET_COLS = 16;

interface Sheet {
  canvas: HTMLCanvasElement;
  count: number;
}
const done = new Map<string, Sheet>();
const drawing = new Map<string, { poses: Pose[]; frames: Px[] }>();

/** コマの順番は stage.ts の DANCE_AT、DASH_AT、STILL_AT に対応する */
function posesOf(theme: ThemeId, who: number, rear: boolean): Pose[] {
  const dance = AMPS.flatMap((a) => Array.from({ length: DANCE_STEPS }, (_, t) => DANCES[who]!(t / DANCE_STEPS, a)));
  const still = who === 0 ? [...FROZEN, ...SLUMP] : [];
  return [...workPoses(!rear).map(SETS[theme].work), ...dance, ...DASH, ...still];
}

/** until を過ぎるまで描き進める。描き終わっていれば絵を返す */
function advance(theme: ThemeId, who: number, rear: boolean, until: number): Sheet | null {
  const key = `${theme}${who}`;
  const ready = done.get(key);
  if (ready) return ready;
  const job = drawing.get(key) ?? { poses: posesOf(theme, who, rear), frames: [] };
  drawing.set(key, job);
  while (job.frames.length < job.poses.length) {
    if (performance.now() >= until) return null;
    job.frames.push(drawPerson(SETS[theme].cast[who]!, job.poses[job.frames.length]!));
  }
  const sheet = { canvas: packFrames(job.frames, SHEET_COLS), count: job.frames.length };
  done.set(key, sheet);
  drawing.delete(key);
  return sheet;
}

export const castSheet = (theme: ThemeId, who: number, rear: boolean): Sheet => advance(theme, who, rear, Infinity)!;

/** まだ描いていない舞台の人物を、budget ミリ秒だけ描き進める */
export function warmCast(rears: readonly boolean[], budget: number): void {
  const until = performance.now() + budget;
  for (const theme of Object.keys(SETS) as ThemeId[]) {
    for (let who = 0; who < rears.length; who++) if (!advance(theme, who, rears[who]!, until)) return;
  }
}
