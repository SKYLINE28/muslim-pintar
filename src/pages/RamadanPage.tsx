import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MoonStar,
  Printer,
  Sunrise,
  Sunset,
} from 'lucide-react';
import {
  calculateDaySchedule,
  formatCountdown,
  formatTimeInTimezone,
  generateImsakiyah,
} from '../engines/prayerEngine';
import { getRamadanStatus } from '../engines/hijriEngine';
import { useI18n } from '../i18n/useI18n';
import {
  useAppStore,
  type RamadanFastStatus,
} from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  cn,
} from '../components/ui';

type MobileTab = 'today' | 'imsakiyah' | 'log';

const STATUS_OPTIONS: readonly {
  value: RamadanFastStatus;
  labelId: string;
  labelEn: string;
  badgeClass: string;
}[] = [
  { value: 'none', labelId: 'Belum diisi', labelEn: 'Unlogged', badgeClass: 'bg-surface-container text-text-muted' },
  { value: 'fasted', labelId: 'Puasa', labelEn: 'Fasted', badgeClass: 'bg-success/15 text-success border border-success/40' },
  { value: 'excused', labelId: 'Udzur', labelEn: 'Excused', badgeClass: 'bg-warning/15 text-warning border border-warning/40' },
  { value: 'missed', labelId: 'Terlewat', labelEn: 'Missed', badgeClass: 'bg-danger/15 text-danger border border-danger/40' },
  { value: 'qada_done', labelId: 'Qadha', labelEn: 'Qada Done', badgeClass: 'bg-accent/15 text-accent border border-accent/40' },
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function RamadanPage() {
  const { language } = useI18n();
  const isId = language === 'id';

  const hijriOffsetDays = useAppStore((s) => s.preferences.hijriOffsetDays);
  const timeFormat = useAppStore((s) => s.preferences.timeFormat);
  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const prayerConfigs = useAppStore((s) => s.prayerConfigs);
  const getActivePrayerConfig = useAppStore((s) => s.getActivePrayerConfig);
  const ramadanFastLogs = useAppStore((s) => s.ramadanFastLogs);
  const setRamadanFastLog = useAppStore((s) => s.setRamadanFastLog);

  const [now, setNow] = useState(() => new Date());
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');
  const [editingNoteDay, setEditingNoteDay] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeLocation = useMemo(
    () =>
      locations.find((l) => l.id === activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [activeLocationId, locations],
  );

  const activeConfig = useMemo(() => {
    if (!activeLocation) return getActivePrayerConfig();
    return prayerConfigs[activeLocation.id] ?? getActivePrayerConfig();
  }, [activeLocation, getActivePrayerConfig, prayerConfigs]);

  const ramadanStatus = useMemo(
    () => getRamadanStatus(now, hijriOffsetDays),
    [hijriOffsetDays, now],
  );

  const todaySchedule = useMemo(
    () => calculateDaySchedule(activeLocation, activeConfig, now),
    [activeConfig, activeLocation, now],
  );

  const imsakiyahRows = useMemo(
    () =>
      generateImsakiyah(
        activeLocation,
        activeConfig,
        ramadanStatus.ramadanStartDate,
        30,
      ),
    [activeConfig, activeLocation, ramadanStatus.ramadanStartDate],
  );

  const countdowns = useMemo(() => {
    const nowMs = now.getTime();
    let nextImsak = todaySchedule.times.imsak;
    if (nowMs >= nextImsak.getTime()) {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
      nextImsak = calculateDaySchedule(activeLocation, activeConfig, tomorrow).times.imsak;
    }

    let nextIftar = todaySchedule.times.maghrib;
    if (nowMs >= nextIftar.getTime()) {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
      nextIftar = calculateDaySchedule(activeLocation, activeConfig, tomorrow).times.maghrib;
    }

    return {
      imsakTime: nextImsak,
      imsakRemainingMs: Math.max(0, nextImsak.getTime() - nowMs),
      iftarTime: nextIftar,
      iftarRemainingMs: Math.max(0, nextIftar.getTime() - nowMs),
    };
  }, [activeConfig, activeLocation, now, todaySchedule.times.imsak, todaySchedule.times.maghrib]);

  const targetYear = ramadanStatus.targetHijriYear;

  const summary = useMemo(() => {
    let fasted = 0;
    let qadaDone = 0;
    let missed = 0;
    let excused = 0;
    for (let day = 1; day <= 30; day += 1) {
      const rec = ramadanFastLogs[`${targetYear}-${day}`];
      if (!rec) continue;
      if (rec.status === 'fasted') fasted += 1;
      if (rec.status === 'qada_done') qadaDone += 1;
      if (rec.status === 'missed') missed += 1;
      if (rec.status === 'excused') excused += 1;
    }
    const completed = fasted + qadaDone;
    return {
      fasted,
      qadaDone,
      missed,
      excused,
      completed,
      qadaOwed: missed + excused,
      progressPct: Math.min(100, Math.round((completed / 30) * 100)),
    };
  }, [ramadanFastLogs, targetYear]);

  const formatShortDate = (date: Date) =>
    new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
    }).format(date);

  const openNoteEditor = (day: number, existingNote?: string) => {
    setEditingNoteDay(day);
    setNoteDraft(existingNote ?? '');
  };

  const commitNote = (day: number, gregorianDate: string, status: RamadanFastStatus) => {
    setRamadanFastLog(targetYear, day, gregorianDate, status, noteDraft.trim() || undefined);
    setEditingNoteDay(null);
    setNoteDraft('');
  };

  const tz = activeLocation?.timezoneIana ?? 'Asia/Jakarta';

  const countdownCards = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Card variant="surface" radius="xl" elevated className="p-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            <Sunrise className="h-4 w-4 text-accent" aria-hidden="true" />
            {isId ? 'Sahur / Imsak' : 'Suhoor / Imsak'}
          </span>
          <span className="font-mono text-sm font-bold text-accent mp-tabular">
            {formatTimeInTimezone(countdowns.imsakTime, tz, timeFormat)}
          </span>
        </div>
        <p className="font-mono text-3xl font-bold text-text mp-tabular">
          {formatCountdown(countdowns.imsakRemainingMs)}
        </p>
        <p className="text-xs text-text-muted">
          {isId
            ? `Subuh: ${formatTimeInTimezone(todaySchedule.times.fajr, tz, timeFormat)}`
            : `Fajr: ${formatTimeInTimezone(todaySchedule.times.fajr, tz, timeFormat)}`}
        </p>
      </Card>

      <Card variant="surface" radius="xl" elevated className="p-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            <Sunset className="h-4 w-4 text-gold" aria-hidden="true" />
            {isId ? 'Berbuka / Maghrib' : 'Iftar / Maghrib'}
          </span>
          <span className="font-mono text-sm font-bold text-gold mp-tabular">
            {formatTimeInTimezone(countdowns.iftarTime, tz, timeFormat)}
          </span>
        </div>
        <p className="font-mono text-3xl font-bold text-text mp-tabular">
          {formatCountdown(countdowns.iftarRemainingMs)}
        </p>
        <p className="text-xs text-text-muted">
          {isId
            ? `Isya: ${formatTimeInTimezone(todaySchedule.times.isha, tz, timeFormat)}`
            : `Isha: ${formatTimeInTimezone(todaySchedule.times.isha, tz, timeFormat)}`}
        </p>
      </Card>
    </div>
  );

  const summaryCard = (
    <Card variant="surface" radius="xl" className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            {isId ? `Progres Puasa ${targetYear} H` : `Fasting Progress ${targetYear} H`}
          </p>
          <p className="mt-0.5 text-2xl font-bold text-text mp-tabular">
            {summary.completed} <span className="text-sm font-medium text-text-muted">/ 30 {isId ? 'hari' : 'days'}</span>
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 font-mono text-xs font-bold mp-tabular',
            summary.qadaOwed > 0
              ? 'border border-warning bg-warning/15 text-warning'
              : 'border border-success bg-success/15 text-success',
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {isId ? `Qadha: ${summary.qadaOwed}` : `Qada Due: ${summary.qadaOwed}`}
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={isId ? `Progres puasa Ramadhan ${targetYear} H` : `Ramadan ${targetYear} H fasting progress`}
        aria-valuenow={summary.completed}
        aria-valuemin={0}
        aria-valuemax={30}
        className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-container"
      >
        <div
          className="h-full rounded-pill bg-accent transition-[width] duration-200"
          style={{ width: `${summary.progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="rounded-md bg-surface-low p-2">
          <p className="font-mono text-base font-bold text-success mp-tabular">{summary.fasted}</p>
          <p className="text-[11px] text-text-muted">{isId ? 'Puasa' : 'Fasted'}</p>
        </div>
        <div className="rounded-md bg-surface-low p-2">
          <p className="font-mono text-base font-bold text-warning mp-tabular">{summary.excused}</p>
          <p className="text-[11px] text-text-muted">{isId ? 'Udzur' : 'Excused'}</p>
        </div>
        <div className="rounded-md bg-surface-low p-2">
          <p className="font-mono text-base font-bold text-danger mp-tabular">{summary.missed}</p>
          <p className="text-[11px] text-text-muted">{isId ? 'Terlewat' : 'Missed'}</p>
        </div>
        <div className="rounded-md bg-surface-low p-2">
          <p className="font-mono text-base font-bold text-accent mp-tabular">{summary.qadaDone}</p>
          <p className="text-[11px] text-text-muted">{isId ? 'Qadha' : 'Qada'}</p>
        </div>
      </div>
    </Card>
  );

  const imsakiyahTable = (
    <Card variant="surface" radius="xl" className="overflow-hidden">
      <div className="border-b border-border bg-surface-low px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            {isId ? `Jadwal Imsakiyah 30 Hari (${targetYear} H)` : `30-Day Imsakiyah (${targetYear} H)`}
          </p>
          <p className="text-xs text-text-muted">{activeLocation.label} · {tz}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.print()}
          leftIcon={<Printer className="h-3.5 w-3.5" />}
          className="print:hidden"
        >
          {isId ? 'Cetak' : 'Print'}
        </Button>
      </div>
      <div
        role="region"
        tabIndex={0}
        aria-label={isId ? `Tabel jadwal imsakiyah ${targetYear} H` : `Imsakiyah schedule table ${targetYear} H`}
        className="overflow-x-auto max-h-[540px] print:max-h-none"
      >
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead className="sticky top-0 bg-surface-container text-text-muted font-mono uppercase text-[11px]">
            <tr>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Hari' : 'Day'}</th>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Tgl' : 'Date'}</th>
              <th className="px-3 py-2.5 font-semibold">Imsak</th>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Subuh' : 'Fajr'}</th>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Dzuhur' : 'Dhuhr'}</th>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Ashar' : 'Asr'}</th>
              <th className="px-3 py-2.5 font-semibold">Maghrib</th>
              <th className="px-3 py-2.5 font-semibold">{isId ? 'Isya' : 'Isha'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border mp-tabular font-mono">
            {imsakiyahRows.map((row) => {
              const isTodayRow = ramadanStatus.isRamadan && ramadanStatus.currentDay === row.day;
              return (
                <tr
                  key={row.day}
                  className={cn(
                    isTodayRow ? 'bg-accent/12 font-semibold' : 'hover:bg-surface-low/60',
                  )}
                >
                  <td className="px-3 py-2 text-accent font-bold">{row.day}</td>
                  <td className="px-3 py-2 font-sans text-text-muted whitespace-nowrap">
                    {formatShortDate(row.date)}
                  </td>
                  <td className="px-3 py-2 text-gold font-semibold">{formatTimeInTimezone(row.imsak, tz, timeFormat)}</td>
                  <td className="px-3 py-2 text-text">{formatTimeInTimezone(row.fajr, tz, timeFormat)}</td>
                  <td className="px-3 py-2 text-text-muted">{formatTimeInTimezone(row.dhuhr, tz, timeFormat)}</td>
                  <td className="px-3 py-2 text-text-muted">{formatTimeInTimezone(row.asr, tz, timeFormat)}</td>
                  <td className="px-3 py-2 text-accent font-semibold">{formatTimeInTimezone(row.maghrib, tz, timeFormat)}</td>
                  <td className="px-3 py-2 text-text-muted">{formatTimeInTimezone(row.isha, tz, timeFormat)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const fastingLogPanel = (
    <Card variant="surface" radius="xl" className="overflow-hidden">
      <div className="border-b border-border bg-surface-low px-4 py-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
          {isId ? 'Catatan Puasa Harian' : 'Daily Fasting Log'}
        </p>
        <p className="text-xs text-text-muted">
          {isId ? 'Tersimpan lokal di perangkat Anda.' : 'Saved locally on your device.'}
        </p>
      </div>
      <ul className="divide-y divide-border max-h-[540px] overflow-y-auto">
        {imsakiyahRows.map((row) => {
          const dateKey = toDateKey(row.date);
          const record = ramadanFastLogs[`${targetYear}-${row.day}`];
          const status: RamadanFastStatus = record?.status ?? 'none';
          const statusMeta = STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
          const isEditing = editingNoteDay === row.day;

          return (
            <li key={row.day} className="px-4 py-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text mp-tabular">
                    {isId ? `Ramadhan ${row.day}` : `Ramadan Day ${row.day}`}
                  </p>
                  <p className="text-xs text-text-muted">{formatShortDate(row.date)}</p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor={`ramadan-status-${row.day}`} className="sr-only">
                    {isId ? `Status puasa hari ${row.day}` : `Fasting status day ${row.day}`}
                  </label>
                  <select
                    id={`ramadan-status-${row.day}`}
                    value={status}
                    onChange={(e) =>
                      setRamadanFastLog(
                        targetYear,
                        row.day,
                        dateKey,
                        e.target.value as RamadanFastStatus,
                        record?.note,
                      )
                    }
                    className={cn(
                      'min-h-[36px] rounded-pill px-3 text-xs font-semibold cursor-pointer',
                      statusMeta.badgeClass,
                    )}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-surface text-text">
                        {isId ? opt.labelId : opt.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={isId ? 'Catatan opsional…' : 'Optional note…'}
                    className="h-9 flex-1 rounded-md border border-border-input bg-surface-low px-3 text-xs text-text placeholder:text-text-muted"
                  />
                  <Button size="sm" variant="primary" onClick={() => commitNote(row.day, dateKey, status)}>
                    {isId ? 'Simpan' : 'Save'}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-text-muted truncate">
                    {record?.note || (isId ? 'Tanpa catatan' : 'No note')}
                  </span>
                  <button
                    type="button"
                    onClick={() => openNoteEditor(row.day, record?.note)}
                    className="font-semibold text-accent hover:underline shrink-0 cursor-pointer"
                  >
                    {record?.note ? (isId ? 'Ubah' : 'Edit') : (isId ? '+ Catatan' : '+ Note')}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5 print:hidden">
        <Eyebrow>{isId ? 'Pendamping Ibadah' : 'Fasting Companion'}</Eyebrow>
        <h1 className="text-2xl sm:text-3xl font-bold text-text">
          {isId ? 'Ramadhan & Imsakiyah' : 'Ramadan & Imsakiyah'}
        </h1>
      </header>

      {/* Hero banner (.mp-night) */}
      <Card variant="night" radius="xl" className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface/60 px-3 py-1 font-mono text-xs font-semibold text-gold">
              <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
              {ramadanStatus.isRamadan
                ? isId
                  ? `Ramadhan ${ramadanStatus.currentHijriYear} H · Aktif`
                  : `Ramadan ${ramadanStatus.currentHijriYear} H · Active`
                : isId
                  ? `Menuju Ramadhan ${ramadanStatus.targetHijriYear} H`
                  : `Countdown to Ramadan ${ramadanStatus.targetHijriYear} H`}
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-text mp-tabular">
              {ramadanStatus.isRamadan
                ? isId
                  ? `Hari ke-${ramadanStatus.currentDay} Ramadhan`
                  : `Day ${ramadanStatus.currentDay} of Ramadan`
                : isId
                  ? `${ramadanStatus.daysUntilRamadan} Hari Lagi`
                  : `${ramadanStatus.daysUntilRamadan} Days Away`}
            </h2>
            <p className="text-sm text-text-muted">
              {isId
                ? `Perkiraan awal 1 Ramadhan: ${new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(ramadanStatus.ramadanStartDate)} · Lokasi: ${activeLocation.label}`
                : `Estimated 1 Ramadan: ${new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' }).format(ramadanStatus.ramadanStartDate)} · Location: ${activeLocation.label}`}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface/70 px-4 py-3 text-sm font-semibold text-text shrink-0">
            <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
            <span className="mp-tabular font-mono">{summary.completed}/30</span>
          </div>
        </div>
      </Card>

      {/* Mobile Tabs */}
      <div className="lg:hidden print:hidden">
        <FilterChips
          variant="segmented"
          ariaLabel={isId ? 'Bagian halaman Ramadhan' : 'Ramadan page sections'}
          options={[
            { value: 'today', label: isId ? 'Hari Ini' : 'Today' },
            { value: 'imsakiyah', label: 'Imsakiyah' },
            { value: 'log', label: isId ? 'Log Puasa' : 'Log' },
          ]}
          selected={[mobileTab]}
          onChange={(vals) => {
            if (vals[0]) setMobileTab(vals[0] as MobileTab);
          }}
          className="w-full justify-between"
        />
      </div>

      {/* Mobile Content */}
      <div className="lg:hidden space-y-5 print:hidden">
        {mobileTab === 'today' && (
          <>
            {countdownCards}
            {summaryCard}
          </>
        )}
        {mobileTab === 'imsakiyah' && imsakiyahTable}
        {mobileTab === 'log' && (
          <>
            {summaryCard}
            {fastingLogPanel}
          </>
        )}
      </div>

      {/* Desktop 2-Column Layout (also visible when printing Imsakiyah) */}
      <div className="hidden lg:grid lg:grid-cols-[1.25fr_0.75fr] lg:items-start lg:gap-6 print:block">
        <div className="space-y-6">
          <div className="print:hidden">{countdownCards}</div>
          {imsakiyahTable}
        </div>
        <div className="space-y-6 print:hidden">
          {summaryCard}
          {fastingLogPanel}
        </div>
      </div>
    </div>
  );
}

export default RamadanPage;
