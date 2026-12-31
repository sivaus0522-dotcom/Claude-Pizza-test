import { test, expect } from '../fixtures/test';

const PIZZA_A = 'Margherita Pizza'; // menu index 0
const PIZZA_B = 'Pepperoni Pizza'; // menu index 1

test.describe('Cart', () => {
  test.beforeEach(async ({ menuPage }) => {
    await menuPage.goto();
    await expect(menuPage.menuItems).toHaveCount(5);
  });

  test('C-01 empty cart shows message and total 0 @regression', async ({ menuPage }) => {
    await expect(menuPage.emptyCartMessage).toHaveText('Your cart is empty');
    await expect(menuPage.totalItems).toHaveText('0');
  });

  test('C-02 "+" increments quantity, cart line and total @smoke @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('1');
    await expect(menuPage.cartLine(PIZZA_A)).toContainText('Quantity: 1');
    await expect(menuPage.totalItems).toHaveText('1');

    await menuPage.increaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('2');
    await expect(menuPage.cartLine(PIZZA_A)).toContainText('Quantity: 2');
    await expect(menuPage.totalItems).toHaveText('2');
  });

  test('C-03 "−" decrements and removes the item at 0 @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(0);
    await menuPage.decreaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('1');
    await expect(menuPage.cartLine(PIZZA_A)).toContainText('Quantity: 1');

    await menuPage.decreaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('0');
    await expect(menuPage.cartLines).toHaveCount(0);
    await expect(menuPage.emptyCartMessage).toBeVisible();
    await expect(menuPage.totalItems).toHaveText('0');
  });

  test('C-04 "−" at quantity 0 never goes negative @regression', async ({ menuPage }) => {
    await menuPage.decreaseQuantity(0);
    await menuPage.decreaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('0');
    await expect(menuPage.cartLines).toHaveCount(0);
    await expect(menuPage.totalItems).toHaveText('0');

    // A later "+" starts from 0, not from a negative number
    await menuPage.increaseQuantity(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('1');
  });

  test('C-05 multiple items give correct quantities and total @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(1);
    await menuPage.increaseQuantity(3);
    await menuPage.increaseQuantity(3);
    await menuPage.increaseQuantity(3);

    await expect(menuPage.cartLines).toHaveCount(3);
    await expect(menuPage.cartLine(PIZZA_A)).toContainText('Quantity: 2');
    await expect(menuPage.cartLine(PIZZA_B)).toContainText('Quantity: 1');
    await expect(menuPage.cartLine('Vegetarian Delight')).toContainText('Quantity: 3');
    await expect(menuPage.totalItems).toHaveText('6');
  });

  test('C-06 "Remove" deletes the item and resets its menu quantity @regression', async ({ menuPage }) => {
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(0);
    await menuPage.increaseQuantity(1);

    await menuPage.removeFromCart(PIZZA_A);

    await expect(menuPage.cartLine(PIZZA_A)).toHaveCount(0);
    await expect(menuPage.itemQuantity(0)).toHaveText('0');
    await expect(menuPage.cartLines).toHaveCount(1);
    await expect(menuPage.totalItems).toHaveText('1');
    await expect(menuPage.itemQuantity(1)).toHaveText('1');
  });

  test('C-07 reload empties the cart @regression', async ({ menuPage, page }) => {
    await menuPage.increaseQuantity(0);
    await expect(menuPage.totalItems).toHaveText('1');

    await page.reload();
    await expect(menuPage.menuItems).toHaveCount(5);

    await expect(menuPage.emptyCartMessage).toBeVisible();
    await expect(menuPage.totalItems).toHaveText('0');
    await expect(menuPage.itemQuantity(0)).toHaveText('0');
  });
});
