import { expect, test } from '@playwright/test';
import {
  attachGuards,
  expectZeroAxeViolations,
  mockExternalNetwork,
  saveCloneScreenshot,
  skipOnboarding,
} from './helpers';

test.describe('Quran flows (F03, F04)', () => {
  test.beforeEach(async ({ page }) => {
    attachGuards(page);
    await mockExternalNetwork(page);
  });

  test('F03 (S04): /quran lists 114 surahs, normalized Arabic search works, Quick Jump rejects invalid surah', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/quran');

    await expect(
      page.getByRole('heading', { name: /^Al-Qur'an$/i }),
    ).toBeVisible();

    const surahList = page.getByRole('list', { name: /Daftar 114 surah/i });
    await expect(surahList).toBeVisible();
    await expect(surahList.getByRole('listitem')).toHaveCount(114);

    // Screenshot S04 + Axe scan
    await saveCloneScreenshot(page, 'S04');
    await expectZeroAxeViolations(page, 'S04 Quran Index');

    // Arabic normalized search (without diacritics) finds Al-Fatihah
    const searchInput = page.getByLabel(/Cari surah, juz, atau ayat/i);
    await searchInput.fill('الفاتحه');
    await expect(surahList.getByRole('listitem').filter({ hasText: 'Al-Fatihah' })).toBeVisible();

    // Clear search
    await page.getByRole('button', { name: /Bersihkan/i }).click();
    await expect(surahList.getByRole('listitem')).toHaveCount(114);

    // Quick Jump modal rejects invalid surah (out of 1..114 range)
    await page.getByRole('button', { name: /Loncat/i }).click();
    const jumpDialog = page.getByRole('dialog', { name: /Loncat ke Surah : Ayat/i });
    await expect(jumpDialog).toBeVisible();

    const surahInput = jumpDialog.getByLabel(/Surah \(1–114\)/i);
    await surahInput.fill('999');
    await jumpDialog.getByRole('button', { name: /Buka Ayat/i }).click();

    // Modal must stay open and reject invalid input (via native constraint validation or error banner)
    await expect(jumpDialog).toBeVisible();
    const isInputInvalid = await surahInput.evaluate((el) => {
      return el instanceof HTMLInputElement && !el.validity.valid;
    });
    const hasAlert = (await jumpDialog.getByRole('alert').count()) > 0;
    expect(isInputInvalid || hasAlert).toBe(true);

    // Close modal
    await jumpDialog.getByRole('button', { name: /Batal/i }).click();
    await expect(jumpDialog).toBeHidden();
  });

  test('F03 (S05): surah reader loads Surah 1 & 112, toggles Mushaf/List, bookmark persists across reload', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/quran/surah/1');

    await expect(
      page.getByRole('heading', { name: 'Al-Fatihah' }),
    ).toBeVisible();
    await expect(
      page.getByRole('article', { name: /Al-Fatihah, Ayat 1/i }),
    ).toBeVisible();

    // Capture S05 screenshot + Axe scan
    await saveCloneScreenshot(page, 'S05');
    await expectZeroAxeViolations(page, 'S05 Quran Reader (Surah 1)');

    // Toggle Mushaf mode and back to Verse-by-Verse (Per Ayat)
    await page.getByRole('button', { name: /^Mushaf$/i }).click();
    await expect(page.getByRole('button', { name: /^Mushaf$/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('article', { name: /Al-Fatihah, Ayat 1/i })).toHaveCount(0);

    await page.getByRole('button', { name: /^Per Ayat$/i }).click();
    await expect(page.getByRole('button', { name: /^Per Ayat$/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('article', { name: /Al-Fatihah, Ayat 1/i })).toBeVisible();

    // Toggle bookmark on 1:1 and verify persistence across page reload
    const bookmarkBtn = page.getByRole('button', { name: /Simpan marka Al-Fatihah 1:1/i });
    await bookmarkBtn.click();
    await expect(
      page.getByRole('button', { name: /Hapus marka Al-Fatihah 1:1/i }),
    ).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(
      page.getByRole('button', { name: /Hapus marka Al-Fatihah 1:1/i }),
    ).toBeVisible();

    // Navigate to Surah 112 (Al-Ikhlas) and verify mocked multi-edition content renders
    await page.goto('/quran/surah/112');
    await expect(
      page.getByRole('heading', { name: 'Al-Ikhlas' }),
    ).toBeVisible();
    await expect(
      page.getByRole('article', { name: /Al-Ikhlas, Ayat 4/i }),
    ).toBeVisible();
  });

  test('F04: triggering audio play from Surah 1 renders mini-player bar cleanly', async ({ page }) => {
    await skipOnboarding(page);
    await page.goto('/quran/surah/1');

    await expect(
      page.getByRole('heading', { name: 'Al-Fatihah' }),
    ).toBeVisible();

    await page.getByRole('button', { name: /Putar Surah/i }).click();

    const miniPlayer = page.getByRole('region', { name: /Pemutar audio mini/i });
    await expect(miniPlayer).toBeVisible();
    await expect(miniPlayer).toContainText(/Al-Fatihah/i);
    await expect(miniPlayer.getByRole('progressbar')).toBeVisible();
    await expect(
      miniPlayer.getByRole('button', { name: /Tutup pemutar audio/i }),
    ).toBeVisible();
  });
});
