# Awesome Pizza Playwright Test Suite

Automated Playwright tests for the Awesome Pizza web app. The suite covers menu and cart behavior, ordering, order management, login and protected content, theming, API contracts, accessibility, responsiveness, security, console errors, and visual regression.

## Prerequisites

- Node.js
- Playwright browser binaries
- The Awesome Pizza app running at `http://localhost:3000`

Install dependencies:

```bash
npm install
npx playwright install
```

The app provides an Express-served UI and JSON API under `/api`. It must be started separately; this repository has no `webServer` configuration and no npm scripts.

## Configuration

The Playwright configuration uses `http://localhost:3000` as `baseURL`.

Optional login credentials default to `user` / `pass` and can be overridden through environment variables:

```bash
export TEST_USER=user
export TEST_PASS=pass
```

Credentials can also be placed in a `.env` file. `.env` is ignored by Git.

## Running the tests

Run the complete suite:

```bash
npx playwright test
```

Run one browser project:

```bash
npx playwright test --project=chromium
```

Firefox and WebKit run smoke tests only.

Run a test file:

```bash
npx playwright test tests/ui/cart.spec.ts
```

Run tests by ID or tag:

```bash
npx playwright test -g "C-02"
npx playwright test --grep @smoke
npx playwright test --grep @regression
```

Open the HTML report:

```bash
npx playwright show-report
```

Regenerate visual snapshots:

```bash
npx playwright test tests/nonfunctional/visual.spec.ts --update-snapshots
```

> Visual snapshots in this repository are Chromium/macOS-specific. CI running Linux may require separate baselines.

## Project structure

```text
tests/
  api/             API contract tests
  fixtures/        Shared fixtures and test data
  helpers/         API setup helpers
  nonfunctional/   Accessibility, responsive, security, console, and visual tests
  pages/           Page objects
  ui/              Browser UI tests
TEST_PLAN.md       Test cases, coverage, risks, and priorities
```

Page objects contain locators and user actions only. Assertions remain in the spec files.

## Test conventions

- Test titles start with a test-plan ID, such as `C-02`, and include `@smoke` and/or `@regression`.
- Chromium runs the full suite; Firefox and WebKit run smoke tests.
- Tests create independent test data. Orders are not deleted because the app has no delete endpoint.
- Unique customer names are generated with `uniqueName()` in `tests/fixtures/test-data.ts`.
- Retries are disabled locally and set to one retry in CI.
- Traces are captured on the first retry, and screenshots are captured on failure.

Known application defects are intentionally asserted and marked with `test.fail(...)` in the specs. The test suite treats those cases as expected failures; remove a `test.fail` only when the defect is fixed.

## Local execution note

If Playwright is started from a Claude Code session on this machine, Node and Chromium may be blocked from connecting to `localhost` even though `curl` can reach it. Run the tests from a normal terminal and paste the results back if needed.
