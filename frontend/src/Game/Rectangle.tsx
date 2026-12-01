/* eslint-disable react/prop-types */
import { motion } from 'motion/react';
import { range } from 'lodash';
import { memo, forwardRef } from 'react';
import styled from 'styled-components';
import { Unit, MotionUnit } from './Unit';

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
const DimensionLabel = styled.span<{ $unitSize: number }>`
  position: absolute;
  z-index: 1;
  pointer-events: none;
  color: black;
  font-weight: 700;
  line-height: 1;
  font-size: clamp(
    10px,
    calc(${props => props.$unitSize} * var(--sizeOfEachUnit) * 0.55),
    24px
  );
`;

const WidthLabel = styled(DimensionLabel)`
  bottom: calc(${props => props.$unitSize} * var(--sizeOfEachUnit) * 0.1);
  left: 0;
  right: 0;
  text-align: center;
`;

const HeightLabel = styled(DimensionLabel)`
  top: 0;
  bottom: 0;
  right: calc(${props => props.$unitSize} * var(--sizeOfEachUnit) * 0.18);
  display: flex;
  align-items: center;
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
    ...delegated
  }: RectangleProps,
  ref: React.Ref<HTMLDivElement>
) {
  const total = width * height;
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
          />
        ) : (
          <Unit key={unit} unitSize={unitSize} isExample={isExample} />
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
