import { expect, test } from '@playwright/test';
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

test('records the integration preview @preview', async ({ browser }) => {
  const artifactDir = path.resolve('../browser_artifacts');
  await mkdir(artifactDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: artifactDir, size: { width: 1440, height: 900 } },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const video = page.video();

  for (const route of ['/', '/console', '/scan']) {
    await page.goto(`http://127.0.0.1:4173/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1_300);
  }
  await page.getByRole('button', { name: /SKIP TO RESULTS/i }).click();
  await page.waitForTimeout(2_000);
  for (const route of ['/viewer', '/layers', '/anomalies', '/reports', '/settings']) {
    await page.goto(`http://127.0.0.1:4173/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1_100);
  }

  await expect(page.locator('body')).not.toBeEmpty();
  await context.close();
  const generated = await video?.path();
  expect(generated).toBeTruthy();
  if (generated) await copyFile(generated, path.join(artifactDir, 'website-82850b7-integration-preview.webm'));
});
