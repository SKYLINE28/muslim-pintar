import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AyahCard,
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';
import {
  getSeededAyahsForSurah,
  getSurahMeta,
  hasFullSurahAyahs,
  type AyahSeed,
} from '../data/quranSeed';
import {
  buildSurahAudioUrl,
  downloadSurahAudioToCache,
  fetchSurahComplete,
} from '../services/api/quranApi';
import {
  deleteAudioBlob,
  getAudioBlob,
  makeAudioBlobKey,
} from '../services/storage/indexedDbStorage';
import {
  useAppStore,
  type QuranScript,
  type ReaderMode,
} from '../store/appStore';
import { useI18n } from '../i18n/useI18n';
import {
  buildReciterAudioUrl,
  estimateSurahAudioSizeBytes,
  getReciterById,
  isAyahLevelReciter,
} from '../components/audio/AudioExpandedPlayer';

const BISMILLAH_UTHMANI = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
const BISMILLAH_SIMPLE = 'بسم الله الرحمن الرحيم';

function toArabicDigits(value: number): string {
  return String(value).replace(/\d/g, (d) =>
    String.fromCharCode(0x0660 + Number(d)),
  );
}

export interface QuranReaderPageProps {
  surahId?: number;
  embedded?: boolean;
  focusAyah?: number;
  onSelectSurah?: (surahNumber: number, ayahNumber?: number) => void;
}

export function QuranReaderPage({
  surahId,
  embedded = false,
  focusAyah,
  onSelectSurah,
}: QuranReaderPageProps) {
  const { id: routeId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language, t } = useI18n();
  const isId = language === 'id';

  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);
  const readingProgress = useAppStore((s) => s.readingProgress);
  const setReadingProgress = useAppStore((s) => s.setReadingProgress);
  const audioPlayer = useAppStore((s) => s.audioPlayer);
  const setAudioPlayer = useAppStore((s) => s.setAudioPlayer);
  const playTrack = useAppStore((s) => s.playTrack);
  const audioCache = useAppStore((s) => s.audioCache);
  const upsertAudioCache = useAppStore((s) => s.upsertAudioCache);
  const removeAudioCache = useAppStore((s) => s.removeAudioCache);

  const resolvedSurahNumber = useMemo(() => {
    if (typeof surahId === 'number' && Number.isFinite(surahId)) {
      return Math.floor(surahId);
    }
    if (routeId) {
      const parsed = Number(routeId);
      if (Number.isInteger(parsed)) return parsed;
      return -1;
    }
    return readingProgress.surahNumber || 1;
  }, [surahId, routeId, readingProgress.surahNumber]);

  const [displayModalOpen, setDisplayModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ open: boolean; message: string; variant: 'info' | 'success' | 'error' }>({
    open: false,
    message: '',
    variant: 'success',
  });
  const [reloadTick, setReloadTick] = useState(0);
  const [ayahs, setAyahs] = useState<AyahSeed[]>(() =>
    resolvedSurahNumber >= 1 && resolvedSurahNumber <= 114
      ? getSeededAyahsForSurah(resolvedSurahNumber)
      : [],
  );
  const [ayahsSource, setAyahsSource] = useState<'cache' | 'network' | 'seed'>('seed');
  const [isLoadingAyahs, setIsLoadingAyahs] = useState(false);
  const [isBlobCached, setIsBlobCached] = useState(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);

  const surah = resolvedSurahNumber >= 1 && resolvedSurahNumber <= 114
    ? getSurahMeta(resolvedSurahNumber)
    : undefined;

  const targetAyah = useMemo(() => {
    if (typeof focusAyah === 'number' && focusAyah >= 1) return Math.floor(focusAyah);
    const param = searchParams.get('ayah');
    if (param) {
      const parsed = Number(param);
      if (Number.isInteger(parsed) && parsed >= 1) return parsed;
    }
    return undefined;
  }, [focusAyah, searchParams]);

  const isFullSeeded = surah ? hasFullSurahAyahs(surah.number) : false;

  const reciter = getReciterById(preferences.selectedReciterId);
  const ayahLevel = isAyahLevelReciter(reciter);

  const cacheId = surah ? makeAudioBlobKey(reciter.id, 'surah', String(surah.number)) : '';
  const cacheEntry = cacheId ? audioCache.find((c) => c.id === cacheId) : undefined;
  const isSurahDownloaded = isBlobCached || cacheEntry?.downloadStatus === 'completed';

  // Fetch complete 5-edition Surah (IndexedDB cache-first -> AlQuran.Cloud API -> offline seed)
  useEffect(() => {
    if (!surah) {
      setAyahs([]);
      setAyahsSource('seed');
      setIsLoadingAyahs(false);
      return;
    }

    const controller = new AbortController();
    const initialSeed = getSeededAyahsForSurah(surah.number);
    setAyahs(initialSeed);
    setAyahsSource('seed');
    setIsLoadingAyahs(true);

    fetchSurahComplete(surah.number, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setAyahs(res.ayahs);
        setAyahsSource(res.source);
        setIsLoadingAyahs(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setAyahs(initialSeed);
        setAyahsSource('seed');
        setIsLoadingAyahs(false);
      });

    return () => controller.abort();
  }, [surah, reloadTick]);

  // Sync persisted offline audio blob availability from IndexedDB
  useEffect(() => {
    if (!cacheId) {
      setIsBlobCached(false);
      return;
    }
    let cancelled = false;
    getAudioBlob(cacheId)
      .then((entry) => {
        if (!cancelled) setIsBlobCached(Boolean(entry));
      })
      .catch(() => {
        if (!cancelled) setIsBlobCached(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cacheId]);

  useEffect(() => {
    return () => {
      downloadAbortRef.current?.abort();
    };
  }, []);

  const isThisSurahPlaying = Boolean(
    surah &&
      audioPlayer.isPlaying &&
      audioPlayer.activeTrack?.surahNumber === surah.number,
  );

  const bookmarkedKeys = useMemo(() => {
    const set = new Set<string>();
    for (const bm of bookmarks) {
      if (bm.entityType === 'ayah') set.add(bm.targetKey);
    }
    return set;
  }, [bookmarks]);

  // Update reading progress when opening a valid surah/ayah
  useEffect(() => {
    if (!surah) return;
    const clampedAyah = targetAyah
      ? Math.max(1, Math.min(surah.ayahCount, targetAyah))
      : readingProgress.surahNumber === surah.number
        ? readingProgress.ayahNumber
        : 1;
    if (
      readingProgress.surahNumber !== surah.number ||
      readingProgress.ayahNumber !== clampedAyah
    ) {
      setReadingProgress(surah.number, clampedAyah);
    }
    // Only run when resolved surah or explicit target ayah changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah?.number, targetAyah]);

  // Scroll to targeted ayah if present in DOM
  useEffect(() => {
    if (!surah || !targetAyah) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`ayah-${surah.number}-${targetAyah}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [surah, targetAyah]);

  // Clear copied checkmark after 2s
  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const showToast = (message: string, variant: 'info' | 'success' | 'error' = 'success') => {
    setToast({ open: true, message, variant });
  };

  const handleNavigateSurah = (nextNumber: number, ayahNumber?: number) => {
    const clamped = Math.max(1, Math.min(114, nextNumber));
    setReadingProgress(clamped, ayahNumber ?? 1);
    if (onSelectSurah) {
      onSelectSurah(clamped, ayahNumber);
      return;
    }
    if (embedded) return;
    const suffix = ayahNumber ? `?ayah=${ayahNumber}` : '';
    navigate(`/quran/surah/${clamped}${suffix}`);
  };

  const handlePlaySurah = () => {
    if (!surah) return;
    if (isThisSurahPlaying && !audioPlayer.activeTrack?.ayahNumber) {
      setAudioPlayer({ isPlaying: false });
      return;
    }
    if (isThisSurahPlaying && ayahLevel) {
      setAudioPlayer({ isPlaying: false });
      return;
    }
    // Play full-surah track directly when offline blob is cached (so AudioMiniPlayer plays 100% offline)
    if (isSurahDownloaded || !ayahLevel) {
      playTrack({
        reciterId: reciter.id,
        surahNumber: surah.number,
        ayahNumber: undefined,
        title: surah.nameTransliteration,
        subtitle: reciter.displayName,
        url: buildSurahAudioUrl(reciter, surah.number),
      });
      return;
    }
    const startAyah = ayahs[0]?.ayahNumber ?? 1;
    playTrack({
      reciterId: reciter.id,
      surahNumber: surah.number,
      ayahNumber: startAyah,
      title: surah.nameTransliteration,
      subtitle: reciter.displayName,
      url: buildReciterAudioUrl(reciter, surah.number, startAyah),
    });
  };

  // Desktop keyboard shortcuts: ArrowLeft / ArrowRight step focus across ayahs, Space toggles play/pause
  useEffect(() => {
    if (!surah) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (displayModalOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          tag === 'BUTTON' ||
          tag === 'A' ||
          target.isContentEditable ||
          target.closest('[role="dialog"]')
        ) {
          return;
        }
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (audioPlayer.activeTrack?.surahNumber === surah.number) {
          setAudioPlayer({ isPlaying: !audioPlayer.isPlaying });
        } else {
          handlePlaySurah();
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const ayahEls = Array.from(
          document.querySelectorAll<HTMLElement>(`[id^="ayah-${surah.number}-"]`),
        );
        if (ayahEls.length === 0) return;
        e.preventDefault();
        const activeId = document.activeElement?.id ?? '';
        let currentIdx = ayahEls.findIndex((el) => el.id === activeId);
        if (currentIdx === -1) {
          currentIdx = ayahEls.findIndex(
            (el) => el.id === `ayah-${surah.number}-${readingProgress.ayahNumber}`,
          );
        }
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          currentIdx === -1
            ? delta > 0
              ? 0
              : ayahEls.length - 1
            : Math.max(0, Math.min(ayahEls.length - 1, currentIdx + delta));
        const nextEl = ayahEls[nextIdx];
        if (nextEl) {
          if (!nextEl.hasAttribute('tabindex')) {
            nextEl.setAttribute('tabindex', '-1');
          }
          nextEl.focus({ preventScroll: true });
          nextEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const parsedAyah = Number(nextEl.id.split('-').pop());
          if (Number.isInteger(parsedAyah) && parsedAyah >= 1) {
            setReadingProgress(surah.number, parsedAyah);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah?.number, displayModalOpen, audioPlayer.isPlaying, audioPlayer.activeTrack?.surahNumber, isSurahDownloaded, ayahLevel, readingProgress.ayahNumber]);

  const handlePlayAyah = (ayahNumber: number) => {
    if (!surah) return;
    const sameSurah = audioPlayer.activeTrack?.surahNumber === surah.number;
    const sameAyah = audioPlayer.activeTrack?.ayahNumber === ayahNumber;

    if (audioPlayer.isPlaying && sameSurah && (ayahLevel ? sameAyah : true)) {
      setAudioPlayer({ isPlaying: false });
      return;
    }

    setReadingProgress(surah.number, ayahNumber);
    playTrack({
      reciterId: reciter.id,
      surahNumber: surah.number,
      ayahNumber: ayahLevel ? ayahNumber : undefined,
      title: surah.nameTransliteration,
      subtitle: reciter.displayName,
      url: buildReciterAudioUrl(reciter, surah.number, ayahNumber),
    });
  };

  const handleToggleSurahDownload = async () => {
    if (!surah) return;
    if (isDownloadingAudio) {
      downloadAbortRef.current?.abort();
      setIsDownloadingAudio(false);
      setDownloadPct(null);
      return;
    }
    if (isSurahDownloaded) {
      try {
        await deleteAudioBlob(cacheId);
      } catch {
        // Best-effort IndexedDB cleanup
      }
      removeAudioCache(cacheId);
      setIsBlobCached(false);
      setDownloadPct(null);
      showToast(
        isId
          ? `${surah.nameTransliteration} dihapus dari cache offline.`
          : `${surah.nameTransliteration} removed from offline cache.`,
        'info',
      );
      return;
    }

    const controller = new AbortController();
    downloadAbortRef.current = controller;
    const estBytes = estimateSurahAudioSizeBytes(surah.ayahCount, reciter.bitrateKbps);
    setIsDownloadingAudio(true);
    setDownloadPct(0);

    upsertAudioCache({
      id: cacheId,
      reciterId: reciter.id,
      scopeType: 'surah',
      scopeKey: String(surah.number),
      sizeBytes: estBytes,
      downloadStatus: 'downloading',
      progressPct: 0,
      updatedAt: new Date().toISOString(),
    });

    try {
      const saved = await downloadSurahAudioToCache(
        reciter,
        surah.number,
        (prog) => {
          setDownloadPct(prog.progressPct);
          upsertAudioCache({
            id: cacheId,
            reciterId: reciter.id,
            scopeType: 'surah',
            scopeKey: String(surah.number),
            sizeBytes: prog.totalBytes ?? prog.loadedBytes,
            downloadStatus: 'downloading',
            progressPct: prog.progressPct ?? 0,
            updatedAt: new Date().toISOString(),
          });
        },
        controller.signal,
      );

      setIsBlobCached(true);
      setDownloadPct(100);
      upsertAudioCache({
        id: cacheId,
        reciterId: reciter.id,
        scopeType: 'surah',
        scopeKey: String(surah.number),
        sizeBytes: saved.sizeBytes,
        downloadStatus: 'completed',
        progressPct: 100,
        updatedAt: new Date().toISOString(),
      });
      showToast(
        isId
          ? `${surah.nameTransliteration} tersimpan offline (${(saved.sizeBytes / 1_048_576).toFixed(1)} MB).`
          : `${surah.nameTransliteration} saved offline (${(saved.sizeBytes / 1_048_576).toFixed(1)} MB).`,
        'success',
      );
    } catch (err) {
      if (controller.signal.aborted) {
        removeAudioCache(cacheId);
      } else {
        upsertAudioCache({
          id: cacheId,
          reciterId: reciter.id,
          scopeType: 'surah',
          scopeKey: String(surah.number),
          sizeBytes: estBytes,
          downloadStatus: 'failed',
          progressPct: 0,
          updatedAt: new Date().toISOString(),
        });
        showToast(
          isId
            ? `Gagal mengunduh audio (${err instanceof Error ? err.message : 'offline'}).`
            : `Audio download failed (${err instanceof Error ? err.message : 'offline'}).`,
          'error',
        );
      }
    } finally {
      if (downloadAbortRef.current === controller) {
        downloadAbortRef.current = null;
      }
      setIsDownloadingAudio(false);
    }
  };

  const handleCopyAyah = async (ayahNumber: number) => {
    if (!surah) return;
    const item = ayahs.find((a) => a.ayahNumber === ayahNumber);
    if (!item) return;

    const arabic = preferences.quranScript === 'uthmani' ? item.textUthmani : item.textSimple;
    const translation = isId ? item.translationId : item.translationEn;
    const parts = [arabic];
    if (preferences.showTransliteration) parts.push(item.transliteration);
    if (preferences.showTranslation) parts.push(translation);
    parts.push(`— ${surah.nameTransliteration} (${surah.number}:${item.ayahNumber})`);
    const formatted = parts.join('\n\n');

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedKey(`${surah.number}:${item.ayahNumber}`);
      showToast(
        isId
          ? `Ayat ${surah.number}:${item.ayahNumber} disalin ke papan klip.`
          : `Ayah ${surah.number}:${item.ayahNumber} copied to clipboard.`,
        'success',
      );
    } catch {
      showToast(
        isId
          ? 'Gagal menyalin teks. Izinkan akses papan klip di peramban.'
          : 'Copy failed. Allow clipboard access in your browser.',
        'error',
      );
    }
  };

  const handleBookmarkAyah = (ayahNumber: number) => {
    if (!surah) return;
    const targetKey = `${surah.number}:${ayahNumber}`;
    const wasBookmarked = bookmarkedKeys.has(targetKey);
    toggleBookmark('ayah', targetKey, "Al-Qur'an");
    setReadingProgress(surah.number, ayahNumber);
    showToast(
      wasBookmarked
        ? isId
          ? `Marka ${targetKey} dihapus.`
          : `Bookmark ${targetKey} removed.`
        : isId
          ? `Marka ${targetKey} disimpan.`
          : `Bookmark ${targetKey} saved.`,
      'info',
    );
  };

  if (!surah) {
    return (
      <div className="space-y-4">
        <StatusBanner
          variant="error"
          title={isId ? 'Surah tidak ditemukan' : 'Surah not found'}
          description={
            isId
              ? 'Nomor surah harus berada di antara 1 sampai 114.'
              : 'Surah number must be between 1 and 114.'
          }
          action={
            <Link to="/quran">
              <Button variant="primary" size="sm">
                {isId ? "Kembali ke Indeks Al-Qur'an" : "Back to Qur'an Index"}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const juzLabel =
    surah.startJuz === surah.endJuz
      ? `Juz ${surah.startJuz}`
      : `Juz ${surah.startJuz}–${surah.endJuz}`;
  const revelationLabel =
    surah.revelationPlace === 'makkah'
      ? isId
        ? 'Makkiyah'
        : 'Meccan'
      : isId
        ? 'Madaniyah'
        : 'Medinan';
  const surahTranslation = isId ? surah.nameTranslationId : surah.nameTranslationEn;
  const bismillahText =
    preferences.quranScript === 'uthmani' ? BISMILLAH_UTHMANI : BISMILLAH_SIMPLE;

  const translationStyle = {
    '--mp-trans-scale': String(preferences.translationFontScale),
  } as CSSProperties;

  return (
    <div className="space-y-5">
      {/* Back navigation (standalone page only) */}
      {!embedded && (
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/quran"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-pill px-3 text-sm font-semibold text-accent hover:bg-surface-container md:min-h-[36px]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isId ? "Indeks Al-Qur'an" : "Qur'an Index"}</span>
          </Link>
          <span className="font-mono text-xs font-semibold text-text-muted mp-tabular">
            {surah.number} / 114
          </span>
        </div>
      )}

      {/* Surah Header Hero Card (.mp-night) */}
      <Card variant="night" radius="xl" className="p-5 md:p-7">
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <Eyebrow>
                {isId ? `SURAH ${surah.number}` : `SURAH ${surah.number}`} · {juzLabel}
              </Eyebrow>
              <h1 className="text-2xl font-bold tracking-tight text-text md:text-3xl">
                {surah.nameTransliteration}
              </h1>
              <p className="text-sm text-text-muted md:text-base">{surahTranslation}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="rounded-pill border border-border bg-surface px-3 py-0.5 text-xs font-semibold text-text-muted">
                  {revelationLabel}
                </span>
                <span className="rounded-pill border border-border bg-surface px-3 py-0.5 font-mono text-xs font-semibold text-text-muted mp-tabular">
                  {surah.ayahCount} {isId ? 'Ayat' : 'Ayahs'}
                </span>
                <span
                  className={cn(
                    'rounded-pill border px-3 py-0.5 font-mono text-xs font-semibold uppercase',
                    ayahsSource === 'network' && 'border-accent/40 bg-accent/15 text-accent',
                    ayahsSource === 'cache' && 'border-success/40 bg-success/15 text-success',
                    ayahsSource === 'seed' && 'border-border bg-surface text-text-muted',
                  )}
                >
                  {isLoadingAyahs ? (isId ? 'Memuat…' : 'Loading…') : ayahsSource}
                </span>
                {isSurahDownloaded && (
                  <span className="rounded-pill bg-gold/20 px-3 py-0.5 font-mono text-xs font-semibold text-gold">
                    {isId ? 'Audio Offline' : 'Offline Audio'}
                  </span>
                )}
              </div>
            </div>

            <p
              dir="rtl"
              lang="ar"
              className="shrink-0 font-arabic text-4xl leading-relaxed text-gold md:text-5xl"
            >
              {surah.nameArabic}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="md"
              glow
              onClick={handlePlaySurah}
              leftIcon={
                isThisSurahPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {isThisSurahPlaying
                ? isId
                  ? 'Jeda Tilawah'
                  : 'Pause'
                : isId
                  ? 'Putar Surah'
                  : 'Play Surah'}
            </Button>
            <Button
              variant="secondary"
              size="md"
              loading={isDownloadingAudio}
              onClick={handleToggleSurahDownload}
              aria-pressed={isSurahDownloaded}
              leftIcon={
                isDownloadingAudio ? undefined : isSurahDownloaded ? (
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                ) : (
                  <CloudDownload className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {isDownloadingAudio
                ? downloadPct !== null
                  ? `${downloadPct}%`
                  : isId
                    ? 'Mengunduh…'
                    : 'Saving…'
                : isSurahDownloaded
                  ? isId
                    ? 'Tersimpan'
                    : 'Offline Ready'
                  : isId
                    ? 'Unduh Audio'
                    : 'Save Audio'}
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setDisplayModalOpen(true)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
            >
              {isId ? 'Tampilan' : 'Display'}
            </Button>
          </div>

          {/* Bismillah — strictly honors surah.bismillahPre (omitted on Surah 1 & Surah 9) */}
          {surah.bismillahPre && (
            <div className="border-t border-border pt-5 text-center">
              <p dir="rtl" lang="ar" className="mp-arabic text-center text-text">
                {bismillahText}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Reading Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          variant="segmented"
          ariaLabel={isId ? 'Mode baca Al-Qur\'an' : "Qur'an reading mode"}
          options={[
            { value: 'list', label: isId ? 'Per Ayat' : 'Verse-by-Verse' },
            { value: 'mushaf', label: 'Mushaf' },
          ]}
          selected={[preferences.readerMode]}
          onChange={([next]) => {
            if (next === 'list' || next === 'mushaf') {
              updatePreferences({ readerMode: next as ReaderMode });
            }
          }}
        />
        <span className="text-xs text-text-muted">
          {preferences.quranScript === 'uthmani' ? 'Uthmani' : isId ? 'Sederhana' : 'Simple'} ·{' '}
          {Math.round(preferences.arabicFontScale * 100)}%
        </span>
      </div>

      {/* Loading state while fetching non-seeded surah from AlQuran.Cloud / IndexedDB */}
      {isLoadingAyahs && ayahs.length === 0 && (
        <div
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            <span>
              {isId
                ? `Memuat Surah ${surah.nameTransliteration} (5 edisi)…`
                : `Loading Surah ${surah.nameTransliteration} (5 editions)…`}
            </span>
          </div>
          <div className="space-y-2.5 animate-pulse motion-reduce:animate-none">
            <div className="h-8 w-full rounded-md bg-surface-container" />
            <div className="h-4 w-3/4 rounded-md bg-surface-container" />
            <div className="h-4 w-1/2 rounded-md bg-surface-container" />
          </div>
        </div>
      )}

      {/* Honest Data Scope Notice when falling back to partial offline seed */}
      {!isLoadingAyahs && ayahsSource === 'seed' && !isFullSeeded && (
        <StatusBanner
          variant="offline"
          title={
            ayahs.length > 0
              ? isId
                ? `Mode offline (${ayahs.length} dari ${surah.ayahCount} ayat seed)`
                : `Offline fallback (${ayahs.length} of ${surah.ayahCount} seed ayahs)`
              : isId
                ? 'Surah belum tersimpan di cache offline'
                : 'Surah not cached offline yet'
          }
          description={
            isId
              ? 'Tidak dapat mengambil teks lengkap dari AlQuran.Cloud API saat ini. Sambungkan ke internet lalu tekan Coba Lagi untuk menyimpan 5 edisi verbatim ke IndexedDB.'
              : 'Could not fetch complete text from AlQuran.Cloud API right now. Reconnect and click Retry to cache all 5 verbatim editions into IndexedDB.'
          }
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setReloadTick((v) => v + 1)}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('common.retry')}
              </Button>
              {ayahs.length === 0 && (
                <>
                  <Button variant="outline" size="sm" onClick={() => handleNavigateSurah(1)}>
                    Al-Fatihah
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleNavigateSurah(112)}>
                    Al-Ikhlas
                  </Button>
                </>
              )}
            </div>
          }
        />
      )}

      {/* Ayah Content */}
      {!isLoadingAyahs && ayahs.length === 0 ? (
        <StatusBanner
          variant="empty"
          title={
            isId
              ? `Surah ${surah.nameTransliteration} belum termasuk dalam seed offline`
              : `Surah ${surah.nameTransliteration} is not in the offline seed yet`
          }
          description={
            isId
              ? 'Coba surah lengkap bawaan (1, 112, 113, 114) atau sampel pilihan (2:255, 18, 36, 67).'
              : 'Try a fully bundled surah (1, 112, 113, 114) or featured samples (2:255, 18, 36, 67).'
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="primary" size="sm" onClick={() => handleNavigateSurah(1)}>
                Al-Fatihah (1)
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleNavigateSurah(2, 255)}>
                Ayat Kursi (2:255)
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleNavigateSurah(114)}>
                An-Nas (114)
              </Button>
            </div>
          }
        />
      ) : preferences.readerMode === 'mushaf' ? (
        <Card variant="surface" radius="xl" className="p-6 md:p-10">
          <div
            dir="rtl"
            lang="ar"
            className="mp-arabic text-center leading-[2.4] text-text"
          >
            {ayahs.map((ayah, idx) => {
              const prevAyah = idx > 0 ? ayahs[idx - 1] : null;
              const hasGap = prevAyah !== null && ayah.ayahNumber > prevAyah.ayahNumber + 1;
              const targetKey = `${surah.number}:${ayah.ayahNumber}`;
              const bookmarked = bookmarkedKeys.has(targetKey);
              const playing = Boolean(
                audioPlayer.isPlaying &&
                  audioPlayer.activeTrack?.surahNumber === surah.number &&
                  (!ayahLevel || audioPlayer.activeTrack?.ayahNumber === ayah.ayahNumber),
              );
              const arabicText =
                preferences.quranScript === 'uthmani' ? ayah.textUthmani : ayah.textSimple;

              return (
                <span key={targetKey} id={`ayah-${surah.number}-${ayah.ayahNumber}`}>
                  {hasGap && prevAyah && (
                    <span
                      dir="ltr"
                      className="mx-2 my-3 block text-center font-mono text-xs font-semibold text-text-muted"
                    >
                      ··· {isId ? 'Ayat' : 'Ayah'} {prevAyah.ayahNumber + 1}–{ayah.ayahNumber - 1} ···
                    </span>
                  )}
                  <span
                    className={cn(
                      'inline rounded-md px-1 transition-colors',
                      playing && 'bg-accent/15 text-accent',
                    )}
                  >
                    {arabicText}
                  </span>{' '}
                  <button
                    type="button"
                    onClick={() => handleBookmarkAyah(ayah.ayahNumber)}
                    onDoubleClick={() => handlePlayAyah(ayah.ayahNumber)}
                    title={
                      bookmarked
                        ? isId
                          ? `Hapus marka ${targetKey}`
                          : `Remove bookmark ${targetKey}`
                        : isId
                          ? `Tandai ${targetKey}`
                          : `Bookmark ${targetKey}`
                    }
                    aria-label={`${isId ? 'Ayat' : 'Ayah'} ${ayah.ayahNumber}${bookmarked ? (isId ? ' (ditandai)' : ' (bookmarked)') : ''}`}
                    className={cn(
                      'mx-1 inline-flex h-8 min-w-8 items-center justify-center rounded-pill border px-2 align-middle font-mono text-xs font-bold transition-colors cursor-pointer',
                      bookmarked
                        ? 'border-gold bg-gold/15 text-gold'
                        : 'border-border bg-surface-low text-accent hover:bg-surface-container',
                    )}
                  >
                    {toArabicDigits(ayah.ayahNumber)}
                  </button>{' '}
                </span>
              );
            })}
          </div>
          <p className="mt-6 border-t border-border pt-4 text-center text-xs text-text-muted">
            {isId
              ? 'Ketuk nomor ayat untuk menyimpan atau menghapus marka. Klik dua kali untuk memutar audio.'
              : 'Tap an ayah number pill to toggle its bookmark. Double-click to play audio.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4" style={translationStyle}>
          {ayahs.map((ayah, idx) => {
            const prevAyah = idx > 0 ? ayahs[idx - 1] : null;
            const hasGap = prevAyah !== null && ayah.ayahNumber > prevAyah.ayahNumber + 1;
            const targetKey = `${surah.number}:${ayah.ayahNumber}`;
            const arabicText =
              preferences.quranScript === 'uthmani' ? ayah.textUthmani : ayah.textSimple;
            const translation = isId ? ayah.translationId : ayah.translationEn;
            const playing = Boolean(
              audioPlayer.isPlaying &&
                audioPlayer.activeTrack?.surahNumber === surah.number &&
                (!ayahLevel || audioPlayer.activeTrack?.ayahNumber === ayah.ayahNumber),
            );

            return (
              <div key={targetKey} className="space-y-4">
                {hasGap && prevAyah && (
                  <div className="flex items-center gap-3 px-2">
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                    <span className="rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-semibold text-text-muted mp-tabular">
                      {isId ? 'Ayat' : 'Ayah'} {prevAyah.ayahNumber + 1}–{ayah.ayahNumber - 1} · Wave 5
                    </span>
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  </div>
                )}

                <AyahCard
                  surahName={surah.nameTransliteration}
                  surahNumber={surah.number}
                  ayahNumber={ayah.ayahNumber}
                  arabicText={arabicText}
                  transliteration={preferences.showTransliteration ? ayah.transliteration : undefined}
                  translation={preferences.showTranslation ? translation : ''}
                  translationLang={language}
                  playing={playing}
                  bookmarked={bookmarkedKeys.has(targetKey)}
                  copied={copiedKey === targetKey}
                  onPlayToggle={() => handlePlayAyah(ayah.ayahNumber)}
                  onBookmarkToggle={() => handleBookmarkAyah(ayah.ayahNumber)}
                  onCopy={() => handleCopyAyah(ayah.ayahNumber)}
                  className={cn(
                    !preferences.showTranslation && '[&>p:last-child]:hidden',
                    preferences.showTranslation &&
                      '[&>p[dir="ltr"]:last-child]:text-[length:calc(1rem*var(--mp-trans-scale,1))]',
                  )}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Prev / Next Surah Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <Button
          variant="secondary"
          size="md"
          disabled={surah.number <= 1}
          onClick={() => handleNavigateSurah(surah.number - 1)}
          leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
        >
          {surah.number > 1
            ? getSurahMeta(surah.number - 1)?.nameTransliteration ?? (isId ? 'Sebelumnya' : 'Previous')
            : isId
              ? 'Awal'
              : 'Start'}
        </Button>

        <span className="font-mono text-xs font-semibold text-text-muted mp-tabular">
          {surah.number} / 114
        </span>

        <Button
          variant="secondary"
          size="md"
          disabled={surah.number >= 114}
          onClick={() => handleNavigateSurah(surah.number + 1)}
          rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
        >
          {surah.number < 114
            ? getSurahMeta(surah.number + 1)?.nameTransliteration ?? (isId ? 'Berikutnya' : 'Next')
            : isId
              ? 'Akhir'
              : 'End'}
        </Button>
      </footer>

      {/* Display Settings Modal */}
      <Modal
        open={displayModalOpen}
        onClose={() => setDisplayModalOpen(false)}
        title={isId ? 'Pengaturan Tampilan Baca' : 'Reader Display Settings'}
        description={
          isId
            ? 'Atur ukuran huruf Arab, terjemahan, skrip, dan visibilitas teks.'
            : 'Customize Arabic size, translation scale, script, and visible lines.'
        }
        closeLabel={t('common.close')}
        footer={
          <>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() =>
                updatePreferences({
                  arabicFontScale: 1,
                  translationFontScale: 1,
                  quranScript: 'uthmani',
                  showTransliteration: true,
                  showTranslation: true,
                })
              }
            >
              {t('common.reset')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setDisplayModalOpen(false)}>
              {t('common.finish')}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Live Preview */}
          <div className="rounded-lg border border-border bg-surface-low p-4">
            <p dir="rtl" lang="ar" className="mp-arabic mb-2 text-center text-text">
              {bismillahText}
            </p>
            {preferences.showTransliteration && (
              <p className="text-center text-xs italic text-text-muted">
                Bismillahir-rahmanir-rahim.
              </p>
            )}
            {preferences.showTranslation && (
              <p
                className="mt-1 text-center text-text"
                style={{ fontSize: `${preferences.translationFontScale}rem` }}
              >
                {isId
                  ? 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.'
                  : 'In the name of Allah, the Entirely Merciful, the Especially Merciful.'}
              </p>
            )}
          </div>

          {/* Arabic Font Scale */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="mp-arabic-scale" className="text-sm font-semibold text-text">
                {isId ? 'Ukuran Teks Arab' : 'Arabic Font Size'}
              </label>
              <span className="font-mono text-xs font-bold text-accent mp-tabular">
                {preferences.arabicFontScale.toFixed(2)}x
              </span>
            </div>
            <input
              id="mp-arabic-scale"
              type="range"
              min={0.8}
              max={1.8}
              step={0.05}
              value={preferences.arabicFontScale}
              onChange={(e) =>
                updatePreferences({ arabicFontScale: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent"
            />
          </div>

          {/* Translation Font Scale */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="mp-translation-scale" className="text-sm font-semibold text-text">
                {isId ? 'Ukuran Terjemahan' : 'Translation Font Size'}
              </label>
              <span className="font-mono text-xs font-bold text-accent mp-tabular">
                {preferences.translationFontScale.toFixed(2)}x
              </span>
            </div>
            <input
              id="mp-translation-scale"
              type="range"
              min={0.85}
              max={1.5}
              step={0.05}
              value={preferences.translationFontScale}
              onChange={(e) =>
                updatePreferences({ translationFontScale: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent"
            />
          </div>

          {/* Script Toggle */}
          <div className="space-y-2">
            <Eyebrow>{isId ? 'SKRIP ARAB' : 'ARABIC SCRIPT'}</Eyebrow>
            <FilterChips
              variant="segmented"
              ariaLabel={isId ? 'Pilih skrip Arab' : 'Select Arabic script'}
              options={[
                { value: 'uthmani', label: 'Uthmani' },
                { value: 'simple', label: isId ? 'Sederhana (Imlai)' : 'Simple' },
              ]}
              selected={[preferences.quranScript]}
              onChange={([next]) => {
                if (next === 'uthmani' || next === 'simple') {
                  updatePreferences({ quranScript: next as QuranScript });
                }
              }}
            />
          </div>

          {/* Transliteration & Translation Toggles */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={preferences.showTransliteration}
              onClick={() =>
                updatePreferences({ showTransliteration: !preferences.showTransliteration })
              }
              className={cn(
                'flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 text-sm font-semibold transition-colors cursor-pointer',
                preferences.showTransliteration
                  ? 'border-accent bg-surface-container text-accent'
                  : 'border-border bg-surface-low text-text-muted',
              )}
            >
              <span>{isId ? 'Transliterasi' : 'Transliteration'}</span>
              <span className="font-mono text-xs">
                {preferences.showTransliteration ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={preferences.showTranslation}
              onClick={() =>
                updatePreferences({ showTranslation: !preferences.showTranslation })
              }
              className={cn(
                'flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 text-sm font-semibold transition-colors cursor-pointer',
                preferences.showTranslation
                  ? 'border-accent bg-surface-container text-accent'
                  : 'border-border bg-surface-low text-text-muted',
              )}
            >
              <span>{isId ? 'Terjemahan' : 'Translation'}</span>
              <span className="font-mono text-xs">
                {preferences.showTranslation ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>
      </Modal>

      <Toast
        open={toast.open}
        message={toast.message}
        variant={toast.variant}
        onDismiss={() => setToast((prev) => ({ ...prev, open: false }))}
        dismissLabel={t('common.close')}
        className={audioPlayer.activeTrack ? 'mb-32 md:mb-16' : 'mb-16 md:mb-0'}
      />
    </div>
  );
}

export default QuranReaderPage;
