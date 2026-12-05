/* eslint-disable react/prop-types */
import { motion } from 'motion/react';
import { range } from 'lodash';
import { memo, forwardRef } from 'react';
import styled from 'styled-components';
import { Unit, MotionUnit } from './Unit';
import { LabelChip } from './DimensionLabel';
import { useCurrentLevel } from '../context/CurrentLevel';

// Displayed level (currentLevel + 1) at and above which a piece's internal grid
// lines are hidden, leaving only its bold outer edge. The board is unaffected.
const HIDE_PIECE_GRID_LINES_FROM_LEVEL = 6;

interface RectangleProps {
  width: number;
  height: number;
  unitSize: number;
  color: string;
  isRotated?: boolean;
  isSelected?: boolean;
  isMotion?: boolean;
  layout?: boolean;
  isExample?: boolean;
  showDimensions?: boolean;
  // Force the internal grid lines visible even on levels where pieces hide them
  // (used during a cut so the player can see where the cut lands).
  revealGrid?: boolean;
  style?: React.CSSProperties;
}

// Transform3d was appearing in my styles mysteriously and messing up the layout so setting it to 0px always fixes it for now.
const Container = styled(motion.div)<{
  $width: number;
  unitSize: number;
  color: string;
  isSelected?: boolean;
  isExample?: boolean;
}>`
  position: relative;
  transform: translate3d(0px, 0px, 0px) !important;
  display: grid;
  grid-template-columns: repeat(${props => props.$width}, 1fr);
  width: min-content;
  height: min-content;
  gap: 0px;
  padding: 0px;
  touch-action: none;
  background-color: ${props => props.color};
  box-shadow: rgba(0, 0, 0, 0.83) 0px 5px 10px;
`;

// Bold side-length labels drawn just inside the piece's edges (see issue #57):
// the width along the bottom edge and the height along the right edge. They sit
// on top of the units so the grid lines stay visible behind them.
const WidthLabel = styled(LabelChip)`
  bottom: calc(${props => (props.$unitSize ?? 1)} * var(--sizeOfEachUnit) * 0.1);
  left: 50%;
  transform: translateX(-50%);
`;

const HeightLabel = styled(LabelChip)`
  top: 50%;
  right: calc(${props => (props.$unitSize ?? 1)} * var(--sizeOfEachUnit) * 0.1);
  transform: translateY(-50%);
`;

function Rectangle(
  {
    width,
    height,
    unitSize,
    color,
    isMotion,
    isSelected,
    layout,
    isExample,
    showDimensions,
    revealGrid,
    ...delegated
  }: RectangleProps,
  ref: React.Ref<HTMLDivElement>
) {
  const total = width * height;
  const { currentLevel } = useCurrentLevel();
  const hideGridLines =
    !isExample &&
    currentLevel + 1 >= HIDE_PIECE_GRID_LINES_FROM_LEVEL &&
    !revealGrid;
  return (
    <Container
      $width={width}
      unitSize={unitSize}
      color={color}
      layout={layout}
      isSelected={isSelected}
      {...delegated}
    >
      {range(total).map(unit =>
        isMotion ? (
          <MotionUnit
            key={unit}
            color={color}
            unitSize={unitSize}
            layout={layout}
            isExample={isExample}
            hideGridLines={hideGridLines}
          />
        ) : (
          <Unit
            key={unit}
            unitSize={unitSize}
            isExample={isExample}
            hideGridLines={hideGridLines}
          />
        )
      )}
      {showDimensions ? (
        <>
          <WidthLabel $unitSize={unitSize} aria-hidden="true">
            {width}
          </WidthLabel>
          <HeightLabel $unitSize={unitSize} aria-hidden="true">
            {height}
          </HeightLabel>
        </>
      ) : null}
    </Container>
  );
}

const MemoizedForwardedRectangle = memo(forwardRef(Rectangle));
export default MemoizedForwardedRectangle;
