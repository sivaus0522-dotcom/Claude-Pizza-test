import { test, expect } from '../fixtures/test';

// Baselines are created on the first run: npx playwright test nonfunctional/visual --update-snapshots
test.describe('N-05 visual regression', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Snapshots are kept for Chromium only');

  for (const theme of ['light', 'dark'] as const) {
    test(`home page ${theme} @regression`, async ({ menuPage, page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await menuPage.goto();
      await expect(menuPage.menuItems).toHaveCount(5);
      await expect(menuPage.menuImages.last()).toBeVisible();

      await expect(page).toHaveScreenshot(`home-${theme}.png`, { fullPage: true, maxDiffPixelRatio: 0.01 });
    });
  }
});
