import {
  calculateDaySchedule,
  formatTimeInTimezone,
  PRAYER_ORDER,
  type PrayerKey,
  type PrayerLocationInput,
} from '../../engines/prayerEngine';
import type { PrayerCalculationConfig } from '../../store/appStore';
import type { NotificationSchedulePayload } from '../storage/types';

export const IOS_PENDING_NOTIFICATION_CAP = 64;
export const DEFAULT_ROLLING_DAYS = 12;
export const DEFAULT_MAX_PENDING = 60;
const WEB_NOTIFICATION_WINDOW_MS = 60_000;

export type NotificationKind = 'main' | 'pre';

export interface ScheduledPrayerNotification extends NotificationSchedulePayload {
  /** Deterministic string key used for idempotent tracking and deduplication. */
  deterministicKey: string;
  locationId: string;
  prayerKey: PrayerKey;
  kind: NotificationKind;
  mode: PrayerCalculationConfig['perPrayerAlerts'][PrayerKey]['mode'];
  fireAtMs: number;
}

const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: 'Imsak',
  fajr: 'Subuh / Fajr',
  sunrise: 'Syuruq / Sunrise',
  dhuhr: 'Dzuhur / Dhuhr',
  asr: 'Ashar / Asr',
  maghrib: 'Maghrib',
  isha: 'Isya / Isha',
};

function sanitizeIdSegment(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
}

function formatDateIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministic positive 31-bit integer hash (FNV-1a) for native notification APIs
 * (Capacitor / Android / iOS) that require numeric IDs.
 */
function hashToPositiveInt32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const positive = hash & 0x7fffffff;
  return positive === 0 ? 1 : positive;
}

/**
 * Generate a deterministic notification ID so rescheduling updates in place
 * instead of duplicating alerts.
 */
export function buildPrayerNotificationId(
  locationId: string,
  dateIso: string,
  prayerKey: PrayerKey,
  kind: NotificationKind,
): string {
  return `mp-notif:${sanitizeIdSegment(locationId)}:${dateIso}:${prayerKey}:${kind}`;
}

/**
 * Build a rolling prayer notification schedule strictly capped at `<= 60` pending entries
 * to stay safely below iOS's 64-pending local notification OS limit.
 */
export function buildRollingSchedule(
  location: PrayerLocationInput & { id?: string; label?: string },
  config: PrayerCalculationConfig,
  startDate: Date,
  days = DEFAULT_ROLLING_DAYS,
  maxPending = DEFAULT_MAX_PENDING,
): ScheduledPrayerNotification[] {
  const safeDays = Math.max(1, Math.min(30, Math.floor(days)));
  const safeMaxPending = Math.max(1, Math.min(DEFAULT_MAX_PENDING, Math.floor(maxPending)));
  const locationId = location.id ?? config.locationId;
  const locationLabel = location.label ?? locationId;
  const startMs = startDate.getTime();
  const items: ScheduledPrayerNotification[] = [];
  const seenKeys = new Set<string>();

  for (let offset = 0; offset < safeDays; offset += 1) {
    const dayDate = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth(),
        startDate.getUTCDate() + offset,
        12,
        0,
        0,
        0,
      ),
    );
    const dateIso = formatDateIsoUtc(dayDate);
    const schedule = calculateDaySchedule(location, config, dayDate);

    for (const prayerKey of PRAYER_ORDER) {
      const alertCfg = config.perPrayerAlerts[prayerKey];
      if (!alertCfg || alertCfg.mode === 'off') continue;

      const prayerTime = schedule.times[prayerKey];
      const formattedTime = formatTimeInTimezone(prayerTime, location.timezoneIana, '24h');
      const label = PRAYER_LABELS[prayerKey];

      if (alertCfg.preAlertMin > 0) {
        const preTime = new Date(prayerTime.getTime() - alertCfg.preAlertMin * 60_000);
        if (preTime.getTime() >= startMs) {
          const preKey = buildPrayerNotificationId(locationId, dateIso, prayerKey, 'pre');
          if (!seenKeys.has(preKey)) {
            seenKeys.add(preKey);
            items.push({
              id: hashToPositiveInt32(preKey),
              deterministicKey: preKey,
              locationId,
              prayerKey,
              kind: 'pre',
              mode: alertCfg.mode,
              soundId: alertCfg.soundId,
              channelId: `prayer-${alertCfg.mode}`,
              title: `${label} in ${alertCfg.preAlertMin} min`,
              body: `${locationLabel} • ${formattedTime}`,
              atIso: preTime.toISOString(),
              fireAtMs: preTime.getTime(),
              extra: {
                deterministicKey: preKey,
                locationId,
                prayerKey,
                kind: 'pre',
                mode: alertCfg.mode,
              },
            });
          }
        }
      }

      if (prayerTime.getTime() >= startMs) {
        const mainKey = buildPrayerNotificationId(locationId, dateIso, prayerKey, 'main');
        if (!seenKeys.has(mainKey)) {
          seenKeys.add(mainKey);
          items.push({
            id: hashToPositiveInt32(mainKey),
            deterministicKey: mainKey,
            locationId,
            prayerKey,
            kind: 'main',
            mode: alertCfg.mode,
            soundId: alertCfg.soundId,
            channelId: `prayer-${alertCfg.mode}`,
            title: label,
            body: `${locationLabel} • ${formattedTime}`,
            atIso: prayerTime.toISOString(),
            fireAtMs: prayerTime.getTime(),
            extra: {
              deterministicKey: mainKey,
              locationId,
              prayerKey,
              kind: 'main',
              mode: alertCfg.mode,
            },
          });
        }
      }
    }
  }

  return items
    .sort((a, b) => a.fireAtMs - b.fireAtMs)
    .slice(0, safeMaxPending);
}

/**
 * Idempotently fire any due browser Web Notifications whose trigger window overlaps `now`.
 * Skips silently when Notification API is unavailable or permission is not `'granted'`.
 */
export function checkAndFireWebNotification(
  location: PrayerLocationInput & { id?: string; label?: string },
  config: PrayerCalculationConfig,
  now: Date,
  firedKeys: Set<string>,
): string[] {
  if (
    typeof window === 'undefined' ||
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  ) {
    return [];
  }

  const nowMs = now.getTime();
  const windowStart = new Date(nowMs - WEB_NOTIFICATION_WINDOW_MS);
  const candidates = buildRollingSchedule(location, config, windowStart, 2, DEFAULT_MAX_PENDING);
  const triggeredKeys: string[] = [];

  for (const item of candidates) {
    if (firedKeys.has(item.deterministicKey)) continue;
    const delta = nowMs - item.fireAtMs;
    if (delta >= 0 && delta <= WEB_NOTIFICATION_WINDOW_MS) {
      new Notification(item.title, {
        body: item.body,
        tag: item.deterministicKey,
        silent: item.mode === 'silent' || item.mode === 'vibrate',
      });
      firedKeys.add(item.deterministicKey);
      triggeredKeys.push(item.deterministicKey);
    }
  }

  return triggeredKeys;
}
