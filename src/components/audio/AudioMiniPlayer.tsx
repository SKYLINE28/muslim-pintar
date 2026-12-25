import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  WifiOff,
  X,
} from 'lucide-react';
import { Button, cn } from '../ui';
import { getSurahMeta } from '../../data/quranSeed';
import { useAppStore } from '../../store/appStore';
import { useI18n } from '../../i18n/useI18n';
import {
  getCachedAudioObjectUrl,
  revokeAudioObjectUrl,
} from '../../services/api/quranApi';
import { makeAudioBlobKey } from '../../services/storage/indexedDbStorage';
import {
  AudioExpandedPlayer,
  buildReciterAudioUrl,
  formatAudioTime,
  getReciterById,
  isAyahLevelReciter,
} from './AudioExpandedPlayer';

export {
  buildReciterAudioUrl,
  formatAudioTime,
  getReciterById,
  isAyahLevelReciter,
} from './AudioExpandedPlayer';

export function AudioMiniPlayer() {
  const { language, t } = useI18n();
  const isId = language === 'id';

  const audioPlayer = useAppStore((s) => s.audioPlayer);
  const setAudioPlayer = useAppStore((s) => s.setAudioPlayer);
  const playTrack = useAppStore((s) => s.playTrack);
  const updatePreferences = useAppStore((s) => s.updatePreferences);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [isPlayingOfflineCache, setIsPlayingOfflineCache] = useState(false);

  const activeTrack = audioPlayer.activeTrack;
  const activeUrl = activeTrack?.url ?? null;
  const activeReciterId = activeTrack?.reciterId ?? null;
  const activeSurahNumber = activeTrack?.surahNumber ?? null;
  const activeAyahNumber = activeTrack?.ayahNumber;

  // Prefer cached IndexedDB surah blob (plays 100% offline) before streaming CDN URL
  useEffect(() => {
    let cancelled = false;

    const cleanupPrevObjectUrl = () => {
      if (objectUrlRef.current) {
        revokeAudioObjectUrl(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };

    if (!activeTrack || !activeUrl || !activeReciterId || !activeSurahNumber) {
      cleanupPrevObjectUrl();
      setResolvedSrc(null);
      setIsPlayingOfflineCache(false);
      return;
    }

    // Per-ayah playback uses the specific ayah stream URL; full-surah playback checks cached blob first
    if (activeAyahNumber !== undefined) {
      cleanupPrevObjectUrl();
      setResolvedSrc(activeUrl);
      setIsPlayingOfflineCache(false);
      return;
    }

    const cacheKey = makeAudioBlobKey(activeReciterId, 'surah', String(activeSurahNumber));
    getCachedAudioObjectUrl(cacheKey)
      .then((blobUrl) => {
        if (cancelled) {
          if (blobUrl) revokeAudioObjectUrl(blobUrl);
          return;
        }
        cleanupPrevObjectUrl();
        if (blobUrl) {
          objectUrlRef.current = blobUrl;
          setResolvedSrc(blobUrl);
          setIsPlayingOfflineCache(true);
        } else {
          setResolvedSrc(activeUrl);
          setIsPlayingOfflineCache(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        cleanupPrevObjectUrl();
        setResolvedSrc(activeUrl);
        setIsPlayingOfflineCache(false);
      });

    return () => {
      cancelled = true;
      cleanupPrevObjectUrl();
    };
  }, [activeTrack, activeUrl, activeReciterId, activeSurahNumber, activeAyahNumber]);

  const navigateTrack = useCallback(
    (delta: -1 | 1, forceSurahWrap = false) => {
      const track = useAppStore.getState().audioPlayer.activeTrack;
      if (!track) return;
      const reciter = getReciterById(track.reciterId);
      const surah = getSurahMeta(track.surahNumber);
      const ayahLevel = isAyahLevelReciter(reciter);

      if (ayahLevel && track.ayahNumber && surah) {
        let nextSurahNumber = track.surahNumber;
        let nextAyah = track.ayahNumber + delta;

        if (forceSurahWrap && nextAyah > surah.ayahCount) {
          nextAyah = 1;
        } else if (nextAyah > surah.ayahCount) {
          if (track.surahNumber >= 114) {
            setAudioPlayer({ isPlaying: false });
            return;
          }
          nextSurahNumber = track.surahNumber + 1;
          nextAyah = 1;
        } else if (nextAyah < 1) {
          if (track.surahNumber <= 1) {
            nextAyah = 1;
          } else {
            nextSurahNumber = track.surahNumber - 1;
            const prevSurah = getSurahMeta(nextSurahNumber);
            nextAyah = prevSurah?.ayahCount ?? 1;
          }
        }

        const nextSurahMeta = getSurahMeta(nextSurahNumber);
        playTrack({
          reciterId: reciter.id,
          surahNumber: nextSurahNumber,
          ayahNumber: nextAyah,
          title: nextSurahMeta?.nameTransliteration ?? `Surah ${nextSurahNumber}`,
          subtitle: reciter.displayName,
          url: buildReciterAudioUrl(reciter, nextSurahNumber, nextAyah),
        });
        return;
      }

      const nextSurahNumber = Math.max(1, Math.min(114, track.surahNumber + delta));
      if (nextSurahNumber === track.surahNumber) {
        const el = audioRef.current;
        if (el) {
          el.currentTime = 0;
          setCurrentTime(0);
        }
        return;
      }
      const nextSurahMeta = getSurahMeta(nextSurahNumber);
      playTrack({
        reciterId: reciter.id,
        surahNumber: nextSurahNumber,
        title: nextSurahMeta?.nameTransliteration ?? `Surah ${nextSurahNumber}`,
        subtitle: reciter.displayName,
        url: buildReciterAudioUrl(reciter, nextSurahNumber),
      });
    },
    [playTrack, setAudioPlayer],
  );

  // Reset timing/error whenever the active resolved source changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    setIsLoading(Boolean(resolvedSrc && audioPlayer.isPlaying));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSrc]);

  // Sync playbackRate onto HTML5 audio element
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = audioPlayer.playbackRate;
  }, [audioPlayer.playbackRate, resolvedSrc]);

  // Sync play/pause state onto HTML5 audio element
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !resolvedSrc) return;

    if (!audioPlayer.isPlaying) {
      el.pause();
      return;
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        const name = err instanceof DOMException || err instanceof Error ? err.name : '';
        if (name === 'AbortError') return;
        setIsLoading(false);
        setError(
          isId
            ? 'Gagal memutar aliran audio. Periksa koneksi internet lalu coba lagi.'
            : 'Unable to play audio stream. Check your internet connection and retry.',
        );
        setAudioPlayer({ isPlaying: false });
      });
    }
  }, [resolvedSrc, audioPlayer.isPlaying, isId, setAudioPlayer]);

  // Sleep timer countdown
  useEffect(() => {
    if (!audioPlayer.sleepTimerMin) {
      setSleepRemainingSec(null);
      return;
    }
    setSleepRemainingSec(audioPlayer.sleepTimerMin * 60);
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setAudioPlayer({ isPlaying: false, sleepTimerMin: null });
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [audioPlayer.sleepTimerMin, setAudioPlayer]);

  const handleEnded = () => {
    const state = useAppStore.getState().audioPlayer;
    const track = state.activeTrack;
    const el = audioRef.current;
    if (!track) return;

    const reciter = getReciterById(track.reciterId);
    const ayahLevel = isAyahLevelReciter(reciter);

    if (state.repeatMode === 'ayah') {
      if (el) {
        el.currentTime = 0;
        setCurrentTime(0);
        el.play().catch(() => setAudioPlayer({ isPlaying: false }));
      }
      return;
    }

    if (state.repeatMode === 'surah') {
      if (ayahLevel && track.ayahNumber) {
        navigateTrack(1, true);
      } else if (el) {
        el.currentTime = 0;
        setCurrentTime(0);
        el.play().catch(() => setAudioPlayer({ isPlaying: false }));
      }
      return;
    }

    // repeatMode === 'off'
    if (ayahLevel && track.ayahNumber) {
      const surah = getSurahMeta(track.surahNumber);
      if (surah && track.ayahNumber < surah.ayahCount) {
        navigateTrack(1);
        return;
      }
    }
    setAudioPlayer({ isPlaying: false });
  };

  const handleError = () => {
    setIsLoading(false);
    setError(
      isId
        ? 'Tidak dapat terhubung ke server audio (offline atau stream tidak tersedia).'
        : 'Cannot reach audio server (offline or stream unavailable).',
    );
    setAudioPlayer({ isPlaying: false });
  };

  const handleRetry = () => {
    const el = audioRef.current;
    setError(null);
    setIsLoading(true);
    if (el) {
      el.load();
    }
    setAudioPlayer({ isPlaying: true });
  };

  const handleSeek = (seconds: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(seconds)) return;
    el.currentTime = seconds;
    setCurrentTime(seconds);
  };

  const handleSelectReciter = (nextReciterId: string) => {
    if (!activeTrack) return;
    const nextReciter = getReciterById(nextReciterId);
    const nextAyahLevel = isAyahLevelReciter(nextReciter);
    const nextAyah = nextAyahLevel ? activeTrack.ayahNumber ?? 1 : undefined;
    const surah = getSurahMeta(activeTrack.surahNumber);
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

  const handleClose = () => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setError(null);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioPlayer({
      activeTrack: null,
      isPlaying: false,
      expandedOpen: false,
      sleepTimerMin: null,
    });
  };

  // Return null cleanly when idle so zero space and zero audio element are mounted
  if (!activeTrack) return null;

  const surah = getSurahMeta(activeTrack.surahNumber);
  const reciter = getReciterById(activeTrack.reciterId);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const trackLabel = activeTrack.ayahNumber
    ? `${surah?.nameTransliteration ?? activeTrack.title} · ${activeTrack.surahNumber}:${activeTrack.ayahNumber}`
    : `${surah?.nameTransliteration ?? activeTrack.title}`;

  return (
    <>
      <audio
        ref={audioRef}
        src={resolvedSrc ?? undefined}
        preload="metadata"
        onLoadStart={() => setIsLoading(true)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onPlaying={() => {
          setIsLoading(false);
          setError(null);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration)) setDuration(el.duration);
          el.playbackRate = audioPlayer.playbackRate;
        }}
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={handleEnded}
        onError={handleError}
      />

      <section
        aria-label={isId ? 'Pemutar audio mini' : 'Mini audio player'}
        className="border-t border-border bg-surface text-text shadow-pop"
      >
        {/* Thin progress bar */}
        <div
          role="progressbar"
          aria-label={isId ? 'Progres pemutaran audio' : 'Audio playback progress'}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 100)}
          aria-valuenow={Math.round(currentTime)}
          className="h-1 w-full bg-surface-container"
        >
          <div
            className="h-full bg-accent transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Inline honest offline/stream error banner */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-warning bg-warning/10 px-4 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2 text-text">
              <WifiOff className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-pill border border-warning bg-surface px-2.5 text-xs font-semibold text-warning hover:bg-surface-low cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              {t('common.retry')}
            </button>
          </div>
        )}

        {/* Compact player bar */}
        <div className="mx-auto flex max-w-[var(--mp-container-max)] items-center justify-between gap-2 px-3 py-2 sm:px-4 md:px-6">
          {/* Track info (clicking opens expanded player) */}
          <button
            type="button"
            onClick={() => setAudioPlayer({ expandedOpen: true })}
            aria-label={isId ? 'Buka pemutar audio lengkap' : 'Open expanded audio player'}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-1.5 py-1 text-left hover:bg-surface-low cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-container font-mono text-xs font-bold text-accent mp-tabular">
              {activeTrack.surahNumber}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-text">{trackLabel}</p>
              <p className="flex items-center gap-1.5 truncate text-xs text-text-muted">
                <span className="truncate">{reciter.displayName}</span>
                {isPlayingOfflineCache && (
                  <span className="shrink-0 rounded-pill bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-success">
                    Offline
                  </span>
                )}
                <span className="hidden font-mono mp-tabular sm:inline">
                  · {formatAudioTime(currentTime)}
                  {duration > 0 ? ` / ${formatAudioTime(duration)}` : ''}
                </span>
              </p>
            </div>
          </button>

          {/* Controls */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Button
              variant="icon"
              size="sm"
              onClick={() => navigateTrack(-1)}
              aria-label={isId ? 'Sebelumnya' : 'Previous'}
              className="hidden sm:inline-flex"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (error) {
                  handleRetry();
                } else {
                  setAudioPlayer({ isPlaying: !audioPlayer.isPlaying });
                }
              }}
              aria-label={
                audioPlayer.isPlaying
                  ? isId
                    ? 'Jeda'
                    : 'Pause'
                  : isId
                    ? 'Putar'
                    : 'Play'
              }
              className="h-9 w-9 rounded-pill p-0"
            >
              {isLoading && audioPlayer.isPlaying ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : audioPlayer.isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            <Button
              variant="icon"
              size="sm"
              onClick={() => navigateTrack(1)}
              aria-label={isId ? 'Berikutnya' : 'Next'}
              className="hidden sm:inline-flex"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="icon"
              size="sm"
              onClick={() => setAudioPlayer({ expandedOpen: true })}
              aria-label={isId ? 'Perluas pemutar audio' : 'Expand audio player'}
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button
              variant="icon"
              size="sm"
              onClick={handleClose}
              aria-label={isId ? 'Tutup pemutar audio' : 'Close audio player'}
              className={cn('hover:text-danger')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>

      <AudioExpandedPlayer
        currentTime={currentTime}
        duration={duration}
        isLoading={isLoading}
        error={error}
        sleepRemainingSec={sleepRemainingSec}
        onSeek={handleSeek}
        onRetry={handleRetry}
        onPrev={() => navigateTrack(-1)}
        onNext={() => navigateTrack(1)}
        onSelectReciter={handleSelectReciter}
      />
    </>
  );
}
