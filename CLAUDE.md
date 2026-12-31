# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A Playwright Test (TypeScript) suite for the "Awesome Pizza" web app. The app is **not in this repo**: it must already be running at `http://localhost:3000` (Express, static pages plus a JSON API under `/api`). There is no `webServer` entry in `playwright.config.ts`, and `package.json` has no scripts. `TEST_PLAN.md` lists every test case ID (M-, C-, O-, L-, A-, P-, T-, API-, N-) and the app's risks.

## Commands

```
npx playwright test                                  # everything, all projects
npx playwright test --project=chromium               # Chromium only (full suite)
npx playwright test tests/ui/cart.spec.ts            # one file
npx playwright test -g "C-02"                        # one test by title/ID
npx playwright test --grep @smoke                    # smoke suite (also what firefox/webkit run)
npx playwright test nonfunctional/visual --update-snapshots   # regenerate visual baselines
npx playwright show-report                           # open the HTML report (reporter never auto-opens)
```

The app's login credentials come from `TEST_USER` / `TEST_PASS` env vars, defaulting to `user` / `pass`.

Inside a Claude Code session on this machine, `node` and Chromium are blocked from reaching localhost (`EPERM` / `ERR_ACCESS_DENIED`) even though `curl` works. Tests run fine from a normal Terminal, so ask the user to run them there and paste the results.

## Architecture

- `tests/pages/` holds page objects (`MenuPage`, `OrderPage`, `LoginPage`, `ProtectedPage`). They contain locators and actions only. **Assertions stay in the specs.** `MenuPage` covers the whole home page's menu and cart, and `OrderPage` covers the order lookup section of the same page.
- `tests/fixtures/test.ts` exports an extended `test` that injects the four page objects (`menuPage`, `orderPage`, ...). UI specs import `test, expect` from there, not from `@playwright/test`. API specs use the plain `request` fixture.
- `tests/helpers/api.ts` creates test data (`createOrder`, `updateStatus`, `loginToken`) so UI tests don't depend on the order form working. `tests/fixtures/test-data.ts` has `uniqueName()` (unique per worker and call) and the credentials.
- Specs are grouped as `tests/ui/`, `tests/api/` and `tests/nonfunctional/` (responsive, security, console errors, axe, visual).
- Tags are in the test titles: `@smoke` and `@regression`. Firefox and WebKit projects have `grep: /@smoke/`, so only smoke tests run there.

## Things that are easy to get wrong

- **Known app defects are encoded as `test.fail(true, '<reason>')`.** The test asserts the *correct* behaviour and is expected to fail. If the app gets fixed, the test will start "unexpectedly passing" and you should remove the `test.fail`. Current ones: any status transition is accepted, fractional quantity and unknown pizza names are accepted, `POST /api/orders` with no body returns 500, `PUT /api/orders/:id` needs no auth, customer names are rendered with `innerHTML` (XSS), and axe colour-contrast violations.
- **Setting an auth token in tests:** use `ProtectedPage.setToken()`, which goes to `/` first, then writes `localStorage.auth_token`. Don't use `addInitScript` for the token. It would re-set the token on every navigation and defeat logout and login-redirect tests (`login.js` redirects to `/protected.html` whenever a token exists).
- The app has no delete endpoint, so orders created by tests are never cleaned up. Use `uniqueName()` for customer names.
- The cart is keyed by pizza name and the menu re-renders after every cart change, so locate cart lines by name (`menuPage.cartLine(name)`) rather than by position.
- Visual snapshots (`tests/nonfunctional/visual.spec.ts-snapshots/`) are macOS/Chromium-specific. CI on Linux would need its own baselines.
- `playwright.config.ts` uses 1 retry on CI and 0 locally, and the HTML report uses `open: 'never'` so a failed run doesn't block the terminal.

## Coding standards (as used in the existing `.ts` files)

**Formatting**
- 2-space indent, single quotes, semicolons, trailing commas in multi-line literals. There is no linter or formatter configured, so match the surrounding code.
- Imports: UI specs import `test, expect` from `../fixtures/test`; API and non-functional specs that need no page objects import from `@playwright/test`. Use `import type` for type-only imports. Use relative paths and no file extensions.
- Use `async`/`await` only. Always `await` Playwright actions and web-first assertions.

**Test naming and structure**
- Title format: `<ID> <what is verified> @tag @tag`, where the ID comes from `TEST_PLAN.md` (for example `L-06 RECEIVED to DELIVERING @smoke @regression`). Every test gets `@regression`, and the plan's smoke cases also get `@smoke`.
- One `test.describe` per area. Each spec file maps to a section of the plan.
- When a plan ID needs several tests, repeat the ID, or add a letter suffix when the case is a variant (`O-06b`). Parameterise with a `for` loop over cases and put the case in the title.
- Tests must be independent: create their own data (`createOrder`, `uniqueName()`), never reuse another test's order, and don't rely on test order.
- Mark known app bugs with `test.fail(true, 'Known defect: ...')` at the top of the test body. Don't weaken the assertion and don't use `test.skip` for a bug.

**Page objects (`tests/pages/`)**
- One class per page or area, with a `readonly page: Page` and `readonly` `Locator` fields assigned in the constructor.
- Locators and actions only, never `expect`. Dynamic locators are methods (`itemName(i)`, `cartLine(name)`). Derived locators that need other fields use getters.
- Prefer `getByRole` and `getByLabel`, then element ids (`#place-order-btn`). Avoid positional and XPath selectors, except where there is no better hook (for example the `+` button after `.quantity-display`).
- Actions are named for what the user does (`increaseQuantity`, `fillCustomerName`, `placeOrder`, `lookup`). Navigation is `goto()` using a relative path, because `baseURL` is set in the config.

**Assertions and waiting**
- Use web-first assertions (`await expect(locator).toHaveText(...)`) and let auto-waiting do the work. Never add `waitForTimeout` to make a test pass. The one existing use (500ms in the XSS test) waits for an injected handler to fire, and there is no event to wait on.
- To compare several elements, assert on the whole locator (`toHaveText([...])`, `toHaveCount`) rather than looping.
- Use `expect(...).toBe...` on plain values only for data you already have (API responses, `localStorage`, request payloads). Give API assertions a message when a loop is involved (`expect(res.status(), JSON.stringify(headers))`).
- Stub or fail network calls with `page.route`. When you route a URL pattern that several methods share, check `route.request().method()` and `route.continue()` for the others.

**Types and data**
- Strict TypeScript. Avoid `any`; the only accepted uses are `(window as any).__xss` style probes in `page.evaluate`. Give helper return types (`Promise<Order>`) and export shared types (`Order`, `OrderItem`, `MenuItem`) from `helpers/api.ts`.
- Don't hardcode menu data when it can be read from `/api/daily-menu` (`getMenu`). Where an index maps to a pizza (index 0 is Margherita Pizza), name the constant.
- Keep credentials and environment-specific values in `fixtures/test-data.ts` (env var first, default second), not in specs.
- Setup that isn't the thing under test goes through `helpers/api.ts`, not the UI.
