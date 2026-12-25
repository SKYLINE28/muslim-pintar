import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Contrast,
  Download,
  Globe,
  Moon,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import tokens from '../styles/tokens.json';
import {
  AyahCard,
  Button,
  Card,
  Eyebrow,
  FilterChips,
  LocationChip,
  Modal,
  PrayerCountdownHero,
  SearchBar,
  SettingsRow,
  StatusBanner,
  Toast,
  type PrayerAlertMode,
  type PrayerScheduleItem,
  type ToastVariant,
} from '../components/ui';

type Locale = 'id' | 'en';
type ThemeMode = 'light' | 'dark';

const copy = {
  id: {
    brand: 'Muslim Pintar',
    subtitle: 'Sistem Desain',
    heroEyebrow: 'SISTEM DESAIN LOKAL-PERTAMA',
    heroTitle: 'Muslim Pintar UI Kit',
    heroDesc:
      'Komponen aksesibel berbasis token semantik untuk ibadah harian lintas platform. Mendukung mode Terang, Gelap, Kontras Tinggi, serta isolasi RTL/LTR untuk teks Arab.',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    highContrast: 'Kontras Tinggi',
    langToggle: 'EN',
    nextPrayerEyebrow: 'SHALAT BERIKUTNYA',
    nextPrayerName: 'Maghrib',
    hijriDate: '11 Dzulhijjah 1447 H',
    gregorianDate: 'Selasa, 20 Des 2026',
    locationName: 'Bandar Lampung',
    sections: {
      colors: 'Token Warna',
      colorsEyebrow: 'PALET PERAN SEMANTIK',
      colorsDesc:
        'Setiap warna dipetakan melalui variabel CSS runtime sehingga pergantian tema dan kontras tinggi terjadi seketika tanpa nilai heksadesimal mentah di komponen.',
      type: 'Skala Tipografi',
      typeEyebrow: 'TIPOGRAFI OFL TERBUKA',
      typeDesc:
        'Plus Jakarta Sans untuk antarmuka, JetBrains Mono untuk hitung mundur tabular dan label eyebrow, serta Amiri / Scheherazade New untuk naskah Arab RTL.',
      arabicSlider: 'Skala Teks Arab',
      arabicSliderDesc: 'Mengubah variabel CSS --arabic-scale secara langsung pada seluruh komponen ayat.',
      buttons: 'Tombol & Kartu',
      buttonsEyebrow: 'AKSI & PERMUKAAN TONAL',
      location: 'Chip Lokasi',
      locationEyebrow: 'STATUS GPS & KOTA LURING',
      prayer: 'Jadwal Shalat & Hero Malam',
      prayerEyebrow: 'KARTU .MP-NIGHT & TABULAR-NUMS',
      ayah: 'Kartu Ayat RTL',
      ayahEyebrow: 'ISOLASI DIR="RTL" LANG="AR"',
      search: 'Pencarian & Filter',
      searchEyebrow: 'INPUT DIR="AUTO" & CHIP AKSESIBEL',
      banners: 'Banner Status',
      bannersEyebrow: 'STATUS INFO, GALAT, LURING & IZIN',
      settings: 'Baris Pengaturan',
      settingsEyebrow: 'NAVIGASI, SAKLAR & PENGATUR SKALA',
      overlays: 'Modal & Toast',
      overlaysEyebrow: 'DIALOG FOKUS-TERKUNCI & NOTIFIKASI',
    },
    prayerNames: {
      imsak: 'Imsak',
      fajr: 'Subuh',
      sunrise: 'Syuruq',
      dhuhr: 'Dzuhur',
      asr: 'Ashar',
      maghrib: 'Maghrib',
      isha: 'Isya',
    },
    sampleAyah: {
      surah: 'Al-Fatihah',
      t1: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.',
      t2: 'Segala puji bagi Allah, Tuhan seluruh alam,',
    },
    locStates: {
      resolved: 'GPS aktif',
      locating: 'Mencari…',
      permission_denied: 'Izin ditolak',
      offline: 'Kota luring',
    },
    searchPlaceholder: 'Cari surah, ayat, atau doa (contoh: رحمة)…',
    searchOfflineHint: 'Mode luring: pencarian hanya dari basis data lokal',
    openModal: 'Buka Dialog',
    showUndoToast: 'Tampilkan Toast Undo',
    showErrorToast: 'Tampilkan Toast Galat',
    modalTitle: 'Konfirmasi Atur Ulang Tasbih',
    modalDesc: 'Hitungan saat ini akan dikembalikan ke nol. Anda dapat membatalkannya melalui toast selama 5 detik.',
    modalBody: 'Data riwayat sesi yang sudah selesai tetap tersimpan secara lokal di perangkat Anda.',
    modalCancel: 'Batal',
    modalConfirm: 'Atur Ulang',
    toastReset: 'Hitungan tasbih diatur ulang.',
    toastUndo: 'Urungkan',
    toastRestored: 'Hitungan tasbih dipulihkan.',
    toastError: 'Gagal memutar audio saat luring. Periksa unduhan surah.',
    footerNote: 'Muslim Pintar — Lisensi GPL-3.0 · Token disinkronkan dari src/styles/tokens.json',
  },
  en: {
    brand: 'Muslim Pintar',
    subtitle: 'Design System',
    heroEyebrow: 'LOCAL-FIRST DESIGN SYSTEM',
    heroTitle: 'Muslim Pintar UI Kit',
    heroDesc:
      'Accessible semantic-token primitives for daily cross-platform worship. Supports Light, Dark, High-Contrast modes, and clean RTL/LTR Arabic script isolation.',
    themeLight: 'Light',
    themeDark: 'Dark',
    highContrast: 'High Contrast',
    langToggle: 'ID',
    nextPrayerEyebrow: 'NEXT PRAYER',
    nextPrayerName: 'Maghrib',
    hijriDate: '11 Dhu al-Hijjah 1447 AH',
    gregorianDate: 'Sun, Dec 20, 2026',
    locationName: 'Bandar Lampung',
    sections: {
      colors: 'Color Tokens',
      colorsEyebrow: 'SEMANTIC ROLE PALETTE',
      colorsDesc:
        'Every color maps through runtime CSS custom properties so theme and high-contrast switching happens instantaneously with zero raw hex values in components.',
      type: 'Typography Scale',
      typeEyebrow: 'OPEN-SOURCE OFL FAMILIES',
      typeDesc:
        'Plus Jakarta Sans for interface copy, JetBrains Mono for tabular countdowns and eyebrows, and Amiri / Scheherazade New for RTL Arabic script.',
      arabicSlider: 'Arabic Script Scale',
      arabicSliderDesc: 'Updates the global --arabic-scale CSS custom property across all verse blocks live.',
      buttons: 'Buttons & Cards',
      buttonsEyebrow: 'ACTIONS & TONAL SURFACES',
      location: 'Location Chips',
      locationEyebrow: 'GPS & OFFLINE CITY STATES',
      prayer: 'Prayer Hero & Schedule',
      prayerEyebrow: '.MP-NIGHT CARD & TABULAR NUMERALS',
      ayah: 'RTL Ayah Cards',
      ayahEyebrow: 'DIR="RTL" LANG="AR" ISOLATION',
      search: 'Search & Filter Chips',
      searchEyebrow: 'DIR="AUTO" INPUT & ACCESSIBLE CHIPS',
      banners: 'Status Banners',
      bannersEyebrow: 'INFO, ERROR, OFFLINE & PERMISSION STATES',
      settings: 'Settings Rows',
      settingsEyebrow: 'NAVIGATION, SWITCHES & SLIDERS',
      overlays: 'Modal & Toast',
      overlaysEyebrow: 'FOCUS-TRAPPED DIALOG & FEEDBACK',
    },
    prayerNames: {
      imsak: 'Imsak',
      fajr: 'Fajr',
      sunrise: 'Sunrise',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    sampleAyah: {
      surah: 'Al-Fatihah',
      t1: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
      t2: 'All praise is due to Allah, Lord of the worlds,',
    },
    locStates: {
      resolved: 'GPS active',
      locating: 'Locating…',
      permission_denied: 'Permission denied',
      offline: 'Offline city',
    },
    searchPlaceholder: 'Search surah, ayah, or dua (try: رحمة)…',
    searchOfflineHint: 'Offline mode: searching local database only',
    openModal: 'Open Dialog',
    showUndoToast: 'Show Undo Toast',
    showErrorToast: 'Show Error Toast',
    modalTitle: 'Confirm Tasbih Reset',
    modalDesc: 'The current count will return to zero. You can undo this action from the toast for 5 seconds.',
    modalBody: 'Completed session history remains safely stored locally on your device.',
    modalCancel: 'Cancel',
    modalConfirm: 'Reset Counter',
    toastReset: 'Tasbih counter reset.',
    toastUndo: 'Undo',
    toastRestored: 'Tasbih counter restored.',
    toastError: 'Unable to stream audio offline. Check surah downloads.',
    footerNote: 'Muslim Pintar — GPL-3.0 License · Tokens synced from src/styles/tokens.json',
  },
} as const;

interface SwatchSpec {
  key: keyof typeof tokens.color;
  darkKey?: keyof typeof tokens.color;
  label: string;
  bgClass: string;
}

const semanticSwatches: SwatchSpec[] = [
  { key: 'bg', darkKey: 'dark-bg', label: 'bg', bgClass: 'bg-bg border border-border' },
  { key: 'surface', darkKey: 'dark-surface', label: 'surface', bgClass: 'bg-surface border border-border' },
  { key: 'surface-low', darkKey: 'dark-surface-low', label: 'surface-low', bgClass: 'bg-surface-low border border-border' },
  { key: 'surface-container', darkKey: 'dark-surface-container', label: 'surface-container', bgClass: 'bg-surface-container border border-border' },
  { key: 'accent', darkKey: 'dark-accent', label: 'accent', bgClass: 'bg-accent' },
  { key: 'accent-hover', darkKey: 'dark-accent-hover', label: 'accent-hover', bgClass: 'bg-accent-hover' },
  { key: 'gold', darkKey: 'dark-gold', label: 'gold', bgClass: 'bg-gold' },
  { key: 'gold-decor', darkKey: 'dark-gold-decor', label: 'gold-decor (non-text)', bgClass: 'bg-gold-decor' },
  { key: 'success', darkKey: 'dark-success', label: 'success', bgClass: 'bg-success' },
  { key: 'warning', darkKey: 'dark-warning', label: 'warning', bgClass: 'bg-warning' },
  { key: 'danger', darkKey: 'dark-danger', label: 'danger', bgClass: 'bg-danger' },
  { key: 'text', darkKey: 'dark-text', label: 'text', bgClass: 'bg-text' },
];

const alertCycle: PrayerAlertMode[] = ['adhan', 'beep', 'vibrate', 'silent'];

const initialAlerts: Record<PrayerScheduleItem['id'], PrayerAlertMode> = {
  imsak: 'beep',
  fajr: 'adhan',
  sunrise: 'silent',
  dhuhr: 'adhan',
  asr: 'adhan',
  maghrib: 'adhan',
  isha: 'vibrate',
};

function BrandMark() {
  return (
    <span
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-on-accent"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2.5 L14.8 9.2 L21.5 12 L14.8 14.8 L12 21.5 L9.2 14.8 L2.5 12 L9.2 9.2 Z" />
        <circle cx="12" cy="12" r="2.2" />
      </svg>
    </span>
  );
}

export function DesignShowcase() {
  const [locale, setLocale] = useState<Locale>('id');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [highContrast, setHighContrast] = useState(false);
  const [arabicScale, setArabicScale] = useState(1);

  const [alerts, setAlerts] = useState(initialAlerts);
  const [playingAyah, setPlayingAyah] = useState<number | null>(1);
  const [bookmarkedAyahs, setBookmarkedAyahs] = useState<number[]>([2]);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string[]>(['surah']);
  const [selectedTags, setSelectedTags] = useState<string[]>(['all', 'offline']);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [bannerVisible, setBannerVisible] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [toastState, setToastState] = useState<{
    open: boolean;
    message: string;
    variant: ToastVariant;
    actionLabel?: string;
    onAction?: () => void;
  }>({ open: false, message: '', variant: 'info' });

  const t = copy[locale];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.setAttribute('data-contrast', 'high');
    } else {
      document.documentElement.removeAttribute('data-contrast');
    }
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.documentElement.style.setProperty('--arabic-scale', String(arabicScale));
  }, [arabicScale]);

  const dismissToast = useCallback(() => {
    setToastState((prev) => ({ ...prev, open: false }));
  }, []);

  const handleToggleAlert = (id: PrayerScheduleItem['id']) => {
    setAlerts((prev) => {
      const idx = alertCycle.indexOf(prev[id]);
      const next = alertCycle[(idx + 1) % alertCycle.length];
      return { ...prev, [id]: next };
    });
  };

  const handleCopyAyah = (ayahNumber: number) => {
    setCopiedAyah(ayahNumber);
    window.setTimeout(() => {
      setCopiedAyah((curr) => (curr === ayahNumber ? null : curr));
    }, 1800);
  };

  const schedule: PrayerScheduleItem[] = [
    { id: 'imsak', label: t.prayerNames.imsak, time: '04:22', status: 'passed', alertMode: alerts.imsak },
    { id: 'fajr', label: t.prayerNames.fajr, time: '04:32', status: 'passed', alertMode: alerts.fajr, offsetMinutes: 2 },
    { id: 'sunrise', label: t.prayerNames.sunrise, time: '05:51', status: 'passed', alertMode: alerts.sunrise },
    { id: 'dhuhr', label: t.prayerNames.dhuhr, time: '11:57', status: 'passed', alertMode: alerts.dhuhr },
    { id: 'asr', label: t.prayerNames.asr, time: '15:21', status: 'passed', alertMode: alerts.asr },
    { id: 'maghrib', label: t.prayerNames.maghrib, time: '18:04', status: 'next', alertMode: alerts.maghrib },
    { id: 'isha', label: t.prayerNames.isha, time: '19:18', status: 'upcoming', alertMode: alerts.isha },
  ];

  const triggerUndoToast = () => {
    setToastState({
      open: true,
      message: t.toastReset,
      variant: 'success',
      actionLabel: t.toastUndo,
      onAction: () => {
        setToastState({
          open: true,
          message: t.toastRestored,
          variant: 'info',
        });
      },
    });
  };

  return (
    <div className="min-h-screen bg-bg text-text">
      {/* Sticky Frosted Header */}
      <header className="mp-frosted">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div className="leading-tight">
              <p className="text-sm font-bold text-text">{t.brand}</p>
              <p className="font-mono text-xs text-text-muted">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={theme === 'light' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              leftIcon={<Sun className="h-4 w-4" />}
            >
              {t.themeLight}
            </Button>
            <Button
              variant={theme === 'dark' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              leftIcon={<Moon className="h-4 w-4" />}
            >
              {t.themeDark}
            </Button>
            <Button
              variant={highContrast ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setHighContrast((v) => !v)}
              aria-pressed={highContrast}
              leftIcon={<Contrast className="h-4 w-4" />}
            >
              {t.highContrast}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocale((l) => (l === 'id' ? 'en' : 'id'))}
              leftIcon={<Globe className="h-4 w-4" />}
              aria-label={locale === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Indonesia'}
            >
              {t.langToggle}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] space-y-14 px-4 py-10 sm:px-6 md:py-12">
        {/* Hero */}
        <section className="space-y-4">
          <Eyebrow>{t.heroEyebrow}</Eyebrow>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-text">
            {t.heroTitle}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-text-muted">
            {t.heroDesc}
          </p>
        </section>

        {/* Prayer Countdown Hero (.mp-night) */}
        <section className="space-y-4" aria-labelledby="section-prayer">
          <div>
            <Eyebrow>{t.sections.prayerEyebrow}</Eyebrow>
            <h2 id="section-prayer" className="mt-1 text-2xl font-bold text-text">
              {t.sections.prayer}
            </h2>
          </div>
          <PrayerCountdownHero
            eyebrow={t.nextPrayerEyebrow}
            nextPrayerLabel={t.nextPrayerName}
            countdown="01:14:28"
            progressPercent={72}
            hijriDate={t.hijriDate}
            gregorianDate={t.gregorianDate}
            locationName={t.locationName}
            locationState="resolved"
            locationStateLabel={t.locStates.resolved}
            schedule={schedule}
            onToggleAlert={handleToggleAlert}
            timezoneNotice={
              locale === 'id'
                ? 'Zona waktu perangkat cocok: Asia/Jakarta'
                : 'Device timezone matches: Asia/Jakarta'
            }
          />
        </section>

        {/* Color Tokens */}
        <section className="space-y-4" aria-labelledby="section-colors">
          <div>
            <Eyebrow>{t.sections.colorsEyebrow}</Eyebrow>
            <h2 id="section-colors" className="mt-1 text-2xl font-bold text-text">
              {t.sections.colors}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-text-muted">
              {t.sections.colorsDesc}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {semanticSwatches.map((swatch) => {
              const displayValue =
                theme === 'dark' && swatch.darkKey
                  ? tokens.color[swatch.darkKey]
                  : tokens.color[swatch.key];
              return (
                <Card key={swatch.key} variant="surface" radius="lg" className="overflow-hidden p-2">
                  <div className={`h-16 w-full rounded-md ${swatch.bgClass}`} />
                  <div className="mt-2 px-1 pb-1">
                    <p className="text-sm font-semibold text-text">{swatch.label}</p>
                    <p className="font-mono text-xs text-text-muted mp-tabular">
                      {displayValue}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Typography Scale */}
        <section className="space-y-4" aria-labelledby="section-type">
          <div>
            <Eyebrow>{t.sections.typeEyebrow}</Eyebrow>
            <h2 id="section-type" className="mt-1 text-2xl font-bold text-text">
              {t.sections.type}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-text-muted">
              {t.sections.typeDesc}
            </p>
          </div>
          <Card variant="surface" radius="lg" className="divide-y divide-border overflow-hidden">
            <div className="p-5">
              <p className="font-mono text-xs text-text-muted">display · 44/52 · 700</p>
              <p className="mt-1 text-[2.75rem] leading-[3.25rem] font-bold tracking-tight text-text">
                18:04 Maghrib
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-xs text-text-muted">h2 · 32/40 · 700</p>
              <p className="mt-1 text-[2rem] leading-[2.5rem] font-bold text-text">
                {locale === 'id' ? 'Jadwal Shalat Harian' : 'Daily Prayer Schedule'}
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-xs text-text-muted">xl · 28/34 · 700</p>
              <p className="mt-1 text-[1.75rem] leading-[2.125rem] font-bold text-text">
                Surah Al-Fatihah
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-xs text-text-muted">lg · 20/28 · 600</p>
              <p className="mt-1 text-xl leading-7 font-semibold text-text">
                {locale === 'id' ? 'Dzikir Pagi & Petang' : 'Morning & Evening Remembrance'}
              </p>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              <div>
                <p className="font-mono text-xs text-text-muted">base · 16/26 · 400</p>
                <p className="mt-1 text-base leading-[1.625rem] text-text">
                  {locale === 'id' ? 'Teks isi standar untuk keterbacaan.' : 'Default body text for readability.'}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-text-muted">sm · 14/20 · 400</p>
                <p className="mt-1 text-sm leading-5 text-text-muted">
                  {locale === 'id' ? 'Teks sekunder dan keterangan ringkas.' : 'Secondary text and compact metadata.'}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs text-text-muted">xs · 12/16 · 600 · mono eyebrow</p>
                <div className="mt-2">
                  <Eyebrow>TABULAR 04:32:10</Eyebrow>
                </div>
              </div>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-text-muted">
                  arabic · 28px × {arabicScale.toFixed(2)} (--arabic-scale)
                </p>
              </div>
              <p dir="rtl" lang="ar" className="mp-arabic text-text">
                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </p>
            </div>
            <SettingsRow
              icon={<Sliders className="h-4 w-4" />}
              title={t.sections.arabicSlider}
              description={t.sections.arabicSliderDesc}
              slider={{
                value: arabicScale,
                min: 0.8,
                max: 1.7,
                step: 0.05,
                formatValue: (v) => `${v.toFixed(2)}×`,
                onChange: setArabicScale,
              }}
            />
          </Card>
        </section>

        {/* Buttons & Cards */}
        <section className="space-y-4" aria-labelledby="section-buttons">
          <div>
            <Eyebrow>{t.sections.buttonsEyebrow}</Eyebrow>
            <h2 id="section-buttons" className="mt-1 text-2xl font-bold text-text">
              {t.sections.buttons}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="space-y-6 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" glow leftIcon={<Sparkles className="h-4 w-4" />}>
                Primary
              </Button>
              <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />}>
                Secondary
              </Button>
              <Button variant="outline" leftIcon={<BookOpen className="h-4 w-4" />}>
                Outline
              </Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />}>
                Danger
              </Button>
              <Button variant="icon" aria-label="Notifications">
                <Bell className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
            </div>
          </Card>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card variant="surface" radius="lg" elevated className="p-5">
              <Eyebrow>SURFACE</Eyebrow>
              <p className="mt-2 text-sm text-text-muted">bg-surface + border</p>
            </Card>
            <Card variant="tonal" radius="lg" className="p-5">
              <Eyebrow>TONAL</Eyebrow>
              <p className="mt-2 text-sm text-text-muted">bg-surface-low + border</p>
            </Card>
            <Card variant="container" radius="lg" className="p-5">
              <Eyebrow>CONTAINER</Eyebrow>
              <p className="mt-2 text-sm text-text-muted">bg-surface-container</p>
            </Card>
            <Card variant="night" radius="xl" className="p-5">
              <Eyebrow>NIGHT</Eyebrow>
              <p className="mt-2 text-sm text-text-muted">.mp-night surface</p>
            </Card>
          </div>
        </section>

        {/* Location Chips */}
        <section className="space-y-4" aria-labelledby="section-location">
          <div>
            <Eyebrow>{t.sections.locationEyebrow}</Eyebrow>
            <h2 id="section-location" className="mt-1 text-2xl font-bold text-text">
              {t.sections.location}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="space-y-5 p-6">
            <div className="flex flex-wrap gap-3">
              <LocationChip
                locationName="Bandar Lampung"
                state="resolved"
                stateLabel={t.locStates.resolved}
              />
              <LocationChip
                locationName="Bandar Lampung"
                state="locating"
                stateLabel={t.locStates.locating}
              />
              <LocationChip
                locationName="Jakarta Selatan"
                state="permission_denied"
                stateLabel={t.locStates.permission_denied}
              />
              <LocationChip
                locationName="Yogyakarta"
                state="offline"
                stateLabel={t.locStates.offline}
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <LocationChip
                variant="selector"
                locationName="Bandar Lampung"
                subtitle="Asia/Jakarta"
                state="resolved"
                stateLabel={t.locStates.resolved}
              />
              <LocationChip
                variant="selector"
                locationName="Surabaya"
                subtitle="Asia/Jakarta"
                state="offline"
                stateLabel={t.locStates.offline}
              />
            </div>
          </Card>
        </section>

        {/* RTL Ayah Cards */}
        <section className="space-y-4" aria-labelledby="section-ayah">
          <div>
            <Eyebrow>{t.sections.ayahEyebrow}</Eyebrow>
            <h2 id="section-ayah" className="mt-1 text-2xl font-bold text-text">
              {t.sections.ayah}
            </h2>
          </div>
          <div className="grid gap-4">
            <AyahCard
              surahName={t.sampleAyah.surah}
              surahNumber={1}
              ayahNumber={1}
              arabicText="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"
              transliteration="Bismillāhir-raḥmānir-raḥīm"
              translation={t.sampleAyah.t1}
              translationLang={locale}
              playing={playingAyah === 1}
              bookmarked={bookmarkedAyahs.includes(1)}
              copied={copiedAyah === 1}
              onPlayToggle={() => setPlayingAyah((p) => (p === 1 ? null : 1))}
              onBookmarkToggle={() =>
                setBookmarkedAyahs((prev) =>
                  prev.includes(1) ? prev.filter((x) => x !== 1) : [...prev, 1],
                )
              }
              onCopy={() => handleCopyAyah(1)}
            />
            <AyahCard
              surahName={t.sampleAyah.surah}
              surahNumber={1}
              ayahNumber={2}
              arabicText="ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ"
              transliteration="Al-ḥamdu lillāhi rabbil-'ālamīn"
              translation={t.sampleAyah.t2}
              translationLang={locale}
              playing={playingAyah === 2}
              bookmarked={bookmarkedAyahs.includes(2)}
              copied={copiedAyah === 2}
              onPlayToggle={() => setPlayingAyah((p) => (p === 2 ? null : 2))}
              onBookmarkToggle={() =>
                setBookmarkedAyahs((prev) =>
                  prev.includes(2) ? prev.filter((x) => x !== 2) : [...prev, 2],
                )
              }
              onCopy={() => handleCopyAyah(2)}
            />
          </div>
        </section>

        {/* Search & Filter Chips */}
        <section className="space-y-4" aria-labelledby="section-search">
          <div>
            <Eyebrow>{t.sections.searchEyebrow}</Eyebrow>
            <h2 id="section-search" className="mt-1 text-2xl font-bold text-text">
              {t.sections.search}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="space-y-5 p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t.searchPlaceholder}
                label={t.searchPlaceholder}
                offlineHint={t.searchOfflineHint}
              />
              <SearchBar
                value="Al-Mulk"
                onChange={() => {}}
                loading
                placeholder={t.searchPlaceholder}
                label="Loading search example"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <FilterChips
                variant="segmented"
                ariaLabel="Quran index tabs"
                selected={activeTab}
                onChange={setActiveTab}
                options={[
                  { value: 'surah', label: 'Surah', count: 114 },
                  { value: 'juz', label: 'Juz', count: 30 },
                  { value: 'bookmarks', label: locale === 'id' ? 'Marka' : 'Bookmarks', count: 12 },
                ]}
              />
              <FilterChips
                variant="tags"
                ariaLabel="Filter tags"
                selected={selectedTags}
                onChange={setSelectedTags}
                options={[
                  { value: 'all', label: locale === 'id' ? 'Semua' : 'All' },
                  { value: 'offline', label: locale === 'id' ? 'Luring' : 'Offline' },
                  { value: 'makki', label: 'Makkiyah' },
                  { value: 'madani', label: 'Madaniyah' },
                ]}
              />
            </div>
          </Card>
        </section>

        {/* Status Banners */}
        <section className="space-y-4" aria-labelledby="section-banners">
          <div>
            <Eyebrow>{t.sections.bannersEyebrow}</Eyebrow>
            <h2 id="section-banners" className="mt-1 text-2xl font-bold text-text">
              {t.sections.banners}
            </h2>
          </div>
          <div className="grid gap-3">
            {bannerVisible && (
              <StatusBanner
                variant="info"
                title={locale === 'id' ? 'Jadwal shalat diperbarui' : 'Prayer times refreshed'}
                description={
                  locale === 'id'
                    ? 'Perhitungan menggunakan metode Kemenag RI secara lokal.'
                    : 'Calculated locally using the Kemenag RI method.'
                }
                onDismiss={() => setBannerVisible(false)}
              />
            )}
            <StatusBanner
              variant="warning"
              title={locale === 'id' ? 'Perbedaan zona waktu' : 'Timezone mismatch detected'}
              description={
                locale === 'id'
                  ? 'Perangkat berada di WITA, tetapi lokasi aktif memakai WIB.'
                  : 'Device timezone differs from the active saved city.'
              }
            />
            <StatusBanner
              variant="offline"
              title={locale === 'id' ? 'Bekerja dalam mode luring' : 'Working offline'}
              description={
                locale === 'id'
                  ? 'Jadwal shalat, Al-Qur’an, doa, dan tasbih tetap berfungsi penuh.'
                  : 'Prayer times, Qur’an text, duas, and tasbih remain fully available.'
              }
            />
            <StatusBanner
              variant="permission_denied"
              title={locale === 'id' ? 'Izin lokasi ditolak' : 'Location permission denied'}
              description={
                locale === 'id'
                  ? 'Pilih kota secara manual dari basis data luring.'
                  : 'Pick your city manually from the offline database.'
              }
              action={
                <Button variant="outline" size="sm">
                  {locale === 'id' ? 'Pilih Kota' : 'Pick City'}
                </Button>
              }
            />
            <StatusBanner
              variant="error"
              title={locale === 'id' ? 'Unduhan audio terputus' : 'Audio download interrupted'}
              description={
                locale === 'id'
                  ? 'Koneksi terhenti sebelum verifikasi checksum selesai.'
                  : 'Connection dropped before checksum verification completed.'
              }
              action={
                <Button variant="danger" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>
                  {locale === 'id' ? 'Coba Lagi' : 'Retry'}
                </Button>
              }
            />
            <StatusBanner
              variant="empty"
              title={locale === 'id' ? 'Belum ada marka ayat' : 'No saved bookmarks yet'}
              description={
                locale === 'id'
                  ? 'Ketuk ikon marka saat membaca Al-Qur’an untuk menyimpan ayat pilihan.'
                  : 'Tap the bookmark icon while reading the Qur’an to save favorite verses.'
              }
              action={
                <Button variant="primary" size="sm">
                  {locale === 'id' ? 'Buka Al-Qur’an' : 'Open Qur’an'}
                </Button>
              }
            />
          </div>
        </section>

        {/* Settings Rows */}
        <section className="space-y-4" aria-labelledby="section-settings">
          <div>
            <Eyebrow>{t.sections.settingsEyebrow}</Eyebrow>
            <h2 id="section-settings" className="mt-1 text-2xl font-bold text-text">
              {t.sections.settings}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="divide-y divide-border overflow-hidden">
            <SettingsRow
              icon={<Bell className="h-4 w-4" />}
              title={locale === 'id' ? 'Notifikasi Adhan' : 'Adhan notifications'}
              description={locale === 'id' ? 'Aktifkan pengingat waktu shalat lokal.' : 'Enable local prayer-time reminders.'}
              checked={notifEnabled}
              onCheckedChange={setNotifEnabled}
            />
            <SettingsRow
              icon={<Globe className="h-4 w-4" />}
              title={locale === 'id' ? 'Metode Perhitungan' : 'Calculation method'}
              description={locale === 'id' ? 'Kemenag RI (Subuh 20° · Isya 18°)' : 'Kemenag RI (Fajr 20° · Isha 18°)'}
              valueLabel="Kemenag"
              onClick={() =>
                setToastState({
                  open: true,
                  message: locale === 'id' ? 'Pengaturan metode dibuka.' : 'Method picker opened.',
                  variant: 'info',
                })
              }
            />
            <SettingsRow
              icon={<Trash2 className="h-4 w-4" />}
              title={locale === 'id' ? 'Hapus Cache Audio' : 'Clear audio cache'}
              description={locale === 'id' ? 'Hanya menghapus berkas MP3 lokal.' : 'Removes downloaded MP3 files only.'}
              destructive
              onClick={() => setModalOpen(true)}
            />
          </Card>
        </section>

        {/* Modal & Toast Triggers */}
        <section className="space-y-4" aria-labelledby="section-overlays">
          <div>
            <Eyebrow>{t.sections.overlaysEyebrow}</Eyebrow>
            <h2 id="section-overlays" className="mt-1 text-2xl font-bold text-text">
              {t.sections.overlays}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="flex flex-wrap gap-3 p-6">
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              {t.openModal}
            </Button>
            <Button variant="secondary" onClick={triggerUndoToast}>
              {t.showUndoToast}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                setToastState({
                  open: true,
                  message: t.toastError,
                  variant: 'error',
                })
              }
            >
              {t.showErrorToast}
            </Button>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-low py-6">
        <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-6">
          <p className="font-mono text-xs text-text-muted">{t.footerNote}</p>
        </div>
      </footer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t.modalTitle}
        description={t.modalDesc}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t.modalCancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setModalOpen(false);
                triggerUndoToast();
              }}
            >
              {t.modalConfirm}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-text-muted">{t.modalBody}</p>
      </Modal>

      <Toast
        open={toastState.open}
        message={toastState.message}
        variant={toastState.variant}
        actionLabel={toastState.actionLabel}
        onAction={toastState.onAction}
        onDismiss={dismissToast}
      />
    </div>
  );
}
