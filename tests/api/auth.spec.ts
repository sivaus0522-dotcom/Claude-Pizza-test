import { test, expect } from '@playwright/test';
import { CREDENTIALS } from '../fixtures/test-data';

test.describe('API: auth', () => {
  test('API-07 correct credentials return a token @smoke @regression', async ({ request }) => {
    const res = await request.post('/api/login', { data: CREDENTIALS });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.token).toEqual(expect.any(String));
    expect(body.token).not.toBe('');
  });

  for (const [label, data] of [
    ['wrong password', { username: CREDENTIALS.username, password: 'nope' }],
    ['wrong username', { username: 'nobody', password: CREDENTIALS.password }],
    ['missing credentials', {}],
    ['empty strings', { username: '', password: '' }],
  ] as const) {
    test(`API-07 ${label} is rejected @regression`, async ({ request }) => {
      const res = await request.post('/api/login', { data });
      expect(res.status()).toBe(401);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.token).toBeUndefined();
    });
  }

  test('API-08 no, malformed or bad token returns 401 @regression', async ({ request }) => {
    const cases: Record<string, string>[] = [
      {},
      { Authorization: 'Bearer garbage' },
      { Authorization: 'garbage' },
      { Authorization: 'Bearer ' },
    ];
    for (const headers of cases) {
      const res = await request.get('/api/protected', { headers });
      expect(res.status(), JSON.stringify(headers)).toBe(401);
      expect((await res.json()).success).toBe(false);
    }
  });

  test('API-08 valid token returns protected data @smoke @regression', async ({ request }) => {
    const login = await request.post('/api/login', { data: CREDENTIALS });
    const { token } = await login.json();

    const res = await request.get('/api/protected', { headers: { Authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      secretRecipes: expect.any(Array),
      staffDiscount: expect.any(String),
      vipCode: expect.any(String),
      deliveryNote: expect.any(String),
    });
    expect(body.data.secretRecipes.length).toBeGreaterThan(0);
  });
});
