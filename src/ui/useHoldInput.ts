import { useEffect, useRef, type PointerEvent } from 'react';
import type { Session } from '../app/session';

/** 画面を押している間だけサボる。最初に触れた指だけを追い、離れたら必ず仕事に戻す */
export function useHoldInput(session: Session, enabled: boolean) {
  const pointer = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || (e.target as HTMLElement).closest?.('button, input')) return;
      e.preventDefault();
      if (e.repeat) return;
      session.nextTrack();
      session.press();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') session.release();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      pointer.current = null;
      session.release();
    };
  }, [session, enabled]);

  const end = (e: PointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    session.release();
  };

  return {
    onPointerDown: (e: PointerEvent) => {
      if (!enabled || e.button !== 0 || pointer.current !== null) return;
      if ((e.target as HTMLElement).closest('[data-ui]')) return;
      if ((e.target as HTMLElement).closest('[data-sabori]')) session.nextTrack();
      pointer.current = e.pointerId;
      // 指が画面の外へ出ても、離したことを確実に受け取る
      e.currentTarget.setPointerCapture(e.pointerId);
      session.press();
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
    onContextMenu: (e: { preventDefault(): void }) => {
      if (enabled) e.preventDefault();
    },
  };
}
