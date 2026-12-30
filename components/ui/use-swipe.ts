"use client";

import * as React from "react";

/** Touch handlers for a horizontal swipe; mostly-vertical drags are ignored. */
export function useSwipe(onSwipe: (direction: "prev" | "next") => void) {
  const start = React.useRef<{ x: number; y: number } | null>(null);

  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = t ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const from = start.current;
      const t = e.changedTouches[0];
      start.current = null;
      if (!from || !t) return;
      const dx = t.clientX - from.x;
      if (Math.abs(dx) <= 45 || Math.abs(dx) < Math.abs(t.clientY - from.y)) {
        return;
      }
      onSwipe(dx < 0 ? "next" : "prev");
    },
  };
}
