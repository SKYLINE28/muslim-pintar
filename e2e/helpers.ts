import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface GuardOptions {
  /** Opt-in regex patterns for console.error messages triggered intentionally (e.g. mocked offline tests). */
  ignoreConsoleErrorPatterns?: RegExp[];
}

interface MockAyahItem {
  numberInSurah: number;
  text: string;
}

interface MockSurahEditions {
  number: number;
  englishName: string;
  uthmani: MockAyahItem[];
  simple: MockAyahItem[];
  transliteration: MockAyahItem[];
  indonesian: MockAyahItem[];
  english: MockAyahItem[];
}

const MOCK_SURAH_DATA: Record<number, MockSurahEditions> = {
  1: {
    number: 1,
    englishName: 'Al-Faatiha',
    uthmani: [
      { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
      { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
      { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
      { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
      { numberInSurah: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' },
    ],
    simple: [
      { numberInSurah: 1, text: 'بسم الله الرحمن الرحيم' },
      { numberInSurah: 2, text: 'الحمد لله رب العالمين' },
      { numberInSurah: 3, text: 'الرحمن الرحيم' },
      { numberInSurah: 4, text: 'مالك يوم الدين' },
      { numberInSurah: 5, text: 'إياك نعبد وإياك نستعين' },
      { numberInSurah: 6, text: 'اهدنا الصراط المستقيم' },
      { numberInSurah: 7, text: 'صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين' },
    ],
    transliteration: [
      { numberInSurah: 1, text: 'Bismillahir-rahmanir-rahim.' },
      { numberInSurah: 2, text: "Al-hamdu lillahi rabbil-'alamin." },
      { numberInSurah: 3, text: 'Ar-rahmanir-rahim.' },
      { numberInSurah: 4, text: 'Maliki yawmid-din.' },
      { numberInSurah: 5, text: "Iyyaka na'budu wa iyyaka nasta'in." },
      { numberInSurah: 6, text: 'Ihdinas-siratal-mustaqim.' },
      { numberInSurah: 7, text: "Siratal-ladhina an'amta 'alayhim ghayril-maghdubi 'alayhim wa lad-dallin." },
    ],
    indonesian: [
      { numberInSurah: 1, text: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.' },
      { numberInSurah: 2, text: 'Segala puji bagi Allah, Tuhan seluruh alam.' },
      { numberInSurah: 3, text: 'Yang Maha Pengasih, Maha Penyayang.' },
      { numberInSurah: 4, text: 'Pemilik hari pembalasan.' },
      { numberInSurah: 5, text: 'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.' },
      { numberInSurah: 6, text: 'Tunjukilah kami jalan yang lurus.' },
      { numberInSurah: 7, text: '(Yaitu) jalan orang-orang yang telah Engkau beri nikmat kepadanya; bukan (jalan) mereka yang dimurkai, dan bukan (pula jalan) mereka yang sesat.' },
    ],
    english: [
      { numberInSurah: 1, text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' },
      { numberInSurah: 2, text: '[All] praise is [due] to Allah, Lord of the worlds.' },
      { numberInSurah: 3, text: 'The Entirely Merciful, the Especially Merciful.' },
      { numberInSurah: 4, text: 'Sovereign of the Day of Recompense.' },
      { numberInSurah: 5, text: 'It is You we worship and You we ask for help.' },
      { numberInSurah: 6, text: 'Guide us to the straight path.' },
      { numberInSurah: 7, text: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.' },
    ],
  },
  112: {
    number: 112,
    englishName: 'Al-Ikhlaas',
    uthmani: [
      { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
      { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
      { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
      { numberInSurah: 4, text: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ' },
    ],
    simple: [
      { numberInSurah: 1, text: 'قل هو الله أحد' },
      { numberInSurah: 2, text: 'الله الصمد' },
      { numberInSurah: 3, text: 'لم يلد ولم يولد' },
      { numberInSurah: 4, text: 'ولم يكن له كفوا أحد' },
    ],
    transliteration: [
      { numberInSurah: 1, text: 'Qul huwallahu ahad.' },
      { numberInSurah: 2, text: 'Allahus-samad.' },
      { numberInSurah: 3, text: 'Lam yalid wa lam yulad.' },
      { numberInSurah: 4, text: 'Wa lam yakun lahu kufuwan ahad.' },
    ],
    indonesian: [
      { numberInSurah: 1, text: 'Katakanlah (Muhammad), "Dialah Allah, Yang Maha Esa."' },
      { numberInSurah: 2, text: 'Allah tempat meminta segala sesuatu.' },
      { numberInSurah: 3, text: '(Allah) tidak beranak dan tidak pula diperanakkan.' },
      { numberInSurah: 4, text: 'Dan tidak ada sesuatu yang setara dengan Dia.' },
    ],
    english: [
      { numberInSurah: 1, text: 'Say, "He is Allah, [who is] One,"' },
      { numberInSurah: 2, text: 'Allah, the Eternal Refuge.' },
      { numberInSurah: 3, text: 'He neither begets nor is born,' },
      { numberInSurah: 4, text: 'Nor is there to Him any equivalent.' },
    ],
  },
};

function buildMultiEditionPayload(surahNumber: number) {
  const safeNum = Math.max(1, Math.min(114, surahNumber));
  const data = MOCK_SURAH_DATA[safeNum] ?? {
    number: safeNum,
    englishName: `Surah ${safeNum}`,
    uthmani: [{ numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' }],
    simple: [{ numberInSurah: 1, text: 'بسم الله الرحمن الرحيم' }],
    transliteration: [{ numberInSurah: 1, text: 'Bismillahir-rahmanir-rahim.' }],
    indonesian: [{ numberInSurah: 1, text: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.' }],
    english: [{ numberInSurah: 1, text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' }],
  };

  return {
    code: 200,
    status: 'OK',
    data: [
      {
        number: data.number,
        englishName: data.englishName,
        edition: { identifier: 'quran-uthmani', language: 'ar', type: 'quran' },
        ayahs: data.uthmani,
      },
      {
        number: data.number,
        englishName: data.englishName,
        edition: { identifier: 'quran-simple-clean', language: 'ar', type: 'quran' },
        ayahs: data.simple,
      },
      {
        number: data.number,
        englishName: data.englishName,
        edition: { identifier: 'en.transliteration', language: 'en', type: 'transliteration' },
        ayahs: data.transliteration,
      },
      {
        number: data.number,
        englishName: data.englishName,
        edition: { identifier: 'id.indonesian', language: 'id', type: 'translation' },
        ayahs: data.indonesian,
      },
      {
        number: data.number,
        englishName: data.englishName,
        edition: { identifier: 'en.sahih', language: 'en', type: 'translation' },
        ayahs: data.english,
      },
    ],
  };
}

const MOCK_OVERPASS_RESPONSE = {
  version: 0.6,
  generator: 'Playwright Mock Overpass API',
  elements: [
    {
      type: 'way',
      id: 900101,
      center: { lat: -6.1702, lon: 106.8314 },
      tags: {
        amenity: 'place_of_worship',
        religion: 'muslim',
        name: 'Masjid Istiqlal (Mock OSM)',
        'addr:street': 'Jl. Taman Wijaya Kusuma',
        'addr:city': 'Jakarta Pusat',
        denomination: 'sunni',
      },
    },
    {
      type: 'way',
      id: 900102,
      center: { lat: -6.2007, lon: 106.8303 },
      tags: {
        amenity: 'place_of_worship',
        religion: 'muslim',
        name: 'Masjid Agung Sunda Kelapa (Mock OSM)',
        'addr:street': 'Jl. Taman Sunda Kelapa',
        'addr:city': 'Jakarta Pusat',
      },
    },
    {
      type: 'node',
      id: 900201,
      lat: -6.1972,
      lon: 106.8371,
      tags: {
        amenity: 'restaurant',
        name: 'Warung Nusantara Menteng (Mock OSM)',
        'diet:halal': 'only',
        cuisine: 'indonesian',
        'addr:street': 'Jl. H. Agus Salim',
        'addr:city': 'Jakarta Pusat',
      },
    },
    {
      type: 'node',
      id: 900202,
      lat: -6.1912,
      lon: 106.8235,
      tags: {
        amenity: 'restaurant',
        name: 'RM Padang Sederhana Thamrin (Mock OSM)',
        'diet:halal': 'yes',
        cuisine: 'padang',
        'addr:street': 'Jl. M.H. Thamrin',
        'addr:city': 'Jakarta Pusat',
      },
    },
  ],
};

// Minimal MPEG-1 Layer III frame (128kbps, 44.1kHz, 417 bytes) for silent deterministic audio mocks.
function buildSilentMp3Frame(): Buffer {
  const frame = Buffer.alloc(417, 0);
  frame[0] = 0xff;
  frame[1] = 0xfb;
  frame[2] = 0x90;
  frame[3] = 0x00;
  return frame;
}

const SILENT_MP3_BUFFER = buildSilentMp3Frame();

/**
 * Attach strict runtime guards: fail the test on uncaught page errors,
 * console errors (unless explicitly whitelisted), and HTTP >= 500 responses.
 */
export function attachGuards(page: Page, opts?: GuardOptions): void {
  const ignorePatterns = opts?.ignoreConsoleErrorPatterns ?? [];

  page.on('pageerror', (err) => {
    throw new Error(`Uncaught pageerror: ${err.message}`);
  });

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (ignorePatterns.some((pattern) => pattern.test(text))) {
      return;
    }
    throw new Error(`Console error: ${text}`);
  });

  page.on('response', (res) => {
    if (res.status() >= 500) {
      throw new Error(`HTTP ${res.status()} on ${res.url()}`);
    }
  });
}

/**
 * Deterministically intercept all external API, audio CDN, and font hosts so E2E tests
 * run fast, never hammer external services, and stay completely reliable offline.
 */
export async function mockExternalNetwork(page: Page): Promise<void> {
  await page.route('**/*', async (route) => {
    const rawUrl = route.request().url();
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      await route.continue();
      return;
    }

    const host = parsed.hostname.toLowerCase();

    if (host === 'api.alquran.cloud') {
      const match = parsed.pathname.match(/\/surah\/(\d+)\//);
      const surahNum = match ? Number.parseInt(match[1], 10) : 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(buildMultiEditionPayload(surahNum)),
      });
      return;
    }

    if (host === 'overpass-api.de' || host === 'overpass.kumi.systems') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(MOCK_OVERPASS_RESPONSE),
      });
      return;
    }

    if (host === 'nominatim.openstreetmap.org') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify([]),
      });
      return;
    }

    if (host === 'cdn.islamic.network' || host === 'everyayah.com') {
      await route.fulfill({
        status: 200,
        contentType: 'audio/mpeg',
        headers: {
          'Accept-Ranges': 'bytes',
          'Content-Length': String(SILENT_MP3_BUFFER.byteLength),
        },
        body: SILENT_MP3_BUFFER,
      });
      return;
    }

    if (host === 'fonts.googleapis.com') {
      await route.fulfill({
        status: 200,
        contentType: 'text/css; charset=utf-8',
        body: '/* mocked Google Fonts stylesheet */',
      });
      return;
    }

    if (host === 'fonts.gstatic.com') {
      await route.fulfill({
        status: 200,
        contentType: 'font/woff2',
        body: Buffer.alloc(0),
      });
      return;
    }

    await route.continue();
  });
}

/**
 * Scan the active page with Axe-core for WCAG 2.0/2.1 A & AA violations.
 */
export async function expectZeroAxeViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();

  if (results.violations.length > 0) {
    const formatted = results.violations
      .map((violation) => {
        const nodes = violation.nodes
          .slice(0, 5)
          .map((node) => `    - ${node.target.join(', ')}: ${node.html.slice(0, 140)}`)
          .join('\n');
        return `[${violation.impact ?? 'unknown'}] ${violation.id} (${violation.nodes.length} node(s)) — ${violation.help}\n${nodes}`;
      })
      .join('\n');
    expect(
      results.violations,
      `Axe WCAG violations on ${label}:\n${formatted}`,
    ).toEqual([]);
  }
}

/**
 * Capture a viewport screenshot (1440×900 desktop) under `replica/clone-screens/<screenId>.png`.
 */
export async function saveCloneScreenshot(page: Page, screenId: string): Promise<void> {
  const outDir = path.resolve(process.cwd(), 'replica', 'clone-screens');
  fs.mkdirSync(outDir, { recursive: true });
  await page.evaluate(async () => {
    if ('fonts' in document && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    }
  });
  await page.screenshot({
    path: path.join(outDir, `${screenId}.png`),
    fullPage: false,
  });
}

/**
 * Complete onboarding quickly via the Skip button so S02–S14 tests run without the first-run banner.
 */
export async function skipOnboarding(page: Page): Promise<void> {
  await page.goto('/onboarding');
  await page.getByRole('button', { name: /^(Lewati|Skip)$/i }).first().click();
  await expect(page).toHaveURL(/\/$/);
}
