export interface BoardSectionData {
  x: number;
  y: number;
  width: number;
  height: number;
  valid: boolean;
}

export interface BoardDimensions {
  width: number;
  height: number;
}

// Which way the label is pushed, i.e. which outward edge of the board this is:
// 'top'/'bottom' are horizontal edges, 'left'/'right' are vertical edges.
export type PerimeterSide = 'top' | 'bottom' | 'left' | 'right';

export interface PerimeterSegment {
  orientation: 'horizontal' | 'vertical';
  length: number; // in grid units
  midX: number; // grid-unit coordinate of the segment midpoint
  midY: number;
  side: PerimeterSide;
}

/*
  Trace the outline of the board's valid region and return one entry per
  straight edge segment (collinear unit-edges merged), so each side of the
  target shape can be labelled with its length. Works for any rectilinear shape
  built from the level's valid/invalid rectangular sections, including notches
  and holes.
*/
export function getBoardPerimeterSegments(
  dimensions: BoardDimensions,
  boardSections: BoardSectionData[][]
): PerimeterSegment[] {
  const W = dimensions.width;
  const H = dimensions.height;

  const valid: boolean[][] = Array.from({ length: H }, () =>
    new Array<boolean>(W).fill(false)
  );
  for (const row of boardSections) {
    for (const section of row) {
      if (!section.valid) continue;
      for (let y = section.y; y < section.y + section.height; y++) {
        for (let x = section.x; x < section.x + section.width; x++) {
          if (y >= 0 && y < H && x >= 0 && x < W) valid[y][x] = true;
        }
      }
    }
  }

  const isValid = (x: number, y: number) =>
    x >= 0 && x < W && y >= 0 && y < H && valid[y][x];

  const segments: PerimeterSegment[] = [];

  // Horizontal edges: scan each gridline yLine from 0..H, left to right.
  for (let yLine = 0; yLine <= H; yLine++) {
    let runStart: number | null = null;
    let runSide: PerimeterSide | null = null;
    const flush = (xEnd: number) => {
      if (runStart === null || runSide === null) return;
      segments.push({
        orientation: 'horizontal',
        length: xEnd - runStart,
        midX: (runStart + xEnd) / 2,
        midY: yLine,
        side: runSide,
      });
      runStart = null;
      runSide = null;
    };
    for (let x = 0; x < W; x++) {
      const above = isValid(x, yLine - 1);
      const below = isValid(x, yLine);
      // An edge only exists where valid meets not-valid. If the board sits
      // below the line it is a top edge (label above); otherwise a bottom edge.
      const side: PerimeterSide | null =
        above !== below ? (below ? 'top' : 'bottom') : null;
      if (side !== runSide) {
        flush(x);
        if (side !== null) {
          runStart = x;
          runSide = side;
        }
      }
    }
    flush(W);
  }

  // Vertical edges: scan each gridline xLine from 0..W, top to bottom.
  for (let xLine = 0; xLine <= W; xLine++) {
    let runStart: number | null = null;
    let runSide: PerimeterSide | null = null;
    const flush = (yEnd: number) => {
      if (runStart === null || runSide === null) return;
      segments.push({
        orientation: 'vertical',
        length: yEnd - runStart,
        midX: xLine,
        midY: (runStart + yEnd) / 2,
        side: runSide,
      });
      runStart = null;
      runSide = null;
    };
    for (let y = 0; y < H; y++) {
      const left = isValid(xLine - 1, y);
      const right = isValid(xLine, y);
      // Board to the right makes this a left edge (label left); else right edge.
      const side: PerimeterSide | null =
        left !== right ? (right ? 'left' : 'right') : null;
      if (side !== runSide) {
        flush(y);
        if (side !== null) {
          runStart = y;
          runSide = side;
        }
      }
    }
    flush(H);
  }

  return segments;
}
