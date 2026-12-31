import { test, expect } from '../fixtures/test';
import { CREDENTIALS } from '../fixtures/test-data';
import { loginToken } from '../helpers/api';

test.describe('Protected area', () => {
  test('P-01 without a token the page asks the user to log in @regression', async ({ protectedPage }) => {
    await protectedPage.goto();

    await expect(protectedPage.authRequiredMessage).toBeVisible();
    await expect(protectedPage.authRequiredMessage).toContainText('This page is only visible to logged-in users');
    await expect(protectedPage.cards).toHaveCount(0);
    await expect(protectedPage.logoutButton).toBeHidden();
  });

  test('P-02 with a valid token the 4 cards render @smoke @regression', async ({ request, protectedPage }) => {
    await protectedPage.setToken(await loginToken(request, CREDENTIALS.username, CREDENTIALS.password));
    await protectedPage.goto();

    await expect(protectedPage.logoutButton).toBeVisible();
    await expect(protectedPage.cards).toHaveCount(4);
    await expect(protectedPage.card('Secret Recipes').locator('li')).not.toHaveCount(0);
    await expect(protectedPage.card('Staff Discount')).toContainText(/\S/);
    await expect(protectedPage.card('VIP Code')).toContainText(/\S/);
    await expect(protectedPage.card('Delivery Note')).toContainText(/\S/);
    await expect(protectedPage.authRequiredMessage).toBeHidden();
  });

  test('P-03 logout removes the token and redirects to login @regression', async ({ loginPage, protectedPage, page }) => {
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
    await expect(page).toHaveURL(/\/protected\.html$/);

    await protectedPage.logoutButton.click();

    await expect(page).toHaveURL(/\/login\.html$/);
    expect(await protectedPage.getToken()).toBeNull();
  });

  test('P-04 after logout the protected page shows no data @regression', async ({ loginPage, protectedPage, page }) => {
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
    await protectedPage.logoutButton.click();
    await expect(page).toHaveURL(/\/login\.html$/);

    await protectedPage.goto();

    await expect(protectedPage.authRequiredMessage).toBeVisible();
    await expect(protectedPage.cards).toHaveCount(0);
  });

  test('P-05 invalid token is cleared and redirects to login @regression', async ({ protectedPage, page }) => {
    await protectedPage.setToken('not-a-valid-token');
    await protectedPage.goto();

    await expect(page).toHaveURL(/\/login\.html$/);
    expect(await protectedPage.getToken()).toBeNull();
  });

  test('P-06 failed protected-data call shows an error message @regression', async ({ request, protectedPage, page }) => {
    await protectedPage.setToken(await loginToken(request, CREDENTIALS.username, CREDENTIALS.password));
    await page.route('**/api/protected', (route) => route.abort());
    await protectedPage.goto();

    await expect(protectedPage.dataContainer).toHaveText('Failed to load protected data.');
    await expect(protectedPage.cards).toHaveCount(0);
  });

  test('P-07 login link works for unauthenticated users @regression', async ({ protectedPage, page }) => {
    await protectedPage.goto();
    await protectedPage.loginLink.click();
    await expect(page).toHaveURL(/\/login\.html$/);
  });
});
