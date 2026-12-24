import { useRef, type PointerEvent } from 'react';

const DISTANCE = 40;

/** 横方向のスワイプ。縦の動きはブラウザに任せ、下に引いて更新できるようにする */
export function useSwipe(onSwipe: (direction: 'left' | 'right') => void) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (!e.isPrimary || (e.target as HTMLElement).closest('[data-ui], input')) return;
      from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: PointerEvent) => {
      const start = from.current;
      from.current = null;
      if (start?.id !== e.pointerId) return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) < DISTANCE || Math.abs(dx) < Math.abs(e.clientY - start.y) * 1.5) return;
      onSwipe(dx < 0 ? 'left' : 'right');
    },
    onPointerCancel: () => {
      from.current = null;
    },
  };
}
