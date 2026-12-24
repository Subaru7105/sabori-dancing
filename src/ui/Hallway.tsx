import { useEffect, useRef } from 'react';
import type { Session } from '../app/session';
import { themeOf, type ThemeId } from '../config/themes';
import { createHallway, HALL_HEIGHT, HALL_WIDTH } from '../game/render/hallway';
import { useText } from './text';

/** 部屋を出た上司の様子が見える小窓 */
export function Hallway({ session, theme }: { session: Session; theme: ThemeId }) {
  const t = useText();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => createHallway(canvas.current!, session, theme), [session, theme]);
  return (
    <div className="hallway">
      <canvas ref={canvas} width={HALL_WIDTH} height={HALL_HEIGHT} role="img" aria-label={t.hallwayView(themeOf(theme, t.lang))} />
      <span>{t.hallway}</span>
    </div>
  );
}
