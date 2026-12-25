import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  Check,
  Compass,
  Copy,
  ExternalLink,
  HandHeart,
  ImageDown,
  LocateFixed,
  MapPin,
  MoonStar,
  Repeat,
  Settings,
  Share2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  LocationChip,
  Modal,
  SearchBar,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';
import { CITIES_SEED, type CitySeed } from '../data/cities';
import { getDailyVerse, getSurahMeta } from '../data/quranSeed';
import {
  formatHijriDate,
  getEffectiveHijriDate,
} from '../engines/hijriEngine';
import {
  PRAYER_ORDER,
  calculateDaySchedule,
  calculateQibla,
  formatCountdown,
  formatTimeInTimezone,
  getNextPrayerInfo,
  type PrayerKey,
} from '../engines/prayerEngine';
import { useI18n } from '../i18n/useI18n';
import {
  downloadShareCardPng,
  generateVerseOrDuaShareCard,
} from '../services/media/shareCardGenerator';
import {
  useAppStore,
  type PrayerNotificationMode,
} from '../store/appStore';

function guessTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

function getAlertIcon(mode: PrayerNotificationMode) {
  switch (mode) {
    case 'adhan':
      return Volume2;
    case 'tone':
      return Bell;
    case 'vibrate':
      return Vibrate;
    case 'silent':
      return VolumeX;
    case 'off':
    default:
      return BellOff;
  }
}

export function HomePage() {
  const { language, t } = useI18n();
  const isId = language === 'id';

  const prefs = useAppStore((s) => s.preferences);
  const locations = useAppStore((s) => s.locations);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const readingProgress = useAppStore((s) => s.readingProgress);
  const tasbihCurrent = useAppStore((s) => s.tasbihCurrent);
  const setActiveLocation = useAppStore((s) => s.setActiveLocation);
  const upsertLocation = useAppStore((s) => s.upsertLocation);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);
  const cyclePrayerAlertMode = useAppStore((s) => s.cyclePrayerAlertMode);

  const [now, setNow] = useState(() => new Date());
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [gpsState, setGpsState] = useState<'idle' | 'loading' | 'permission_denied' | 'error'>('idle');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [toast, setToast] = useState<{ open: boolean; message: string; variant: 'info' | 'success' | 'error' }>({
    open: false,
    message: '',
    variant: 'info',
  });
  const [copiedVerse, setCopiedVerse] = useState(false);
  const [isExportingCard, setIsExportingCard] = useState(false);
  const [showMaghribInfo, setShowMaghribInfo] = useState(false);

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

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
    () =>
      locations.find((l) => l.id === prefs.activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [locations, prefs.activeLocationId],
  );

  const prayerConfig = useMemo(() => {
    if (!activeLocation) return getActivePrayerConfig();
    return prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
  }, [activeLocation, prayerConfigs, getActivePrayerConfig]);

  // Compute day schedule keyed by calendar day + location + config
  const dateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const schedule = useMemo(() => {
    if (!activeLocation) return null;
    return calculateDaySchedule(
      {
        latitude: activeLocation.latitude,
        longitude: activeLocation.longitude,
        timezoneIana: activeLocation.timezoneIana,
      },
      prayerConfig,
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0),
    );
  }, [activeLocation, prayerConfig, dateKey]);

  const nextInfo = useMemo(() => {
    if (!schedule) return null;
    return getNextPrayerInfo(schedule, now);
  }, [schedule, now]);

  const hijriInfo = useMemo(() => {
    return getEffectiveHijriDate(now, schedule?.times.maghrib, prefs.hijriOffsetDays);
  }, [now, schedule?.times.maghrib, prefs.hijriOffsetDays]);

  const hijriLabel = formatHijriDate(hijriInfo.hijri, language);

  const gregorianLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: activeLocation?.timezoneIana || undefined,
      }).format(now);
    } catch {
      return now.toLocaleDateString();
    }
  }, [now, isId, activeLocation?.timezoneIana]);

  const qiblaPreview = useMemo(() => {
    if (!activeLocation) return null;
    return calculateQibla(activeLocation.latitude, activeLocation.longitude);
  }, [activeLocation]);

  const dailyVerse = useMemo(() => getDailyVerse(now), [dateKey]);
  const dailyVerseSurah = getSurahMeta(dailyVerse.surahNumber);
  const lastReadSurah = getSurahMeta(readingProgress.surahNumber);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return CITIES_SEED;
    return CITIES_SEED.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.admin1Name.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const showToast = (message: string, variant: 'info' | 'success' | 'error' = 'success') => {
    setToast({ open: true, message, variant });
  };

  const handleSelectCity = (city: CitySeed) => {
    const id = `city-${city.geonameId}`;
    upsertLocation(
      {
        id,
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
    setCityModalOpen(false);
    setCitySearch('');
    showToast(isId ? `Lokasi diperbarui ke ${city.name}` : `Location updated to ${city.name}`, 'success');
  };

  const handleRefreshGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('error');
      return;
    }
    setGpsState('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = guessTimezone();
        const countryCode =
          tz.startsWith('Asia/Jakarta') ||
          tz.startsWith('Asia/Makassar') ||
          tz.startsWith('Asia/Jayapura') ||
          tz.startsWith('Asia/Pontianak')
            ? 'ID'
            : 'XX';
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
        setGpsState('idle');
        setCityModalOpen(false);
        showToast(isId ? 'Lokasi GPS berhasil diperbarui' : 'GPS location updated', 'success');
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState('permission_denied');
        } else {
          setGpsState('error');
        }
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const verseTranslation = isId ? dailyVerse.translationId : dailyVerse.translationEn;
  const verseArabic =
    prefs.quranScript === 'simple' ? dailyVerse.textSimple : dailyVerse.textUthmani;
  const verseShareText = `${verseArabic}\n\n"${verseTranslation}"\n— QS. ${
    dailyVerseSurah?.nameTransliteration ?? dailyVerse.surahNumber
  } ${dailyVerse.surahNumber}:${dailyVerse.ayahNumber} (Muslim Pintar)`;

  const handleCopyVerse = async () => {
    try {
      await navigator.clipboard.writeText(verseShareText);
      setCopiedVerse(true);
      showToast(isId ? 'Ayat harian disalin ke papan klip' : 'Daily verse copied to clipboard', 'success');
      window.setTimeout(() => setCopiedVerse(false), 2000);
    } catch {
      showToast(isId ? 'Tidak dapat menyalin ayat' : 'Could not copy verse', 'error');
    }
  };

  const handleShareVerse = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `QS. ${dailyVerseSurah?.nameTransliteration ?? dailyVerse.surahNumber}:${dailyVerse.ayahNumber}`,
          text: verseShareText,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back silently to clipboard below only if unavailable
      }
    }
    await handleCopyVerse();
  };

  const handleDownloadVerseCard = async () => {
    if (isExportingCard) return;
    setIsExportingCard(true);
    try {
      const surahName = dailyVerseSurah?.nameTransliteration ?? `Surah ${dailyVerse.surahNumber}`;
      const blob = await generateVerseOrDuaShareCard({
        title: isId ? `Ayat Hari Ini — ${surahName}` : `Verse of the Day — ${surahName}`,
        arabic: verseArabic,
        transliteration: prefs.showTransliteration ? dailyVerse.transliteration : undefined,
        translation: verseTranslation,
        reference: `QS. ${surahName} ${dailyVerse.surahNumber}:${dailyVerse.ayahNumber}`,
        language,
      });
      downloadShareCardPng(
        blob,
        `muslim-pintar-verse-${dailyVerse.surahNumber}-${dailyVerse.ayahNumber}.png`,
      );
      showToast(
        isId ? 'Kartu ayat (PNG) berhasil diunduh.' : 'Verse share card (PNG) downloaded.',
        'success',
      );
    } catch {
      showToast(
        isId
          ? 'Gagal membuat kartu PNG di peramban ini.'
          : 'Could not generate PNG share card in this browser.',
        'error',
      );
    } finally {
      setIsExportingCard(false);
    }
  };

  const prayerLabel = (key: PrayerKey) => t(`prayer.${key}`);
  const alertModeLabel = (mode: PrayerNotificationMode) => t(`prayer.alert.${mode}`);

  const locationChipState =
    gpsState === 'loading'
      ? 'locating'
      : gpsState === 'permission_denied'
        ? 'permission_denied'
        : !isOnline
          ? 'offline'
          : 'resolved';

  const quickActions = [
    {
      to: `/quran/surah/${readingProgress.surahNumber}?ayah=${readingProgress.ayahNumber}`,
      title: isId ? 'Lanjutkan Bacaan' : 'Last Read',
      subtitle: `${lastReadSurah?.nameTransliteration ?? `Surah ${readingProgress.surahNumber}`} : ${readingProgress.ayahNumber}`,
      Icon: BookOpen,
    },
    {
      to: '/qibla',
      title: isId ? 'Arah Kiblat' : 'Qibla',
      subtitle: qiblaPreview
        ? `${qiblaPreview.bearingDegrees.toFixed(1)}° ${qiblaPreview.cardinal}`
        : isId
          ? 'Kompas & peta'
          : 'Compass & map',
      Icon: Compass,
    },
    {
      to: '/tasbih',
      title: isId ? 'Tasbih' : 'Tasbih',
      subtitle: `${tasbihCurrent.currentCount}${tasbihCurrent.targetCount ? ` / ${tasbihCurrent.targetCount}` : ''} • ${tasbihCurrent.label}`,
      Icon: Repeat,
    },
    {
      to: '/duas',
      title: isId ? 'Doa & Dzikir' : 'Duas',
      subtitle: isId ? 'Hisnul Muslim' : 'Hisnul Muslim',
      Icon: HandHeart,
    },
    {
      to: '/ramadan',
      title: isId ? 'Ramadhan' : 'Ramadan',
      subtitle: isId ? 'Imsakiyah & puasa' : 'Imsakiyah & log',
      Icon: MoonStar,
    },
    {
      to: '/calendar',
      title: isId ? 'Kalender Hijriah' : 'Hijri Calendar',
      subtitle: isId ? 'Rukyat & hari besar' : 'Dates & events',
      Icon: Calendar,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact offline status indicator */}
      {!isOnline && (
        <StatusBanner
          variant="offline"
          title={isId ? 'Mode Offline Aktif' : 'Offline Mode Active'}
          description={t('status.offline')}
        />
      )}

      {/* Non-blocking empty state if no active location */}
      {!activeLocation && (
        <StatusBanner
          variant="empty"
          title={isId ? 'Belum ada lokasi aktif' : 'No active location yet'}
          description={
            isId
              ? 'Pilih kota dari basis data offline atau aktifkan GPS untuk menampilkan jadwal shalat akurat.'
              : 'Pick a city from the offline database or enable GPS to display accurate prayer times.'
          }
          action={
            <Button variant="primary" size="sm" onClick={() => setCityModalOpen(true)}>
              {isId ? 'Pilih Kota' : 'Choose City'}
            </Button>
          }
        />
      )}

      {/* Primary Prayer Countdown Hero (.mp-night) */}
      {activeLocation && schedule && nextInfo && (
        <Card variant="night" radius="xl" className="p-5 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left: Countdown + Dates + Maghrib rollover chip */}
            <div className="flex flex-col gap-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Eyebrow>{t('prayer.nextEyebrow')}</Eyebrow>
                <LocationChip
                  inverted
                  locationName={activeLocation.label}
                  state={locationChipState}
                  stateLabel={
                    !isOnline
                      ? isId
                        ? 'Offline'
                        : 'Offline'
                      : activeLocation.source === 'gps'
                        ? 'GPS'
                        : isId
                          ? 'Kota lokal'
                          : 'Saved city'
                  }
                  onClick={() => setCityModalOpen(true)}
                />
              </div>

              <div
                role="timer"
                aria-label={`${prayerLabel(nextInfo.nextPrayer)}, ${formatCountdown(nextInfo.remainingMs)}`}
                className="space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-semibold text-gold">
                    {prayerLabel(nextInfo.nextPrayer)}
                  </p>
                  {nextInfo.isTomorrow && (
                    <span className="rounded-pill border border-border bg-surface/60 px-2.5 py-0.5 text-xs font-semibold text-text-muted">
                      {t('prayer.tomorrowNote')}
                    </span>
                  )}
                </div>
                <p className="font-mono text-4xl font-bold tracking-tight text-text sm:text-5xl mp-tabular">
                  {formatCountdown(nextInfo.remainingMs)}
                </p>
                <p className="font-mono text-xs text-text-muted mp-tabular">
                  {formatTimeInTimezone(nextInfo.nextTime, activeLocation.timezoneIana, prefs.timeFormat)}{' '}
                  • {activeLocation.timezoneIana}
                </p>
              </div>

              {/* Progress bar */}
              <div className="space-y-2.5">
                <div
                  className="h-2 w-full overflow-hidden rounded-pill bg-border/40"
                  role="progressbar"
                  aria-valuenow={Math.round(nextInfo.progressPercent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${Math.round(nextInfo.progressPercent)}% elapsed toward ${prayerLabel(nextInfo.nextPrayer)}`}
                >
                  <div
                    className="h-full rounded-pill bg-accent transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${Math.max(0, Math.min(100, nextInfo.progressPercent))}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-semibold text-text">{hijriLabel}</span>
                  <span className="text-text-muted">{gregorianLabel}</span>
                </div>
              </div>

              {/* Maghrib rollover info chip */}
              <div className="space-y-2">
                <button
                  type="button"
                  aria-expanded={showMaghribInfo}
                  onClick={() => setShowMaghribInfo((v) => !v)}
                  className="inline-flex min-h-[36px] items-center gap-2 rounded-pill border border-border bg-surface/60 px-3 py-1.5 text-xs font-semibold text-text-muted transition-colors hover:bg-surface/80 hover:text-text cursor-pointer"
                >
                  <MoonStar className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                  <span>
                    {hijriInfo.isAfterMaghrib
                      ? isId
                        ? 'Pasca Maghrib • Hari Hijriah baru aktif'
                        : 'After Maghrib • New Hijri day active'
                      : isId
                        ? 'Hari Hijriah berganti saat Maghrib'
                        : 'Hijri date rolls over at Maghrib'}
                  </span>
                </button>
                {showMaghribInfo && (
                  <p className="rounded-md border border-border bg-surface/55 px-3 py-2 text-xs text-text-muted">
                    {t('status.maghribNote')}
                  </p>
                )}
              </div>
            </div>

            {/* Right: 7-row prayer schedule + settings link */}
            <div className="rounded-lg border border-border bg-surface/55 p-3 lg:col-span-6">
              <div className="mb-2 flex items-center justify-between gap-2 px-2 pt-1">
                <h2 className="text-sm font-bold text-text">{t('prayer.schedule')}</h2>
                <Link
                  to="/settings/prayer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-pill px-2.5 text-xs font-semibold text-gold transition-colors hover:bg-surface/60"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isId ? 'Atur' : 'Settings'}</span>
                </Link>
              </div>
              <ul className="divide-y divide-border/50" aria-label={t('prayer.schedule')}>
                {PRAYER_ORDER.map((key) => {
                  const time = schedule.times[key];
                  const isNext = nextInfo.nextPrayer === key && !nextInfo.isTomorrow;
                  const isPassed = now.getTime() >= time.getTime() && !isNext;
                  const offsetMin = prayerConfig.offsets[key] ?? 0;
                  const alertCfg = prayerConfig.perPrayerAlerts[key];
                  const mode: PrayerNotificationMode = alertCfg?.mode ?? 'adhan';
                  const AlertIcon = getAlertIcon(mode);

                  return (
                    <li
                      key={key}
                      aria-current={isNext ? 'time' : undefined}
                      className={cn(
                        'flex min-h-[50px] items-center justify-between gap-3 rounded-md px-3 py-1.5 transition-colors',
                        isNext
                          ? 'border-l-[3px] border-accent bg-surface-container text-text'
                          : 'border-l-[3px] border-transparent hover:bg-surface-low/60',
                        isPassed && 'text-text-muted',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={cn('truncate text-sm', isNext ? 'font-bold text-text' : 'font-medium')}>
                          {prayerLabel(key)}
                        </span>
                        {isNext && (
                          <span className="rounded-pill bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent">
                            {isId ? 'Berikutnya' : 'Next'}
                          </span>
                        )}
                        {offsetMin !== 0 && (
                          <span className="rounded-pill border border-border bg-surface-low px-2 py-0.5 font-mono text-xs font-semibold text-text-muted mp-tabular">
                            {offsetMin > 0 ? `+${offsetMin}m` : `${offsetMin}m`}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={cn(
                            'font-mono text-sm font-semibold mp-tabular',
                            isNext ? 'text-accent' : isPassed ? 'text-text-muted' : 'text-text',
                          )}
                        >
                          {formatTimeInTimezone(time, activeLocation.timezoneIana, prefs.timeFormat)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            cyclePrayerAlertMode(activeLocation.id, key);
                            const nextMode = useAppStore.getState().prayerConfigs[activeLocation.id]?.perPrayerAlerts[key]?.mode ?? mode;
                            showToast(
                              `${prayerLabel(key)}: ${alertModeLabel(nextMode)}`,
                              'info',
                            );
                          }}
                          title={`${prayerLabel(key)}: ${alertModeLabel(mode)}`}
                          aria-label={`${prayerLabel(key)} — ${alertModeLabel(mode)}. ${
                            isId ? 'Ketuk untuk ubah mode notifikasi' : 'Tap to cycle notification mode'
                          }`}
                          aria-pressed={mode !== 'off'}
                          className={cn(
                            'inline-flex h-10 w-10 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 items-center justify-center rounded-pill transition-colors hover:bg-surface-low cursor-pointer',
                            (mode === 'adhan' || mode === 'tone') && 'text-accent',
                            mode === 'vibrate' && 'text-gold',
                            (mode === 'silent' || mode === 'off') && 'text-text-muted',
                          )}
                        >
                          <AlertIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Lower 2-column dashboard: Quick Actions + Daily Verse */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Quick Actions Grid */}
        <section aria-labelledby="quick-actions-heading" className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 id="quick-actions-heading" className="text-base font-bold text-text">
              {isId ? 'Akses Cepat' : 'Quick Actions'}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map(({ to, title, subtitle, Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex min-h-[88px] flex-col justify-between gap-2 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent hover:bg-surface-low"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-surface-container text-accent transition-colors group-hover:bg-accent group-hover:text-on-accent">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-text">{title}</p>
                  <p className="truncate text-xs text-text-muted mp-tabular">{subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Deterministic Daily Verse Card */}
        <section aria-labelledby="daily-verse-heading" className="lg:col-span-7">
          <Card variant="surface" radius="lg" elevated className="flex h-full flex-col justify-between p-5 sm:p-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eyebrow>{isId ? 'AYAT HARI INI' : 'VERSE OF THE DAY'}</Eyebrow>
                  <span className="rounded-pill border border-border bg-surface-low px-2.5 py-0.5 font-mono text-xs font-bold text-accent mp-tabular">
                    {dailyVerse.surahNumber}:{dailyVerse.ayahNumber}
                  </span>
                </div>
                <span id="daily-verse-heading" className="text-xs font-semibold text-text-muted">
                  {dailyVerseSurah?.nameTransliteration ?? `Surah ${dailyVerse.surahNumber}`}
                </span>
              </div>

              <p dir="rtl" lang="ar" className="mp-arabic text-text">
                {verseArabic}
              </p>

              {prefs.showTransliteration && (
                <p className="text-sm italic leading-relaxed text-text-muted">
                  {dailyVerse.transliteration}
                </p>
              )}

              <p className="text-base leading-relaxed text-text">
                {verseTranslation}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyVerse}
                  leftIcon={copiedVerse ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                >
                  {copiedVerse ? t('common.copied') : t('common.copy')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleShareVerse}
                  leftIcon={<Share2 className="h-4 w-4" />}
                >
                  {t('common.share')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  loading={isExportingCard}
                  onClick={handleDownloadVerseCard}
                  leftIcon={<ImageDown className="h-4 w-4" />}
                >
                  {isId ? 'Kartu PNG' : 'Share Card (PNG)'}
                </Button>
              </div>
              <Link
                to={`/quran/surah/${dailyVerse.surahNumber}?ayah=${dailyVerse.ayahNumber}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-accent transition-colors hover:bg-surface-low"
              >
                <span>{isId ? 'Buka Konteks' : 'Open in Context'}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </section>
      </div>

      {/* City Picker Modal */}
      <Modal
        open={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        title={isId ? 'Pilih Kota' : 'Choose City'}
        description={
          isId
            ? 'Gunakan GPS perangkat atau pilih kota dari basis data offline (48 kota).'
            : 'Use device GPS or pick from our bundled offline city directory (48 cities).'
        }
        closeLabel={t('common.close')}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={gpsState === 'loading'}
              onClick={handleRefreshGps}
              leftIcon={<LocateFixed className="h-4 w-4" />}
            >
              {isId ? 'Segarkan GPS' : 'Refresh GPS'}
            </Button>
            {!isOnline && (
              <span className="rounded-pill bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning">
                {isId ? 'Offline — pencarian lokal aktif' : 'Offline — local search active'}
              </span>
            )}
          </div>

          {gpsState === 'permission_denied' && (
            <StatusBanner
              variant="permission_denied"
              title={isId ? 'Izin GPS ditolak' : 'GPS permission denied'}
              description={t('status.permissionDenied')}
            />
          )}

          {gpsState === 'error' && (
            <StatusBanner
              variant="warning"
              title={isId ? 'Gagal membaca GPS' : 'GPS lookup failed'}
              description={
                isId
                  ? 'Silakan pilih kota secara manual di bawah ini.'
                  : 'Please pick a city manually from the list below.'
              }
            />
          )}

          {/* Saved locations */}
          {locations.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {isId ? 'Lokasi Tersimpan' : 'Saved Locations'}
              </p>
              <div className="flex flex-wrap gap-2">
                {locations.map((loc) => {
                  const active = loc.id === activeLocation?.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        setActiveLocation(loc.id);
                        setCityModalOpen(false);
                        showToast(
                          isId ? `Lokasi aktif: ${loc.label}` : `Active location: ${loc.label}`,
                          'success',
                        );
                      }}
                      className={cn(
                        'inline-flex min-h-[38px] items-center gap-1.5 rounded-pill border px-3 text-xs font-semibold transition-colors cursor-pointer',
                        active
                          ? 'border-accent bg-accent text-on-accent'
                          : 'border-border bg-surface-low text-text hover:bg-surface-container',
                      )}
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{loc.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <SearchBar
            variant="field"
            value={citySearch}
            onChange={setCitySearch}
            label={isId ? 'Cari kota offline' : 'Search offline city'}
            placeholder={isId ? 'Cari kota atau negara...' : 'Search city or country...'}
            clearLabel={t('common.clear')}
          />

          <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-surface-low">
            {filteredCities.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-text-muted">
                {isId ? 'Tidak ada kota yang cocok.' : 'No matching cities.'}
              </li>
            ) : (
              filteredCities.map((city) => {
                const isSelected = activeLocation?.id === `city-${city.geonameId}`;
                return (
                  <li key={city.geonameId}>
                    <button
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={cn(
                        'flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer',
                        isSelected ? 'bg-surface-container' : 'hover:bg-surface-container/70',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">{city.name}</p>
                        <p className="truncate text-xs text-text-muted">
                          {city.admin1Name}, {city.countryName} • {city.timezoneIana}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </Modal>

      <Toast
        open={toast.open}
        message={toast.message}
        variant={toast.variant}
        onDismiss={() => setToast((prev) => ({ ...prev, open: false }))}
        dismissLabel={t('common.close')}
      />
    </div>
  );
}

export default HomePage;
