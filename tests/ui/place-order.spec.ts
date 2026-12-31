import { test, expect } from '../fixtures/test';
import { uniqueName } from '../fixtures/test-data';

test.describe('Place order', () => {
  test.beforeEach(async ({ menuPage }) => {
    await menuPage.goto();
    await expect(menuPage.menuItems).toHaveCount(5);
  });

  test('O-01 button disabled with empty cart and empty name @regression', async ({ menuPage }) => {
    await expect(menuPage.placeOrderButton).toBeDisabled();
  });

  test('O-02 button disabled with only a name, or only items @regression', async ({ menuPage }) => {
    await menuPage.fillCustomerName(uniqueName());
    await expect(menuPage.placeOrderButton).toBeDisabled();

    await menuPage.fillCustomerName('');
    await menuPage.increaseQuantity(0);
    await expect(menuPage.placeOrderButton).toBeDisabled();

    await menuPage.fillCustomerName(uniqueName());
    await expect(menuPage.placeOrderButton).toBeEnabled();
  });

  test('O-03 button disabled when the name is whitespace only @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName('    ');
    await expect(menuPage.placeOrderButton).toBeDisabled();
  });

  test('O-04 happy path: order placed, form cleared, details shown @smoke @regression', async ({ menuPage, orderPage }) => {
    const name = uniqueName('happy');
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(2);
    await menuPage.fillCustomerName(name);
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/success/);
    await expect(menuPage.notification).toHaveText(/Order placed successfully! Order ID: order-[\w-]+/);
    const id = (await menuPage.notification.innerText()).match(/Order ID: (\S+)/)![1];

    // Cart and name cleared
    await expect(menuPage.emptyCartMessage).toBeVisible();
    await expect(menuPage.totalItems).toHaveText('0');
    await expect(menuPage.customerNameInput).toHaveValue('');
    await expect(menuPage.itemQuantity(0)).toHaveText('0');

    // Order details shown and ID prefilled
    await expect(orderPage.details).toBeVisible();
    await expect(orderPage.orderIdInput).toHaveValue(id);
    await expect(orderPage.orderIdValue).toHaveText(id);
    await expect(orderPage.customerValue).toHaveText(name);
    await expect(orderPage.statusBadge).toHaveText('RECEIVED');
    await expect(orderPage.contentItems).toHaveCount(2);
  });

  test('O-05 POST payload has the right sender and contents @regression', async ({ menuPage, page }) => {
    const name = uniqueName('payload');
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(1);
    await menuPage.fillCustomerName(`  ${name}  `);

    const [request] = await Promise.all([
      page.waitForRequest((r) => r.url().endsWith('/api/orders') && r.method() === 'POST'),
      menuPage.placeOrder(),
    ]);

    expect(request.postDataJSON()).toEqual({
      sender: name, // trimmed
      contents: [
        { name: 'Margherita Pizza', quantity: 2 },
        { name: 'Pepperoni Pizza', quantity: 1 },
      ],
    });
  });

  test('O-06 API failure shows an error and keeps the cart @regression', async ({ menuPage, page }) => {
    await page.route('**/api/orders', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Kitchen on fire' }),
          })
        : route.continue(),
    );
    const name = uniqueName('fail');
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName(name);
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/error/);
    await expect(menuPage.notification).toContainText('Failed to place order: Kitchen on fire');
    await expect(menuPage.totalItems).toHaveText('1');
    await expect(menuPage.customerNameInput).toHaveValue(name);
  });

  test('O-06b network error shows an error and keeps the cart @regression', async ({ menuPage, page }) => {
    await page.route('**/api/orders', (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue(),
    );
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName(uniqueName('abort'));
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/error/);
    await expect(menuPage.notification).toContainText('Error placing order');
    await expect(menuPage.totalItems).toHaveText('1');
  });

  test('O-07 notification auto-hides after about 3 seconds @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName(uniqueName('hide'));
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/show/);
    await expect(menuPage.notification).not.toHaveClass(/show/, { timeout: 6_000 });
  });

  for (const [label, name] of [
    ['quotes', `O'Brien "Bob" ${Date.now()}`],
    ['unicode', `Zoë 🍕 日本語 ${Date.now()}`],
    ['very long name', `L${'x'.repeat(300)}${Date.now()}`],
  ] as const) {
    test(`O-08 name with ${label} is rendered as text @regression`, async ({ menuPage, orderPage }) => {
      await menuPage.increaseQuantity(0);
      await menuPage.fillCustomerName(name);
      await menuPage.placeOrder();

      await expect(menuPage.notification).toHaveClass(/success/);
      await expect(orderPage.customerValue).toHaveText(name);
      await expect(menuPage.menuItems).toHaveCount(5);
    });
  }

  test('O-08 HTML in the name is rendered as text, not markup @regression', async ({ menuPage, orderPage }) => {
    test.fail(true, 'Known defect: order details are built with innerHTML, so HTML in the name is rendered as markup (see TEST_PLAN risk 1)');

    const name = `<b>bold</b>${Date.now()}`;
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName(name);
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/success/);
    await expect(orderPage.customerValue).toHaveText(name);
    await expect(orderPage.customerValue.locator('b')).toHaveCount(0);
  });
});
