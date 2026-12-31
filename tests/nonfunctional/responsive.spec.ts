import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile', width: 375, height: 667 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test.describe(`N-01 responsive: ${vp.name} (${vp.width}px)`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const path of ['/', '/login.html', '/protected.html']) {
      test(`${path} has no horizontal overflow @regression`, async ({ page }) => {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }

    test('home page controls are usable @regression', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('#menu-container .menu-item')).toHaveCount(5);

      const plus = page.locator('.quantity-btn', { hasText: '+' }).first();
      await plus.scrollIntoViewIfNeeded();
      await plus.click();
      await expect(page.locator('#total-items')).toHaveText('1');

      await page.locator('#customer-name').fill('responsive');
      await expect(page.locator('#place-order-btn')).toBeEnabled();
      await expect(page.locator('#order-id')).toBeVisible();
    });
  });
}
