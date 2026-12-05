// @ts-nocheck
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { ComponentProps, forwardRef, useContext } from 'react';
//import { PiecesInPlayContext } from '../context/PiecesInPlay';
import { useCurrentLevel } from '../context/CurrentLevel';
import { GRID_FADE_MS } from '../context/CutGridReveal';

interface UnitProps extends ComponentProps<'div'> {
  color?: string;
  ref?: any;
  id?: string;
  key?: number | string;
  isExample?: boolean;
  layout?: boolean;
  unitSize?: number;
  // Pieces hide their internal grid lines on higher levels; the board never
  // does. Decided by the caller (Rectangle) so board squares stay unaffected.
  hideGridLines?: boolean;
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
  /* When hidden (pieces on higher levels) the grid line is kept transparent so
     the cell box size doesn't change; the bold outer edges still show. The color
     transitions so the grid can fade back out after a cut's halves separate. */
  border: 1px solid ${props => (props.$hideGridLines ? 'transparent' : 'black')};
  transition: border-color ${GRID_FADE_MS}ms ease;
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

export const Unit = forwardRef<HTMLDivElement, UnitProps>(
  ({ color, isExample, unitSize, hideGridLines, ...delegated }, ref) => {
    const { sizeOfEachUnit } = useCurrentLevel();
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
  hideGridLines,
  ref,
}: {
  color?: string;
  layout?: boolean;
  unitSize?: number;
  isExample?: boolean;
  hideGridLines?: boolean;
  ref?: HTMLElement;
}) => {
  const { sizeOfEachUnit } = useCurrentLevel();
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
