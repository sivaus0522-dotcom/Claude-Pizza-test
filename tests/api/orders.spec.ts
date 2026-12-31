import { test, expect } from '@playwright/test';
import { createOrder, getOrder, updateStatus } from '../helpers/api';
import { uniqueName } from '../fixtures/test-data';

const ITEM = { name: 'Margherita Pizza', quantity: 1 };

test.describe('API: create order', () => {
  test('API-02 valid order is created with status RECEIVED @smoke @regression', async ({ request }) => {
    const sender = uniqueName('api');
    const contents = [ITEM, { name: 'Pepperoni Pizza', quantity: 3 }];
    const res = await request.post('/api/orders', { data: { sender, contents } });

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({ id: expect.any(String), sender, status: 'RECEIVED', contents });
    expect(body.data.id).not.toBe('');
  });

  test.describe('API-03 validation', () => {
    const post = (request: import('@playwright/test').APIRequestContext, data: unknown) =>
      request.post('/api/orders', { data: data as object });

    test('missing sender is rejected @regression', async ({ request }) => {
      const res = await post(request, { contents: [ITEM] });
      expect(res.status()).toBe(400);
      expect((await res.json()).success).toBe(false);
    });

    test('empty contents is rejected @regression', async ({ request }) => {
      const res = await post(request, { sender: 'x', contents: [] });
      expect(res.status()).toBe(400);
    });

    test('empty object is rejected @regression', async ({ request }) => {
      const res = await post(request, {});
      expect(res.status()).toBe(400);
    });

    test('missing request body is rejected with 400 @regression', async ({ request }) => {
      test.fail(true, 'Known defect: POST /api/orders with no body returns 500 instead of 400');
      const res = await request.post('/api/orders');
      expect(res.status()).toBe(400);
    });

    for (const quantity of [0, -1]) {
      test(`quantity ${quantity} is rejected @regression`, async ({ request }) => {
        const res = await post(request, { sender: 'x', contents: [{ name: ITEM.name, quantity }] });
        expect(res.status()).toBe(400);
      });
    }

    test('non-integer quantity is rejected @regression', async ({ request }) => {
      test.fail(true, 'Known defect: quantity 1.5 is accepted (201)');
      const res = await post(request, { sender: 'x', contents: [{ name: ITEM.name, quantity: 1.5 }] });
      expect(res.status()).toBe(400);
    });

    test('unknown pizza name is rejected @regression', async ({ request }) => {
      test.fail(true, 'Known defect: item names are not validated against the menu (201)');
      const res = await post(request, { sender: 'x', contents: [{ name: 'Hawaiian', quantity: 1 }] });
      expect(res.status()).toBe(400);
    });

    test('wrong types are rejected @regression', async ({ request }) => {
      const res = await post(request, { sender: 123, contents: 'pizza' });
      expect(res.status()).toBe(400);
    });
  });
});

test.describe('API: get and update order', () => {
  test('API-04 GET returns the created order, unknown id returns 404 @smoke @regression', async ({ request }) => {
    const order = await createOrder(request, uniqueName('get'));

    const res = await getOrder(request, order.id);
    expect(res.status()).toBe(200);
    expect((await res.json()).data).toEqual(order);

    const missing = await getOrder(request, 'does-not-exist');
    expect(missing.status()).toBe(404);
    const body = await missing.json();
    expect(body.success).toBe(false);
    expect(body.message).toBe("Order with ID 'does-not-exist' not found");
  });

  test('API-05 valid transitions succeed @regression', async ({ request }) => {
    const a = await createOrder(request, uniqueName('flow'));
    for (const status of ['DELIVERING', 'DELIVERED']) {
      const res = await updateStatus(request, a.id, status);
      expect(res.status()).toBe(200);
      expect((await res.json()).data.status).toBe(status);
    }
    expect((await (await getOrder(request, a.id)).json()).data.status).toBe('DELIVERED');

    const b = await createOrder(request, uniqueName('cancel'));
    const res = await updateStatus(request, b.id, 'CANCELED');
    expect(res.status()).toBe(200);
    expect((await res.json()).data.status).toBe('CANCELED');
  });

  test('API-06 invalid status value is rejected @regression', async ({ request }) => {
    const order = await createOrder(request, uniqueName('badstatus'));
    const res = await updateStatus(request, order.id, 'BOGUS');
    expect(res.status()).toBe(400);
    expect((await (await getOrder(request, order.id)).json()).data.status).toBe('RECEIVED');
  });

  test('API-06 updating an unknown order returns 404 @regression', async ({ request }) => {
    const res = await updateStatus(request, 'does-not-exist', 'DELIVERING');
    expect(res.status()).toBe(404);
  });

  test('API-06 RECEIVED to DELIVERED (skipping DELIVERING) is rejected @regression', async ({ request }) => {
    test.fail(true, 'Known defect: server accepts any status transition');
    const order = await createOrder(request, uniqueName('skip'));
    const res = await updateStatus(request, order.id, 'DELIVERED');
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test('API-06 DELIVERED to RECEIVED is rejected @regression', async ({ request }) => {
    test.fail(true, 'Known defect: server accepts any status transition');
    const order = await createOrder(request, uniqueName('reopen'));
    await updateStatus(request, order.id, 'DELIVERING');
    await updateStatus(request, order.id, 'DELIVERED');
    const res = await updateStatus(request, order.id, 'RECEIVED');
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test('API-06 CANCELED to DELIVERING is rejected @regression', async ({ request }) => {
    test.fail(true, 'Known defect: server accepts any status transition');
    const order = await createOrder(request, uniqueName('uncancel'));
    await updateStatus(request, order.id, 'CANCELED');
    const res = await updateStatus(request, order.id, 'DELIVERING');
    expect(res.status()).toBeGreaterThanOrEqual(400);
  });

  test('API-09 order IDs are unique @regression', async ({ request }) => {
    const orders = await Promise.all(Array.from({ length: 10 }, () => createOrder(request, uniqueName('uniq'))));
    const ids = orders.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
