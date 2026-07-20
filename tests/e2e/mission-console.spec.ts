import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const routes = ['/', '/console', '/scan', '/viewer', '/layers', '/anomalies', '/reports', '/integrity', '/export', '/settings'];

function collectPageErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('all application routes render without browser exceptions', async ({ page }) => {
  const errors = collectPageErrors(page);
  for (const route of routes) {
    await page.goto(`/#${route}`, { waitUntil: 'networkidle' });
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.locator('body')).not.toContainText('ANALYSIS FAILED');
  }
  expect(errors).toEqual([]);
});

test('command palette supports keyboard navigation', async ({ page }) => {
  await page.goto('/#/console', { waitUntil: 'networkidle' });
  await page.keyboard.press('Control+K');
  const input = page.getByPlaceholder('ENTER COMMAND OR DESIGNATION');
  await expect(input).toBeVisible();
  await input.fill('settings');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/settings$/);
});

test('demo scan can fast-forward to a result', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/#/scan', { waitUntil: 'networkidle' });
  const skip = page.getByRole('button', { name: /SKIP TO RESULTS/i });
  await expect(skip).toBeEnabled();
  await skip.click();
  await expect(page.getByText(/ANOMAL|RESULT|REVEAL/i).first()).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('validated result package switches the application to imported mode', async ({ page }) => {
  await page.goto('/#/settings', { waitUntil: 'networkidle' });
  const fixture = path.resolve('tests/fixtures/imported-result-package.json');
  await page.locator('input[type="file"]').setInputFiles(fixture);
  await expect(page.getByRole('button', { name: /LOADED TEST-IMPORT-001/i })).toBeVisible();
  await expect(page.getByText(/IMPORTED RESULT/i).first()).toBeVisible();
  await expect(page.getByText(/PACKAGE REJECTED/i)).toHaveCount(0);
});

test('desktop WebGL stages draw and animate when available', async ({ page }) => {
  test.skip(Boolean(process.env.CI_STATIC_WEBGL), 'Static CI environment explicitly disables WebGL checks.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const results: Array<{ route: string; canvasCount: number; drawn: boolean; changed: boolean }> = [];
  for (const route of ['/', '/console', '/scan', '/viewer']) {
    await page.goto(`/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const first = await page.locator('canvas').evaluateAll((canvases) => canvases.map((canvas) => canvas.toDataURL()).filter(Boolean));
    await page.waitForTimeout(700);
    const second = await page.locator('canvas').evaluateAll((canvases) => canvases.map((canvas) => canvas.toDataURL()).filter(Boolean));
    results.push({
      route,
      canvasCount: first.length,
      drawn: first.some((value) => value.length > 1_000),
      changed: first.some((value, index) => second[index] !== value),
    });
  }
  for (const result of results) {
    expect(result.canvasCount, `${result.route} should mount a canvas`).toBeGreaterThan(0);
    expect(result.drawn, `${result.route} canvas should contain rendered pixels`).toBe(true);
  }
  expect(results.some((result) => result.changed), 'At least one cinematic canvas should animate').toBe(true);
});

test('desktop and mobile layouts remain within the viewport', async ({ page }, testInfo) => {
  const artifactDir = path.resolve('../browser_artifacts');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/console', { waitUntil: 'networkidle' });
  await page.screenshot({ path: path.join(artifactDir, 'console-desktop.png'), fullPage: true });
  const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(desktopOverflow).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/scan', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: /SKIP TO RESULTS/i })).toBeVisible();
  await page.screenshot({ path: path.join(artifactDir, 'scan-mobile.png'), fullPage: true });
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(mobileOverflow).toBeLessThanOrEqual(1);
  await testInfo.attach('viewport-summary', { body: JSON.stringify({ desktopOverflow, mobileOverflow }), contentType: 'application/json' });
});
