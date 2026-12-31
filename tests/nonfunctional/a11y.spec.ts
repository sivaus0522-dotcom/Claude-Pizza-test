import { test, expect } from '../fixtures/test';
import AxeBuilder from '@axe-core/playwright';

for (const path of ['/', '/login.html', '/protected.html']) {
  const analyze = async (page: import('@playwright/test').Page, rules: { only?: string[]; disable?: string[] }) => {
    await page.goto(path);
    if (path === '/') await expect(page.locator('#menu-container .menu-item')).toHaveCount(5);
    let axe = new AxeBuilder({ page });
    if (rules.only) axe = axe.withRules(rules.only);
    if (rules.disable) axe = axe.disableRules(rules.disable);
    const results = await axe.analyze();
    return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`);
  };

  test(`N-02 ${path} has no axe violations (excluding colour contrast) @regression`, async ({ page }) => {
    expect(await analyze(page, { disable: ['color-contrast'] })).toEqual([]);
  });

  test(`N-02 ${path} meets colour contrast thresholds @regression`, async ({ page }) => {
    test.fail(true, 'Known defect: axe reports colour-contrast violations in the default theme');
    expect(await analyze(page, { only: ['color-contrast'] })).toEqual([]);
  });
}

test('N-02 inputs have labels and buttons have accessible names @regression', async ({ menuPage, loginPage, page }) => {
  await menuPage.goto();
  await expect(menuPage.customerNameInput).toBeVisible();
  await expect(page.getByLabel('Your Name:')).toBeVisible();
  await expect(page.getByLabel('Order ID:')).toBeVisible();
  await expect(menuPage.themeToggle).toHaveAccessibleName('Toggle dark theme');

  await loginPage.goto();
  await expect(loginPage.usernameInput).toBeVisible();
  await expect(loginPage.passwordInput).toBeVisible();
  await expect(loginPage.loginButton).toHaveAccessibleName('Login');
});

test('N-02 order can be placed with the keyboard only @regression', async ({ menuPage, page }) => {
  await menuPage.goto();
  await expect(menuPage.menuItems).toHaveCount(5);

  await menuPage.itemQuantity(0).locator('xpath=following-sibling::button').focus(); // "+" button
  await page.keyboard.press('Enter');
  await expect(menuPage.totalItems).toHaveText('1');

  await menuPage.customerNameInput.focus();
  await page.keyboard.type('keyboard user');
  await expect(menuPage.placeOrderButton).toBeEnabled();
  // Tab order after the name field: cart "Remove" button, then Place Order
  await page.keyboard.press('Tab');
  await expect(menuPage.cartLines.getByRole('button', { name: 'Remove' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(menuPage.placeOrderButton).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(menuPage.notification).toContainText('Order placed successfully');
});
