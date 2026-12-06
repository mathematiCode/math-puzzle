/**
 * Shrink every board/piece a bit (10%) so there's room above the board for the
 * "Maximum Pieces" counter (issue #143) without pushing the puzzle off-screen.
 * Tweak this single factor to make the whole game larger or smaller.
 */
const BOARD_SCALE = 0.9;

export function calculateUnitSize(
  windowWidth: number,
  windowHeight: number,
  width: number,
  height: number,
  largestHeight: number,
  numPieces: number
): number {
  let offset = 0;
  if (windowHeight < 800 && windowWidth > 800) {
    offset += 5;
  }
  // if (numPieces > 14 && largestHeight > height / 2) {
  //   offset += 2;
  // }
  // if (largestHeight > height / 2 && windowWidth > 800) {
  //   offset += 3;
  // }
  if (windowWidth < 800) {
    return (
      Math.round(
        (600 * BOARD_SCALE) /
          (numPieces + Math.max(largestHeight * 1.5, height) + width)
      ) - offset
    );
  }
  if (windowWidth < 1000) {
    return (
      Math.round(
        (850 * BOARD_SCALE) /
          (numPieces + Math.max(largestHeight * 1.5, height) + width)
      ) - offset
    );
  }
  if (windowWidth < 1500) {
    return (
      Math.round(
        (1000 * BOARD_SCALE) /
          (numPieces + Math.max(largestHeight * 1.5, height) + width)
      ) - offset
    );
  } else {
    return (
      Math.round(
        (1200 * BOARD_SCALE) /
          (numPieces + Math.max(largestHeight * 1.5, height) + width)
      ) - offset
    );
  }
}
