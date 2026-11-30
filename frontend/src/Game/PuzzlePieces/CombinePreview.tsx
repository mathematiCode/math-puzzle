import { useCallback, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import { Piece } from '../../types/piece';
import { CombineCandidate } from '../utils/combineDetection';
import { usePiecesInPlay } from '../../context/PiecesInPlay';

type Rect = { left: number; top: number; width: number; height: number };

/**
 * The "snap-flush" indicator shown while a tray piece is dragged near another
 * tray piece it can combine with. It renders the merged rectangle's outline
 * anchored flush against the stationary (target) piece — glowing, with the new
 * half filled by a translucent ghost and the shared seam highlighted — so the
 * player can see exactly what dropping now would produce. Rendered in a portal
 * so it is never clipped by the tray's overflow. When no candidate exists the
 * parent renders nothing, and that absence is the "can't combine" signal.
 */
function CombinePreview({
  candidate,
  draggedPiece,
}: {
  candidate: CombineCandidate;
  draggedPiece: Piece;
}) {
  const { piecesInPlay } = usePiecesInPlay();
  const target = piecesInPlay.find(p => p.id === candidate.targetId);
  const [rect, setRect] = useState<Rect | null>(null);

  const measure = useCallback(() => {
    const node = document.querySelector<HTMLElement>(
      `[data-piece-id="${candidate.targetId}"]`
    );
    if (!node) {
      setRect(null);
      return;
    }
    const box = node.getBoundingClientRect();
    setRect({
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    });
  }, [candidate.targetId]);

  useLayoutEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  if (!rect || !target) return null;

  // Pixels per unit from the target's measured rect, so the ghost half matches
  // the real piece's on-screen scale regardless of unit size.
  const unit = target.width > 0 ? rect.width / target.width : rect.width;
  const { orientation, side } = candidate;

  const draggedW = draggedPiece.width * unit;
  const draggedH = draggedPiece.height * unit;

  // Combined outline box and the ghost (dragged) half's offset within it.
  let box: Rect;
  let ghost: Rect;
  let seam: { horizontal: boolean; offset: number };

  if (orientation === 'horizontal') {
    const totalWidth = rect.width + draggedW;
    const left = side === 'end' ? rect.left : rect.left - draggedW;
    box = { left, top: rect.top, width: totalWidth, height: rect.height };
    const ghostLeft = side === 'end' ? rect.width : 0;
    ghost = { left: ghostLeft, top: 0, width: draggedW, height: rect.height };
    seam = { horizontal: false, offset: side === 'end' ? rect.width : draggedW };
  } else {
    const totalHeight = rect.height + draggedH;
    const top = side === 'end' ? rect.top : rect.top - draggedH;
    box = { left: rect.left, top, width: rect.width, height: totalHeight };
    const ghostTop = side === 'end' ? rect.height : 0;
    ghost = { left: 0, top: ghostTop, width: rect.width, height: draggedH };
    seam = {
      horizontal: true,
      offset: side === 'end' ? rect.height : draggedH,
    };
  }

  return createPortal(
    <Outline
      data-testid="combine-preview"
      style={{
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      }}
    >
      <Ghost
        style={{
          left: ghost.left,
          top: ghost.top,
          width: ghost.width,
          height: ghost.height,
          backgroundColor: draggedPiece.color,
        }}
      />
      <Seam
        data-testid="combine-seam"
        $horizontal={seam.horizontal}
        style={
          seam.horizontal
            ? { top: seam.offset }
            : { left: seam.offset }
        }
      />
    </Outline>,
    document.body
  );
}

const Outline = styled.div`
  position: fixed;
  pointer-events: none;
  z-index: 1400;
  border: 3px solid white;
  border-radius: 2px;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.55), 0 0 14px 4px rgba(255, 255, 255, 0.9);
`;

const Ghost = styled.div`
  position: absolute;
  opacity: 0.45;
`;

const Seam = styled.div<{ $horizontal: boolean }>`
  position: absolute;
  ${({ $horizontal }) =>
    $horizontal
      ? `
    left: 0;
    right: 0;
    height: 0;
    border-top: 4px solid white;
    transform: translateY(-2px);
    filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.95));
  `
      : `
    top: 0;
    bottom: 0;
    width: 0;
    border-left: 4px solid white;
    transform: translateX(-2px);
    filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.95));
  `}
`;

export default CombinePreview;
