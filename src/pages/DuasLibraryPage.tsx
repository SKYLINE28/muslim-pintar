import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronRight } from 'lucide-react';
import {
  DUAS_SEED,
  DUA_CATEGORIES_SEED,
  type DuaCategorySlug,
} from '../data/duasSeed';
import { matchesSearch } from '../engines/arabicSearch';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  SearchBar,
  StatusBanner,
  cn,
  type FilterChipOption,
} from '../components/ui';
import { DuaDetailPage } from './DuaDetailPage';

type DuaFilter = 'all' | 'favorites' | DuaCategorySlug;

export function DuasLibraryPage() {
  const { language } = useI18n();
  const isId = language === 'id';
  const bookmarks = useAppStore((s) => s.bookmarks);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DuaFilter>('all');
  const [selectedDuaKey, setSelectedDuaKey] = useState<{
    categoryId: DuaCategorySlug;
    duaId: string;
  }>({
    categoryId: DUAS_SEED[0].categoryId,
    duaId: DUAS_SEED[0].id,
  });

  const favoriteIds = useMemo(
    () =>
      new Set(
        bookmarks.filter((b) => b.entityType === 'dua').map((b) => b.targetKey),
      ),
    [bookmarks],
  );

  const categoryTitleMap = useMemo(() => {
    const map = new Map<DuaCategorySlug, { id: string; en: string; ar: string }>();
    for (const cat of DUA_CATEGORIES_SEED) {
      map.set(cat.slug, { id: cat.titleId, en: cat.titleEn, ar: cat.titleAr });
    }
    return map;
  }, []);

  const chipOptions: FilterChipOption[] = useMemo(() => {
    const base: FilterChipOption[] = [
      { value: 'all', label: isId ? 'Semua' : 'All', count: DUAS_SEED.length },
      {
        value: 'morning',
        label: isId ? 'Pagi' : 'Morning',
        count: DUAS_SEED.filter((d) => d.categoryId === 'morning').length,
      },
      {
        value: 'evening',
        label: isId ? 'Petang' : 'Evening',
        count: DUAS_SEED.filter((d) => d.categoryId === 'evening').length,
      },
      {
        value: 'prayer',
        label: isId ? 'Shalat' : 'Prayer',
        count: DUAS_SEED.filter((d) => d.categoryId === 'prayer').length,
      },
      {
        value: 'travel',
        label: isId ? 'Perjalanan' : 'Travel',
        count: DUAS_SEED.filter((d) => d.categoryId === 'travel').length,
      },
      {
        value: 'daily',
        label: isId ? 'Harian' : 'Daily',
        count: DUAS_SEED.filter((d) => d.categoryId === 'daily').length,
      },
      {
        value: 'sleep_food',
        label: isId ? 'Tidur & Makan' : 'Sleep & Food',
        count: DUAS_SEED.filter((d) => d.categoryId === 'sleep_food').length,
      },
      {
        value: 'favorites',
        label: isId ? 'Favorit' : 'Favorites',
        count: favoriteIds.size,
      },
    ];
    return base;
  }, [favoriteIds.size, isId]);

  const filteredDuas = useMemo(() => {
    return DUAS_SEED.filter((dua) => {
      if (filter === 'favorites' && !favoriteIds.has(dua.id)) return false;
      if (filter !== 'all' && filter !== 'favorites' && dua.categoryId !== filter) {
        return false;
      }
      if (!query.trim()) return true;
      const haystack = [
        dua.titleId,
        dua.titleEn,
        dua.textArabic,
        dua.transliteration,
        dua.translationId,
        dua.translationEn,
        dua.referenceSource,
      ].join(' ');
      return matchesSearch(haystack, query);
    });
  }, [favoriteIds, filter, query]);

  const activeDua = useMemo(() => {
    const stillVisible = filteredDuas.find((d) => d.id === selectedDuaKey.duaId);
    if (stillVisible) return stillVisible;
    return filteredDuas[0];
  }, [filteredDuas, selectedDuaKey.duaId]);

  const handleChipChange = (next: string[]) => {
    if (next.length === 0) {
      setFilter('all');
      return;
    }
    const newlySelected = next.find((item) => item !== filter) ?? next[0];
    setFilter(newlySelected as DuaFilter);
  };

  const resetFilters = () => {
    setFilter('all');
    setQuery('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <header className="space-y-2">
        <Eyebrow>{isId ? 'Doa & Dzikir Pilihan' : 'Authentic Supplications'}</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">
              {isId ? 'Pustaka Doa & Dzikir' : 'Duas & Azkar Library'}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-text-muted">
              {isId
                ? 'Kumpulan doa harian shahih dari rujukan klasik Hisnul Muslim, lengkap dengan penghitung pengulangan.'
                : 'Verified daily supplications compiled from classical Hisnul Muslim with built-in repetition counters.'}
            </p>
          </div>
          <span className="rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-semibold text-text-muted mp-tabular">
            {filteredDuas.length} / {DUAS_SEED.length}
          </span>
        </div>
      </header>

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={query}
          onChange={setQuery}
          label={isId ? 'Cari doa atau dzikir' : 'Search duas or azkar'}
          placeholder={
            isId
              ? 'Cari judul, arti, Arab, atau perawi…'
              : 'Search title, meaning, Arabic, or source…'
          }
          clearLabel={isId ? 'Hapus pencarian' : 'Clear search'}
        />

        <FilterChips
          options={chipOptions}
          selected={[filter]}
          onChange={handleChipChange}
          ariaLabel={isId ? 'Filter kategori doa' : 'Filter dua category'}
          variant="tags"
        />
      </div>

      {/* Empty states */}
      {filteredDuas.length === 0 ? (
        <StatusBanner
          variant="empty"
          title={
            filter === 'favorites' && !query.trim()
              ? isId
                ? 'Belum ada doa favorit'
                : 'No favorite supplications yet'
              : isId
                ? 'Tidak ada doa yang cocok'
                : 'No matching supplications'
          }
          description={
            filter === 'favorites' && !query.trim()
              ? isId
                ? 'Ketuk tombol Simpan pada halaman detail doa untuk menandainya sebagai favorit.'
                : 'Tap Save on any supplication detail view to keep it in your favorites.'
              : isId
                ? 'Coba kata kunci lain atau tampilkan semua kategori doa.'
                : 'Try another search phrase or show all categories.'
          }
          action={
            <Button variant="primary" size="sm" onClick={resetFilters}>
              {isId ? 'Tampilkan Semua Doa' : 'Show All Duas'}
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile / Tablet card grid -> routes to S08 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredDuas.map((dua) => {
              const isFav = favoriteIds.has(dua.id);
              const cat = categoryTitleMap.get(dua.categoryId);
              return (
                <Link
                  key={dua.id}
                  to={`/duas/${dua.categoryId}/${dua.id}`}
                  className="block group focus-visible:outline-2 focus-visible:outline-accent rounded-lg"
                >
                  <Card
                    variant="surface"
                    elevated
                    className="h-full p-4 flex flex-col justify-between gap-3 transition-colors group-hover:border-accent"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-gold">
                          {isId ? cat?.id : cat?.en}
                        </span>
                        {isFav && (
                          <Bookmark
                            className="h-4 w-4 shrink-0 text-accent fill-accent"
                            aria-label={isId ? 'Favorit' : 'Favorite'}
                          />
                        )}
                      </div>
                      <h2 className="text-base font-bold text-text group-hover:text-accent transition-colors">
                        {isId ? dua.titleId : dua.titleEn}
                      </h2>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-lg text-text-muted line-clamp-1 leading-loose"
                      >
                        {dua.textArabic}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                      <span className="font-mono font-semibold text-text-muted truncate">
                        {dua.referenceSource}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-accent shrink-0 mp-tabular">
                        {dua.repeatTarget}x
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Desktop Split-Pane (list left + embedded DuaDetailPage right) */}
          <div className="hidden lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6">
            <Card
              variant="surface"
              radius="xl"
              className="overflow-hidden sticky top-20 max-h-[calc(100vh-112px)] flex flex-col"
            >
              <div className="border-b border-border bg-surface-low px-4 py-3 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {isId ? 'Daftar Doa' : 'Supplications'}
                </span>
                <span className="font-mono text-xs font-semibold text-accent mp-tabular">
                  {filteredDuas.length}
                </span>
              </div>

              <ul
                aria-label={isId ? 'Daftar doa yang tersedia' : 'Available supplications'}
                className="overflow-y-auto divide-y divide-border p-2 space-y-1"
              >
                {filteredDuas.map((dua) => {
                  const isActive = activeDua?.id === dua.id;
                  const isFav = favoriteIds.has(dua.id);
                  const cat = categoryTitleMap.get(dua.categoryId);
                  return (
                    <li key={dua.id}>
                      <button
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() =>
                          setSelectedDuaKey({
                            categoryId: dua.categoryId,
                            duaId: dua.id,
                          })
                        }
                        className={cn(
                          'w-full rounded-md px-3.5 py-3 text-left transition-colors cursor-pointer space-y-1',
                          isActive
                            ? 'bg-accent text-on-accent'
                            : 'bg-transparent text-text hover:bg-surface-low',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              'font-mono text-[11px] font-semibold uppercase tracking-wider',
                              isActive ? 'text-on-accent/85' : 'text-gold',
                            )}
                          >
                            {isId ? cat?.id : cat?.en}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            {isFav && (
                              <Bookmark
                                className={cn(
                                  'h-3.5 w-3.5 fill-current',
                                  isActive ? 'text-on-accent' : 'text-accent',
                                )}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={cn(
                                'font-mono text-[11px] font-semibold mp-tabular',
                                isActive ? 'text-on-accent/90' : 'text-text-muted',
                              )}
                            >
                              {dua.repeatTarget}x
                            </span>
                          </span>
                        </div>
                        <p className="text-sm font-bold leading-snug">
                          {isId ? dua.titleId : dua.titleEn}
                        </p>
                        <p
                          className={cn(
                            'text-xs truncate',
                            isActive ? 'text-on-accent/85' : 'text-text-muted',
                          )}
                        >
                          {dua.referenceSource}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {activeDua && (
              <div className="min-w-0">
                <DuaDetailPage
                  categoryId={activeDua.categoryId}
                  duaId={activeDua.id}
                  embedded
                  onSelectDua={(categoryId, duaId) =>
                    setSelectedDuaKey({ categoryId, duaId })
                  }
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default DuasLibraryPage;
