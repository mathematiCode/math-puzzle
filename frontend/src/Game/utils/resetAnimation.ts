/**
 * Transient hand-off for the reset "glide" animation (issue #31).
 *
 * When a level is reset, every placed piece is rebuilt fresh in the initial
 * pieces container (with brand-new ids), so without help the pieces simply pop
 * out of the board and into the tray. To animate them gracefully back to their
 * starting slots we record, just before the reset, where each on-board piece
 * physically sits on screen — keyed by its stable order path (e.g. "3.1"),
 * which survives the reset because the rebuilt tray piece has the same order.
 * The newly-mounted tray piece consumes that origin and flies a throwaway clone
 * (in a portal, above everything) from the board back to its slot — see
 * ResetFlightPiece in InitialPuzzlePiece.
 *
 * Two side channels, both one-shot (not React state) on purpose:
 *   - a live registry of the DOM element for each on-board piece, so the reset
 *     handler can measure them at the instant of reset (before they unmount);
 *   - the captured origins, read exactly once by the rebuilt tray piece.
 */
export type ResetOrigin = { left: number; top: number };

// Live registry: order-path key -> the on-board piece's DOM element. Kept in
// sync by PieceOnBoard as it mounts/unmounts.
const boardElements = new Map<string, HTMLElement>();

// Captured screen origins for the in-flight reset, keyed by order path.
const origins = new Map<string, ResetOrigin>();

/** Record (or replace) the on-board DOM element for a piece's order path. */
export function registerBoardPieceElement(key: string, el: HTMLElement): void {
  boardElements.set(key, el);
}

/**
 * Remove a piece's element from the registry. Guarded by identity so a stale
 * unmount can't clobber a newer element that re-registered under the same key.
 */
export function unregisterBoardPieceElement(key: string, el: HTMLElement): void {
  if (boardElements.get(key) === el) boardElements.delete(key);
}

/**
 * Snapshot every currently on-board piece's top-left screen position, keyed by
 * order path, to be consumed as glide origins by the about-to-mount tray
 * pieces. Call this synchronously immediately before resetting the pieces,
 * while the board pieces are still mounted. Clears any previously captured
 * (unconsumed) origins first so stale entries can't leak between resets.
 */
export function captureResetOrigins(): void {
  origins.clear();
  for (const [key, el] of boardElements) {
    const rect = el.getBoundingClientRect();
    origins.set(key, { left: rect.left, top: rect.top });
  }
}

/** True if an unconsumed reset origin exists for this order path (peek). */
export function hasResetOrigin(key: string): boolean {
  return origins.has(key);
}

/** Read and remove the reset origin for this order path, or null if none. */
export function consumeResetOrigin(key: string): ResetOrigin | null {
  const origin = origins.get(key);
  if (origin) origins.delete(key);
  return origin ?? null;
}
