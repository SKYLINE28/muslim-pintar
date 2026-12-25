import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  LocateFixed,
  MapPin,
  Monitor,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  SearchBar,
  SettingsRow,
  StatusBanner,
  cn,
} from '../components/ui';
import { CITIES_SEED, type CitySeed } from '../data/cities';
import {
  searchCitiesNominatim,
  type CityRecord,
} from '../services/api/nominatimApi';
import {
  CALCULATION_METHODS,
  type AsrMadhhab,
  type CalculationMethodId,
} from '../engines/prayerEngine';
import { useI18n } from '../i18n/useI18n';
import { useAppStore, type ThemeMode } from '../store/appStore';

type StepIndex = 0 | 1 | 2 | 3;

const QUICK_METHOD_IDS: readonly CalculationMethodId[] = [
  'kemenag',
  'jakim',
  'singapore',
  'mwl',
  'umm_al_qura',
  'isna',
  'egyptian',
  'karachi',
];

function guessTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { language, setLanguage } = useI18n();
  const isId = language === 'id';

  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const setTheme = useAppStore((s) => s.setTheme);
  const setHighContrast = useAppStore((s) => s.setHighContrast);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const locations = useAppStore((s) => s.locations);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const upsertLocation = useAppStore((s) => s.upsertLocation);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);
  const updatePrayerConfig = useAppStore((s) => s.updatePrayerConfig);

  const [step, setStep] = useState<StepIndex>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineResults, setOnlineResults] = useState<CityRecord[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineSearched, setOnlineSearched] = useState(false);
  const [locStatus, setLocStatus] = useState<'idle' | 'loading' | 'permission_denied' | 'error'>('idle');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [notifPermission, setNotifPermission] = useState<'granted' | 'denied' | 'default' | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [notifRequesting, setNotifRequesting] = useState(false);
  const [showAllMethods, setShowAllMethods] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const activeLocation = useMemo(
    () => locations.find((l) => l.id === activeLocationId) ?? locations[0],
    [locations, activeLocationId],
  );

  const activeConfig = useMemo(() => {
    if (!activeLocation) return getActivePrayerConfig();
    return prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
  }, [activeLocation, prayerConfigs, getActivePrayerConfig]);

  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CITIES_SEED.slice(0, 12);
    return CITIES_SEED.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.admin1Name.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const displayedMethods = useMemo(() => {
    if (showAllMethods) return CALCULATION_METHODS;
    const quick = CALCULATION_METHODS.filter((m) => QUICK_METHOD_IDS.includes(m.id));
    if (!quick.some((m) => m.id === activeConfig.methodId)) {
      const selected = CALCULATION_METHODS.find((m) => m.id === activeConfig.methodId);
      if (selected) return [...quick, selected];
    }
    return quick;
  }, [showAllMethods, activeConfig.methodId]);

  const selectedMethodMeta = useMemo(
    () => CALCULATION_METHODS.find((m) => m.id === activeConfig.methodId) ?? CALCULATION_METHODS[0],
    [activeConfig.methodId],
  );

  const handleSelectCity = (city: CitySeed) => {
    const locId = `city-${city.geonameId}`;
    upsertLocation(
      {
        id: locId,
        label: city.name,
        countryCode: city.countryCode,
        latitude: city.latitude,
        longitude: city.longitude,
        elevationM: 0,
        timezoneIana: city.timezoneIana,
        source: 'offline_city',
        isActive: true,
      },
      true,
    );
    setLocStatus('idle');
  };

  const handleSearchOnline = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) {
      setOnlineError(
        isId ? 'Ketik minimal 2 karakter lalu tekan Enter.' : 'Type at least 2 characters, then press Enter.',
      );
      return;
    }
    setOnlineLoading(true);
    setOnlineError(null);
    setOnlineSearched(true);
    try {
      const results = await searchCitiesNominatim(trimmed);
      setOnlineResults(results);
    } catch (err) {
      setOnlineResults([]);
      setOnlineError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Pencarian online gagal.'
            : 'Online search failed.',
      );
    } finally {
      setOnlineLoading(false);
    }
  };

  const handleSelectOnlineCity = (city: CityRecord) => {
    const tz =
      city.countryCode === 'ID'
        ? city.longitude < 115
          ? 'Asia/Jakarta'
          : city.longitude < 125
            ? 'Asia/Makassar'
            : 'Asia/Jayapura'
        : guessTimezone();
    upsertLocation(
      {
        id: city.id,
        label: city.name,
        countryCode: city.countryCode || 'XX',
        latitude: Number(city.latitude.toFixed(4)),
        longitude: Number(city.longitude.toFixed(4)),
        elevationM: 0,
        timezoneIana: tz,
        source: 'nominatim',
        isActive: true,
      },
      true,
    );
    setLocStatus('idle');
  };

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocStatus('error');
      return;
    }
    setLocStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = guessTimezone();
        const countryCode = tz.startsWith('Asia/Jakarta') || tz.startsWith('Asia/Makassar') || tz.startsWith('Asia/Jayapura') || tz.startsWith('Asia/Pontianak') ? 'ID' : 'XX';
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        upsertLocation(
          {
            id: 'gps-current',
            label: isId ? `Lokasi GPS (${lat}, ${lng})` : `GPS Location (${lat}, ${lng})`,
            countryCode,
            latitude: lat,
            longitude: lng,
            elevationM: Math.round(pos.coords.altitude ?? 0),
            timezoneIana: tz,
            source: 'gps',
            isActive: true,
          },
          true,
        );
        setLocStatus('idle');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocStatus('permission_denied');
        } else {
          setLocStatus('error');
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const handleRequestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    setNotifRequesting(true);
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
    } catch {
      setNotifPermission('denied');
    } finally {
      setNotifRequesting(false);
    }
  };

  const handleComplete = () => {
    updatePreferences({ onboardingCompleted: true });
    navigate('/', { replace: true });
  };

  const steps = [
    { id: 0 as const, label: isId ? 'Bahasa & Tema' : 'Language & Theme' },
    { id: 1 as const, label: isId ? 'Lokasi' : 'Location' },
    { id: 2 as const, label: isId ? 'Metode Hisab' : 'Method' },
    { id: 3 as const, label: isId ? 'Notifikasi' : 'Alerts' },
  ];

  const themeOptions: { value: ThemeMode; label: string; desc: string; Icon: typeof Sun }[] = [
    {
      value: 'light',
      label: isId ? 'Terang' : 'Light',
      desc: isId ? 'Bersih & nyaman siang hari' : 'Clean & bright for daytime',
      Icon: Sun,
    },
    {
      value: 'dark',
      label: isId ? 'Gelap' : 'Dark',
      desc: isId ? 'Tenang di mata saat malam' : 'Easy on eyes at night',
      Icon: Moon,
    },
    {
      value: 'system',
      label: isId ? 'Sistem' : 'System',
      desc: isId ? 'Ikuti pengaturan perangkat' : 'Follow device preference',
      Icon: Monitor,
    },
  ];

  return (
    <div className="min-h-screen bg-bg px-4 py-6 text-text sm:px-6 sm:py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg mp-night border border-border">
              <Compass className="h-5 w-5 text-gold" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-bold leading-tight text-text">Muslim Pintar</p>
              <p className="text-xs text-text-muted">
                {isId ? 'Penyiapan cepat • 100% offline' : 'Quick setup • 100% offline'}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleComplete}>
            {isId ? 'Lewati' : 'Skip'}
          </Button>
        </header>

        {/* Step indicator */}
        <nav aria-label={isId ? 'Langkah penyiapan' : 'Setup steps'}>
          <ol className="grid grid-cols-4 gap-2">
            {steps.map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => setStep(s.id)}
                    className="flex w-full flex-col gap-1.5 text-left cursor-pointer"
                  >
                    <span
                      className={cn(
                        'h-1.5 w-full rounded-pill transition-colors',
                        active ? 'bg-accent' : done ? 'bg-accent/55' : 'bg-surface-container',
                      )}
                    />
                    <span
                      className={cn(
                        'text-xs font-semibold truncate',
                        active ? 'text-accent' : done ? 'text-text' : 'text-text-muted',
                      )}
                    >
                      {s.id + 1}. {s.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Offline banner */}
        {!isOnline && (
          <StatusBanner
            variant="offline"
            title={isId ? 'Sedang offline' : 'Currently offline'}
            description={
              isId
                ? 'Database kota offline dan seluruh perhitungan shalat tetap berjalan 100%.'
                : 'The offline city database and all prayer calculations remain 100% functional.'
            }
          />
        )}

        {/* Main Card */}
        <Card variant="surface" radius="xl" elevated className="p-5 sm:p-8">
          {/* Step 0: Language & Theme */}
          {step === 0 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <Eyebrow>{isId ? 'LANGKAH 1 DARI 4' : 'STEP 1 OF 4'}</Eyebrow>
                <h1 className="text-2xl font-bold tracking-tight text-text">
                  {isId ? 'Pilih bahasa & tampilan' : 'Choose language & theme'}
                </h1>
                <p className="text-sm text-text-muted">
                  {isId
                    ? 'Seluruh pengaturan tersimpan lokal di perangkat tanpa akun atau iklan.'
                    : 'All preferences stay locally on your device with no account or ads.'}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-text">
                  <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>{isId ? 'Bahasa Aplikasi' : 'App Language'}</span>
                </div>
                <FilterChips
                  variant="segmented"
                  ariaLabel={isId ? 'Pilih bahasa aplikasi' : 'Select app language'}
                  selected={[language]}
                  onChange={(next) => {
                    const lang = next[0] === 'en' ? 'en' : 'id';
                    setLanguage(lang);
                  }}
                  options={[
                    { value: 'id', label: 'Bahasa Indonesia' },
                    { value: 'en', label: 'English' },
                  ]}
                />
              </div>

              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-text">
                  {isId ? 'Tema Tampilan' : 'Display Theme'}
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {themeOptions.map(({ value, label, desc, Icon }) => {
                    const selected = theme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setTheme(value)}
                        className={cn(
                          'flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors cursor-pointer min-h-[44px]',
                          selected
                            ? 'border-accent bg-surface-container text-text'
                            : 'border-border bg-surface-low text-text hover:bg-surface-container',
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon
                            className={cn('h-5 w-5', selected ? 'text-accent' : 'text-text-muted')}
                            aria-hidden="true"
                          />
                          {selected && (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-pill bg-accent text-on-accent">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-text">{label}</p>
                          <p className="text-xs text-text-muted">{desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface-low">
                <SettingsRow
                  title={isId ? 'Mode Kontras Tinggi' : 'High Contrast Mode'}
                  description={
                    isId
                      ? 'Perkuat kontras teks dan garis batas untuk keterbacaan maksimal.'
                      : 'Increase text and border contrast for maximum readability.'
                  }
                  checked={highContrast}
                  onCheckedChange={setHighContrast}
                />
              </div>
            </div>
          )}

          {/* Step 1: Location */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Eyebrow>{isId ? 'LANGKAH 2 DARI 4' : 'STEP 2 OF 4'}</Eyebrow>
                <h1 className="text-2xl font-bold tracking-tight text-text">
                  {isId ? 'Atur lokasi shalat' : 'Set your prayer location'}
                </h1>
                <p className="text-sm text-text-muted">
                  {isId
                    ? 'Gunakan GPS perangkat atau cari kota dari basis data offline bawaan.'
                    : 'Use device GPS or search our bundled offline city directory.'}
                </p>
              </div>

              {/* Active location summary */}
              {activeLocation && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent bg-surface-container px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <MapPin className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-text">{activeLocation.label}</p>
                      <p className="font-mono text-xs text-text-muted mp-tabular">
                        {activeLocation.latitude.toFixed(4)}, {activeLocation.longitude.toFixed(4)} •{' '}
                        {activeLocation.timezoneIana}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-pill bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">
                    {isId ? 'Aktif' : 'Active'}
                  </span>
                </div>
              )}

              {/* GPS button */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  variant="secondary"
                  loading={locStatus === 'loading'}
                  onClick={handleDetectGps}
                  leftIcon={<LocateFixed className="h-4 w-4" />}
                  className="w-full sm:w-auto"
                >
                  {locStatus === 'loading'
                    ? isId
                      ? 'Mendeteksi lokasi...'
                      : 'Detecting location...'
                    : isId
                      ? 'Deteksi GPS Otomatis'
                      : 'Detect GPS Automatically'}
                </Button>
                <span className="text-xs text-text-muted">
                  {isId
                    ? 'Koordinat hanya diproses lokal di perangkat Anda.'
                    : 'Coordinates stay strictly on your device.'}
                </span>
              </div>

              {locStatus === 'permission_denied' && (
                <StatusBanner
                  variant="permission_denied"
                  title={isId ? 'Izin lokasi ditolak' : 'Location permission denied'}
                  description={
                    isId
                      ? 'Tidak masalah — Anda dapat memilih kota secara manual dari daftar offline di bawah ini.'
                      : 'No problem — pick your city manually from the offline list below.'
                  }
                />
              )}

              {locStatus === 'error' && (
                <StatusBanner
                  variant="warning"
                  title={isId ? 'GPS tidak tersedia' : 'GPS unavailable'}
                  description={
                    isId
                      ? 'Gagal mendapatkan sinyal lokasi. Pilih kota secara manual dari daftar di bawah.'
                      : 'Could not read GPS signal. Please choose a city from the list below.'
                  }
                />
              )}

              {/* Offline & Enter-submit online city search */}
              <div className="space-y-3">
                <SearchBar
                  variant="field"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onSubmit={handleSearchOnline}
                  loading={onlineLoading}
                  label={isId ? 'Cari kota' : 'Search cities'}
                  placeholder={
                    isId
                      ? 'Cari kota offline, atau tekan Enter untuk cari online...'
                      : 'Search offline cities, or press Enter to search online...'
                  }
                  clearLabel={isId ? 'Hapus pencarian' : 'Clear search'}
                  offlineHint={
                    !isOnline
                      ? isId
                        ? 'Pencarian offline aktif (48 kota)'
                        : 'Offline search active (48 cities)'
                      : undefined
                  }
                />

                {isOnline && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                    <span>
                      {isId
                        ? 'Tekan Enter atau klik Cari online (Nominatim, tanpa auto-fetch per ketikan).'
                        : 'Press Enter or click Search online (Nominatim, no keystroke auto-fetch).'}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={onlineLoading}
                      onClick={() => handleSearchOnline(searchQuery)}
                      leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      {isId ? 'Cari online' : 'Search online'}
                    </Button>
                  </div>
                )}

                {onlineError && (
                  <p role="alert" className="text-xs font-medium text-warning">
                    {onlineError}
                  </p>
                )}

                {onlineSearched && !onlineLoading && onlineResults.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                      {isId ? 'Hasil Pencarian Online' : 'Online Search Results'}
                    </p>
                    <ul className="grid max-h-44 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                      {onlineResults.map((city) => {
                        const selected = activeLocation?.id === city.id;
                        return (
                          <li key={city.id}>
                            <button
                              type="button"
                              aria-pressed={selected}
                              onClick={() => handleSelectOnlineCity(city)}
                              className={cn(
                                'flex min-h-[52px] w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors cursor-pointer',
                                selected
                                  ? 'border-accent bg-surface-container text-text'
                                  : 'border-accent/40 bg-surface-low text-text hover:bg-surface-container',
                              )}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold">{city.name}</p>
                                <p className="truncate text-xs text-text-muted">
                                  {city.displayName}
                                </p>
                              </div>
                              {selected && (
                                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="text-[11px] text-text-muted">
                      © OpenStreetMap contributors (Nominatim)
                    </p>
                  </div>
                )}

                {filteredCities.length === 0 ? (
                  <StatusBanner
                    variant="empty"
                    title={isId ? 'Kota tidak ditemukan' : 'No cities found'}
                    description={
                      isId
                        ? 'Coba kata kunci lain atau gunakan deteksi GPS otomatis.'
                        : 'Try another keyword or use automatic GPS detection.'
                    }
                  />
                ) : (
                  <ul
                    className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                    aria-label={isId ? 'Daftar kota offline' : 'Offline city list'}
                  >
                    {filteredCities.map((city) => {
                      const locId = `city-${city.geonameId}`;
                      const selected = activeLocation?.id === locId;
                      return (
                        <li key={city.geonameId}>
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSelectCity(city)}
                            className={cn(
                              'flex min-h-[52px] w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors cursor-pointer',
                              selected
                                ? 'border-accent bg-surface-container text-text'
                                : 'border-border bg-surface-low text-text hover:bg-surface-container',
                            )}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{city.name}</p>
                              <p className="truncate text-xs text-text-muted">
                                {city.admin1Name}, {city.countryCode}
                              </p>
                            </div>
                            {selected && (
                              <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Calculation method quick-pick */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Eyebrow>{isId ? 'LANGKAH 3 DARI 4' : 'STEP 3 OF 4'}</Eyebrow>
                <h1 className="text-2xl font-bold tracking-tight text-text">
                  {isId ? 'Metode perhitungan shalat' : 'Prayer calculation method'}
                </h1>
                <p className="text-sm text-text-muted">
                  {isId
                    ? 'Pilih otoritas falak lokal Anda. Sudut dan koreksi menit bisa diubah kapan saja.'
                    : 'Choose your regional astronomical authority. Angles and offsets can be fine-tuned anytime.'}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {displayedMethods.map((method) => {
                  const selected = activeConfig.methodId === method.id;
                  const angleLabel = method.ishaIntervalMin
                    ? `Fajr ${method.fajrAngle}° • Isha +${method.ishaIntervalMin}m`
                    : `Fajr ${method.fajrAngle}° • Isha ${method.ishaAngle ?? 17}°`;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        if (activeLocation) {
                          updatePrayerConfig(activeLocation.id, { methodId: method.id });
                        }
                      }}
                      className={cn(
                        'flex min-h-[64px] flex-col items-start justify-between gap-1 rounded-lg border p-3.5 text-left transition-colors cursor-pointer',
                        selected
                          ? 'border-accent bg-surface-container text-text'
                          : 'border-border bg-surface-low text-text hover:bg-surface-container',
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold">
                          {isId ? method.nameId : method.nameEn}
                        </span>
                        <span className="shrink-0 rounded-pill bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-text-muted">
                          {method.region}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-text-muted mp-tabular">
                        {angleLabel}
                        {method.defaultIhtiyatMin ? ` • Ihtiyat +${method.defaultIhtiyatMin}m` : ''}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAllMethods((prev) => !prev)}
                >
                  {showAllMethods
                    ? isId
                      ? 'Tampilkan pilihan utama'
                      : 'Show popular presets'
                    : isId
                      ? 'Lihat semua 16 metode'
                      : 'View all 16 methods'}
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-low px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-text">
                    {isId ? 'Mazhab Ashar' : 'Asr Madhhab'}
                  </p>
                  <p className="text-xs text-text-muted">
                    {isId
                      ? 'Standar Syafi’i (1x bayangan) atau Hanafi (2x bayangan)'
                      : 'Standard Shafi’i (1x shadow) or Hanafi (2x shadow)'}
                  </p>
                </div>
                <FilterChips
                  variant="segmented"
                  ariaLabel={isId ? 'Pilih mazhab Ashar' : 'Select Asr madhhab'}
                  selected={[activeConfig.asrMadhhab]}
                  onChange={(next) => {
                    if (activeLocation) {
                      const asrMadhhab: AsrMadhhab = next[0] === 'hanafi' ? 'hanafi' : 'shafi';
                      updatePrayerConfig(activeLocation.id, { asrMadhhab });
                    }
                  }}
                  options={[
                    { value: 'shafi', label: isId ? "Syafi'i" : "Shafi'i" },
                    { value: 'hanafi', label: 'Hanafi' },
                  ]}
                />
              </div>
            </div>
          )}

          {/* Step 3: Notifications & Finish */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <Eyebrow>{isId ? 'LANGKAH 4 DARI 4' : 'STEP 4 OF 4'}</Eyebrow>
                <h1 className="text-2xl font-bold tracking-tight text-text">
                  {isId ? 'Pengingat shalat & ringkasan' : 'Prayer alerts & summary'}
                </h1>
                <p className="text-sm text-text-muted">
                  {isId
                    ? 'Izinkan notifikasi browser untuk pengingat waktu shalat saat aplikasi terbuka.'
                    : 'Allow browser notifications for prayer reminders while the app is open.'}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-surface-low p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-surface-container text-accent">
                      <Bell className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-text">
                        {isId ? 'Status Izin Notifikasi' : 'Notification Permission'}
                      </p>
                      <p className="text-xs text-text-muted">
                        {notifPermission === 'granted'
                          ? isId
                            ? 'Diizinkan — siap menampilkan pengingat.'
                            : 'Granted — ready to show reminders.'
                          : notifPermission === 'denied'
                            ? isId
                              ? 'Ditolak — Anda masih dapat memakai jadwal tanpa notifikasi.'
                              : 'Denied — you can still use schedules without alerts.'
                            : notifPermission === 'unsupported'
                              ? isId
                                ? 'Browser ini belum mendukung Notification API.'
                                : 'This browser does not support the Notification API.'
                              : isId
                                ? 'Belum diminta — opsional dan dapat diubah nanti.'
                                : 'Not requested yet — optional and changeable later.'}
                      </p>
                    </div>
                  </div>
                  {notifPermission === 'default' && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={notifRequesting}
                      onClick={handleRequestNotification}
                    >
                      {isId ? 'Izinkan' : 'Allow'}
                    </Button>
                  )}
                  {notifPermission === 'granted' && (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Aktif' : 'Enabled'}
                    </span>
                  )}
                </div>

                {notifPermission === 'denied' && (
                  <StatusBanner
                    variant="permission_denied"
                    title={isId ? 'Izin notifikasi tidak diberikan' : 'Notification permission denied'}
                    description={
                      isId
                        ? 'Anda tetap dapat melihat jadwal lengkap di Beranda dan mengaktifkan ulang melalui pengaturan browser.'
                        : 'You can still view the full schedule on Home and re-enable alerts in browser settings.'
                    }
                  />
                )}
              </div>

              {/* Summary card */}
              <div className="rounded-lg border border-border bg-surface-container p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {isId ? 'RINGKASAN PENYIAPAN' : 'SETUP SUMMARY'}
                </p>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-text-muted">{isId ? 'Bahasa & Tema' : 'Language & Theme'}</dt>
                    <dd className="font-semibold text-text">
                      {language === 'id' ? 'Bahasa Indonesia' : 'English'} • {theme}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">{isId ? 'Lokasi Aktif' : 'Active Location'}</dt>
                    <dd className="font-semibold text-text">{activeLocation?.label ?? '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">{isId ? 'Metode Hisab' : 'Method'}</dt>
                    <dd className="font-semibold text-text">
                      {isId ? selectedMethodMeta.nameId : selectedMethodMeta.nameEn}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">{isId ? 'Mazhab Ashar' : 'Asr Madhhab'}</dt>
                    <dd className="font-semibold text-text">
                      {activeConfig.asrMadhhab === 'hanafi' ? 'Hanafi' : isId ? "Syafi'i" : "Shafi'i"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
            {step > 0 ? (
              <Button
                variant="outline"
                onClick={() => setStep((prev) => (prev - 1) as StepIndex)}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                {isId ? 'Kembali' : 'Back'}
              </Button>
            ) : (
              <Button variant="ghost" onClick={handleComplete}>
                {isId ? 'Lewati' : 'Skip'}
              </Button>
            )}

            {step < 3 ? (
              <Button
                variant="primary"
                onClick={() => setStep((prev) => (prev + 1) as StepIndex)}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                {isId ? 'Lanjutkan' : 'Continue'}
              </Button>
            ) : (
              <Button
                variant="primary"
                glow
                onClick={handleComplete}
                rightIcon={<Check className="h-4 w-4" />}
              >
                {isId ? 'Selesai & Mulai' : 'Finish & Start'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default OnboardingPage;
