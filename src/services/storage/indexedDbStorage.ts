import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AudioBlobEntry,
  AudioCacheScopeType,
  CachedOverpassCell,
  CachedQuranChapter,
  StorageUsageBreakdown,
} from './types';

const DB_NAME = 'muslim-pintar-cache';
const DB_VERSION = 1;

interface MuslimPintarCacheDb extends DBSchema {
  quran_chapters: {
    key: number;
    value: CachedQuranChapter;
  };
  audio_blobs: {
    key: string;
    value: AudioBlobEntry;
  };
  places_cache: {
    key: string;
    value: CachedOverpassCell;
  };
}

const memoryChapters = new Map<number, CachedQuranChapter>();
const memoryAudioBlobs = new Map<string, AudioBlobEntry>();
const memoryPlaces = new Map<string, CachedOverpassCell>();

let dbPromise: Promise<IDBPDatabase<MuslimPintarCacheDb>> | null = null;
let forceMemoryFallback = false;

function hasIndexedDb(): boolean {
  return !forceMemoryFallback && typeof indexedDB !== 'undefined';
}

async function getDb(): Promise<IDBPDatabase<MuslimPintarCacheDb> | null> {
  if (!hasIndexedDb()) return null;
  if (!dbPromise) {
    dbPromise = openDB<MuslimPintarCacheDb>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('quran_chapters')) {
          db.createObjectStore('quran_chapters', { keyPath: 'surahNumber' });
        }
        if (!db.objectStoreNames.contains('audio_blobs')) {
          db.createObjectStore('audio_blobs', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('places_cache')) {
          db.createObjectStore('places_cache', { keyPath: 'queryCellKey' });
        }
      },
    }).catch(() => {
      forceMemoryFallback = true;
      dbPromise = null;
      return null;
    }) as Promise<IDBPDatabase<MuslimPintarCacheDb>>;
  }
  const db = await dbPromise;
  return db ?? null;
}

function estimateJsonByteLength(value: unknown): number {
  try {
    const serialized = JSON.stringify(value);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(serialized).byteLength;
    }
    return serialized.length * 2;
  } catch {
    return 0;
  }
}

function resolveBlobSize(data: Blob | ArrayBuffer): number {
  if (data instanceof ArrayBuffer) return data.byteLength;
  if (typeof Blob !== 'undefined' && data instanceof Blob) return data.size;
  return 0;
}

export function makeAudioBlobKey(
  reciterId: string,
  scopeType: AudioCacheScopeType,
  scopeKey: string,
): string {
  return `${reciterId}:${scopeType}:${scopeKey}`;
}

// =========================================================================
// Qur'an Chapters Cache
// =========================================================================

export async function saveQuranChapter(
  chapter: Omit<CachedQuranChapter, 'sizeBytes'> & { sizeBytes?: number },
): Promise<CachedQuranChapter> {
  const entry: CachedQuranChapter = {
    ...chapter,
    sizeBytes: chapter.sizeBytes ?? estimateJsonByteLength(chapter.ayahs),
  };
  const db = await getDb();
  if (!db) {
    memoryChapters.set(entry.surahNumber, entry);
    return entry;
  }
  await db.put('quran_chapters', entry);
  return entry;
}

export async function getQuranChapter(
  surahNumber: number,
): Promise<CachedQuranChapter | undefined> {
  const db = await getDb();
  if (!db) return memoryChapters.get(surahNumber);
  return db.get('quran_chapters', surahNumber);
}

export async function listCachedSurahNumbers(): Promise<number[]> {
  const db = await getDb();
  if (!db) {
    return Array.from(memoryChapters.keys()).sort((a, b) => a - b);
  }
  const keys = await db.getAllKeys('quran_chapters');
  return keys.map(Number).sort((a, b) => a - b);
}

export async function clearQuranChaptersCache(): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryChapters.clear();
    return;
  }
  await db.clear('quran_chapters');
}

// =========================================================================
// Audio Blobs Cache
// =========================================================================

export async function saveAudioBlob(
  input: Omit<AudioBlobEntry, 'key' | 'sizeBytes' | 'createdAt' | 'updatedAt'> & {
    key?: string;
    sizeBytes?: number;
    createdAt?: string;
    updatedAt?: string;
  },
): Promise<AudioBlobEntry> {
  const ts = new Date().toISOString();
  const key = input.key ?? makeAudioBlobKey(input.reciterId, input.scopeType, input.scopeKey);
  const entry: AudioBlobEntry = {
    key,
    reciterId: input.reciterId,
    scopeType: input.scopeType,
    scopeKey: input.scopeKey,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes ?? resolveBlobSize(input.data),
    data: input.data,
    createdAt: input.createdAt ?? ts,
    updatedAt: input.updatedAt ?? ts,
  };
  const db = await getDb();
  if (!db) {
    memoryAudioBlobs.set(entry.key, entry);
    return entry;
  }
  await db.put('audio_blobs', entry);
  return entry;
}

export async function getAudioBlob(key: string): Promise<AudioBlobEntry | undefined> {
  const db = await getDb();
  if (!db) return memoryAudioBlobs.get(key);
  return db.get('audio_blobs', key);
}

export async function listAudioBlobKeys(): Promise<string[]> {
  const db = await getDb();
  if (!db) {
    return Array.from(memoryAudioBlobs.keys()).sort();
  }
  const keys = await db.getAllKeys('audio_blobs');
  return keys.map(String).sort();
}

export async function deleteAudioBlob(key: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryAudioBlobs.delete(key);
    return;
  }
  await db.delete('audio_blobs', key);
}

export async function deleteReciterAudioBlobs(reciterId: string): Promise<number> {
  const prefix = `${reciterId}:`;
  const db = await getDb();
  if (!db) {
    let removed = 0;
    for (const key of Array.from(memoryAudioBlobs.keys())) {
      if (key.startsWith(prefix)) {
        memoryAudioBlobs.delete(key);
        removed += 1;
      }
    }
    return removed;
  }
  const keys = await db.getAllKeys('audio_blobs');
  const targets = keys.map(String).filter((k) => k.startsWith(prefix));
  if (targets.length === 0) return 0;
  const tx = db.transaction('audio_blobs', 'readwrite');
  for (const key of targets) {
    await tx.store.delete(key);
  }
  await tx.done;
  return targets.length;
}

export async function clearAudioBlobsCache(): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryAudioBlobs.clear();
    return;
  }
  await db.clear('audio_blobs');
}

// =========================================================================
// Places Cache (Overpass Cells)
// =========================================================================

export async function savePlacesCell(
  cell: Omit<CachedOverpassCell, 'sizeBytes'> & { sizeBytes?: number },
): Promise<CachedOverpassCell> {
  const entry: CachedOverpassCell = {
    ...cell,
    sizeBytes: cell.sizeBytes ?? estimateJsonByteLength(cell.items),
  };
  const db = await getDb();
  if (!db) {
    memoryPlaces.set(entry.queryCellKey, entry);
    return entry;
  }
  await db.put('places_cache', entry);
  return entry;
}

export async function getPlacesCell(
  queryCellKey: string,
): Promise<CachedOverpassCell | undefined> {
  const db = await getDb();
  if (!db) return memoryPlaces.get(queryCellKey);
  return db.get('places_cache', queryCellKey);
}

export async function pruneExpiredPlaces(nowIso: string = new Date().toISOString()): Promise<number> {
  const nowMs = Date.parse(nowIso);
  const db = await getDb();
  if (!db) {
    let removed = 0;
    for (const [key, cell] of Array.from(memoryPlaces.entries())) {
      const expMs = Date.parse(cell.expiresAt);
      if (!Number.isFinite(expMs) || expMs <= nowMs) {
        memoryPlaces.delete(key);
        removed += 1;
      }
    }
    return removed;
  }
  const all = await db.getAll('places_cache');
  const expiredKeys = all
    .filter((cell) => {
      const expMs = Date.parse(cell.expiresAt);
      return !Number.isFinite(expMs) || expMs <= nowMs;
    })
    .map((cell) => cell.queryCellKey);

  if (expiredKeys.length === 0) return 0;
  const tx = db.transaction('places_cache', 'readwrite');
  for (const key of expiredKeys) {
    await tx.store.delete(key);
  }
  await tx.done;
  return expiredKeys.length;
}

export async function clearPlacesCache(): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryPlaces.clear();
    return;
  }
  await db.clear('places_cache');
}

// =========================================================================
// Usage & Aggregate Cleanup
// =========================================================================

export async function getRealStorageUsage(): Promise<StorageUsageBreakdown> {
  const db = await getDb();
  const chapters = db ? await db.getAll('quran_chapters') : Array.from(memoryChapters.values());
  const audioBlobs = db ? await db.getAll('audio_blobs') : Array.from(memoryAudioBlobs.values());
  const places = db ? await db.getAll('places_cache') : Array.from(memoryPlaces.values());

  const quranBytes = chapters.reduce((sum, c) => sum + (c.sizeBytes || 0), 0);
  const audioBytes = audioBlobs.reduce((sum, b) => sum + (b.sizeBytes || 0), 0);
  const placesBytes = places.reduce((sum, p) => sum + (p.sizeBytes || 0), 0);

  let browserQuotaBytes: number | null = null;
  let browserUsageBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const estimate = await navigator.storage.estimate();
      browserQuotaBytes = typeof estimate.quota === 'number' ? estimate.quota : null;
      browserUsageBytes = typeof estimate.usage === 'number' ? estimate.usage : null;
    } catch {
      // Ignore storage estimate failures in restricted browsers
    }
  }

  return {
    backend: db ? 'indexeddb' : 'memory',
    quranChaptersCount: chapters.length,
    quranBytes,
    audioBlobsCount: audioBlobs.length,
    audioBytes,
    placesCellsCount: places.length,
    placesBytes,
    totalTrackedBytes: quranBytes + audioBytes + placesBytes,
    browserQuotaBytes,
    browserUsageBytes,
  };
}

export async function clearAllIndexedDbCaches(): Promise<void> {
  await Promise.all([
    clearQuranChaptersCache(),
    clearAudioBlobsCache(),
    clearPlacesCache(),
  ]);
}
