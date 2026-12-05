// @ts-nocheck
import { useState, useLayoutEffect, useEffect } from 'react';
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

  // If this piece was just produced by a cut (the right/bottom half), glide it
  // from where that half sat inside the original piece into its new tray slot
  // instead of letting it pop into place. While gliding we turn off framer's
  // layout/layoutId for this element so it doesn't fight the FLIP transform.
  const [isGliding, setIsGliding] = useState(() => hasSplitOrigin(piece.id));
  useLayoutEffect(() => {
    const origin = consumeSplitOrigin(piece.id);
    const el = scope.current;
    if (!origin || !el) {
      setIsGliding(false);
      return;
    }
    const rect = el.getBoundingClientRect();
    const dx = origin.left - rect.left;
    const dy = origin.top - rect.top;
    if (!dx && !dy) {
      setIsGliding(false);
      return;
    }
    // FLIP: jump to the origin with no transition, then ease back to natural
    // position (translate 0). Slower than the sibling reflow so it reads clearly.
    el.style.transition = 'none';
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    void el.offsetWidth; // force the starting transform to take effect
    el.style.transition = 'transform 0.6s ease-in-out';
    el.style.transform = 'translate(0px, 0px)';
    const handleEnd = () => {
      el.removeEventListener('transitionend', handleEnd);
      el.style.transition = '';
      el.style.transform = '';
      setIsGliding(false);
    };
    el.addEventListener('transitionend', handleEnd);
    return () => el.removeEventListener('transitionend', handleEnd);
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
        isDragging={(isDragging && isSelected) || isReturning}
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
    </>
  );
};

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
