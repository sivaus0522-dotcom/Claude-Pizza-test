import type { Locator, Page } from '@playwright/test';

export class ProtectedPage {
  readonly page: Page;
  readonly logoutButton: Locator;
  readonly authRequiredMessage: Locator;
  readonly loginLink: Locator;
  readonly dataContainer: Locator;
  readonly cards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.logoutButton = page.locator('#logout-btn');
    this.authRequiredMessage = page.locator('#auth-required-msg');
    this.loginLink = this.authRequiredMessage.getByRole('link', { name: 'Log in' });
    this.dataContainer = page.locator('#protected-data');
    this.cards = page.locator('.protected-card');
  }

  async goto() {
    await this.page.goto('/protected.html');
  }

  card(label: string): Locator {
    return this.cards.filter({ has: this.page.locator('.protected-label', { hasText: label }) });
  }

  /** Stores a token in localStorage without triggering login-page redirects. */
  async setToken(token: string) {
    await this.page.goto('/');
    await this.page.evaluate((t) => localStorage.setItem('auth_token', t), token);
  }

  async getToken() {
    return this.page.evaluate(() => localStorage.getItem('auth_token'));
  }
}
