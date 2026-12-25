# Third-Party Notices & Attributions — Muslim Pintar

## License Separation

Muslim Pintar's own source code is licensed under the **GNU General Public License v3.0 (GPL-3.0)** (see [`LICENSE`](./LICENSE)), copyright © 2026 Muslim Pintar Contributors.

Third-party datasets, external public APIs, reciter audio recordings, software libraries, and fonts are **not** relicensed under GPL-3.0. They remain governed by their respective upstream licenses, terms of use, and copyright holders listed below.

---

## Clean-Room Disclaimer

Muslim Pintar is an independent, clean-room, open-source rebuild focused on common daily worship features and UX workflows. It contains **zero** proprietary source code, branding, logos, icons, UI assets, screenshots, private API endpoints, or copyrighted copy from **any proprietary third-party Islamic application**.

---

## Third-Party Datasets, Content & Public APIs

| Resource | License / Terms | Required Attribution & Conditions |
| --- | --- | --- |
| **Tanzil Project** (`tanzil.net`) — Arabic Qur'an text (`quran-uthmani`, `quran-simple-clean`) | **CC BY 3.0** | Arabic text must remain **verbatim and unmodified** (no changes to letters or diacritics). Credit *Tanzil Project* and link to <https://tanzil.net>. |
| **Tanzil Auxiliary Transliteration & Translations** (`en.transliteration`, `id.indonesian` / Kemenag RI, `en.sahih` / Saheeh International) | **Tanzil Non-Commercial Terms** | **Non-commercial notice:** Tanzil-distributed translations and transliteration are restricted to **non-commercial** distribution and must remain verbatim with attribution to each translator and <https://tanzil.net>. Verify original publisher permissions before any commercial fork or redistribution. |
| **AlQuran.Cloud** (`api.alquran.cloud`, `cdn.islamic.network`) | Public API / Personal & Educational Use | Used for on-demand multi-edition text caching and optional audio streaming/download into app-private storage. Attribute *AlQuran.Cloud* and respect local caching guidelines. |
| **Quran Foundation / Quran.com API** (`api.quran.com/api/v4`) | Public API Terms (Attribution Required) | Documented primary chapter audio metadata/URL provider. Permits streaming and app-private offline storage with attribution to *Quran Foundation* and the respective reciter; no bulk public re-hosting. |
| **EveryAyah** (`everyayah.com`) | Community Open Repository | Fallback per-ayah MP3 streaming/download source. **Reciters and publishers retain all audio copyrights**; Muslim Pintar claims no ownership and caches files strictly inside app-private storage. |
| **GeoNames** (`geonames.org`) | **CC BY 4.0** | Offline city coordinates, alternate names, and IANA timezone lookup data. Attribute *GeoNames* (<https://www.geonames.org/>). |
| **OpenStreetMap (OSM) / Overpass API** (`overpass-api.de`, `overpass.kumi.systems`) | **ODbL 1.0** | Required notice: **`© OpenStreetMap contributors`** (<https://www.openstreetmap.org/copyright>). Respect fair-use limits: cache results locally (24h TTL), debounce requests, and use exponential backoff on HTTP `429`/`504`. Mosque/Halal results rely on community tags and are not independently certified. |
| **OpenStreetMap Nominatim** (`nominatim.openstreetmap.org`) | **ODbL 1.0** & OSMF Usage Policy | Optional online geocoding fallback. **Enter-submit only** (zero keystroke autocomplete), client throttle `>= 1.1s` per request, permanent local storage of chosen cities. |
| **OpenFreeMap** (`tiles.openfreemap.org`) | **ODbL 1.0** (OSM data) | Optional future vector tile style/source (not required in v1 offline SVG fallbacks). If enabled, honor bounded caching policy (max 3,000 tiles / 50 MB / 4 parallel requests). Never bulk-scrape `tile.openstreetmap.org`. |
| **Duas & Azkar (*Hisnul Muslim*) & Asmaul Husna Seeds** | Open Community References (MIT structuring) | Original *Hisnul Muslim* compilation credited to Sheikh Sa'eed al-Qahtani; verify individual translation and audio file licenses before bundling expanded packs. |

---

## Software & Libraries

Versions and licenses verified from installed `package.json` manifests:

| Package | Version | License | Notes |
| --- | --- | --- | --- |
| `adhan` | `4.4.6` | **MIT** | On-device astronomical prayer time calculation (Ameir Al-Zoubi) |
| `react` | `19.3.1` | **MIT** | UI library |
| `react-dom` | `19.3.1` | **MIT** | React DOM renderer |
| `react-router-dom` | `7.18.8` | **MIT** | Client-side routing |
| `zustand` | `5.1.1` | **MIT** | Lightweight client state store |
| `idb` | `8.0.4` | **ISC** | Promise-based IndexedDB wrapper (Jake Archibald) |
| `zod` | `3.25.76` | **MIT** | Runtime schema validation (Colin McDonnell) |
| `lucide-react` | `0.475.0` | **ISC** | UI icon set (Eric Fennis) |
| `tailwindcss` | `4.3.5` | **MIT** | Utility-first CSS framework |
| `vite` | `6.4.6` | **MIT** | Frontend build tool & dev server |
| `vitest` | `3.2.7` | **MIT** | Unit test runner |
| `typescript` | `5.9.3` | **Apache-2.0** | Build-time type checker (Microsoft Corp.) |

---

## Open-Source Fonts

Loaded via Google Fonts in `index.html`; all four families are distributed under the **SIL Open Font License 1.1 (SIL OFL 1.1)**:

- **Plus Jakarta Sans** — primary UI sans-serif font
- **JetBrains Mono** — tabular countdowns, numeric bearings, and technical readouts
- **Amiri** — Arabic Qur'an / Naskh display font
- **Scheherazade New** — Arabic vocalized script support font

---

## Notice for Redistributors

If you redistribute or fork Muslim Pintar:
1. Keep Muslim Pintar source changes under **GPL-3.0** and preserve [`LICENSE`](./LICENSE).
2. Keep this `THIRD_PARTY_NOTICES.md` file and in-app attributions (`S14` Settings → About & Licenses) intact.
3. Do **not** commercially redistribute Tanzil-sourced translations/transliteration without first obtaining appropriate publisher permissions.
