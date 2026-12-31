import type { Locator, Page } from '@playwright/test';

/** Order lookup and management section of the home page. */
export class OrderPage {
  readonly page: Page;
  readonly orderIdInput: Locator;
  readonly lookupButton: Locator;
  readonly details: Locator;
  readonly statusBadge: Locator;
  readonly contentItems: Locator;
  readonly markDeliveringButton: Locator;
  readonly cancelButton: Locator;
  readonly markDeliveredButton: Locator;
  readonly actionButtons: Locator;
  readonly notification: Locator;

  constructor(page: Page) {
    this.page = page;
    this.orderIdInput = page.locator('#order-id');
    this.lookupButton = page.locator('#lookup-order-btn');
    this.details = page.locator('#order-details');
    this.statusBadge = this.details.locator('.status-badge');
    this.contentItems = this.details.locator('.content-item');
    this.markDeliveringButton = this.details.getByRole('button', { name: 'Mark as Delivering' });
    this.cancelButton = this.details.getByRole('button', { name: 'Cancel Order' });
    this.markDeliveredButton = this.details.getByRole('button', { name: 'Mark as Delivered' });
    this.actionButtons = this.details.getByRole('button');
    this.notification = page.locator('#notification');
  }

  private infoValue(label: string): Locator {
    return this.details
      .locator('.order-info-item')
      .filter({ has: this.page.locator('.order-info-label', { hasText: label }) })
      .locator('.order-info-value');
  }

  get orderIdValue() {
    return this.infoValue('Order ID');
  }

  get customerValue() {
    return this.infoValue('Customer');
  }

  async lookup(id: string) {
    await this.orderIdInput.fill(id);
    await this.lookupButton.click();
  }
}
