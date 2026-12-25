import { describe, expect, it } from 'vitest';
import {
  CALCULATION_METHODS,
  DEFAULT_PRAYER_OFFSETS,
  calculateDaySchedule,
  calculateQibla,
  formatTimeInTimezone,
  generateImsakiyah,
  getNextPrayerInfo,
  type PrayerEngineConfig,
} from '../prayerEngine';
import {
  formatHijriDate,
  getEffectiveHijriDate,
  getMonthGrid,
  getRamadanStatus,
  getUpcomingEvents,
  gregorianToHijri,
} from '../hijriEngine';
import { matchesSearch, normalizeArabic, normalizeLatin } from '../arabicSearch';
import { CITIES_SEED } from '../../data/cities';
import { JUZ_INDEX_SEED, SURAHS_SEED, getDailyVerse, hasFullSurahAyahs } from '../../data/quranSeed';
import { ASMAUL_HUSNA_SEED } from '../../data/asmaulHusnaSeed';
import { DUA_CATEGORIES_SEED, DUAS_SEED } from '../../data/duasSeed';
import { HIJRI_EVENTS_SEED } from '../../data/hijriEventsSeed';

const JAKARTA = { latitude: -6.2088, longitude: 106.8456, timezoneIana: 'Asia/Jakarta' };
const BANDAR_LAMPUNG = { latitude: -5.3971, longitude: 105.2668, timezoneIana: 'Asia/Jakarta' };

function makeConfig(overrides: Partial<PrayerEngineConfig> = {}): PrayerEngineConfig {
  return {
    methodId: 'kemenag',
    asrMadhhab: 'shafi',
    highLatitudeRule: 'middle_of_night',
    offsets: { ...DEFAULT_PRAYER_OFFSETS },
    ...overrides,
  };
}

describe('prayerEngine', () => {
  it('exposes all 16 calculation methods', () => {
    expect(CALCULATION_METHODS.length).toBe(16);
    const ids = new Set(CALCULATION_METHODS.map((m) => m.id));
    expect(ids.has('kemenag')).toBe(true);
    expect(ids.has('jakim')).toBe(true);
    expect(ids.has('diyanet')).toBe(true);
    expect(ids.has('uoif')).toBe(true);
    expect(ids.has('custom')).toBe(true);
  });

  it('computes chronologically ordered Jakarta Kemenag RI prayer times', () => {
    const date = new Date(2026, 2, 15, 12, 0, 0);
    const schedule = calculateDaySchedule(JAKARTA, makeConfig(), date);
    const { imsak, fajr, sunrise, dhuhr, asr, maghrib, isha } = schedule.times;

    expect(imsak.getTime()).toBeLessThan(fajr.getTime());
    expect(fajr.getTime()).toBeLessThan(sunrise.getTime());
    expect(sunrise.getTime()).toBeLessThan(dhuhr.getTime());
    expect(dhuhr.getTime()).toBeLessThan(asr.getTime());
    expect(asr.getTime()).toBeLessThan(maghrib.getTime());
    expect(maghrib.getTime()).toBeLessThan(isha.getTime());

    // Default imsak is exactly 10 minutes before fajr
    expect((fajr.getTime() - imsak.getTime()) / 60_000).toBe(10);
  });

  it('computes Hanafi Asr later than Shafi Asr', () => {
    const date = new Date(2026, 5, 1, 12, 0, 0);
    const shafi = calculateDaySchedule(JAKARTA, makeConfig({ asrMadhhab: 'shafi' }), date);
    const hanafi = calculateDaySchedule(JAKARTA, makeConfig({ asrMadhhab: 'hanafi' }), date);
    expect(hanafi.times.asr.getTime()).toBeGreaterThan(shafi.times.asr.getTime());
  });

  it('shifts prayer times by exact manual minute offsets', () => {
    const date = new Date(2026, 4, 10, 12, 0, 0);
    const base = calculateDaySchedule(JAKARTA, makeConfig(), date);
    const shifted = calculateDaySchedule(
      JAKARTA,
      makeConfig({
        offsets: {
          imsak: -2,
          fajr: 5,
          sunrise: 0,
          dhuhr: -3,
          asr: 4,
          maghrib: 2,
          isha: -5,
        },
      }),
      date,
    );

    expect((shifted.times.fajr.getTime() - base.times.fajr.getTime()) / 60_000).toBe(5);
    expect((shifted.times.imsak.getTime() - base.times.imsak.getTime()) / 60_000).toBe(3); // fajr +5 + imsak -2
    expect((shifted.times.dhuhr.getTime() - base.times.dhuhr.getTime()) / 60_000).toBe(-3);
    expect((shifted.times.asr.getTime() - base.times.asr.getTime()) / 60_000).toBe(4);
    expect((shifted.times.maghrib.getTime() - base.times.maghrib.getTime()) / 60_000).toBe(2);
    expect((shifted.times.isha.getTime() - base.times.isha.getTime()) / 60_000).toBe(-5);
  });

  it('supports custom fajr/isha angles and interval mode', () => {
    const date = new Date(2026, 3, 20, 12, 0, 0);
    const customAngle = calculateDaySchedule(
      JAKARTA,
      makeConfig({ methodId: 'custom', customFajrAngle: 16, customIshaAngle: 15 }),
      date,
    );
    const customInterval = calculateDaySchedule(
      JAKARTA,
      makeConfig({ methodId: 'custom', customFajrAngle: 18, customIshaIntervalMin: 90 }),
      date,
    );

    expect(customAngle.times.fajr.getTime()).toBeLessThan(customAngle.times.dhuhr.getTime());
    expect((customInterval.times.isha.getTime() - customInterval.times.maghrib.getTime()) / 60_000).toBe(90);
  });

  it('calculates accurate Qibla bearing and distance for Jakarta and Bandar Lampung', () => {
    const jkt = calculateQibla(JAKARTA.latitude, JAKARTA.longitude);
    expect(jkt.bearingDegrees).toBeGreaterThanOrEqual(294);
    expect(jkt.bearingDegrees).toBeLessThanOrEqual(296);
    expect(jkt.distanceKm).toBeGreaterThanOrEqual(7750);
    expect(jkt.distanceKm).toBeLessThanOrEqual(8050);

    const bdl = calculateQibla(BANDAR_LAMPUNG.latitude, BANDAR_LAMPUNG.longitude);
    expect(bdl.bearingDegrees).toBeGreaterThanOrEqual(294);
    expect(bdl.bearingDegrees).toBeLessThanOrEqual(296);
  });

  it('generates a 30-day chronologically ordered Imsakiyah table', () => {
    const rows = generateImsakiyah(JAKARTA, makeConfig(), new Date(2026, 1, 18), 30);
    expect(rows).toHaveLength(30);
    expect(rows[0].day).toBe(1);
    expect(rows[29].day).toBe(30);
    for (const row of rows) {
      expect(row.imsak.getTime()).toBeLessThan(row.fajr.getTime());
      expect(row.fajr.getTime()).toBeLessThan(row.maghrib.getTime());
      expect(row.maghrib.getTime()).toBeLessThan(row.isha.getTime());
    }
  });

  it('wraps next prayer info to tomorrow Fajr after Isha and formats time', () => {
    const date = new Date(2026, 2, 15, 12, 0, 0);
    const schedule = calculateDaySchedule(JAKARTA, makeConfig(), date);
    const afterIsha = new Date(schedule.times.isha.getTime() + 5 * 60_000);
    const next = getNextPrayerInfo(schedule, afterIsha);
    expect(next.nextPrayer).toBe('fajr');
    expect(next.isTomorrow).toBe(true);
    expect(next.remainingMs).toBeGreaterThan(0);

    const fmt24 = formatTimeInTimezone(schedule.times.dhuhr, 'Asia/Jakarta', '24h');
    const fmt12 = formatTimeInTimezone(schedule.times.dhuhr, 'Asia/Jakarta', '12h');
    expect(fmt24).toMatch(/^\d{2}:\d{2}$/);
    expect(fmt12).toMatch(/AM|PM/i);
  });
});

describe('hijriEngine', () => {
  it('converts Gregorian dates to valid Hijri dates and formats them', () => {
    const h = gregorianToHijri(new Date(2026, 2, 15, 12, 0, 0), 0);
    expect(h.year).toBeGreaterThan(1440);
    expect(h.month).toBeGreaterThanOrEqual(1);
    expect(h.month).toBeLessThanOrEqual(12);
    expect(h.day).toBeGreaterThanOrEqual(1);
    expect(h.day).toBeLessThanOrEqual(30);

    expect(formatHijriDate(h, 'id')).toContain('H');
    expect(formatHijriDate(h, 'en')).toContain('H');
  });

  it('shifts Hijri date cleanly with crescent offset -2..+2', () => {
    const date = new Date(2026, 2, 10, 12, 0, 0);
    const base = gregorianToHijri(date, 0);
    const plusOne = gregorianToHijri(date, 1);
    const minusOne = gregorianToHijri(date, -1);

    expect(plusOne.day).not.toBe(base.day);
    expect(minusOne.day).not.toBe(base.day);
  });

  it('advances effective Hijri date by 1 day after Maghrib sunset', () => {
    const date = new Date(2026, 2, 10, 12, 0, 0);
    const maghrib = new Date(2026, 2, 10, 18, 5, 0);
    const before = getEffectiveHijriDate(new Date(2026, 2, 10, 17, 50, 0), maghrib, 0);
    const after = getEffectiveHijriDate(new Date(2026, 2, 10, 18, 10, 0), maghrib, 0);
    const tomorrow = gregorianToHijri(new Date(2026, 2, 11, 12, 0, 0), 0);

    expect(before.isAfterMaghrib).toBe(false);
    expect(after.isAfterMaghrib).toBe(true);
    expect(after.hijri).toEqual(tomorrow);
    expect(before.hijri).toEqual(gregorianToHijri(date, 0));
  });

  it('builds a month grid with 28-31 days and valid upcoming/ramadan helpers', () => {
    const feb2026 = getMonthGrid(2026, 1, 0);
    expect(feb2026).toHaveLength(28);
    const mar2026 = getMonthGrid(2026, 2, 0);
    expect(mar2026).toHaveLength(31);

    const upcoming = getUpcomingEvents(new Date(2026, 0, 1), 0, 5);
    expect(upcoming.length).toBeGreaterThan(0);

    const ramadan = getRamadanStatus(new Date(2026, 0, 1), 0);
    expect(ramadan.targetHijriYear).toBeGreaterThan(1440);
  });
});

describe('arabicSearch', () => {
  it('strips Arabic harakat and tatweel', () => {
    expect(normalizeArabic('بِسْمِ')).toBe('بسم');
    expect(matchesSearch('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'بسم')).toBe(true);
    expect(matchesSearch('الـرَّحْـمٰنِ', 'الرحمن')).toBe(true);
  });

  it('normalizes Alef, Teh Marbuta, and Alef Maksura variants', () => {
    expect(normalizeArabic('الإخلاص')).toBe('الاخلاص');
    expect(matchesSearch('سورة الإخلاص', 'الاخلاص')).toBe(true);
    expect(matchesSearch('الفاتحة', 'الفاتحه')).toBe(true);
    expect(matchesSearch('الضحى', 'الضحي')).toBe(true);
  });

  it('folds Latin diacritics case-insensitively', () => {
    expect(normalizeLatin('Ṣirāṭ al-Mustaqīm')).toBe('sirat al mustaqim');
    expect(matchesSearch('Ṣirāṭ al-Mustaqīm', 'sirat')).toBe(true);
  });
});

describe('offline seed data integrity', () => {
  it('contains complete reference metadata counts', () => {
    expect(CITIES_SEED.length).toBeGreaterThanOrEqual(45);
    expect(SURAHS_SEED).toHaveLength(114);
    expect(JUZ_INDEX_SEED).toHaveLength(30);
    expect(ASMAUL_HUSNA_SEED).toHaveLength(99);
    expect(DUA_CATEGORIES_SEED).toHaveLength(6);
    expect(DUAS_SEED.length).toBeGreaterThanOrEqual(20);
    expect(HIJRI_EVENTS_SEED.length).toBeGreaterThanOrEqual(14);
    expect(hasFullSurahAyahs(1)).toBe(true);
    expect(hasFullSurahAyahs(112)).toBe(true);
    expect(hasFullSurahAyahs(113)).toBe(true);
    expect(hasFullSurahAyahs(114)).toBe(true);
    expect(hasFullSurahAyahs(18)).toBe(false);
    expect(getDailyVerse(new Date(2026, 2, 15)).textUthmani.length).toBeGreaterThan(0);
  });
});
