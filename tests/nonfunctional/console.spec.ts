import { test, expect } from '@playwright/test';

for (const path of ['/', '/login.html', '/protected.html']) {
  test(`N-03 ${path} loads without console errors or failed requests @regression`, async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`failed: ${r.url()} ${r.failure()?.errorText}`));
    page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`));

    await page.goto(path);
    await page.waitForLoadState('networkidle');

    expect(problems).toEqual([]);
  });
}
