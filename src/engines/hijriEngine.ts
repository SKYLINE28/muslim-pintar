import { HIJRI_EVENTS_SEED, type HijriEventSeed } from '../data/hijriEventsSeed';

export interface HijriDate {
  year: number;
  /** 1..12 */
  month: number;
  /** 1..30 */
  day: number;
}

export interface HijriMonthCell {
  gregorianDate: Date;
  gregorianDay: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isJumuah: boolean;
  isAyyamulBidh: boolean;
  hijri: HijriDate;
  events: HijriEventSeed[];
}

export interface UpcomingHijriEvent {
  event: HijriEventSeed;
  gregorianDate: Date;
  hijriYear: number;
  daysRemaining: number;
}

export interface RamadanStatus {
  isRamadan: boolean;
  currentHijriYear: number;
  currentDay?: number;
  daysUntilRamadan: number;
  targetHijriYear: number;
  ramadanStartDate: Date;
}

export const HIJRI_MONTHS_ID: readonly string[] = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  'Dzulqaidah',
  'Dzulhijjah',
] as const;

export const HIJRI_MONTHS_EN: readonly string[] = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
] as const;

function clampOffsetDays(offsetDays: number): number {
  if (!Number.isFinite(offsetDays)) return 0;
  return Math.max(-2, Math.min(2, Math.round(offsetDays)));
}

function shiftGregorianDays(date: Date, days: number): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    12,
    0,
    0,
    0,
  );
}

/**
 * Kuwaiti/tabular civil Islamic calendar fallback when Intl Umm al-Qura
 * calendar is unavailable in a runtime environment.
 */
function gregorianToHijriTabular(date: Date): HijriDate {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  const m = month < 3 ? month + 12 : month;
  const y = month < 3 ? year - 1 : year;
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524;

  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  let rem = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - rem) / 5316) * Math.floor((50 * rem) / 17719) +
    Math.floor(rem / 5670) * Math.floor((43 * rem) / 15238);
  rem =
    rem -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * rem) / 709);
  const hDay = rem - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;

  return {
    year: hYear,
    month: Math.max(1, Math.min(12, hMonth)),
    day: Math.max(1, Math.min(30, hDay)),
  };
}

let cachedUmmAlQuraFormatter: Intl.DateTimeFormat | null | undefined;

function getUmmAlQuraFormatter(): Intl.DateTimeFormat | null {
  if (cachedUmmAlQuraFormatter !== undefined) return cachedUmmAlQuraFormatter;
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const resolved = fmt.resolvedOptions().calendar;
    if (resolved && resolved.includes('islamic')) {
      cachedUmmAlQuraFormatter = fmt;
      return fmt;
    }
  } catch {
    // Fallback below
  }
  cachedUmmAlQuraFormatter = null;
  return null;
}

/**
 * Convert a Gregorian date to a Hijri date offline using Intl Umm al-Qura
 * with safe algorithmic tabular fallback. Applies crescent `offsetDays` (-2..+2).
 */
export function gregorianToHijri(date: Date, offsetDays = 0): HijriDate {
  const safeOffset = clampOffsetDays(offsetDays);
  const target = shiftGregorianDays(date, safeOffset);

  const fmt = getUmmAlQuraFormatter();
  if (fmt) {
    try {
      const parts = fmt.formatToParts(target);
      const dayVal = Number(parts.find((p) => p.type === 'day')?.value);
      const monthVal = Number(parts.find((p) => p.type === 'month')?.value);
      const yearRaw = parts.find((p) => p.type === 'year')?.value ?? '';
      const yearVal = Number(yearRaw.replace(/[^\d]/g, ''));

      if (
        Number.isFinite(dayVal) &&
        dayVal >= 1 &&
        dayVal <= 30 &&
        Number.isFinite(monthVal) &&
        monthVal >= 1 &&
        monthVal <= 12 &&
        Number.isFinite(yearVal) &&
        yearVal >= 1
      ) {
        return { year: yearVal, month: monthVal, day: dayVal };
      }
    } catch {
      // Fallback below
    }
  }

  return gregorianToHijriTabular(target);
}

/**
 * Compute the effective Hijri date accounting for Maghrib sunset rollover
 * (the Islamic day advances after Maghrib rather than midnight).
 */
export function getEffectiveHijriDate(
  now: Date,
  maghribTime: Date | null | undefined,
  offsetDays = 0,
): { hijri: HijriDate; isAfterMaghrib: boolean } {
  const isAfterMaghrib =
    maghribTime instanceof Date &&
    Number.isFinite(maghribTime.getTime()) &&
    now.getTime() >= maghribTime.getTime();

  const effectiveGregorian = isAfterMaghrib
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0, 0)
    : now;

  return {
    hijri: gregorianToHijri(effectiveGregorian, offsetDays),
    isAfterMaghrib,
  };
}

/** Format a Hijri date cleanly in Indonesian or English. */
export function formatHijriDate(hijri: HijriDate, lang: 'id' | 'en' = 'id'): string {
  const names = lang === 'en' ? HIJRI_MONTHS_EN : HIJRI_MONTHS_ID;
  const monthName = names[hijri.month - 1] ?? names[0];
  return `${hijri.day} ${monthName} ${hijri.year} H`;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getEventsForHijri(hijri: HijriDate): HijriEventSeed[] {
  return HIJRI_EVENTS_SEED.filter((ev) => {
    if (ev.hijriMonth !== hijri.month) return false;
    return hijri.day >= ev.hijriDay && hijri.day < ev.hijriDay + ev.durationDays;
  });
}

/**
 * Build a dual Gregorian/Hijri monthly calendar grid.
 * Returns the exact 28–31 days of the target Gregorian month (0-indexed `month`).
 */
export function getMonthGrid(
  year: number,
  month: number,
  offsetDays = 0,
  today: Date = new Date(),
): HijriMonthCell[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: HijriMonthCell[] = [];

  for (let d = 1; d <= daysInMonth; d += 1) {
    const greg = new Date(year, month, d, 12, 0, 0, 0);
    const hijri = gregorianToHijri(greg, offsetDays);
    cells.push({
      gregorianDate: greg,
      gregorianDay: d,
      isCurrentMonth: true,
      isToday: isSameCalendarDay(greg, today),
      isJumuah: greg.getDay() === 5,
      isAyyamulBidh: hijri.day === 13 || hijri.day === 14 || hijri.day === 15,
      hijri,
      events: getEventsForHijri(hijri),
    });
  }

  return cells;
}

/**
 * Scan forward up to 370 days to compute upcoming Islamic events sorted by days remaining.
 */
export function getUpcomingEvents(
  fromDate: Date = new Date(),
  offsetDays = 0,
  limit = 10,
): UpcomingHijriEvent[] {
  const base = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
    12,
    0,
    0,
    0,
  );
  const found: UpcomingHijriEvent[] = [];
  const seen = new Set<string>();

  for (let delta = 0; delta <= 370; delta += 1) {
    const candidate = shiftGregorianDays(base, delta);
    const hijri = gregorianToHijri(candidate, offsetDays);

    for (const ev of HIJRI_EVENTS_SEED) {
      if (ev.hijriMonth === hijri.month && ev.hijriDay === hijri.day) {
        const key = `${ev.id}-${hijri.year}`;
        if (!seen.has(key)) {
          seen.add(key);
          found.push({
            event: ev,
            gregorianDate: candidate,
            hijriYear: hijri.year,
            daysRemaining: delta,
          });
        }
      }
    }

    if (found.length >= limit) break;
  }

  return found.slice(0, limit);
}

/**
 * Determine whether `now` falls in Ramadan and calculate countdown & start date
 * for the current or upcoming Ramadan.
 */
export function getRamadanStatus(
  now: Date = new Date(),
  offsetDays = 0,
): RamadanStatus {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const current = gregorianToHijri(base, offsetDays);

  if (current.month === 9) {
    const startDate = shiftGregorianDays(base, -(current.day - 1));
    return {
      isRamadan: true,
      currentHijriYear: current.year,
      currentDay: current.day,
      daysUntilRamadan: 0,
      targetHijriYear: current.year,
      ramadanStartDate: startDate,
    };
  }

  for (let delta = 1; delta <= 370; delta += 1) {
    const candidate = shiftGregorianDays(base, delta);
    const h = gregorianToHijri(candidate, offsetDays);
    if (h.month === 9 && h.day === 1) {
      return {
        isRamadan: false,
        currentHijriYear: current.year,
        daysUntilRamadan: delta,
        targetHijriYear: h.year,
        ramadanStartDate: candidate,
      };
    }
  }

  return {
    isRamadan: false,
    currentHijriYear: current.year,
    daysUntilRamadan: 0,
    targetHijriYear: current.year + 1,
    ramadanStartDate: base,
  };
}
