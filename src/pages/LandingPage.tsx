import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  Compass,
  Contrast,
  Download,
  Eye,
  HeartHandshake,
  Lock,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button, Card, Eyebrow, cn } from '../components/ui';
import {
  CALCULATION_METHODS,
  PRAYER_ORDER,
  calculateDaySchedule,
  formatCountdown,
  formatTimeInTimezone,
  getNextPrayerInfo,
  type PrayerKey,
} from '../engines/prayerEngine';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';

const FALLBACK_LOCATION = {
  id: 'default-jakarta',
  label: 'Jakarta',
  countryCode: 'ID',
  latitude: -6.2088,
  longitude: 106.8456,
  timezoneIana: 'Asia/Jakarta',
} as const;

const PRAYER_KEY_TO_I18N: Record<PrayerKey, 'prayer.imsak' | 'prayer.fajr' | 'prayer.sunrise' | 'prayer.dhuhr' | 'prayer.asr' | 'prayer.maghrib' | 'prayer.isha'> = {
  imsak: 'prayer.imsak',
  fajr: 'prayer.fajr',
  sunrise: 'prayer.sunrise',
  dhuhr: 'prayer.dhuhr',
  asr: 'prayer.asr',
  maghrib: 'prayer.maghrib',
  isha: 'prayer.isha',
};

export function LandingPage() {
  const { language, setLanguage, t } = useI18n();
  const isId = language === 'id';

  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const timeFormat = useAppStore((s) => s.preferences.timeFormat);
  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);
  const setTheme = useAppStore((s) => s.setTheme);
  const setHighContrast = useAppStore((s) => s.setHighContrast);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeLocation = useMemo(() => {
    const found =
      locations.find((l) => l.id === activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0];
    return found ?? FALLBACK_LOCATION;
  }, [locations, activeLocationId]);

  const prayerConfig = useMemo(() => {
    return prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
  }, [activeLocation.id, prayerConfigs, getActivePrayerConfig]);

  const methodMeta = useMemo(() => {
    return CALCULATION_METHODS.find((m) => m.id === prayerConfig.methodId) ?? CALCULATION_METHODS[0];
  }, [prayerConfig.methodId]);

  const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const schedule = useMemo(() => {
    return calculateDaySchedule(
      {
        latitude: activeLocation.latitude,
        longitude: activeLocation.longitude,
        timezoneIana: activeLocation.timezoneIana,
      },
      prayerConfig,
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0),
    );
  }, [activeLocation.latitude, activeLocation.longitude, activeLocation.timezoneIana, prayerConfig, dateKey]);

  const nextInfo = useMemo(() => getNextPrayerInfo(schedule, now), [schedule, now]);
  const countdownText = formatCountdown(nextInfo.remainingMs);
  const nextPrayerLabel = t(PRAYER_KEY_TO_I18N[nextInfo.nextPrayer]);

  const cycleDisplayMode = () => {
    if (!highContrast && theme !== 'dark') {
      setTheme('dark');
      setHighContrast(false);
    } else if (!highContrast && theme === 'dark') {
      setHighContrast(true);
    } else {
      setHighContrast(false);
      setTheme('light');
    }
  };

  const DisplayIcon = highContrast ? Contrast : theme === 'dark' ? Moon : Sun;
  const displayLabel = highContrast
    ? t('theme.highContrast')
    : theme === 'dark'
      ? t('theme.dark')
      : t('theme.light');

  const problems = isId
    ? [
        {
          title: 'Iklan yang mengganggu kekhusyukan',
          body: 'Banyak aplikasi ibadah gratis bergantung pada jaringan iklan pihak ketiga yang dapat memunculkan konten tidak pantas atau iklan judi di layar sholat.',
        },
        {
          title: 'Ibadah dasar di balik langganan',
          body: 'Pengingat adzan, pilihan qari, atau fitur bacaan harian kerap dikunci di balik paywall bulanan sehingga fitur esensial tidak bisa diakses bebas.',
        },
        {
          title: 'Data lokasi yang keluar perangkat',
          body: 'Koordinat GPS dan kebiasaan ibadah sering dikirim ke SDK analitik atau server eksternal tanpa alasan teknis yang dibutuhkan untuk menghitung waktu sholat.',
        },
      ]
    : [
        {
          title: 'Ads that break focus during worship',
          body: 'Many free prayer apps rely on third-party ad networks that can inject distracting or inappropriate ads right next to daily prayer schedules.',
        },
        {
          title: 'Core worship locked behind paywalls',
          body: 'Adhan reminders, reciter downloads, and everyday Qur\u2019an or adhkar tools are often gated behind recurring subscriptions.',
        },
        {
          title: 'Location data leaving your device',
          body: 'GPS coordinates and usage history are routinely shared with analytics SDKs even though astronomical prayer math needs zero servers.',
        },
      ];

  const steps = isId
    ? [
        {
          num: '01',
          Icon: MapPin,
          title: 'Pilih lokasi Anda',
          body: 'Pilih dari 48+ kota offline bawaan, gunakan GPS lokal di perangkat, atau cari kota lain secara opsional lewat OpenStreetMap Nominatim.',
        },
        {
          num: '02',
          Icon: Compass,
          title: 'Cek jadwal sholat & kiblat',
          body: 'Hitung 7 waktu sholat harian dengan 16 metode hisab termasuk Kemenag RI, plus arah kiblat kompas di ponsel maupun bearing di desktop.',
        },
        {
          num: '03',
          Icon: BookOpen,
          title: 'Baca, dengar & dzikir offline',
          body: 'Buka 114 surah Al-Qur\u2019an dengan mode Mushaf RTL, penghitung dzikir & tasbih, simpan audio pilihan secara lokal, dan cadangkan via JSON.',
        },
      ]
    : [
        {
          num: '01',
          Icon: MapPin,
          title: 'Pick your location',
          body: 'Choose from 48+ bundled offline cities, use on-device GPS, or run an optional Enter-submit search via OpenStreetMap Nominatim.',
        },
        {
          num: '02',
          Icon: Compass,
          title: 'Check prayers & Qibla',
          body: 'Compute all 7 daily times across 16 astronomical methods including Kemenag RI, plus live phone compass or desktop bearing fallback.',
        },
        {
          num: '03',
          Icon: BookOpen,
          title: 'Read, listen & remember offline',
          body: 'Read 114 surahs with RTL Mushaf mode, track adhkar and tasbih offline, cache selected recitation audio, and back up locally as JSON.',
        },
      ];

  const features = isId
    ? [
        {
          Icon: ShieldCheck,
          title: '0 Iklan, 0 Paywall, 0 Pelacak',
          body: 'Tidak ada SDK iklan, tidak ada analitik, tidak ada akun wajib, dan tidak ada fitur ibadah yang dikunci langganan.',
        },
        {
          Icon: Clock,
          title: '16 Metode Hisab Offline',
          body: 'Termasuk Kemenag RI (ihtiyat +2 mnt), JAKIM, MWL, Umm al-Qura, ISNA, MUIS, Diyanet, hingga sudut fajar & isya kustom.',
        },
        {
          Icon: BookOpen,
          title: 'Al-Qur\u2019an 114 Surah & Audio Offline',
          body: 'Teks Utsmani verbatim, transliterasi, terjemahan ID/EN, mode Mushaf RTL, serta cache surah & audio MP3 di perangkat.',
        },
        {
          Icon: Compass,
          title: 'Fallback Kiblat Desktop',
          body: 'Saat perangkat tidak memiliki sensor magnetometer, kompas tetap menampilkan bearing arah sejati & jarak Haversine ke Ka\u2019bah.',
        },
        {
          Icon: Download,
          title: 'Cadangan Lokal JSON',
          body: 'Ekspor dan impor seluruh preferensi, kota, penanda ayat, riwayat tasbih, dan log puasa dalam file JSON tervalidasi.',
        },
        {
          Icon: Eye,
          title: 'Aksesibilitas WCAG 2.1 AA',
          body: 'Mode Terang, Gelap midnight-navy, dan Kontras Tinggi dengan cincin fokus 2px, tipografi tabular, dan dukungan gerak minimal.',
        },
      ]
    : [
        {
          Icon: ShieldCheck,
          title: 'Zero Ads, Paywalls & Trackers',
          body: 'No ad SDKs, no analytics telemetry, no mandatory sign-in, and no subscription gates on daily worship utilities.',
        },
        {
          Icon: Clock,
          title: '16 Offline Prayer Methods',
          body: 'Includes Kemenag RI (+2 min ihtiyat), JAKIM, MWL, Umm al-Qura, ISNA, MUIS, Diyanet, plus custom fajr and isha angles.',
        },
        {
          Icon: BookOpen,
          title: '114 Surahs, Mushaf RTL & Audio',
          body: 'Verbatim Uthmani script, transliteration, ID/EN translations, RTL Mushaf layout, and on-device IndexedDB audio caching.',
        },
        {
          Icon: Compass,
          title: 'Desktop Qibla Fallback',
          body: 'When a laptop or desktop lacks a compass sensor, an exact true-north bearing rose and Haversine distance remain available.',
        },
        {
          Icon: Download,
          title: 'Portable JSON Backup',
          body: 'Export and restore preferences, saved cities, bookmarks, tasbih logs, and Ramadan tracking locally with schema validation.',
        },
        {
          Icon: Eye,
          title: 'WCAG 2.1 AA Accessibility',
          body: 'Light, midnight-navy Dark, and High-Contrast themes with visible 2px focus rings, tabular numerals, and reduced-motion support.',
        },
      ];

  const faqs = isId
    ? [
        {
          q: 'Apakah Muslim Pintar benar-benar bisa digunakan offline?',
          a: 'Ya. Perhitungan waktu sholat, arah kiblat, kalender Hijriah, tasbih, doa & dzikir pilihan, Asmaul Husna, dan pelacak Ramadhan bekerja 100% offline. Koneksi internet hanya diperlukan secara opsional untuk mengambil surah yang belum tersimpan di cache, memutar/mengunduh audio murattal, mencari kota di luar daftar 48 kota bawaan, atau mencari masjid/tempat halal via OpenStreetMap.',
        },
        {
          q: 'Apakah lokasi atau riwayat ibadah saya dikirim ke server?',
          a: 'Tidak. Muslim Pintar tidak memiliki server akun, SDK iklan, atau telemetri analitik. Koordinat kota hanya dipakai untuk rumus astronomi di perangkat Anda. Satu-satunya saat koordinat dikirim keluar adalah ketika Anda sendiri membuka pencari Masjid & Halal (Overpass API) atau menekan Enter untuk pencarian kota online (Nominatim).',
        },
        {
          q: 'Bagaimana cara memindahkan data ke perangkat lain?',
          a: 'Buka Pengaturan → Penyimpanan & Cadangan, lalu klik Ekspor Cadangan JSON. File tersebut menyimpan preferensi, lokasi, penanda ayat, sesi tasbih, dan log puasa secara lokal. Di perangkat lain, gunakan Impor Cadangan JSON untuk memvalidasi dan mempratinjau isi file (batas 5 MB) sebelum dipulihkan.',
        },
        {
          q: 'Apakah daftar masjid dan restoran halal sudah tersertifikasi resmi?',
          a: 'Tidak selalu. Data masjid dan tempat halal bersumber dari kontributor komunitas OpenStreetMap (ODbL). Selalu periksa kembali jam buka, ketersediaan tempat, serta sertifikasi halal resmi secara langsung sebelum berkunjung.',
        },
        {
          q: 'Apa lisensi open-source Muslim Pintar dan data yang digunakan?',
          a: 'Kode sumber Muslim Pintar berlisensi GNU GPL-3.0. Teks Al-Qur\u2019an mengikuti lisensi Tanzil Project (CC BY 3.0, dipertahankan verbatim tanpa modifikasi). Basis data kota menggunakan GeoNames (CC BY 4.0), data tempat menggunakan OpenStreetMap Contributors (ODbL), pustaka UI menggunakan lisensi MIT, dan font menggunakan SIL Open Font License (Plus Jakarta Sans, Inter, JetBrains Mono, Amiri, Scheherazade New).',
        },
      ]
    : [
        {
          q: 'Can Muslim Pintar really be used offline?',
          a: 'Yes. Prayer time calculation, Qibla bearing, Hijri calendar, tasbih, bundled adhkar, Asmaul Husna, and Ramadan tracking run 100% offline. Internet is only needed optionally to load uncached surahs, stream or save recitation audio, search outside the 48 bundled cities, or query nearby mosques and halal places on OpenStreetMap.',
        },
        {
          q: 'Is my location or worship history sent to any server?',
          a: 'No. Muslim Pintar has no user accounts, no ad SDKs, and no analytics telemetry. Your coordinates are processed locally for astronomical calculations. Coordinates only leave your device when you explicitly trigger a Masjid & Halal search (Overpass API) or submit an online city search with Enter (Nominatim).',
        },
        {
          q: 'How do I back up or move my data to another device?',
          a: 'Open Settings → Storage & Backup and choose Export JSON Backup. The downloaded file holds your preferences, saved locations, bookmarks, tasbih logs, and fasting logs locally. On another device, choose Import JSON Backup to validate and preview the file (up to 5 MB) before restoring.',
        },
        {
          q: 'Are nearby halal food and mosque listings officially certified?',
          a: 'Not always. Mosque and halal listings come from OpenStreetMap community contributors (ODbL). Always confirm opening hours, availability, and official halal certification locally before visiting.',
        },
        {
          q: 'Which open-source licenses cover the app and datasets?',
          a: 'Muslim Pintar application code is licensed under GNU GPL-3.0. Quranic text follows Tanzil Project terms (CC BY 3.0, kept verbatim and unmodified). Offline city coordinates come from GeoNames (CC BY 4.0), places data from OpenStreetMap Contributors (ODbL), UI libraries under MIT, and typefaces under the SIL Open Font License (Plus Jakarta Sans, Inter, JetBrains Mono, Amiri, Scheherazade New).',
        },
      ];

  const transparencyRows = isId
    ? [
        { label: 'Harga aplikasi & seluruh fitur', value: '$0 / Gratis selamanya' },
        { label: 'Lisensi kode sumber', value: 'GNU GPL-3.0' },
        { label: 'SDK iklan pihak ketiga', value: '0' },
        { label: 'SDK analitik / pelacak', value: '0' },
        { label: 'Akun / login wajib', value: 'Tidak ada' },
        { label: 'Permintaan jaringan', value: 'Hanya saat dipicu pengguna' },
      ]
    : [
        { label: 'App & every worship feature', value: '$0 / Free forever' },
        { label: 'Application source license', value: 'GNU GPL-3.0' },
        { label: 'Third-party ad SDKs', value: '0' },
        { label: 'Analytics / tracking SDKs', value: '0' },
        { label: 'Mandatory account / sign-in', value: 'None' },
        { label: 'External network requests', value: 'User-triggered only' },
      ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-bg text-text">
      {/* Sticky Frosted Top Bar */}
      <header className="mp-frosted px-4 md:px-6">
        <div className="mx-auto flex h-[var(--mp-header-height)] w-full max-w-[var(--mp-container-max)] items-center justify-between gap-2 sm:gap-4">
          <Link
            to="/landing"
            className="flex min-w-0 shrink items-center gap-2 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-sm"
            />
            <span className="truncate text-sm font-bold tracking-tight text-text sm:text-base">
              Muslim Pintar
            </span>
          </Link>

          <nav
            aria-label={isId ? 'Navigasi halaman utama' : 'Landing navigation'}
            className="hidden items-center gap-5 text-sm font-medium text-text-muted md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Fitur' : 'Features'}
            </a>
            <a
              href="#open-source"
              className="transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Open Source' : 'Open Source'}
            </a>
            <a
              href="#faq"
              className="transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              FAQ
            </a>
            <Link
              to="/privacy"
              className="transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Privasi' : 'Privacy'}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* ID / EN toggle */}
            <div
              role="group"
              aria-label={t('lang.toggleLabel')}
              className="inline-flex rounded-pill border border-border bg-surface-low p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('id')}
                aria-pressed={language === 'id'}
                className={cn(
                  'rounded-pill px-2 py-1 text-xs font-semibold transition-colors cursor-pointer sm:px-2.5',
                  language === 'id' ? 'bg-accent text-on-accent' : 'text-text-muted hover:text-text',
                )}
              >
                {t('lang.id')}
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={cn(
                  'rounded-pill px-2 py-1 text-xs font-semibold transition-colors cursor-pointer sm:px-2.5',
                  language === 'en' ? 'bg-accent text-on-accent' : 'text-text-muted hover:text-text',
                )}
              >
                {t('lang.en')}
              </button>
            </div>

            {/* Light / Dark / High-Contrast toggle */}
            <Button
              variant="secondary"
              size="sm"
              onClick={cycleDisplayMode}
              aria-label={`${t('theme.toggleLabel')}: ${displayLabel}`}
              leftIcon={<DisplayIcon className="h-3.5 w-3.5" aria-hidden="true" />}
              touchTarget={false}
              className="h-8 px-2 text-xs sm:px-2.5"
            >
              <span className="hidden lg:inline">{displayLabel}</span>
            </Button>

            {/* Primary Pill CTA */}
            <Link
              to="/"
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-pill bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:px-4 sm:text-sm"
            >
              {isId ? 'Buka Aplikasi' : 'Open App'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Midnight-Navy Hero */}
        <section className="mp-night border-b border-border px-4 py-12 md:px-6 md:py-20">
          <div className="mx-auto grid w-full max-w-[var(--mp-container-max)] gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Hero Copy */}
            <div className="space-y-6 lg:col-span-6">
              <Eyebrow className="text-text-muted">
                {isId ? 'GRATIS · BEBAS IKLAN · GPL-3.0' : 'FREE · AD-FREE · GPL-3.0'}
              </Eyebrow>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-text sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                {isId
                  ? 'Ibadah harian yang tenang. Tanpa iklan, tanpa paywall, tanpa pelacak.'
                  : 'Calm daily worship. Zero ads, zero paywalls, zero tracking.'}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-text-muted sm:text-lg">
                {isId
                  ? 'Jadwal sholat, kiblat, Al-Qur\u2019an 114 surah, doa & dzikir, serta alat Ramadhan yang berjalan offline langsung di perangkat Anda — gratis selamanya dan open-source.'
                  : 'Prayer times, Qibla, 114-surah Al-Qur\u2019an, adhkar, and Ramadan tools that run offline right on your device — free forever and open-source.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-accent px-6 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-base"
                >
                  <span>{isId ? 'Buka Aplikasi' : 'Open App'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#open-source"
                  className="inline-flex h-12 items-center justify-center rounded-pill border border-border bg-surface/60 px-6 text-sm font-semibold text-text transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-base"
                >
                  {isId ? 'Lihat Transparansi' : 'Read Transparency'}
                </a>
              </div>

              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-text-muted sm:text-sm">
                <li className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>{isId ? 'Data tetap di perangkat' : 'Data stays on device'}</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>{isId ? 'Tanpa akun & tanpa langganan' : 'No accounts or subscriptions'}</span>
                </li>
              </ul>
            </div>

            {/* Live On-Device Prayer Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-border bg-surface p-5 shadow-pop sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                      {isId ? 'PRATINJAU LANGSUNG DI PERANGKAT' : 'LIVE ON-DEVICE PREVIEW'}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-text sm:text-base">
                      <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <span className="truncate">{activeLocation.label}</span>
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-semibold text-gold">
                    {isId ? methodMeta.nameId : methodMeta.nameEn}
                  </span>
                </div>

                {/* Countdown */}
                <div
                  role="timer"
                  aria-label={`${nextPrayerLabel}, ${countdownText} ${isId ? 'lagi' : 'remaining'}`}
                  className="my-5 space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-gold sm:text-base">
                      {isId ? `Menuju ${nextPrayerLabel}` : `Next: ${nextPrayerLabel}`}
                      {nextInfo.isTomorrow ? ` (${t('prayer.tomorrowNote')})` : ''}
                    </p>
                    <p className="font-mono text-xs text-text-muted mp-tabular">
                      {formatTimeInTimezone(nextInfo.nextTime, activeLocation.timezoneIana, timeFormat)}
                    </p>
                  </div>
                  <p className="font-mono text-4xl font-bold tracking-tight text-text mp-tabular sm:text-5xl">
                    {countdownText}
                  </p>
                  <div
                    className="h-2 w-full overflow-hidden rounded-pill bg-surface-container"
                    role="progressbar"
                    aria-valuenow={Math.round(nextInfo.progressPercent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={isId ? `Progres menuju ${nextPrayerLabel}` : `Progress toward ${nextPrayerLabel}`}
                  >
                    <div
                      className="h-full rounded-pill bg-accent transition-all duration-300 motion-reduce:transition-none"
                      style={{ width: `${Math.max(0, Math.min(100, nextInfo.progressPercent))}%` }}
                    />
                  </div>
                </div>

                {/* 7-Row Schedule */}
                <ul
                  aria-label={t('prayer.schedule')}
                  className="divide-y divide-border/70 rounded-lg border border-border bg-surface-low/80 px-2 py-1"
                >
                  {PRAYER_ORDER.map((key) => {
                    const isNext = nextInfo.nextPrayer === key && !nextInfo.isTomorrow;
                    const isNextTomorrow = nextInfo.nextPrayer === key && nextInfo.isTomorrow;
                    const active = isNext || isNextTomorrow;
                    const label = t(PRAYER_KEY_TO_I18N[key]);
                    const formatted = formatTimeInTimezone(
                      schedule.times[key],
                      activeLocation.timezoneIana,
                      timeFormat,
                    );
                    return (
                      <li
                        key={key}
                        aria-current={active ? 'time' : undefined}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-sm px-2.5 py-2 text-sm',
                          active ? 'bg-surface-container font-bold text-text' : 'text-text-muted',
                        )}
                      >
                        <span className={cn(active && 'text-text')}>
                          {label}
                          {isNextTomorrow && (
                            <span className="ml-1.5 font-mono text-xs font-normal text-gold">
                              ({t('prayer.tomorrowNote')})
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            'font-mono font-semibold mp-tabular',
                            active ? 'text-accent' : 'text-text',
                          )}
                        >
                          {formatted}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-3 text-center text-xs text-text-muted">
                  {isId
                    ? 'Dihitung langsung di browser Anda memakai mesin astronomi offline — tanpa panggilan server.'
                    : 'Computed live in your browser with the offline astronomical engine — zero server calls.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Calm Problem Section */}
        <section className="px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[var(--mp-container-max)] space-y-8">
            <div className="max-w-2xl space-y-3">
              <Eyebrow>{isId ? 'MENGAPA DIBUAT' : 'WHY THIS EXISTS'}</Eyebrow>
              <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {isId
                  ? 'Alat ibadah seharusnya terasa tenang, bukan penuh gangguan.'
                  : 'Worship tools should feel calm, not crowded.'}
              </h2>
              <p className="text-sm leading-relaxed text-text-muted sm:text-base">
                {isId
                  ? 'Muslim Pintar dibangun dari awal dengan arsitektur lokal tanpa iklan, tanpa langganan, dan tanpa pelacakan agar fokus Anda tetap pada ibadah.'
                  : 'Muslim Pintar is built from scratch with a local-first architecture — removing ads, subscriptions, and trackers so your focus stays on worship.'}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {problems.map((item) => (
                <Card key={item.title} variant="tonal" radius="lg" className="p-6 space-y-2.5">
                  <h3 className="text-base font-bold text-text">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-text-muted">{item.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 3-Step How It Works */}
        <section className="border-y border-border bg-surface-low px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[var(--mp-container-max)] space-y-8">
            <div className="max-w-2xl space-y-3">
              <Eyebrow>{isId ? 'CARA KERJA' : 'HOW IT WORKS'}</Eyebrow>
              <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {isId
                  ? 'Siap dipakai dalam tiga langkah sederhana'
                  : 'Ready in three quiet steps'}
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {steps.map(({ num, Icon, title, body }) => (
                <Card key={num} variant="surface" radius="lg" className="p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-surface-container text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-sm font-bold text-gold mp-tabular">{num}</span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-text">{title}</h3>
                    <p className="text-sm leading-relaxed text-text-muted">{body}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Fix-Led Features Grid */}
        <section id="features" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[var(--mp-container-max)] space-y-8">
            <div className="max-w-2xl space-y-3">
              <Eyebrow>{isId ? 'FITUR UTAMA' : 'FEATURES'}</Eyebrow>
              <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {isId
                  ? 'Semua kebutuhan ibadah harian, tanpa kunci premium'
                  : 'Everyday worship essentials, unlocked from day one'}
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ Icon, title, body }) => (
                <Card key={title} variant="surface" radius="lg" className="p-6 space-y-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-surface-low text-accent">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-bold text-text">{title}</h3>
                  <p className="text-sm leading-relaxed text-text-muted">{body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* $0 Forever (GPL-3.0) Transparency Card */}
        <section id="open-source" className="scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[var(--mp-container-max)]">
            <Card variant="surface" radius="xl" className="overflow-hidden border border-border">
              <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-4 lg:col-span-6">
                  <Eyebrow>{isId ? 'TRANSPARANSI & LISENSI' : 'TRANSPARENCY & LICENSE'}</Eyebrow>
                  <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                    {isId ? '$0 Selamanya (GPL-3.0)' : '$0 Forever (GPL-3.0)'}
                  </h2>
                  <p className="text-sm leading-relaxed text-text-muted sm:text-base">
                    {isId
                      ? 'Tidak ada paket langganan tersembunyi, uji coba berbatas waktu, atau monetisasi data lokasi. Kode sumber bersifat terbuka di bawah lisensi GNU GPL-3.0 agar siapa pun dapat memeriksa apa yang berjalan di perangkatnya.'
                      : 'There are no hidden tiers, expiring trials, or location-data monetization. Source code is open under GNU GPL-3.0 so anyone can inspect what runs on their device.'}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to="/privacy"
                      className="inline-flex h-10 items-center justify-center rounded-pill bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {isId ? 'Baca Kebijakan Privasi' : 'Read Privacy Policy'}
                    </Link>
                    <Link
                      to="/design"
                      className="inline-flex h-10 items-center justify-center rounded-pill border border-border bg-surface-low px-5 text-sm font-semibold text-text transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {isId ? 'Sistem Desain' : 'Design System'}
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <dl className="divide-y divide-border rounded-lg border border-border bg-surface-low px-4 py-1">
                    {transparencyRows.map((row) => (
                      <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <dt className="text-text-muted">{row.label}</dt>
                        <dd className="font-mono font-semibold text-text mp-tabular">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Native Details/Summary FAQ Accordion */}
        <section id="faq" className="scroll-mt-20 border-t border-border bg-surface-low px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[820px] space-y-8">
            <div className="space-y-3 text-center">
              <Eyebrow className="justify-center">FAQ</Eyebrow>
              <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                {isId ? 'Pertanyaan yang sering diajukan' : 'Frequently asked questions'}
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-lg border border-border bg-surface transition-colors"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-text sm:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-border/70 px-5 py-4 text-sm leading-relaxed text-text-muted">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto w-full max-w-[var(--mp-container-max)]">
            <Card variant="night" radius="xl" className="p-8 text-center sm:p-12">
              <div className="mx-auto max-w-2xl space-y-5">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-gold">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                  {isId
                    ? 'Mulai gunakan Muslim Pintar langsung di perangkat Anda'
                    : 'Start using Muslim Pintar right on your device'}
                </h2>
                <p className="text-sm leading-relaxed text-text-muted sm:text-base">
                  {isId
                    ? 'Tanpa pendaftaran, tanpa iklan, dan tanpa data yang dikumpulkan. Buka aplikasi web sekarang dan atur kota Anda dalam hitungan detik.'
                    : 'No sign-up, no ads, and zero data collection. Open the web app now and choose your city in seconds.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    to="/"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-accent px-7 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-base"
                  >
                    <span>{isId ? 'Buka Aplikasi' : 'Open App'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/privacy"
                    className="inline-flex h-12 items-center justify-center rounded-pill border border-border bg-surface/60 px-6 text-sm font-semibold text-text transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-base"
                  >
                    {isId ? 'Kebijakan Privasi' : 'Privacy Policy'}
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-border bg-surface-low px-4 py-8 md:px-6">
        <div className="mx-auto flex w-full max-w-[var(--mp-container-max)] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={24} height={24} className="h-6 w-6 rounded-sm" />
            <div className="text-xs text-text-muted sm:text-sm">
              <span className="font-bold text-text">Muslim Pintar</span>
              <span className="mx-2 text-border">·</span>
              <span className="inline-flex items-center gap-1">
                <HeartHandshake className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                <span>{isId ? 'Open-source (GPL-3.0)' : 'Open-source (GPL-3.0)'}</span>
              </span>
            </div>
          </div>

          <nav
            aria-label={isId ? 'Tautan footer' : 'Footer links'}
            className="flex flex-wrap items-center gap-4 text-sm font-medium text-text-muted"
          >
            <Link
              to="/"
              className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Aplikasi' : 'App'}
            </Link>
            <Link
              to="/privacy"
              className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Privasi' : 'Privacy'}
            </Link>
            <Link
              to="/design"
              className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Sistem Desain' : 'Design System'}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
