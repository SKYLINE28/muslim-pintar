# Contributing to Muslim Pintar

Thank you for helping build **Muslim Pintar** — a calm, free, ad-free, tracker-free, offline-first daily worship companion licensed under **GPL-3.0**.

By contributing to this repository, you agree that your original code contributions are licensed under the **GNU General Public License v3.0 (GPL-3.0)** (see [`LICENSE`](./LICENSE)). Third-party datasets, translations, and fonts retain their own licenses documented in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).

---

## 1. Prerequisites

- **Node.js** (v20+ LTS recommended) and **npm**
- **Python** (3.10+ recommended — on Windows, always run **`python`**, not `python3`, because `python3` may point to the Microsoft Store stub)
- **Git**

---

## 2. Local Setup & Scripts

Install dependencies from the project root:

```powershell
npm install
```

> **Windows path note:** If your local folder path contains `&` (for example `02_Coding_&_Project`), PowerShell treats unquoted `&` as an operator. Always quote full paths containing `&`. The scripts inside `package.json` invoke local binaries directly via `node node_modules/...` so they remain safe in `&`-containing paths.

Run common commands:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run typecheck` | Run TypeScript checking (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit & integration tests |
| `npm run test:e2e` | Run Playwright end-to-end & Axe accessibility tests |
| `npm run build` | Build production bundle into `dist/` |
| `npm run db:verify` | Verify SQLite 3 + FTS5 schema, seeds, FK integrity, and sample queries in memory (`python scripts/db_migrate_and_seed.py --verify`) |

Always run `npm run typecheck`, `npm run test`, and `npm run build` (plus `npm run db:verify` if touching `migrations/` or `scripts/`) before opening a pull request.

---

## 3. Clean-Room & Privacy Rules

Muslim Pintar is an independent, clean-room project. Every PR **must** follow these rules:

1. **No proprietary copying:** Never copy source code, branding, logos, icons, screenshots, private API endpoints, or copyrighted copy from any proprietary third-party Islamic application.
2. **Zero ads, zero trackers, zero paywalls:** Do not introduce ad SDKs, analytics scripts, telemetry, crash-reporting beacons, login walls, or in-app billing code.
3. **Reference screenshots stay out of git:** Do not commit third-party screenshots or copyrighted audio files.
4. **Respect upstream licenses:** Keep Arabic Qur'an text verbatim and unmodified (`quran-uthmani` / `quran-simple-clean`). Preserve all notices in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) — especially OpenStreetMap `ODbL 1.0`, GeoNames `CC BY 4.0`, and Tanzil's non-commercial terms for auxiliary translations/transliteration.
5. **No secrets or hardcoded keys:** v1 requires zero API keys. Any optional local endpoint override belongs in `.env.local` (documented in [`.env.example`](./.env.example)), never committed.
6. **Run the clean-room sweep (optional, if local tooling is installed):**
   ```powershell
   python .agents/skills/replica-brand/sweep.py . --config replica/brand.json
   ```
   Output must be `Clean.` (exit code `0`).

---

## 4. Design System & Accessibility Rules

1. **Zero raw hex literals in components or services:** Use semantic CSS custom properties / design tokens derived from [`src/styles/tokens.json`](./src/styles/tokens.json) (light mode, `.mp-night` dark surfaces, and High-Contrast mode). Even `<canvas>` generators (like the PNG Share Card) read live CSS custom properties rather than hardcoding colors.
2. **Maintain WCAG 2.1 AA contrast (optional script check if local tooling is installed):**
   ```powershell
   python .agents/skills/replica-design/contrast.py src/styles/tokens.json
   ```
   All pairs must pass WCAG AA (`0 failing AA`, exit code `0`).
3. **Keyboard & screen-reader support:** Interactive controls must use semantic HTML (`<button>`, `<nav>`, `<label>`), stay keyboard-reachable with visible focus indicators, and work cleanly in High-Contrast mode.
4. **Honest UX states:** Show real loading, empty, offline, and error states. Never fake data, fake accuracy certifications (for example, OpenStreetMap Mosque/Halal community tags), or unverified Tajwid coloring.

---

## 5. Contributing Translations (`fr` / `de` Priority)

Muslim Pintar currently ships **Indonesian (`id`)** and **English (`en`)** in [`src/i18n/translations.ts`](./src/i18n/translations.ts).

Based on multilingual user-feedback research across European storefronts, **French (`fr`)** and **German (`de`)** UI localization packs are the highest-priority community contributions — followed by additional community languages.

### How to Add a Language Pack

1. Open [`src/i18n/translations.ts`](./src/i18n/translations.ts) and inspect the keys inside `id` and `en` (keep every key identical — TypeScript enforces completeness across locales).
2. Add your locale object (for example `fr` or `de`) using **calm, direct, respectful worship terminology** (avoid marketing hype, exclamation spam, or literal machine-translation phrasing).
3. Update the `AppLanguage` union type in `src/store/appStore.ts` and the language selector controls in Settings/Onboarding (`S01`, `S14`, and top bar toggle if appropriate).
4. Have a **native speaker** review religious terms (*Subuh/Fajr*, *Asr*, *Maghrib*, *Adhan*, *Qibla*, *Azkar*, *Imsakiyah*, *Qada*) before marking the PR ready.
5. Note clearly that **Qur'an Arabic text** must never be altered and any bundled Qur'an translation text must link to its verified open/permissible source inside [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
6. Run:
   ```powershell
   npm run typecheck
   npm run test
   npm run build
   ```
   *(If local clean-room tooling is installed, also run `python .agents/skills/replica-brand/sweep.py . --config replica/brand.json`.)*

---

## 6. Pull Request Checklist

- [ ] Small, focused diff following existing module structure and calm brand voice
- [ ] Zero raw hex literals added outside design token definitions
- [ ] Zero ad/analytics/tracking dependencies added
- [ ] `npm run typecheck` passes
- [ ] `npm run test` passes (add tests for new logic or bug fixes)
- [ ] `npm run build` succeeds
- [ ] If design tokens changed (`src/styles/tokens.json`): verify WCAG 2.1 AA contrast *(optional script: `python .agents/skills/replica-design/contrast.py src/styles/tokens.json` reports `0 failing AA`)*
- [ ] If DB schema or seed scripts changed: `npm run db:verify` passes
- [ ] If local clean-room tooling is available: `python .agents/skills/replica-brand/sweep.py . --config replica/brand.json` reports `Clean.`
