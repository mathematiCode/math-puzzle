import { useCallback } from 'react';
import { usePiecesInPlay } from '../context/PiecesInPlay';
import { useBoardSquares } from '../context/BoardSquares';
import { useGameProgress } from '../context/GameProgress';
import { useCurrentLevel } from '../context/CurrentLevel';
import { captureResetOrigins } from '../Game/utils/resetAnimation';

/**
 * Resets the current level back to its initial, unsolved state: the pieces,
 * the board squares, and the saved progress (which clears the `completed` flag,
 * re-enabling dragging and the piece actions toolbar). Shared by the Reset Game
 * button and the "level complete" lock badge so both behave identically.
 */
export function useResetLevel() {
  const { resetPieces } = usePiecesInPlay();
  const { resetBoardSquares } = useBoardSquares();
  const { resetLevel } = useGameProgress();
  const { currentLevel } = useCurrentLevel();

  const resetCurrentLevel = useCallback(() => {
    // Snapshot where every placed piece currently sits before we rebuild the
    // pieces, so each rebuilt tray piece can glide back from the board instead
    // of popping into place (issue #31). Must run while the board pieces are
    // still mounted, i.e. before resetPieces().
    captureResetOrigins();
    resetPieces();
    resetBoardSquares(currentLevel);
    resetLevel(currentLevel);
  }, [resetPieces, resetBoardSquares, resetLevel, currentLevel]);

  return { resetCurrentLevel };
}
