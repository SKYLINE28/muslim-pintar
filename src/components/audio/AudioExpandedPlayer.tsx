import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  SkipBack,
  SkipForward,
  Timer,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Button, Card, Eyebrow, Modal, StatusBanner, cn } from '../ui';
import {
  RECITERS_SEED,
  getSurahMeta,
  type ReciterSeed,
} from '../../data/quranSeed';
import {
  useAppStore,
  type AudioRepeatMode,
} from '../../store/appStore';
import { useI18n } from '../../i18n/useI18n';
import { downloadSurahAudioToCache } from '../../services/api/quranApi';
import {
  deleteAudioBlob,
  getAudioBlob,
  makeAudioBlobKey,
} from '../../services/storage/indexedDbStorage';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;
const SLEEP_TIMERS: ReadonlyArray<number | null> = [null, 15, 30, 60];

export function getReciterById(reciterId: string): ReciterSeed {
  return RECITERS_SEED.find((r) => r.id === reciterId) ?? RECITERS_SEED[0];
}

export function isAyahLevelReciter(reciter: ReciterSeed): boolean {
  return reciter.baseUrlTemplate.includes('{ayahPad3}');
}

export function buildReciterAudioUrl(
  reciter: ReciterSeed,
  surahNumber: number,
  ayahNumber = 1,
): string {
  const safeSurah = Math.max(1, Math.min(114, Math.floor(surahNumber)));
  const safeAyah = Math.max(1, Math.floor(ayahNumber));
  return reciter.baseUrlTemplate
    .replace('{surahPad3}', String(safeSurah).padStart(3, '0'))
    .replace('{ayahPad3}', String(safeAyah).padStart(3, '0'))
    .replace('{surah}', String(safeSurah));
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function estimateSurahAudioSizeBytes(ayahCount: number, bitrateKbps: number): number {
  const avgSecPerAyah = 9;
  const bits = ayahCount * avgSecPerAyah * bitrateKbps * 1000;
  return Math.max(250_000, Math.round(bits / 8));
}

function formatSizeMb(bytes: number): string {
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

export interface AudioExpandedPlayerProps {
  currentTime?: number;
  duration?: number;
  isLoading?: boolean;
  error?: string | null;
  sleepRemainingSec?: number | null;
  onSeek?: (seconds: number) => void;
  onRetry?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSelectReciter?: (reciterId: string) => void;
}

export function AudioExpandedPlayer({
  currentTime = 0,
  duration = 0,
  isLoading = false,
  error = null,
  sleepRemainingSec = null,
  onSeek,
  onRetry,
  onPrev,
  onNext,
  onSelectReciter,
}: AudioExpandedPlayerProps) {
  const { language, t } = useI18n();
  const isId = language === 'id';

  const audioPlayer = useAppStore((s) => s.audioPlayer);
  const audioCache = useAppStore((s) => s.audioCache);
  const setAudioPlayer = useAppStore((s) => s.setAudioPlayer);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const playTrack = useAppStore((s) => s.playTrack);
  const upsertAudioCache = useAppStore((s) => s.upsertAudioCache);
  const removeAudioCache = useAppStore((s) => s.removeAudioCache);

  const activeTrack = audioPlayer.activeTrack;
  const surahNumber = activeTrack?.surahNumber ?? 1;
  const reciter = getReciterById(activeTrack?.reciterId ?? RECITERS_SEED[0].id);
  const cacheKey = makeAudioBlobKey(reciter.id, 'surah', String(surahNumber));

  const [blobSizeBytes, setBlobSizeBytes] = useState<number | null>(null);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    setDownloadError(null);
    if (!activeTrack) {
      setBlobSizeBytes(null);
      return;
    }
    getAudioBlob(cacheKey)
      .then((entry) => {
        if (!cancelled) {
          setBlobSizeBytes(entry ? entry.sizeBytes : null);
        }
      })
      .catch(() => {
        if (!cancelled) setBlobSizeBytes(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTrack, cacheKey]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  if (!activeTrack) return null;

  const surah = getSurahMeta(activeTrack.surahNumber);
  const ayahLevel = isAyahLevelReciter(reciter);

  const cacheEntry = audioCache.find((entry) => entry.id === cacheKey);
  const isCached = blobSizeBytes !== null || cacheEntry?.downloadStatus === 'completed';
  const displayedSizeBytes =
    blobSizeBytes ??
    cacheEntry?.sizeBytes ??
    estimateSurahAudioSizeBytes(surah?.ayahCount ?? 7, reciter.bitrateKbps);
  const estimatedBytes = estimateSurahAudioSizeBytes(surah?.ayahCount ?? 7, reciter.bitrateKbps);

  const handleClose = () => {
    setAudioPlayer({ expandedOpen: false });
  };

  const handleTogglePlay = () => {
    if (error && onRetry) {
      onRetry();
      return;
    }
    setAudioPlayer({ isPlaying: !audioPlayer.isPlaying });
  };

  const handlePickReciter = (nextReciterId: string) => {
    if (onSelectReciter) {
      onSelectReciter(nextReciterId);
      return;
    }
    const nextReciter = getReciterById(nextReciterId);
    const nextAyahLevel = isAyahLevelReciter(nextReciter);
    const nextAyah = nextAyahLevel ? activeTrack.ayahNumber ?? 1 : undefined;
    updatePreferences({ selectedReciterId: nextReciterId });
    playTrack({
      reciterId: nextReciterId,
      surahNumber: activeTrack.surahNumber,
      ayahNumber: nextAyah,
      title: surah?.nameTransliteration ?? activeTrack.title,
      subtitle: nextReciter.displayName,
      url: buildReciterAudioUrl(nextReciter, activeTrack.surahNumber, nextAyah ?? 1),
    });
  };

  const handleToggleOfflineDownload = async () => {
    if (isDownloading) {
      abortRef.current?.abort();
      setIsDownloading(false);
      setDownloadPct(null);
      return;
    }

    if (isCached) {
      try {
        await deleteAudioBlob(cacheKey);
      } catch {
        // Best-effort IndexedDB delete
      }
      removeAudioCache(cacheKey);
      setBlobSizeBytes(null);
      setDownloadPct(null);
      setDownloadError(null);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsDownloading(true);
    setDownloadPct(0);
    setDownloadError(null);

    upsertAudioCache({
      id: cacheKey,
      reciterId: reciter.id,
      scopeType: 'surah',
      scopeKey: String(activeTrack.surahNumber),
      sizeBytes: estimatedBytes,
      downloadStatus: 'downloading',
      progressPct: 0,
      updatedAt: new Date().toISOString(),
    });

    try {
      const saved = await downloadSurahAudioToCache(
        reciter,
        activeTrack.surahNumber,
        (prog) => {
          const pct = prog.progressPct ?? 0;
          setDownloadPct(prog.progressPct);
          upsertAudioCache({
            id: cacheKey,
            reciterId: reciter.id,
            scopeType: 'surah',
            scopeKey: String(activeTrack.surahNumber),
            sizeBytes: prog.totalBytes ?? prog.loadedBytes,
            downloadStatus: 'downloading',
            progressPct: pct,
            updatedAt: new Date().toISOString(),
          });
        },
        controller.signal,
      );

      setBlobSizeBytes(saved.sizeBytes);
      setDownloadPct(100);
      upsertAudioCache({
        id: cacheKey,
        reciterId: reciter.id,
        scopeType: 'surah',
        scopeKey: String(activeTrack.surahNumber),
        sizeBytes: saved.sizeBytes,
        downloadStatus: 'completed',
        progressPct: 100,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      if (controller.signal.aborted) {
        removeAudioCache(cacheKey);
      } else {
        const msg =
          err instanceof Error ? err.message : isId ? 'Unduhan gagal.' : 'Download failed.';
        setDownloadError(msg);
        upsertAudioCache({
          id: cacheKey,
          reciterId: reciter.id,
          scopeType: 'surah',
          scopeKey: String(activeTrack.surahNumber),
          sizeBytes: estimatedBytes,
          downloadStatus: 'failed',
          progressPct: 0,
          updatedAt: new Date().toISOString(),
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsDownloading(false);
    }
  };

  const repeatOptions: Array<{ value: AudioRepeatMode; label: string; Icon: typeof Repeat }> = [
    { value: 'off', label: isId ? 'Mati' : 'Off', Icon: Repeat },
    { value: 'ayah', label: isId ? 'Ulang Ayat' : 'Repeat Ayah', Icon: Repeat1 },
    { value: 'surah', label: isId ? 'Ulang Surah' : 'Repeat Surah', Icon: Repeat },
  ];

  const maxScrub = duration > 0 ? duration : 100;
  const currentScrub = Math.min(currentTime, maxScrub);

  return (
    <Modal
      open={audioPlayer.expandedOpen}
      onClose={handleClose}
      title={isId ? 'Pemutar Tilawah' : 'Recitation Player'}
      description={
        ayahLevel
          ? isId
            ? 'Aliran audio per ayat dari arsip EveryAyah.'
            : 'Per-ayah audio stream from EveryAyah archive.'
          : isId
            ? 'Aliran audio per surah dari CDN AlQuran.Cloud.'
            : 'Per-surah audio stream from AlQuran.Cloud CDN.'
      }
      closeLabel={t('common.close')}
      className="max-w-[560px]"
    >
      <div className="space-y-5">
        {/* Track Hero */}
        <Card variant="night" radius="xl" className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <Eyebrow>
                {activeTrack.ayahNumber
                  ? `${isId ? 'SURAH' : 'SURAH'} ${activeTrack.surahNumber}:${activeTrack.ayahNumber}`
                  : `${isId ? 'SURAH' : 'SURAH'} ${activeTrack.surahNumber}`}
              </Eyebrow>
              <h3 className="truncate text-xl font-bold text-text">
                {surah?.nameTransliteration ?? activeTrack.title}
              </h3>
              <p className="truncate text-sm text-text-muted">
                {reciter.displayName}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="rounded-pill border border-border bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold uppercase text-text-muted">
                  {reciter.style}
                </span>
                <span className="rounded-pill border border-border bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold text-gold mp-tabular">
                  {reciter.bitrateKbps} kbps
                </span>
              </div>
            </div>
            {surah && (
              <p
                dir="rtl"
                lang="ar"
                className="shrink-0 font-arabic text-3xl leading-relaxed text-gold"
              >
                {surah.nameArabic}
              </p>
            )}
          </div>
        </Card>

        {/* Honest Error Banner */}
        {error && (
          <StatusBanner
            variant="offline"
            title={isId ? 'Audio belum dapat diputar' : 'Audio stream unavailable'}
            description={error}
            action={
              onRetry ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('common.retry')}
                </Button>
              ) : undefined
            }
          />
        )}

        {/* Scrubber */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-text-muted mp-tabular">
            <span className="inline-flex items-center gap-1.5">
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              )}
              <span>{formatAudioTime(currentTime)}</span>
            </span>
            <span>{duration > 0 ? formatAudioTime(duration) : '--:--'}</span>
          </div>
          <label className="sr-only" htmlFor="mp-audio-scrubber">
            {isId ? 'Posisi audio' : 'Audio seek position'}
          </label>
          <input
            id="mp-audio-scrubber"
            type="range"
            min={0}
            max={maxScrub}
            step={0.5}
            value={currentScrub}
            disabled={duration <= 0 || !onSeek}
            onChange={(e) => onSeek?.(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="secondary"
            size="md"
            onClick={onPrev}
            aria-label={isId ? 'Sebelumnya' : 'Previous'}
            disabled={!onPrev}
            className="h-12 w-12 rounded-pill p-0"
          >
            <SkipBack className="h-5 w-5" aria-hidden="true" />
          </Button>
          <Button
            variant="primary"
            size="lg"
            glow
            onClick={handleTogglePlay}
            aria-label={
              audioPlayer.isPlaying
                ? isId
                  ? 'Jeda tilawah'
                  : 'Pause recitation'
                : isId
                  ? 'Putar tilawah'
                  : 'Play recitation'
            }
            className="h-14 w-14 rounded-pill p-0"
          >
            {audioPlayer.isPlaying ? (
              <Pause className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Play className="ml-0.5 h-6 w-6" aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={onNext}
            aria-label={isId ? 'Berikutnya' : 'Next'}
            disabled={!onNext}
            className="h-12 w-12 rounded-pill p-0"
          >
            <SkipForward className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        {/* Repeat Mode */}
        <div className="space-y-2">
          <Eyebrow>{isId ? 'MODE ULANG' : 'REPEAT MODE'}</Eyebrow>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={isId ? 'Mode ulang audio' : 'Audio repeat mode'}>
            {repeatOptions.map((opt) => {
              const active = audioPlayer.repeatMode === opt.value;
              const Icon = opt.Icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAudioPlayer({ repeatMode: opt.value })}
                  className={cn(
                    'flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill border px-3 text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-border bg-surface-low text-text-muted hover:bg-surface-container hover:text-text',
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback Speed */}
        <div className="space-y-2">
          <Eyebrow>{isId ? 'KECEPATAN PUTAR' : 'PLAYBACK SPEED'}</Eyebrow>
          <div className="flex flex-wrap gap-2" role="group" aria-label={isId ? 'Kecepatan putar' : 'Playback speed'}>
            {PLAYBACK_RATES.map((rate) => {
              const active = Math.abs(audioPlayer.playbackRate - rate) < 0.01;
              return (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAudioPlayer({ playbackRate: rate })}
                  className={cn(
                    'min-h-[44px] min-w-[56px] flex-1 rounded-pill border px-3 font-mono text-xs font-bold transition-colors mp-tabular cursor-pointer',
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-border bg-surface-low text-text-muted hover:bg-surface-container hover:text-text',
                  )}
                >
                  {rate}x
                </button>
              );
            })}
          </div>
        </div>

        {/* Sleep Timer */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Eyebrow>{isId ? 'PENGATUR WAKTU TIDUR' : 'SLEEP TIMER'}</Eyebrow>
            {sleepRemainingSec !== null && sleepRemainingSec > 0 && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-surface-container px-2.5 py-0.5 font-mono text-xs font-semibold text-accent mp-tabular">
                <Timer className="h-3 w-3" aria-hidden="true" />
                {formatAudioTime(sleepRemainingSec)}
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label={isId ? 'Pengatur waktu tidur' : 'Sleep timer'}>
            {SLEEP_TIMERS.map((minutes) => {
              const active = audioPlayer.sleepTimerMin === minutes;
              const label = minutes === null ? (isId ? 'Mati' : 'Off') : `${minutes}m`;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAudioPlayer({ sleepTimerMin: minutes })}
                  className={cn(
                    'min-h-[44px] rounded-pill border px-3 text-xs font-semibold transition-colors mp-tabular cursor-pointer',
                    active
                      ? 'border-accent bg-accent text-on-accent'
                      : 'border-border bg-surface-low text-text-muted hover:bg-surface-container hover:text-text',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reciter Picker */}
        <div className="space-y-2">
          <Eyebrow>{isId ? 'PILIH QARI' : 'RECITER'}</Eyebrow>
          <div className="space-y-2" role="group" aria-label={isId ? 'Daftar qari' : 'Reciter list'}>
            {RECITERS_SEED.map((item) => {
              const active = item.id === reciter.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handlePickReciter(item.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer',
                    active
                      ? 'border-accent bg-surface-container text-text'
                      : 'border-border bg-surface-low text-text hover:bg-surface-container',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.displayName}</p>
                    <p className="truncate text-xs text-text-muted">
                      {item.style} · {item.bitrateKbps} kbps ·{' '}
                      {isAyahLevelReciter(item)
                        ? isId
                          ? 'per ayat'
                          : 'per ayah'
                        : isId
                          ? 'per surah'
                          : 'per surah'}
                    </p>
                  </div>
                  {active && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-text-muted">{reciter.licenseAttribution}</p>
        </div>

        {/* Offline Download Manager (IndexedDB Audio Blob Cache) */}
        <div className="rounded-lg border border-border bg-surface-low p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-text">
                {isDownloading
                  ? isId
                    ? `Mengunduh audio offline… ${downloadPct !== null ? `${downloadPct}%` : ''}`
                    : `Downloading offline audio… ${downloadPct !== null ? `${downloadPct}%` : ''}`
                  : isCached
                    ? isId
                      ? 'Tersimpan offline (IndexedDB)'
                      : 'Saved offline (IndexedDB)'
                    : isId
                      ? 'Unduh surah untuk diputar offline'
                      : 'Download surah for offline playback'}
              </p>
              <p className="text-xs text-text-muted mp-tabular">
                {isCached
                  ? `${isId ? 'Ukuran tersimpan' : 'Stored size'}: ${formatSizeMb(displayedSizeBytes)}`
                  : `${isId ? 'Estimasi ukuran' : 'Est. size'}: ~${formatSizeMb(estimatedBytes)}`}
                {isDownloading && downloadPct !== null ? ` · ${downloadPct}%` : ''}
              </p>
            </div>
            <Button
              variant={isCached ? 'outline' : 'secondary'}
              size="sm"
              loading={isDownloading}
              onClick={handleToggleOfflineDownload}
              leftIcon={
                isCached ? (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CloudDownload className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {isDownloading
                ? isId
                  ? 'Batal'
                  : 'Cancel'
                : isCached
                  ? isId
                    ? 'Hapus Cache'
                    : 'Delete'
                  : isId
                    ? 'Unduh'
                    : 'Download'}
            </Button>
          </div>
          {isDownloading && (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={downloadPct ?? 0}
              className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-container"
            >
              <div
                className="h-full rounded-pill bg-accent transition-[width] duration-150"
                style={{ width: `${Math.max(4, downloadPct ?? 12)}%` }}
              />
            </div>
          )}
          {downloadError && (
            <p role="alert" className="text-xs font-medium text-warning">
              {isId
                ? `Gagal mengunduh audio (${downloadError}). Pastikan perangkat online.`
                : `Download failed (${downloadError}). Ensure you are online.`}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
