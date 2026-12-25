import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Contrast,
  Database,
  Download,
  Globe,
  HardDrive,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { Button, Card, Eyebrow, cn } from '../components/ui';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';

export function PrivacyPage() {
  const { language, setLanguage, t } = useI18n();
  const isId = language === 'id';

  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const setTheme = useAppStore((s) => s.setTheme);
  const setHighContrast = useAppStore((s) => s.setHighContrast);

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

  const onDeviceItems = isId
    ? [
        {
          Icon: HardDrive,
          title: 'localStorage (Browser)',
          body: 'Menyimpan preferensi bahasa dan tema, kota tersimpan, konfigurasi metode sholat, penanda ayat, progres baca terakhir, riwayat tasbih, dan catatan puasa Ramadhan.',
        },
        {
          Icon: Database,
          title: 'IndexedDB (Cache Offline)',
          body: 'Menyimpan cache teks surah (quran_chapters), berkas audio murattal yang Anda unduh secara eksplisit (audio_blobs), serta cache sementara hasil OpenStreetMap dengan TTL 24 jam (places_cache).',
        },
        {
          Icon: Database,
          title: 'SQLite Lokal (Build Native)',
          body: 'Pada build desktop (Tauri v2) dan mobile (Capacitor), data terstruktur dan indeks pencarian FTS5 disimpan di dalam basis data SQLite lokal di sandbox privat perangkat Anda.',
        },
      ]
    : [
        {
          Icon: HardDrive,
          title: 'localStorage (Browser)',
          body: 'Stores language and theme preferences, saved cities, prayer calculation settings, verse bookmarks, last-read progress, tasbih history, and Ramadan fasting logs.',
        },
        {
          Icon: Database,
          title: 'IndexedDB (Offline Cache)',
          body: 'Stores cached surah text (quran_chapters), recitation MP3 blobs you explicitly download (audio_blobs), and temporary OpenStreetMap results with a 24-hour TTL (places_cache).',
        },
        {
          Icon: Database,
          title: 'Local SQLite (Native Builds)',
          body: 'In desktop (Tauri v2) and mobile (Capacitor) builds, structured records and FTS5 search indexes live inside an app-private SQLite database on your device.',
        },
      ];

  const apiCalls = isId
    ? [
        {
          endpoint: 'api.alquran.cloud',
          purpose: 'Mengambil teks Arab Utsmani, teks sederhana, transliterasi, serta terjemahan ID/EN per surah.',
          sent: 'Nomor surah & kode edisi (tanpa identitas pengguna atau lokasi).',
          trigger: 'Saat membuka surah yang belum tersimpan di cache lokal.',
        },
        {
          endpoint: 'cdn.islamic.network / everyayah.com',
          purpose: 'Memutar atau mengunduh audio murattal MP3 pilihan qari.',
          sent: 'ID qari & nomor surah/ayat.',
          trigger: 'Saat menekan Putar atau Unduh Audio Offline.',
        },
        {
          endpoint: 'overpass-api.de (cadangan: overpass.kumi.systems)',
          purpose: 'Mencari masjid dan tempat makan halal sekitar dari data komunitas OpenStreetMap.',
          sent: 'Koordinat pembulatan 2 desimal & radius pencarian (dicache 24 jam).',
          trigger: 'Hanya saat Anda membuka Masjid & Halal dan menjalankan pencarian.',
        },
        {
          endpoint: 'nominatim.openstreetmap.org',
          purpose: 'Pencarian nama kota di luar 48 kota offline bawaan.',
          sent: 'Kata kunci nama kota (dibatasi minimal jeda 1100 ms, tanpa autocomplete).',
          trigger: 'Hanya saat Anda menekan Enter atau tombol Cari online.',
        },
        {
          endpoint: 'Google Fonts (SIL OFL)',
          purpose: 'Memuat font open-source (Plus Jakarta Sans, Inter, JetBrains Mono, Amiri, Scheherazade New) pada versi web.',
          sent: 'Permintaan stylesheet standar browser (alamat IP ke CDN font).',
          trigger: 'Saat memuat aplikasi web (dapat di-bundle lokal pada build offline/native).',
        },
      ]
    : [
        {
          endpoint: 'api.alquran.cloud',
          purpose: 'Fetches Uthmani Arabic, simple Arabic, transliteration, and ID/EN translations per surah.',
          sent: 'Surah number & edition codes (no user identity or location).',
          trigger: 'When opening a surah that is not yet cached locally.',
        },
        {
          endpoint: 'cdn.islamic.network / everyayah.com',
          purpose: 'Streams or downloads selected reciter MP3 audio files.',
          sent: 'Reciter identifier & surah/ayah number.',
          trigger: 'When tapping Play or Download for offline audio.',
        },
        {
          endpoint: 'overpass-api.de (fallback: overpass.kumi.systems)',
          purpose: 'Queries nearby mosques and halal places from OpenStreetMap community data.',
          sent: 'Coordinates rounded to 2 decimal places & search radius (cached 24 hours).',
          trigger: 'Only when you open Places Finder and run a search.',
        },
        {
          endpoint: 'nominatim.openstreetmap.org',
          purpose: 'Geocodes city names outside the 48 bundled offline cities.',
          sent: 'City search text (throttled to >= 1100 ms, no autocomplete).',
          trigger: 'Only when you press Enter or click Search online.',
        },
        {
          endpoint: 'Google Fonts (SIL OFL)',
          purpose: 'Loads open-source typefaces (Plus Jakarta Sans, Inter, JetBrains Mono, Amiri, Scheherazade New) on the web.',
          sent: 'Standard browser stylesheet request (IP address visible to the font CDN).',
          trigger: 'When loading the web app (can be self-hosted for strictly offline/native builds).',
        },
      ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-bg text-text">
      {/* Sticky Frosted Top Bar */}
      <header className="mp-frosted px-4 md:px-6">
        <div className="mx-auto flex h-[var(--mp-header-height)] w-full max-w-[var(--mp-container-max)] items-center justify-between gap-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/landing"
              className="flex min-w-0 items-center gap-2 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
          </div>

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

            <Link
              to="/"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-pill border border-border bg-surface-low px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:h-9 sm:px-4 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isId ? 'Kembali ke Aplikasi' : 'Back to App'}</span>
              <span className="sm:hidden">{isId ? 'Aplikasi' : 'App'}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[920px] space-y-8 px-4 py-10 md:px-6 md:py-14">
        {/* Page Heading */}
        <header className="space-y-3">
          <Eyebrow>{isId ? 'KEBIJAKAN PRIVASI' : 'PRIVACY POLICY'}</Eyebrow>
          <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
            {isId ? 'Kebijakan Privasi Muslim Pintar' : 'Muslim Pintar Privacy Policy'}
          </h1>
          <p className="font-mono text-xs text-text-muted sm:text-sm">
            {isId ? 'Tanggal berlaku: ' : 'Effective date: '}
            <time dateTime="2026-12-25" className="font-semibold text-text">
              2026-12-25
            </time>
          </p>
        </header>

        {/* Prominent Data Not Collected Summary Banner */}
        <Card
          variant="night"
          radius="xl"
          className="p-6 sm:p-8"
          role="region"
          aria-labelledby="data-not-collected-heading"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-success">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-gold">
                {isId ? 'RINGKASAN PRIVASI APP STORE & GOOGLE PLAY' : 'APP STORE & GOOGLE PLAY SUMMARY'}
              </p>
              <h2 id="data-not-collected-heading" className="text-xl font-bold text-text sm:text-2xl">
                {isId ? 'Tidak Ada Data yang Dikumpulkan' : 'Data Not Collected'}
              </h2>
              <p className="text-sm leading-relaxed text-text-muted sm:text-base">
                {isId
                  ? 'Muslim Pintar tidak mengumpulkan, menyimpan di server, menjual, atau membagikan data pribadi Anda. Aplikasi ini tidak memiliki akun pengguna, tidak menggunakan iklan, dan tidak memasang SDK analitik maupun pelacak pihak ketiga.'
                  : 'Muslim Pintar does not collect, upload, sell, or share your personal data. There are no user accounts, no advertisements, and zero third-party analytics or tracking SDKs.'}
              </p>
            </div>
          </div>
        </Card>

        {/* What Stays 100% On-Device */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-text sm:text-2xl">
            {isId ? '1. Data yang tetap 100% di perangkat Anda' : '1. What stays 100% on your device'}
          </h2>
          <p className="text-sm leading-relaxed text-text-muted sm:text-base">
            {isId
              ? 'Seluruh pengaturan, jadwal sholat, dan catatan ibadah Anda diproses dan disimpan langsung di perangkat:'
              : 'All preferences, prayer schedules, and worship logs are processed and stored directly on your device:'}
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {onDeviceItems.map(({ Icon, title, body }) => (
              <Card key={title} variant="surface" radius="lg" className="p-5 space-y-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-low text-accent">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-bold text-text sm:text-base">{title}</h3>
                <p className="text-xs leading-relaxed text-text-muted sm:text-sm">{body}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Optional User-Triggered Public API Calls */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="text-xl font-bold text-text sm:text-2xl">
              {isId
                ? '2. Panggilan API publik opsional (dipicu pengguna)'
                : '2. Optional user-triggered public API calls'}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-text-muted sm:text-base">
            {isId
              ? 'Tidak ada data yang dikirim otomatis di latar belakang. Koneksi eksternal hanya terjadi ketika Anda memilih fitur daring berikut. Setiap layanan publik memiliki kebijakan privasinya sendiri:'
              : 'No data is transmitted automatically in the background. External requests only occur when you use the optional online features listed below. Each public service operates under its own privacy terms:'}
          </p>

          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="border-b border-border bg-surface-low">
                <tr>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {isId ? 'Layanan / Host' : 'Service / Host'}
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {isId ? 'Tujuan' : 'Purpose'}
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {isId ? 'Data yang dikirim' : 'Data sent'}
                  </th>
                  <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {isId ? 'Kapan dipicu' : 'When triggered'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {apiCalls.map((row) => (
                  <tr key={row.endpoint} className="align-top">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-accent">
                      {row.endpoint}
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-text sm:text-sm">
                      {row.purpose}
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-text-muted sm:text-sm">
                      {row.sent}
                    </td>
                    <td className="px-4 py-3.5 text-xs leading-relaxed text-text-muted sm:text-sm">
                      {row.trigger}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Zero Ad / Analytics SDK Statement */}
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-text sm:text-2xl">
            {isId ? '3. Bebas iklan, pelacak, dan telemetri' : '3. Zero ads, trackers, or telemetry'}
          </h2>
          <Card variant="tonal" radius="lg" className="p-5">
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {isId
                ? 'Muslim Pintar tidak menyertakan SDK jaringan iklan, SDK analitik, pelapor crash pihak ketiga, cookie pelacakan lintas situs, atau skrip perekam sesi. Aplikasi ini dirilis secara open-source di bawah lisensi GNU GPL-3.0 sehingga praktik privasi ini dapat diaudit langsung dari kode sumber.'
                : 'Muslim Pintar includes no ad-network SDKs, no analytics SDKs, no third-party crash reporters, no cross-site tracking cookies, and no session replay scripts. Because the application is open-source under GNU GPL-3.0, these claims can be audited directly in the source code.'}
            </p>
          </Card>
        </section>

        {/* User Controls: JSON Export & Wipe All Data */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-text sm:text-2xl">
            {isId ? '4. Kontrol penuh atas data Anda' : '4. Your data controls'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card variant="surface" radius="lg" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-accent">
                <Download className="h-5 w-5" aria-hidden="true" />
                <h3 className="text-base font-bold text-text">
                  {isId ? 'Ekspor Cadangan JSON' : 'Export JSON Backup'}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-text-muted">
                {isId
                  ? 'Unduh seluruh preferensi, kota tersimpan, penanda ayat, sesi tasbih, dan log puasa dalam format JSON langsung ke perangkat Anda. Tidak ada salinan yang dikirim ke server.'
                  : 'Download your preferences, saved cities, bookmarks, tasbih logs, and fasting logs as a JSON file directly to your device. No copy is sent anywhere.'}
              </p>
            </Card>

            <Card variant="surface" radius="lg" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-danger">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
                <h3 className="text-base font-bold text-text">
                  {isId ? 'Hapus Semua Data (Wipe All Data)' : 'Wipe All Data'}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-text-muted">
                {isId
                  ? 'Gunakan tombol hapus cache audio/tempat atau Wipe Data satu klik di Pengaturan untuk mengembalikan aplikasi ke kondisi awal dan menghapus seluruh data lokal Anda.'
                  : 'Use the cache cleanup buttons or one-click Wipe Data action in Settings to remove local data and reset the application to a clean state.'}
              </p>
            </Card>
          </div>
          <div>
            <Link
              to="/settings"
              className="inline-flex h-10 items-center justify-center rounded-pill bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Buka Pengaturan Penyimpanan & Cadangan' : 'Open Storage & Backup Settings'}
            </Link>
          </div>
        </section>

        {/* Contact / Issue Tracker Placeholder */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="text-xl font-bold text-text sm:text-2xl">
              {isId ? '5. Kontak & laporan privasi' : '5. Contact & issue tracker'}
            </h2>
          </div>
          <Card variant="surface" radius="lg" className="p-5 space-y-2">
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {isId
                ? 'Tautan pelacak isu repositori publik dan alamat email dukungan privasi akan diisi oleh pengelola rilis sebelum publikasi ke App Store / Google Play.'
                : 'The public repository issue tracker URL and privacy support email placeholder should be populated by the release maintainer before App Store / Google Play submission.'}
            </p>
            <p className="font-mono text-xs text-text-muted">
              {isId
                ? 'Placeholder: [URL Repositori Publik] · [Email Kontak Privasi]'
                : 'Placeholder: [Public Repository URL] · [Privacy Contact Email]'}
            </p>
          </Card>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-border bg-surface-low px-4 py-8 md:px-6">
        <div className="mx-auto flex w-full max-w-[var(--mp-container-max)] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="text-xs text-text-muted sm:text-sm">
            <span className="font-bold text-text">Muslim Pintar</span>
            <span className="mx-2 text-border">·</span>
            <span>
              {isId ? 'Berlaku sejak 2026-12-25 · GPL-3.0' : 'Effective 2026-12-25 · GPL-3.0'}
            </span>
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
              to="/landing"
              className="hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {isId ? 'Beranda Web' : 'Landing'}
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

export default PrivacyPage;
