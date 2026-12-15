// REFERENSTEST – anslut selektorer, auth fixtures och staging data till verkliga appen.
import { test, expect } from '@playwright/test';
test('ägaren sparar, laddar om och startar live; publik följer steg', async ({ browser }) => {
  // STUDIO_TEST_STORAGE_STATE måste skapas genom staging testlogin; inga credentials i repo.
  const state = process.env.STUDIO_TEST_STORAGE_STATE;
  test.skip(!state || !process.env.STUDIO_TEST_BASE_URL, 'Staging auth/base URL krävs');
  const base = process.env.STUDIO_TEST_BASE_URL!;
  const host = await browser.newContext({ storageState: state });
  const hp = await host.newPage();
  await hp.goto(base + '/library');
  await hp.getByTestId('new-project').click();
  await hp.getByTestId('project-title').fill('E2E testprojekt');
  await hp.getByTestId('save-project').click();
  await expect(hp.getByTestId('save-status')).toHaveText(/sparad/i);
  await hp.reload();
  await expect(hp.getByTestId('project-title')).toHaveValue('E2E testprojekt');
  await hp.getByTestId('start-live').click();
  const link = await hp.getByTestId('join-link').getAttribute('href');
  expect(link).toBeTruthy();
  const audience = await browser.newContext();
  const ap = await audience.newPage();
  await ap.goto(new URL(link!, base).href);
  await ap.getByTestId('join-session').click();
  const before = await ap.getByTestId('public-state').getAttribute('data-seq');
  await hp.getByTestId('next-step').click();
  await expect(ap.getByTestId('public-state')).not.toHaveAttribute('data-seq', before!);
  await ap.reload();
  await expect(ap.getByTestId('public-state')).toHaveAttribute('data-slide-id', (await hp.getByTestId('host-state').getAttribute('data-slide-id'))!);
  await expect(ap.getByTestId('private-notes')).toHaveCount(0);
  await hp.getByTestId('end-live').click();
  await expect(ap.getByTestId('session-ended')).toBeVisible();
  await audience.close(); await host.close();
});
