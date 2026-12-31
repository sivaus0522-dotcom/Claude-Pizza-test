import { test, expect } from '../fixtures/test';
import { createOrder, getOrder } from '../helpers/api';
import { uniqueName } from '../fixtures/test-data';

test.describe('Order lookup and management', () => {
  test.beforeEach(async ({ menuPage }) => {
    await menuPage.goto();
  });

  test('L-01 lookup shows customer, status and items @regression', async ({ request, orderPage }) => {
    const name = uniqueName('lookup');
    const order = await createOrder(request, name, [
      { name: 'Margherita Pizza', quantity: 2 },
      { name: 'BBQ Chicken Pizza', quantity: 1 },
    ]);

    await orderPage.lookup(order.id);

    await expect(orderPage.details).toBeVisible();
    await expect(orderPage.orderIdValue).toHaveText(order.id);
    await expect(orderPage.customerValue).toHaveText(name);
    await expect(orderPage.statusBadge).toHaveText('RECEIVED');
    await expect(orderPage.contentItems).toHaveCount(2);
    await expect(orderPage.contentItems.nth(0)).toContainText('Margherita Pizza');
    await expect(orderPage.contentItems.nth(0)).toContainText('×2');
    await expect(orderPage.contentItems.nth(1)).toContainText('BBQ Chicken Pizza');
    await expect(orderPage.contentItems.nth(1)).toContainText('×1');
    await expect(orderPage.notification).toHaveText('Order found');
  });

  test('L-02 empty ID shows a prompt @regression', async ({ orderPage }) => {
    await orderPage.lookupButton.click();
    await expect(orderPage.notification).toHaveClass(/error/);
    await expect(orderPage.notification).toHaveText('Please enter an order ID');
    await expect(orderPage.details).toBeHidden();
  });

  test('L-03 unknown ID shows "Order not found" and hides details @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('notfound'));
    await orderPage.lookup(order.id);
    await expect(orderPage.details).toBeVisible();

    await orderPage.lookup('order-does-not-exist');

    await expect(orderPage.notification).toHaveClass(/error/);
    await expect(orderPage.notification).toContainText('Order not found');
    await expect(orderPage.details).toBeHidden();
  });

  test('L-04 pressing Enter in the ID field triggers lookup @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('enter'));
    await orderPage.orderIdInput.fill(order.id);
    await orderPage.orderIdInput.press('Enter');
    await expect(orderPage.details).toBeVisible();
    await expect(orderPage.orderIdValue).toHaveText(order.id);
  });

  test('L-05 RECEIVED shows Mark as Delivering and Cancel Order @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('received'));
    await orderPage.lookup(order.id);

    await expect(orderPage.statusBadge).toHaveText('RECEIVED');
    await expect(orderPage.markDeliveringButton).toBeVisible();
    await expect(orderPage.cancelButton).toBeVisible();
    await expect(orderPage.actionButtons).toHaveCount(2);
  });

  test('L-06 RECEIVED to DELIVERING @smoke @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('delivering'));
    await orderPage.lookup(order.id);
    await orderPage.markDeliveringButton.click();

    await expect(orderPage.statusBadge).toHaveText('DELIVERING');
    await expect(orderPage.markDeliveredButton).toBeVisible();
    await expect(orderPage.actionButtons).toHaveCount(1);
    await expect(orderPage.notification).toHaveText('Order status updated to DELIVERING');
  });

  test('L-07 DELIVERING to DELIVERED leaves no action buttons @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('delivered'));
    await orderPage.lookup(order.id);
    await orderPage.markDeliveringButton.click();
    await orderPage.markDeliveredButton.click();

    await expect(orderPage.statusBadge).toHaveText('DELIVERED');
    await expect(orderPage.actionButtons).toHaveCount(0);
  });

  test('L-08 RECEIVED to CANCELED leaves no action buttons @regression', async ({ request, orderPage }) => {
    const order = await createOrder(request, uniqueName('cancel'));
    await orderPage.lookup(order.id);
    await orderPage.cancelButton.click();

    await expect(orderPage.statusBadge).toHaveText('CANCELED');
    await expect(orderPage.actionButtons).toHaveCount(0);
  });

  test('L-09 status persists after re-lookup and reload @regression', async ({ request, orderPage, page }) => {
    const order = await createOrder(request, uniqueName('persist'));
    await orderPage.lookup(order.id);
    await orderPage.markDeliveringButton.click();
    await expect(orderPage.statusBadge).toHaveText('DELIVERING');

    await orderPage.lookupButton.click();
    await expect(orderPage.statusBadge).toHaveText('DELIVERING');

    await page.reload();
    await expect(orderPage.details).toBeHidden();
    await orderPage.lookup(order.id);
    await expect(orderPage.statusBadge).toHaveText('DELIVERING');
  });

  test('L-10 failed status update shows an error and keeps the old status @regression', async ({ request, orderPage, page }) => {
    const order = await createOrder(request, uniqueName('updatefail'));
    await orderPage.lookup(order.id);
    await expect(orderPage.statusBadge).toHaveText('RECEIVED');

    await page.route('**/api/orders/*', (route) =>
      route.request().method() === 'PUT'
        ? route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Oven broken' }),
          })
        : route.continue(),
    );
    await orderPage.markDeliveringButton.click();

    await expect(orderPage.notification).toHaveClass(/error/);
    await expect(orderPage.notification).toContainText('Failed to update order: Oven broken');
    await expect(orderPage.statusBadge).toHaveText('RECEIVED');

    // Server state is unchanged too
    const res = await getOrder(request, order.id);
    expect((await res.json()).data.status).toBe('RECEIVED');
  });

  for (const id of ['../', '<script>window.__xss=1</script>', "' OR 1=1 --"]) {
    test(`L-11 unsafe ID ${JSON.stringify(id)} is handled safely @regression`, async ({ orderPage, page }) => {
      let dialogSeen = false;
      page.on('dialog', async (d) => {
        dialogSeen = true;
        await d.dismiss();
      });

      await orderPage.lookup(id);

      await expect(orderPage.notification).toHaveClass(/error/);
      await expect(orderPage.details).toBeHidden();
      expect(dialogSeen).toBe(false);
      expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    });
  }
});
