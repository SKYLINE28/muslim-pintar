import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { getDefaultCity } from '../data/cities';
import { validateBackupPayload } from '../services/storage/backupSchema';
import { clearAllIndexedDbCaches } from '../services/storage/indexedDbStorage';
import {
  DEFAULT_PRAYER_OFFSETS,
  type AsrMadhhab,
  type CalculationMethodId,
  type HighLatitudeRuleId,
  type PrayerKey,
  type PrayerOffsets,
} from '../engines/prayerEngine';
import type { PlaceCategory } from '../data/placesSeed';

export type AppLanguage = 'id' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';
export type QuranScript = 'uthmani' | 'simple';
export type ReaderMode = 'list' | 'mushaf';
export type TimeFormat = '12h' | '24h';
export type PrayerNotificationMode = 'off' | 'silent' | 'vibrate' | 'tone' | 'adhan';
export type BookmarkEntityType = 'ayah' | 'dua' | 'asma';
export type RamadanFastStatus = 'none' | 'fasted' | 'excused' | 'missed' | 'qada_done';
export type TasbihPresetKey = 'subhanallah' | 'alhamdulillah' | 'allahuakbar' | 'custom';
export type AudioRepeatMode = 'off' | 'ayah' | 'surah';

export interface UserPreferences {
  language: AppLanguage;
  theme: ThemeMode;
  highContrast: boolean;
  onboardingCompleted: boolean;
  activeLocationId: string;
  quranScript: QuranScript;
  showTransliteration: boolean;
  showTranslation: boolean;
  arabicFontScale: number;
  translationFontScale: number;
  readerMode: ReaderMode;
  selectedReciterId: string;
  hijriOffsetDays: number;
  timeFormat: TimeFormat;
  tasbihHaptics: boolean;
  tasbihSound: boolean;
  updatedAt: string;
}

export interface SavedLocation {
  id: string;
  label: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  timezoneIana: string;
  source: 'gps' | 'offline_city' | 'nominatim' | 'manual';
  isActive: boolean;
  lastUpdatedAt: string;
}

export interface PerPrayerAlertConfig {
  mode: PrayerNotificationMode;
  soundId: string;
  preAlertMin: number;
}

export interface PrayerCalculationConfig {
  id: string;
  locationId: string;
  methodId: CalculationMethodId;
  customFajrAngle?: number;
  customIshaAngle?: number;
  customIshaIntervalMin?: number;
  asrMadhhab: AsrMadhhab;
  highLatitudeRule: HighLatitudeRuleId;
  offsets: PrayerOffsets;
  perPrayerAlerts: Record<PrayerKey, PerPrayerAlertConfig>;
  updatedAt: string;
}

export interface BookmarkRecord {
  id: string;
  entityType: BookmarkEntityType;
  targetKey: string;
  folderLabel: string;
  note?: string;
  createdAt: string;
}

export interface ReadingProgressRecord {
  surahNumber: number;
  ayahNumber: number;
  updatedAt: string;
}

export interface AudioTrack {
  reciterId: string;
  surahNumber: number;
  ayahNumber?: number;
  title: string;
  subtitle: string;
  url: string;
}

export interface AudioPlayerState {
  activeTrack: AudioTrack | null;
  isPlaying: boolean;
  playbackRate: number;
  repeatMode: AudioRepeatMode;
  sleepTimerMin: number | null;
  expandedOpen: boolean;
}

export interface AudioCacheEntry {
  id: string;
  reciterId: string | null;
  scopeType: 'surah' | 'juz' | 'ayah' | 'adhan' | 'dua' | 'asma';
  scopeKey: string;
  sizeBytes: number;
  downloadStatus: 'queued' | 'downloading' | 'paused' | 'completed' | 'failed';
  progressPct: number;
  updatedAt: string;
}

export interface TasbihSessionRecord {
  id: string;
  presetKey: TasbihPresetKey;
  label: string;
  currentCount: number;
  totalCount: number;
  targetCount: number | null;
  completedCycles: number;
  startedAt: string;
  updatedAt: string;
}

export interface RamadanFastLogRecord {
  id: string;
  hijriYear: number;
  ramadanDay: number;
  gregorianDate: string;
  status: RamadanFastStatus;
  note?: string;
  updatedAt: string;
}

export interface CachedPlaceRecord {
  id: string;
  osmType: 'node' | 'way' | 'relation';
  osmId: number;
  category: PlaceCategory;
  name: string;
  latitude: number;
  longitude: number;
  address?: string;
  tags: Record<string, string>;
  queryCellKey: string;
  fetchedAt: string;
  expiresAt: string;
}

export interface CachedPlacesState {
  queryCellKey: string | null;
  fetchedAt: string | null;
  expiresAt: string | null;
  items: CachedPlaceRecord[];
}

export interface PersistedBackupPayload {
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

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  summary?: {
    locationsCount: number;
    bookmarksCount: number;
    tasbihHistoryCount: number;
    ramadanLogsCount: number;
    exportedAt: string;
  };
  payload?: PersistedBackupPayload;
}

export const STORAGE_KEY = 'muslim-pintar:v1';

function nowIso(): string {
  return new Date().toISOString();
}

function makeDefaultAlerts(): Record<PrayerKey, PerPrayerAlertConfig> {
  return {
    imsak: { mode: 'tone', soundId: 'default-tone', preAlertMin: 0 },
    fajr: { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 10 },
    sunrise: { mode: 'silent', soundId: 'default-tone', preAlertMin: 0 },
    dhuhr: { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 0 },
    asr: { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 0 },
    maghrib: { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 5 },
    isha: { mode: 'adhan', soundId: 'default-adhan', preAlertMin: 0 },
  };
}

export function createDefaultPrayerConfig(
  locationId: string,
  countryCode: string,
): PrayerCalculationConfig {
  const isIndonesia = countryCode.toUpperCase() === 'ID';
  return {
    id: `pc-${locationId}`,
    locationId,
    methodId: isIndonesia ? 'kemenag' : 'mwl',
    asrMadhhab: 'shafi',
    highLatitudeRule: 'middle_of_night',
    offsets: { ...DEFAULT_PRAYER_OFFSETS },
    perPrayerAlerts: makeDefaultAlerts(),
    updatedAt: nowIso(),
  };
}

function createInitialState() {
  const defaultCity = getDefaultCity();
  const ts = nowIso();
  const defaultLocationId = `city-${defaultCity.geonameId}`;

  const defaultLocation: SavedLocation = {
    id: defaultLocationId,
    label: defaultCity.name,
    countryCode: defaultCity.countryCode,
    latitude: defaultCity.latitude,
    longitude: defaultCity.longitude,
    elevationM: 0,
    timezoneIana: defaultCity.timezoneIana,
    source: 'offline_city',
    isActive: true,
    lastUpdatedAt: ts,
  };

  const defaultTasbih: TasbihSessionRecord = {
    id: 'tasbih-active',
    presetKey: 'subhanallah',
    label: 'Subhanallah',
    currentCount: 0,
    totalCount: 0,
    targetCount: 33,
    completedCycles: 0,
    startedAt: ts,
    updatedAt: ts,
  };

  const preferences: UserPreferences = {
    language: 'id',
    theme: 'system',
    highContrast: false,
    onboardingCompleted: false,
    activeLocationId: defaultLocationId,
    quranScript: 'uthmani',
    showTransliteration: true,
    showTranslation: true,
    arabicFontScale: 1,
    translationFontScale: 1,
    readerMode: 'list',
    selectedReciterId: 'ar.alafasy',
    hijriOffsetDays: 0,
    timeFormat: '24h',
    tasbihHaptics: true,
    tasbihSound: false,
    updatedAt: ts,
  };

  const prayerConfigs: Record<string, PrayerCalculationConfig> = {
    [defaultLocationId]: createDefaultPrayerConfig(defaultLocationId, defaultCity.countryCode),
  };

  return {
    preferences,
    locations: [defaultLocation] as SavedLocation[],
    prayerConfigs,
    bookmarks: [] as BookmarkRecord[],
    readingProgress: {
      surahNumber: 1,
      ayahNumber: 1,
      updatedAt: ts,
    } as ReadingProgressRecord,
    audioPlayer: {
      activeTrack: null,
      isPlaying: false,
      playbackRate: 1,
      repeatMode: 'off',
      sleepTimerMin: null,
      expandedOpen: false,
    } as AudioPlayerState,
    audioCache: [] as AudioCacheEntry[],
    tasbihCurrent: defaultTasbih,
    tasbihHistory: [] as TasbihSessionRecord[],
    ramadanFastLogs: {} as Record<string, RamadanFastLogRecord>,
    cachedPlaces: {
      queryCellKey: null,
      fetchedAt: null,
      expiresAt: null,
      items: [],
    } as CachedPlacesState,
  };
}

export function resolveEffectiveTheme(theme: ThemeMode): 'light' | 'dark' {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyThemeToDom(prefs: Pick<UserPreferences, 'theme' | 'highContrast' | 'arabicFontScale' | 'language'>): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const effectiveTheme = resolveEffectiveTheme(prefs.theme);
  root.setAttribute('data-theme', effectiveTheme);
  if (prefs.highContrast) {
    root.setAttribute('data-contrast', 'high');
  } else {
    root.removeAttribute('data-contrast');
  }
  root.style.setProperty('--arabic-scale', String(prefs.arabicFontScale));
  root.setAttribute('lang', prefs.language);
}

const memoryStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

function getSafeStorage(): StateStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Fallback for restricted/non-browser environments
  }
  return memoryStorage;
}

export interface AppStoreState {
  preferences: UserPreferences;
  locations: SavedLocation[];
  prayerConfigs: Record<string, PrayerCalculationConfig>;
  bookmarks: BookmarkRecord[];
  readingProgress: ReadingProgressRecord;
  audioPlayer: AudioPlayerState;
  audioCache: AudioCacheEntry[];
  tasbihCurrent: TasbihSessionRecord;
  tasbihHistory: TasbihSessionRecord[];
  ramadanFastLogs: Record<string, RamadanFastLogRecord>;
  cachedPlaces: CachedPlacesState;

  // Preference actions
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setLanguage: (language: AppLanguage) => void;
  setTheme: (theme: ThemeMode) => void;
  setHighContrast: (highContrast: boolean) => void;
  applyThemeToDom: () => void;

  // Location actions
  getActiveLocation: () => SavedLocation | undefined;
  setActiveLocation: (locationId: string) => void;
  upsertLocation: (location: Omit<SavedLocation, 'lastUpdatedAt'> & { lastUpdatedAt?: string }, makeActive?: boolean) => void;
  removeLocation: (locationId: string) => void;

  // Prayer config actions
  getActivePrayerConfig: () => PrayerCalculationConfig;
  updatePrayerConfig: (locationId: string, patch: Partial<Omit<PrayerCalculationConfig, 'id' | 'locationId' | 'offsets' | 'perPrayerAlerts'>>) => void;
  setPrayerOffset: (locationId: string, prayer: PrayerKey, offsetMinutes: number) => void;
  setPrayerAlert: (locationId: string, prayer: PrayerKey, patch: Partial<PerPrayerAlertConfig>) => void;
  cyclePrayerAlertMode: (locationId: string, prayer: PrayerKey) => void;

  // Bookmarks & reading progress
  isBookmarked: (entityType: BookmarkEntityType, targetKey: string) => boolean;
  toggleBookmark: (entityType: BookmarkEntityType, targetKey: string, folderLabel?: string, note?: string) => void;
  removeBookmark: (entityType: BookmarkEntityType, targetKey: string) => void;
  setReadingProgress: (surahNumber: number, ayahNumber: number) => void;

  // Audio player & cache
  setAudioPlayer: (patch: Partial<AudioPlayerState>) => void;
  playTrack: (track: AudioTrack) => void;
  stopAudio: () => void;
  upsertAudioCache: (entry: AudioCacheEntry) => void;
  removeAudioCache: (id: string) => void;
  clearAudioCache: () => void;

  // Tasbih
  incrementTasbih: () => void;
  resetTasbih: (saveToHistory?: boolean) => void;
  setTasbihPreset: (presetKey: TasbihPresetKey, label: string, targetCount: number | null) => void;
  clearTasbihHistory: () => void;

  // Ramadan logs
  setRamadanFastLog: (hijriYear: number, ramadanDay: number, gregorianDate: string, status: RamadanFastStatus, note?: string) => void;

  // Places cache
  setCachedPlaces: (payload: CachedPlacesState) => void;
  clearCachedPlaces: () => void;

  // Backup / Reset
  exportBackupJson: () => string;
  validateBackupJson: (raw: string) => BackupValidationResult;
  importBackupJson: (raw: string) => BackupValidationResult;
  wipeAllUserData: () => void;
}

const ALERT_CYCLE: readonly PrayerNotificationMode[] = ['adhan', 'tone', 'vibrate', 'silent', 'off'];

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      ...createInitialState(),

      updatePreferences: (patch) => {
        set((state) => {
          const nextPrefs: UserPreferences = {
            ...state.preferences,
            ...patch,
            hijriOffsetDays:
              patch.hijriOffsetDays !== undefined
                ? Math.max(-2, Math.min(2, Math.round(patch.hijriOffsetDays)))
                : state.preferences.hijriOffsetDays,
            arabicFontScale:
              patch.arabicFontScale !== undefined
                ? Math.max(0.75, Math.min(2.5, patch.arabicFontScale))
                : state.preferences.arabicFontScale,
            translationFontScale:
              patch.translationFontScale !== undefined
                ? Math.max(0.75, Math.min(2.0, patch.translationFontScale))
                : state.preferences.translationFontScale,
            updatedAt: nowIso(),
          };
          applyThemeToDom(nextPrefs);
          return { preferences: nextPrefs };
        });
      },

      setLanguage: (language) => get().updatePreferences({ language }),
      setTheme: (theme) => get().updatePreferences({ theme }),
      setHighContrast: (highContrast) => get().updatePreferences({ highContrast }),
      applyThemeToDom: () => applyThemeToDom(get().preferences),

      getActiveLocation: () => {
        const state = get();
        return (
          state.locations.find((l) => l.id === state.preferences.activeLocationId) ??
          state.locations.find((l) => l.isActive) ??
          state.locations[0]
        );
      },

      setActiveLocation: (locationId) => {
        set((state) => {
          const target = state.locations.find((l) => l.id === locationId);
          if (!target) return state;
          const nextLocations = state.locations.map((l) => ({
            ...l,
            isActive: l.id === locationId,
          }));
          const nextConfigs = state.prayerConfigs[locationId]
            ? state.prayerConfigs
            : {
                ...state.prayerConfigs,
                [locationId]: createDefaultPrayerConfig(locationId, target.countryCode),
              };
          return {
            locations: nextLocations,
            prayerConfigs: nextConfigs,
            preferences: {
              ...state.preferences,
              activeLocationId: locationId,
              updatedAt: nowIso(),
            },
          };
        });
      },

      upsertLocation: (location, makeActive = true) => {
        set((state) => {
          const ts = location.lastUpdatedAt ?? nowIso();
          const exists = state.locations.some((l) => l.id === location.id);
          const entry: SavedLocation = {
            ...location,
            isActive: makeActive ? true : location.isActive,
            lastUpdatedAt: ts,
          };
          const baseList = exists
            ? state.locations.map((l) => (l.id === location.id ? entry : l))
            : [...state.locations, entry];
          const nextLocations = makeActive
            ? baseList.map((l) => ({ ...l, isActive: l.id === location.id }))
            : baseList;
          const nextConfigs = state.prayerConfigs[location.id]
            ? state.prayerConfigs
            : {
                ...state.prayerConfigs,
                [location.id]: createDefaultPrayerConfig(location.id, location.countryCode),
              };
          return {
            locations: nextLocations,
            prayerConfigs: nextConfigs,
            preferences: makeActive
              ? {
                  ...state.preferences,
                  activeLocationId: location.id,
                  updatedAt: ts,
                }
              : state.preferences,
          };
        });
      },

      removeLocation: (locationId) => {
        set((state) => {
          if (state.locations.length <= 1) return state;
          const filtered = state.locations.filter((l) => l.id !== locationId);
          if (filtered.length === state.locations.length) return state;
          const activeId =
            state.preferences.activeLocationId === locationId
              ? filtered[0].id
              : state.preferences.activeLocationId;
          const nextLocations = filtered.map((l) => ({
            ...l,
            isActive: l.id === activeId,
          }));
          const nextConfigs = { ...state.prayerConfigs };
          delete nextConfigs[locationId];
          return {
            locations: nextLocations,
            prayerConfigs: nextConfigs,
            preferences: {
              ...state.preferences,
              activeLocationId: activeId,
              updatedAt: nowIso(),
            },
          };
        });
      },

      getActivePrayerConfig: () => {
        const state = get();
        const loc = state.getActiveLocation();
        if (!loc) {
          const fallback = getDefaultCity();
          return createDefaultPrayerConfig(`city-${fallback.geonameId}`, fallback.countryCode);
        }
        return (
          state.prayerConfigs[loc.id] ??
          createDefaultPrayerConfig(loc.id, loc.countryCode)
        );
      },

      updatePrayerConfig: (locationId, patch) => {
        set((state) => {
          const loc = state.locations.find((l) => l.id === locationId);
          const current =
            state.prayerConfigs[locationId] ??
            createDefaultPrayerConfig(locationId, loc?.countryCode ?? 'ID');
          return {
            prayerConfigs: {
              ...state.prayerConfigs,
              [locationId]: {
                ...current,
                ...patch,
                updatedAt: nowIso(),
              },
            },
          };
        });
      },

      setPrayerOffset: (locationId, prayer, offsetMinutes) => {
        const clamped = Math.max(-30, Math.min(30, Math.round(offsetMinutes)));
        set((state) => {
          const loc = state.locations.find((l) => l.id === locationId);
          const current =
            state.prayerConfigs[locationId] ??
            createDefaultPrayerConfig(locationId, loc?.countryCode ?? 'ID');
          return {
            prayerConfigs: {
              ...state.prayerConfigs,
              [locationId]: {
                ...current,
                offsets: { ...current.offsets, [prayer]: clamped },
                updatedAt: nowIso(),
              },
            },
          };
        });
      },

      setPrayerAlert: (locationId, prayer, patch) => {
        set((state) => {
          const loc = state.locations.find((l) => l.id === locationId);
          const current =
            state.prayerConfigs[locationId] ??
            createDefaultPrayerConfig(locationId, loc?.countryCode ?? 'ID');
          const prevAlert = current.perPrayerAlerts[prayer] ?? {
            mode: 'adhan' as PrayerNotificationMode,
            soundId: 'default-adhan',
            preAlertMin: 0,
          };
          return {
            prayerConfigs: {
              ...state.prayerConfigs,
              [locationId]: {
                ...current,
                perPrayerAlerts: {
                  ...current.perPrayerAlerts,
                  [prayer]: { ...prevAlert, ...patch },
                },
                updatedAt: nowIso(),
              },
            },
          };
        });
      },

      cyclePrayerAlertMode: (locationId, prayer) => {
        const state = get();
        const loc = state.locations.find((l) => l.id === locationId);
        const cfg =
          state.prayerConfigs[locationId] ??
          createDefaultPrayerConfig(locationId, loc?.countryCode ?? 'ID');
        const currentMode = cfg.perPrayerAlerts[prayer]?.mode ?? 'adhan';
        const idx = ALERT_CYCLE.indexOf(currentMode);
        const nextMode = ALERT_CYCLE[(idx + 1) % ALERT_CYCLE.length];
        state.setPrayerAlert(locationId, prayer, { mode: nextMode });
      },

      isBookmarked: (entityType, targetKey) => {
        return get().bookmarks.some(
          (b) => b.entityType === entityType && b.targetKey === targetKey,
        );
      },

      toggleBookmark: (entityType, targetKey, folderLabel = 'default', note) => {
        set((state) => {
          const existing = state.bookmarks.find(
            (b) => b.entityType === entityType && b.targetKey === targetKey,
          );
          if (existing) {
            return {
              bookmarks: state.bookmarks.filter((b) => b.id !== existing.id),
            };
          }
          const created: BookmarkRecord = {
            id: `bm-${entityType}-${targetKey}-${Date.now()}`,
            entityType,
            targetKey,
            folderLabel,
            note,
            createdAt: nowIso(),
          };
          return { bookmarks: [created, ...state.bookmarks] };
        });
      },

      removeBookmark: (entityType, targetKey) => {
        set((state) => ({
          bookmarks: state.bookmarks.filter(
            (b) => !(b.entityType === entityType && b.targetKey === targetKey),
          ),
        }));
      },

      setReadingProgress: (surahNumber, ayahNumber) => {
        set({
          readingProgress: {
            surahNumber,
            ayahNumber,
            updatedAt: nowIso(),
          },
        });
      },

      setAudioPlayer: (patch) => {
        set((state) => ({
          audioPlayer: { ...state.audioPlayer, ...patch },
        }));
      },

      playTrack: (track) => {
        set((state) => ({
          audioPlayer: {
            ...state.audioPlayer,
            activeTrack: track,
            isPlaying: true,
          },
        }));
      },

      stopAudio: () => {
        set((state) => ({
          audioPlayer: {
            ...state.audioPlayer,
            isPlaying: false,
            expandedOpen: false,
          },
        }));
      },

      upsertAudioCache: (entry) => {
        set((state) => {
          const exists = state.audioCache.some((c) => c.id === entry.id);
          return {
            audioCache: exists
              ? state.audioCache.map((c) => (c.id === entry.id ? entry : c))
              : [entry, ...state.audioCache],
          };
        });
      },

      removeAudioCache: (id) => {
        set((state) => ({
          audioCache: state.audioCache.filter((c) => c.id !== id),
        }));
      },

      clearAudioCache: () => set({ audioCache: [] }),

      incrementTasbih: () => {
        set((state) => {
          const cur = state.tasbihCurrent;
          const target = cur.targetCount;
          const rawNext = cur.currentCount + 1;
          const wrapped = target !== null && target > 0 && rawNext >= target;
          return {
            tasbihCurrent: {
              ...cur,
              currentCount: wrapped ? 0 : rawNext,
              totalCount: cur.totalCount + 1,
              completedCycles: wrapped ? cur.completedCycles + 1 : cur.completedCycles,
              updatedAt: nowIso(),
            },
          };
        });
      },

      resetTasbih: (saveToHistory = true) => {
        set((state) => {
          const cur = state.tasbihCurrent;
          const ts = nowIso();
          const shouldSave = saveToHistory && cur.totalCount > 0;
          const nextHistory = shouldSave
            ? [{ ...cur, id: `ts-${Date.now()}`, updatedAt: ts }, ...state.tasbihHistory].slice(0, 50)
            : state.tasbihHistory;
          return {
            tasbihHistory: nextHistory,
            tasbihCurrent: {
              ...cur,
              currentCount: 0,
              totalCount: 0,
              completedCycles: 0,
              startedAt: ts,
              updatedAt: ts,
            },
          };
        });
      },

      setTasbihPreset: (presetKey, label, targetCount) => {
        set((state) => {
          const ts = nowIso();
          return {
            tasbihCurrent: {
              ...state.tasbihCurrent,
              presetKey,
              label,
              targetCount,
              currentCount: 0,
              completedCycles: 0,
              totalCount: 0,
              startedAt: ts,
              updatedAt: ts,
            },
          };
        });
      },

      clearTasbihHistory: () => set({ tasbihHistory: [] }),

      setRamadanFastLog: (hijriYear, ramadanDay, gregorianDate, status, note) => {
        const key = `${hijriYear}-${ramadanDay}`;
        set((state) => ({
          ramadanFastLogs: {
            ...state.ramadanFastLogs,
            [key]: {
              id: `rf-${key}`,
              hijriYear,
              ramadanDay,
              gregorianDate,
              status,
              note,
              updatedAt: nowIso(),
            },
          },
        }));
      },

      setCachedPlaces: (payload) => set({ cachedPlaces: payload }),
      clearCachedPlaces: () =>
        set({
          cachedPlaces: {
            queryCellKey: null,
            fetchedAt: null,
            expiresAt: null,
            items: [],
          },
        }),

      exportBackupJson: () => {
        const state = get();
        const payload: PersistedBackupPayload = {
          schemaVersion: 1,
          app: 'muslim-pintar',
          exportedAt: nowIso(),
          data: {
            preferences: state.preferences,
            locations: state.locations,
            prayerConfigs: state.prayerConfigs,
            bookmarks: state.bookmarks,
            readingProgress: state.readingProgress,
            tasbihCurrent: state.tasbihCurrent,
            tasbihHistory: state.tasbihHistory,
            ramadanFastLogs: state.ramadanFastLogs,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      validateBackupJson: (raw) => validateBackupPayload(raw),

      importBackupJson: (raw) => {
        const result = validateBackupPayload(raw);
        if (!result.valid || !result.payload) return result;
        const { data } = result.payload;
        set({
          preferences: { ...data.preferences, updatedAt: nowIso() },
          locations: data.locations,
          prayerConfigs: data.prayerConfigs ?? {},
          bookmarks: data.bookmarks,
          readingProgress: data.readingProgress ?? { surahNumber: 1, ayahNumber: 1, updatedAt: nowIso() },
          tasbihCurrent: data.tasbihCurrent ?? createInitialState().tasbihCurrent,
          tasbihHistory: Array.isArray(data.tasbihHistory) ? data.tasbihHistory : [],
          ramadanFastLogs: data.ramadanFastLogs ?? {},
        });
        applyThemeToDom(data.preferences);
        return result;
      },

      wipeAllUserData: () => {
        const fresh = createInitialState();
        set(fresh);
        applyThemeToDom(fresh.preferences);
        void clearAllIndexedDbCaches().catch(() => {});
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => getSafeStorage()),
      partialize: (state) => ({
        preferences: state.preferences,
        locations: state.locations,
        prayerConfigs: state.prayerConfigs,
        bookmarks: state.bookmarks,
        readingProgress: state.readingProgress,
        audioCache: state.audioCache,
        tasbihCurrent: state.tasbihCurrent,
        tasbihHistory: state.tasbihHistory,
        ramadanFastLogs: state.ramadanFastLogs,
        cachedPlaces: state.cachedPlaces,
      }),
    },
  ),
);
