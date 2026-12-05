import { useMemo } from 'react';
import styled from 'styled-components';
import { LabelChip } from '../DimensionLabel';
import {
  getBoardPerimeterSegments,
  BoardDimensions,
  BoardSectionData,
  PerimeterSide,
} from '../utils/getBoardPerimeter';

/*
  Labels every side of the target board with its length (see issue #57). Each
  perimeter segment's number is placed at the segment midpoint and nudged just
  outside that edge, so it reads like the sides of a figure in a math drawing.
  Rendered as an absolutely-positioned overlay inside the board grid, so (0,0)
  lines up with the top-left board cell. BoardWrapper reserves padding so the
  top edge's labels aren't clipped by the Main container's overflow.
*/

// The board sits on the light background, so its labels don't need the white
// chip the pieces use for contrast — just the bold number on its own. The board
// also uses its own font-size band (14px–20px) rather than the piece default.
const BoardLabel = styled(LabelChip)`
  background: transparent;
  padding: 0;
  border-radius: 0;
  font-size: clamp(14px, calc(var(--sizeOfEachUnit) * 0.5), 20px);
`;

// Gap between the board edge and the label, scaling a little with cell size
// (3px more than the original floor, so at least 10px).
const OUT = 'calc(max(7px, calc(var(--sizeOfEachUnit) * 0.14)) + 3px)';

function transformForSide(side: PerimeterSide): string {
  // Nudge each label just outside its edge (board is on the inward side).
  switch (side) {
    case 'top':
      return `translate(-50%, calc(-100% - ${OUT}))`;
    case 'bottom':
      return `translate(-50%, ${OUT})`;
    case 'left':
      return `translate(calc(-100% - ${OUT}), -50%)`;
    case 'right':
      return `translate(${OUT}, -50%)`;
  }
}

function BoardDimensionLabels({
  dimensions,
  boardSections,
}: {
  dimensions: BoardDimensions;
  boardSections: BoardSectionData[][];
}) {
  const segments = useMemo(
    () => getBoardPerimeterSegments(dimensions, boardSections),
    [dimensions, boardSections]
  );

  return (
    <>
      {segments.map(segment => (
        <BoardLabel
          key={`${segment.orientation}-${segment.midX}-${segment.midY}-${segment.side}`}
          aria-hidden="true"
          style={{
            left: `calc(${segment.midX} * var(--sizeOfEachUnit))`,
            top: `calc(${segment.midY} * var(--sizeOfEachUnit))`,
            transform: transformForSide(segment.side),
          }}
        >
          {segment.length}
        </BoardLabel>
      ))}
    </>
  );
}

export default BoardDimensionLabels;
