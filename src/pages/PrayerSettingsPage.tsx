import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  Info,
  Minus,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';
import {
  CALCULATION_METHODS,
  DEFAULT_PRAYER_OFFSETS,
  PRAYER_ORDER,
  calculateDaySchedule,
  formatTimeInTimezone,
  getNextPrayerInfo,
  type AsrMadhhab,
  type CalculationMethodId,
  type HighLatitudeRuleId,
  type PrayerKey,
} from '../engines/prayerEngine';
import { useI18n } from '../i18n/useI18n';
import {
  useAppStore,
  type PrayerNotificationMode,
} from '../store/appStore';

const ALERT_MODES: readonly PrayerNotificationMode[] = [
  'off',
  'silent',
  'vibrate',
  'tone',
  'adhan',
];

const HIGH_LAT_RULES: readonly {
  id: HighLatitudeRuleId;
  labelId: string;
  labelEn: string;
  descId: string;
  descEn: string;
}[] = [
  {
    id: 'middle_of_night',
    labelId: 'Pertengahan Malam',
    labelEn: 'Middle of the Night',
    descId: 'Subuh & Isya tidak melewati tengah malam (paling umum).',
    descEn: 'Fajr & Isha do not exceed half of the night (most common).',
  },
  {
    id: 'seventh_of_night',
    labelId: 'Sepertujuh Malam',
    labelEn: 'Seventh of the Night',
    descId: 'Membagi malam menjadi tujuh bagian sama panjang.',
    descEn: 'Divides the night into seven equal portions.',
  },
  {
    id: 'twilight_angle',
    labelId: 'Sudut Senja (Angle-Based)',
    labelEn: 'Twilight Angle-Based',
    descId: 'Menghitung proporsi malam berdasarkan sudut derajat metode.',
    descEn: 'Scales night duration proportionally by the twilight angle.',
  },
];

export function PrayerSettingsPage() {
  const { language, t } = useI18n();
  const isId = language === 'id';

  const prefs = useAppStore((s) => s.preferences);
  const locations = useAppStore((s) => s.locations);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);
  const updatePrayerConfig = useAppStore((s) => s.updatePrayerConfig);
  const setPrayerOffset = useAppStore((s) => s.setPrayerOffset);
  const setPrayerAlert = useAppStore((s) => s.setPrayerAlert);

  const activeLocation = useMemo(
    () =>
      locations.find((l) => l.id === prefs.activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [locations, prefs.activeLocationId],
  );

  const config = useMemo(() => {
    if (!activeLocation) return getActivePrayerConfig();
    return prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
  }, [activeLocation, prayerConfigs, getActivePrayerConfig]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'default' | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [toast, setToast] = useState<{ open: boolean; message: string; variant: 'info' | 'success' | 'error' }>({
    open: false,
    message: '',
    variant: 'info',
  });

  const showToast = (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
    setToast({ open: true, message, variant });
  };

  const now = new Date();
  const previewSchedule = useMemo(() => {
    if (!activeLocation) return null;
    return calculateDaySchedule(
      {
        latitude: activeLocation.latitude,
        longitude: activeLocation.longitude,
        timezoneIana: activeLocation.timezoneIana,
      },
      config,
      now,
    );
  }, [activeLocation, config, now.getFullYear(), now.getMonth(), now.getDate()]);

  const nextInfo = useMemo(() => {
    if (!previewSchedule) return null;
    return getNextPrayerInfo(previewSchedule, now);
  }, [previewSchedule]);

  const selectedMethod =
    CALCULATION_METHODS.find((m) => m.id === config.methodId) ?? CALCULATION_METHODS[0];

  const handlePlayPreviewBeep = (prayer: PrayerKey) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        showToast(
          isId ? 'Browser ini tidak mendukung Web Audio API.' : 'Web Audio API is unavailable in this browser.',
          'error',
        );
        return;
      }
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t0);
      osc.frequency.exponentialRampToValueAtTime(659.25, t0 + 0.14);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.45);
      showToast(
        isId
          ? `Memutar pratinjau nada untuk ${t(`prayer.${prayer}`)}`
          : `Playing preview tone for ${t(`prayer.${prayer}`)}`,
        'success',
      );
    } catch {
      showToast(
        isId
          ? 'Pemutaran audio diblokir browser. Coba ketuk kembali.'
          : 'Audio playback was blocked by the browser. Please tap again.',
        'error',
      );
    }
  };

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPerm('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      showToast(
        result === 'granted'
          ? isId
            ? 'Izin notifikasi diaktifkan.'
            : 'Notification permission granted.'
          : isId
            ? 'Izin notifikasi belum diberikan.'
            : 'Notification permission was not granted.',
        result === 'granted' ? 'success' : 'info',
      );
    } catch {
      setNotifPerm('denied');
    }
  };

  const handleResetOffsets = () => {
    if (!activeLocation) return;
    for (const key of PRAYER_ORDER) {
      setPrayerOffset(activeLocation.id, key, DEFAULT_PRAYER_OFFSETS[key]);
    }
    showToast(isId ? 'Semua koreksi menit dikembalikan ke 0.' : 'All minute offsets reset to 0.', 'info');
  };

  const handleResetMethod = () => {
    if (!activeLocation) return;
    const isIndonesia = activeLocation.countryCode.toUpperCase() === 'ID';
    updatePrayerConfig(activeLocation.id, {
      methodId: isIndonesia ? 'kemenag' : 'mwl',
      asrMadhhab: 'shafi',
      highLatitudeRule: 'middle_of_night',
      customFajrAngle: 18,
      customIshaAngle: 17,
      customIshaIntervalMin: undefined,
    });
    showToast(isId ? 'Aturan hisab dikembalikan ke standar wilayah.' : 'Calculation rules reset to regional default.', 'success');
  };

  if (!activeLocation) {
    return (
      <div className="space-y-4">
        <StatusBanner
          variant="empty"
          title={isId ? 'Belum ada lokasi aktif' : 'No active location'}
          description={
            isId
              ? 'Pilih lokasi terlebih dahulu di Beranda sebelum mengubah pengaturan shalat.'
              : 'Choose a location on Home before customizing prayer settings.'
          }
          action={
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center rounded-pill bg-accent px-4 text-sm font-semibold text-on-accent"
            >
              {isId ? 'Kembali ke Beranda' : 'Back to Home'}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-accent hover:underline"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.back')}</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            {t('screen.S03.title')}
          </h1>
          <p className="text-sm text-text-muted">
            {t('screen.S03.subtitle')} ({activeLocation.label})
          </p>
        </div>

        <FilterChips
          variant="segmented"
          ariaLabel={isId ? 'Format waktu' : 'Time format'}
          selected={[prefs.timeFormat]}
          onChange={(next) => updatePreferences({ timeFormat: next[0] === '12h' ? '12h' : '24h' })}
          options={[
            { value: '24h', label: '24h' },
            { value: '12h', label: '12h' },
          ]}
        />
      </header>

      {/* 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Rules & Offsets */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Calculation Method */}
          <Card variant="surface" radius="lg" className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Eyebrow>{isId ? 'METODE HISAB' : 'CALCULATION METHOD'}</Eyebrow>
                <h2 className="text-base font-bold text-text">
                  {isId ? 'Otoritas Perhitungan (16 Metode)' : 'Astronomical Authority (16 Methods)'}
                </h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetMethod}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                {t('common.reset')}
              </Button>
            </div>

            <div className="space-y-2">
              <label htmlFor="method-select" className="sr-only">
                {isId ? 'Pilih metode perhitungan shalat' : 'Select prayer calculation method'}
              </label>
              <select
                id="method-select"
                value={config.methodId}
                onChange={(e) =>
                  updatePrayerConfig(activeLocation.id, {
                    methodId: e.target.value as CalculationMethodId,
                  })
                }
                className="h-11 w-full rounded-md border border-border-input bg-surface-low px-3 text-sm font-medium text-text focus:border-accent"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.region}] {isId ? m.nameId : m.nameEn}
                  </option>
                ))}
              </select>
              <p className="font-mono text-xs text-text-muted mp-tabular">
                {isId ? 'Sudut Subuh:' : 'Fajr angle:'} {config.methodId === 'custom' ? config.customFajrAngle ?? 18 : selectedMethod.fajrAngle}° •{' '}
                {selectedMethod.ishaIntervalMin && config.methodId !== 'custom'
                  ? `${isId ? 'Interval Isya:' : 'Isha interval:'} +${selectedMethod.ishaIntervalMin} min`
                  : `${isId ? 'Sudut Isya:' : 'Isha angle:'} ${config.methodId === 'custom' ? config.customIshaAngle ?? 17 : selectedMethod.ishaAngle ?? 17}°`}
                {selectedMethod.defaultIhtiyatMin ? ` • Ihtiyat +${selectedMethod.defaultIhtiyatMin}m` : ''}
              </p>
            </div>

            {/* Conditional Custom Angles */}
            {config.methodId === 'custom' && (
              <div className="grid gap-4 rounded-lg border border-border bg-surface-low p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="custom-fajr-angle" className="text-xs font-semibold text-text">
                    {isId ? 'Sudut Subuh (°)' : 'Fajr Angle (°)'}
                  </label>
                  <input
                    id="custom-fajr-angle"
                    type="number"
                    min={0}
                    max={30}
                    step={0.1}
                    value={config.customFajrAngle ?? 18}
                    onChange={(e) =>
                      updatePrayerConfig(activeLocation.id, {
                        customFajrAngle: Number(e.target.value),
                      })
                    }
                    className="h-10 w-full rounded-md border border-border-input bg-surface px-3 font-mono text-sm text-text mp-tabular"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="custom-isha-angle" className="text-xs font-semibold text-text">
                    {isId ? 'Sudut Isya (°)' : 'Isha Angle (°)'}
                  </label>
                  <input
                    id="custom-isha-angle"
                    type="number"
                    min={0}
                    max={30}
                    step={0.1}
                    value={config.customIshaAngle ?? 17}
                    onChange={(e) =>
                      updatePrayerConfig(activeLocation.id, {
                        customIshaAngle: Number(e.target.value),
                        customIshaIntervalMin: undefined,
                      })
                    }
                    className="h-10 w-full rounded-md border border-border-input bg-surface px-3 font-mono text-sm text-text mp-tabular"
                  />
                </div>
              </div>
            )}

            {/* Asr Madhhab */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <p className="text-sm font-bold text-text">{isId ? 'Mazhab Ashar' : 'Asr Madhhab'}</p>
                <p className="text-xs text-text-muted">
                  {config.asrMadhhab === 'hanafi'
                    ? isId
                      ? 'Bayangan benda 2× panjangnya.'
                      : 'Shadow length equals 2× object height.'
                    : isId
                      ? 'Bayangan benda 1× panjangnya (Standar).'
                      : 'Shadow length equals 1× object height (Standard).'}
                </p>
              </div>
              <FilterChips
                variant="segmented"
                ariaLabel={isId ? 'Pilih mazhab Ashar' : 'Select Asr madhhab'}
                selected={[config.asrMadhhab]}
                onChange={(next) =>
                  updatePrayerConfig(activeLocation.id, {
                    asrMadhhab: (next[0] === 'hanafi' ? 'hanafi' : 'shafi') as AsrMadhhab,
                  })
                }
                options={[
                  { value: 'shafi', label: isId ? "Syafi'i" : "Shafi'i" },
                  { value: 'hanafi', label: 'Hanafi' },
                ]}
              />
            </div>

            {/* High-latitude rule */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <p className="text-sm font-bold text-text">
                {isId ? 'Aturan Lintang Tinggi' : 'High-Latitude Rule'}
              </p>
              <div className="grid gap-2">
                {HIGH_LAT_RULES.map((rule) => {
                  const active = config.highLatitudeRule === rule.id;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updatePrayerConfig(activeLocation.id, { highLatitudeRule: rule.id })
                      }
                      className={cn(
                        'flex flex-col items-start gap-0.5 rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer min-h-[44px]',
                        active
                          ? 'border-accent bg-surface-container text-text'
                          : 'border-border bg-surface-low text-text hover:bg-surface-container',
                      )}
                    >
                      <span className="text-sm font-semibold">
                        {isId ? rule.labelId : rule.labelEn}
                      </span>
                      <span className="text-xs text-text-muted">
                        {isId ? rule.descId : rule.descEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* 2. Per-prayer manual offsets */}
          <Card variant="surface" radius="lg" className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Eyebrow>{isId ? 'KOREKSI MANUAL' : 'MANUAL OFFSETS'}</Eyebrow>
                <h2 className="flex items-center gap-2 text-base font-bold text-text">
                  <Sliders className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>{isId ? 'Penyesuaian Menit (-30 s.d. +30)' : 'Minute Offsets (-30 to +30)'}</span>
                </h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetOffsets}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                {t('common.reset')}
              </Button>
            </div>

            <ul className="divide-y divide-border">
              {PRAYER_ORDER.map((prayer) => {
                const value = config.offsets[prayer] ?? 0;
                return (
                  <li
                    key={prayer}
                    className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-sm font-semibold text-text">{t(`prayer.${prayer}`)}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`${t(`prayer.${prayer}`)} -1 min`}
                        disabled={value <= -30}
                        onClick={() => setPrayerOffset(activeLocation.id, prayer, value - 1)}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <input
                        type="number"
                        min={-30}
                        max={30}
                        aria-label={`${t(`prayer.${prayer}`)} offset minutes`}
                        value={value}
                        onChange={(e) =>
                          setPrayerOffset(activeLocation.id, prayer, Number(e.target.value))
                        }
                        className="h-9 w-16 rounded-md border border-border-input bg-surface-low text-center font-mono text-sm font-semibold text-text mp-tabular"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`${t(`prayer.${prayer}`)} +1 min`}
                        disabled={value >= 30}
                        onClick={() => setPrayerOffset(activeLocation.id, prayer, value + 1)}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* 3. Per-prayer notification mode & pre-reminder */}
          <Card variant="surface" radius="lg" className="p-5 space-y-4">
            <div className="space-y-1">
              <Eyebrow>{isId ? 'NOTIFIKASI & ADZAN' : 'NOTIFICATIONS & ADHAN'}</Eyebrow>
              <h2 className="flex items-center gap-2 text-base font-bold text-text">
                <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{isId ? 'Pengingat Per Waktu Shalat' : 'Per-Prayer Alert Controls'}</span>
              </h2>
            </div>

            <div className="divide-y divide-border">
              {PRAYER_ORDER.map((prayer) => {
                const alertCfg = config.perPrayerAlerts[prayer] ?? {
                  mode: 'adhan' as PrayerNotificationMode,
                  soundId: 'default-adhan',
                  preAlertMin: 0,
                };
                return (
                  <div key={prayer} className="space-y-3 py-4 first:pt-1 last:pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-text">{t(`prayer.${prayer}`)}</span>
                      <div className="flex items-center gap-2">
                        <label htmlFor={`alert-mode-${prayer}`} className="sr-only">
                          {t(`prayer.${prayer}`)} {isId ? 'mode notifikasi' : 'alert mode'}
                        </label>
                        <select
                          id={`alert-mode-${prayer}`}
                          value={alertCfg.mode}
                          onChange={(e) =>
                            setPrayerAlert(activeLocation.id, prayer, {
                              mode: e.target.value as PrayerNotificationMode,
                            })
                          }
                          className="h-9 rounded-md border border-border-input bg-surface-low px-2.5 text-xs font-semibold text-text"
                        >
                          {ALERT_MODES.map((m) => (
                            <option key={m} value={m}>
                              {t(`prayer.alert.${m}`)}
                            </option>
                          ))}
                        </select>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePlayPreviewBeep(prayer)}
                          leftIcon={<Play className="h-3.5 w-3.5" />}
                          aria-label={`${isId ? 'Uji nada' : 'Preview tone'} ${t(`prayer.${prayer}`)}`}
                        >
                          {isId ? 'Uji' : 'Test'}
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <label
                        htmlFor={`pre-alert-${prayer}`}
                        className="shrink-0 text-xs text-text-muted"
                      >
                        {isId ? 'Pengingat awal' : 'Pre-reminder'}
                      </label>
                      <input
                        id={`pre-alert-${prayer}`}
                        type="range"
                        min={0}
                        max={30}
                        step={5}
                        value={alertCfg.preAlertMin}
                        onChange={(e) =>
                          setPrayerAlert(activeLocation.id, prayer, {
                            preAlertMin: Number(e.target.value),
                          })
                        }
                        className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent"
                      />
                      <span className="w-14 shrink-0 text-right font-mono text-xs font-semibold text-accent mp-tabular">
                        {alertCfg.preAlertMin === 0 ? (isId ? 'Pas' : '0m') : `-${alertCfg.preAlertMin}m`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* 4. OS Notification & Battery Diagnostics */}
          <Card variant="tonal" radius="lg" className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {notifPerm === 'granted' ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-text">
                    {isId ? 'Diagnostik Izin & Baterai' : 'Permission & Battery Diagnostics'}
                  </h2>
                  <p className="text-xs text-text-muted">
                    {isId ? 'Status Notifikasi Browser:' : 'Browser Notification Status:'}{' '}
                    <span className="font-mono font-semibold text-text">{notifPerm}</span>
                  </p>
                </div>
              </div>
              {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                <Button variant="secondary" size="sm" onClick={handleRequestPermission}>
                  {isId ? 'Minta Izin' : 'Request'}
                </Button>
              )}
            </div>

            <StatusBanner
              variant="info"
              title={isId ? 'Catatan Mode Web / Desktop' : 'Web / Desktop Note'}
              description={
                isId
                  ? 'Pada build browser/web ini, pengingat memakai Notification API saat aplikasi terbuka. Penjadwalan alarm presisi OS (Android Exact Alarm, pengecualian Doze/battery optimization, & adzan latar belakang iOS/Android) akan aktif otomatis pada build native Tauri / Capacitor.'
                  : 'In this web/desktop browser build, reminders use the Notification API while open. Exact OS alarms (Android exact alarms, Doze/battery optimization exemption checks, and native background adhan) wire up in the Tauri / Capacitor native build.'
              }
            />
          </Card>
        </div>

        {/* Right: Live Recalculated Schedule Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20">
          <Card variant="night" radius="xl" className="p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <Eyebrow>{isId ? 'PRATINJAU LANGSUNG' : 'LIVE PREVIEW'}</Eyebrow>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-text">{activeLocation.label}</h2>
                <span className="rounded-pill border border-border bg-surface/60 px-2.5 py-0.5 font-mono text-xs font-semibold text-gold">
                  {selectedMethod.region}
                </span>
              </div>
              <p className="text-xs text-text-muted">
                {isId ? selectedMethod.nameId : selectedMethod.nameEn} •{' '}
                {config.asrMadhhab === 'hanafi' ? 'Hanafi' : isId ? "Syafi'i" : "Shafi'i"}
              </p>
            </div>

            {previewSchedule && (
              <ul className="divide-y divide-border/50 rounded-lg border border-border bg-surface/55 p-2">
                {PRAYER_ORDER.map((prayer) => {
                  const isNext = nextInfo?.nextPrayer === prayer && !nextInfo.isTomorrow;
                  const offsetMin = config.offsets[prayer] ?? 0;
                  const alertMode = config.perPrayerAlerts[prayer]?.mode ?? 'adhan';
                  return (
                    <li
                      key={prayer}
                      aria-current={isNext ? 'time' : undefined}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between gap-2 rounded-md px-3 py-1.5',
                        isNext && 'border-l-[3px] border-accent bg-surface-container',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn('text-sm', isNext ? 'font-bold text-text' : 'font-medium text-text')}>
                          {t(`prayer.${prayer}`)}
                        </span>
                        {offsetMin !== 0 && (
                          <span className="rounded-pill bg-surface-low px-2 py-0.5 font-mono text-xs font-semibold text-gold mp-tabular">
                            {offsetMin > 0 ? `+${offsetMin}m` : `${offsetMin}m`}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-medium text-text-muted">
                          {t(`prayer.alert.${alertMode}`)}
                        </span>
                        <span className={cn('font-mono text-sm font-bold mp-tabular', isNext ? 'text-accent' : 'text-text')}>
                          {formatTimeInTimezone(
                            previewSchedule.times[prayer],
                            activeLocation.timezoneIana,
                            prefs.timeFormat,
                          )}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex items-start gap-2 text-xs text-text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
              <p>
                {isId
                  ? 'Perubahan tersimpan otomatis secara lokal dan langsung memperbarui Beranda & Imsakiyah.'
                  : 'Changes save automatically to local storage and update Home & Imsakiyah instantly.'}
              </p>
            </div>
          </Card>
        </aside>
      </div>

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

export default PrayerSettingsPage;
