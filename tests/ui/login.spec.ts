import { test, expect } from '../fixtures/test';
import { CREDENTIALS } from '../fixtures/test-data';
import { loginToken } from '../helpers/api';

test.describe('Login', () => {
  test('A-01 home page Login link goes to /login.html @regression', async ({ menuPage, page }) => {
    await menuPage.goto();
    await menuPage.loginLink.click();
    await expect(page).toHaveURL(/\/login\.html$/);
  });

  test('A-02 valid credentials redirect to protected page and store a token @smoke @regression', async ({ loginPage, protectedPage, page }) => {
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);

    await expect(page).toHaveURL(/\/protected\.html$/);
    await expect(protectedPage.logoutButton).toBeVisible();
    expect(await protectedPage.getToken()).toBeTruthy();
  });

  test('A-03 wrong password shows an error and sets no token @regression', async ({ loginPage, protectedPage, page }) => {
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, 'wrong');

    await expect(loginPage.error).toHaveText('Invalid username or password');
    await expect(page).toHaveURL(/\/login\.html$/);
    expect(await protectedPage.getToken()).toBeNull();
  });

  test('A-04 wrong username shows an error @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('nobody', CREDENTIALS.password);
    await expect(loginPage.error).toHaveText('Invalid username or password');
  });

  test('A-05 empty credentials show an error @regression', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.loginButton.click();
    await expect(loginPage.error).toHaveText('Invalid username or password');
  });

  test('A-06 Enter in the password field submits @regression', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.fill(CREDENTIALS.username, CREDENTIALS.password);
    await loginPage.passwordInput.press('Enter');
    await expect(page).toHaveURL(/\/protected\.html$/);
  });

  test('A-07 logged-in user visiting /login.html is redirected @regression', async ({ request, protectedPage, page }) => {
    await protectedPage.setToken(await loginToken(request, CREDENTIALS.username, CREDENTIALS.password));
    await page.goto('/login.html');
    await expect(page).toHaveURL(/\/protected\.html$/);
  });

  test('A-08 unreachable server shows "server unreachable" @regression', async ({ loginPage, page }) => {
    await page.route('**/api/login', (route) => route.abort());
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password);
    await expect(loginPage.error).toContainText('server unreachable');
  });

  test('A-09 username is trimmed, password is case-sensitive @regression', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.login(CREDENTIALS.username, CREDENTIALS.password.toUpperCase());
    await expect(loginPage.error).toHaveText('Invalid username or password');

    await loginPage.login(`  ${CREDENTIALS.username}  `, CREDENTIALS.password);
    await expect(page).toHaveURL(/\/protected\.html$/);
  });
});
