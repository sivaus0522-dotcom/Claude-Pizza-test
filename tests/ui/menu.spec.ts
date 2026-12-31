import { test, expect } from '../fixtures/test';
import { getMenu } from '../helpers/api';

test.describe('Menu (home page)', () => {
  test('M-01 page title, header and heading are visible @smoke @regression', async ({ menuPage, page }) => {
    await menuPage.goto();

    await expect(page).toHaveTitle('Awesome Pizza - Order Online');
    await expect(menuPage.header).toBeVisible();
    await expect(menuPage.mainHeading).toBeVisible();
    await expect(menuPage.menuHeading).toBeVisible();
  });

  test('M-02 menu shows 5 items with name, description, image and quantity 0 @regression', async ({ menuPage }) => {
    await menuPage.goto();

    await expect(menuPage.menuItems).toHaveCount(5);
    await expect(menuPage.menuItems.locator('.quantity-display')).toHaveText(['0', '0', '0', '0', '0']);
    for (const part of ['h3', 'p']) {
      for (const text of await menuPage.menuItems.locator(part).allTextContents()) {
        expect(text.trim()).not.toBe('');
      }
    }
    for (let i = 0; i < 5; i++) {
      await expect(menuPage.itemImage(i)).toBeVisible();
    }
  });

  test('M-03 menu items match /api/daily-menu data @regression', async ({ menuPage, request }) => {
    const menu = await getMenu(request);

    await menuPage.goto();

    await expect(menuPage.menuItems.locator('h3')).toHaveText(menu.map((m) => m.name));
    await expect(menuPage.menuItems.locator('p')).toHaveText(menu.map((m) => m.description));
    for (const [i, expected] of menu.entries()) {
      await expect(menuPage.itemImage(i)).toHaveAttribute('src', expected.imageUrl);
      await expect(menuPage.itemImage(i)).toHaveAttribute('alt', expected.name);
    }
  });

  test('M-04 broken image falls back to the placeholder SVG @regression', async ({ menuPage, page }) => {
    await page.route('**/assets/**', (route) => route.abort());

    await menuPage.goto();

    await expect(menuPage.menuImages).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(menuPage.itemImage(i)).toHaveAttribute('src', /^data:image\/svg\+xml;base64,/);
    }
  });

  test('M-05 menu API failure shows an error notification and an empty menu @regression', async ({ menuPage, page }) => {
    await page.route('**/api/daily-menu', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Internal Server Error' }),
      }),
    );

    await menuPage.goto();

    await expect(menuPage.notification).toBeVisible();
    await expect(menuPage.notification).toHaveClass(/error/);
    await expect(menuPage.notification).toContainText(/Failed to load menu|Error loading menu/);
    await expect(menuPage.menuItems).toHaveCount(0);
  });
});
