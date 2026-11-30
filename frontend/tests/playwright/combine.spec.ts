import { test, expect, type Page } from '@playwright/test';
import { openFreshGame, pieceLocator } from './helpers';

interface StoredPiece {
  order: number[];
  width: number;
  height: number;
  location: string | null;
}

async function trayPieces(page: Page): Promise<StoredPiece[]> {
  return page.evaluate(() => {
    const pieces = JSON.parse(
      window.localStorage.getItem('piecesInPlay') || '[]'
    );
    return pieces.filter(
      (p: { kind: string; location: string | null }) =>
        p.kind === 'puzzle' && p.location == null
    );
  });
}

test.describe('combine tool', () => {
  test('combines two matching tray pieces into one by dragging them flush', async ({
    page,
  }) => {
    // Level 0 has two 3x3 pieces, labelled "2" and "3".
    await openFreshGame(page, 0);

    const before = await trayPieces(page);
    const stationary = pieceLocator(page, '2'); // first 3x3
    const dragged = pieceLocator(page, '3'); // second 3x3

    const a = await stationary.boundingBox();
    const b = await dragged.boundingBox();
    if (!a || !b) throw new Error('missing bounding boxes');

    // Grab the dragged piece at its centre and bring that centre flush to the
    // right edge of the stationary piece (vertically aligned) so they form a
    // 6x3 rectangle: heights match, so a side-by-side combine is valid.
    const startX = b.x + b.width / 2;
    const startY = b.y + b.height / 2;
    const endX = a.x + a.width + b.width / 2;
    const endY = a.y + a.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 30, startY + 30, { steps: 5 }); // activate dnd-kit
    await page.mouse.move(endX, endY, { steps: 20 });

    // The snap-flush combine indicator should be showing before we drop.
    await expect(page.getByTestId('combine-preview')).toBeVisible();

    await page.mouse.up();

    // One fewer tray piece, and a 6x3 piece now exists keeping the stationary
    // piece's order path ("2").
    await expect
      .poll(async () => (await trayPieces(page)).length)
      .toBe(before.length - 1);

    const after = await trayPieces(page);
    const combined = after.find(p => p.order.join('.') === '2');
    expect(combined).toBeTruthy();
    expect(combined!.width).toBe(6);
    expect(combined!.height).toBe(3);
  });

  test('does not combine pieces whose edges do not match', async ({ page }) => {
    // Pieces "1" (2x3) and "4" (2x1) share no full edge for a side-by-side
    // combine (heights 3 vs 1 differ), so dragging them together must not merge.
    await openFreshGame(page, 0);

    const before = await trayPieces(page);
    const stationary = pieceLocator(page, '1'); // 2x3
    const dragged = pieceLocator(page, '4'); // 2x1

    const a = await stationary.boundingBox();
    const b = await dragged.boundingBox();
    if (!a || !b) throw new Error('missing bounding boxes');

    const startX = b.x + b.width / 2;
    const startY = b.y + b.height / 2;
    const endX = a.x + a.width + b.width / 2; // flush right: heights mismatch
    const endY = a.y + a.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 30, startY + 30, { steps: 5 });
    await page.mouse.move(endX, endY, { steps: 20 });

    // No valid edge -> no glow (that absence is the "can't combine" signal).
    await expect(page.getByTestId('combine-preview')).toHaveCount(0);

    await page.mouse.up();

    // Both pieces remain; nothing merged.
    await expect
      .poll(async () => (await trayPieces(page)).length)
      .toBe(before.length);
  });
});
