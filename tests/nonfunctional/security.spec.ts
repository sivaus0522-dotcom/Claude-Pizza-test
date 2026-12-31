import { test, expect } from '../fixtures/test';
import { createOrder } from '../helpers/api';
import { uniqueName } from '../fixtures/test-data';

test.describe('N-04 security', () => {
  test('HTML/script injection in the name is not executed @regression', async ({ menuPage, orderPage, page }) => {
    test.fail(true, 'Known defect: customer name is rendered via innerHTML, so injected markup executes (TEST_PLAN risk 1)');

    let dialogSeen = false;
    page.on('dialog', async (d) => {
      dialogSeen = true;
      await d.dismiss();
    });

    await menuPage.goto();
    await menuPage.increaseQuantity(0);
    await menuPage.fillCustomerName(`<img src=x onerror="window.__xss=1;alert(1)">${uniqueName()}`);
    await menuPage.placeOrder();

    await expect(menuPage.notification).toHaveClass(/success/);
    await expect(orderPage.details).toBeVisible();
    await page.waitForTimeout(500); // let any onerror handler fire

    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    expect(dialogSeen).toBe(false);
  });

  test('PUT /api/orders/:id requires authentication @regression', async ({ request }) => {
    test.fail(true, 'Known defect: anyone can change any order status without a token (TEST_PLAN risk 2)');

    const order = await createOrder(request, uniqueName('noauth'));
    const res = await request.put(`/api/orders/${order.id}`, { data: { status: 'CANCELED' } });
    expect([401, 403]).toContain(res.status());
  });
});
