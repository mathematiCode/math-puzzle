import { useBoardSquares } from '../context/BoardSquares';
import { useGameProgress } from '../context/GameProgress';
import { usePiecesInPlay } from '../context/PiecesInPlay';
import { useCurrentLevel } from '../context/CurrentLevel';
import { useCallback } from 'react';
import levels from '../Game/levels.json' with { type: 'json' };

export function useLevelStatus() {
  const { getUnstablePieces, countEmptySquares } = useBoardSquares();
  const { setLevelCompleted } = useGameProgress();
  const { currentLevel } = useCurrentLevel();
  const { piecesInPlay } = usePiecesInPlay();

  const checkAndHandleLevelStatus = useCallback(() => {
    const unstablePieces = getUnstablePieces();
    // A filled board only counts as passed if the player is within the level's
    // piece budget (issue #143). If they covered the board but used too many
    // pieces, the level is NOT passed — GameInterface shows a hint to combine
    // pieces instead.
    const piecesInUse = piecesInPlay.filter(
      piece => piece.kind === 'puzzle'
    ).length;
    const maxPieces =
      levels[currentLevel].maxPieces ?? levels[currentLevel].pieces.length;
    const isLevelPassed =
      unstablePieces.length === 0 &&
      countEmptySquares() === 0 &&
      piecesInUse <= maxPieces;
    if (isLevelPassed) {
      setLevelCompleted(currentLevel, piecesInPlay);
    }
  }, [
    getUnstablePieces,
    countEmptySquares,
    currentLevel,
    piecesInPlay,
    setLevelCompleted,
  ]);

  return { checkAndHandleLevelStatus };
}
