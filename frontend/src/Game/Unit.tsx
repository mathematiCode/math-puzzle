// @ts-nocheck
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { ComponentProps, forwardRef, useContext } from 'react';
//import { PiecesInPlayContext } from '../context/PiecesInPlay';
import { useCurrentLevel } from '../context/CurrentLevel';

interface UnitProps extends ComponentProps<'div'> {
  color?: string;
  ref?: any;
  id?: string;
  key?: number | string;
  isExample?: boolean;
  layout?: boolean;
  unitSize?: number;
}

export const BasicUnit = styled.div<{
  $color?: string;
  $isExample?: boolean;
  $sizeOfEachUnit: number;
  $hideGridLines?: boolean;
  layout?: boolean;
  unitSize?: number;
}>`
  width: ${props =>
    props.$isExample
      ? '30px'
      : `calc(${props.$unitSize} * var(--sizeOfEachUnit))`};
  height: ${props =>
    props.$isExample
      ? '30px'
      : `calc(${props.$unitSize} * var(--sizeOfEachUnit))`};
  /* On level 6+ the per-square grid lines are hidden (kept transparent so the
     cell box size doesn't change); the bold outer edges still show. */
  border: 1px solid ${props => (props.$hideGridLines ? 'transparent' : 'black')};
  border-radius: 0px;
  background-color: ${props => props.$color || 'transparent'};
  @media screen and (max-width: 768px) {
    width: ${props =>
      props.$isExample
        ? '20px'
        : `calc(${props.$unitSize} * var(--sizeOfEachUnit))`};
    height: ${props =>
      props.$isExample
        ? '20px'
        : `calc(${props.$unitSize} * var(--sizeOfEachUnit))`};
  }
`;

// Displayed level (currentLevel + 1) at and above which per-square grid lines
// are hidden, leaving only the bold outer edges.
const HIDE_GRID_LINES_FROM_LEVEL = 6;

export const Unit = forwardRef<HTMLDivElement, UnitProps>(
  ({ color, isExample, unitSize, ...delegated }, ref) => {
    const { sizeOfEachUnit, currentLevel } = useCurrentLevel();
    const hideGridLines =
      !isExample && currentLevel + 1 >= HIDE_GRID_LINES_FROM_LEVEL;
    return (
      <BasicUnit
        {...delegated}
        ref={ref}
        $isExample={isExample}
        $sizeOfEachUnit={sizeOfEachUnit}
        $hideGridLines={hideGridLines}
        $unitSize={unitSize}
      />
    );
  }
);

export const StyledMotionUnit = styled(BasicUnit).attrs({ as: motion.div })``;
export const MotionUnit = ({
  color,
  layout = true,
  unitSize,
  isExample,
  ref,
}: {
  color?: string;
  layout?: boolean;
  unitSize?: number;
  isExample?: boolean;
  ref?: HTMLElement;
}) => {
  const { sizeOfEachUnit, currentLevel } = useCurrentLevel();
  const hideGridLines =
    !isExample && currentLevel + 1 >= HIDE_GRID_LINES_FROM_LEVEL;
  return (
    <StyledMotionUnit
      layout={layout}
      $color={color || 'transparent'}
      $isExample={isExample}
      $sizeOfEachUnit={sizeOfEachUnit}
      $hideGridLines={hideGridLines}
      $unitSize={unitSize}
    />
  );
};
