import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OnboardingPage } from '../OnboardingPage';
import { HomePage } from '../HomePage';
import { PrayerSettingsPage } from '../PrayerSettingsPage';
import { QuranIndexPage } from '../QuranIndexPage';
import { QuranReaderPage } from '../QuranReaderPage';
import { QiblaPage } from '../QiblaPage';
import { DuasLibraryPage } from '../DuasLibraryPage';
import { DuaDetailPage } from '../DuaDetailPage';
import { TasbihPage } from '../TasbihPage';
import { HijriCalendarPage } from '../HijriCalendarPage';
import { AsmaulHusnaPage } from '../AsmaulHusnaPage';
import { RamadanPage } from '../RamadanPage';
import { PlacesFinderPage } from '../PlacesFinderPage';
import { SettingsPage } from '../SettingsPage';
import { DUAS_SEED } from '../../data/duasSeed';
import { useAppStore } from '../../store/appStore';

let consoleErrorSpy: ReturnType<typeof vi.spyOn> | undefined;
let fetchMock: ReturnType<typeof vi.fn>;

function renderWithRoutes(
  initialEntries: string[],
  element: React.ReactElement,
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>{element}</MemoryRouter>,
  );
}

beforeEach(() => {
  useAppStore.getState().wipeAllUserData();
  localStorage.clear();
  fetchMock = vi.fn(() => Promise.reject(new TypeError('Offline in unit tests')));
  vi.stubGlobal('fetch', fetchMock);
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  const unexpectedErrors = consoleErrorSpy?.mock.calls ?? [];
  consoleErrorSpy?.mockRestore();
  consoleErrorSpy = undefined;
  vi.unstubAllGlobals();
  expect(
    unexpectedErrors,
    `Unexpected console.error calls: ${JSON.stringify(unexpectedErrors)}`,
  ).toHaveLength(0);
});

describe('UI integration flows (F01–F14)', () => {
  it('F01: OnboardingPage progresses steps, switches language/theme, searches offline city, and completes setup', async () => {
    const user = userEvent.setup();
    renderWithRoutes(
      ['/onboarding'],
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/" element={<div data-testid="home-landed">Home</div>} />
      </Routes>,
    );

    expect(screen.getByRole('heading', { name: /pilih bahasa & tampilan/i })).toBeInTheDocument();

    // Switch language ID -> EN
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(useAppStore.getState().preferences.language).toBe('en');
    expect(screen.getByRole('heading', { name: /choose language & theme/i })).toBeInTheDocument();

    // Switch theme -> Dark
    await user.click(screen.getByRole('button', { name: /dark/i }));
    expect(useAppStore.getState().preferences.theme).toBe('dark');

    // Step 1 -> Step 2 (Location)
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByRole('heading', { name: /set your prayer location/i })).toBeInTheDocument();

    // Offline city search -> select Bandung
    const cityInput = screen.getByLabelText(/search cities/i);
    await user.type(cityInput, 'Bandung');
    const bandungBtn = await screen.findByRole('button', { name: /bandung/i });
    await user.click(bandungBtn);
    expect(useAppStore.getState().getActiveLocation()?.label).toBe('Bandung');

    // Step 2 -> Step 3 (Method)
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByRole('heading', { name: /prayer calculation method/i })).toBeInTheDocument();

    // Step 3 -> Step 4 (Alerts & Finish)
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByRole('heading', { name: /prayer alerts & summary/i })).toBeInTheDocument();
    expect(screen.getByText('Bandung')).toBeInTheDocument();

    // Finish onboarding
    await user.click(screen.getByRole('button', { name: /finish & start/i }));
    expect(useAppStore.getState().preferences.onboardingCompleted).toBe(true);
    expect(await screen.findByTestId('home-landed')).toBeInTheDocument();
  });

  it('F02: HomePage renders all 7 prayers and cycles alert mode; PrayerSettingsPage persists method & Asr madhhab', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithRoutes(['/'], <HomePage />);

    const scheduleList = screen.getByRole('list', { name: /jadwal shalat hari ini/i });
    for (const label of ['Imsak', 'Subuh', 'Syuruq', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya']) {
      expect(within(scheduleList).getByText(label)).toBeInTheDocument();
    }

    const activeLoc = useAppStore.getState().getActiveLocation()!;
    const initialMode = useAppStore.getState().getActivePrayerConfig().perPrayerAlerts.fajr.mode;
    expect(initialMode).toBe('adhan');

    // Cycle Subuh alert mode button
    const fajrAlertBtn = within(scheduleList).getByRole('button', { name: /subuh —/i });
    await user.click(fajrAlertBtn);
    expect(useAppStore.getState().prayerConfigs[activeLoc.id].perPrayerAlerts.fajr.mode).toBe('tone');
    unmount();

    // PrayerSettingsPage (S03)
    renderWithRoutes(['/settings/prayer'], <PrayerSettingsPage />);
    const methodSelect = screen.getByLabelText(/pilih metode perhitungan shalat/i);
    await user.selectOptions(methodSelect, 'mwl');
    expect(useAppStore.getState().getActivePrayerConfig().methodId).toBe('mwl');

    await user.click(screen.getByRole('button', { name: 'Hanafi' }));
    expect(useAppStore.getState().getActivePrayerConfig().asrMadhhab).toBe('hanafi');
  });

  it('F03: QuranIndexPage renders surahs, performs Arabic diacritic-normalized search, and rejects invalid Quick Jump 999:1', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/quran'], <QuranIndexPage />);

    const surahList = screen.getByRole('list', { name: /daftar 114 surah/i });
    expect(within(surahList).getAllByRole('listitem')).toHaveLength(114);
    const searchInput = screen.getByLabelText(/cari surah, juz, atau ayat/i);

    // Search Al-Ikhlas without hamza/harakat
    await user.type(searchInput, 'الاخلاص');
    expect(within(surahList).getByText('Al-Ikhlas')).toBeInTheDocument();
    expect(within(surahList).queryByText('An-Nas')).not.toBeInTheDocument();

    // Search Al-Fatihah with ha instead of teh marbuta
    await user.clear(searchInput);
    await user.type(searchInput, 'الفاتحه');
    expect(within(surahList).getByText('Al-Fatihah')).toBeInTheDocument();

    // Quick Jump rejects invalid surah 999:1
    await user.click(screen.getByRole('button', { name: /loncat/i }));
    const dialog = screen.getByRole('dialog');
    const surahNumInput = within(dialog).getByLabelText(/surah \(1–114\)/i);
    const ayahNumInput = within(dialog).getByLabelText(/ayat/i);
    await user.clear(surahNumInput);
    await user.type(surahNumInput, '999');
    await user.clear(ayahNumInput);
    await user.type(ayahNumInput, '1');

    // Submit form directly so custom JS validation is verified even if browser constraint validation exists
    const form = surahNumInput.closest('form')!;
    fireEvent.submit(form);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/1.*114/);
  });

  it('F04: QuranReaderPage renders Al-Fatihah & Al-Ikhlas with RTL Arabic, toggles bookmark & persists, and toggles List/Mushaf', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithRoutes(
      ['/quran/surah/1'],
      <Routes>
        <Route path="/quran/surah/:id" element={<QuranReaderPage />} />
      </Routes>,
    );

    const arabicHeading = await screen.findByText('الفاتحة');
    expect(arabicHeading).toHaveAttribute('dir', 'rtl');
    expect(arabicHeading).toHaveAttribute('lang', 'ar');

    // Toggle bookmark on 1:1
    const bookmarkBtn = await screen.findByRole('button', { name: /simpan marka al-fatihah 1:1/i });
    await user.click(bookmarkBtn);
    expect(
      useAppStore.getState().bookmarks.some((b) => b.entityType === 'ayah' && b.targetKey === '1:1'),
    ).toBe(true);

    // Toggle List -> Mushaf
    await user.click(screen.getByRole('button', { name: 'Mushaf' }));
    expect(useAppStore.getState().preferences.readerMode).toBe('mushaf');
    expect(screen.getByText(/ketuk nomor ayat untuk menyimpan atau menghapus marka/i)).toBeInTheDocument();

    unmount();

    // Render Al-Ikhlas (112) in List mode
    useAppStore.getState().updatePreferences({ readerMode: 'list' });
    renderWithRoutes(
      ['/quran/surah/112'],
      <Routes>
        <Route path="/quran/surah/:id" element={<QuranReaderPage />} />
      </Routes>,
    );

    const ikhlasHeading = await screen.findByText('الإخلاص');
    expect(ikhlasHeading).toHaveAttribute('dir', 'rtl');
    expect(ikhlasHeading).toHaveAttribute('lang', 'ar');
    const firstAyah = await screen.findByRole('article', { name: /al-ikhlas, ayat 1/i });
    const arabicEl = firstAyah.querySelector('[dir="rtl"][lang="ar"]');
    expect(arabicEl).not.toBeNull();
  });

  it('F05: QiblaPage defaults safely to sensorless True-North bearing fallback (~295 deg for Jakarta)', () => {
    renderWithRoutes(['/qibla'], <QiblaPage />);

    const mapModeBtn = screen.getByRole('button', { name: /peta & bearing/i });
    expect(mapModeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/mode peta & bearing utara sejati aktif/i)).toBeInTheDocument();

    const bearingMatch = screen.getAllByText(/29[45]\.\d°/);
    expect(bearingMatch.length).toBeGreaterThanOrEqual(1);
  });

  it('F06: DuasLibraryPage filters/searches and DuaDetailPage increments repetition counter & toggles favorite', async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithRoutes(['/duas'], <DuasLibraryPage />);

    const searchInput = screen.getByLabelText(/cari doa atau dzikir/i);
    await user.type(searchInput, 'Sayyidul');
    expect(screen.getAllByText('Sayyidul Istighfar').length).toBeGreaterThanOrEqual(1);

    await user.clear(searchInput);
    const filterGroup = screen.getByRole('group', { name: /filter kategori doa/i });
    await user.click(within(filterGroup).getByRole('button', { name: /pagi/i }));
    expect(within(filterGroup).getByRole('button', { name: /pagi/i })).toHaveAttribute('aria-pressed', 'true');
    unmount();

    // Pick a dua with repeatTarget >= 3 so 1/N stays visible and uncompleted after 1 tap
    const repeatDua = DUAS_SEED.find((d) => d.repeatTarget >= 3) ?? DUAS_SEED[0];
    renderWithRoutes(
      [`/duas/${repeatDua.categoryId}/${repeatDua.id}`],
      <Routes>
        <Route path="/duas/:categoryId/:duaId" element={<DuaDetailPage />} />
      </Routes>,
    );

    const progress = screen.getByRole('progressbar', { name: /progres pengulangan doa/i });
    expect(progress).toHaveAttribute('aria-valuenow', '0');

    await user.click(screen.getByRole('button', { name: /ketuk untuk hitung/i }));
    expect(progress).toHaveAttribute('aria-valuenow', '1');
    expect(
      screen.getByText((_, node) =>
        node?.tagName === 'P' &&
        node.textContent?.replace(/\s+/g, ' ').trim() === `1 / ${repeatDua.repeatTarget}`,
      ),
    ).toBeInTheDocument();

    const favBtn = screen.getByRole('button', { name: /simpan favorit/i });
    await user.click(favBtn);
    expect(
      useAppStore.getState().bookmarks.some((b) => b.entityType === 'dua' && b.targetKey === repeatDua.id),
    ).toBe(true);
  });

  it('F07: TasbihPage tap & Space increment once (no double-trigger) and Reset triggers Undo toast restoring count', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/tasbih'], <TasbihPage />);

    const tapBtn = screen.getByRole('button', { name: /hitung tasbih subhanallah/i });
    await user.click(tapBtn);
    expect(useAppStore.getState().tasbihCurrent.currentCount).toBe(1);

    // Space when focus is on the counter button MUST only increment once (guard against double-trigger)
    tapBtn.focus();
    await user.keyboard(' ');
    expect(useAppStore.getState().tasbihCurrent.currentCount).toBe(2);

    // Space when focus is on document.body also increments once
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard(' ');
    expect(useAppStore.getState().tasbihCurrent.currentCount).toBe(3);

    // Reset saves to history & opens Undo toast
    await user.click(screen.getByRole('button', { name: /reset & simpan/i }));
    expect(useAppStore.getState().tasbihCurrent.currentCount).toBe(0);
    expect(useAppStore.getState().tasbihHistory).toHaveLength(1);

    const undoBtn = await screen.findByRole('button', { name: /urungkan/i });
    await user.click(undoBtn);
    expect(useAppStore.getState().tasbihCurrent.currentCount).toBe(3);
    expect(useAppStore.getState().tasbihHistory).toHaveLength(0);
  });

  it('F08: HijriCalendarPage renders dual monthly grid and -2..+2 offset controls update hijriOffsetDays', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/calendar'], <HijriCalendarPage />);

    expect(screen.getByText('Jum')).toBeInTheDocument();
    expect(screen.getByText('Sen')).toBeInTheDocument();
    const offsetGroup = screen.getByRole('group', { name: /offset hari hijriah/i });

    await user.click(within(offsetGroup).getByRole('button', { name: '+2' }));
    expect(useAppStore.getState().preferences.hijriOffsetDays).toBe(2);

    await user.click(within(offsetGroup).getByRole('button', { name: '-1' }));
    expect(useAppStore.getState().preferences.hijriOffsetDays).toBe(-1);
  });

  it('F09: AsmaulHusnaPage renders 99 names, filters by search, and opens detail view', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/names'], <AsmaulHusnaPage />);

    expect(screen.getByText('99 / 99')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/cari asmaul husna/i);
    await user.type(searchInput, 'Ar-Rahman');
    expect(screen.getByText('1 / 99')).toBeInTheDocument();

    const itemBtn = screen.getByRole('button', { name: /ar-rahman/i });
    await user.click(itemBtn);
    expect(screen.getByText(/#01 \/ 99/)).toBeInTheDocument();
    expect(screen.getAllByText(/renungan/i).length).toBeGreaterThanOrEqual(1);
  });

  it('F10: RamadanPage renders 30-day Imsakiyah and fasting status log updates summary', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/ramadan'], <RamadanPage />);

    const table = screen.getByRole('table');
    const bodyRows = within(table).getAllByRole('row');
    // 1 header row + 30 day rows
    expect(bodyRows).toHaveLength(31);

    const day1Select = screen.getByLabelText(/status puasa hari 1$/i);
    await user.selectOptions(day1Select, 'fasted');
    expect(Object.values(useAppStore.getState().ramadanFastLogs)[0].status).toBe('fasted');
    expect(screen.getAllByText('1/30').length).toBeGreaterThanOrEqual(1);
  });

  it('F11: PlacesFinderPage renders Mosque/Halal filter, halal disclaimer, OSM attribution, and handles rejected fetch gracefully', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/places'], <PlacesFinderPage />);

    // Wait for rejected fetch fallback to settle cleanly
    await waitFor(() => {
      expect(screen.getByText(/fallback sampel osm offline/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalled();

    const filterGroup = screen.getByRole('group', { name: /filter kategori tempat/i });
    expect(within(filterGroup).getByRole('button', { name: /masjid/i })).toBeInTheDocument();
    expect(within(filterGroup).getByRole('button', { name: /kuliner halal/i })).toBeInTheDocument();

    expect(screen.getByText(/disclaimer akurasi tag halal komunitas/i)).toBeInTheDocument();
    expect(screen.getByText(/©\s*/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /openstreetmap contributors/i })).toBeInTheDocument();

    await user.click(within(filterGroup).getByRole('button', { name: /masjid/i }));
    expect(within(filterGroup).getByRole('button', { name: /masjid/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('F12 & F13: SettingsPage toggles ID/EN, Light/Dark/High-Contrast, rejects malformed JSON import safely, and switches saved city', async () => {
    const user = userEvent.setup();

    // Seed a bookmark and a second saved location so we verify state is NOT wiped on invalid import
    useAppStore.getState().toggleBookmark('ayah', '1:1', 'test');
    useAppStore.getState().upsertLocation(
      {
        id: 'city-1650357',
        label: 'Bandung',
        countryCode: 'ID',
        latitude: -6.9175,
        longitude: 107.6191,
        elevationM: 0,
        timezoneIana: 'Asia/Jakarta',
        source: 'offline_city',
        isActive: false,
      },
      false,
    );

    const { container } = renderWithRoutes(['/settings'], <SettingsPage />);

    // Language switch ID -> EN -> ID
    const langGroup = screen.getAllByRole('group', { name: /pilih bahasa/i })[0];
    await user.click(within(langGroup).getByRole('button', { name: 'EN' }));
    expect(useAppStore.getState().preferences.language).toBe('en');
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();

    const langGroupEn = screen.getAllByRole('group', { name: /select language/i })[0];
    await user.click(within(langGroupEn).getByRole('button', { name: 'ID' }));
    expect(useAppStore.getState().preferences.language).toBe('id');

    // Light / Dark / High-Contrast
    const themeGroup = screen.getAllByRole('group', { name: /pilih tema/i })[0];
    await user.click(within(themeGroup).getByRole('button', { name: /terang/i }));
    expect(useAppStore.getState().preferences.theme).toBe('light');
    await user.click(within(themeGroup).getByRole('button', { name: /gelap/i }));
    expect(useAppStore.getState().preferences.theme).toBe('dark');

    const hcSwitch = screen.getAllByRole('switch', { name: /mode kontras tinggi/i })[0];
    await user.click(hcSwitch);
    expect(useAppStore.getState().preferences.highContrast).toBe(true);

    // Switch saved location to Bandung
    const pilihButtons = screen.getAllByRole('button', { name: 'Pilih' });
    await user.click(pilihButtons[0]);
    expect(useAppStore.getState().getActiveLocation()?.label).toBe('Bandung');

    // Malformed JSON backup import displays validation error without wiping state
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File(['{ broken json'], 'bad-backup.json', {
      type: 'application/json',
    });
    await user.upload(fileInput, badFile);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/file cadangan tidak valid/i)).toBeInTheDocument();
    expect(useAppStore.getState().bookmarks).toHaveLength(1);
    expect(useAppStore.getState().getActiveLocation()?.label).toBe('Bandung');
  });

  it('F14: HomePage renders Daily Verse and Copy triggers feedback', async () => {
    const user = userEvent.setup();
    renderWithRoutes(['/'], <HomePage />);

    const verseEyebrow = screen.getByText(/ayat hari ini/i);
    const verseSection = verseEyebrow.closest('section')!;
    const arabicVerse = verseSection.querySelector('[dir="rtl"][lang="ar"]');
    expect(arabicVerse).not.toBeNull();

    const copyBtn = screen.getByRole('button', { name: /^salin$/i });
    await user.click(copyBtn);
    expect(await screen.findByRole('button', { name: /tersalin/i })).toBeInTheDocument();
  });
});
