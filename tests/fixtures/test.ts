import { test as base, expect } from '@playwright/test';
import { MenuPage } from '../pages/MenuPage';
import { OrderPage } from '../pages/OrderPage';
import { LoginPage } from '../pages/LoginPage';
import { ProtectedPage } from '../pages/ProtectedPage';

type Pages = {
  menuPage: MenuPage;
  orderPage: OrderPage;
  loginPage: LoginPage;
  protectedPage: ProtectedPage;
};

export const test = base.extend<Pages>({
  menuPage: async ({ page }, use) => use(new MenuPage(page)),
  orderPage: async ({ page }, use) => use(new OrderPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  protectedPage: async ({ page }, use) => use(new ProtectedPage(page)),
});

export { expect };
