/**
 * Normalization and matching utilities for Arabic and Latin search queries.
 * Works fully offline without external dependencies.
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const ARABIC_TATWEEL_RE = /\u0640/g;
const ARABIC_ALEF_RE = /[أإآٱ]/g;
const LATIN_DIACRITICS_RE = /[\u0300-\u036f]/g;
const WHITESPACE_RE = /\s+/g;

/**
 * Strip harakat/tashkeel and tatweel, unify Alef forms, Teh Marbuta,
 * Alef Maksura, and collapse whitespace for forgiving Arabic matching.
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';
  return text
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(ARABIC_TATWEEL_RE, '')
    .replace(ARABIC_ALEF_RE, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(WHITESPACE_RE, ' ')
    .trim();
}

/**
 * Fold Latin diacritics, lowercase, normalize apostrophe/hyphen variants,
 * and collapse whitespace.
 */
export function normalizeLatin(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(LATIN_DIACRITICS_RE, '')
    .toLowerCase()
    .replace(/[’'`´]/g, "'")
    .replace(/[-–—_]/g, ' ')
    .replace(WHITESPACE_RE, ' ')
    .trim();
}

/**
 * Check whether `query` matches `haystack` across either normalized Arabic
 * or normalized Latin text. An empty/whitespace query always matches.
 */
export function matchesSearch(haystack: string, query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;
  if (!haystack) return false;

  const normQueryAr = normalizeArabic(trimmed);
  const normHaystackAr = normalizeArabic(haystack);
  if (normQueryAr && normHaystackAr.includes(normQueryAr)) {
    return true;
  }

  const normQueryLat = normalizeLatin(trimmed);
  const normHaystackLat = normalizeLatin(haystack);
  if (normQueryLat && normHaystackLat.includes(normQueryLat)) {
    return true;
  }

  return false;
}
