import { expect, type APIRequestContext } from '@playwright/test';

export type OrderItem = { name: string; quantity: number };
export type MenuItem = { name: string; description: string; imageUrl: string };
export type Order = { id: string; sender: string; status: string; contents: OrderItem[] };

export async function getMenu(request: APIRequestContext): Promise<MenuItem[]> {
  const res = await request.get('/api/daily-menu');
  expect(res.ok()).toBeTruthy();
  return (await res.json()).data;
}

/** Creates an order through the API and returns it. Fails the test if creation fails. */
export async function createOrder(
  request: APIRequestContext,
  sender: string,
  contents: OrderItem[] = [{ name: 'Margherita Pizza', quantity: 1 }],
): Promise<Order> {
  const res = await request.post('/api/orders', { data: { sender, contents } });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).data;
}

export async function getOrder(request: APIRequestContext, id: string) {
  return request.get(`/api/orders/${encodeURIComponent(id)}`);
}

export async function updateStatus(request: APIRequestContext, id: string, status: string) {
  return request.put(`/api/orders/${encodeURIComponent(id)}`, { data: { status } });
}

export async function loginToken(request: APIRequestContext, username: string, password: string): Promise<string> {
  const res = await request.post('/api/login', { data: { username, password } });
  expect(res.ok()).toBeTruthy();
  return (await res.json()).token;
}
