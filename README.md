<div align="center">

<img src="docs/assets/hero-banner.svg" alt="Muslim Pintar — A calm, free, ad-free, offline-first daily worship companion" width="100%" />

**A calm, free, ad-free, tracker-free, offline-first daily worship companion — open-source under GPL-3.0.**

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0-061a33?style=flat-square&logo=gnu&logoColor=eac248" alt="License: GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Platform-Android%20%C2%B7%20iOS%20%C2%B7%20Web%20%C2%B7%20Desktop-005ea3?style=flat-square" alt="Platform: Android, iOS, Web, Desktop" />
  <img src="https://img.shields.io/badge/WCAG%202.1%20AA-0%20Violations-0a2a52?style=flat-square&logo=accessibility&logoColor=eac248" alt="WCAG 2.1 AA: 0 Violations" />
  <img src="https://img.shields.io/badge/Tests-46%20Unit%20%C2%B7%2016%20E2E-005ea3?style=flat-square" alt="Tests: 46 Unit · 16 E2E" />
  <img src="https://img.shields.io/badge/Ads%20%26%20Trackers-Zero-061a33?style=flat-square&labelColor=0a2a52&color=eac248" alt="Ads & Trackers: Zero" />
  <a href="https://github.com/SKYLINE28/muslim-pintar/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/SKYLINE28/muslim-pintar/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="https://github.com/SKYLINE28/muslim-pintar/releases"><img src="https://img.shields.io/github/v/release/SKYLINE28/muslim-pintar?include_prereleases&style=flat-square&color=005ea3" alt="Latest Release" /></a>
</p>

<p>
  <a href="#features">Features</a> &middot;
  <a href="#screenshots">Screenshots</a> &middot;
  <a href="#download--platforms">Download</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#build-from-source">Build Mobile</a> &middot;
  <a href="#privacy-disclaimer--license">Privacy</a> &middot;
  <a href="#localization--contributing">Contributing</a>
</p>

</div>

---

## Why Muslim Pintar?

Daily worship tools should feel quiet, trustworthy, and respectful of your focus. **Muslim Pintar** is built around five commitments:

- **Zero ads & zero pop-ups** — no banner slots, interstitials, or third-party ad networks.
- **Zero paywalls & zero accounts** — every feature is available immediately without sign-in or subscriptions.
- **Zero trackers & zero telemetry** — no analytics SDKs, fingerprinting, or background location profiling.
- **Offline-first by design** — astronomical prayer times, Qibla bearings, Tasbih, Hijri dates, Asmaul Husna, and cached Qur'an surahs run directly on your device.
- **Transparent & open-source** — GPL-3.0 code, verifiable attribution notices, and clean-room architecture.

---

## Features

| Area | What Is Included |
| :--- | :--- |
| **Daily Prayer & Adhan** | On-device astronomical calculations via [`adhan`](https://github.com/batoulapps/adhan-js) across **16 calculation methods** (including Kemenag RI, JAKIM, Diyanet, MWL, ISNA, Umm al-Qura, and custom angles), Shafi / Hanafi Asr schools, high-latitude rules, per-prayer minute offsets, live countdown, and alert mode toggles. |
| **Al-Qur'an & Audio** | Complete index of **114 Surahs and 30 Juz**, Verse-by-Verse and Mushaf reading modes, verbatim Arabic text (`quran-uthmani` / `quran-simple-clean`), transliteration, Indonesian & English translations, bookmarks, Last Read resume, plus **4 attributed reciters** with streaming, sleep timer, playback speed, and SHA-256 verified offline caching. |
| **Qibla Compass** | Live magnetometer compass where supported, plus automatic **True-North bearing**, Haversine distance to the Ka'bah, and a **great-circle SVG fallback** for desktops and devices without compass sensors. |
| **Duas & Azkar** | Categorized supplications (*Hisnul Muslim* structure) with Arabic script, transliteration, bilingual translations, repeat counters, and offline **1080×1350 PNG share cards**. |
| **Digital Tasbih** | Preset targets (`33`, `99`, `100`, unlimited) and custom dhikr phrases, optional haptic and synthesized soft-click audio feedback, keyboard shortcuts (`Space` / `Enter`), session history, and a **5-second Undo** after reset. |
| **Hijri Calendar** | Dynamic Hijri-Gregorian calendar with `-2` to `+2` day moon-sighting offset, calculated Eid dates, and clear Maghrib sunset rollover indicator. |
| **99 Names (Asmaul Husna)** | Complete bilingual collection of all 99 Names with Arabic calligraphy, meanings, reflections, search, and favorites. |
| **Ramadan Tracker & Imsakiyah** | Live countdown to Ramadan, Sahur/Imsak and Iftar/Maghrib timers, **printable 30-day Imsakiyah table**, daily fasting status log (`Fast`, `Excused`, `Missed`, `Qada`), and personal notes stored locally. |
| **Mosque & Halal Finder** | Radius search (`1`–`10 km`) powered by **OpenStreetMap / Overpass API** with 24-hour local caching, relative radar diagram, and direct map/directions links. Clearly flags community-tag limits. |
| **Privacy & Accessibility** | Validated JSON backup export & import (capped at 5 MiB), cache storage manager, one-click local data wipe, **Light / Night / High-Contrast** themes, **Indonesian (`id`) & English (`en`)** UI, keyboard navigation, and **0 WCAG 2.1 AA violations** audited with Playwright + Axe. |

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/home-dashboard.png" alt="Muslim Pintar Home Dashboard showing next prayer countdown, daily schedule, Maghrib Hijri rollover notice, quick actions, and Verse of the Day" width="100%" />
      <br />
      <sub><strong>Home Dashboard</strong> — Live prayer countdown, daily schedule, Maghrib Hijri rollover, quick actions, and Verse of the Day.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/quran-reader.png" alt="Muslim Pintar Al-Qur'an Reader displaying Surah Al-Fatihah with Arabic text, transliteration, translation, Mushaf toggle, and audio controls" width="100%" />
      <br />
      <sub><strong>Al-Qur'an Reader</strong> — Verse-by-Verse &amp; Mushaf views, audio playback, offline download, and bookmarking.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/qibla-compass.png" alt="Muslim Pintar Qibla Compass screen displaying True-North bearing, distance to the Ka'bah, and great-circle SVG diagram" width="100%" />
      <br />
      <sub><strong>Qibla Compass &amp; Bearing Fallback</strong> — Live compass on mobile plus True-North bearing and great-circle SVG diagram on desktop.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/tasbih.png" alt="Muslim Pintar Digital Tasbih counter with preset dhikr tabs, target ring, haptic and click sound toggles, and session history" width="100%" />
      <br />
      <sub><strong>Digital Tasbih</strong> — Preset/custom targets, tactile &amp; audio feedback, keyboard support, and local session history.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/ramadan-imsakiyah.png" alt="Muslim Pintar Ramadan Tracker and 30-day Imsakiyah table with Sahur and Iftar countdowns and daily fasting progress" width="100%" />
      <br />
      <sub><strong>Ramadan &amp; Imsakiyah</strong> — Sahur/Iftar countdowns, printable 30-day schedule, and private fasting/Qada tracker.</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/mosque-halal-finder.png" alt="Muslim Pintar Mosque and Halal Finder with radius filters, OpenStreetMap disclaimer banner, radar view, and sample entries" width="100%" />
      <br />
      <sub><strong>Mosque &amp; Halal Finder</strong> — OpenStreetMap radius search with radar view and explicit community-tag disclaimer <em>(sample entries shown)</em>.</sub>
    </td>
  </tr>
</table>

---

## Download & Platforms

| Platform | Status | Download / Install |
| :--- | :--- | :--- |
| **Android (APK)** | Automated CI Release | Download the latest `.apk` from [**GitHub Releases**](https://github.com/SKYLINE28/muslim-pintar/releases) (automatically built by `.github/workflows/release-android.yml` on `v*` tags; Google Play `.aab` planned for v1.0). |
| **Web / PWA** | Live via GitHub Pages | Open `https://SKYLINE28.github.io/muslim-pintar/` (deployed automatically from `main` via `.github/workflows/deploy-pages.yml`). |
| **iOS** | Source Build / Roadmap | Build via Capacitor + Xcode on macOS (see [Build from Source](#build-from-source)); TestFlight & App Store planned for v1.0. |
| **Desktop (Windows / macOS / Linux)** | Roadmap (Scaffolded) | Tauri v2 configuration lives in [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json); signed desktop installers are planned for a future release. |

---

## Tech Stack

- **UI & Routing:** React `19`, TypeScript `5`, Vite `6`, Tailwind CSS `4`, React Router `7`, Lucide Icons
- **State, Storage & Validation:** Zustand `5`, IndexedDB via `idb` `8`, Zod `3` (strict backup validation)
- **Domain Engines:** [`adhan`](https://github.com/batoulapps/adhan-js) `4` (local prayer times & Qibla math), pure TypeScript Hijri / Ramadan / Tasbih / Share Card utilities
- **Mobile & Desktop Shells:** Capacitor `7` (`android/` & iOS target, `org.muslimpintar.app`) + Tauri v2 scaffold (`src-tauri/`)
- **Testing & Verification:** Vitest `3` (unit & integration), Playwright + `@axe-core/playwright` (E2E & WCAG 2.1 AA), Python SQLite 3 + FTS5 schema verifier (`scripts/db_migrate_and_seed.py`)
- **Typography:** Plus Jakarta Sans, JetBrains Mono, Amiri, and Scheherazade New (all SIL OFL 1.1)

---

## Build from Source

### Prerequisites

- **Node.js** `20+` LTS (CI uses Node `22`) and `npm`
- **Python** `3.10+` — on **Windows**, always run **`python`** (not `python3`)
- **Android builds:** JDK **`21`** (required by Capacitor 7 / Android Gradle Plugin `8.7.2`) and Android SDK (`compileSdk 35`, `minSdk 23`)
- **iOS builds:** macOS with Xcode & CocoaPods

> **Windows PowerShell tip:** All scripts in `package.json` invoke local binaries directly (`node node_modules/...`), so `npm run` commands work safely even if your workspace path contains `&`. Quote full paths when passing them manually to PowerShell commands.

### Web Development & Verification

```powershell
# 1. Install dependencies
npm ci

# 2. Start local dev server
npm run dev

# 3. Verify types, unit tests, DB seed schema, and production build
npm run typecheck
npm run test
npm run db:verify
npm run build

# 4. Run Playwright E2E + Axe accessibility checks (optional local browser)
npm run test:e2e
```

### Android APK (Capacitor 7)

```powershell
npm run build
npm run cap:sync:android
cd android
# macOS / Linux: ./gradlew assembleDebug
.\gradlew.bat assembleDebug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
To open the project in Android Studio:

```powershell
npm run cap:android
```

Signed release builds in GitHub Actions (`.github/workflows/release-android.yml`) automatically run when `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` are configured in repository Secrets.

### iOS (Capacitor 7, macOS only)

```bash
npm ci
npm run build
npm run cap:sync
npm run cap:ios
```

Inside Xcode, select your Apple Developer Team, configure signing, and archive for a real device or TestFlight.

---

## Localization & Contributing

Muslim Pintar currently ships **Indonesian (`id`)** and **English (`en`)** in [`src/i18n/translations.ts`](src/i18n/translations.ts).

Community contributions are warmly welcome — **French (`fr`)** and **German (`de`)** UI translations are top priorities, followed by additional languages, accessibility polish, and bug fixes.

- Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for prerequisites, design token rules, clean-room checks, and how to add a new locale.
- Use the templates in [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) to report bugs or request features, and [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md) when opening a PR.

---

## Privacy, Disclaimer & License

- **Privacy Policy:** Muslim Pintar runs locally with **zero analytics, zero ads, and zero accounts**. Coordinates leave your device only when you explicitly query OpenStreetMap (Nominatim / Overpass) or fetch Qur'an text/audio from public APIs. Review the full in-app policy at the `/privacy` route.
- **OpenStreetMap & Halal Disclaimer:** Mosque and halal dining listings come from voluntary **OpenStreetMap (`ODbL 1.0`)** community tags (e.g., `diet:halal`). They are **not independently certified** — always verify official halal certification, prayer facilities, and opening hours locally.
- **Clean-Room Statement:** Muslim Pintar is an independent, clean-room open-source project. It contains no proprietary source code, branding, logos, icons, screenshots, private API endpoints, or copyrighted copy from any proprietary third-party Islamic application.
- **License & Third-Party Notices:** Muslim Pintar's original source code is licensed under the [**GNU General Public License v3.0 (GPL-3.0)**](LICENSE). External datasets, Qur'an editions, translations (including Tanzil non-commercial terms for auxiliary translations/transliteration), reciter audio, libraries, and fonts retain their upstream licenses documented in [**`THIRD_PARTY_NOTICES.md`**](THIRD_PARTY_NOTICES.md).
