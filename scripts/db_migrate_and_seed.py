#!/usr/bin/env python3
"""Idempotent SQLite 3 + FTS5 migration and seed CLI for Muslim Pintar.

Usage:
  python scripts/db_migrate_and_seed.py --verify
  python scripts/db_migrate_and_seed.py --out path/to/muslim_pintar.db
"""

from __future__ import annotations

import argparse
import json
import re
import sqlite3
import sys
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
MIGRATION_PATH = ROOT_DIR / "migrations" / "001_initial_schema.sql"
DATA_DIR = ROOT_DIR / "src" / "data"

ARABIC_DIACRITICS_RE = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
TS_STRING_RE = re.compile(r"""(?P<quote>['"])(?P<body>(?:\\.|(?!\1).)*)(?P=quote)""")
TS_PROP_RE = re.compile(r"\b([A-Za-z_][A-Za-z0-9_]*)\s*:")


def strip_arabic_diacritics(text: str) -> str:
    """Normalize Arabic text for FTS5 indexing by removing harakat and tatweel."""
    return re.sub(r"\s+", " ", ARABIC_DIACRITICS_RE.sub("", text)).strip()


def unescape_ts_string(body: str) -> str:
    return (
        body.replace("\\'", "'")
        .replace('\\"', '"')
        .replace("\\n", "\n")
        .replace("\\t", "\t")
        .replace("\\\\", "\\")
    )


def extract_ts_array_block(source: str, export_name: str) -> str:
    """Extract the literal `[...]` array block for a named TypeScript export."""
    marker = f"export const {export_name}"
    start_idx = source.find(marker)
    if start_idx == -1:
        raise ValueError(f"Export `{export_name}` not found in TypeScript seed file.")
    eq_idx = source.find("=", start_idx)
    if eq_idx == -1:
        raise ValueError(f"Assignment for `{export_name}` not found.")
    arr_start = source.find("[", eq_idx)
    if arr_start == -1:
        raise ValueError(f"Array opening bracket for `{export_name}` not found.")

    depth = 0
    in_quote: str | None = None
    escaped = False
    for i in range(arr_start, len(source)):
        ch = source[i]
        if in_quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            continue
        if ch in ("'", '"'):
            in_quote = ch
        elif ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                return source[arr_start : i + 1]
    raise ValueError(f"Unclosed array block for `{export_name}`.")


def parse_ts_object_array(source: str, export_name: str) -> list[dict[str, Any]]:
    """Parse an array of simple flat TypeScript object literals into Python dicts."""
    block = extract_ts_array_block(source, export_name)
    objects: list[str] = []
    depth = 0
    obj_start = -1
    in_quote: str | None = None
    escaped = False
    in_line_comment = False
    in_block_comment = False

    i = 0
    length = len(block)
    while i < length:
        ch = block[i]
        nxt = block[i + 1] if i + 1 < length else ""
        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
            i += 1
            continue
        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue
        if in_quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            i += 1
            continue
        if ch == "/" and nxt == "/":
            in_line_comment = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_block_comment = True
            i += 2
            continue
        if ch in ("'", '"'):
            in_quote = ch
        elif ch == "{":
            if depth == 0:
                obj_start = i + 1
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0 and obj_start != -1:
                objects.append(block[obj_start:i])
                obj_start = -1
        i += 1

    records: list[dict[str, Any]] = []
    for raw_obj in objects:
        record: dict[str, Any] = {}
        pos = 0
        n = len(raw_obj)
        while pos < n:
            while pos < n and raw_obj[pos] in " \t\r\n,":
                pos += 1
            if pos >= n:
                break
            m_prop = TS_PROP_RE.match(raw_obj, pos)
            if not m_prop:
                pos += 1
                continue
            key = m_prop.group(1)
            pos = m_prop.end()
            while pos < n and raw_obj[pos] in " \t\r\n":
                pos += 1
            if pos >= n:
                break
            if raw_obj[pos] in ("'", '"'):
                m_str = TS_STRING_RE.match(raw_obj, pos)
                if not m_str:
                    raise ValueError(f"Invalid string literal for key `{key}` in `{export_name}`.")
                record[key] = unescape_ts_string(m_str.group("body"))
                pos = m_str.end()
            else:
                val_start = pos
                while pos < n and raw_obj[pos] not in ",\r\n":
                    pos += 1
                token = raw_obj[val_start:pos].strip()
                if token == "true":
                    record[key] = True
                elif token == "false":
                    record[key] = False
                elif token == "null":
                    record[key] = None
                else:
                    try:
                        record[key] = int(token)
                    except ValueError:
                        record[key] = float(token)
        if record:
            records.append(record)
    return records


def load_seed_datasets() -> dict[str, list[dict[str, Any]]]:
    cities_src = (DATA_DIR / "cities.ts").read_text(encoding="utf-8")
    quran_src = (DATA_DIR / "quranSeed.ts").read_text(encoding="utf-8")
    duas_src = (DATA_DIR / "duasSeed.ts").read_text(encoding="utf-8")
    asma_src = (DATA_DIR / "asmaulHusnaSeed.ts").read_text(encoding="utf-8")
    hijri_src = (DATA_DIR / "hijriEventsSeed.ts").read_text(encoding="utf-8")

    return {
        "cities": parse_ts_object_array(cities_src, "CITIES_SEED"),
        "surahs": parse_ts_object_array(quran_src, "SURAHS_SEED"),
        "juz_index": parse_ts_object_array(quran_src, "JUZ_INDEX_SEED"),
        "ayahs": parse_ts_object_array(quran_src, "SEEDED_AYAHS"),
        "reciters": parse_ts_object_array(quran_src, "RECITERS_SEED"),
        "dua_categories": parse_ts_object_array(duas_src, "DUA_CATEGORIES_SEED"),
        "duas": parse_ts_object_array(duas_src, "DUAS_SEED"),
        "asmaul_husna": parse_ts_object_array(asma_src, "ASMAUL_HUSNA_SEED"),
        "hijri_events": parse_ts_object_array(hijri_src, "HIJRI_EVENTS_SEED"),
    }


def resolve_juz(
    surah_number: int,
    ayah_number: int,
    juz_index: list[dict[str, Any]],
) -> int:
    key = (surah_number, ayah_number)
    for entry in juz_index:
        start_key = (int(entry["startSurah"]), int(entry["startAyah"]))
        end_key = (int(entry["endSurah"]), int(entry["endAyah"]))
        if start_key <= key <= end_key:
            return int(entry["juz"])
    return 1


def known_mushaf_page(surah_number: int, ayah_number: int) -> int:
    if surah_number == 1:
        return 1
    if surah_number == 2 and ayah_number == 255:
        return 42
    if surah_number == 18:
        return 293 if ayah_number <= 5 else 304
    if surah_number == 36:
        return 440
    if surah_number == 67:
        return 562
    if surah_number in (112, 113, 114):
        return 604
    return 1


def apply_migrations(conn: sqlite3.Connection) -> None:
    has_migrations = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'"
    ).fetchone()
    if has_migrations:
        applied = conn.execute(
            "SELECT 1 FROM schema_migrations WHERE version = 1"
        ).fetchone()
        if applied:
            conn.execute("PRAGMA foreign_keys = ON;")
            return

    schema_sql = MIGRATION_PATH.read_text(encoding="utf-8")
    conn.executescript(schema_sql)
    # executescript resets connection state in Python sqlite3; enforce FK on every connection.
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute(
        "INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (1, '001_initial_schema')"
    )
    conn.commit()


def seed_database(conn: sqlite3.Connection, datasets: dict[str, list[dict[str, Any]]]) -> None:
    conn.execute("PRAGMA foreign_keys = ON;")

    cities = datasets["cities"]
    surahs = datasets["surahs"]
    juz_index = datasets["juz_index"]
    ayahs = datasets["ayahs"]
    reciters = datasets["reciters"]
    dua_categories = datasets["dua_categories"]
    duas = datasets["duas"]
    asmaul_husna = datasets["asmaul_husna"]
    hijri_events = datasets["hijri_events"]

    # 1. Cities
    for c in cities:
        name = str(c["name"])
        ascii_name = name.encode("ascii", "ignore").decode("ascii") or name
        conn.execute(
            """
            INSERT INTO cities (
              geoname_id, name, ascii_name, alternate_names,
              country_code, country_name, admin1_name,
              latitude, longitude, elevation_m, population, timezone_iana
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(geoname_id) DO UPDATE SET
              name = excluded.name,
              ascii_name = excluded.ascii_name,
              alternate_names = excluded.alternate_names,
              country_code = excluded.country_code,
              country_name = excluded.country_name,
              admin1_name = excluded.admin1_name,
              latitude = excluded.latitude,
              longitude = excluded.longitude,
              elevation_m = excluded.elevation_m,
              population = excluded.population,
              timezone_iana = excluded.timezone_iana
            """,
            (
                int(c["geonameId"]),
                name,
                ascii_name,
                f"{name} {c['admin1Name']} {c['countryName']}".strip(),
                str(c["countryCode"]),
                str(c["countryName"]),
                str(c["admin1Name"]),
                float(c["latitude"]),
                float(c["longitude"]),
                0.0,
                0,
                str(c["timezoneIana"]),
            ),
        )

    # 2. Default active location (Jakarta) & Kemenag calculation config
    jakarta = next(
        (c for c in cities if int(c["geonameId"]) == 1642911),
        cities[0],
    )
    default_loc_id = f"city-{int(jakarta['geonameId'])}"
    existing_active = conn.execute(
        "SELECT id FROM locations WHERE is_active = 1"
    ).fetchone()
    if existing_active is None:
        conn.execute(
            """
            INSERT OR IGNORE INTO locations (
              id, label, country_code, latitude, longitude, elevation_m,
              timezone_iana, source, is_active
            ) VALUES (?, ?, ?, ?, ?, 0.0, ?, 'offline_city', 1)
            """,
            (
                default_loc_id,
                str(jakarta["name"]),
                str(jakarta["countryCode"]),
                float(jakarta["latitude"]),
                float(jakarta["longitude"]),
                str(jakarta["timezoneIana"]),
            ),
        )
    else:
        default_loc_id = str(existing_active[0])

    default_offsets = json.dumps(
        {
            "imsak": 0,
            "fajr": 0,
            "sunrise": 0,
            "dhuhr": 0,
            "asr": 0,
            "maghrib": 0,
            "isha": 0,
        }
    )
    default_alerts = json.dumps(
        {
            "imsak": {"mode": "tone", "soundId": "default-tone", "preAlertMin": 0},
            "fajr": {"mode": "adhan", "soundId": "default-adhan", "preAlertMin": 10},
            "sunrise": {"mode": "silent", "soundId": "default-tone", "preAlertMin": 0},
            "dhuhr": {"mode": "adhan", "soundId": "default-adhan", "preAlertMin": 0},
            "asr": {"mode": "adhan", "soundId": "default-adhan", "preAlertMin": 0},
            "maghrib": {"mode": "adhan", "soundId": "default-adhan", "preAlertMin": 5},
            "isha": {"mode": "adhan", "soundId": "default-adhan", "preAlertMin": 0},
        }
    )
    conn.execute(
        """
        INSERT OR IGNORE INTO prayer_calculation_configs (
          id, location_id, method_id, asr_madhhab, high_latitude_rule,
          offsets_json, per_prayer_alerts_json
        ) VALUES (?, ?, 'kemenag', 'shafi', 'middle_of_night', ?, ?)
        """,
        (f"pc-{default_loc_id}", default_loc_id, default_offsets, default_alerts),
    )

    # 3. Reciters (4)
    for r in reciters:
        conn.execute(
            """
            INSERT INTO reciters (
              id, slug, display_name, style, bitrate_kbps,
              source_provider, base_url_template, license_attribution, is_bundled
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              slug = excluded.slug,
              display_name = excluded.display_name,
              style = excluded.style,
              bitrate_kbps = excluded.bitrate_kbps,
              source_provider = excluded.source_provider,
              base_url_template = excluded.base_url_template,
              license_attribution = excluded.license_attribution,
              is_bundled = excluded.is_bundled
            """,
            (
                str(r["id"]),
                str(r["slug"]),
                str(r["displayName"]),
                str(r["style"]),
                int(r["bitrateKbps"]),
                str(r["sourceProvider"]),
                str(r["baseUrlTemplate"]),
                str(r["licenseAttribution"]),
                1 if r["isBundled"] else 0,
            ),
        )

    # 4. Singleton user preferences (id = 1)
    conn.execute(
        """
        INSERT OR IGNORE INTO user_preferences (
          id, language, theme, onboarding_completed, active_location_id,
          quran_script, show_transliteration, show_translation,
          translation_edition_id, arabic_font_scale, translation_font_scale,
          reader_mode, selected_reciter_id, hijri_offset_days, time_format,
          tasbih_haptics, tasbih_sound
        ) VALUES (
          1, 'id', 'system', 0, ?,
          'uthmani', 1, 1,
          'id.kemenag', 1.0, 1.0,
          'list', 'ar.alafasy', 0, '24h',
          1, 0
        )
        """,
        (default_loc_id,),
    )

    # 5. Surahs (114) & cumulative global ayah offsets
    surah_offsets: dict[int, int] = {}
    running = 0
    for s in sorted(surahs, key=lambda item: int(item["number"])):
        num = int(s["number"])
        surah_offsets[num] = running
        running += int(s["ayahCount"])
        conn.execute(
            """
            INSERT INTO surahs (
              number, name_arabic, name_transliteration, name_translation_en,
              name_translation_id, revelation_place, ayah_count, bismillah_pre,
              start_juz, end_juz
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(number) DO UPDATE SET
              name_arabic = excluded.name_arabic,
              name_transliteration = excluded.name_transliteration,
              name_translation_en = excluded.name_translation_en,
              name_translation_id = excluded.name_translation_id,
              revelation_place = excluded.revelation_place,
              ayah_count = excluded.ayah_count,
              bismillah_pre = excluded.bismillah_pre,
              start_juz = excluded.start_juz,
              end_juz = excluded.end_juz
            """,
            (
                num,
                str(s["nameArabic"]),
                str(s["nameTransliteration"]),
                str(s["nameTranslationEn"]),
                str(s["nameTranslationId"]),
                str(s["revelationPlace"]),
                int(s["ayahCount"]),
                1 if s["bismillahPre"] else 0,
                int(s["startJuz"]),
                int(s["endJuz"]),
            ),
        )

    # 6. Seeded ayahs + ID & EN translations
    for idx, a in enumerate(ayahs, start=1):
        surah_num = int(a["surahNumber"])
        ayah_num = int(a["ayahNumber"])
        global_index = surah_offsets[surah_num] + ayah_num
        juz = resolve_juz(surah_num, ayah_num, juz_index)
        page = known_mushaf_page(surah_num, ayah_num)
        hizb_quarter = min(240, max(1, (juz - 1) * 8 + 1))
        manzil = min(7, max(1, ((juz - 1) // 4) + 1))
        ruku = min(556, max(1, idx))
        text_simple = str(a["textSimple"])

        conn.execute(
            """
            INSERT INTO ayahs (
              id, surah_number, ayah_number, global_ayah_index,
              juz, hizb_quarter, manzil, page, ruku, sajdah,
              text_uthmani, text_simple, transliteration_latin
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              surah_number = excluded.surah_number,
              ayah_number = excluded.ayah_number,
              global_ayah_index = excluded.global_ayah_index,
              juz = excluded.juz,
              hizb_quarter = excluded.hizb_quarter,
              manzil = excluded.manzil,
              page = excluded.page,
              ruku = excluded.ruku,
              sajdah = excluded.sajdah,
              text_uthmani = excluded.text_uthmani,
              text_simple = excluded.text_simple,
              transliteration_latin = excluded.transliteration_latin
            """,
            (
                global_index,
                surah_num,
                ayah_num,
                global_index,
                juz,
                hizb_quarter,
                manzil,
                page,
                ruku,
                str(a["textUthmani"]),
                text_simple,
                str(a["transliteration"]),
            ),
        )

        # Deterministic translation IDs for idempotent re-seeding
        id_row_id = global_index * 2 - 1
        en_row_id = global_index * 2
        conn.execute(
            """
            INSERT INTO translations (
              id, edition_key, language, global_ayah_index, text, source_attribution
            ) VALUES (?, 'id.kemenag', 'id', ?, ?, 'Kemenag RI (Bundled Seed)')
            ON CONFLICT(id) DO UPDATE SET
              edition_key = excluded.edition_key,
              language = excluded.language,
              global_ayah_index = excluded.global_ayah_index,
              text = excluded.text,
              source_attribution = excluded.source_attribution
            """,
            (id_row_id, global_index, str(a["translationId"])),
        )
        conn.execute(
            """
            INSERT INTO translations (
              id, edition_key, language, global_ayah_index, text, source_attribution
            ) VALUES (?, 'en.sahih', 'en', ?, ?, 'Public English Reference (Bundled Seed)')
            ON CONFLICT(id) DO UPDATE SET
              edition_key = excluded.edition_key,
              language = excluded.language,
              global_ayah_index = excluded.global_ayah_index,
              text = excluded.text,
              source_attribution = excluded.source_attribution
            """,
            (en_row_id, global_index, str(a["translationEn"])),
        )

    # 7. Dua categories (6) & dua items
    slug_to_cat_id: dict[str, int] = {}
    for cat in dua_categories:
        cat_id = int(cat["id"])
        slug = str(cat["slug"])
        slug_to_cat_id[slug] = cat_id
        conn.execute(
            """
            INSERT INTO dua_categories (
              id, slug, title_ar, title_id, title_en, icon_name, sort_order, item_count
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
            ON CONFLICT(id) DO UPDATE SET
              slug = excluded.slug,
              title_ar = excluded.title_ar,
              title_id = excluded.title_id,
              title_en = excluded.title_en,
              icon_name = excluded.icon_name,
              sort_order = excluded.sort_order
            """,
            (
                cat_id,
                slug,
                str(cat["titleAr"]),
                str(cat["titleId"]),
                str(cat["titleEn"]),
                str(cat["iconName"]),
                int(cat["sortOrder"]),
            ),
        )

    for idx, d in enumerate(duas, start=1):
        cat_id = slug_to_cat_id[str(d["categoryId"])]
        text_ar = str(d["textArabic"])
        text_ar_simple = strip_arabic_diacritics(text_ar)
        conn.execute(
            """
            INSERT INTO dua_items (
              id, category_id, sort_order, title_id, title_en,
              text_arabic, text_arabic_simple, transliteration,
              translation_id, translation_en, reference_source, repeat_target
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              category_id = excluded.category_id,
              sort_order = excluded.sort_order,
              title_id = excluded.title_id,
              title_en = excluded.title_en,
              text_arabic = excluded.text_arabic,
              text_arabic_simple = excluded.text_arabic_simple,
              transliteration = excluded.transliteration,
              translation_id = excluded.translation_id,
              translation_en = excluded.translation_en,
              reference_source = excluded.reference_source,
              repeat_target = excluded.repeat_target
            """,
            (
                idx,
                cat_id,
                int(d["sortOrder"]),
                str(d["titleId"]),
                str(d["titleEn"]),
                text_ar,
                text_ar_simple,
                str(d["transliteration"]),
                str(d["translationId"]),
                str(d["translationEn"]),
                str(d["referenceSource"]),
                int(d["repeatTarget"]),
            ),
        )

    conn.execute(
        """
        UPDATE dua_categories
        SET item_count = (
          SELECT COUNT(*) FROM dua_items WHERE dua_items.category_id = dua_categories.id
        )
        """
    )

    # 8. Asmaul Husna (99)
    for item in asmaul_husna:
        conn.execute(
            """
            INSERT INTO asmaul_husna (
              number, text_arabic, transliteration,
              meaning_id, meaning_en, explanation_id, explanation_en, quran_ref
            ) VALUES (?, ?, ?, ?, ?, ?, ?, '')
            ON CONFLICT(number) DO UPDATE SET
              text_arabic = excluded.text_arabic,
              transliteration = excluded.transliteration,
              meaning_id = excluded.meaning_id,
              meaning_en = excluded.meaning_en,
              explanation_id = excluded.explanation_id,
              explanation_en = excluded.explanation_en,
              quran_ref = excluded.quran_ref
            """,
            (
                int(item["number"]),
                str(item["textArabic"]),
                str(item["transliteration"]),
                str(item["meaningId"]),
                str(item["meaningEn"]),
                str(item["reflectionId"]),
                str(item["reflectionEn"]),
            ),
        )

    # 9. Hijri events (16)
    for ev in hijri_events:
        conn.execute(
            """
            INSERT INTO hijri_events (
              id, hijri_month, hijri_day, duration_days,
              title_id, title_en, description_id, description_en, category
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              hijri_month = excluded.hijri_month,
              hijri_day = excluded.hijri_day,
              duration_days = excluded.duration_days,
              title_id = excluded.title_id,
              title_en = excluded.title_en,
              description_id = excluded.description_id,
              description_en = excluded.description_en,
              category = excluded.category
            """,
            (
                str(ev["id"]),
                int(ev["hijriMonth"]),
                int(ev["hijriDay"]),
                int(ev["durationDays"]),
                str(ev["titleId"]),
                str(ev["titleEn"]),
                str(ev["descriptionId"]),
                str(ev["descriptionEn"]),
                str(ev["category"]),
            ),
        )

    conn.commit()


def rebuild_fts(conn: sqlite3.Connection) -> None:
    for fts_table in ("ayahs_fts", "translations_fts", "duas_fts", "cities_fts"):
        conn.execute(f"INSERT INTO {fts_table}({fts_table}) VALUES('rebuild')")
    conn.commit()


def verify_database(conn: sqlite3.Connection, datasets: dict[str, list[dict[str, Any]]]) -> None:
    # 1. Foreign key integrity check
    fk_errors = conn.execute("PRAGMA foreign_key_check").fetchall()
    if fk_errors:
        raise RuntimeError(f"Foreign key violations detected: {fk_errors}")

    # 2. Structural counts
    base_tables = conn.execute(
        """
        SELECT name FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
          AND name NOT LIKE '%_fts%'
        ORDER BY name
        """
    ).fetchall()
    fts_tables = conn.execute(
        """
        SELECT name FROM sqlite_master
        WHERE type = 'table' AND name LIKE '%_fts'
        ORDER BY name
        """
    ).fetchall()
    explicit_indexes = conn.execute(
        """
        SELECT name FROM sqlite_master
        WHERE type = 'index' AND name NOT LIKE 'sqlite_%'
        ORDER BY name
        """
    ).fetchall()
    triggers = conn.execute(
        "SELECT name FROM sqlite_master WHERE type = 'trigger' ORDER BY name"
    ).fetchall()

    # 3. FTS5 integrity checks
    for fts_table in ("ayahs_fts", "translations_fts", "duas_fts", "cities_fts"):
        conn.execute(f"INSERT INTO {fts_table}({fts_table}) VALUES('integrity-check')")

    # 4. Live FTS5 MATCH queries (normalized Arabic, ID, EN, Dua, City)
    checks = [
        (
            "arabic_ayahs",
            "SELECT COUNT(*) FROM ayahs_fts WHERE ayahs_fts MATCH ?",
            ("الرحمن",),
        ),
        (
            "id_translations",
            "SELECT COUNT(*) FROM translations_fts WHERE translations_fts MATCH ? AND language = 'id'",
            ("Pengasih",),
        ),
        (
            "en_translations",
            "SELECT COUNT(*) FROM translations_fts WHERE translations_fts MATCH ? AND language = 'en'",
            ("Merciful",),
        ),
        (
            "duas_search",
            "SELECT COUNT(*) FROM duas_fts WHERE duas_fts MATCH ?",
            ("Istighfar",),
        ),
        (
            "cities_search",
            "SELECT COUNT(*) FROM cities_fts WHERE cities_fts MATCH ?",
            ("Jakarta",),
        ),
    ]
    match_counts: dict[str, int] = {}
    for label, query, params in checks:
        count = int(conn.execute(query, params).fetchone()[0])
        if count < 1:
            raise RuntimeError(f"FTS5 query `{label}` returned 0 rows.")
        match_counts[label] = count

    # 5. Re-seed idempotency check
    before_counts = {
        tbl: int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
        for tbl in (
            "schema_migrations",
            "locations",
            "cities",
            "prayer_calculation_configs",
            "reciters",
            "user_preferences",
            "surahs",
            "ayahs",
            "translations",
            "dua_categories",
            "dua_items",
            "asmaul_husna",
            "hijri_events",
        )
    }
    seed_database(conn, datasets)
    rebuild_fts(conn)
    after_counts = {
        tbl: int(conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0])
        for tbl in before_counts
    }
    if before_counts != after_counts:
        raise RuntimeError(
            f"Idempotency check failed: before={before_counts}, after={after_counts}"
        )

    print("OK: SQLite migration + seed + FTS5 verification passed")
    print(
        f"Schema objects: base_tables={len(base_tables)}, "
        f"fts_tables={len(fts_tables)}, "
        f"explicit_indexes={len(explicit_indexes)}, "
        f"triggers={len(triggers)}"
    )
    print("Row counts:")
    for tbl, count in after_counts.items():
        print(f"  - {tbl}: {count}")
    print("FTS5 MATCH hits:")
    for label, count in match_counts.items():
        print(f"  - {label}: {count}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Apply Muslim Pintar SQLite schema migration, seed data, and rebuild FTS5 indexes."
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument(
        "--verify",
        action="store_true",
        help="Run migration, seeding, FK check, FTS5 integrity & MATCH checks in :memory:.",
    )
    group.add_argument(
        "--out",
        type=Path,
        help="Write/update an idempotent SQLite database file at the given path.",
    )
    args = parser.parse_args()

    if not MIGRATION_PATH.exists():
        print(f"ERROR: Migration file not found: {MIGRATION_PATH}", file=sys.stderr)
        return 1

    datasets = load_seed_datasets()

    if args.verify:
        conn = sqlite3.connect(":memory:")
        try:
            apply_migrations(conn)
            seed_database(conn, datasets)
            rebuild_fts(conn)
            verify_database(conn, datasets)
        finally:
            conn.close()
        return 0

    out_path: Path = args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(out_path))
    try:
        apply_migrations(conn)
        seed_database(conn, datasets)
        rebuild_fts(conn)
        verify_database(conn, datasets)
        print(f"Database written to: {out_path}")
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
