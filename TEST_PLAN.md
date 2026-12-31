# Test Plan – Awesome Pizza (http://localhost:3000)

Status: PROPOSAL. No tests have been written yet.

## 1. Application overview

Express-served static site plus a JSON API. Findings come from reading the served HTML/JS and probing read-only endpoints.

| Page | Purpose |
|---|---|
| `/` (index.html) | Menu, cart, place order, order lookup/management, theme toggle, link to login |
| `/login.html` | Staff login (hint on page: `user` / `pass`) |
| `/protected.html` | Staff-only data (secret recipes, staff discount, VIP code, delivery note), logout |

| API | Method | Notes |
|---|---|---|
| `/api/daily-menu` | GET | 5 pizzas: Margherita, Pepperoni, Quattro Stagioni, Vegetarian Delight, BBQ Chicken |
| `/api/orders` | POST | Body `{sender, contents:[{name, quantity}]}` → `{success, data:{id,status,...}}` |
| `/api/orders/:id` | GET | 404 `{success:false, message:"Order with ID '...' not found"}` if missing |
| `/api/orders/:id` | PUT | Body `{status}`; used for RECEIVED → DELIVERING → DELIVERED, or RECEIVED → CANCELED |
| `/api/login` | POST | Body `{username, password}` → `{success, token}` |
| `/api/protected` | GET | `Authorization: Bearer <token>`; 401 if invalid |

Client state: `localStorage.auth_token` (session), `localStorage.theme` (`dark`/`light`). The cart is in memory only.

## 2. Scope

In scope: the three pages, UI behaviour, API contract, auth flow, basic accessibility and responsiveness.
Out of scope: load/performance testing, third-party services, the visual design of the images.

## 3. Test approach and tooling

- Playwright Test (TypeScript), already initialised in this repo.
- **UI tests** (`tests/ui/*.spec.ts`) cover user flows through the browser.
- **API tests** (`tests/api/*.spec.ts`) use Playwright's `request` fixture directly against `/api`.
- Set `baseURL: 'http://localhost:3000'` in `playwright.config.ts`. Optionally add a `webServer` entry if the app start command is known.
- Use Page Object classes (`MenuPage`, `OrderPage`, `LoginPage`, `ProtectedPage`) and stable locators (`#id`, role, label). The app already exposes ids for most elements.
- Isolation: each test gets a fresh browser context, so localStorage and the cart start clean. Orders are created through the API or UI per test and are never shared between tests. Use unique customer names such as `test-<timestamp>`.
- Authenticated tests log in once through the API and reuse `storageState`.
- Browsers: Chromium for every test. Firefox and WebKit for the smoke and critical-path suites only.

## 4. Test cases

Priority: P0 = critical path, P1 = important, P2 = nice to have.

### 4.1 Menu (home page)
| ID | Case | Pri |
|---|---|---|
| M-01 | Page title is "Awesome Pizza - Order Online"; header and heading are visible | P0 |
| M-02 | Menu shows 5 items, each with name, description, image, and a quantity of 0 | P0 |
| M-03 | Menu items match `/api/daily-menu` data | P1 |
| M-04 | A broken image falls back to the placeholder SVG (mock the image route to abort) | P2 |
| M-05 | A menu API failure (mock 500) shows an error notification and an empty menu | P1 |

### 4.2 Cart
| ID | Case | Pri |
|---|---|---|
| C-01 | The empty cart shows "Your cart is empty" and Total Items 0 | P0 |
| C-02 | "+" increments the item quantity; the cart line and total update | P0 |
| C-03 | "−" decrements; at 0 the item is removed from the cart | P0 |
| C-04 | "−" on an item with quantity 0 doesn't create negative quantities | P1 |
| C-05 | Multiple different items give the correct per-item quantities and total | P0 |
| C-06 | "Remove" deletes the item entirely and resets its menu quantity to 0 | P1 |
| C-07 | Reloading the page empties the cart (no persistence) | P2 |

### 4.3 Place order
| ID | Case | Pri |
|---|---|---|
| O-01 | The Place Order button is disabled when the cart is empty and the name is empty | P0 |
| O-02 | The button is disabled with a name but no items, and with items but no name | P0 |
| O-03 | The button is disabled when the name is whitespace only | P1 |
| O-04 | **Happy path:** name + items → success notification with Order ID, cart and name cleared, order details shown with status RECEIVED, Order ID field prefilled | P0 |
| O-05 | The POST payload has the correct `sender` and `contents` (assert the request body) | P1 |
| O-06 | An API error (mock 500 or `success:false`) shows "Failed to place order..." and keeps the cart | P1 |
| O-07 | The notification auto-hides after about 3 seconds | P2 |
| O-08 | Names with special characters and HTML (`<b>x</b>`, quotes, unicode, a very long name) are rendered as text and don't break the page | P1 |

### 4.4 Order lookup and management
| ID | Case | Pri |
|---|---|---|
| L-01 | Looking up a valid ID shows customer, status and items | P0 |
| L-02 | An empty ID shows "Please enter an order ID" | P1 |
| L-03 | An unknown ID shows "Order not found" and hides the details | P0 |
| L-04 | Pressing Enter in the ID field triggers the lookup | P2 |
| L-05 | RECEIVED shows "Mark as Delivering" and "Cancel Order" | P0 |
| L-06 | RECEIVED → DELIVERING: the badge updates and the buttons switch to "Mark as Delivered" | P0 |
| L-07 | DELIVERING → DELIVERED: the badge updates and no action buttons remain | P0 |
| L-08 | RECEIVED → CANCELED: the badge updates and no action buttons remain | P0 |
| L-09 | The status persists after re-lookup, and after a reload followed by lookup | P1 |
| L-10 | Status-update failure (mock error) shows an error notification and keeps the old status | P2 |
| L-11 | An ID with special characters (`../`, `<script>`) is handled safely | P2 |

### 4.5 Login
| ID | Case | Pri |
|---|---|---|
| A-01 | The home page "Login" link navigates to `/login.html` | P0 |
| A-02 | Valid credentials (`user` / `pass`) redirect to `/protected.html` and set `auth_token` | P0 |
| A-03 | A wrong password shows "Invalid username or password" and sets no token | P0 |
| A-04 | A wrong username shows the error | P0 |
| A-05 | Empty username and password show the error | P1 |
| A-06 | Enter in the password field submits | P2 |
| A-07 | An already-logged-in user visiting `/login.html` is redirected to protected | P1 |
| A-08 | A server failure on login (abort the route) shows "server unreachable" | P2 |
| A-09 | Whitespace around the username is trimmed; the password is case-sensitive | P2 |

### 4.6 Protected area
| ID | Case | Pri |
|---|---|---|
| P-01 | Without a token, "This page is only visible to logged-in users" and a login link show, and no data renders | P0 |
| P-02 | With a valid token, the 4 cards render (recipes, discount, VIP code, delivery note) and Logout is visible | P0 |
| P-03 | Logout removes the token and redirects to `/login.html` | P0 |
| P-04 | After logout, `/protected.html` shows no data | P1 |
| P-05 | An invalid or expired token (set manually in localStorage) clears it and redirects to login | P0 |
| P-06 | A failed protected-data call shows "Failed to load protected data." | P2 |
| P-07 | The login link on the protected page works for unauthenticated users | P2 |

### 4.7 Theme
| ID | Case | Pri |
|---|---|---|
| T-01 | The toggle switches to dark: the `data-theme="dark"` attribute is set, the icon becomes ☀️, and localStorage `theme=dark` | P1 |
| T-02 | The toggle back switches to light | P1 |
| T-03 | The choice persists across reload and across pages (home, login, protected) | P1 |

### 4.8 API contract tests
| ID | Case | Pri |
|---|---|---|
| API-01 | GET `/api/daily-menu` → 200, `success:true`, items with name, description, imageUrl | P0 |
| API-02 | POST `/api/orders` with valid data → success, id, status `RECEIVED`, contents echoed | P0 |
| API-03 | POST `/api/orders` validation: missing sender, empty contents, missing body, quantity 0 or negative or non-integer, unknown pizza name, wrong types. Record the actual behaviour. | P1 |
| API-04 | GET `/api/orders/:id` returns the created order. Unknown id → 404 with the message shown above. | P0 |
| API-05 | PUT status: valid transitions succeed | P0 |
| API-06 | PUT status: invalid transitions (DELIVERED → RECEIVED, CANCELED → DELIVERING, RECEIVED → DELIVERED) and invalid status values are rejected | P1 |
| API-07 | POST `/api/login` correct, wrong and missing credentials → token or `success:false` | P0 |
| API-08 | GET `/api/protected` with no token, a malformed token and a bad token → 401. A valid token → 200 with the expected fields. | P0 |
| API-09 | Order IDs are unique across multiple orders | P1 |

### 4.9 Non-functional
| ID | Case | Pri |
|---|---|---|
| N-01 | Responsive layouts (mobile 375px, tablet, desktop): no horizontal overflow and the controls are usable | P2 |
| N-02 | Accessibility: run axe on all 3 pages; labels on inputs; keyboard-only order flow; button names | P2 |
| N-03 | No console errors or failed requests on page load | P1 |
| N-04 | Security checks: HTML/script injection in the name field is not executed (the order details and cart use `innerHTML`); the PUT order endpoint has no auth | P1 |
| N-05 | Visual regression snapshots of the home page in light and dark | P2 |

## 5. Risks and likely defects to investigate

These come from reading the client code. They are hypotheses to confirm, not confirmed bugs.

1. `innerHTML` is built from the customer name and item names in `script.js`, so XSS is possible if the server doesn't sanitise (O-08, N-04).
2. `PUT /api/orders/:id` is called from the public page without any token. Anyone can cancel or advance any order (N-04, API-05).
3. Order IDs may be guessable or sequential, so any customer could view someone else's order (API-09).
4. Cart items are keyed by name and interpolated into inline `onclick="...('${name}')"`. A name containing a quote would break these handlers, but the menu is server-defined, so this is low risk.
5. The server-side validation of quantities, unknown item names and status transitions is unknown (API-03, API-06).
6. The auth token is stored in localStorage, and its expiry behaviour is unknown (P-05).

## 6. Test data

- Menu items: the 5 names listed above. Read them from `/api/daily-menu` in tests instead of hardcoding where practical.
- Credentials: `user` / `pass` (from the on-page hint). Keep them in a config or env file, not scattered in tests.
- Orders: created per test via the API helper. They are not cleaned up, since there is no delete endpoint.

## 7. Entry/exit criteria and execution

- Entry: the app is running on port 3000 and `npx playwright test` can reach it.
- Exit: all P0 and P1 cases pass, or the failures are logged as defects, and the P2 cases are reviewed.
- Suites: `@smoke` (M-01, C-02, O-04, L-06, A-02, P-02), `@regression` (everything).
- Retries: 0 locally and 1 in CI. Capture traces on first retry and screenshots on failure.
- Run in parallel. Tests are independent, since each creates its own order.

## 8. Proposed project layout

```
claude-pizza-test/
├── playwright.config.ts          # baseURL, projects, retries, trace/screenshot settings
├── .env                          # TEST_USER, TEST_PASS (gitignored)
├── TEST_PLAN.md
└── tests/
    ├── pages/                    # page objects: locators and actions, no assertions
    │   ├── MenuPage.ts           # menu items, +/- buttons, cart, name field, Place Order
    │   ├── OrderPage.ts          # lookup field, order details, status action buttons
    │   ├── LoginPage.ts          # username, password, login button, error message
    │   └── ProtectedPage.ts      # data cards, logout button, "login required" message
    ├── fixtures/
    │   ├── test.ts               # extended `test` that injects the page objects
    │   ├── auth.setup.ts         # logs in via API and saves storageState
    │   └── test-data.ts          # unique name generator, credentials, menu helper
    ├── helpers/
    │   └── api.ts                # createOrder(), login(), getOrder() for test setup
    ├── api/
    │   ├── menu.spec.ts          # API-01
    │   ├── orders.spec.ts        # API-02 to API-06, API-09
    │   └── auth.spec.ts          # API-07, API-08
    ├── ui/
    │   ├── menu-cart.spec.ts     # M-*, C-*
    │   ├── place-order.spec.ts   # O-*
    │   ├── order-management.spec.ts  # L-*
    │   ├── login.spec.ts         # A-*
    │   ├── protected.spec.ts     # P-*
    │   └── theme.spec.ts         # T-*
    └── nonfunctional/
        ├── a11y.spec.ts          # N-02 (axe)
        ├── responsive.spec.ts    # N-01
        ├── security.spec.ts      # N-04
        └── visual.spec.ts        # N-05 (snapshots)
```

Notes:

- Page objects hold locators and actions only. Assertions stay in the specs, so a failing test reads clearly.
- `helpers/api.ts` sets up test data. UI tests create orders through the API, so a lookup test doesn't depend on the order form working.
- Playwright projects in the config:
  - `setup` runs `auth.setup.ts`.
  - `chromium` runs everything.
  - `firefox` and `webkit` run only tests tagged `@smoke`.
  - `api` runs `tests/api` without launching a browser.
- Tags: `@smoke` and `@regression` in the test titles, run with `--grep`.
- Delete `tests/example.spec.ts`, since it targets playwright.dev.
- Add `.env` and `playwright/.auth/` to `.gitignore`. The second is where the saved login state goes.
- New dependency: `@axe-core/playwright`, for the accessibility tests.
- A smaller first pass is `pages/`, `fixtures/`, `helpers/` and the smoke tests from `ui/` and `api/`. The rest can follow later.

## 9. Suggested implementation order

1. Config: `baseURL`, fixtures, page objects.
2. Smoke suite: M-01, O-04, L-06, A-02, P-02.
3. The remaining P0 UI and API cases.
4. P1 negative/validation and security cases.
5. P2 cases (a11y, responsive, visual).
