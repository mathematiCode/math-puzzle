import { useState, useEffect, useRef, useCallback } from 'react';
import levels from './levels.json' with { type: 'json' };
import InitialPuzzlePiece from './PuzzlePieces/InitialPuzzlePiece';
import PieceOverlay from './PuzzlePieces/PieceOverlay';
import PiecePreview from './PuzzlePieces/PiecePreview';
import { CombineCandidate } from './utils/combineDetection';
import Board from './Board/Board';
import MaxPiecesIndicator from './MaxPiecesIndicator';
import PlacedPieces from './PlacedPieces';
import DragAndDropArea from './DragAndDropArea';
import LevelControls from './LevelControls';
import LevelCompleteModal from './LevelComplete';
import PieceLimitErrorModal from './PieceLimitError';
import { motion } from 'motion/react';
import styled from 'styled-components';
import { DragOverlay } from '@dnd-kit/core';
import type { Modifier } from '@dnd-kit/core';
import { Lock, RotateCcw } from 'lucide-react';
import { useCurrentLevel } from '../context/CurrentLevel';
import { useGameProgress } from '../context/GameProgress';
import { usePiecesInPlay } from '../context/PiecesInPlay';
import { useBoardSquares } from '../context/BoardSquares';
import { useResetLevel } from '../hooks/useResetLevel';
import { Piece } from '../types/piece';
import { isSample } from './utils/piece';
import { RETURN_TO_CONTAINER_DURATION } from './utils/utilities';

function Game() {
  const {
    currentLevel,
    levelPosition,
    } = useCurrentLevel();
  const [activePiece, setActivePiece] = useState<Piece | null>(null);
  const [previewLocation, setPreviewLocation] = useState<string | null>(null);
  // Id of a piece currently animating back into the initial pieces container
  // after being dropped there. While a piece is "returning" we keep its real
  // node hidden so only the animated DragOverlay copy is visible (issue #84).
  const [returningPieceId, setReturningPieceId] = useState<string | null>(null);
  // The tray piece (and orientation/side) the dragged piece would combine with
  // right now, or null. Written by DragAndDropArea's live detection and read
  // each frame by the DragOverlay snap modifier below, so the dragged piece
  // visibly snaps flush to the target as the combine indicator (issue #40).
  const combineCandidateRef = useRef<CombineCandidate | null>(null);

  // Snap the dragged piece's overlay flush against the combine target instead of
  // letting it follow the cursor, so the two pieces click together like magnets.
  // Only engages while a valid combine candidate exists; otherwise it returns the
  // cursor-follow transform untouched. Applied to the DragOverlay (not the
  // DndContext), so collision detection still tracks the real cursor position.
  const combineSnapModifier = useCallback<Modifier>(
    ({ transform, draggingNodeRect }) => {
      const candidate = combineCandidateRef.current;
      if (!candidate || !draggingNodeRect) return transform;
      const targetNode = document.querySelector<HTMLElement>(
        `[data-piece-id="${candidate.targetId}"]`
      );
      if (!targetNode) return transform;
      const t = targetNode.getBoundingClientRect();
      let left: number;
      let top: number;
      if (candidate.orientation === 'horizontal') {
        top = t.top;
        left = candidate.side === 'end' ? t.right : t.left - draggingNodeRect.width;
      } else {
        left = t.left;
        top = candidate.side === 'end' ? t.bottom : t.top - draggingNodeRect.height;
      }
      return {
        ...transform,
        x: left - draggingNodeRect.left,
        y: top - draggingNodeRect.top,
      };
    },
    []
  );
  const { gameProgress, isLevelCompleted, setModalShown } = useGameProgress();
 // const { handleLevelCheck } = useLevelCompletion();
  const { piecesInPlay } = usePiecesInPlay();
  const { checkIfPassedLevel } = useBoardSquares();
  const { resetCurrentLevel } = useResetLevel();
  // Number of playable puzzle pieces currently in use (tray + board), excluding
  // the instructions sample piece. Dynamic: splitting raises it, combining
  // lowers it. The allowed maximum per level is customizable in levels.json
  // (issue #143).
  const piecesInUse = piecesInPlay.filter(
    piece => piece.kind === 'puzzle'
  ).length;
  const maxPieces =
    levels[currentLevel].maxPieces ?? levels[currentLevel].pieces.length;
  const [isRotating, setIsRotating] = useState(false);
 // const [levelCompletedShown, setLevelCompletedShown] = useState(false);
  const levelCompletedShown = gameProgress[currentLevel]?.modalShown ?? false;
  const passedLevel = isLevelCompleted(currentLevel);
  // The lock banner only appears once the player tries to move a piece on an
  // already-completed level; it stays hidden otherwise. Reset whenever the
  // level changes so it doesn't carry over to another (possibly completed) level.
  const [showLockBanner, setShowLockBanner] = useState(false);
  useEffect(() => {
    setShowLockBanner(false);
  }, [currentLevel]);

  // The player covered the whole board but used more pieces than the level's
  // maximum, so the level didn't pass (see useLevelStatus). Show an error that
  // explains why and hints at combining pieces (issue #143). Dismissible; the
  // dismissal resets once the error condition clears or the level changes so it
  // can appear again next time they overfill.
  const boardFilled = checkIfPassedLevel();
  const overPieceLimit = piecesInUse > maxPieces;
  const [pieceLimitErrorDismissed, setPieceLimitErrorDismissed] =
    useState(false);
  useEffect(() => {
    if (!(boardFilled && overPieceLimit)) setPieceLimitErrorDismissed(false);
  }, [boardFilled, overPieceLimit]);
  useEffect(() => {
    setPieceLimitErrorDismissed(false);
  }, [currentLevel]);
  const showPieceLimitError =
    boardFilled && overPieceLimit && !passedLevel && !pieceLimitErrorDismissed;

  const handleCloseModal = () => {
    setModalShown(currentLevel);
  };

  const handleResetLevel = () => {
    resetCurrentLevel();
    setShowLockBanner(false);
  };


  return (
    <>
      <Main id='main' $isRotating={isRotating}>
      <DragAndDropArea data-testid='drag-and-drop-area'
        setActivePiece={setActivePiece}
        key={currentLevel}
        isRotating={isRotating}
        setIsRotating={setIsRotating}
        setPreviewLocation={setPreviewLocation}
        setReturningPieceId={setReturningPieceId}
        combineCandidateRef={combineCandidateRef}
          >
        <PiecesContainer data-testid='pieces-container' $currentLevel={currentLevel} $isRotating={isRotating} key={currentLevel}>
          {piecesInPlay.map((piece: Piece) => {
            if (piece.location != null) return null;
            // The instructions sample piece (and any halves from cutting it in
            // the How to Play modal) never belong in the tray.
            if (isSample(piece)) return null;
            return (
              <InitialPuzzlePiece
                piece={piece}
                isActive={activePiece?.id === piece.id}
                isReturning={returningPieceId === piece.id}
                isRotating={isRotating}
                setIsRotating={setIsRotating}
                key={piece.id}
                setActivePiece={setActivePiece}
              />
            );
          })}
              </PiecesContainer>
        <BoardWrapper data-testid='board-wrapper'>
          <MaxPiecesIndicator current={piecesInUse} max={maxPieces} />
          <BoardStack data-testid='board-stack'>
            <Board
              dimensions={levels[currentLevel].dimensions}
              boardSections={levels[currentLevel].boardSections}
            />
            <PlacedPieces
              piecesInPlay={piecesInPlay}
              isRotating={isRotating}
              setIsRotating={setIsRotating}
            />
            {activePiece && previewLocation && !isRotating ? (
              <PiecePreview piece={activePiece} location={previewLocation} />
            ) : null}
            {passedLevel ? (
              <LockInteractionLayer
                data-testid="level-locked-overlay"
                aria-hidden="true"
                onPointerDown={() => setShowLockBanner(true)}
              />
            ) : null}
          </BoardStack>
              </BoardWrapper>
        {/* Once a completed level is tapped, the "Level Complete / Reset"
            banner appears overlaid on the (now empty) tray area on the left. */}
        {passedLevel && showLockBanner ? (
          <LockBadgeOverlay data-testid="level-locked-banner">
            <LockBadge
              type="button"
              onClick={handleResetLevel}
              aria-label="Level complete and locked. Reset this level to play again."
              title="Reset this level to play again"
            >
              <LockBadgeTitle>
                <Lock aria-hidden="true" />
                <span>Level Complete</span>
              </LockBadgeTitle>
              <Divider aria-hidden="true" />
              <LockBadgeAction>
                <RotateCcw aria-hidden="true" />
                <span>Reset to play again</span>
              </LockBadgeAction>
            </LockBadge>
          </LockBadgeOverlay>
        ) : null}
        {activePiece && !isRotating ? (
          <DragOverlay
            modifiers={[combineSnapModifier]}
            dropAnimation={{
              duration: RETURN_TO_CONTAINER_DURATION,
              easing: 'ease',
            }}
          >
            <PieceOverlay piece={activePiece} />
          </DragOverlay>
              ) : null}
          </DragAndDropArea>
       </Main>
      <LevelControls
        levelPosition={levelPosition}
        isRotating={isRotating}
        setIsRotating={setIsRotating}
        setActivePiece={setActivePiece}
      />
        <LevelCompleteModal
          level={currentLevel + 1}
          completed={passedLevel}
          levelCompletedShown={levelCompletedShown}
          onClose={handleCloseModal}
        />
        <PieceLimitErrorModal
          open={showPieceLimitError}
          current={piecesInUse}
          max={maxPieces}
          onClose={() => setPieceLimitErrorDismissed(true)}
        />
        </>
  );
}

export const Main = styled.main<{ $isRotating?: boolean }>`
  display: grid;
  grid-template-columns: 60% 40%;
  grid-template-rows: 1fr 90px;
  align-items: start;
  gap: 70px;
  margin-inline: 40px;
  margin-bottom: 60px;
  height: 100%;
  width: 100cqw;
  max-width: 1600px;
  overflow-y: ${({ $isRotating }) => ($isRotating ? 'visible' : 'clip')};
  position: fixed;
  padding-bottom: 60px;

  @media (max-width: 750px) {
    grid-template-columns: 1fr;
    grid-template-rows: 30% 60% 10%;
    margin-inline: 10px;
    justify-items: center;
    align-items: center;
    gap: 20px;
  }

  @media (min-width: 1400px) {
    max-width: 1200px;
}
`;

export const BoardWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: min-content;
  padding-top: 15px;

  @media (max-width: 750px) {
    gap: 8px;
  }
`;

// Holds the board plus everything that overlays it (placed pieces, drag
// preview, dimension labels, lock layer/badge). Kept as its own positioned,
// isolated stacking context so the overlays line up with the board, now that the
// "Maximum Pieces" counter sits above it in BoardWrapper (issue #143).
export const BoardStack = styled.div`
  display: grid;
  width: min-content;
  position: relative;
  isolation: isolate;
  /* Reserve space above the board so the top-edge dimension labels (which sit
     just outside the board, issue #57) aren't clipped by Main's overflow. */
  padding-top: 34px;

  @media (max-width: 750px) {
    padding-top: 26px;
  }
`;

// Transparent layer over a completed board. It swallows the first interaction
// with the locked pieces and reveals the lock banner, so the player learns why
// the pieces won't move. It sits above the pieces but below the banner.
const LockInteractionLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 8;
  cursor: not-allowed;
`;

// Overlay that holds the "level locked" banner, spanning the left column where
// the tray of pieces sits. Once a level is completed the tray is empty, so the
// banner sits on top of that space, centered. Click-through everywhere except
// the banner itself.
const LockBadgeOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 40%;
  height: 65vh;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 20;

  @media (max-width: 750px) {
    right: 0;
    height: 30%;
  }
`;

// Clickable "level locked" indicator shown once a level is completed. Clicking
// it resets the level so the pieces can be moved again. Pieces are already
// drag-locked, so this is the in-context way to unlock, mirroring the Reset Game
// button. Centered within LockBadgeOverlay (over the former tray area).
export const LockBadge = styled.button`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 18px 40px;
  border: none;
  border-radius: 12px;
  background-color: hsl(38, 87%, 70%);
  color: black;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 0 14px 0 rgba(0, 0, 0, 0.5);
  animation: lockBadgeIn 0.2s ease-out;

  @keyframes lockBadgeIn {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  &:hover {
    background-color: hsl(38, 87%, 76%);
  }
  &:active {
    transform: scale(0.98);
  }
  &:focus-visible {
    outline: 3px solid hsl(200, 80%, 50%);
    outline-offset: 3px;
  }

  svg {
    flex-shrink: 0;
  }

  @media (max-width: 750px) {
    gap: 14px;
    padding: 14px 22px;
  }
`;

const LockBadgeTitle = styled.span`
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 22px;

  svg {
    width: 26px;
    height: 26px;
  }

  @media (max-width: 750px) {
    font-size: 18px;
    svg {
      width: 20px;
      height: 20px;
    }
  }
`;

const LockBadgeAction = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  color: rgba(0, 0, 0, 0.7);

  svg {
    width: 22px;
    height: 22px;
  }

  @media (max-width: 750px) {
    font-size: 16px;
    svg {
      width: 18px;
      height: 18px;
    }
  }
`;

const Divider = styled.span`
  width: 1px;
  align-self: stretch;
  background-color: rgba(0, 0, 0, 0.3);
`;

export const PiecesContainer = styled(motion.div).attrs({
  layout: true,
})<{ $currentLevel: number; $isRotating?: boolean }>`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: start;
  gap: calc(var(--sizeOfEachUnit) / 2);
  overflow: ${({ $isRotating }) => ($isRotating ? 'visible' : 'hidden auto')};
  max-height:  65vh;
  height: fit-content;
  padding-top: 10px;
  line-height: 0;
  margin-inline: 10px;
  padding: 18px;
  background-color: transparent;

  @media (max-width: 750px) {
    max-height: 40vh;
    height: fit-content;
    align-items: center;
    justify-content: space-around;
    margin-inline: 0px;
  }
`;

export default Game;
