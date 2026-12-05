import { describe, it, expect } from 'vitest';
import {
  getBoardPerimeterSegments,
  BoardSectionData,
  PerimeterSegment,
} from './getBoardPerimeter';

// Compare two segment lists ignoring order.
function sameSegments(actual: PerimeterSegment[], expected: PerimeterSegment[]) {
  const key = (s: PerimeterSegment) =>
    `${s.orientation}|${s.length}|${s.midX}|${s.midY}|${s.side}`;
  expect(new Set(actual.map(key))).toEqual(new Set(expected.map(key)));
  expect(actual.length).toBe(expected.length);
}

describe('getBoardPerimeterSegments', () => {
  it('labels the four sides of a plain rectangle once each', () => {
    const sections: BoardSectionData[][] = [
      [{ x: 0, y: 0, width: 3, height: 2, valid: true }],
    ];
    const segments = getBoardPerimeterSegments(
      { width: 3, height: 2 },
      sections
    );
    // One edge per side: widths 3 (top/bottom), heights 2 (left/right).
    const horizontals = segments.filter(s => s.orientation === 'horizontal');
    const verticals = segments.filter(s => s.orientation === 'vertical');
    expect(horizontals.map(s => s.length).sort()).toEqual([3, 3]);
    expect(verticals.map(s => s.length).sort()).toEqual([2, 2]);
    expect(segments.length).toBe(4);
  });

  it('traces an L-shaped board with a corner notch', () => {
    // 5x3 block on top of a full 7x3 block (a 7x6 board with a 2x3 notch).
    const sections: BoardSectionData[][] = [
      [
        { x: 0, y: 0, width: 5, height: 3, valid: true },
        { x: 5, y: 0, width: 2, height: 3, valid: false },
      ],
      [{ x: 0, y: 3, width: 7, height: 3, valid: true }],
    ];
    const segments = getBoardPerimeterSegments(
      { width: 7, height: 6 },
      sections
    );
    sameSegments(segments, [
      // Horizontal edges
      { orientation: 'horizontal', length: 5, midX: 2.5, midY: 0, side: 'top' },
      { orientation: 'horizontal', length: 2, midX: 6, midY: 3, side: 'top' },
      {
        orientation: 'horizontal',
        length: 7,
        midX: 3.5,
        midY: 6,
        side: 'bottom',
      },
      // Vertical edges
      { orientation: 'vertical', length: 6, midX: 0, midY: 3, side: 'left' },
      { orientation: 'vertical', length: 3, midX: 5, midY: 1.5, side: 'right' },
      { orientation: 'vertical', length: 3, midX: 7, midY: 4.5, side: 'right' },
    ]);
  });

  it('labels the edges of an interior hole', () => {
    // 4x4 board with the single center-ish cell removed is messy; use a 3x3
    // board with the middle cell invalid so there is a 1x1 hole.
    const sections: BoardSectionData[][] = [
      [{ x: 0, y: 0, width: 3, height: 1, valid: true }],
      [
        { x: 0, y: 1, width: 1, height: 1, valid: true },
        { x: 1, y: 1, width: 1, height: 1, valid: false },
        { x: 2, y: 1, width: 1, height: 1, valid: true },
      ],
      [{ x: 0, y: 2, width: 3, height: 1, valid: true }],
    ];
    const segments = getBoardPerimeterSegments(
      { width: 3, height: 3 },
      sections
    );
    // Outer perimeter (4 edges of length 3) plus the hole's 4 unit edges.
    expect(segments.length).toBe(8);
    const holeTop = segments.find(
      s => s.orientation === 'horizontal' && s.midY === 1 && s.side === 'bottom'
    );
    // The hole's top edge belongs to the cell above it, so it reads as a bottom
    // edge (board above) of length 1.
    expect(holeTop?.length).toBe(1);
  });
});
