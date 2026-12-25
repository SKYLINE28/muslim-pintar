import type {
  BookmarkRecord,
  CachedPlaceRecord,
  PrayerCalculationConfig,
  RamadanFastLogRecord,
  ReadingProgressRecord,
  SavedLocation,
  TasbihSessionRecord,
  UserPreferences,
} from '../../store/appStore';

export type AudioCacheScopeType = 'surah' | 'juz' | 'ayah' | 'adhan' | 'dua' | 'asma';

export interface PlatformStorageAdapter {
  readonly runtime: 'web' | 'tauri' | 'capacitor';
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  keys(): Promise<string[]>;
  clear(): Promise<void>;
}

export interface AudioBlobEntry {
  key: string;
  reciterId: string;
  scopeType: AudioCacheScopeType;
  scopeKey: string;
  mimeType: string;
  sizeBytes: number;
  data: Blob | ArrayBuffer;
  createdAt: string;
  updatedAt: string;
}

export interface CachedQuranAyah {
  surahNumber: number;
  ayahNumber: number;
  textUthmani: string;
  textSimple: string;
  transliteration: string;
  translationId: string;
  translationEn: string;
}

export interface CachedQuranChapter {
  surahNumber: number;
  editionId: string;
  ayahs: CachedQuranAyah[];
  sizeBytes: number;
  fetchedAt: string;
}

export interface CachedOverpassCell {
  queryCellKey: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  items: CachedPlaceRecord[];
  sizeBytes: number;
  fetchedAt: string;
  expiresAt: string;
}

export interface StorageUsageBreakdown {
  backend: 'indexeddb' | 'memory';
  quranChaptersCount: number;
  quranBytes: number;
  audioBlobsCount: number;
  audioBytes: number;
  placesCellsCount: number;
  placesBytes: number;
  totalTrackedBytes: number;
  browserQuotaBytes: number | null;
  browserUsageBytes: number | null;
}

export interface NotificationSchedulePayload {
  id: number;
  title: string;
  body: string;
  atIso: string;
  soundId?: string;
  channelId?: string;
  prayerKey?: 'imsak' | 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  extra?: Record<string, string>;
}

export interface BackupPayloadV1 {
  schemaVersion: 1;
  app: 'muslim-pintar';
  exportedAt: string;
  data: {
    preferences: UserPreferences;
    locations: SavedLocation[];
    prayerConfigs: Record<string, PrayerCalculationConfig>;
    bookmarks: BookmarkRecord[];
    readingProgress: ReadingProgressRecord;
    tasbihCurrent: TasbihSessionRecord;
    tasbihHistory: TasbihSessionRecord[];
    ramadanFastLogs: Record<string, RamadanFastLogRecord>;
  };
}
