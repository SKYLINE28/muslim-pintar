import { z } from 'zod';
import type { BackupValidationResult, PersistedBackupPayload } from '../../store/appStore';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MiB

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const calculationMethodSchema = z.enum([
  'kemenag',
  'jakim',
  'mwl',
  'egyptian',
  'karachi',
  'umm_al_qura',
  'isna',
  'singapore',
  'diyanet',
  'uoif',
  'gulf',
  'kuwait',
  'qatar',
  'tehran',
  'moonsighting',
  'custom',
]);

const prayerKeySchema = z.enum([
  'imsak',
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
]);

const perPrayerAlertConfigSchema = z
  .object({
    mode: z.enum(['off', 'silent', 'vibrate', 'tone', 'adhan']),
    soundId: z.string().min(1).max(120),
    preAlertMin: z.number().int().min(0).max(120),
  })
  .strict();

const prayerOffsetsSchema = z
  .object({
    imsak: z.number().int().min(-30).max(30),
    fajr: z.number().int().min(-30).max(30),
    sunrise: z.number().int().min(-30).max(30),
    dhuhr: z.number().int().min(-30).max(30),
    asr: z.number().int().min(-30).max(30),
    maghrib: z.number().int().min(-30).max(30),
    isha: z.number().int().min(-30).max(30),
  })
  .strict();

const userPreferencesSchema = z
  .object({
    language: z.enum(['id', 'en']),
    theme: z.enum(['light', 'dark', 'system']),
    highContrast: z.boolean(),
    onboardingCompleted: z.boolean(),
    activeLocationId: z.string().min(1).max(128),
    quranScript: z.enum(['uthmani', 'simple']),
    showTransliteration: z.boolean(),
    showTranslation: z.boolean(),
    arabicFontScale: z.number().finite().min(0.75).max(2.5),
    translationFontScale: z.number().finite().min(0.75).max(2.0),
    readerMode: z.enum(['list', 'mushaf']),
    selectedReciterId: z.string().min(1).max(128),
    hijriOffsetDays: z.number().int().min(-2).max(2),
    timeFormat: z.enum(['12h', '24h']),
    tasbihHaptics: z.boolean(),
    tasbihSound: z.boolean(),
    updatedAt: z.string().min(1).max(64),
  })
  .strict();

const savedLocationSchema = z
  .object({
    id: z.string().min(1).max(128),
    label: z.string().min(1).max(160),
    countryCode: z.string().length(2),
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
    elevationM: z.number().finite().min(-500).max(9000),
    timezoneIana: z.string().min(1).max(100),
    source: z.enum(['gps', 'offline_city', 'nominatim', 'manual']),
    isActive: z.boolean(),
    lastUpdatedAt: z.string().min(1).max(64),
  })
  .strict();

const prayerCalculationConfigSchema = z
  .object({
    id: z.string().min(1).max(160),
    locationId: z.string().min(1).max(128),
    methodId: calculationMethodSchema,
    customFajrAngle: z.number().finite().min(0).max(30).optional(),
    customIshaAngle: z.number().finite().min(0).max(30).optional(),
    customIshaIntervalMin: z.number().int().min(1).max(180).optional(),
    asrMadhhab: z.enum(['shafi', 'hanafi']),
    highLatitudeRule: z.enum(['middle_of_night', 'seventh_of_night', 'twilight_angle']),
    offsets: prayerOffsetsSchema,
    perPrayerAlerts: z
      .object({
        imsak: perPrayerAlertConfigSchema,
        fajr: perPrayerAlertConfigSchema,
        sunrise: perPrayerAlertConfigSchema,
        dhuhr: perPrayerAlertConfigSchema,
        asr: perPrayerAlertConfigSchema,
        maghrib: perPrayerAlertConfigSchema,
        isha: perPrayerAlertConfigSchema,
      })
      .strict(),
    updatedAt: z.string().min(1).max(64),
  })
  .strict()
  .superRefine((cfg, ctx) => {
    if (cfg.methodId === 'custom') {
      const hasFajr = cfg.customFajrAngle !== undefined;
      const hasIsha =
        cfg.customIshaAngle !== undefined || cfg.customIshaIntervalMin !== undefined;
      if (!hasFajr || !hasIsha) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Custom calculation method requires customFajrAngle and either customIshaAngle or customIshaIntervalMin.',
        });
      }
    }
  });

const bookmarkRecordSchema = z
  .object({
    id: z.string().min(1).max(160),
    entityType: z.enum(['ayah', 'dua', 'asma']),
    targetKey: z.string().min(1).max(128),
    folderLabel: z.string().min(1).max(80),
    note: z.string().max(1000).optional(),
    createdAt: z.string().min(1).max(64),
  })
  .strict();

const readingProgressSchema = z
  .object({
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
    updatedAt: z.string().min(1).max(64),
  })
  .strict();

const tasbihSessionSchema = z
  .object({
    id: z.string().min(1).max(128),
    presetKey: z.enum(['subhanallah', 'alhamdulillah', 'allahuakbar', 'custom']),
    label: z.string().min(1).max(120),
    currentCount: z.number().int().min(0).max(1_000_000),
    totalCount: z.number().int().min(0).max(10_000_000),
    targetCount: z.number().int().min(1).max(1_000_000).nullable(),
    completedCycles: z.number().int().min(0).max(1_000_000),
    startedAt: z.string().min(1).max(64),
    updatedAt: z.string().min(1).max(64),
  })
  .strict();

const ramadanFastLogSchema = z
  .object({
    id: z.string().min(1).max(64),
    hijriYear: z.number().int().min(1343).max(1600),
    ramadanDay: z.number().int().min(1).max(30),
    gregorianDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date format.'),
    status: z.enum(['none', 'fasted', 'excused', 'missed', 'qada_done']),
    note: z.string().max(500).optional(),
    updatedAt: z.string().min(1).max(64),
  })
  .strict();

export const backupPayloadSchema = z
  .object({
    schemaVersion: z.literal(1),
    app: z.literal('muslim-pintar'),
    exportedAt: z.string().min(1).max(64),
    data: z
      .object({
        preferences: userPreferencesSchema,
        locations: z.array(savedLocationSchema).min(1).max(200),
        prayerConfigs: z.record(z.string().min(1).max(128), prayerCalculationConfigSchema),
        bookmarks: z.array(bookmarkRecordSchema).max(10_000),
        readingProgress: readingProgressSchema,
        tasbihCurrent: tasbihSessionSchema,
        tasbihHistory: z.array(tasbihSessionSchema).max(1_000),
        ramadanFastLogs: z.record(z.string().min(1).max(32), ramadanFastLogSchema),
      })
      .strict(),
  })
  .strict();

// Re-export for consumers wanting to validate individual prayer keys
export { prayerKeySchema };

function findForbiddenKeyPath(value: unknown, path = '$'): string | null {
  if (value === null || typeof value !== 'object') return null;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = findForbiddenKeyPath(value[i], `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }

  const record = value as Record<string, unknown>;
  for (const key of Object.getOwnPropertyNames(record)) {
    if (FORBIDDEN_KEYS.has(key)) {
      return `${path}.${key}`;
    }
    const hit = findForbiddenKeyPath(record[key], `${path}.${key}`);
    if (hit) return hit;
  }
  return null;
}

function getUtf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length * 3;
}

export function validateBackupPayload(raw: string): BackupValidationResult {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { valid: false, error: 'Backup file is empty.' };
  }

  const byteSize = getUtf8ByteLength(raw);
  if (byteSize > MAX_BACKUP_BYTES) {
    const mb = (MAX_BACKUP_BYTES / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `Backup file exceeds maximum allowed size of ${mb} MB.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { valid: false, error: 'Invalid JSON syntax in backup file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }

  const forbiddenPath = findForbiddenKeyPath(parsed);
  if (forbiddenPath) {
    return {
      valid: false,
      error: `Backup rejected: disallowed property key detected at ${forbiddenPath}.`,
    };
  }

  const checked = backupPayloadSchema.safeParse(parsed);
  if (!checked.success) {
    const firstIssue = checked.error.issues[0];
    const issuePath = firstIssue?.path.length ? firstIssue.path.join('.') : 'root';
    const message = firstIssue?.message ?? 'Backup schema validation failed.';
    return {
      valid: false,
      error: `Invalid backup data at "${issuePath}": ${message}`,
    };
  }

  const payload = checked.data as PersistedBackupPayload;
  return {
    valid: true,
    payload,
    summary: {
      locationsCount: payload.data.locations.length,
      bookmarksCount: payload.data.bookmarks.length,
      tasbihHistoryCount: payload.data.tasbihHistory.length,
      ramadanLogsCount: Object.keys(payload.data.ramadanFastLogs).length,
      exportedAt: payload.exportedAt,
    },
  };
}
