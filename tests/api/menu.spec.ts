import { test, expect } from '@playwright/test';

test.describe('API: daily menu', () => {
  test('API-01 GET /api/daily-menu returns the menu @smoke @regression', async ({ request }) => {
    const res = await request.get('/api/daily-menu');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveLength(5);
    for (const item of body.data) {
      expect(item).toEqual(
        expect.objectContaining({
          name: expect.any(String),
          description: expect.any(String),
          imageUrl: expect.any(String),
        }),
      );
      expect(item.name).not.toBe('');
    }
    expect(body.data.map((i: { name: string }) => i.name)).toEqual([
      'Margherita Pizza',
      'Pepperoni Pizza',
      'Quattro Stagioni',
      'Vegetarian Delight',
      'BBQ Chicken Pizza',
    ]);
  });
});
