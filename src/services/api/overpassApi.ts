import { z } from 'zod';
import {
  buildOverpassQuery,
  PLACES_SEED,
  type PlaceCategory,
} from '../../data/placesSeed';
import { haversineDistanceKm } from '../../engines/prayerEngine';
import type { CachedPlaceRecord } from '../../store/appStore';
import { getPlacesCell, savePlacesCell } from '../storage/indexedDbStorage';

export const DEFAULT_OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
export const DEFAULT_OVERPASS_FALLBACK_ENDPOINT = 'https://overpass.kumi.systems/api/interpreter';
export const PLACES_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const RETRY_DELAYS_MS = [1000, 2000, 4000] as const;

export interface NearbyPlaceResult {
  id: string;
  osmType: 'node' | 'way' | 'relation';
  osmId: number;
  category: PlaceCategory;
  name: string;
  latitude: number;
  longitude: number;
  address?: string;
  distanceKm: number;
  tags: Record<string, string>;
}

export interface FetchNearbyPlacesParams {
  lat: number;
  lng: number;
  radiusKm: number;
  forceRefresh?: boolean;
  signal?: AbortSignal;
}

export interface FetchNearbyPlacesResult {
  places: NearbyPlaceResult[];
  source: 'cache' | 'network' | 'seed';
  isStale: boolean;
  cellKey: string;
  fetchedAt: string | null;
  expiresAt: string | null;
}

const overpassElementSchema = z.object({
  type: z.enum(['node', 'way', 'relation']),
  id: z.number().int().positive(),
  lat: z.number().finite().min(-90).max(90).optional(),
  lon: z.number().finite().min(-180).max(180).optional(),
  center: z
    .object({
      lat: z.number().finite().min(-90).max(90),
      lon: z.number().finite().min(-180).max(180),
    })
    .optional(),
  tags: z.record(z.string(), z.string()).optional(),
});

export const overpassResponseSchema = z.object({
  elements: z.array(overpassElementSchema),
});

function getOverpassEndpoints(): string[] {
  const primary = import.meta.env.VITE_OVERPASS_ENDPOINT?.trim() || DEFAULT_OVERPASS_ENDPOINT;
  const fallback =
    import.meta.env.VITE_OVERPASS_FALLBACK_ENDPOINT?.trim() ||
    DEFAULT_OVERPASS_FALLBACK_ENDPOINT;
  return primary === fallback ? [primary] : [primary, fallback];
}

function normalizeFixedCoord(value: number, decimals = 2): string {
  const formatted = value.toFixed(decimals);
  return formatted === `-0.${'0'.repeat(decimals)}` ? `0.${'0'.repeat(decimals)}` : formatted;
}

/**
 * Compute a deterministic grid-cell cache key rounded to 2 decimal places
 * (~1.1 km latitude precision) and integer radius in kilometers.
 */
export function buildQueryCellKey(lat: number, lng: number, radiusKm: number): string {
  const safeRadius = Math.max(1, Math.min(20, Math.round(radiusKm)));
  return `lat=${normalizeFixedCoord(lat, 2)}:lng=${normalizeFixedCoord(lng, 2)}:r=${safeRadius}`;
}

function classifyOsmTags(tags: Record<string, string>): PlaceCategory | null {
  if (tags.amenity === 'place_of_worship' && tags.religion === 'muslim') {
    return 'mosque';
  }
  const halalTag = tags['diet:halal'];
  if (halalTag === 'yes' || halalTag === 'only') {
    return 'halal_restaurant';
  }
  return null;
}

function formatOsmAddress(tags: Record<string, string>): string | undefined {
  const parts = [
    tags['addr:street'],
    tags['addr:housenumber'],
    tags['addr:suburb'],
    tags['addr:city'],
  ].filter((part): part is string => Boolean(part && part.trim()));
  if (parts.length === 0) return undefined;
  return parts.join(', ');
}

/**
 * Strictly parse an Overpass API JSON response via `zod`, keeping only
 * OpenStreetMap mosques (`amenity=place_of_worship` + `religion=muslim`) and
 * halal eateries (`diet:halal=yes|only`), sorted ascending by Haversine distance.
 */
export function parseOverpassResponse(
  json: unknown,
  originLat: number,
  originLng: number,
): NearbyPlaceResult[] {
  const parsed = overpassResponseSchema.parse(json);
  const seen = new Set<string>();
  const results: NearbyPlaceResult[] = [];

  for (const el of parsed.elements) {
    const tags = el.tags ?? {};
    const category = classifyOsmTags(tags);
    if (!category) continue;

    const latitude = el.lat ?? el.center?.lat;
    const longitude = el.lon ?? el.center?.lon;
    if (latitude === undefined || longitude === undefined) continue;

    const id = `${el.type}:${el.id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const fallbackName = category === 'mosque' ? 'Masjid' : 'Halal Restaurant';
    const name = tags.name?.trim() || tags['name:id']?.trim() || tags['name:en']?.trim() || fallbackName;
    const distanceKm = haversineDistanceKm(originLat, originLng, latitude, longitude);

    results.push({
      id,
      osmType: el.type,
      osmId: el.id,
      category,
      name,
      latitude,
      longitude,
      address: formatOsmAddress(tags),
      distanceKm,
      tags,
    });
  }

  return results.sort((a, b) => a.distanceKm - b.distanceKm);
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error('Aborted'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new Error('Aborted'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function withJitter(baseMs: number): number {
  const jitter = Math.floor(Math.random() * 250);
  return baseMs + jitter;
}

function mapCachedToResults(
  items: CachedPlaceRecord[],
  originLat: number,
  originLng: number,
): NearbyPlaceResult[] {
  return items
    .map((item) => ({
      id: item.id,
      osmType: item.osmType,
      osmId: item.osmId,
      category: item.category,
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      address: item.address,
      distanceKm: haversineDistanceKm(originLat, originLng, item.latitude, item.longitude),
      tags: item.tags,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function mapSeedToResults(originLat: number, originLng: number): NearbyPlaceResult[] {
  return PLACES_SEED.map((seed) => ({
    id: seed.id,
    osmType: seed.osmType,
    osmId: seed.osmId,
    category: seed.category,
    name: seed.name,
    latitude: seed.latitude,
    longitude: seed.longitude,
    address: seed.address,
    distanceKm: haversineDistanceKm(originLat, originLng, seed.latitude, seed.longitude),
    tags: { ...seed.tags },
  })).sort((a, b) => a.distanceKm - b.distanceKm);
}

async function postOverpassWithRetry(
  endpoint: string,
  query: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const body = `data=${encodeURIComponent(query)}`;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json',
      },
      body,
      signal,
    });

    if (response.ok) {
      return response.json();
    }

    const isRetryable = response.status === 429 || response.status === 504;
    if (isRetryable && attempt < RETRY_DELAYS_MS.length) {
      await sleepWithAbort(withJitter(RETRY_DELAYS_MS[attempt]), signal);
      continue;
    }

    throw new Error(`Overpass API HTTP ${response.status} from ${endpoint}`);
  }

  throw new Error(`Overpass API exhausted retries at ${endpoint}`);
}

/**
 * Fetch nearby mosques and halal restaurants around `(lat, lng)`:
 * 1. Check 24h TTL IndexedDB cache by deterministic grid cell key.
 * 2. Query primary Overpass endpoint with exponential backoff (`1s/2s/4s + jitter`) on 429/504,
 *    then fallback mirror if primary fails.
 * 3. On offline/network failure, return stale cache (`isStale: true`) or seed fallback.
 */
export async function fetchNearbyPlaces({
  lat,
  lng,
  radiusKm,
  forceRefresh = false,
  signal,
}: FetchNearbyPlacesParams): Promise<FetchNearbyPlacesResult> {
  const cellKey = buildQueryCellKey(lat, lng, radiusKm);
  let cachedCell: Awaited<ReturnType<typeof getPlacesCell>> = undefined;

  try {
    cachedCell = await getPlacesCell(cellKey);
  } catch {
    cachedCell = undefined;
  }

  const nowMs = Date.now();
  if (cachedCell && !forceRefresh) {
    const expiresMs = Date.parse(cachedCell.expiresAt);
    if (Number.isFinite(expiresMs) && expiresMs > nowMs) {
      return {
        places: mapCachedToResults(cachedCell.items, lat, lng),
        source: 'cache',
        isStale: false,
        cellKey,
        fetchedAt: cachedCell.fetchedAt,
        expiresAt: cachedCell.expiresAt,
      };
    }
  }

  const query = buildOverpassQuery(lat, lng, radiusKm * 1000, 'all');
  const endpoints = getOverpassEndpoints();
  let lastError: unknown;

  for (const endpoint of endpoints) {
    try {
      const rawJson = await postOverpassWithRetry(endpoint, query, signal);
      const places = parseOverpassResponse(rawJson, lat, lng);
      const fetchedAt = new Date(nowMs).toISOString();
      const expiresAt = new Date(nowMs + PLACES_CACHE_TTL_MS).toISOString();

      const itemsToStore: CachedPlaceRecord[] = places.map((place) => ({
        id: place.id,
        osmType: place.osmType,
        osmId: place.osmId,
        category: place.category,
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        address: place.address,
        tags: place.tags,
        queryCellKey: cellKey,
        fetchedAt,
        expiresAt,
      }));

      try {
        await savePlacesCell({
          queryCellKey: cellKey,
          latitude: lat,
          longitude: lng,
          radiusMeters: Math.round(radiusKm * 1000),
          fetchedAt,
          expiresAt,
          items: itemsToStore,
        });
      } catch {
        // Cache persistence is best-effort
      }

      return {
        places,
        source: 'network',
        isStale: false,
        cellKey,
        fetchedAt,
        expiresAt,
      };
    } catch (error) {
      if (signal?.aborted) {
        throw error;
      }
      lastError = error;
    }
  }

  // Fallback to stale cached cell if available
  if (cachedCell && cachedCell.items.length > 0) {
    return {
      places: mapCachedToResults(cachedCell.items, lat, lng),
      source: 'cache',
      isStale: true,
      cellKey,
      fetchedAt: cachedCell.fetchedAt,
      expiresAt: cachedCell.expiresAt,
    };
  }

  // Final offline fallback: curated seed places sorted by distance
  void lastError;
  return {
    places: mapSeedToResults(lat, lng),
    source: 'seed',
    isStale: false,
    cellKey,
    fetchedAt: null,
    expiresAt: null,
  };
}
