// @ts-nocheck
import { useState, useLayoutEffect, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDraggable } from '@dnd-kit/core';
import Rectangle from '../Rectangle';
import ActionsToolbarPopover from '../ActionsToolbar/ActionsToolbarPopover';
import CutOverlay from './CutOverlay';
import { motion, useAnimate } from 'motion/react';
import { useSelectedPiece } from '../../context/SelectedPiece';
import { useCuttingPiece } from '../../context/CuttingPiece';
import { useCutGridReveal } from '../../context/CutGridReveal';
import { usePiecesInPlay } from '../../context/PiecesInPlay';
import { Piece } from '../../types/piece';
import { pieceTestId } from '../utils/piece';
import { consumeSplitOrigin, hasSplitOrigin } from '../utils/splitAnimation';
import { consumeCombineFade, peekCombineFade } from '../utils/combineAnimation';
import { consumeResetOrigin, hasResetOrigin } from '../utils/resetAnimation';
import styled from 'styled-components';
import { mergeRefs } from '@chakra-ui/react';
import Hotjar from '@hotjar/browser';

const InitialPuzzlePiece = ({
  piece,
  isRotating,
  setIsRotating,
  isExample = false,
  isActive = false,
  isReturning = false,
  setActivePiece,
}: {
  piece: Piece;
  isRotating: boolean;
  setIsRotating: (isRotating: boolean) => void;
  isExample?: boolean;
  isActive?: boolean;
  isReturning?: boolean;
  setActivePiece: (piece: Piece) => void;
}) => {
  const { selectedPiece, setSelectedPiece } = useSelectedPiece();
  const { cuttingPieceId } = useCuttingPiece();
  const { revealedIds } = useCutGridReveal();
  // Show the grid while this piece is being cut, and on the fresh halves until
  // they've finished separating (then it fades out via the cell border transition).
  const revealGrid =
    cuttingPieceId === piece.id || revealedIds.has(piece.id);
  const [scope, animate] = useAnimate();
  const { updateDimensions } = usePiecesInPlay();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: piece.id,
  });
  const refs = mergeRefs(scope, setNodeRef);

  // Cut glide: when this piece is the right/bottom half of a just-cut piece, it
  // lands in a new tray slot nowhere near where that half sat inside the
  // original. Glide it in with an in-place FLIP transform so it doesn't pop into
  // place ([[splitAnimation]]). While gliding we turn off framer's
  // layout/layoutId for this element so it doesn't fight the FLIP transform.
  // Both endpoints are inside the tray, so animating the real element in place
  // is fine here.
  const [isGliding, setIsGliding] = useState(() => hasSplitOrigin(piece.id));
  // consumeSplitOrigin is one-shot (destructive). StrictMode runs the effect
  // twice on mount (setup → cleanup → setup); capture the origin into a ref on
  // the first pass so the second pass re-reads the same value instead of
  // getting null, which previously left the effect's inline `transition:
  // transform` style stranded on the node with no listener to clear it — that
  // lingering CSS transition then fought framer-motion's rotation and made this
  // piece (the right/bottom cut half) rotate janky (issue #138).
  const splitOriginRef = useRef<{ captured: boolean; origin: ReturnType<typeof consumeSplitOrigin> }>({
    captured: false,
    origin: null,
  });
  useLayoutEffect(() => {
    if (!splitOriginRef.current.captured) {
      splitOriginRef.current = {
        captured: true,
        origin: consumeSplitOrigin(piece.id),
      };
    }
    const origin = splitOriginRef.current.origin;
    const el = scope.current;
    if (!origin || !el) {
      setIsGliding(false);
      return;
    }
    // Measure the node's natural (untransformed) position. Clearing any inline
    // transform first keeps the measurement correct on StrictMode's second pass,
    // where a transform from the first pass may still be applied.
    el.style.transition = 'none';
    el.style.transform = '';
    const rect = el.getBoundingClientRect();
    const dx = origin.left - rect.left;
    const dy = origin.top - rect.top;
    if (!dx && !dy) {
      setIsGliding(false);
      return;
    }
    // FLIP: jump to the origin with no transition, then ease back to natural
    // position (translate 0). Slower than the sibling reflow so it reads clearly.
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    void el.offsetWidth; // force the starting transform to take effect
    el.style.transition = 'transform 0.6s ease-in-out';
    el.style.transform = 'translate(0px, 0px)';
    let finished = false;
    const finish = (event?: TransitionEvent) => {
      // Ignore transitionend bubbling up from the inner Rectangle's own
      // transitions; only our own transform transition should end the glide.
      if (event && (event.target !== el || event.propertyName !== 'transform')) {
        return;
      }
      if (finished) return;
      finished = true;
      el.removeEventListener('transitionend', finish);
      clearTimeout(timer);
      // Always clear the inline styles so no stale `transition: transform` is
      // left behind to fight a later rotation animation on this same node.
      el.style.transition = '';
      el.style.transform = '';
      setIsGliding(false);
    };
    el.addEventListener('transitionend', finish);
    // Safety net in case transitionend never fires (e.g. interrupted layout).
    const timer = setTimeout(finish, 800);
    return () => {
      el.removeEventListener('transitionend', finish);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If this piece was just produced by a combine, briefly paint the dragged
  // half in its original colour, then fade it into this (stationary) piece's
  // colour — so the merge reads as "two became one" instead of snapping to one.
  // Peeked at mount (pure), consumed once in an effect, and removed when done.
  const [combineFade] = useState(() => peekCombineFade(piece.id));
  const [fadeDone, setFadeDone] = useState(false);
  useEffect(() => {
    consumeCombineFade(piece.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset flight: after a level reset, this piece "flies" from where it sat on
  // the board back to its tray slot (issue #31). Unlike the cut glide, this
  // flight crosses over the board, so animating the real in-place tray element
  // would be clipped by the tray's overflow and painted under the board — and
  // lifting the tray to escape that disturbs the tray's own layout animations
  // (the stretch regression). Instead we keep the real tray piece exactly as an
  // un-animated reset would render it (fully laid out, just hidden) and fly a
  // throwaway clone in a portal above everything. This leaves the tray's layout
  // untouched, so the remaining pieces behave identically to a normal reset.
  const resetKey = pieceTestId(piece);
  const [isFlying, setIsFlying] = useState(() => hasResetOrigin(resetKey));
  const [resetFlight, setResetFlight] = useState(null);
  // consumeResetOrigin is one-shot (destructive), but StrictMode runs effects
  // twice on mount; this guard makes the setup run exactly once so the second
  // pass can't read a now-empty origin and un-hide the piece mid-flight.
  const flightInitRef = useRef(false);
  useLayoutEffect(() => {
    if (flightInitRef.current) return;
    flightInitRef.current = true;
    if (!isFlying) return;
    const origin = consumeResetOrigin(resetKey);
    const el = scope.current;
    if (!origin || !el) {
      setIsFlying(false);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (origin.left === rect.left && origin.top === rect.top) {
      setIsFlying(false);
      return;
    }
    setResetFlight({ origin, dest: { left: rect.left, top: rect.top } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePieceSelected() {
    setSelectedPiece(piece);
    setActivePiece(piece);
    Hotjar.event(
      `initial piece selected width:${piece.width} height:${piece.height}`
    );
  }

  async function runRotationAnimation(selectedPiece) {
    setIsRotating(true);
    try {
      await animate(
        scope.current,
        { rotate: 90 },
        { type: 'spring', stiffness: 150, damping: 11 }
      );
      // Use the current piece dimensions from the piece prop instead of selectedPiece
      updateDimensions(piece.id, piece.height, piece.width);
      await animate(scope.current, { rotate: 0 }, { duration: 0 });
    } finally {
      setIsRotating(false);
    }
    Hotjar.event('rotation');
  }

  const isSelected = selectedPiece?.id === piece.id;

  return (
    <>
    <ActionsToolbarPopover runRotationAnimation={runRotationAnimation}>
      <InitialPieceWrapper
        ref={refs}
        {...listeners}
        {...attributes}
        onClick={handlePieceSelected}
        data-testid={pieceTestId(piece)}
        data-piece-id={piece.id}
        isDragging={(isDragging && isSelected) || isReturning || isFlying}
        layout={!isGliding && !isRotating && !isDragging}
        {...(!isGliding && !(isRotating && isSelected)
          ? { layoutId: piece.id }
          : {})}
      >
        <Rectangle
          width={piece.width}
          height={piece.height}
          unitSize={
            window.innerWidth >= 750 || isActive || isDragging ? 1 : 0.7
          }
          color={piece.color}
          isMotion={true}
          layout={!isRotating}
          isSelected={isSelected}
          isExample={isExample}
          showDimensions={!isExample}
          revealGrid={revealGrid}
        />
        {combineFade && !fadeDone ? (
          <CombineColorFade
            data-testid="combine-color-fade"
            style={combineFadeAnchor(combineFade)}
            onAnimationEnd={() => setFadeDone(true)}
          >
            {/* Draw the dragged half as a grid (same cell size as the combined
                piece) so the grid lines stay visible the whole time — only the
                fill colour fades. boxShadow is cleared so it doesn't double up. */}
            <Rectangle
              width={combineFade.width}
              height={combineFade.height}
              unitSize={window.innerWidth >= 750 || isActive ? 1 : 0.7}
              color={combineFade.color}
              style={{ boxShadow: 'none' }}
            />
          </CombineColorFade>
        ) : null}
      </InitialPieceWrapper>
    </ActionsToolbarPopover>
    {cuttingPieceId === piece.id ? (
      <CutOverlay piece={piece} targetRef={scope} />
    ) : null}
    {resetFlight ? (
      <ResetFlightPiece
        piece={piece}
        origin={resetFlight.origin}
        dest={resetFlight.dest}
        onDone={() => {
          setResetFlight(null);
          setIsFlying(false);
        }}
      />
    ) : null}
    </>
  );
};

// A throwaway clone of a piece that "flies" from the board back to its tray slot
// after a reset (issue #31). Rendered in a portal on top of everything so it is
// never clipped by the tray or hidden behind the board, and positioned with
// `fixed` so it shares the viewport coordinate space of the captured origin and
// the measured destination. The real tray piece stays hidden until onDone.
function ResetFlightPiece({ piece, origin, dest, onDone }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      onDone();
      return;
    }
    const dx = origin.left - dest.left;
    const dy = origin.top - dest.top;
    // FLIP: start at the board position, then ease into the tray slot.
    el.style.transition = 'none';
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    void el.offsetWidth; // commit the starting transform before transitioning
    el.style.transition = 'transform 0.6s ease-in-out';
    el.style.transform = 'translate(0px, 0px)';
    let finished = false;
    const finish = (event) => {
      // Ignore transitionend bubbling up from the inner Rectangle's own
      // transitions; only our transform transition should end the flight.
      if (event && (event.target !== el || event.propertyName !== 'transform')) {
        return;
      }
      if (finished) return;
      finished = true;
      el.removeEventListener('transitionend', finish);
      clearTimeout(timer);
      onDone();
    };
    el.addEventListener('transitionend', finish);
    // Safety net in case transitionend never fires (e.g. interrupted layout).
    const timer = setTimeout(finish, 800);
    return () => {
      el.removeEventListener('transitionend', finish);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: dest.left,
        top: dest.top,
        zIndex: 1000,
        pointerEvents: 'none',
        border: '2px solid black',
        lineHeight: 0,
        willChange: 'transform',
      }}
    >
      <Rectangle
        width={piece.width}
        height={piece.height}
        unitSize={window.innerWidth >= 750 ? 1 : 0.7}
        color={piece.color}
      />
    </div>,
    document.body
  );
}

export const InitialPieceWrapper = styled(motion.button)`
  visibility: ${({ isDragging }) => (isDragging ? 'hidden' : 'visible')};
  position: relative;
  border: none;
  z-index: 2;
  border: 2px solid black;
  margin: 0;
  &:active {
    cursor: grab;
  }
`;

// How long the merged piece shows both colours before the dragged half fades.
const COMBINE_FADE_HOLD_MS = 450;
const COMBINE_FADE_MS = 650;

// Which corner of the combined piece the dragged half sits in. The half is
// drawn by a Rectangle (which sizes itself), so we only need to anchor it — it
// then lines up cell-for-cell with the combined grid's matching edge.
function combineFadeAnchor(fade) {
  if (fade.orientation === 'horizontal') {
    return fade.side === 'end' ? { top: 0, right: 0 } : { top: 0, left: 0 };
  }
  return fade.side === 'end' ? { bottom: 0, left: 0 } : { top: 0, left: 0 };
}

const CombineColorFade = styled.div`
  position: absolute;
  pointer-events: none;
  z-index: 3;
  line-height: 0;
  animation: combineColorFade ${COMBINE_FADE_HOLD_MS + COMBINE_FADE_MS}ms ease-in
    forwards;

  @keyframes combineColorFade {
    0%,
    ${(COMBINE_FADE_HOLD_MS / (COMBINE_FADE_HOLD_MS + COMBINE_FADE_MS)) * 100}% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
`;

InitialPuzzlePiece.displayName = 'InitialPuzzlePiece';

export default InitialPuzzlePiece;
