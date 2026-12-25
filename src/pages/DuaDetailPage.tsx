import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ImageDown,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  DUAS_SEED,
  DUA_CATEGORIES_SEED,
  type DuaCategorySlug,
} from '../data/duasSeed';
import { useI18n } from '../i18n/useI18n';
import {
  downloadShareCardPng,
  generateVerseOrDuaShareCard,
} from '../services/media/shareCardGenerator';
import { useAppStore } from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';

export interface DuaDetailPageProps {
  categoryId?: string;
  duaId?: string;
  embedded?: boolean;
  onSelectDua?: (categoryId: DuaCategorySlug, duaId: string) => void;
}

export function DuaDetailPage({
  categoryId: propCategoryId,
  duaId: propDuaId,
  embedded = false,
  onSelectDua,
}: DuaDetailPageProps) {
  const params = useParams<{ categoryId?: string; duaId?: string }>();
  const navigate = useNavigate();
  const { language } = useI18n();
  const isId = language === 'id';

  const activeCategoryParam = propCategoryId ?? params.categoryId;
  const activeDuaParam = propDuaId ?? params.duaId;

  const arabicFontScale = useAppStore((s) => s.preferences.arabicFontScale);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const bookmarks = useAppStore((s) => s.bookmarks);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);

  const currentIndex = useMemo(() => {
    if (!activeDuaParam) return -1;
    return DUAS_SEED.findIndex(
      (item) =>
        item.id === activeDuaParam &&
        (!activeCategoryParam || item.categoryId === activeCategoryParam),
    );
  }, [activeCategoryParam, activeDuaParam]);

  const dua = currentIndex >= 0 ? DUAS_SEED[currentIndex] : undefined;
  const category = useMemo(
    () =>
      dua
        ? DUA_CATEGORIES_SEED.find((cat) => cat.slug === dua.categoryId)
        : undefined,
    [dua],
  );

  const prevDua = currentIndex > 0 ? DUAS_SEED[currentIndex - 1] : undefined;
  const nextDua =
    currentIndex >= 0 && currentIndex < DUAS_SEED.length - 1
      ? DUAS_SEED[currentIndex + 1]
      : undefined;

  const isFavorite = useMemo(
    () =>
      dua
        ? bookmarks.some((b) => b.entityType === 'dua' && b.targetKey === dua.id)
        : false,
    [bookmarks, dua],
  );

  const [count, setCount] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExportingCard, setIsExportingCard] = useState(false);
  const [toast, setToast] = useState<{
    open: boolean;
    message: string;
    variant: 'info' | 'success' | 'error';
  }>({ open: false, message: '', variant: 'info' });
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCount(0);
    setCopied(false);
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, [dua?.id]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
      setToast({ open: true, message, variant });
    },
    [],
  );

  const goToDua = useCallback(
    (target: (typeof DUAS_SEED)[number]) => {
      if (embedded && onSelectDua) {
        onSelectDua(target.categoryId, target.id);
      } else {
        navigate(`/duas/${target.categoryId}/${target.id}`);
      }
    },
    [embedded, navigate, onSelectDua],
  );

  const handleIncrement = () => {
    if (!dua) return;
    const target = Math.max(1, dua.repeatTarget);
    if (count >= target) return;

    const nextCount = count + 1;
    setCount(nextCount);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(nextCount >= target ? [30, 40, 50] : 15);
      } catch {
        // Ignore haptics errors on unsupported devices
      }
    }

    if (nextCount >= target && autoAdvance && nextDua) {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
      advanceTimerRef.current = window.setTimeout(() => {
        goToDua(nextDua);
      }, 900);
    }
  };

  const handleResetCount = () => {
    setCount(0);
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const buildCopyText = () => {
    if (!dua) return '';
    const title = isId ? dua.titleId : dua.titleEn;
    const translation = isId ? dua.translationId : dua.translationEn;
    return `${title}\n\n${dua.textArabic}\n\n${dua.transliteration}\n\n${translation}\n— ${dua.referenceSource}`;
  };

  const handleCopy = async () => {
    if (!dua) return;
    const text = buildCopyText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast(isId ? 'Doa disalin ke papan klip.' : 'Supplication copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(isId ? 'Gagal menyalin teks.' : 'Could not copy text.', 'error');
    }
  };

  const handleShare = async () => {
    if (!dua) return;
    const title = isId ? dua.titleId : dua.titleEn;
    const text = buildCopyText();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await handleCopy();
  };

  const handleDownloadShareCard = async () => {
    if (!dua || isExportingCard) return;
    setIsExportingCard(true);
    try {
      const blob = await generateVerseOrDuaShareCard({
        title: isId ? dua.titleId : dua.titleEn,
        arabic: dua.textArabic,
        transliteration: dua.transliteration,
        translation: isId ? dua.translationId : dua.translationEn,
        reference: dua.referenceSource,
        language,
      });
      downloadShareCardPng(blob, `muslim-pintar-dua-${dua.id}.png`);
      showToast(
        isId ? 'Kartu doa (PNG) berhasil diunduh.' : 'Dua share card (PNG) downloaded.',
        'success',
      );
    } catch {
      showToast(
        isId
          ? 'Gagal membuat kartu PNG di peramban ini.'
          : 'Could not generate PNG share card in this browser.',
        'error',
      );
    } finally {
      setIsExportingCard(false);
    }
  };

  const handleToggleFavorite = () => {
    if (!dua) return;
    const nextState = !isFavorite;
    toggleBookmark('dua', dua.id, category?.slug ?? 'duas');
    showToast(
      nextState
        ? isId
          ? 'Ditambahkan ke favorit.'
          : 'Saved to favorites.'
        : isId
          ? 'Dihapus dari favorit.'
          : 'Removed from favorites.',
      'info',
    );
  };

  const adjustArabicScale = (delta: number) => {
    const next = Math.round((arabicFontScale + delta) * 20) / 20;
    updatePreferences({ arabicFontScale: Math.max(0.75, Math.min(2.5, next)) });
  };

  if (!dua) {
    return (
      <div className={cn('space-y-4', !embedded && 'py-6')}>
        <StatusBanner
          variant="empty"
          title={isId ? 'Doa tidak ditemukan' : 'Supplication not found'}
          description={
            isId
              ? 'Pilih doa lain dari pustaka doa dan dzikir.'
              : 'Choose another supplication from the library.'
          }
          action={
            !embedded ? (
              <Link to="/duas">
                <Button variant="primary" size="sm">
                  {isId ? 'Kembali ke Pustaka Doa' : 'Back to Duas Library'}
                </Button>
              </Link>
            ) : undefined
          }
        />
      </div>
    );
  }

  const target = Math.max(1, dua.repeatTarget);
  const completed = count >= target;
  const progressPct = Math.min(100, Math.round((count / target) * 100));
  const title = isId ? dua.titleId : dua.titleEn;
  const translation = isId ? dua.translationId : dua.translationEn;
  const categoryLabel = category ? (isId ? category.titleId : category.titleEn) : dua.categoryId;

  return (
    <div className={cn('space-y-5', !embedded && 'pb-8')}>
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/duas"
            className="inline-flex min-h-[44px] md:min-h-[36px] items-center gap-2 rounded-pill border border-border bg-surface px-3.5 text-sm font-semibold text-text hover:bg-surface-low transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isId ? 'Pustaka Doa' : 'Duas Library'}</span>
          </Link>
          <span className="font-mono text-xs font-semibold text-text-muted mp-tabular">
            {currentIndex + 1} / {DUAS_SEED.length}
          </span>
        </div>
      )}

      <Card variant="surface" radius="xl" elevated={!embedded} className="p-5 sm:p-7 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5 min-w-0">
            <Eyebrow>{categoryLabel}</Eyebrow>
            <h1 className="text-xl sm:text-2xl font-bold text-text leading-snug">{title}</h1>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center rounded-pill border border-border bg-surface-low px-2.5 py-0.5 font-mono text-xs font-semibold text-gold">
                {dua.referenceSource}
              </span>
              <span className="inline-flex items-center rounded-pill bg-surface-container px-2.5 py-0.5 font-mono text-xs font-semibold text-text-muted mp-tabular">
                {target}x {isId ? 'dibaca' : 'repeat'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Button
              variant={isFavorite ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? (isId ? 'Hapus favorit' : 'Remove favorite') : (isId ? 'Simpan favorit' : 'Save favorite')}
              leftIcon={<Bookmark className={cn('h-4 w-4', isFavorite && 'fill-current')} />}
            >
              {isFavorite ? (isId ? 'Favorit' : 'Saved') : (isId ? 'Simpan' : 'Save')}
            </Button>
            <Button
              variant="icon"
              size="sm"
              onClick={handleCopy}
              aria-label={isId ? 'Salin doa' : 'Copy supplication'}
            >
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              loading={isExportingCard}
              onClick={handleDownloadShareCard}
              aria-label={isId ? 'Unduh kartu doa PNG' : 'Download dua share card PNG'}
              leftIcon={<ImageDown className="h-4 w-4" />}
            >
              {isId ? 'Kartu PNG' : 'Share Card (PNG)'}
            </Button>
            <Button
              variant="icon"
              size="sm"
              onClick={handleShare}
              aria-label={isId ? 'Bagikan doa' : 'Share supplication'}
            >
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Font scale quick bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-low px-3.5 py-2">
          <span className="font-mono text-xs font-semibold text-text-muted uppercase tracking-wider">
            {isId ? 'Ukuran Teks Arab' : 'Arabic Text Size'}
          </span>
          <div className="inline-flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => adjustArabicScale(-0.1)}
              disabled={arabicFontScale <= 0.75}
              aria-label={isId ? 'Perkecil teks Arab' : 'Decrease Arabic text size'}
              className="min-w-[44px] md:min-w-[36px] px-2"
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-[48px] text-center font-mono text-xs font-semibold text-text mp-tabular">
              {Math.round(arabicFontScale * 100)}%
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => adjustArabicScale(0.1)}
              disabled={arabicFontScale >= 2.5}
              aria-label={isId ? 'Perbesar teks Arab' : 'Increase Arabic text size'}
              className="min-w-[44px] md:min-w-[36px] px-2"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Arabic text */}
        <div className="rounded-xl border border-border bg-surface-low/60 px-5 py-6 sm:px-7 sm:py-8">
          <p dir="rtl" lang="ar" className="mp-arabic text-text leading-[2.25]">
            {dua.textArabic}
          </p>
        </div>

        {/* Transliteration & translation */}
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
              {isId ? 'Transliterasi' : 'Transliteration'}
            </p>
            <p className="text-sm sm:text-base italic text-text-muted leading-relaxed">
              {dua.transliteration}
            </p>
          </div>

          <div className="space-y-1 border-t border-border pt-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
              {isId ? 'Arti (Bahasa Indonesia)' : 'Translation (English)'}
            </p>
            <p className="text-base text-text leading-relaxed">{translation}</p>
          </div>
        </div>

        {/* Interactive repetition counter */}
        <div className="rounded-xl border border-border bg-surface-low p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Penghitung Pengulangan' : 'Repetition Counter'}
              </p>
              <p className="mt-0.5 text-2xl font-bold text-text mp-tabular">
                {count} <span className="text-base font-medium text-text-muted">/ {target}</span>
              </p>
            </div>

            {completed && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-pill border border-success bg-success/15 px-3 py-1 text-sm font-semibold text-success"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Selesai! MaasyaAllah' : 'Completed! MashaAllah'}
              </span>
            )}
          </div>

          {/* Semantic progress bar */}
          <div
            role="progressbar"
            aria-valuenow={count}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-label={isId ? 'Progres pengulangan doa' : 'Supplication repetition progress'}
            className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-container"
          >
            <div
              className={cn(
                'h-full rounded-pill transition-[width] duration-200 ease-out',
                completed ? 'bg-success' : 'bg-accent',
              )}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={completed ? 'secondary' : 'primary'}
              size="lg"
              glow={!completed}
              onClick={handleIncrement}
              disabled={completed}
              leftIcon={completed ? <Sparkles className="h-4 w-4" /> : undefined}
              className="flex-1 min-w-[180px]"
            >
              {completed
                ? isId
                  ? 'Target Tercapai'
                  : 'Target Reached'
                : isId
                  ? 'Ketuk untuk Hitung (+1)'
                  : 'Tap to Count (+1)'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={handleResetCount}
              disabled={count === 0}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              {isId ? 'Ulang' : 'Reset'}
            </Button>
          </div>

          <label className="inline-flex min-h-[44px] md:min-h-0 items-center gap-2.5 text-sm text-text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="h-4 w-4 rounded border-border-input accent-accent"
            />
            <span>
              {isId
                ? 'Lanjut otomatis ke doa berikutnya saat selesai'
                : 'Auto-advance to next supplication upon completion'}
            </span>
          </label>
        </div>

        {/* Prev / Next Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          {prevDua ? (
            <Button
              variant="outline"
              size="md"
              onClick={() => goToDua(prevDua)}
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              className="max-w-full"
            >
              <span className="truncate max-w-[160px] sm:max-w-[220px]">
                {isId ? prevDua.titleId : prevDua.titleEn}
              </span>
            </Button>
          ) : (
            <span />
          )}

          {nextDua ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => goToDua(nextDua)}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="max-w-full"
            >
              <span className="truncate max-w-[160px] sm:max-w-[220px]">
                {isId ? nextDua.titleId : nextDua.titleEn}
              </span>
            </Button>
          ) : (
            <span />
          )}
        </div>
      </Card>

      <Toast
        open={toast.open}
        message={toast.message}
        variant={toast.variant}
        onDismiss={() => setToast((t) => ({ ...t, open: false }))}
        dismissLabel={isId ? 'Tutup notifikasi' : 'Dismiss notification'}
      />
    </div>
  );
}

export default DuaDetailPage;
