import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CloudDownload,
  Compass,
  Trash2,
} from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  SearchBar,
  StatusBanner,
  cn,
} from '../components/ui';
import {
  JUZ_INDEX_SEED,
  SEEDED_AYAHS,
  SURAHS_SEED,
  getSurahMeta,
  hasFullSurahAyahs,
  type AyahSeed,
  type SurahMeta,
} from '../data/quranSeed';
import { matchesSearch } from '../engines/arabicSearch';
import { useAppStore } from '../store/appStore';
import { useI18n } from '../i18n/useI18n';
import { QuranReaderPage } from './QuranReaderPage';

type IndexTab = 'surah' | 'juz' | 'bookmarks';

function parseAyahKey(targetKey: string): { surahNumber: number; ayahNumber: number } | null {
  const [s, a] = targetKey.split(':').map(Number);
  if (!Number.isInteger(s) || !Number.isInteger(a) || s < 1 || s > 114 || a < 1) {
    return null;
  }
  return { surahNumber: s, ayahNumber: a };
}

export function QuranIndexPage() {
  const navigate = useNavigate();
  const { language, t } = useI18n();
  const isId = language === 'id';

  const readingProgress = useAppStore((s) => s.readingProgress);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const removeBookmark = useAppStore((s) => s.removeBookmark);
  const audioCache = useAppStore((s) => s.audioCache);

  const [tab, setTab] = useState<IndexTab>('surah');
  const [query, setQuery] = useState('');
  const [selectedSurahId, setSelectedSurahId] = useState<number>(
    readingProgress.surahNumber || 1,
  );
  const [selectedAyah, setSelectedAyah] = useState<number | undefined>(undefined);

  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpSurah, setJumpSurah] = useState(String(readingProgress.surahNumber || 1));
  const [jumpAyah, setJumpAyah] = useState(String(readingProgress.ayahNumber || 1));
  const [jumpError, setJumpError] = useState<string | null>(null);

  const ayahBookmarks = useMemo(
    () =>
      bookmarks
        .filter((bm) => bm.entityType === 'ayah')
        .map((bm) => {
          const parsed = parseAyahKey(bm.targetKey);
          if (!parsed) return null;
          const surah = getSurahMeta(parsed.surahNumber);
          const seeded = SEEDED_AYAHS.find(
            (a) => a.surahNumber === parsed.surahNumber && a.ayahNumber === parsed.ayahNumber,
          );
          return { bookmark: bm, ...parsed, surah, seeded };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [bookmarks],
  );

  const cachedSurahSet = useMemo(() => {
    const set = new Set<number>();
    for (const entry of audioCache) {
      if (entry.scopeType === 'surah') {
        const num = Number(entry.scopeKey);
        if (Number.isInteger(num)) set.add(num);
      }
    }
    return set;
  }, [audioCache]);

  const lastReadSurah = getSurahMeta(readingProgress.surahNumber) ?? SURAHS_SEED[0];

  // Match surahs by metadata OR seeded ayah text (Arabic normalized + Latin)
  const filteredSurahs = useMemo(() => {
    const trimmed = query.trim();
    const results: Array<{ surah: SurahMeta; matchedAyah?: AyahSeed }> = [];

    for (const surah of SURAHS_SEED) {
      if (!trimmed) {
        results.push({ surah });
        continue;
      }
      const metaHaystack = [
        String(surah.number),
        surah.nameArabic,
        surah.nameTransliteration,
        surah.nameTranslationId,
        surah.nameTranslationEn,
        surah.revelationPlace === 'makkah' ? 'makkiyah meccan makkah' : 'madaniyah medinan madinah',
      ].join(' ');

      if (matchesSearch(metaHaystack, trimmed)) {
        results.push({ surah });
        continue;
      }

      const matchedAyah = SEEDED_AYAHS.find((ayah) => {
        if (ayah.surahNumber !== surah.number) return false;
        const ayahHaystack = [
          `${ayah.surahNumber}:${ayah.ayahNumber}`,
          ayah.textUthmani,
          ayah.textSimple,
          ayah.transliteration,
          ayah.translationId,
          ayah.translationEn,
        ].join(' ');
        return matchesSearch(ayahHaystack, trimmed);
      });

      if (matchedAyah) {
        results.push({ surah, matchedAyah });
      }
    }

    return results;
  }, [query]);

  const filteredJuz = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [...JUZ_INDEX_SEED];
    return JUZ_INDEX_SEED.filter((entry) => {
      const start = getSurahMeta(entry.startSurah);
      const end = getSurahMeta(entry.endSurah);
      const haystack = [
        `juz ${entry.juz}`,
        String(entry.juz),
        start?.nameTransliteration ?? '',
        start?.nameArabic ?? '',
        end?.nameTransliteration ?? '',
        end?.nameArabic ?? '',
      ].join(' ');
      return matchesSearch(haystack, trimmed);
    });
  }, [query]);

  const filteredBookmarks = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return ayahBookmarks;
    return ayahBookmarks.filter((item) => {
      const haystack = [
        item.bookmark.targetKey,
        item.surah?.nameTransliteration ?? '',
        item.surah?.nameArabic ?? '',
        item.seeded?.textSimple ?? '',
        item.seeded?.translationId ?? '',
        item.seeded?.translationEn ?? '',
      ].join(' ');
      return matchesSearch(haystack, trimmed);
    });
  }, [ayahBookmarks, query]);

  const openSurahTarget = (surahNumber: number, ayahNumber?: number) => {
    const clampedSurah = Math.max(1, Math.min(114, surahNumber));
    setSelectedSurahId(clampedSurah);
    setSelectedAyah(ayahNumber);

    // On mobile / tablet (<1024px) navigate to dedicated S05 route
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      const suffix = ayahNumber ? `?ayah=${ayahNumber}` : '';
      navigate(`/quran/surah/${clampedSurah}${suffix}`);
    }
  };

  const handleQuickJumpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const s = Number(jumpSurah);
    const a = Number(jumpAyah);
    if (!Number.isInteger(s) || s < 1 || s > 114) {
      setJumpError(
        isId
          ? 'Nomor surah harus bilangan bulat antara 1 dan 114.'
          : 'Surah number must be an integer between 1 and 114.',
      );
      return;
    }
    const meta = getSurahMeta(s);
    if (!meta || !Number.isInteger(a) || a < 1 || a > meta.ayahCount) {
      setJumpError(
        isId
          ? `Surah ${s} (${meta?.nameTransliteration ?? ''}) memiliki ${meta?.ayahCount ?? 0} ayat. Pilih antara 1 dan ${meta?.ayahCount ?? 0}.`
          : `Surah ${s} (${meta?.nameTransliteration ?? ''}) has ${meta?.ayahCount ?? 0} ayahs. Enter 1 to ${meta?.ayahCount ?? 0}.`,
      );
      return;
    }
    setJumpError(null);
    setJumpOpen(false);
    openSurahTarget(s, a);
  };

  const jumpPreviewSurah = useMemo(() => {
    const s = Number(jumpSurah);
    return Number.isInteger(s) && s >= 1 && s <= 114 ? getSurahMeta(s) : undefined;
  }, [jumpSurah]);

  const indexRailContent = (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Eyebrow>{isId ? "AL-QUR'AN" : "QUR'AN"}</Eyebrow>
          <h1 className="text-2xl font-bold tracking-tight text-text">
            {t('screen.S04.title')}
          </h1>
          <p className="text-sm text-text-muted">{t('screen.S04.subtitle')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setJumpSurah(String(selectedSurahId));
            setJumpAyah('1');
            setJumpError(null);
            setJumpOpen(true);
          }}
          leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
          className="shrink-0"
        >
          {isId ? 'Loncat' : 'Jump'}
        </Button>
      </div>

      {/* Last Read Hero Card */}
      <Card variant="night" radius="xl" className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <Eyebrow>{isId ? 'TERAKHIR DIBACA' : 'LAST READ'}</Eyebrow>
            <p className="truncate text-lg font-bold text-text">
              {lastReadSurah.nameTransliteration}
            </p>
            <p className="font-mono text-xs text-text-muted mp-tabular">
              {isId ? 'Ayat' : 'Ayah'} {readingProgress.ayahNumber} ·{' '}
              {isId ? lastReadSurah.nameTranslationId : lastReadSurah.nameTranslationEn}
            </p>
          </div>
          <p
            dir="rtl"
            lang="ar"
            className="shrink-0 font-arabic text-2xl leading-relaxed text-gold"
          >
            {lastReadSurah.nameArabic}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          glow
          onClick={() =>
            openSurahTarget(lastReadSurah.number, readingProgress.ayahNumber)
          }
          leftIcon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
          className="mt-3 w-full"
        >
          {isId ? 'Lanjutkan Membaca' : 'Continue Reading'}
        </Button>
      </Card>

      {/* Sticky Search + Filter Tabs */}
      <div className="sticky top-[var(--mp-header-height)] z-20 space-y-3 bg-bg py-2 lg:top-0 lg:pt-0">
        <SearchBar
          value={query}
          onChange={setQuery}
          label={isId ? 'Cari surah, juz, atau ayat' : 'Search surah, juz, or verse'}
          placeholder={
            isId
              ? 'Cari surah, Arab, atau ayat…'
              : 'Search surah, Arabic, or verse…'
          }
          clearLabel={t('common.clear')}
        />

        <FilterChips
          variant="segmented"
          ariaLabel={isId ? "Kategori indeks Al-Qur'an" : "Qur'an index tabs"}
          options={[
            { value: 'surah', label: 'Surah', count: SURAHS_SEED.length },
            { value: 'juz', label: 'Juz', count: JUZ_INDEX_SEED.length },
            { value: 'bookmarks', label: isId ? 'Marka' : 'Bookmarks', count: ayahBookmarks.length },
          ]}
          selected={[tab]}
          onChange={([next]) => {
            if (next === 'surah' || next === 'juz' || next === 'bookmarks') {
              setTab(next);
            }
          }}
          className="w-full justify-between"
        />
      </div>

      {/* Tab Content */}
      {tab === 'surah' && (
        <div className="space-y-1.5" role="list" aria-label={isId ? 'Daftar 114 surah' : 'List of 114 surahs'}>
          {filteredSurahs.length === 0 ? (
            <StatusBanner
              variant="empty"
              title={isId ? 'Tidak ada surah yang cocok' : 'No matching surahs'}
              description={
                isId
                  ? `Pencarian "${query}" tidak menemukan surah atau ayat bawaan.`
                  : `Search "${query}" matched no surahs or seeded verses.`
              }
              action={
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                  {t('common.clear')}
                </Button>
              }
            />
          ) : (
            filteredSurahs.map(({ surah, matchedAyah }) => {
              const active = surah.number === selectedSurahId;
              const isCached = cachedSurahSet.has(surah.number);
              const isFull = hasFullSurahAyahs(surah.number);
              const revelationLabel =
                surah.revelationPlace === 'makkah'
                  ? isId
                    ? 'Makkiyah'
                    : 'Meccan'
                  : isId
                    ? 'Madaniyah'
                    : 'Medinan';

              return (
                <button
                  key={surah.number}
                  type="button"
                  role="listitem"
                  aria-current={active ? 'true' : undefined}
                  onClick={() => openSurahTarget(surah.number, matchedAyah?.ayahNumber)}
                  className={cn(
                    'flex w-full items-start justify-between gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors cursor-pointer',
                    active
                      ? 'border-accent bg-surface-container shadow-card lg:border-accent'
                      : 'border-border bg-surface hover:bg-surface-low',
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold mp-tabular',
                        active
                          ? 'bg-accent text-on-accent'
                          : 'bg-surface-container text-accent',
                      )}
                    >
                      {surah.number}
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-text">
                          {surah.nameTransliteration}
                        </p>
                        {isCached && (
                          <span
                            title={isId ? 'Audio di antrean offline' : 'Audio queued offline'}
                            className="inline-flex items-center gap-0.5 rounded-pill bg-gold/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold"
                          >
                            <CloudDownload className="h-3 w-3" aria-hidden="true" />
                            <span className="sr-only">{isId ? 'Di antrean offline' : 'Offline queued'}</span>
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-text-muted">
                        {isId ? surah.nameTranslationId : surah.nameTranslationEn}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[11px] text-text-muted mp-tabular">
                        <span>{revelationLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {surah.ayahCount} {isId ? 'ayat' : 'ayahs'}
                        </span>
                        {isFull && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-success">
                              {isId ? 'Lengkap' : 'Full'}
                            </span>
                          </>
                        )}
                      </div>
                      {matchedAyah && (
                        <p className="mt-1 line-clamp-1 rounded-md bg-surface-low px-2 py-1 text-xs text-accent">
                          {matchedAyah.surahNumber}:{matchedAyah.ayahNumber} —{' '}
                          {isId ? matchedAyah.translationId : matchedAyah.translationEn}
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    dir="rtl"
                    lang="ar"
                    className="shrink-0 font-arabic text-xl leading-relaxed text-text"
                  >
                    {surah.nameArabic}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {tab === 'juz' && (
        <div className="space-y-1.5" role="list" aria-label={isId ? 'Daftar 30 juz' : 'List of 30 juz'}>
          {filteredJuz.length === 0 ? (
            <StatusBanner
              variant="empty"
              title={isId ? 'Tidak ada juz yang cocok' : 'No matching juz'}
              action={
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>
                  {t('common.clear')}
                </Button>
              }
            />
          ) : (
            filteredJuz.map((entry) => {
              const startMeta = getSurahMeta(entry.startSurah);
              const endMeta = getSurahMeta(entry.endSurah);
              return (
                <button
                  key={entry.juz}
                  type="button"
                  role="listitem"
                  onClick={() => openSurahTarget(entry.startSurah, entry.startAyah)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3.5 py-3 text-left transition-colors hover:bg-surface-low cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-container font-mono text-xs font-bold text-accent mp-tabular">
                      {entry.juz}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-text">
                        Juz {entry.juz}
                      </p>
                      <p className="truncate text-xs text-text-muted mp-tabular">
                        {startMeta?.nameTransliteration} {entry.startSurah}:{entry.startAyah} –{' '}
                        {endMeta?.nameTransliteration} {entry.endSurah}:{entry.endAyah}
                      </p>
                    </div>
                  </div>
                  <span
                    dir="rtl"
                    lang="ar"
                    className="shrink-0 font-arabic text-lg text-text-muted"
                  >
                    {startMeta?.nameArabic}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {tab === 'bookmarks' && (
        <div className="space-y-2">
          {filteredBookmarks.length === 0 ? (
            <StatusBanner
              variant="empty"
              title={isId ? 'Belum ada marka ayat' : 'No ayah bookmarks yet'}
              description={
                query.trim()
                  ? isId
                    ? `Tidak ada marka yang cocok dengan "${query}".`
                    : `No bookmarks match "${query}".`
                  : isId
                    ? 'Tekan ikon pita pada ayat mana pun di pembaca untuk menyimpannya di sini.'
                    : 'Tap the bookmark icon on any ayah in the reader to save it here.'
              }
              action={
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Bookmark className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    setQuery('');
                    setTab('surah');
                  }}
                >
                  {isId ? 'Jelajahi Surah' : 'Browse Surahs'}
                </Button>
              }
            />
          ) : (
            filteredBookmarks.map(({ bookmark, surahNumber, ayahNumber, surah, seeded }) => (
              <div
                key={bookmark.id}
                className="rounded-lg border border-border bg-surface p-3.5 transition-colors hover:bg-surface-low"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openSurahTarget(surahNumber, ayahNumber)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-pill border border-border bg-surface-low px-2.5 py-0.5 font-mono text-xs font-bold text-accent mp-tabular">
                        {surahNumber}:{ayahNumber}
                      </span>
                      <span className="truncate text-sm font-bold text-text">
                        {surah?.nameTransliteration ?? `Surah ${surahNumber}`}
                      </span>
                    </div>
                    {seeded && (
                      <>
                        <p
                          dir="rtl"
                          lang="ar"
                          className="mt-2 line-clamp-2 text-right font-arabic text-xl leading-relaxed text-text"
                        >
                          {seeded.textUthmani}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-text-muted">
                          {isId ? seeded.translationId : seeded.translationEn}
                        </p>
                      </>
                    )}
                  </button>

                  <Button
                    variant="icon"
                    size="sm"
                    onClick={() => removeBookmark('ayah', bookmark.targetKey)}
                    aria-label={
                      isId
                        ? `Hapus marka ${bookmark.targetKey}`
                        : `Remove bookmark ${bookmark.targetKey}`
                    }
                    className="shrink-0 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Adaptive Desktop split-pane (360px rail + reader) / Mobile full-width list */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
        <aside
          aria-label={isId ? "Navigasi indeks Al-Qur'an" : "Qur'an index navigation"}
          className="lg:sticky lg:top-[calc(var(--mp-header-height)+1.5rem)] lg:max-h-[calc(100vh-var(--mp-header-height)-3rem)] lg:overflow-y-auto lg:pr-2"
        >
          {indexRailContent}
        </aside>

        {/* Embedded reader visible on desktop split-pane */}
        <section
          aria-label={isId ? "Pembaca Al-Qur'an" : "Qur'an reader"}
          className="hidden min-w-0 lg:block"
        >
          <QuranReaderPage
            embedded
            surahId={selectedSurahId}
            focusAyah={selectedAyah}
            onSelectSurah={(nextId, nextAyah) => {
              setSelectedSurahId(nextId);
              setSelectedAyah(nextAyah);
            }}
          />
        </section>
      </div>

      {/* Quick Jump Modal */}
      <Modal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        title={isId ? 'Loncat ke Surah : Ayat' : 'Quick Jump to Surah : Ayah'}
        description={
          isId
            ? 'Masukkan nomor surah (1–114) dan nomor ayat tujuan.'
            : 'Enter target surah number (1–114) and ayah number.'
        }
        closeLabel={t('common.close')}
      >
        <form onSubmit={handleQuickJumpSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="mp-jump-surah" className="text-sm font-semibold text-text">
                {isId ? 'Surah (1–114)' : 'Surah (1–114)'}
              </label>
              <input
                id="mp-jump-surah"
                type="number"
                min={1}
                max={114}
                value={jumpSurah}
                onChange={(e) => {
                  setJumpSurah(e.target.value);
                  setJumpError(null);
                }}
                className="h-11 w-full rounded-md border border-border-input bg-surface-low px-3 font-mono text-base text-text mp-tabular focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mp-jump-ayah" className="text-sm font-semibold text-text">
                {isId ? 'Ayat' : 'Ayah'}
                {jumpPreviewSurah ? ` (1–${jumpPreviewSurah.ayahCount})` : ''}
              </label>
              <input
                id="mp-jump-ayah"
                type="number"
                min={1}
                max={jumpPreviewSurah?.ayahCount ?? 286}
                value={jumpAyah}
                onChange={(e) => {
                  setJumpAyah(e.target.value);
                  setJumpError(null);
                }}
                className="h-11 w-full rounded-md border border-border-input bg-surface-low px-3 font-mono text-base text-text mp-tabular focus:border-accent"
              />
            </div>
          </div>

          {jumpPreviewSurah && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-surface-low px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-text">
                  {jumpPreviewSurah.nameTransliteration}
                </p>
                <p className="truncate text-xs text-text-muted mp-tabular">
                  {isId
                    ? jumpPreviewSurah.nameTranslationId
                    : jumpPreviewSurah.nameTranslationEn}{' '}
                  · {jumpPreviewSurah.ayahCount} {isId ? 'ayat' : 'ayahs'}
                </p>
              </div>
              <span dir="rtl" lang="ar" className="font-arabic text-xl text-gold">
                {jumpPreviewSurah.nameArabic}
              </span>
            </div>
          )}

          {jumpError && <StatusBanner variant="error" title={jumpError} />}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setJumpOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {isId ? 'Buka Ayat' : 'Go to Ayah'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default QuranIndexPage;
