import { z } from 'zod';

/**
 * Nominatim Geocoding API client (OpenStreetMap).
 *
 * Usage policy:
 * - **Explicit Enter-submit ONLY** — never call `searchCitiesNominatim` on keystroke / autocomplete.
 * - Enforces a strict client-side minimum interval of >= 1100 ms between outbound requests.
 * - Attribution requirement: display "© OpenStreetMap contributors" in UI.
 */

export const DEFAULT_NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
export const NOMINATIM_MIN_INTERVAL_MS = 1100;

export interface CityRecord {
  id: string;
  name: string;
  displayName: string;
  countryCode: string;
  countryName: string;
  admin1Name: string;
  latitude: number;
  longitude: number;
  source: 'nominatim';
}

export interface RateLimitOptions {
  nowMs?: () => number;
  sleepFn?: (ms: number) => Promise<void>;
  mode?: 'wait' | 'throw';
}

const coordinateSchema = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const parsed = typeof val === 'number' ? val : Number.parseFloat(val);
  if (!Number.isFinite(parsed)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Coordinate must be a finite number',
    });
    return z.NEVER;
  }
  return parsed;
});

const nominatimItemSchema = z.object({
  place_id: z.number().int().positive(),
  lat: coordinateSchema.refine((v) => v >= -90 && v <= 90, 'Latitude out of range'),
  lon: coordinateSchema.refine((v) => v >= -180 && v <= 180, 'Longitude out of range'),
  display_name: z.string().min(1),
  name: z.string().optional(),
  address: z
    .object({
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
      municipality: z.string().optional(),
      county: z.string().optional(),
      state: z.string().optional(),
      region: z.string().optional(),
      country: z.string().optional(),
      country_code: z.string().optional(),
    })
    .optional(),
});

export const nominatimResponseSchema = z.array(nominatimItemSchema);

let lastRequestAtMs = 0;

function getNominatimEndpoint(): string {
  const configured = import.meta.env.VITE_NOMINATIM_ENDPOINT;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim();
  }
  return DEFAULT_NOMINATIM_ENDPOINT;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Reset the in-memory Nominatim rate limiter (intended for deterministic tests). */
export function resetNominatimRateLimiter(): void {
  lastRequestAtMs = 0;
}

/** Inspect the timestamp (ms) of the most recent allowed Nominatim request. */
export function getLastNominatimRequestAt(): number {
  return lastRequestAtMs;
}

/**
 * Enforce Nominatim's >= 1100 ms minimum interval between requests.
 * Returns the number of milliseconds waited. When `mode === 'throw'`,
 * throws an error if called before the cooldown window has elapsed.
 */
export async function assertOrWaitRateLimit(
  options: RateLimitOptions = {},
): Promise<number> {
  const nowFn = options.nowMs ?? (() => Date.now());
  const sleepFn = options.sleepFn ?? defaultSleep;
  const mode = options.mode ?? 'wait';

  const now = nowFn();
  if (lastRequestAtMs > 0) {
    const elapsed = now - lastRequestAtMs;
    const remaining = NOMINATIM_MIN_INTERVAL_MS - elapsed;
    if (remaining > 0) {
      if (mode === 'throw') {
        throw new Error(
          `Nominatim rate limit active: wait ${remaining}ms before next request.`,
        );
      }
      await sleepFn(remaining);
      lastRequestAtMs = nowFn();
      return remaining;
    }
  }

  lastRequestAtMs = now;
  return 0;
}

/**
 * Parse and validate a Nominatim `/search?format=jsonv2` payload into clean `CityRecord[]`.
 */
export function parseNominatimResponse(json: unknown): CityRecord[] {
  const items = nominatimResponseSchema.parse(json);

  return items.map((item) => {
    const addr = item.address;
    const fallbackName = item.display_name.split(',')[0]?.trim() || item.display_name;
    const name =
      item.name?.trim() ||
      addr?.city?.trim() ||
      addr?.town?.trim() ||
      addr?.village?.trim() ||
      addr?.municipality?.trim() ||
      fallbackName;

    const admin1Name =
      addr?.state?.trim() ||
      addr?.region?.trim() ||
      addr?.county?.trim() ||
      '';

    return {
      id: `nominatim-${item.place_id}`,
      name,
      displayName: item.display_name,
      countryCode: (addr?.country_code ?? '').toUpperCase(),
      countryName: addr?.country?.trim() ?? '',
      admin1Name,
      latitude: item.lat,
      longitude: item.lon,
      source: 'nominatim' as const,
    };
  });
}

/**
 * Execute an explicit Enter-submit city search against Nominatim.
 * Always enforces >= 1100 ms rate limiting before calling the endpoint.
 */
export async function searchCitiesNominatim(
  query: string,
  signal?: AbortSignal,
): Promise<CityRecord[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  await assertOrWaitRateLimit();

  const url = new URL(getNominatimEndpoint());
  url.searchParams.set('q', trimmed);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '8');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Nominatim API HTTP ${response.status}`);
  }

  const json: unknown = await response.json();
  return parseNominatimResponse(json);
}
