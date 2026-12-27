'use client';

import { useRef } from 'react';

// One width for the drawer AND for how far the page is pushed.
export const DRAWER_W = 'min(78vw, 300px)';
export const PUSH_EASE = 'cubic-bezier(.2,.8,.2,1)';
export const PUSH_MS = 340;

// Swipe left to close.
export function useSwipeToClose(onClose) {
  const start = useRef(null);
  return {
    onTouchStart(e) {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd(e) {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x;
      const dy = Math.abs(t.clientY - start.current.y);
      start.current = null;
      if (dx < -55 && dy < 70) onClose();
    },
  };
}
