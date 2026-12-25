import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';

export type CalculationMethodId =
  | 'kemenag'
  | 'jakim'
  | 'mwl'
  | 'egyptian'
  | 'karachi'
  | 'umm_al_qura'
  | 'isna'
  | 'singapore'
  | 'diyanet'
  | 'uoif'
  | 'gulf'
  | 'kuwait'
  | 'qatar'
  | 'tehran'
  | 'moonsighting'
  | 'custom';

export type AsrMadhhab = 'shafi' | 'hanafi';
export type HighLatitudeRuleId =
  | 'middle_of_night'
  | 'seventh_of_night'
  | 'twilight_angle';

export type PrayerKey =
  | 'imsak'
  | 'fajr'
  | 'sunrise'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'isha';

export interface PrayerOffsets {
  imsak: number;
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerLocationInput {
  latitude: number;
  longitude: number;
  timezoneIana: string;
}

export interface PrayerEngineConfig {
  methodId: CalculationMethodId;
  asrMadhhab: AsrMadhhab;
  highLatitudeRule: HighLatitudeRuleId;
  customFajrAngle?: number;
  customIshaAngle?: number;
  customIshaIntervalMin?: number;
  offsets: PrayerOffsets;
}

export interface CalculationMethodMeta {
  id: CalculationMethodId;
  nameId: string;
  nameEn: string;
  region: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaIntervalMin?: number;
  defaultIhtiyatMin?: number;
}

export interface DayPrayerSchedule {
  date: Date;
  timezoneIana: string;
  methodId: CalculationMethodId;
  times: Record<PrayerKey, Date>;
}

export interface NextPrayerInfo {
  currentPrayer: PrayerKey;
  nextPrayer: PrayerKey;
  nextTime: Date;
  previousTime: Date;
  remainingMs: number;
  progressPercent: number;
  isTomorrow: boolean;
}

export interface ImsakiyahRow {
  day: number;
  date: Date;
  imsak: Date;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export interface QiblaResult {
  /** True-north bearing to Ka'bah in degrees [0, 360). */
  bearingDegrees: number;
  /** Great-circle Haversine distance to Ka'bah in kilometers. */
  distanceKm: number;
  /** Cardinal direction code (e.g. 'WNW', 'NE'). */
  cardinal: string;
}

export const KAABA_COORDS = {
  latitude: 21.4225,
  longitude: 39.8262,
} as const;

export const DEFAULT_PRAYER_OFFSETS: PrayerOffsets = {
  imsak: 0,
  fajr: 0,
  sunrise: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

export const PRAYER_ORDER: readonly PrayerKey[] = [
  'imsak',
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
] as const;

/** All 16 supported astronomical calculation presets. */
export const CALCULATION_METHODS: readonly CalculationMethodMeta[] = [
  {
    id: 'kemenag',
    nameId: 'Kemenag RI (SIHAT)',
    nameEn: 'Kemenag RI (Indonesia)',
    region: 'ID',
    fajrAngle: 20,
    ishaAngle: 18,
    defaultIhtiyatMin: 2,
  },
  {
    id: 'jakim',
    nameId: 'JAKIM (Malaysia)',
    nameEn: 'JAKIM (Malaysia)',
    region: 'MY',
    fajrAngle: 20,
    ishaAngle: 18,
  },
  {
    id: 'mwl',
    nameId: 'Muslim World League (MWL)',
    nameEn: 'Muslim World League (MWL)',
    region: 'Global',
    fajrAngle: 18,
    ishaAngle: 17,
  },
  {
    id: 'egyptian',
    nameId: 'Mesir (Egyptian General Authority)',
    nameEn: 'Egyptian General Authority',
    region: 'EG',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  {
    id: 'karachi',
    nameId: 'Karachi (Univ. of Islamic Sciences)',
    nameEn: 'Univ. of Islamic Sciences, Karachi',
    region: 'PK',
    fajrAngle: 18,
    ishaAngle: 18,
  },
  {
    id: 'umm_al_qura',
    nameId: 'Umm al-Qura (Makkah)',
    nameEn: 'Umm al-Qura (Makkah)',
    region: 'SA',
    fajrAngle: 18.5,
    ishaIntervalMin: 90,
  },
  {
    id: 'isna',
    nameId: 'ISNA (Amerika Utara)',
    nameEn: 'ISNA (North America)',
    region: 'US/CA',
    fajrAngle: 15,
    ishaAngle: 15,
  },
  {
    id: 'singapore',
    nameId: 'MUIS (Singapura)',
    nameEn: 'MUIS (Singapore)',
    region: 'SG',
    fajrAngle: 20,
    ishaAngle: 18,
  },
  {
    id: 'diyanet',
    nameId: 'Diyanet (Turki)',
    nameEn: 'Diyanet (Turkey)',
    region: 'TR',
    fajrAngle: 18,
    ishaAngle: 17,
  },
  {
    id: 'uoif',
    nameId: 'UOIF (Prancis)',
    nameEn: 'UOIF (France)',
    region: 'FR',
    fajrAngle: 12,
    ishaAngle: 12,
  },
  {
    id: 'gulf',
    nameId: 'Teluk / Dubai (Gulf Region)',
    nameEn: 'Gulf / Dubai Region',
    region: 'AE',
    fajrAngle: 18.2,
    ishaAngle: 18.2,
  },
  {
    id: 'kuwait',
    nameId: 'Kuwait',
    nameEn: 'Kuwait',
    region: 'KW',
    fajrAngle: 18,
    ishaAngle: 17.5,
  },
  {
    id: 'qatar',
    nameId: 'Qatar',
    nameEn: 'Qatar',
    region: 'QA',
    fajrAngle: 18,
    ishaIntervalMin: 90,
  },
  {
    id: 'tehran',
    nameId: 'Tehran (Institute of Geophysics)',
    nameEn: 'Tehran (Institute of Geophysics)',
    region: 'IR',
    fajrAngle: 17.7,
    ishaAngle: 14,
  },
  {
    id: 'moonsighting',
    nameId: 'Moonsighting Committee',
    nameEn: 'Moonsighting Committee',
    region: 'Global',
    fajrAngle: 18,
    ishaAngle: 18,
  },
  {
    id: 'custom',
    nameId: 'Sudut Kustom',
    nameEn: 'Custom Angles',
    region: 'Custom',
    fajrAngle: 18,
    ishaAngle: 17,
  },
] as const;

function clampOffset(minutes: number): number {
  if (!Number.isFinite(minutes)) return 0;
  return Math.max(-30, Math.min(30, Math.round(minutes)));
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function buildAdhanParams(config: PrayerEngineConfig): CalculationParameters {
  let params: CalculationParameters;

  switch (config.methodId) {
    case 'kemenag': {
      params = new CalculationParameters('Other', 20, 18);
      // Kemenag RI ihtiyat (+2 min safety margin on obligatory prayers)
      params.methodAdjustments = {
        fajr: 2,
        sunrise: 0,
        dhuhr: 2,
        asr: 2,
        maghrib: 2,
        isha: 2,
      };
      break;
    }
    case 'jakim':
      params = new CalculationParameters('Other', 20, 18);
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'diyanet':
      params = CalculationMethod.Turkey();
      break;
    case 'uoif':
      params = new CalculationParameters('Other', 12, 12);
      break;
    case 'gulf':
      params = CalculationMethod.Dubai();
      break;
    case 'kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'moonsighting':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'custom': {
      const fajrAngle =
        typeof config.customFajrAngle === 'number' && Number.isFinite(config.customFajrAngle)
          ? Math.max(0, Math.min(30, config.customFajrAngle))
          : 18;
      const hasInterval =
        typeof config.customIshaIntervalMin === 'number' &&
        Number.isFinite(config.customIshaIntervalMin) &&
        config.customIshaIntervalMin > 0;
      const ishaAngle =
        typeof config.customIshaAngle === 'number' && Number.isFinite(config.customIshaAngle)
          ? Math.max(0, Math.min(30, config.customIshaAngle))
          : 17;
      params = new CalculationParameters(
        'Other',
        fajrAngle,
        hasInterval ? 0 : ishaAngle,
        hasInterval ? Math.max(1, Math.min(180, Math.round(config.customIshaIntervalMin!))) : 0,
      );
      break;
    }
  }

  params.madhab = config.asrMadhhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  switch (config.highLatitudeRule) {
    case 'seventh_of_night':
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
      break;
    case 'twilight_angle':
      params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
      break;
    case 'middle_of_night':
    default:
      params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
      break;
  }

  const offsets = config.offsets ?? DEFAULT_PRAYER_OFFSETS;
  params.adjustments = {
    fajr: clampOffset(offsets.fajr),
    sunrise: clampOffset(offsets.sunrise),
    dhuhr: clampOffset(offsets.dhuhr),
    asr: clampOffset(offsets.asr),
    maghrib: clampOffset(offsets.maghrib),
    isha: clampOffset(offsets.isha),
  };

  return params;
}

/**
 * Calculate all 7 daily prayer times (imsak, fajr, sunrise, dhuhr, asr, maghrib, isha).
 * `imsak` is defined as 10 minutes before adjusted Fajr plus `offsets.imsak`.
 */
export function calculateDaySchedule(
  location: PrayerLocationInput,
  config: PrayerEngineConfig,
  date: Date = new Date(),
): DayPrayerSchedule {
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildAdhanParams(config);
  const pt = new PrayerTimes(coords, date, params);
  const imsakOffset = clampOffset(config.offsets?.imsak ?? 0);

  return {
    date: new Date(date.getTime()),
    timezoneIana: location.timezoneIana,
    methodId: config.methodId,
    times: {
      imsak: addMinutes(pt.fajr, -10 + imsakOffset),
      fajr: pt.fajr,
      sunrise: pt.sunrise,
      dhuhr: pt.dhuhr,
      asr: pt.asr,
      maghrib: pt.maghrib,
      isha: pt.isha,
    },
  };
}

/**
 * Determine the current & next prayer relative to `now`, plus remaining ms and progress percentage.
 * When `now` is after Isha, wraps cleanly to tomorrow's Fajr.
 */
export function getNextPrayerInfo(
  schedule: DayPrayerSchedule,
  now: Date = new Date(),
): NextPrayerInfo {
  const nowMs = now.getTime();
  const sequence: readonly PrayerKey[] = [
    'fajr',
    'sunrise',
    'dhuhr',
    'asr',
    'maghrib',
    'isha',
  ];

  // Before Fajr (including between midnight and Imsak)
  const fajrMs = schedule.times.fajr.getTime();
  if (nowMs < fajrMs) {
    const prevIsha = addMinutes(schedule.times.isha, -24 * 60);
    const total = Math.max(1, fajrMs - prevIsha.getTime());
    const elapsed = Math.max(0, nowMs - prevIsha.getTime());
    return {
      currentPrayer: 'isha',
      nextPrayer: 'fajr',
      nextTime: schedule.times.fajr,
      previousTime: prevIsha,
      remainingMs: Math.max(0, fajrMs - nowMs),
      progressPercent: Math.min(100, Math.max(0, (elapsed / total) * 100)),
      isTomorrow: false,
    };
  }

  for (let i = 0; i < sequence.length - 1; i += 1) {
    const currentKey = sequence[i];
    const nextKey = sequence[i + 1];
    const currentMs = schedule.times[currentKey].getTime();
    const nextMs = schedule.times[nextKey].getTime();
    if (nowMs >= currentMs && nowMs < nextMs) {
      const total = Math.max(1, nextMs - currentMs);
      const elapsed = Math.max(0, nowMs - currentMs);
      return {
        currentPrayer: currentKey,
        nextPrayer: nextKey,
        nextTime: schedule.times[nextKey],
        previousTime: schedule.times[currentKey],
        remainingMs: Math.max(0, nextMs - nowMs),
        progressPercent: Math.min(100, Math.max(0, (elapsed / total) * 100)),
        isTomorrow: false,
      };
    }
  }

  // After Isha -> wrap to next day's Fajr
  const tomorrowFajr = addMinutes(schedule.times.fajr, 24 * 60);
  const ishaMs = schedule.times.isha.getTime();
  const total = Math.max(1, tomorrowFajr.getTime() - ishaMs);
  const elapsed = Math.max(0, nowMs - ishaMs);

  return {
    currentPrayer: 'isha',
    nextPrayer: 'fajr',
    nextTime: tomorrowFajr,
    previousTime: schedule.times.isha,
    remainingMs: Math.max(0, tomorrowFajr.getTime() - nowMs),
    progressPercent: Math.min(100, Math.max(0, (elapsed / total) * 100)),
    isTomorrow: true,
  };
}

/**
 * Generate a multi-day Imsakiyah timetable (default 30 days).
 */
export function generateImsakiyah(
  location: PrayerLocationInput,
  config: PrayerEngineConfig,
  startDate: Date,
  days = 30,
): ImsakiyahRow[] {
  const safeDays = Math.max(1, Math.min(366, Math.floor(days)));
  const rows: ImsakiyahRow[] = [];

  for (let i = 0; i < safeDays; i += 1) {
    const dayDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i,
      12,
      0,
      0,
      0,
    );
    const schedule = calculateDaySchedule(location, config, dayDate);
    rows.push({
      day: i + 1,
      date: dayDate,
      imsak: schedule.times.imsak,
      fajr: schedule.times.fajr,
      sunrise: schedule.times.sunrise,
      dhuhr: schedule.times.dhuhr,
      asr: schedule.times.asr,
      maghrib: schedule.times.maghrib,
      isha: schedule.times.isha,
    });
  }

  return rows;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Compute Haversine great-circle distance between two coordinates in km. */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371.0;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const CARDINALS = [
  'N', 'NNE', 'NE', 'ENE',
  'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW',
  'W', 'WNW', 'NW', 'NNW',
] as const;

function bearingToCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return CARDINALS[index];
}

/**
 * Calculate Qibla bearing (using `adhan`'s `Qibla`) and Haversine distance to Ka'bah.
 */
export function calculateQibla(lat: number, lng: number): QiblaResult {
  const bearingRaw = Qibla(new Coordinates(lat, lng));
  const bearingDegrees = ((bearingRaw % 360) + 360) % 360;
  const distanceKm = haversineDistanceKm(
    lat,
    lng,
    KAABA_COORDS.latitude,
    KAABA_COORDS.longitude,
  );
  return {
    bearingDegrees,
    distanceKm,
    cardinal: bearingToCardinal(bearingDegrees),
  };
}

/**
 * Format a Date as a wall-clock time string in the target IANA timezone.
 */
export function formatTimeInTimezone(
  date: Date,
  timezone: string,
  format: '12h' | '24h' = '24h',
): string {
  try {
    const formatter = new Intl.DateTimeFormat(format === '12h' ? 'en-US' : 'en-GB', {
      timeZone: timezone || undefined,
      hour: '2-digit',
      minute: '2-digit',
      hour12: format === '12h',
    });
    return formatter.format(date);
  } catch {
    const formatter = new Intl.DateTimeFormat(format === '12h' ? 'en-US' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: format === '12h',
    });
    return formatter.format(date);
  }
}

/**
 * Format remaining milliseconds as `HH:MM:SS`.
 */
export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
