import { expect, test } from '@playwright/test';
import {
  attachGuards,
  expectZeroAxeViolations,
  mockExternalNetwork,
  saveCloneScreenshot,
  skipOnboarding,
} from './helpers';

test.describe('Tools & settings flows (F06–F12)', () => {
  test.beforeEach(async ({ page }) => {
    attachGuards(page);
    await mockExternalNetwork(page);
  });

  test('F06 (S07 & S08): duas library -> detail -> tap repetition counter & favorite', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/duas');

    await expect(
      page.getByRole('heading', { name: /Pustaka Doa & Dzikir/i }),
    ).toBeVisible();
    await saveCloneScreenshot(page, 'S07');
    await expectZeroAxeViolations(page, 'S07 Duas Library');

    // Open standalone dua detail S08 (Sayyidul Istighfar, repeatTarget = 1)
    await page.goto('/duas/morning/m-1');
    await expect(
      page.getByRole('heading', { name: /Sayyidul Istighfar/i }),
    ).toBeVisible();
    await saveCloneScreenshot(page, 'S08');
    await expectZeroAxeViolations(page, 'S08 Dua Detail');

    // Tap repetition counter -> hits 1 / 1 completed state
    await page.getByRole('button', { name: /Ketuk untuk Hitung/i }).click();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    await expect(page.getByText(/Selesai! MaasyaAllah/i)).toBeVisible();

    // Toggle favorite
    await page.getByRole('button', { name: /Simpan favorit/i }).click();
    await expect(
      page.getByRole('button', { name: /Hapus favorit/i }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('F07 (S09): tasbih tap -> Space increment -> Reset & Undo toast restores count', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/tasbih');

    await expect(
      page.getByRole('heading', { name: /Tasbih Digital/i }),
    ).toBeVisible();

    const counterBtn = page.getByRole('button', { name: /Hitung tasbih/i });
    await counterBtn.click();
    await expect(counterBtn).toHaveAccessibleName(/saat ini 1/i);

    // Move focus off button before pressing Space so TasbihPage keyboard listener increments once
    await page.getByRole('heading', { name: /Tasbih Digital/i }).click();
    await page.keyboard.press('Space');
    await expect(counterBtn).toHaveAccessibleName(/saat ini 2/i);

    await saveCloneScreenshot(page, 'S09');
    await expectZeroAxeViolations(page, 'S09 Digital Tasbih');

    // Reset & Save -> Toast with Undo button -> restore count to 2
    await page.getByRole('button', { name: /Reset & Simpan/i }).click();
    await expect(counterBtn).toHaveAccessibleName(/saat ini 0/i);

    const undoBtn = page.getByRole('button', { name: /Urungkan/i });
    await expect(undoBtn).toBeVisible();
    await undoBtn.click();

    await expect(counterBtn).toHaveAccessibleName(/saat ini 2/i);
  });

  test('F08 (S10): hijri calendar shows Maghrib rollover note & offset control', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/calendar');

    await expect(
      page.getByRole('heading', { name: /Kalender Hijriah & Masehi/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Pergantian hari Hijriah dimulai saat Maghrib/i),
    ).toBeVisible();

    const offsetGroup = page.getByRole('group', { name: /Offset hari Hijriah/i });
    await expect(offsetGroup).toBeVisible();

    await saveCloneScreenshot(page, 'S10');
    await expectZeroAxeViolations(page, 'S10 Hijri Calendar');

    await offsetGroup.getByRole('button', { name: '+1' }).click();
    await expect(offsetGroup.getByRole('button', { name: '+1' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('F09 (S11): asmaul husna displays 99 names, search filters, opens detail', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/names');

    await expect(
      page.getByRole('heading', { name: /Asmaul Husna/i }),
    ).toBeVisible();
    await expect(page.getByText('99 / 99')).toBeVisible();

    // Search for Al-Hakim and select detail card
    const searchInput = page.getByLabel(/Cari Asmaul Husna/i);
    await searchInput.fill('Al-Hakim');
    await expect(page.getByText('1 / 99', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Al-Hakim/i }).click();
    await expect(page.getByText('#46 / 99')).toBeVisible();

    // Clear search so S11 screenshot captures full gallery & active detail
    await page.getByRole('button', { name: /Hapus pencarian/i }).click();
    await expect(page.getByText('99 / 99')).toBeVisible();

    await saveCloneScreenshot(page, 'S11');
    await expectZeroAxeViolations(page, 'S11 Asmaul Husna');
  });

  test('F10 (S12): ramadan tracker toggles fasting status log and updates summary', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/ramadan');

    await expect(
      page.getByRole('heading', { name: /Ramadhan & Imsakiyah/i }),
    ).toBeVisible();

    await saveCloneScreenshot(page, 'S12');
    await expectZeroAxeViolations(page, 'S12 Ramadan Tracker');

    // Toggle fasting status log for Day 1 to 'fasted' (Puasa)
    const day1Select = page.getByLabel('Status puasa hari 1', { exact: true });
    await day1Select.selectOption('fasted');
    await expect(day1Select).toHaveValue('fasted');

    // Verify summary progress updates to 1 / 30
    await expect(page.getByText('1/30')).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
  });

  test('F11 (S13): places finder renders mocked Overpass results, halal disclaimer & OSM attribution', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/places');

    await expect(
      page.getByRole('heading', { name: /Masjid & Kuliner Halal/i }),
    ).toBeVisible();

    // Wait for mocked Overpass API results to render
    await expect(
      page.getByText(/Data langsung OpenStreetMap \(Overpass API\)/i),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Masjid Istiqlal \(Mock OSM\)/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Disclaimer akurasi tag halal komunitas/i),
    ).toBeVisible();
    await expect(
      page.getByText(/OpenStreetMap contributors/i).first(),
    ).toBeVisible();

    await saveCloneScreenshot(page, 'S13');
    await expectZeroAxeViolations(page, 'S13 Places Finder');
  });

  test('F12 (S14): settings toggles Dark/Light/High-Contrast, ID/EN switch, rejects malformed JSON backup import', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/settings');

    await expect(
      page.getByRole('heading', { name: /Pengaturan/i }),
    ).toBeVisible();

    await saveCloneScreenshot(page, 'S14');
    await expectZeroAxeViolations(page, 'S14 Settings');

    // Toggle Dark -> Light -> High-Contrast
    const themeGroup = page.getByRole('group', { name: /Pilih tema/i });
    await themeGroup.getByRole('button', { name: /^Gelap$/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await themeGroup.getByRole('button', { name: /^Terang$/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    const contrastSwitch = page.getByRole('switch', { name: /Mode Kontras Tinggi/i });
    await contrastSwitch.click();
    await expect(contrastSwitch).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
    await contrastSwitch.click();
    await expect(contrastSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('html')).not.toHaveAttribute('data-contrast', 'high');

    // Toggle language ID -> EN -> ID
    const langGroup = page.getByRole('group', { name: /Pilih bahasa|Select language/i });
    await langGroup.getByRole('button', { name: /^EN$/i }).click();
    await expect(page.getByRole('heading', { name: /^Settings$/i })).toBeVisible();
    await langGroup.getByRole('button', { name: /^ID$/i }).click();
    await expect(page.getByRole('heading', { name: /^Pengaturan$/i })).toBeVisible();

    // Negative path: import malformed JSON backup on Storage & Backup tab
    await page.getByRole('button', { name: /Penyimpanan & Cadangan/i }).click();
    // Target the desktop tabbed instance (.last() avoids strict-mode clash with hidden mobile copy)
    const fileInput = page.locator('input[type="file"]').last();
    await fileInput.setInputFiles({
      name: 'corrupted-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json!!!'),
    });

    const previewDialog = page.getByRole('dialog', { name: /Pratinjau Impor Cadangan/i });
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.getByText(/File cadangan tidak valid/i)).toBeVisible();
  });
});
