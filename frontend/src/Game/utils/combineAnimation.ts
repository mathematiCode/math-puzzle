/**
 * Transient hand-off for the combine "two colors, then fade" animation.
 *
 * When two tray pieces combine, the result is a single piece in the stationary
 * piece's color. To show the merge rather than snap to it, the combine handler
 * records — keyed by the new piece's id — the dragged half's color and where it
 * sits within the combined piece. The new piece's component consumes it on mount
 * and briefly paints that half in the dragged colour before fading it into the
 * stationary colour, so the pair reads as "two became one".
 *
 * Like splitAnimation, this is a one-shot side channel (not React state): it
 * carries a value across a single re-render and must not trigger renders. Each
 * entry is peeked at mount and then consumed exactly once.
 */
import { CombineOrientation } from '../../types/piece';

export type CombineFade = {
  /** The dragged piece's colour, painted over its half before fading out. */
  color: string;
  orientation: CombineOrientation;
  /** Which half of the combined piece the dragged piece became. */
  side: 'start' | 'end';
  /** The dragged piece's own unit dimensions, so its half is drawn as a grid
   *  (same cell size as the combined piece) rather than a solid block. */
  width: number;
  height: number;
};

const fades = new Map<string, CombineFade>();

export function registerCombineFade(pieceId: string, fade: CombineFade): void {
  fades.set(pieceId, fade);
}

/** Read the fade for this id without removing it (safe to call during render). */
export function peekCombineFade(pieceId: string): CombineFade | null {
  return fades.get(pieceId) ?? null;
}

/** Remove the fade for this id (call once, from an effect, after mount). */
export function consumeCombineFade(pieceId: string): void {
  fades.delete(pieceId);
}
