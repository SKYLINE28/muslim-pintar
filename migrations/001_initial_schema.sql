-- Muslim Pintar — Unified SQLite 3 + FTS5 Schema (v1)
-- NOTE: Execute PRAGMA foreign_keys = ON on EVERY database connection.
-- Zero paywall, subscription, ad, or analytics tables by design.
PRAGMA foreign_keys = ON;

-- =========================================================================
-- BASE TABLES (19)
-- =========================================================================

-- 1. schema_migrations (supporting: versioned migration tracking)
CREATE TABLE schema_migrations (
  version    INTEGER PRIMARY KEY CHECK (version >= 1),
  name       TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- 2. locations
CREATE TABLE locations (
  id              TEXT PRIMARY KEY,
  label           TEXT NOT NULL,
  country_code    TEXT CHECK (country_code IS NULL OR length(country_code) = 2),
  latitude        REAL NOT NULL CHECK (latitude BETWEEN -90.0 AND 90.0),
  longitude       REAL NOT NULL CHECK (longitude BETWEEN -180.0 AND 180.0),
  elevation_m     REAL NOT NULL DEFAULT 0.0,
  timezone_iana   TEXT NOT NULL,
  source          TEXT NOT NULL CHECK (source IN ('gps','offline_city','nominatim','manual')),
  is_active       INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0,1)),
  last_updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX idx_locations_single_active ON locations(is_active) WHERE is_active = 1;
CREATE INDEX idx_locations_last_updated ON locations(last_updated_at DESC);

-- 3. cities (supporting: offline GeoNames cities5000/cities15000 for F01/F13)
CREATE TABLE cities (
  geoname_id      INTEGER PRIMARY KEY CHECK (geoname_id > 0),
  name            TEXT NOT NULL,
  ascii_name      TEXT NOT NULL,
  alternate_names TEXT NOT NULL DEFAULT '',
  country_code    TEXT NOT NULL CHECK (length(country_code) = 2),
  country_name    TEXT NOT NULL,
  admin1_name     TEXT,
  latitude        REAL NOT NULL CHECK (latitude BETWEEN -90.0 AND 90.0),
  longitude       REAL NOT NULL CHECK (longitude BETWEEN -180.0 AND 180.0),
  elevation_m     REAL,
  population      INTEGER NOT NULL DEFAULT 0 CHECK (population >= 0),
  timezone_iana   TEXT NOT NULL
);
CREATE INDEX idx_cities_country_code ON cities(country_code);
CREATE INDEX idx_cities_population ON cities(population DESC);

-- 4. prayer_calculation_configs
CREATE TABLE prayer_calculation_configs (
  id                       TEXT PRIMARY KEY,
  location_id              TEXT NOT NULL UNIQUE REFERENCES locations(id) ON DELETE CASCADE,
  method_id                TEXT NOT NULL CHECK (method_id IN (
                             'kemenag','mwl','egyptian','karachi','umm_al_qura',
                             'isna','singapore','jakim','diyanet','uoif',
                             'gulf','kuwait','qatar','tehran','jafari',
                             'moonsighting','custom'
                           )),
  custom_fajr_angle        REAL CHECK (custom_fajr_angle IS NULL OR custom_fajr_angle BETWEEN 0.0 AND 30.0),
  custom_isha_angle        REAL CHECK (custom_isha_angle IS NULL OR custom_isha_angle BETWEEN 0.0 AND 30.0),
  custom_isha_interval_min INTEGER CHECK (custom_isha_interval_min IS NULL OR custom_isha_interval_min BETWEEN 1 AND 180),
  asr_madhhab              TEXT NOT NULL DEFAULT 'shafi' CHECK (asr_madhhab IN ('shafi','hanafi')),
  high_latitude_rule       TEXT NOT NULL DEFAULT 'middle_of_night'
                           CHECK (high_latitude_rule IN ('middle_of_night','seventh_of_night','twilight_angle')),
  offsets_json             TEXT NOT NULL DEFAULT '{"imsak":-10,"fajr":0,"sunrise":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}'
                           CHECK (json_valid(offsets_json)),
  per_prayer_alerts_json   TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(per_prayer_alerts_json)),
  created_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (
    method_id != 'custom'
    OR (custom_fajr_angle IS NOT NULL AND (custom_isha_angle IS NOT NULL OR custom_isha_interval_min IS NOT NULL))
  )
);

-- 5. reciters
CREATE TABLE reciters (
  id                  TEXT PRIMARY KEY,
  slug                TEXT NOT NULL UNIQUE,
  display_name        TEXT NOT NULL,
  style               TEXT NOT NULL CHECK (style IN ('murattal','mujawwad','warsh')),
  bitrate_kbps        INTEGER NOT NULL CHECK (bitrate_kbps BETWEEN 16 AND 320),
  source_provider     TEXT NOT NULL CHECK (source_provider IN ('quran_foundation','alquran_cloud','everyayah')),
  base_url_template   TEXT NOT NULL,
  license_attribution TEXT NOT NULL,
  is_bundled          INTEGER NOT NULL DEFAULT 0 CHECK (is_bundled IN (0,1)),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_reciters_provider_style ON reciters(source_provider, style);

-- 6. user_preferences (singleton id = 1)
CREATE TABLE user_preferences (
  id                     INTEGER PRIMARY KEY CHECK (id = 1),
  language               TEXT NOT NULL DEFAULT 'id' CHECK (language IN ('id','en')),
  theme                  TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light','dark','system')),
  onboarding_completed   INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0,1)),
  active_location_id     TEXT REFERENCES locations(id) ON DELETE SET NULL,
  quran_script           TEXT NOT NULL DEFAULT 'uthmani' CHECK (quran_script IN ('uthmani','simple')),
  show_transliteration   INTEGER NOT NULL DEFAULT 1 CHECK (show_transliteration IN (0,1)),
  show_translation       INTEGER NOT NULL DEFAULT 1 CHECK (show_translation IN (0,1)),
  translation_edition_id TEXT NOT NULL DEFAULT 'id.kemenag',
  arabic_font_scale      REAL NOT NULL DEFAULT 1.0 CHECK (arabic_font_scale BETWEEN 0.75 AND 2.5),
  translation_font_scale REAL NOT NULL DEFAULT 1.0 CHECK (translation_font_scale BETWEEN 0.75 AND 2.0),
  reader_mode            TEXT NOT NULL DEFAULT 'list' CHECK (reader_mode IN ('list','mushaf')),
  selected_reciter_id    TEXT REFERENCES reciters(id) ON DELETE SET NULL,
  hijri_offset_days      INTEGER NOT NULL DEFAULT 0 CHECK (hijri_offset_days BETWEEN -2 AND 2),
  time_format            TEXT NOT NULL DEFAULT '24h' CHECK (time_format IN ('12h','24h')),
  tasbih_haptics         INTEGER NOT NULL DEFAULT 1 CHECK (tasbih_haptics IN (0,1)),
  tasbih_sound           INTEGER NOT NULL DEFAULT 0 CHECK (tasbih_sound IN (0,1)),
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_user_preferences_active_location_id ON user_preferences(active_location_id);
CREATE INDEX idx_user_preferences_selected_reciter_id ON user_preferences(selected_reciter_id);

-- 7. surahs
CREATE TABLE surahs (
  number               INTEGER PRIMARY KEY CHECK (number BETWEEN 1 AND 114),
  name_arabic          TEXT NOT NULL,
  name_transliteration TEXT NOT NULL,
  name_translation_en  TEXT NOT NULL,
  name_translation_id  TEXT NOT NULL,
  revelation_place     TEXT NOT NULL CHECK (revelation_place IN ('makkah','madinah')),
  ayah_count           INTEGER NOT NULL CHECK (ayah_count BETWEEN 3 AND 286),
  bismillah_pre        INTEGER NOT NULL DEFAULT 1 CHECK (bismillah_pre IN (0,1)),
  start_juz            INTEGER NOT NULL CHECK (start_juz BETWEEN 1 AND 30),
  end_juz              INTEGER NOT NULL CHECK (end_juz BETWEEN 1 AND 30),
  CHECK (end_juz >= start_juz)
);
CREATE INDEX idx_surahs_revelation_place ON surahs(revelation_place);
CREATE INDEX idx_surahs_juz_range ON surahs(start_juz, end_juz);

-- 8. ayahs (id is rowid alias for ayahs_fts external content)
CREATE TABLE ayahs (
  id                    INTEGER PRIMARY KEY,
  surah_number          INTEGER NOT NULL REFERENCES surahs(number) ON DELETE RESTRICT,
  ayah_number           INTEGER NOT NULL CHECK (ayah_number BETWEEN 1 AND 286),
  global_ayah_index     INTEGER NOT NULL UNIQUE CHECK (global_ayah_index BETWEEN 1 AND 6236),
  juz                   INTEGER NOT NULL CHECK (juz BETWEEN 1 AND 30),
  hizb_quarter          INTEGER NOT NULL CHECK (hizb_quarter BETWEEN 1 AND 240),
  manzil                INTEGER NOT NULL CHECK (manzil BETWEEN 1 AND 7),
  page                  INTEGER NOT NULL CHECK (page BETWEEN 1 AND 604),
  ruku                  INTEGER NOT NULL CHECK (ruku BETWEEN 1 AND 556),
  sajdah                INTEGER NOT NULL DEFAULT 0 CHECK (sajdah IN (0,1)),
  text_uthmani          TEXT NOT NULL,
  text_simple           TEXT NOT NULL,
  transliteration_latin TEXT NOT NULL DEFAULT '',
  UNIQUE (surah_number, ayah_number)
);
CREATE INDEX idx_ayahs_juz_global ON ayahs(juz, global_ayah_index);
CREATE INDEX idx_ayahs_page_global ON ayahs(page, global_ayah_index);
CREATE INDEX idx_ayahs_hizb_quarter ON ayahs(hizb_quarter);

-- 9. translations (id is rowid alias for translations_fts external content)
CREATE TABLE translations (
  id                 INTEGER PRIMARY KEY,
  edition_key        TEXT NOT NULL,
  language           TEXT NOT NULL CHECK (language IN ('id','en')),
  global_ayah_index  INTEGER NOT NULL REFERENCES ayahs(global_ayah_index) ON DELETE CASCADE,
  text               TEXT NOT NULL,
  source_attribution TEXT NOT NULL,
  UNIQUE (edition_key, global_ayah_index)
);
CREATE INDEX idx_translations_global_ayah_index ON translations(global_ayah_index);
CREATE INDEX idx_translations_lang_edition ON translations(language, edition_key);

-- 10. bookmarks (polymorphic target_key validated in Repository layer)
CREATE TABLE bookmarks (
  id           TEXT PRIMARY KEY,
  entity_type  TEXT NOT NULL CHECK (entity_type IN ('ayah','dua','asma')),
  target_key   TEXT NOT NULL,
  folder_label TEXT NOT NULL DEFAULT 'default',
  note         TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (entity_type, target_key)
);
CREATE INDEX idx_bookmarks_entity_created ON bookmarks(entity_type, created_at DESC);
CREATE INDEX idx_bookmarks_folder_label ON bookmarks(folder_label);

-- 11. reading_progress
CREATE TABLE reading_progress (
  id                TEXT PRIMARY KEY,
  surah_number      INTEGER NOT NULL REFERENCES surahs(number) ON DELETE RESTRICT,
  ayah_number       INTEGER NOT NULL CHECK (ayah_number BETWEEN 1 AND 286),
  global_ayah_index INTEGER NOT NULL REFERENCES ayahs(global_ayah_index) ON DELETE RESTRICT,
  scroll_offset     REAL NOT NULL DEFAULT 0.0 CHECK (scroll_offset >= 0.0),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY (surah_number, ayah_number) REFERENCES ayahs(surah_number, ayah_number) ON DELETE RESTRICT
);
CREATE INDEX idx_reading_progress_surah_ayah ON reading_progress(surah_number, ayah_number);
CREATE INDEX idx_reading_progress_global_ayah_index ON reading_progress(global_ayah_index);
CREATE INDEX idx_reading_progress_updated_at ON reading_progress(updated_at DESC);

-- 12. audio_cache
CREATE TABLE audio_cache (
  id              TEXT PRIMARY KEY,
  reciter_id      TEXT REFERENCES reciters(id) ON DELETE CASCADE,
  scope_type      TEXT NOT NULL CHECK (scope_type IN ('surah','juz','ayah','adhan','dua','asma')),
  scope_key       TEXT NOT NULL,
  local_path      TEXT NOT NULL,
  size_bytes      INTEGER NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  checksum_sha256 TEXT CHECK (checksum_sha256 IS NULL OR length(checksum_sha256) = 64),
  download_status TEXT NOT NULL DEFAULT 'queued'
                  CHECK (download_status IN ('queued','downloading','paused','completed','failed')),
  progress_pct    INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (reciter_id, scope_type, scope_key),
  CHECK (
    (scope_type IN ('surah','juz','ayah') AND reciter_id IS NOT NULL)
    OR (scope_type IN ('adhan','dua','asma') AND reciter_id IS NULL)
  )
);
CREATE UNIQUE INDEX idx_audio_cache_non_reciter_unique
  ON audio_cache(scope_type, scope_key) WHERE reciter_id IS NULL;
CREATE INDEX idx_audio_cache_status_updated ON audio_cache(download_status, updated_at);
CREATE INDEX idx_audio_cache_scope ON audio_cache(scope_type, scope_key);

-- 13. dua_categories
CREATE TABLE dua_categories (
  id         INTEGER PRIMARY KEY,
  slug       TEXT NOT NULL UNIQUE,
  title_ar   TEXT NOT NULL,
  title_id   TEXT NOT NULL,
  title_en   TEXT NOT NULL,
  icon_name  TEXT NOT NULL DEFAULT 'book-open',
  sort_order INTEGER NOT NULL DEFAULT 0,
  item_count INTEGER NOT NULL DEFAULT 0 CHECK (item_count >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_dua_categories_sort_order ON dua_categories(sort_order);

-- 14. dua_items (id is rowid alias for duas_fts external content)
CREATE TABLE dua_items (
  id                 INTEGER PRIMARY KEY,
  category_id        INTEGER NOT NULL REFERENCES dua_categories(id) ON DELETE CASCADE,
  sort_order         INTEGER NOT NULL DEFAULT 0,
  title_id           TEXT NOT NULL,
  title_en           TEXT NOT NULL,
  text_arabic        TEXT NOT NULL,
  text_arabic_simple TEXT NOT NULL DEFAULT '',
  transliteration    TEXT NOT NULL DEFAULT '',
  translation_id     TEXT NOT NULL,
  translation_en     TEXT NOT NULL,
  reference_source   TEXT NOT NULL DEFAULT '',
  repeat_target      INTEGER NOT NULL DEFAULT 1 CHECK (repeat_target >= 1),
  audio_url          TEXT,
  audio_cache_id     TEXT REFERENCES audio_cache(id) ON DELETE SET NULL,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_dua_items_category_sort ON dua_items(category_id, sort_order);
CREATE INDEX idx_dua_items_audio_cache_id ON dua_items(audio_cache_id);

-- 15. tasbih_sessions
CREATE TABLE tasbih_sessions (
  id               TEXT PRIMARY KEY,
  preset_key       TEXT NOT NULL CHECK (preset_key IN ('subhanallah','alhamdulillah','allahuakbar','custom')),
  label            TEXT NOT NULL,
  current_count    INTEGER NOT NULL DEFAULT 0 CHECK (current_count >= 0),
  total_count      INTEGER NOT NULL DEFAULT 0 CHECK (total_count >= 0),
  target_count     INTEGER CHECK (target_count IS NULL OR target_count >= 1),
  completed_cycles INTEGER NOT NULL DEFAULT 0 CHECK (completed_cycles >= 0),
  started_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_tasbih_sessions_preset_updated ON tasbih_sessions(preset_key, updated_at DESC);
CREATE INDEX idx_tasbih_sessions_updated_at ON tasbih_sessions(updated_at DESC);

-- 16. asmaul_husna
CREATE TABLE asmaul_husna (
  number          INTEGER PRIMARY KEY CHECK (number BETWEEN 1 AND 99),
  text_arabic     TEXT NOT NULL,
  transliteration TEXT NOT NULL,
  meaning_id      TEXT NOT NULL,
  meaning_en      TEXT NOT NULL,
  explanation_id  TEXT NOT NULL DEFAULT '',
  explanation_en  TEXT NOT NULL DEFAULT '',
  quran_ref       TEXT NOT NULL DEFAULT '',
  audio_url       TEXT,
  audio_cache_id  TEXT REFERENCES audio_cache(id) ON DELETE SET NULL
);
CREATE INDEX idx_asmaul_husna_audio_cache_id ON asmaul_husna(audio_cache_id);

-- 17. hijri_events
CREATE TABLE hijri_events (
  id             TEXT PRIMARY KEY,
  hijri_month    INTEGER NOT NULL CHECK (hijri_month BETWEEN 1 AND 12),
  hijri_day      INTEGER NOT NULL CHECK (hijri_day BETWEEN 1 AND 30),
  duration_days  INTEGER NOT NULL DEFAULT 1 CHECK (duration_days BETWEEN 1 AND 30),
  title_id       TEXT NOT NULL,
  title_en       TEXT NOT NULL,
  description_id TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  category       TEXT NOT NULL CHECK (category IN ('major','fasting','remembrance'))
);
CREATE INDEX idx_hijri_events_month_day ON hijri_events(hijri_month, hijri_day);
CREATE INDEX idx_hijri_events_category ON hijri_events(category);

-- 18. ramadan_fast_logs
CREATE TABLE ramadan_fast_logs (
  id             TEXT PRIMARY KEY,
  hijri_year     INTEGER NOT NULL CHECK (hijri_year BETWEEN 1343 AND 1600),
  ramadan_day    INTEGER NOT NULL CHECK (ramadan_day BETWEEN 1 AND 30),
  gregorian_date TEXT NOT NULL CHECK (
                   length(gregorian_date) = 10
                   AND gregorian_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
                 ),
  status         TEXT NOT NULL DEFAULT 'none'
                 CHECK (status IN ('none','fasted','excused','missed','qada_done')),
  note           TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (hijri_year, ramadan_day)
);
CREATE INDEX idx_ramadan_fast_logs_gregorian_date ON ramadan_fast_logs(gregorian_date);
CREATE INDEX idx_ramadan_fast_logs_year_status ON ramadan_fast_logs(hijri_year, status);

-- 19. cached_places
CREATE TABLE cached_places (
  id             TEXT PRIMARY KEY,
  osm_type       TEXT NOT NULL CHECK (osm_type IN ('node','way','relation')),
  osm_id         INTEGER NOT NULL CHECK (osm_id > 0),
  category       TEXT NOT NULL CHECK (category IN ('mosque','halal_restaurant')),
  name           TEXT NOT NULL,
  latitude       REAL NOT NULL CHECK (latitude BETWEEN -90.0 AND 90.0),
  longitude      REAL NOT NULL CHECK (longitude BETWEEN -180.0 AND 180.0),
  address        TEXT,
  tags_json      TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(tags_json)),
  query_cell_key TEXT NOT NULL,
  fetched_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at     TEXT NOT NULL,
  UNIQUE (osm_type, osm_id),
  CHECK (expires_at > fetched_at)
);
CREATE INDEX idx_cached_places_cell_cat_exp ON cached_places(query_cell_key, category, expires_at);
CREATE INDEX idx_cached_places_expires_at ON cached_places(expires_at);
CREATE INDEX idx_cached_places_lat_lng ON cached_places(latitude, longitude);

-- =========================================================================
-- FTS5 VIRTUAL TABLES (4)
-- Rebuild any index after bulk seed or corruption recovery:
--   INSERT INTO <table>_fts(<table>_fts) VALUES('rebuild');
-- Verify integrity:
--   INSERT INTO <table>_fts(<table>_fts) VALUES('integrity-check');
-- =========================================================================

CREATE VIRTUAL TABLE ayahs_fts USING fts5(
  text_simple,
  transliteration_latin,
  content='ayahs',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE translations_fts USING fts5(
  text,
  edition_key UNINDEXED,
  language UNINDEXED,
  content='translations',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE duas_fts USING fts5(
  text_arabic_simple,
  transliteration,
  title_id,
  title_en,
  translation_id,
  translation_en,
  content='dua_items',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE VIRTUAL TABLE cities_fts USING fts5(
  name,
  ascii_name,
  alternate_names,
  country_name,
  admin1_name,
  content='cities',
  content_rowid='geoname_id',
  tokenize='unicode61 remove_diacritics 2'
);

-- =========================================================================
-- FTS5 SYNC TRIGGERS (12: 3 per FTS5 virtual table)
-- For bulk build-time seeding, insert base rows first (or drop triggers),
-- then execute INSERT INTO <table>_fts(<table>_fts) VALUES('rebuild').
-- =========================================================================

CREATE TRIGGER trg_ayahs_ai AFTER INSERT ON ayahs BEGIN
  INSERT INTO ayahs_fts(rowid, text_simple, transliteration_latin)
  VALUES (new.id, new.text_simple, new.transliteration_latin);
END;
CREATE TRIGGER trg_ayahs_ad AFTER DELETE ON ayahs BEGIN
  INSERT INTO ayahs_fts(ayahs_fts, rowid, text_simple, transliteration_latin)
  VALUES ('delete', old.id, old.text_simple, old.transliteration_latin);
END;
CREATE TRIGGER trg_ayahs_au AFTER UPDATE OF text_simple, transliteration_latin ON ayahs BEGIN
  INSERT INTO ayahs_fts(ayahs_fts, rowid, text_simple, transliteration_latin)
  VALUES ('delete', old.id, old.text_simple, old.transliteration_latin);
  INSERT INTO ayahs_fts(rowid, text_simple, transliteration_latin)
  VALUES (new.id, new.text_simple, new.transliteration_latin);
END;

CREATE TRIGGER trg_translations_ai AFTER INSERT ON translations BEGIN
  INSERT INTO translations_fts(rowid, text, edition_key, language)
  VALUES (new.id, new.text, new.edition_key, new.language);
END;
CREATE TRIGGER trg_translations_ad AFTER DELETE ON translations BEGIN
  INSERT INTO translations_fts(translations_fts, rowid, text, edition_key, language)
  VALUES ('delete', old.id, old.text, old.edition_key, old.language);
END;
CREATE TRIGGER trg_translations_au AFTER UPDATE OF text, edition_key, language ON translations BEGIN
  INSERT INTO translations_fts(translations_fts, rowid, text, edition_key, language)
  VALUES ('delete', old.id, old.text, old.edition_key, old.language);
  INSERT INTO translations_fts(rowid, text, edition_key, language)
  VALUES (new.id, new.text, new.edition_key, new.language);
END;

CREATE TRIGGER trg_dua_items_ai AFTER INSERT ON dua_items BEGIN
  INSERT INTO duas_fts(rowid, text_arabic_simple, transliteration, title_id, title_en, translation_id, translation_en)
  VALUES (new.id, new.text_arabic_simple, new.transliteration, new.title_id, new.title_en, new.translation_id, new.translation_en);
END;
CREATE TRIGGER trg_dua_items_ad AFTER DELETE ON dua_items BEGIN
  INSERT INTO duas_fts(duas_fts, rowid, text_arabic_simple, transliteration, title_id, title_en, translation_id, translation_en)
  VALUES ('delete', old.id, old.text_arabic_simple, old.transliteration, old.title_id, old.title_en, old.translation_id, old.translation_en);
END;
CREATE TRIGGER trg_dua_items_au AFTER UPDATE OF text_arabic_simple, transliteration, title_id, title_en, translation_id, translation_en ON dua_items BEGIN
  INSERT INTO duas_fts(duas_fts, rowid, text_arabic_simple, transliteration, title_id, title_en, translation_id, translation_en)
  VALUES ('delete', old.id, old.text_arabic_simple, old.transliteration, old.title_id, old.title_en, old.translation_id, old.translation_en);
  INSERT INTO duas_fts(rowid, text_arabic_simple, transliteration, title_id, title_en, translation_id, translation_en)
  VALUES (new.id, new.text_arabic_simple, new.transliteration, new.title_id, new.title_en, new.translation_id, new.translation_en);
END;

CREATE TRIGGER trg_cities_ai AFTER INSERT ON cities BEGIN
  INSERT INTO cities_fts(rowid, name, ascii_name, alternate_names, country_name, admin1_name)
  VALUES (new.geoname_id, new.name, new.ascii_name, new.alternate_names, new.country_name, new.admin1_name);
END;
CREATE TRIGGER trg_cities_ad AFTER DELETE ON cities BEGIN
  INSERT INTO cities_fts(cities_fts, rowid, name, ascii_name, alternate_names, country_name, admin1_name)
  VALUES ('delete', old.geoname_id, old.name, old.ascii_name, old.alternate_names, old.country_name, old.admin1_name);
END;
CREATE TRIGGER trg_cities_au AFTER UPDATE OF name, ascii_name, alternate_names, country_name, admin1_name ON cities BEGIN
  INSERT INTO cities_fts(cities_fts, rowid, name, ascii_name, alternate_names, country_name, admin1_name)
  VALUES ('delete', old.geoname_id, old.name, old.ascii_name, old.alternate_names, old.country_name, old.admin1_name);
  INSERT INTO cities_fts(rowid, name, ascii_name, alternate_names, country_name, admin1_name)
  VALUES (new.geoname_id, new.name, new.ascii_name, new.alternate_names, new.country_name, new.admin1_name);
END;
