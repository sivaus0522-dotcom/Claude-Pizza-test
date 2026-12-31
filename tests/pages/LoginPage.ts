import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;
    this.usernameInput = page.getByLabel('Username:');
    this.passwordInput = page.getByLabel('Password:');
    this.loginButton = page.locator('#login-btn');
    this.error = page.locator('#login-error');
  }

  async goto() {
    await this.page.goto('/login.html');
  }

  async fill(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
  }

  async login(username: string, password: string) {
    await this.fill(username, password);
    await this.loginButton.click();
  }
}
