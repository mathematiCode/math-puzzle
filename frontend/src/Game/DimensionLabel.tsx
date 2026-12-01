import styled from 'styled-components';

/*
  Shared side-length label used for both puzzle pieces (see issue #57) and the
  target board's perimeter. It is a bold black number sitting on a partially
  transparent white, rounded chip so it stays readable on top of dark piece
  colours as well as the light board.

  $unitSize scales the font with the rendered cell size: pieces pass their own
  unitSize; the board renders at 1 (one grid cell == --sizeOfEachUnit).
*/
export const LabelChip = styled.span<{ $unitSize?: number }>`
  position: absolute;
  z-index: 1;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: black;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  background: rgba(255, 255, 255, 0.72);
  border-radius: 4px;
  padding: 1px 4px;
  font-size: clamp(
    10px,
    calc(${props => props.$unitSize ?? 1} * var(--sizeOfEachUnit) * 0.5),
    24px
  );
`;
