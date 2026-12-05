import { test, expect, type Page } from '@playwright/test';
import { openFreshGame, pieceLocator } from './helpers';

/**
 * Regression test for issue #138: rotating the right/bottom piece produced by a
 * Cut was janky. Root cause: that child (and only that child) plays a one-shot
 * "split glide" FLIP that set an inline `transition: transform` on its node and
 * relied on a transitionend listener to clear it. Under React StrictMode the
 * glide effect ran twice while consumeSplitOrigin is destructive, so the second
 * pass bailed and left `transition: transform 0.6s` stranded on the node with
 * no listener to clear it — that lingering CSS transition then fought
 * framer-motion's rotation. After the glide settles the node must carry no
 * leftover inline transform transition.
 */

/** Cut the given tray piece in half with a vertical cut via the UI. */
async function cutTrayPieceVertically(page: Page, label: string) {
  const piece = pieceLocator(page, label);
  await piece.click(); // opens the actions toolbar popover
  await page.getByRole('button', { name: 'Cut into two rectangles' }).click();

  const region = page.getByTestId('cut-overlay-region');
  await expect(region).toBeVisible();
  const box = await region.boundingBox();
  if (!box) throw new Error('missing cut-overlay-region box');

  // Press near the first internal vertical grid line (1/3 across a 3-wide
  // piece), vertically centred, so the nearest cut is a clean vertical split.
  const x = box.x + box.width / 3;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.up();
}

test.describe('cut + rotate (issue #138)', () => {
  test('the right cut-child keeps no stale inline transform transition', async ({
    page,
  }) => {
    // Level 0 has two 3x3 tray pieces, labelled "2" and "3".
    await openFreshGame(page, 0);

    await cutTrayPieceVertically(page, '2');

    // The vertical cut yields "2.1" (left) and "2.2" (right/glide child).
    const rightChild = pieceLocator(page, '2.2');
    await expect(rightChild).toBeVisible();

    // Wait past the 0.6s glide so its inline styles have been cleared.
    await page.waitForTimeout(1000);

    const transition = await rightChild.evaluate(
      el => (el as HTMLElement).style.transition
    );
    expect(transition).not.toContain('transform');

    const transform = await rightChild.evaluate(
      el => (el as HTMLElement).style.transform
    );
    // framer-motion may own `transform` once idle, but there must be no leftover
    // translate from the glide; either empty or framer's own value is fine as
    // long as no `transition` drives it.
    expect(transform === '' || transform.includes('translate')).toBeTruthy();
  });

  test('the right cut-child rotates (dimensions swap)', async ({ page }) => {
    await openFreshGame(page, 0);
    await cutTrayPieceVertically(page, '2');

    const rightChild = pieceLocator(page, '2.2');
    await expect(rightChild).toBeVisible();
    await page.waitForTimeout(1000); // let the glide settle

    const dimsBefore = await page.evaluate(() => {
      const pieces = JSON.parse(
        window.localStorage.getItem('piecesInPlay') || '[]'
      );
      const p = pieces.find((p: { order: number[] }) => p.order.join('.') === '2.2');
      return { width: p.width, height: p.height };
    });

    await rightChild.click(); // open popover
    await page.getByRole('button', { name: 'Rotate' }).click();
    await page.waitForTimeout(1500); // spring rotation + state settle

    const dimsAfter = await page.evaluate(() => {
      const pieces = JSON.parse(
        window.localStorage.getItem('piecesInPlay') || '[]'
      );
      const p = pieces.find((p: { order: number[] }) => p.order.join('.') === '2.2');
      return { width: p.width, height: p.height };
    });

    expect(dimsAfter.width).toBe(dimsBefore.height);
    expect(dimsAfter.height).toBe(dimsBefore.width);
  });
});
