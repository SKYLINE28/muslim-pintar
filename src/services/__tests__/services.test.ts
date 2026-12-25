import { describe, expect, it, beforeEach } from 'vitest';
import { createDefaultPrayerConfig, useAppStore } from '../../store/appStore';
import { MAX_BACKUP_BYTES, validateBackupPayload } from '../storage/backupSchema';
import { parseMultiEditionSurahResponse } from '../api/quranApi';
import { buildQueryCellKey, parseOverpassResponse } from '../api/overpassApi';
import {
  assertOrWaitRateLimit,
  NOMINATIM_MIN_INTERVAL_MS,
  parseNominatimResponse,
  resetNominatimRateLimiter,
} from '../api/nominatimApi';
import {
  buildPrayerNotificationId,
  buildRollingSchedule,
  DEFAULT_MAX_PENDING,
} from '../notifications/notificationScheduler';

describe('backupSchema (zod validation)', () => {
  it('accepts a valid exported backup payload', () => {
    const raw = useAppStore.getState().exportBackupJson();
    const result = validateBackupPayload(raw);
    expect(result.valid).toBe(true);
    expect(result.payload?.app).toBe('muslim-pintar');
    expect(result.payload?.schemaVersion).toBe(1);
    expect(result.summary?.locationsCount).toBeGreaterThanOrEqual(1);
  });

  it('rejects malformed JSON', () => {
    const result = validateBackupPayload('{ not valid json');
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/json/i);
  });

  it('rejects invalid enum values', () => {
    const parsed = JSON.parse(useAppStore.getState().exportBackupJson());
    parsed.data.preferences.theme = 'neon-rainbow';
    const result = validateBackupPayload(JSON.stringify(parsed));
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/theme/i);
  });

  it('rejects prototype-pollution keys (__proto__)', () => {
    const base = useAppStore.getState().exportBackupJson();
    const injected = base.replace(
      /"schemaVersion"\s*:\s*1/,
      '"schemaVersion": 1, "__proto__": { "polluted": true }',
    );
    expect(injected).not.toBe(base);
    const result = validateBackupPayload(injected);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/__proto__/);
  });

  it('rejects backups larger than MAX_BACKUP_BYTES (5 MB)', () => {
    const oversized = JSON.stringify({ pad: 'a'.repeat(MAX_BACKUP_BYTES + 16) });
    const result = validateBackupPayload(oversized);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/5 MB/i);
  });
});

describe('quranApi parseMultiEditionSurahResponse', () => {
  const validFiveEditionPayload = {
    code: 200,
    status: 'OK',
    data: [
      {
        number: 112,
        edition: { identifier: 'quran-uthmani' },
        ayahs: [
          { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
          { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
        ],
      },
      {
        number: 112,
        edition: { identifier: 'quran-simple-clean' },
        ayahs: [
          { numberInSurah: 1, text: 'قل هو الله أحد' },
          { numberInSurah: 2, text: 'الله الصمد' },
        ],
      },
      {
        number: 112,
        edition: { identifier: 'en.transliteration' },
        ayahs: [
          { numberInSurah: 1, text: 'Qul huwallahu ahad' },
          { numberInSurah: 2, text: 'Allahus-samad' },
        ],
      },
      {
        number: 112,
        edition: { identifier: 'id.indonesian' },
        ayahs: [
          { numberInSurah: 1, text: 'Katakanlah, Dialah Allah Yang Maha Esa.' },
          { numberInSurah: 2, text: 'Allah tempat meminta segala sesuatu.' },
        ],
      },
      {
        number: 112,
        edition: { identifier: 'en.sahih' },
        ayahs: [
          { numberInSurah: 1, text: 'Say, "He is Allah, [who is] One,"' },
          { numberInSurah: 2, text: 'Allah, the Eternal Refuge.' },
        ],
      },
    ],
  };

  it('merges all 5 editions cleanly and preserves verbatim Arabic', () => {
    const ayahs = parseMultiEditionSurahResponse(validFiveEditionPayload, 112);
    expect(ayahs).toHaveLength(2);
    expect(ayahs[0]).toEqual({
      surahNumber: 112,
      ayahNumber: 1,
      textUthmani: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
      textSimple: 'قل هو الله أحد',
      transliteration: 'Qul huwallahu ahad',
      translationId: 'Katakanlah, Dialah Allah Yang Maha Esa.',
      translationEn: 'Say, "He is Allah, [who is] One,"',
    });
    expect(ayahs[1].ayahNumber).toBe(2);
  });

  it('throws on invalid payload shape or non-200 code', () => {
    expect(() => parseMultiEditionSurahResponse({ code: 500, status: 'ERROR', data: [] }, 112)).toThrow();
    expect(() => parseMultiEditionSurahResponse(null, 112)).toThrow();
  });

  it('throws when a required edition is missing', () => {
    const duplicated = {
      ...validFiveEditionPayload,
      data: [
        ...validFiveEditionPayload.data.slice(0, 4),
        {
          number: 112,
          edition: { identifier: 'id.indonesian' },
          ayahs: validFiveEditionPayload.data[3].ayahs,
        },
      ],
    };
    expect(() => parseMultiEditionSurahResponse(duplicated, 112)).toThrow(/en\.sahih/);
  });

  it('throws on surah number mismatch', () => {
    expect(() => parseMultiEditionSurahResponse(validFiveEditionPayload, 113)).toThrow(/mismatch/i);
  });
});

describe('overpassApi helpers', () => {
  it('builds deterministic rounded 2-decimal grid cell keys', () => {
    expect(buildQueryCellKey(-6.2088, 106.8456, 5)).toBe('lat=-6.21:lng=106.85:r=5');
    expect(buildQueryCellKey(-6.2088, 106.8456, 5.2)).toBe(buildQueryCellKey(-6.2089, 106.8457, 4.9));
    expect(buildQueryCellKey(-0.001, 0.001, 3)).toBe('lat=0.00:lng=0.00:r=3');
  });

  it('parses mosques and halal restaurants, ignores unrelated OSM elements, and sorts by distance', () => {
    const sample = {
      elements: [
        {
          type: 'way',
          id: 10,
          center: { lat: -6.1702, lon: 106.8314 },
          tags: {
            amenity: 'place_of_worship',
            religion: 'muslim',
            name: 'Masjid Istiqlal',
            'addr:street': 'Jl. Taman Wijaya Kusuma',
            'addr:city': 'Jakarta',
          },
        },
        {
          type: 'node',
          id: 20,
          lat: -6.208,
          lon: 106.845,
          tags: {
            amenity: 'restaurant',
            'diet:halal': 'only',
            name: 'Warung Halal Terdekat',
          },
        },
        {
          type: 'node',
          id: 30,
          lat: -6.209,
          lon: 106.846,
          tags: {
            amenity: 'bank',
            name: 'Bank Contoh',
          },
        },
        {
          type: 'node',
          id: 40,
          lat: -6.205,
          lon: 106.84,
          tags: {
            amenity: 'place_of_worship',
            religion: 'christian',
            name: 'Unrelated Place of Worship',
          },
        },
      ],
    };

    const parsed = parseOverpassResponse(sample, -6.2088, 106.8456);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].id).toBe('node:20');
    expect(parsed[0].category).toBe('halal_restaurant');
    expect(parsed[1].id).toBe('way:10');
    expect(parsed[1].category).toBe('mosque');
    expect(parsed[1].address).toBe('Jl. Taman Wijaya Kusuma, Jakarta');
    expect(parsed[0].distanceKm).toBeLessThan(parsed[1].distanceKm);
  });

  it('rejects malformed Overpass payloads', () => {
    expect(() => parseOverpassResponse({ nope: true }, 0, 0)).toThrow();
  });
});

describe('nominatimApi parser & rate limiter', () => {
  beforeEach(() => {
    resetNominatimRateLimiter();
  });

  it('parses valid Nominatim response into CityRecord[] with source nominatim', () => {
    const raw = [
      {
        place_id: 123456,
        lat: '-6.2088',
        lon: '106.8456',
        display_name: 'Jakarta, Indonesia',
        name: 'Jakarta',
        address: {
          city: 'Jakarta',
          state: 'DKI Jakarta',
          country: 'Indonesia',
          country_code: 'id',
        },
      },
    ];
    const records = parseNominatimResponse(raw);
    expect(records).toEqual([
      {
        id: 'nominatim-123456',
        name: 'Jakarta',
        displayName: 'Jakarta, Indonesia',
        countryCode: 'ID',
        countryName: 'Indonesia',
        admin1Name: 'DKI Jakarta',
        latitude: -6.2088,
        longitude: 106.8456,
        source: 'nominatim',
      },
    ]);
  });

  it('rejects invalid coordinates in Nominatim response', () => {
    expect(() =>
      parseNominatimResponse([
        {
          place_id: 99,
          lat: '999',
          lon: '106.8',
          display_name: 'Invalid',
        },
      ]),
    ).toThrow();
  });

  it('enforces >= 1100ms minimum interval in wait and throw modes', async () => {
    let clock = 10_000;
    const sleeps: number[] = [];

    const waitedFirst = await assertOrWaitRateLimit({
      nowMs: () => clock,
      sleepFn: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
    });
    expect(waitedFirst).toBe(0);

    // Advance only 300ms -> must wait 800ms
    clock += 300;
    const waitedSecond = await assertOrWaitRateLimit({
      nowMs: () => clock,
      sleepFn: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
    });
    expect(waitedSecond).toBe(NOMINATIM_MIN_INTERVAL_MS - 300);
    expect(sleeps).toEqual([NOMINATIM_MIN_INTERVAL_MS - 300]);

    // Immediate retry in throw mode must reject
    await expect(
      assertOrWaitRateLimit({
        nowMs: () => clock,
        mode: 'throw',
      }),
    ).rejects.toThrow(/rate limit/i);

    // After full cooldown, throw mode passes
    clock += NOMINATIM_MIN_INTERVAL_MS;
    await expect(
      assertOrWaitRateLimit({
        nowMs: () => clock,
        mode: 'throw',
      }),
    ).resolves.toBe(0);
  });
});

describe('notificationScheduler', () => {
  it('generates deterministic notification IDs across repeated calls', () => {
    const first = buildPrayerNotificationId('city-1642911', '2026-12-23', 'fajr', 'main');
    const second = buildPrayerNotificationId('city-1642911', '2026-12-23', 'fajr', 'main');
    const pre = buildPrayerNotificationId('city-1642911', '2026-12-23', 'fajr', 'pre');

    expect(first).toBe(second);
    expect(first).not.toBe(pre);
  });

  it('caps a 12-day rolling schedule strictly at <= 60 pending entries with unique deterministic IDs', () => {
    const location = {
      id: 'city-1642911',
      label: 'Jakarta',
      latitude: -6.2088,
      longitude: 106.8456,
      timezoneIana: 'Asia/Jakarta',
    };
    const config = createDefaultPrayerConfig(location.id, 'ID');
    // Enable pre-alerts on all prayers to maximize candidate count (> 120 raw alerts across 12 days)
    for (const key of Object.keys(config.perPrayerAlerts) as Array<keyof typeof config.perPrayerAlerts>) {
      config.perPrayerAlerts[key] = { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 10 };
    }

    const startDate = new Date('2026-12-23T00:00:00.000Z');
    const firstRun = buildRollingSchedule(location, config, startDate, 12, 100);
    const secondRun = buildRollingSchedule(location, config, startDate, 12, DEFAULT_MAX_PENDING);

    expect(firstRun.length).toBeLessThanOrEqual(DEFAULT_MAX_PENDING);
    expect(firstRun.length).toBe(DEFAULT_MAX_PENDING);
    expect(firstRun.map((item) => item.id)).toEqual(secondRun.map((item) => item.id));
    expect(firstRun.map((item) => item.deterministicKey)).toEqual(
      secondRun.map((item) => item.deterministicKey),
    );
    expect(new Set(firstRun.map((item) => item.deterministicKey)).size).toBe(firstRun.length);
  });
});
