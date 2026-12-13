import { Tooltip } from 'antd';
import { motion } from 'motion/react';
import * as Popover from '@radix-ui/react-popover';
import styled from 'styled-components';
import { usePiecesInPlay } from '../../context/PiecesInPlay';
import { useCuttingPiece } from '../../context/CuttingPiece';
import { canSplit, isSample } from '../utils/piece';
import { useCurrentPiece } from '../../hooks/useCurrentPiece';
import AnimatedLottieIcon from '../../components/AnimatedLottieIcon';
import rotateToolAnimation from '../../assets/icons-animation/rotate-tool.json';
// Double/halve (stretch) tools temporarily disabled — toolbar shows only rotate
// and cut for now. Re-enable these imports with the buttons below to restore them.
// import horizontalStretchAnimation from '../../assets/icons-animation/horizontal-stretch-tool.json';
// import verticalStretchAnimation from '../../assets/icons-animation/vertical-stretch-tool.json';
import cutAnimation from '../../assets/icons-animation/cut-tool.json';
import combineAnimation from '../../assets/icons-animation/combine-tool.json';
import Hotjar from '@hotjar/browser';
import { usePieceLocationHandler } from './usePieceLocationHandler';
import { useLevelStatus } from '../../hooks/useLevelStatus';
import { usePieceStabilitySetter } from '../../hooks/usePieceStabilitySetter';
import { useGameProgress } from '../../context/GameProgress';
import { useCurrentLevel } from '../../context/CurrentLevel';
import levels from '../levels.json' with { type: 'json' };

function ActionsToolbarPopover({
  children,
  runRotationAnimation, // lives in PuzzlePiece components
}: {
  children: React.ReactElement;
  runRotationAnimation: any;
}) {
  const { updateDimensions, movePiece, piecesInPlay } = usePiecesInPlay();
  const currentPiece = useCurrentPiece();
  const showTooltips = false;
  const { updateLocationAndBoardSquares } = usePieceLocationHandler();
  const { checkAndHandleLevelStatus } = useLevelStatus();
  const { updateStabilityAllPieces } = usePieceStabilitySetter();
  const { incrementMoves, isLevelCompleted } = useGameProgress();
  const { setCuttingPieceId } = useCuttingPiece();
  const { currentLevel } = useCurrentLevel();
  // Once a level is completed, keep the actions toolbar from opening so pieces
  // can't be rotated or stretched to break and re-make the solution (which
  // would skip the LevelCompleteModal). Resetting the level unlocks it again.
  const isLevelLocked = isLevelCompleted(currentLevel);
  // Double/halve (stretch) handlers temporarily disabled — toolbar shows only
  // rotate and cut for now. Re-enable with the buttons below to restore them.
  // function handleHorizontalStretch() {
  //   Hotjar.event('double width attempt');
  //   if (!currentPiece) {
  //     return;
  //   }
  //   const isOnBoard =
  //     !!currentPiece.location &&
  //     currentPiece.location !== 'instructions' &&
  //     /^\(\d+,\d+\)$/.test(currentPiece.location);
  //   const stretchIsPossible = Number.isInteger(currentPiece.height / 2);
  //   if (stretchIsPossible) {
  //     const newHeight = currentPiece.height / 2;
  //     const newWidth = currentPiece.width * 2;
  //     if (isOnBoard) {
  //       updateLocationAndBoardSquares(
  //         currentPiece,
  //         newWidth,
  //         newHeight,
  //         movePiece
  //       );
  //     }
  //     updateDimensions(currentPiece.id, newWidth, newHeight);
  //     updateStabilityAllPieces();
  //     checkAndHandleLevelStatus();
  //     incrementMoves(currentLevel);
  //     Hotjar.event('double width successfully');
  //   }
  // }

  // function handleVerticalStretch() {
  //   if (!currentPiece) {
  //     return;
  //   }
  //   Hotjar.event('double height attempt');
  //   const stretchIsPossible = Number.isInteger(currentPiece.width / 2);
  //   if (stretchIsPossible) {
  //     const newHeight = currentPiece.height * 2;
  //     const newWidth = currentPiece.width / 2;
  //     const isOnBoard =
  //       !!currentPiece.location &&
  //       currentPiece.location !== 'instructions' &&
  //       /^\(\d+,\d+\)$/.test(currentPiece.location);
  //     if (isOnBoard) {
  //       updateLocationAndBoardSquares(
  //         currentPiece,
  //         newWidth,
  //         newHeight,
  //         movePiece
  //       );
  //     }
  //     updateDimensions(currentPiece.id, newWidth, newHeight);
  //     Hotjar.event('double height successfully');
  //     updateStabilityAllPieces();
  //     checkAndHandleLevelStatus();
  //     incrementMoves(currentLevel);
  //   }
  // }

  // Enter "cut mode" for the selected piece: the CutOverlay then lets the player
  // place and rotate a cut line and confirm the split. The actual split happens
  // there (via useSplitPiece), not here.
  function handleCutPiece() {
    if (!currentPiece) return;
    Hotjar.event('separate pieces attempt');
    setCuttingPieceId(currentPiece.id);
  }

  // Double/halve (stretch) tools temporarily disabled — see buttons below.
  // const horizontalStretchDisabled =
  //   currentPiece?.height == null || currentPiece.height % 2 !== 0;
  // const verticalStretchDisabled =
  //   currentPiece?.width == null || currentPiece.width % 2 !== 0;
  const rotateDisabled = currentPiece == null;
  // Cutting adds one piece, so it's blocked once the level's piece budget is
  // full (issue #143). Combining two pieces brings the count back under the max
  // and re-enables it. Count only playable puzzle pieces (exclude the sample).
  const piecesInUse = piecesInPlay.filter(
    piece => piece.kind === 'puzzle'
  ).length;
  const maxPieces =
    levels[currentLevel].maxPieces ?? levels[currentLevel].pieces.length;
  const atMaxPieces = piecesInUse >= maxPieces;
  // The How to Play sample piece should always let the player try the cut tool,
  // so it's never disabled by the piece budget or the puzzle-only canSplit check.
  const isSamplePiece = currentPiece != null && isSample(currentPiece);
  // A piece can be cut only if it's a puzzle piece with at least one side >= 2
  // (so there's a whole-unit boundary to cut along) and the piece budget isn't full.
  const cutDisabled = isSamplePiece
    ? false
    : currentPiece == null || !canSplit(currentPiece) || atMaxPieces;
  return (
    <Popover.Root {...(isLevelLocked ? { open: false } : {})}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal container={document.body}>
        <PopoverContent sideOffset={5} align="center" side="bottom">
          <ActionsToolbar>
            <Tooltip placement="bottom" title={showTooltips && 'Rotate'}>
              <IconButton
                onClick={() => {
                  runRotationAnimation(currentPiece);
                  incrementMoves(currentLevel);
                }}
                aria-label="Rotate"
                isDisabled={rotateDisabled}
                disabled={rotateDisabled}
              >
                <AnimatedLottieIcon
                  animationData={rotateToolAnimation}
                  isDisabled={rotateDisabled}
                />
              </IconButton>
            </Tooltip>
            {/* Double/halve (stretch) tools temporarily disabled — toolbar
                shows only rotate and cut for now. Uncomment to restore (also
                re-enable the handlers, disabled flags, and imports above).
            <Tooltip
              placement="bottom"
              title={
                !showTooltips
                  ? ''
                  : horizontalStretchDisabled
                  ? 'Disabled because fractional side lengths are not allowed'
                  : 'Double Width & Halve Height'
              }
            >
              <IconButton
                onClick={handleHorizontalStretch}
                aria-label="Double Width & Halve Height"
                isDisabled={horizontalStretchDisabled}
                disabled={horizontalStretchDisabled}
              >
                <AnimatedLottieIcon
                  animationData={horizontalStretchAnimation}
                  isDisabled={horizontalStretchDisabled}
                />
              </IconButton>
            </Tooltip>
            <Tooltip
              placement="bottom"
              title={
                !showTooltips
                  ? ''
                  : verticalStretchDisabled
                  ? 'Disabled because fractional side lengths are not allowed'
                  : 'Double Height & Halve Width'
              }
            >
              <IconButton
                onClick={handleVerticalStretch}
                aria-label="Double Height & Halve Width"
                isDisabled={verticalStretchDisabled}
                disabled={verticalStretchDisabled}
              >
                <AnimatedLottieIcon
                  animationData={verticalStretchAnimation}
                  isDisabled={verticalStretchDisabled}
                />
              </IconButton>
            </Tooltip>
            */}
            <Tooltip
              placement="bottom"
              title={
                !showTooltips || isSamplePiece
                  ? isSamplePiece && showTooltips
                    ? 'Cut into two rectangles'
                    : ''
                  : atMaxPieces
                  ? 'Disabled because the maximum number of pieces has been reached'
                  : cutDisabled
                  ? 'Disabled because this piece is too small to cut'
                  : 'Cut into two rectangles'
              }
            >
              <Popover.Close asChild>
                <IconButton
                  onClick={handleCutPiece}
                  aria-label="Cut into two rectangles"
                  isDisabled={cutDisabled}
                  disabled={cutDisabled}
                >
                  <AnimatedLottieIcon
                    animationData={cutAnimation}
                    isDisabled={cutDisabled}
                  />
                </IconButton>
              </Popover.Close>
            </Tooltip>
            {/* <Tooltip placement="bottom" title="Combine two rectangles">
              <IconButton aria-label="Combine two rectangles">
                <AnimatedLottieIcon animationData={combineAnimation} />
              </IconButton>
            </Tooltip> */}
          </ActionsToolbar>
          <PopoverArrow />
        </PopoverContent>
      </Popover.Portal>
    </Popover.Root>
  );
}

const IconButton = styled.button.withConfig({
  shouldForwardProp: prop => prop !== 'isDisabled',
})<{
  isDisabled?: boolean;
}>`
  padding: 0px;
  margin: 0px;
  border: none;
  cursor: ${({ isDisabled }) => (isDisabled ? 'not-allowed' : 'pointer')};

  svg {
    width: 32px;
    height: 32px;

    @media (max-width: 750px) {
      width: 28px;
      height: 28px;
    }
  }
`;

const PopoverContent = styled(Popover.Content)`
  background-color: white;
  border-radius: 5px;
  padding: 0;
  box-shadow: rgba(50, 50, 93, 0.25) 0px 2px 5px -1px,
    rgba(0, 0, 0, 0.3) 0px 1px 3px -1px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  z-index: 1000;
  animation-duration: 400ms;
  animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
  will-change: transform, opacity;

  &[data-state='open'][data-side='top'] {
    animation-name: slideDownAndFade;
  }
  &[data-state='open'][data-side='right'] {
    animation-name: slideLeftAndFade;
  }
  &[data-state='open'][data-side='bottom'] {
    animation-name: slideUpAndFade;
  }
  &[data-state='open'][data-side='left'] {
    animation-name: slideRightAndFade;
  }

  @keyframes slideUpAndFade {
    from {
      opacity: 0;
      transform: translateY(2px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes slideRightAndFade {
    from {
      opacity: 0;
      transform: translateX(-2px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes slideDownAndFade {
    from {
      opacity: 0;
      transform: translateY(-2px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes slideLeftAndFade {
    from {
      opacity: 0;
      transform: translateX(2px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;

const PopoverArrow = styled(Popover.Arrow)`
  fill: white;
  stroke: rgba(0, 0, 0, 0.1);
  stroke-width: 1px;
`;

const ActionsToolbar = styled(motion.div).withConfig({
  shouldForwardProp: prop => prop !== 'layout',
})`
  background-color: white;
  color: hsl(178, 100%, 23%);
  border-radius: 5px;
  margin-top: 0px;
  top: 0px;
  padding: 8px;
  gap: 20px;
  display: flex;
  align-items: center;

  @media (max-width: 750px) {
    padding: 4px;
    padding-block: 2px;
    gap: 16px;
  }
`;

export default ActionsToolbarPopover;
