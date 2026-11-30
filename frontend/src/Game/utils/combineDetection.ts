import { CombineOrientation, Piece } from '../../types/piece';
import { canCombine } from './piece';

/** A piece together with its on-screen rectangle (viewport coords). */
export interface PieceRect {
  piece: Piece;
  rect: { left: number; top: number; width: number; height: number };
}

export interface CombineCandidate {
  targetId: string;
  orientation: CombineOrientation;
  /**
   * Which side of the target the dragged piece attaches to, for the preview:
   * 'end' = right (horizontal) or bottom (vertical); 'start' = left or top.
   * The merged result is identical either way; this only positions the ghost.
   */
  side: 'start' | 'end';
}

// How close (as a fraction of one unit) the dragged piece must be to a target's
// facing edge to register a combine, and how far past flush it may overlap.
const GAP_BEFORE_TOUCH = 0.8; // may hover this far short of touching
const OVERLAP_PAST_FLUSH = 0.6; // may push this far past the flush position
const PERP_MISALIGN = 0.8; // allowed misalignment on the perpendicular axis

const center = (start: number, length: number) => start + length / 2;

/**
 * Find the best piece to combine the dragged piece with, given its live rect and
 * the rects of the other tray pieces. Mirrors the agreed UX: the direction from
 * the target's center to the dragged piece's center picks the orientation (drag
 * to the side -> side by side; drag above/below -> stacked), and that orientation
 * must be *valid* (matching heights for side-by-side, matching widths for stacked)
 * for the pair to light up. Returns the closest-to-flush valid candidate, or null
 * when nothing lines up (which is itself the "can't combine" signal: no glow).
 */
export function findCombineCandidate(
  dragged: Piece,
  draggedRect: PieceRect['rect'],
  targets: PieceRect[]
): CombineCandidate | null {
  // Pixels per board unit, inferred from the dragged piece's own rect.
  const unit =
    dragged.width > 0 ? draggedRect.width / dragged.width : draggedRect.width;
  if (!Number.isFinite(unit) || unit <= 0) return null;

  const bcx = center(draggedRect.left, draggedRect.width);
  const bcy = center(draggedRect.top, draggedRect.height);

  let best: (CombineCandidate & { gap: number }) | null = null;

  const sideOf = (delta: number): 'start' | 'end' =>
    delta >= 0 ? 'end' : 'start';

  for (const { piece: target, rect } of targets) {
    if (target.id === dragged.id) continue;

    const acx = center(rect.left, rect.width);
    const acy = center(rect.top, rect.height);
    const dx = bcx - acx;
    const dy = bcy - acy;

    // The dragged piece's dominant direction from the target picks orientation.
    const orientation: CombineOrientation =
      Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
    if (!canCombine(target, dragged, orientation)) continue;

    // Gap between the facing edges along the join axis (0 = flush, negative =
    // overlapping past flush), and misalignment on the perpendicular axis.
    const gap =
      orientation === 'horizontal'
        ? Math.abs(dx) - (rect.width + draggedRect.width) / 2
        : Math.abs(dy) - (rect.height + draggedRect.height) / 2;
    const perpMiss = orientation === 'horizontal' ? Math.abs(dy) : Math.abs(dx);

    if (gap > GAP_BEFORE_TOUCH * unit) continue;
    if (gap < -OVERLAP_PAST_FLUSH * unit) continue;
    if (perpMiss > PERP_MISALIGN * unit) continue;

    if (!best || gap < best.gap) {
      const side = orientation === 'horizontal' ? sideOf(dx) : sideOf(dy);
      best = { targetId: target.id, orientation, side, gap };
    }
  }

  return best
    ? { targetId: best.targetId, orientation: best.orientation, side: best.side }
    : null;
}
