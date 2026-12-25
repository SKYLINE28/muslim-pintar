import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sparkles,
} from 'lucide-react';
import {
  HIJRI_MONTHS_EN,
  HIJRI_MONTHS_ID,
  formatHijriDate,
  getEffectiveHijriDate,
  getMonthGrid,
  getUpcomingEvents,
  type HijriMonthCell,
} from '../engines/hijriEngine';
import { calculateDaySchedule, formatTimeInTimezone } from '../engines/prayerEngine';
import { isAyyamulBidhDay } from '../data/hijriEventsSeed';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  StatusBanner,
  cn,
} from '../components/ui';

const WEEKDAYS_ID = ['Ahd', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function HijriCalendarPage() {
  const { language } = useI18n();
  const isId = language === 'id';

  const offsetDays = useAppStore((s) => s.preferences.hijriOffsetDays);
  const timeFormat = useAppStore((s) => s.preferences.timeFormat);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const activeLocation = useMemo(
    () =>
      locations.find((l) => l.id === activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [activeLocationId, locations],
  );

  const maghribTime = useMemo(() => {
    if (!activeLocation) return null;
    const cfg = prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
    return calculateDaySchedule(activeLocation, cfg, today).times.maghrib;
  }, [activeLocation, getActivePrayerConfig, prayerConfigs, today]);

  const effectiveToday = useMemo(
    () => getEffectiveHijriDate(today, maghribTime, offsetDays),
    [maghribTime, offsetDays, today],
  );

  const monthCells = useMemo(
    () => getMonthGrid(viewYear, viewMonth, offsetDays, today),
    [offsetDays, today, viewMonth, viewYear],
  );

  const leadingEmptyCount = useMemo(
    () => new Date(viewYear, viewMonth, 1).getDay(),
    [viewMonth, viewYear],
  );

  const selectedCell: HijriMonthCell | undefined = useMemo(
    () =>
      monthCells.find((c) => c.gregorianDay === selectedDay) ??
      monthCells.find((c) => c.isToday) ??
      monthCells[0],
    [monthCells, selectedDay],
  );

  const upcomingEvents = useMemo(
    () => getUpcomingEvents(today, offsetDays, 8),
    [offsetDays, today],
  );

  const gregorianMonthLabel = useMemo(() => {
    return new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(viewYear, viewMonth, 1));
  }, [isId, viewMonth, viewYear]);

  const hijriRangeLabel = useMemo(() => {
    if (monthCells.length === 0) return '';
    const first = monthCells[0].hijri;
    const last = monthCells[monthCells.length - 1].hijri;
    const names = isId ? HIJRI_MONTHS_ID : HIJRI_MONTHS_EN;
    if (first.month === last.month && first.year === last.year) {
      return `${names[first.month - 1]} ${first.year} H`;
    }
    if (first.year === last.year) {
      return `${names[first.month - 1]} – ${names[last.month - 1]} ${first.year} H`;
    }
    return `${names[first.month - 1]} ${first.year} – ${names[last.month - 1]} ${last.year} H`;
  }, [isId, monthCells]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const jumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDay(now.getDate());
  };

  const weekdays = isId ? WEEKDAYS_ID : WEEKDAYS_EN;

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5">
        <Eyebrow>{isId ? 'Penanggalan Ganda' : 'Dual Calendar'}</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">
              {isId ? 'Kalender Hijriah & Masehi' : 'Hijri & Gregorian Calendar'}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-text-muted">
              {isId
                ? 'Pantau tanggal Islam, hari Jumat, puasa Ayyamul Bidh, dan hari besar mendatang.'
                : 'Track Islamic dates, Jumu’ah, Ayyamul Bidh white days, and upcoming observances.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-low px-3.5 py-1.5 font-mono text-xs font-semibold text-gold">
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            {formatHijriDate(effectiveToday.hijri, language)}
          </span>
        </div>
      </header>

      {/* Maghrib Sunset Rollover Info Note */}
      <StatusBanner
        variant="info"
        title={
          isId
            ? 'Pergantian hari Hijriah dimulai saat Maghrib'
            : 'Hijri day rollover begins at Maghrib sunset'
        }
        description={
          maghribTime && activeLocation
            ? isId
              ? `Di ${activeLocation.label}, Maghrib hari ini pukul ${formatTimeInTimezone(maghribTime, activeLocation.timezoneIana, timeFormat)}. ${effectiveToday.isAfterMaghrib ? 'Saat ini sudah melewati Maghrib sehingga tanggal Hijriah aktif sudah maju ke hari berikutnya.' : 'Tanggal Hijriah pada kalender grid menampilkan korespondensi siang hari Masehi.'}`
              : `In ${activeLocation.label}, today's Maghrib is at ${formatTimeInTimezone(maghribTime, activeLocation.timezoneIana, timeFormat)}. ${effectiveToday.isAfterMaghrib ? 'Sunset has passed, so the active Islamic date has already rolled over to tomorrow.' : 'Grid cells display the daytime Gregorian-to-Hijri correspondence.'}`
            : isId
              ? 'Berbeda dari kalender Masehi yang berganti tengah malam, tanggal Hijriah berganti ketika matahari terbenam.'
              : 'Unlike the midnight Gregorian transition, the Islamic date advances at sunset.'
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
        {/* Calendar Grid Card */}
        <Card variant="surface" radius="xl" elevated className="p-4 sm:p-6 space-y-5">
          {/* Month controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-text">{gregorianMonthLabel}</h2>
              <p className="font-mono text-xs font-semibold text-gold">{hijriRangeLabel}</p>
            </div>

            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={jumpToToday}>
                {isId ? 'Hari Ini' : 'Today'}
              </Button>
              <Button
                variant="icon"
                size="sm"
                onClick={goPrevMonth}
                aria-label={isId ? 'Bulan sebelumnya' : 'Previous month'}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="icon"
                size="sm"
                onClick={goNextMonth}
                aria-label={isId ? 'Bulan berikutnya' : 'Next month'}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {weekdays.map((day, idx) => (
              <div
                key={day}
                className={cn(
                  'py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider',
                  idx === 5 ? 'text-success' : 'text-text-muted',
                )}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
              <div key={`empty-${idx}`} aria-hidden="true" className="min-h-[54px] sm:min-h-[68px]" />
            ))}

            {monthCells.map((cell) => {
              const isSelected = selectedCell?.gregorianDay === cell.gregorianDay;
              const isAyyam = isAyyamulBidhDay(cell.hijri.month, cell.hijri.day);
              const hasEvents = cell.events.length > 0;
              return (
                <button
                  key={cell.gregorianDay}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${cell.gregorianDay} ${gregorianMonthLabel}, ${formatHijriDate(cell.hijri, language)}${cell.isJumuah ? ', Jumuah' : ''}${isAyyam ? ', Ayyamul Bidh' : ''}${hasEvents ? `, ${cell.events.map((e) => (isId ? e.titleId : e.titleEn)).join(', ')}` : ''}`}
                  onClick={() => setSelectedDay(cell.gregorianDay)}
                  className={cn(
                    'relative flex min-h-[54px] sm:min-h-[68px] flex-col items-start justify-between rounded-md border p-1.5 sm:p-2 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'border-accent bg-accent/12 ring-1 ring-accent'
                      : cell.isToday
                        ? 'border-gold bg-gold/10'
                        : cell.isJumuah
                          ? 'border-border bg-success/5 hover:border-accent'
                          : 'border-border bg-surface-low/50 hover:bg-surface-container',
                  )}
                >
                  <div className="flex w-full items-start justify-between gap-1">
                    <span
                      className={cn(
                        'font-mono text-sm sm:text-base font-bold mp-tabular leading-none',
                        cell.isToday
                          ? 'text-accent'
                          : cell.isJumuah
                            ? 'text-success'
                            : 'text-text',
                      )}
                    >
                      {cell.gregorianDay}
                    </span>
                    <span className="font-mono text-[10px] sm:text-[11px] font-semibold text-gold mp-tabular leading-none">
                      {cell.hijri.day}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {isAyyam && (
                      <span
                        title={isId ? 'Ayyamul Bidh' : 'Ayyamul Bidh (White Day)'}
                        className="h-1.5 w-1.5 rounded-pill bg-gold-decor"
                        aria-hidden="true"
                      />
                    )}
                    {hasEvents && (
                      <span
                        title={cell.events.map((e) => (isId ? e.titleId : e.titleEn)).join(', ')}
                        className="h-1.5 w-1.5 rounded-pill bg-accent"
                        aria-hidden="true"
                      />
                    )}
                    {cell.isJumuah && (
                      <span
                        title={isId ? "Hari Jum'at" : "Jumu'ah"}
                        className="h-1.5 w-1.5 rounded-pill bg-success"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-pill bg-success" aria-hidden="true" />
              {isId ? "Jum'at" : "Jumu'ah"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-pill bg-gold-decor" aria-hidden="true" />
              {isId ? 'Ayyamul Bidh (13–15)' : 'Ayyamul Bidh (13–15)'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-pill bg-accent" aria-hidden="true" />
              {isId ? 'Hari Besar / Puasa' : 'Islamic Event'}
            </span>
          </div>
        </Card>

        {/* Side Panel: Selected Day + Manual Offset + Upcoming */}
        <div className="space-y-5">
          {/* Selected Day Details */}
          {selectedCell && (
            <Card variant="surface" radius="xl" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-accent">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  {isId ? 'Tanggal Dipilih' : 'Selected Date'}
                </span>
              </div>
              <div>
                <p className="text-lg font-bold text-text">
                  {new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }).format(selectedCell.gregorianDate)}
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-gold">
                  {formatHijriDate(selectedCell.hijri, language)}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {selectedCell.isToday && (
                  <span className="rounded-pill bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">
                    {isId ? 'Hari Ini' : 'Today'}
                  </span>
                )}
                {selectedCell.isJumuah && (
                  <span className="rounded-pill bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
                    {isId ? "Hari Jum'at" : "Jumu'ah"}
                  </span>
                )}
                {isAyyamulBidhDay(selectedCell.hijri.month, selectedCell.hijri.day) && (
                  <span className="rounded-pill bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold">
                    Ayyamul Bidh
                  </span>
                )}
              </div>

              {selectedCell.events.length > 0 && (
                <ul className="space-y-2 border-t border-border pt-3">
                  {selectedCell.events.map((ev) => (
                    <li key={ev.id} className="space-y-0.5">
                      <p className="text-sm font-bold text-text">
                        {isId ? ev.titleId : ev.titleEn}
                      </p>
                      <p className="text-xs text-text-muted leading-relaxed">
                        {isId ? ev.descriptionId : ev.descriptionEn}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {/* Manual Crescent Offset (-2..+2) */}
          <Card variant="surface" radius="xl" className="p-5 space-y-3">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Koreksi Rukyatul Hilal' : 'Crescent Sighting Offset'}
              </p>
              <p className="mt-1 text-xs text-text-muted leading-relaxed">
                {isId
                  ? 'Sesuaikan -2 hingga +2 hari agar cocok dengan ketetapan lokal. Berlaku di seluruh aplikasi.'
                  : 'Adjust -2 to +2 days to match regional moon sighting across the entire app.'}
              </p>
            </div>
            <div
              role="group"
              aria-label={isId ? 'Offset hari Hijriah' : 'Hijri day offset'}
              className="grid grid-cols-5 gap-1.5"
            >
              {[-2, -1, 0, 1, 2].map((val) => {
                const active = offsetDays === val;
                const label = val > 0 ? `+${val}` : String(val);
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updatePreferences({ hijriOffsetDays: val })}
                    className={cn(
                      'min-h-[44px] md:min-h-[38px] rounded-md border font-mono text-sm font-bold mp-tabular transition-colors cursor-pointer',
                      active
                        ? 'border-accent bg-accent text-on-accent'
                        : 'border-border bg-surface-low text-text hover:bg-surface-container',
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Upcoming Events */}
          <Card variant="surface" radius="xl" className="overflow-hidden">
            <div className="border-b border-border bg-surface-low px-4 py-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Peristiwa Mendatang' : 'Upcoming Events'}
              </p>
            </div>
            <ul
              tabIndex={0}
              aria-label={isId ? 'Daftar peristiwa mendatang' : 'Upcoming Islamic events list'}
              className="divide-y divide-border max-h-[360px] overflow-y-auto"
            >
              {upcomingEvents.map((item) => (
                <li
                  key={`${item.event.id}-${item.hijriYear}`}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-text">
                      {isId ? item.event.titleId : item.event.titleEn}
                    </p>
                    <p className="text-xs text-text-muted">
                      {new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      }).format(item.gregorianDate)}
                      {' · '}
                      <span className="font-mono">
                        {item.event.hijriDay}{' '}
                        {(isId ? HIJRI_MONTHS_ID : HIJRI_MONTHS_EN)[item.event.hijriMonth - 1]}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-pill border border-border bg-surface-low px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent mp-tabular">
                    {item.daysRemaining === 0
                      ? isId
                        ? 'Hari ini'
                        : 'Today'
                      : isId
                        ? `${item.daysRemaining} hr`
                        : `${item.daysRemaining}d`}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default HijriCalendarPage;
