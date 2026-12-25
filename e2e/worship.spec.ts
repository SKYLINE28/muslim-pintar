import { expect, test } from '@playwright/test';
import {
  attachGuards,
  expectZeroAxeViolations,
  mockExternalNetwork,
  saveCloneScreenshot,
  skipOnboarding,
} from './helpers';

test.describe('Worship flows (F01, F02, F05, F13, F14)', () => {
  test.beforeEach(async ({ page }) => {
    attachGuards(page);
    await mockExternalNetwork(page);
  });

  test('F01 (S01): onboarding step wizard completes and navigates to /', async ({ page }) => {
    await page.goto('/onboarding');

    await expect(
      page.getByRole('heading', { name: /Pilih bahasa & tampilan/i }),
    ).toBeVisible();
    await saveCloneScreenshot(page, 'S01');
    await expectZeroAxeViolations(page, 'S01 Onboarding Step 1');

    // Step 1 -> Step 2 (Location)
    await page.getByRole('button', { name: /^Lanjutkan$/i }).click();
    await expect(
      page.getByRole('heading', { name: /Atur lokasi shalat/i }),
    ).toBeVisible();

    // Select a city from offline directory
    await page.getByRole('button', { name: /Bandung/i }).click();

    // Step 2 -> Step 3 (Method)
    await page.getByRole('button', { name: /^Lanjutkan$/i }).click();
    await expect(
      page.getByRole('heading', { name: /Metode perhitungan shalat/i }),
    ).toBeVisible();

    // Step 3 -> Step 4 (Alerts & Summary)
    await page.getByRole('button', { name: /^Lanjutkan$/i }).click();
    await expect(
      page.getByRole('heading', { name: /Pengingat shalat & ringkasan/i }),
    ).toBeVisible();

    // Finish navigates to /
    await page.getByRole('button', { name: /Selesai & Mulai/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('list', { name: /Jadwal Shalat Hari Ini/i }),
    ).toBeVisible();
  });

  test('F02 (S02 & S03): home renders 7 prayers & countdown; prayer settings update method/offsets', async ({ page }) => {
    await skipOnboarding(page);

    // S02: 7 prayer rows & live countdown timer
    const scheduleList = page.getByRole('list', { name: /Jadwal Shalat Hari Ini/i });
    await expect(scheduleList).toBeVisible();
    await expect(scheduleList.getByRole('listitem')).toHaveCount(7);
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('timer')).toContainText(/\d{2}:\d{2}:\d{2}/);

    await saveCloneScreenshot(page, 'S02');
    await expectZeroAxeViolations(page, 'S02 Home Prayer Dashboard');

    // Navigate to S03: Prayer Calculation & Adhan Settings
    await page.goto('/settings/prayer');
    await expect(
      page.getByRole('heading', { name: /Perhitungan Shalat & Adzan/i }),
    ).toBeVisible();

    // Capture S03 screenshot and scan Axe
    await saveCloneScreenshot(page, 'S03');
    await expectZeroAxeViolations(page, 'S03 Prayer Settings');

    // Update method to MWL and add +2 min offset on Subuh
    const methodSelect = page.getByLabel(/Pilih metode perhitungan shalat/i);
    await methodSelect.selectOption('mwl');
    await expect(methodSelect).toHaveValue('mwl');

    const fajrOffsetInput = page.getByLabel(/Subuh offset minutes/i);
    await page.getByRole('button', { name: /Subuh \+1 min/i }).click();
    await page.getByRole('button', { name: /Subuh \+1 min/i }).click();
    await expect(fajrOffsetInput).toHaveValue('2');

    // Verify preview shows +2m badge
    await expect(page.getByText('+2m').first()).toBeVisible();

    // Verify offset badge appears on Home dashboard
    await page.goto('/');
    await expect(page.getByText('+2m').first()).toBeVisible();
  });

  test('F05 (S06): qibla desktop fallback bearing & great-circle diagram', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/qibla');

    await expect(
      page.getByRole('heading', { name: /Arah Kiblat/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Mode Peta & Bearing Utara Sejati Aktif/i),
    ).toBeVisible();
    await expect(
      page.getByRole('img', { name: /Jalur lingkaran besar/i }),
    ).toBeVisible();

    await saveCloneScreenshot(page, 'S06');
    await expectZeroAxeViolations(page, 'S06 Qibla Direction');
  });

  test('F13: switching active city via City Picker modal updates prayer schedule', async ({ page }) => {
    await skipOnboarding(page);

    const scheduleList = page.getByRole('list', { name: /Jadwal Shalat Hari Ini/i });
    await expect(scheduleList).toBeVisible();
    const initialScheduleText = await scheduleList.innerText();

    // Open City Picker modal from LocationChip
    await page.getByRole('button', { name: /Jakarta/i }).first().click();
    const dialog = page.getByRole('dialog', { name: /Pilih Kota/i });
    await expect(dialog).toBeVisible();

    // Search and switch to Tokyo (distinct timezone & schedule from Jakarta)
    await dialog.getByLabel(/Cari kota offline/i).fill('Tokyo');
    await dialog.getByRole('button', { name: /Tokyo/i }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: /Tokyo/i }).first()).toBeVisible();
    await expect(page.getByText(/Asia\/Tokyo/i)).toBeVisible();

    const updatedScheduleText = await scheduleList.innerText();
    expect(updatedScheduleText).not.toEqual(initialScheduleText);
  });

  test('F14: daily verse card is visible on S02 and Copy triggers Toast', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await skipOnboarding(page);

    await expect(page.getByText(/AYAT HARI INI/i)).toBeVisible();

    // Copy action triggers Toast confirmation
    await page.getByRole('button', { name: /^Salin$/i }).click();
    const toast = page.getByRole('status').filter({ hasText: /disalin ke papan klip/i });
    await expect(toast).toBeVisible();
  });

  test('Responsive mobile 390x844 on / has zero horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await skipOnboarding(page);

    await expect(
      page.getByRole('list', { name: /Jadwal Shalat Hari Ini/i }),
    ).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  });
});
