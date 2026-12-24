import { useRef, type MouseEvent, type PointerEvent } from 'react';

const DISTANCE = 40;
/** これより動いたら、タップとはみなさない */
const SLOP = 10;

interface Actions {
  onSwipe: (direction: 'left' | 'right') => void;
  /** ボタンなどの部品以外を、動かさずに押したとき */
  onTap: () => void;
}

/** タイトル画面のタップと横スワイプ。縦の動きはブラウザに任せ、下に引いて更新できるようにする */
export function useSwipe({ onSwipe, onTap }: Actions) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const moved = useRef(false);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (!e.isPrimary) return;
      moved.current = false;
      if ((e.target as HTMLElement).closest('[data-ui], input')) return;
      from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: PointerEvent) => {
      const start = from.current;
      from.current = null;
      if (start?.id !== e.pointerId) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      moved.current = Math.hypot(dx, dy) > SLOP;
      if (Math.abs(dx) < DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      onSwipe(dx < 0 ? 'left' : 'right');
    },
    onPointerCancel: () => {
      from.current = null;
    },
    // 音を出す許可は click なら確実に得られる
    onClick: (e: MouseEvent) => {
      if (!moved.current && !(e.target as HTMLElement).closest('[data-ui], button, input, a')) onTap();
    },
  };
}
