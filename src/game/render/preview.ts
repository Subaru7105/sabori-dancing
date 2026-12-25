/** 開発用。?boss=&progress=&slacking=&party=&closeness=&atDoor=&collapsed=&theme= で状態を固定して眺める。?sheet=1 は人物の一覧 */
import type { StageCue, StageSource, StageView } from '../contracts';
import { drawPerson } from './people';
import { packFrames } from './pixel';
import { SETS } from './sets';
import { AMPS, BOSS_POSES, DANCES, DANCE_STEPS, FROZEN, SLUMP, workPoses } from './poses';

const q = new URLSearchParams(location.search);
const theme = q.get('theme') === 'classroom' ? 'classroom' : 'office';
const { cast: CAST, boss: BOSS } = SETS[theme];
const host = document.getElementById('s')!;

if (q.has('sheet')) {
  const zoom = Number(q.get('zoom') ?? 2);
  const only = q.get('who');
  const add = (frames: ReturnType<typeof drawPerson>[], cols: number) => {
    const c = packFrames(frames, cols);
    c.style.cssText = `width:${c.width * zoom}px;display:block;background:#e6c795;image-rendering:pixelated`;
    host.append(c);
  };
  host.style.height = 'auto';
  if (only === 'boss') add(BOSS_POSES.map((p) => drawPerson(BOSS, p)), 9);
  else if (only) {
    const i = Number(only);
    const look = CAST[i]!;
    add([...workPoses(false), ...workPoses(true), ...FROZEN, ...SLUMP].map((p) => drawPerson(look, p)), 9);
    for (const a of AMPS) add(Array.from({ length: DANCE_STEPS }, (_, t) => drawPerson(look, DANCES[i]!(t / DANCE_STEPS, a))), 8);
  } else add(CAST.flatMap((c, i) => [drawPerson(c, workPoses(false)[0]!), drawPerson(c, workPoses(true)[0]!), ...[1, 4, 7, 10, 13].map((t) => drawPerson(c, DANCES[i]!(t / 16, 1)))]), 14);
} else {
  const { createStage } = await import('./stage');
  const view: StageView = {
    boss: (q.get('boss') ?? 'out') as StageView['boss'],
    progress: Number(q.get('progress') ?? 0),
    slacking: q.get('slacking') === '1',
    party: Number(q.get('party') ?? 1),
    closeness: q.has('closeness') ? Number(q.get('closeness')) : null,
    atDoor: q.get('atDoor') === '1',
    retreating: false,
    collapsed: q.get('collapsed') === '1',
    paused: q.get('paused') === '1',
    bpm: Number(q.get('bpm') ?? 126),
  };
  const fns = new Set<(c: StageCue) => void>();
  const source: StageSource = { view: () => view, onCue: (fn) => (fns.add(fn), () => fns.delete(fn)) };
  // StrictMode と同じく、作ってすぐ壊してから作り直す
  createStage(host, source, theme)();
  const destroy = createStage(host, source, theme);
  Object.assign(window, { stage: { view, cue: (c: StageCue) => fns.forEach((f) => f(c)), destroy, listeners: fns } });
}
