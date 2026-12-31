import type { Locator, Page } from '@playwright/test';

/**
 * Page object for the home page (menu, cart, place order).
 * Holds locators and actions only; assertions stay in the specs.
 */
export class MenuPage {
  readonly page: Page;

  // Header
  readonly header: Locator;
  readonly mainHeading: Locator;
  readonly menuHeading: Locator;
  readonly themeToggle: Locator;
  readonly loginLink: Locator;

  // Menu
  readonly menuItems: Locator;
  readonly menuImages: Locator;

  // Cart and order form
  readonly customerNameInput: Locator;
  readonly cartItems: Locator;
  readonly totalItems: Locator;
  readonly placeOrderButton: Locator;

  // Notification
  readonly notification: Locator;

  constructor(page: Page) {
    this.page = page;

    this.header = page.locator('header');
    this.mainHeading = page.getByRole('heading', { name: /Awesome Pizza/, level: 1 });
    this.menuHeading = page.getByRole('heading', { name: "Today's Menu" });
    this.themeToggle = page.locator('#theme-toggle');
    this.loginLink = page.getByRole('link', { name: /Login/ });

    this.menuItems = page.locator('#menu-container .menu-item');
    this.menuImages = this.menuItems.locator('img');

    this.customerNameInput = page.locator('#customer-name');
    this.cartItems = page.locator('#cart-items');
    this.totalItems = page.locator('#total-items');
    this.placeOrderButton = page.locator('#place-order-btn');

    this.notification = page.locator('#notification');
  }

  async goto() {
    await this.page.goto('/');
  }

  // Per-item locators
  menuItem(index: number): Locator {
    return this.menuItems.nth(index);
  }

  itemName(index: number): Locator {
    return this.menuItem(index).locator('h3');
  }

  itemDescription(index: number): Locator {
    return this.menuItem(index).locator('p');
  }

  itemImage(index: number): Locator {
    return this.menuItem(index).locator('img');
  }

  itemQuantity(index: number): Locator {
    return this.menuItem(index).locator('.quantity-display');
  }

  // Cart
  get emptyCartMessage(): Locator {
    return this.cartItems.locator('.empty-cart');
  }

  get cartLines(): Locator {
    return this.cartItems.locator('.cart-item');
  }

  cartLine(name: string): Locator {
    return this.cartLines.filter({ has: this.page.getByText(name, { exact: true }) });
  }

  async removeFromCart(name: string) {
    await this.cartLine(name).getByRole('button', { name: 'Remove' }).click();
  }

  // Actions
  async increaseQuantity(index: number) {
    await this.menuItem(index).locator('.quantity-btn', { hasText: '+' }).click();
  }

  async decreaseQuantity(index: number) {
    await this.menuItem(index).locator('.quantity-btn', { hasText: '−' }).click();
  }

  async fillCustomerName(name: string) {
    await this.customerNameInput.fill(name);
  }

  async placeOrder() {
    await this.placeOrderButton.click();
  }

  async toggleTheme() {
    await this.themeToggle.click();
  }
}
