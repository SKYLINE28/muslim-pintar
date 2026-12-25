import { Bell, BellOff, Clock, Vibrate, Volume2 } from 'lucide-react';
import { Card } from './Card';
import { Eyebrow } from './Eyebrow';
import { LocationChip, type LocationChipState } from './LocationChip';
import { cn } from './cn';

export type PrayerAlertMode = 'adhan' | 'beep' | 'vibrate' | 'silent';

export interface PrayerScheduleItem {
  id: 'imsak' | 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  label: string;
  time: string;
  status: 'passed' | 'next' | 'upcoming';
  alertMode: PrayerAlertMode;
  offsetMinutes?: number;
}

export interface PrayerTimeRowProps {
  item: PrayerScheduleItem;
  onToggleAlert?: (id: PrayerScheduleItem['id']) => void;
  alertActionLabel?: string;
}

const alertMeta: Record<PrayerAlertMode, { label: string; Icon: typeof Bell }> = {
  adhan: { label: 'Full Adhan', Icon: Volume2 },
  beep: { label: 'Tone alert', Icon: Bell },
  vibrate: { label: 'Vibrate only', Icon: Vibrate },
  silent: { label: 'Silent', Icon: BellOff },
};

export function PrayerTimeRow({ item, onToggleAlert, alertActionLabel }: PrayerTimeRowProps) {
  const { Icon, label: modeLabel } = alertMeta[item.alertMode];
  const isNext = item.status === 'next';
  const isPassed = item.status === 'passed';
  const offsetMinutes = item.offsetMinutes ?? 0;
  const hasOffset = offsetMinutes !== 0;

  return (
    <li
      aria-current={isNext ? 'time' : undefined}
      className={cn(
        'flex min-h-[52px] items-center justify-between gap-3 rounded-md px-3 py-2 transition-colors',
        isNext
          ? 'border-l-[3px] border-accent bg-surface-container text-text'
          : 'border-l-[3px] border-transparent hover:bg-surface-low/60',
        isPassed && 'text-text-muted',
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className={cn('text-sm md:text-base truncate', isNext ? 'font-bold text-text' : 'font-medium')}>
          {item.label}
        </span>
        {isNext && <span className="sr-only"> (Next prayer)</span>}
        {hasOffset && (
          <span
            className="rounded-pill border border-border bg-surface-low px-2 py-0.5 font-mono text-xs font-semibold text-text-muted mp-tabular"
            aria-label={`Adjusted ${offsetMinutes > 0 ? `+${offsetMinutes}` : offsetMinutes} minutes`}
          >
            {offsetMinutes > 0 ? `+${offsetMinutes}m` : `${offsetMinutes}m`}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            'font-mono text-sm md:text-base font-semibold mp-tabular',
            isNext ? 'text-accent' : isPassed ? 'text-text-muted' : 'text-text',
          )}
        >
          {item.time}
        </span>
        <button
          type="button"
          onClick={() => onToggleAlert?.(item.id)}
          aria-pressed={item.alertMode !== 'silent'}
          aria-label={alertActionLabel ?? `${item.label} notification: ${modeLabel}. Toggle alert`}
          className={cn(
            'inline-flex h-10 w-10 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 items-center justify-center rounded-pill',
            'transition-colors hover:bg-surface-low cursor-pointer',
            item.alertMode === 'adhan' && 'text-accent',
            item.alertMode === 'beep' && 'text-accent',
            item.alertMode === 'vibrate' && 'text-gold',
            item.alertMode === 'silent' && 'text-text-muted',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export interface PrayerCountdownHeroProps {
  eyebrow?: string;
  nextPrayerLabel: string;
  countdown: string;
  progressPercent?: number;
  hijriDate: string;
  gregorianDate: string;
  locationName: string;
  locationState?: LocationChipState;
  locationStateLabel?: string;
  onLocationClick?: () => void;
  schedule: PrayerScheduleItem[];
  onToggleAlert?: (id: PrayerScheduleItem['id']) => void;
  /** Optional DST / timezone mismatch notice text. */
  timezoneNotice?: string;
  className?: string;
}

export function PrayerCountdownHero({
  eyebrow = 'NEXT PRAYER',
  nextPrayerLabel,
  countdown,
  progressPercent = 64,
  hijriDate,
  gregorianDate,
  locationName,
  locationState = 'resolved',
  locationStateLabel,
  onLocationClick,
  schedule,
  onToggleAlert,
  timezoneNotice,
  className,
}: PrayerCountdownHeroProps) {
  const clampedProgress = Math.max(0, Math.min(100, progressPercent));

  return (
    <Card
      variant="night"
      radius="xl"
      className={cn('p-6 md:p-8', className)}
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left: Countdown Focal Area */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Eyebrow>{eyebrow}</Eyebrow>
            <LocationChip
              inverted
              locationName={locationName}
              state={locationState}
              stateLabel={locationStateLabel}
              onClick={onLocationClick}
            />
          </div>

          <div
            role="timer"
            aria-label={`${nextPrayerLabel}, ${countdown} remaining`}
            className="flex flex-col gap-1.5"
          >
            <p className="text-lg font-semibold text-gold">{nextPrayerLabel}</p>
            <p className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-text mp-tabular">
              {countdown}
            </p>
          </div>

          {/* Linear progress bar */}
          <div className="space-y-2">
            <div
              className="h-2 w-full overflow-hidden rounded-pill bg-border/40"
              role="progressbar"
              aria-valuenow={Math.round(clampedProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${Math.round(clampedProgress)}% elapsed toward ${nextPrayerLabel}`}
            >
              <div
                className="h-full rounded-pill bg-accent transition-all duration-300 motion-reduce:transition-none"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm text-text-muted">
              <span className="font-medium text-text">{hijriDate}</span>
              <span className="font-mono text-xs mp-tabular">{gregorianDate}</span>
            </div>
          </div>

          {timezoneNotice && (
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-pill border border-warning bg-warning/15 px-3 py-1.5 text-xs font-semibold text-warning"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{timezoneNotice}</span>
            </div>
          )}
        </div>

        {/* Right: 7-row schedule preview */}
        <div className="rounded-lg border border-border bg-surface/55 p-2 lg:col-span-6">
          <ul className="divide-y divide-border/50" aria-label="Daily prayer schedule">
            {schedule.map((item) => (
              <PrayerTimeRow
                key={item.id}
                item={item}
                onToggleAlert={onToggleAlert}
              />
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
