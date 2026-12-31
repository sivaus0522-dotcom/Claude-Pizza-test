import { test, expect } from '../fixtures/test';

const html = (page: import('@playwright/test').Page) => page.locator('html');

test.describe('Theme', () => {
  test('T-01 toggle switches to dark @regression', async ({ menuPage, page }) => {
    await menuPage.goto();
    await expect(menuPage.themeToggle).toHaveText('🌙');

    await menuPage.toggleTheme();

    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    await expect(menuPage.themeToggle).toHaveText('☀️');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
  });

  test('T-02 toggle back switches to light @regression', async ({ menuPage, page }) => {
    await menuPage.goto();
    await menuPage.toggleTheme();
    await menuPage.toggleTheme();

    await expect(html(page)).not.toHaveAttribute('data-theme', 'dark');
    await expect(menuPage.themeToggle).toHaveText('🌙');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
  });

  test('T-03 choice persists across reload and pages @regression', async ({ menuPage, page }) => {
    await menuPage.goto();
    await menuPage.toggleTheme();

    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');

    for (const path of ['/login.html', '/protected.html', '/']) {
      await page.goto(path);
      await expect(html(page)).toHaveAttribute('data-theme', 'dark');
      await expect(page.locator('#theme-toggle')).toHaveText('☀️');
    }
  });
});
