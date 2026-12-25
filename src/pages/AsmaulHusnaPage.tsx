import { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Grid3X3,
  List,
  Share2,
  VolumeX,
} from 'lucide-react';
import { ASMAUL_HUSNA_SEED, type AsmaulHusnaSeed } from '../data/asmaulHusnaSeed';
import { matchesSearch } from '../engines/arabicSearch';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  SearchBar,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';

type ViewMode = 'grid' | 'list';
type FilterMode = 'all' | 'favorites';

interface NameDetailContentProps {
  item: AsmaulHusnaSeed;
  isId: boolean;
  isFavorite: boolean;
  copied: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
  onShare: () => void;
}

function NameDetailContent({
  item,
  isId,
  isFavorite,
  copied,
  onToggleFavorite,
  onCopy,
  onShare,
}: NameDetailContentProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-surface-low px-5 py-6 text-center space-y-2">
        <span className="inline-flex items-center rounded-pill border border-border bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold text-gold mp-tabular">
          #{String(item.number).padStart(2, '0')} / 99
        </span>
        <p dir="rtl" lang="ar" className="font-arabic text-5xl text-text leading-[1.8]">
          {item.textArabic}
        </p>
        <p className="text-lg font-bold text-text">{item.transliteration}</p>
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-border bg-surface-low/60 p-3.5 space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {isId ? 'Makna (ID)' : 'Meaning (EN)'}
          </p>
          <p className="text-base font-bold text-text">
            {isId ? item.meaningId : item.meaningEn}
          </p>
          <p className="text-sm text-text-muted">
            {isId ? item.meaningEn : item.meaningId}
          </p>
        </div>

        <div className="space-y-1">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            {isId ? 'Renungan' : 'Reflection'}
          </p>
          <p className="text-sm text-text leading-relaxed">
            {isId ? item.reflectionId : item.reflectionEn}
          </p>
        </div>
      </div>

      {/* Honest offline audio placeholder note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-surface-low px-3.5 py-2.5 text-xs text-text-muted">
        <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
        <p>
          {isId
            ? 'Audio pelafalan Asmaul Husna belum dibundel secara offline pada versi ini.'
            : 'Offline audio recitation for the 99 Names is not bundled yet in this build.'}
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          variant={isFavorite ? 'primary' : 'outline'}
          size="md"
          onClick={onToggleFavorite}
          aria-pressed={isFavorite}
          leftIcon={<Bookmark className={cn('h-4 w-4', isFavorite && 'fill-current')} />}
          className="flex-1"
        >
          {isFavorite ? (isId ? 'Tersimpan' : 'Saved') : (isId ? 'Favoritkan' : 'Save')}
        </Button>
        <Button
          variant="secondary"
          size="md"
          onClick={onCopy}
          aria-label={isId ? 'Salin nama' : 'Copy name'}
          leftIcon={copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
        >
          {copied ? (isId ? 'Disalin' : 'Copied') : (isId ? 'Salin' : 'Copy')}
        </Button>
        <Button
          variant="icon"
          size="md"
          onClick={onShare}
          aria-label={isId ? 'Bagikan nama' : 'Share name'}
        >
          <Share2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function AsmaulHusnaPage() {
  const { language } = useI18n();
  const isId = language === 'id';

  const bookmarks = useAppStore((s) => s.bookmarks);
  const toggleBookmark = useAppStore((s) => s.toggleBookmark);

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedNumber, setSelectedNumber] = useState<number>(1);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ open: boolean; message: string; variant: 'info' | 'success' | 'error' }>({
    open: false,
    message: '',
    variant: 'info',
  });

  const favoriteSet = useMemo(
    () =>
      new Set(
        bookmarks
          .filter((b) => b.entityType === 'asma')
          .map((b) => b.targetKey),
      ),
    [bookmarks],
  );

  const filteredNames = useMemo(() => {
    return ASMAUL_HUSNA_SEED.filter((item) => {
      if (filterMode === 'favorites' && !favoriteSet.has(String(item.number))) {
        return false;
      }
      if (!query.trim()) return true;
      const haystack = [
        String(item.number),
        item.textArabic,
        item.transliteration,
        item.meaningId,
        item.meaningEn,
        item.reflectionId,
        item.reflectionEn,
      ].join(' ');
      return matchesSearch(haystack, query);
    });
  }, [favoriteSet, filterMode, query]);

  const activeItem = useMemo(
    () =>
      filteredNames.find((n) => n.number === selectedNumber) ??
      ASMAUL_HUSNA_SEED.find((n) => n.number === selectedNumber) ??
      ASMAUL_HUSNA_SEED[0],
    [filteredNames, selectedNumber],
  );

  const handleSelectItem = (item: AsmaulHusnaSeed) => {
    setSelectedNumber(item.number);
    setCopied(false);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  };

  const handleToggleFavorite = (item: AsmaulHusnaSeed) => {
    const key = String(item.number);
    const nextSaved = !favoriteSet.has(key);
    toggleBookmark('asma', key, 'asmaul-husna');
    setToast({
      open: true,
      message: nextSaved
        ? isId
          ? `${item.transliteration} disimpan ke favorit.`
          : `${item.transliteration} saved to favorites.`
        : isId
          ? `${item.transliteration} dihapus dari favorit.`
          : `${item.transliteration} removed from favorites.`,
      variant: 'info',
    });
  };

  const buildCopyText = (item: AsmaulHusnaSeed) =>
    `#${item.number} ${item.transliteration} (${item.textArabic})\nID: ${item.meaningId}\nEN: ${item.meaningEn}\n${isId ? item.reflectionId : item.reflectionEn}`;

  const handleCopy = async (item: AsmaulHusnaSeed) => {
    try {
      await navigator.clipboard.writeText(buildCopyText(item));
      setCopied(true);
      setToast({
        open: true,
        message: isId ? 'Disalin ke papan klip.' : 'Copied to clipboard.',
        variant: 'success',
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setToast({
        open: true,
        message: isId ? 'Gagal menyalin teks.' : 'Could not copy text.',
        variant: 'error',
      });
    }
  };

  const handleShare = async (item: AsmaulHusnaSeed) => {
    const text = buildCopyText(item);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${item.number}. ${item.transliteration}`, text });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await handleCopy(item);
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5">
        <Eyebrow>{isId ? '99 Nama Indah Allah' : '99 Names of Allah'}</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">Asmaul Husna</h1>
            <p className="mt-1 text-sm sm:text-base text-text-muted">
              {isId
                ? 'Telusuri, renungi makna, dan simpan 99 nama indah Allah secara offline.'
                : 'Explore, reflect on the meanings, and bookmark all 99 Names offline.'}
            </p>
          </div>
          <span className="rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-semibold text-text-muted mp-tabular">
            {filteredNames.length} / 99
          </span>
        </div>
      </header>

      {/* Search + Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBar
          value={query}
          onChange={setQuery}
          label={isId ? 'Cari Asmaul Husna' : 'Search 99 Names'}
          placeholder={
            isId
              ? 'Cari nama Arab, latin, angka, atau arti…'
              : 'Search Arabic, transliteration, number, or meaning…'
          }
          clearLabel={isId ? 'Hapus pencarian' : 'Clear search'}
          className="flex-1"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <FilterChips
            variant="segmented"
            ariaLabel={isId ? 'Filter nama favorit' : 'Filter favorite names'}
            options={[
              { value: 'all', label: isId ? 'Semua' : 'All', count: 99 },
              { value: 'favorites', label: isId ? 'Favorit' : 'Favorites', count: favoriteSet.size },
            ]}
            selected={[filterMode]}
            onChange={(next) => {
              if (next[0]) setFilterMode(next[0] as FilterMode);
            }}
          />

          <div
            role="group"
            aria-label={isId ? 'Mode tampilan' : 'View mode'}
            className="inline-flex items-center rounded-pill border border-border bg-surface-container p-1"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              aria-label={isId ? 'Tampilan kisi' : 'Grid view'}
              onClick={() => setViewMode('grid')}
              className={cn(
                'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-pill transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-surface text-accent shadow-card'
                  : 'text-text-muted hover:text-text',
              )}
            >
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              aria-label={isId ? 'Tampilan daftar' : 'List view'}
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-pill transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-surface text-accent shadow-card'
                  : 'text-text-muted hover:text-text',
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {filteredNames.length === 0 ? (
        <StatusBanner
          variant="empty"
          title={
            filterMode === 'favorites' && !query.trim()
              ? isId
                ? 'Belum ada nama favorit'
                : 'No favorite names yet'
              : isId
                ? 'Nama tidak ditemukan'
                : 'No matching names'
          }
          description={
            filterMode === 'favorites' && !query.trim()
              ? isId
                ? 'Pilih salah satu Asmaul Husna lalu ketuk Favoritkan.'
                : 'Select any Name and tap Save to build your favorites list.'
              : isId
                ? 'Coba kata kunci lain atau reset filter.'
                : 'Try another search query or reset filters.'
          }
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setFilterMode('all');
                setQuery('');
              }}
            >
              {isId ? 'Tampilkan 99 Nama' : 'Show All 99 Names'}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          {/* Grid or List */}
          <div
            className={cn(
              viewMode === 'grid'
                ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'
                : 'space-y-2',
            )}
          >
            {filteredNames.map((item) => {
              const isSelected = activeItem.number === item.number;
              const isFav = favoriteSet.has(String(item.number));

              if (viewMode === 'list') {
                return (
                  <button
                    key={item.number}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectItem(item)}
                    className={cn(
                      'flex w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-surface hover:border-accent',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-low font-mono text-xs font-bold text-gold mp-tabular">
                        {item.number}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold text-text truncate">
                          {item.transliteration}
                        </p>
                        <p className="text-xs sm:text-sm text-text-muted truncate">
                          {isId ? item.meaningId : item.meaningEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {isFav && (
                        <Bookmark className="h-4 w-4 text-accent fill-accent" aria-hidden="true" />
                      )}
                      <span dir="rtl" lang="ar" className="font-arabic text-2xl text-text leading-none">
                        {item.textArabic}
                      </span>
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={item.number}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectItem(item)}
                  className={cn(
                    'flex h-full flex-col justify-between gap-2 rounded-lg border p-3.5 text-left transition-colors cursor-pointer',
                    isSelected
                      ? 'border-accent bg-accent/10 ring-1 ring-accent'
                      : 'border-border bg-surface hover:border-accent shadow-card',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-mono text-xs font-bold text-gold mp-tabular">
                      {String(item.number).padStart(2, '0')}
                    </span>
                    {isFav && (
                      <Bookmark
                        className="h-3.5 w-3.5 text-accent fill-accent"
                        aria-label={isId ? 'Favorit' : 'Favorite'}
                      />
                    )}
                  </div>

                  <p
                    dir="rtl"
                    lang="ar"
                    className="w-full text-center font-arabic text-3xl text-text leading-relaxed py-1"
                  >
                    {item.textArabic}
                  </p>

                  <div className="space-y-0.5 text-center w-full">
                    <p className="text-sm font-bold text-text truncate">{item.transliteration}</p>
                    <p className="text-xs text-text-muted line-clamp-1">
                      {isId ? item.meaningId : item.meaningEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop sticky side panel */}
          <div className="hidden lg:block sticky top-20">
            <Card variant="surface" radius="xl" elevated className="p-5">
              <NameDetailContent
                item={activeItem}
                isId={isId}
                isFavorite={favoriteSet.has(String(activeItem.number))}
                copied={copied}
                onToggleFavorite={() => handleToggleFavorite(activeItem)}
                onCopy={() => void handleCopy(activeItem)}
                onShare={() => void handleShare(activeItem)}
              />
            </Card>
          </div>
        </div>
      )}

      {/* Mobile detail modal */}
      <Modal
        open={mobileModalOpen}
        onClose={() => setMobileModalOpen(false)}
        title={activeItem.transliteration}
        description={isId ? activeItem.meaningId : activeItem.meaningEn}
        closeLabel={isId ? 'Tutup' : 'Close'}
      >
        <NameDetailContent
          item={activeItem}
          isId={isId}
          isFavorite={favoriteSet.has(String(activeItem.number))}
          copied={copied}
          onToggleFavorite={() => handleToggleFavorite(activeItem)}
          onCopy={() => void handleCopy(activeItem)}
          onShare={() => void handleShare(activeItem)}
        />
      </Modal>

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

export default AsmaulHusnaPage;
