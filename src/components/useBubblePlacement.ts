import { useLayoutEffect, useState, type RefObject } from 'react';

export interface BubblePlacement {
  /** px, relative to the scene */
  left: number;
  top: number;
  /** Pointer position inside the bubble, in % of its width */
  pointerAt: number;
}

/** Space between the bubble's pointer tip and the head (pointer is ~11px tall). */
const GAP = 16;
/** Minimum distance to the scene edges. */
const EDGE = 6;
/** Re-render only when the bubble moved at least this far. */
const MIN_CHANGE = 0.75;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** The dino's head (or the egg) inside the sprite – whatever is highest and should stay visible. */
function findTarget(sprite: HTMLElement): Element | null {
  return sprite.querySelector('.head') ?? sprite.querySelector('.egg') ?? sprite.querySelector('svg');
}

/**
 * Places the speech bubble above the dino's *actual* head position, measured
 * every frame, so it fits every species, stage and pose (also while walking).
 * If there is not enough room above the head, the bubble moves to the side
 * instead of covering it.
 */
export function useBubblePlacement(
  active: boolean,
  sceneRef: RefObject<HTMLElement | null>,
  spriteRef: RefObject<HTMLElement | null>,
  bubbleRef: RefObject<HTMLElement | null>,
): BubblePlacement | null {
  const [placement, setPlacement] = useState<BubblePlacement | null>(null);

  useLayoutEffect(() => {
    if (!active) return;
    let frame = 0;
    let last: BubblePlacement | null = null;

    const update = () => {
      frame = requestAnimationFrame(update);
      const scene = sceneRef.current;
      const sprite = spriteRef.current;
      const bubble = bubbleRef.current;
      const target = sprite && findTarget(sprite);
      if (!scene || !bubble || !target) return;

      const s = scene.getBoundingClientRect();
      const head = target.getBoundingClientRect();
      const width = bubble.offsetWidth;
      const height = bubble.offsetHeight;
      const headLeft = head.left - s.left;
      const headRight = head.right - s.left;
      const headX = (headLeft + headRight) / 2;
      const headTop = head.top - s.top;
      const maxLeft = s.width - width - EDGE;

      let top = headTop - GAP - height;
      let left = clamp(headX - width / 2, EDGE, maxLeft);
      if (top < EDGE) {
        // Not enough sky above the head → park the bubble next to it.
        top = EDGE;
        left = headX > s.width / 2 ? clamp(headLeft - width - 4, EDGE, maxLeft) : clamp(headRight + 4, EDGE, maxLeft);
      }
      const pointerAt = clamp(((headX - left) / width) * 100, 10, 90);

      const next = { left, top, pointerAt };
      if (
        !last ||
        Math.abs(last.left - left) > MIN_CHANGE ||
        Math.abs(last.top - top) > MIN_CHANGE ||
        Math.abs(last.pointerAt - pointerAt) > MIN_CHANGE
      ) {
        last = next;
        setPlacement(next);
      }
    };

    update();
    return () => {
      cancelAnimationFrame(frame);
      // Next bubble starts hidden again until it has been measured.
      setPlacement(null);
    };
  }, [active, sceneRef, spriteRef, bubbleRef]);

  return active ? placement : null;
}
