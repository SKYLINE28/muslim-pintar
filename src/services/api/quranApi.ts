import { z } from 'zod';
import {
  getSeededAyahsForSurah,
  type AyahSeed,
  type ReciterSeed,
} from '../../data/quranSeed';
import {
  getAudioBlob,
  getQuranChapter,
  makeAudioBlobKey,
  saveAudioBlob,
  saveQuranChapter,
} from '../storage/indexedDbStorage';
import type { AudioBlobEntry } from '../storage/types';

export const DEFAULT_QURAN_API_BASE = 'https://api.alquran.cloud/v1';

export const QURAN_REQUIRED_EDITIONS = [
  'quran-uthmani',
  'quran-simple-clean',
  'en.transliteration',
  'id.indonesian',
  'en.sahih',
] as const;

export type QuranEditionId = (typeof QURAN_REQUIRED_EDITIONS)[number];

export interface FetchSurahResult {
  ayahs: AyahSeed[];
  source: 'cache' | 'network' | 'seed';
  fetchedAt?: string;
}

export interface DownloadedAudioResult extends AudioBlobEntry {
  sha256: string;
  sourceUrl: string;
}

export interface AudioDownloadProgress {
  loadedBytes: number;
  totalBytes: number | null;
  progressPct: number | null;
}

const alQuranAyahSchema = z.object({
  numberInSurah: z.number().int().positive(),
  text: z.string(),
});

const alQuranEditionSchema = z.object({
  number: z.number().int().min(1).max(114),
  englishName: z.string().optional(),
  edition: z.object({
    identifier: z.string().min(1),
    language: z.string().optional(),
    type: z.string().optional(),
  }),
  ayahs: z.array(alQuranAyahSchema).min(1),
});

export const multiEditionSurahResponseSchema = z.object({
  code: z.number().int().refine((code) => code === 200, {
    message: 'AlQuran.Cloud API returned a non-200 response code',
  }),
  status: z.string(),
  data: z.array(alQuranEditionSchema).length(QURAN_REQUIRED_EDITIONS.length),
});

function getQuranApiBase(): string {
  const configured = import.meta.env.VITE_QURAN_API_BASE;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return DEFAULT_QURAN_API_BASE;
}

function assertValidSurahNumber(surahNumber: number): void {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new RangeError(`Invalid surah number: ${surahNumber}. Expected integer 1..114.`);
  }
}

/**
 * Validate and merge the 5-edition AlQuran.Cloud surah response into `AyahSeed[]`.
 * Preserves verbatim Arabic text (`quran-uthmani` and `quran-simple-clean`) without modification.
 */
export function parseMultiEditionSurahResponse(
  json: unknown,
  surahNumber: number,
): AyahSeed[] {
  assertValidSurahNumber(surahNumber);

  const parsed = multiEditionSurahResponseSchema.parse(json);
  const byEdition = new Map<string, Map<number, string>>();

  for (const editionBlock of parsed.data) {
    if (editionBlock.number !== surahNumber) {
      throw new Error(
        `Surah mismatch in edition ${editionBlock.edition.identifier}: expected ${surahNumber}, got ${editionBlock.number}.`,
      );
    }
    const ayahMap = new Map<number, string>();
    for (const ayah of editionBlock.ayahs) {
      ayahMap.set(ayah.numberInSurah, ayah.text);
    }
    byEdition.set(editionBlock.edition.identifier, ayahMap);
  }

  for (const requiredId of QURAN_REQUIRED_EDITIONS) {
    if (!byEdition.has(requiredId)) {
      throw new Error(`Missing required Quran edition in response: ${requiredId}`);
    }
  }

  const uthmaniMap = byEdition.get('quran-uthmani')!;
  const simpleMap = byEdition.get('quran-simple-clean')!;
  const translitMap = byEdition.get('en.transliteration')!;
  const idMap = byEdition.get('id.indonesian')!;
  const enMap = byEdition.get('en.sahih')!;

  const ayahNumbers = Array.from(uthmaniMap.keys()).sort((a, b) => a - b);
  if (ayahNumbers.length === 0) {
    throw new Error(`Surah ${surahNumber} returned zero ayahs.`);
  }

  return ayahNumbers.map((ayahNumber) => {
    const textUthmani = uthmaniMap.get(ayahNumber);
    const textSimple = simpleMap.get(ayahNumber);
    const transliteration = translitMap.get(ayahNumber);
    const translationId = idMap.get(ayahNumber);
    const translationEn = enMap.get(ayahNumber);

    if (
      textUthmani === undefined ||
      textSimple === undefined ||
      transliteration === undefined ||
      translationId === undefined ||
      translationEn === undefined
    ) {
      throw new Error(
        `Incomplete edition alignment for surah ${surahNumber}, ayah ${ayahNumber}.`,
      );
    }

    return {
      surahNumber,
      ayahNumber,
      textUthmani,
      textSimple,
      transliteration,
      translationId,
      translationEn,
    };
  });
}

/**
 * Fetch a complete surah (all 5 editions):
 * 1. Check IndexedDB cache first.
 * 2. Fetch live from AlQuran.Cloud, validate with `zod`, persist to IndexedDB.
 * 3. Fall back gracefully to bundled offline seed ayahs on network/parse failure.
 */
export async function fetchSurahComplete(
  surahNumber: number,
  signal?: AbortSignal,
): Promise<FetchSurahResult> {
  assertValidSurahNumber(surahNumber);

  try {
    const cached = await getQuranChapter(surahNumber);
    if (cached && cached.ayahs.length > 0) {
      return {
        ayahs: cached.ayahs,
        source: 'cache',
        fetchedAt: cached.fetchedAt,
      };
    }
  } catch {
    // Continue to network fetch if local cache read fails
  }

  const endpoint = `${getQuranApiBase()}/surah/${surahNumber}/editions/${QURAN_REQUIRED_EDITIONS.join(',')}`;

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!response.ok) {
      throw new Error(`Quran API HTTP ${response.status}`);
    }

    const payload: unknown = await response.json();
    const ayahs = parseMultiEditionSurahResponse(payload, surahNumber);
    const fetchedAt = new Date().toISOString();

    try {
      await saveQuranChapter({
        surahNumber,
        editionId: QURAN_REQUIRED_EDITIONS.join(','),
        ayahs,
        fetchedAt,
      });
    } catch {
      // Cache persistence is best-effort and must not block reading
    }

    return {
      ayahs,
      source: 'network',
      fetchedAt,
    };
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    return {
      ayahs: getSeededAyahsForSurah(surahNumber),
      source: 'seed',
    };
  }
}

/**
 * Build the official public CDN audio URL for a reciter surah or ayah.
 * When `ayahNumber` is omitted for per-ayah providers, uses the official full-surah CDN mirror.
 */
export function buildSurahAudioUrl(
  reciter: ReciterSeed,
  surahNumber: number,
  ayahNumber?: number,
): string {
  assertValidSurahNumber(surahNumber);

  const surahPad3 = String(surahNumber).padStart(3, '0');
  const needsAyah = reciter.baseUrlTemplate.includes('{ayahPad3}');

  if (needsAyah && ayahNumber === undefined) {
    return `https://cdn.islamic.network/quran/audio-surah/128/${encodeURIComponent(reciter.id)}/${surahNumber}.mp3`;
  }

  const safeAyah = ayahNumber ?? 1;
  if (!Number.isInteger(safeAyah) || safeAyah < 1) {
    throw new RangeError(`Invalid ayah number: ${safeAyah}`);
  }
  const ayahPad3 = String(safeAyah).padStart(3, '0');

  return reciter.baseUrlTemplate
    .replaceAll('{surahPad3}', surahPad3)
    .replaceAll('{ayahPad3}', ayahPad3)
    .replaceAll('{surah}', String(surahNumber));
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return '';
  }
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Download a reciter's full surah MP3 from the official public CDN, stream download progress
 * via `ReadableStream` when `Content-Length` is present, compute SHA-256 integrity hash,
 * and store the binary `Blob` in IndexedDB (`audio_blobs`).
 */
export async function downloadSurahAudioToCache(
  reciter: ReciterSeed,
  surahNumber: number,
  onProgress?: (progress: AudioDownloadProgress) => void,
  signal?: AbortSignal,
): Promise<DownloadedAudioResult> {
  assertValidSurahNumber(surahNumber);

  const key = makeAudioBlobKey(reciter.id, 'surah', String(surahNumber));
  const url = buildSurahAudioUrl(reciter, surahNumber);

  const response = await fetch(url, {
    method: 'GET',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Audio CDN HTTP ${response.status} for ${url}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const parsedLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;
  const totalBytes = Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : null;
  const mimeType = response.headers.get('content-type') || 'audio/mpeg';

  let blob: Blob;

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loadedBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        const copy = new Uint8Array(value.byteLength);
        copy.set(value);
        chunks.push(copy);
        loadedBytes += value.byteLength;
        onProgress?.({
          loadedBytes,
          totalBytes,
          progressPct:
            totalBytes !== null
              ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
              : null,
        });
      }
    }

    blob = new Blob(chunks, { type: mimeType });
  } else {
    const arrayBuffer = await response.arrayBuffer();
    blob = new Blob([arrayBuffer], { type: mimeType });
    onProgress?.({
      loadedBytes: arrayBuffer.byteLength,
      totalBytes: totalBytes ?? arrayBuffer.byteLength,
      progressPct: 100,
    });
  }

  const buffer = await blob.arrayBuffer();
  const sha256 = await computeSha256Hex(buffer);

  const entry = await saveAudioBlob({
    key,
    reciterId: reciter.id,
    scopeType: 'surah',
    scopeKey: String(surahNumber),
    data: blob,
    mimeType,
    sizeBytes: blob.size,
  });

  onProgress?.({
    loadedBytes: blob.size,
    totalBytes: blob.size,
    progressPct: 100,
  });

  return {
    ...entry,
    sha256,
    sourceUrl: url,
  };
}

/**
 * Retrieve a cached audio blob from IndexedDB and return a temporary object URL.
 * Caller must revoke the URL using `revokeAudioObjectUrl` when done.
 */
export async function getCachedAudioObjectUrl(key: string): Promise<string | null> {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return null;
  }
  const entry = await getAudioBlob(key);
  if (!entry || !entry.data) {
    return null;
  }
  const blob =
    entry.data instanceof Blob
      ? entry.data
      : new Blob([entry.data], { type: entry.mimeType || 'audio/mpeg' });
  return URL.createObjectURL(blob);
}

/** Safely revoke an object URL previously created by `getCachedAudioObjectUrl`. */
export function revokeAudioObjectUrl(url: string): void {
  if (
    url &&
    url.startsWith('blob:') &&
    typeof URL !== 'undefined' &&
    typeof URL.revokeObjectURL === 'function'
  ) {
    URL.revokeObjectURL(url);
  }
}
