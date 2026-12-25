import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ExternalLink,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  RefreshCw,
  Utensils,
} from 'lucide-react';
import {
  PLACES_SEED,
  calculatePlaceDistanceKm,
  type PlaceCategory,
} from '../data/placesSeed';
import { matchesSearch } from '../engines/arabicSearch';
import { useI18n } from '../i18n/useI18n';
import { fetchNearbyPlaces } from '../services/api/overpassApi';
import { useAppStore } from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  SearchBar,
  StatusBanner,
  cn,
} from '../components/ui';

type CategoryFilter = 'all' | PlaceCategory;
type ViewMode = 'list' | 'map';

interface PlaceEntry {
  id: string;
  category: PlaceCategory;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  tags: Record<string, string>;
  distanceKm: number;
}

const RADIUS_OPTIONS = [1, 3, 5, 10] as const;

export function PlacesFinderPage() {
  const { language } = useI18n();
  const isId = language === 'id';

  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const cachedPlaces = useAppStore((s) => s.cachedPlaces);
  const setCachedPlaces = useAppStore((s) => s.setCachedPlaces);

  const activeLocation = useMemo(
    () =>
      locations.find((l) => l.id === activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [activeLocationId, locations],
  );

  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [mobileView, setMobileView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [livePlaces, setLivePlaces] = useState<PlaceEntry[] | null>(null);
  const [placesSource, setPlacesSource] = useState<'cache' | 'network' | 'seed'>('seed');
  const [isStale, setIsStale] = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(cachedPlaces.fetchedAt);
  const [isLoadingPlaces, setIsLoadingPlaces] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [forceNextRefresh, setForceNextRefresh] = useState(false);

  const loadPlaces = useCallback(
    (forceRefresh: boolean, signal?: AbortSignal) => {
      if (!activeLocation) return;
      setIsLoadingPlaces(true);
      fetchNearbyPlaces({
        lat: activeLocation.latitude,
        lng: activeLocation.longitude,
        radiusKm,
        forceRefresh,
        signal,
      })
        .then((res) => {
          if (signal?.aborted) return;
          setLivePlaces(
            res.places.map((p) => ({
              id: p.id,
              category: p.category,
              name: p.name,
              latitude: p.latitude,
              longitude: p.longitude,
              address: p.address ?? '',
              tags: p.tags,
              distanceKm: p.distanceKm,
            })),
          );
          setPlacesSource(res.source);
          setIsStale(res.isStale);
          setFetchedAt(res.fetchedAt);
          setIsLoadingPlaces(false);
          if (res.source === 'network' && res.fetchedAt && res.expiresAt) {
            setCachedPlaces({
              queryCellKey: res.cellKey,
              fetchedAt: res.fetchedAt,
              expiresAt: res.expiresAt,
              items: res.places.map((p) => ({
                id: p.id,
                osmType: p.osmType,
                osmId: p.osmId,
                category: p.category,
                name: p.name,
                latitude: p.latitude,
                longitude: p.longitude,
                address: p.address,
                tags: p.tags,
                queryCellKey: res.cellKey,
                fetchedAt: res.fetchedAt!,
                expiresAt: res.expiresAt!,
              })),
            });
          }
        })
        .catch(() => {
          if (signal?.aborted) return;
          setIsLoadingPlaces(false);
        });
    },
    [activeLocation, radiusKm, setCachedPlaces],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadPlaces(forceNextRefresh, controller.signal);
    if (forceNextRefresh) setForceNextRefresh(false);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocation.latitude, activeLocation.longitude, radiusKm, refreshTick]);

  const handleManualRefresh = () => {
    setForceNextRefresh(true);
    setRefreshTick((v) => v + 1);
  };

  const allMergedPlaces: PlaceEntry[] = useMemo(() => {
    if (livePlaces && (placesSource === 'network' || placesSource === 'cache')) {
      return [...livePlaces].sort((a, b) => a.distanceKm - b.distanceKm);
    }
    const byId = new Map<string, Omit<PlaceEntry, 'distanceKm'>>();
    for (const p of PLACES_SEED) {
      byId.set(p.id, {
        id: p.id,
        category: p.category,
        name: p.name,
        latitude: p.latitude,
        longitude: p.longitude,
        address: p.address,
        tags: p.tags,
      });
    }
    for (const cp of cachedPlaces.items) {
      byId.set(cp.id, {
        id: cp.id,
        category: cp.category,
        name: cp.name,
        latitude: cp.latitude,
        longitude: cp.longitude,
        address: cp.address ?? '',
        tags: cp.tags,
      });
    }
    if (livePlaces) {
      for (const lp of livePlaces) {
        byId.set(lp.id, {
          id: lp.id,
          category: lp.category,
          name: lp.name,
          latitude: lp.latitude,
          longitude: lp.longitude,
          address: lp.address,
          tags: lp.tags,
        });
      }
    }
    return Array.from(byId.values())
      .map((item) => ({
        ...item,
        distanceKm: calculatePlaceDistanceKm(
          activeLocation.latitude,
          activeLocation.longitude,
          item,
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [activeLocation.latitude, activeLocation.longitude, cachedPlaces.items, livePlaces, placesSource]);

  const filteredPlaces = useMemo(() => {
    return allMergedPlaces.filter((place) => {
      if (place.distanceKm > radiusKm) return false;
      if (category !== 'all' && place.category !== category) return false;
      if (!query.trim()) return true;
      const haystack = `${place.name} ${place.address} ${place.tags.cuisine ?? ''} ${place.tags.denomination ?? ''}`;
      return matchesSearch(haystack, query);
    });
  }, [allMergedPlaces, category, query, radiusKm]);

  const selectedPlace = useMemo(
    () =>
      filteredPlaces.find((p) => p.id === selectedId) ??
      filteredPlaces[0] ??
      null,
    [filteredPlaces, selectedId],
  );

  // Convert lat/lng to relative SVG radar coords centered on activeLocation within radiusKm
  const plotPins = useMemo(() => {
    const cosLat = Math.max(0.2, Math.cos((activeLocation.latitude * Math.PI) / 180));
    const maxOffset = 102; // inside 120px radar radius
    return filteredPlaces.map((place) => {
      const dLatKm = (place.latitude - activeLocation.latitude) * 111.32;
      const dLngKm = (place.longitude - activeLocation.longitude) * 111.32 * cosLat;
      const ratio = maxOffset / Math.max(0.5, radiusKm);
      let x = 140 + dLngKm * ratio;
      let y = 140 - dLatKm * ratio;
      const dx = x - 140;
      const dy = y - 140;
      const distPx = Math.hypot(dx, dy);
      if (distPx > maxOffset) {
        x = 140 + (dx / distPx) * maxOffset;
        y = 140 + (dy / distPx) * maxOffset;
      }
      return { place, x, y };
    });
  }, [activeLocation.latitude, activeLocation.longitude, filteredPlaces, radiusKm]);

  const getOsmUrl = (place: PlaceEntry) =>
    `https://www.openstreetmap.org/?mlat=${place.latitude.toFixed(5)}&mlon=${place.longitude.toFixed(5)}#map=17/${place.latitude.toFixed(5)}/${place.longitude.toFixed(5)}`;

  const getDirectionsUrl = (place: PlaceEntry) =>
    `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${activeLocation.latitude.toFixed(5)}%2C${activeLocation.longitude.toFixed(5)}%3B${place.latitude.toFixed(5)}%2C${place.longitude.toFixed(5)}`;

  const cacheTimestampText = fetchedAt
    ? new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(fetchedAt))
    : null;

  const radarPanel = (
    <Card variant="surface" radius="xl" className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
          {isId ? `Radar ${radiusKm} km` : `${radiusKm} km Radar`}
        </span>
        <span className="font-mono text-xs text-text-muted">
          {activeLocation.label}
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-[340px]">
        <svg
          viewBox="0 0 280 280"
          role="group"
          aria-label={isId ? `Peta radar tempat sekitar ${activeLocation.label}` : `Radar map around ${activeLocation.label}`}
          className="h-full w-full"
        >
          <circle cx="140" cy="140" r="112" className="fill-surface-low stroke-border" strokeWidth="1.5" />
          <circle cx="140" cy="140" r="76" fill="none" className="stroke-border" strokeDasharray="4 4" strokeWidth="1" />
          <circle cx="140" cy="140" r="40" fill="none" className="stroke-border" strokeDasharray="4 4" strokeWidth="1" />
          <line x1="28" y1="140" x2="252" y2="140" className="stroke-border" strokeWidth="1" />
          <line x1="140" y1="28" x2="140" y2="252" className="stroke-border" strokeWidth="1" />

          {/* Cardinal labels */}
          <text x="140" y="20" textAnchor="middle" className="fill-text-muted font-mono text-[10px] font-semibold">N</text>
          <text x="140" y="270" textAnchor="middle" className="fill-text-muted font-mono text-[10px] font-semibold">S</text>
          <text x="264" y="144" textAnchor="middle" className="fill-text-muted font-mono text-[10px] font-semibold">E</text>
          <text x="16" y="144" textAnchor="middle" className="fill-text-muted font-mono text-[10px] font-semibold">W</text>

          {/* User active city center */}
          <circle cx="140" cy="140" r="6" className="fill-accent stroke-surface" strokeWidth="2" />

          {/* Place pins */}
          {plotPins.map(({ place, x, y }) => {
            const isSelected = selectedPlace?.id === place.id;
            const isMosque = place.category === 'mosque';
            return (
              <g
                key={place.id}
                role="button"
                tabIndex={0}
                aria-label={`${place.name} (${place.distanceKm.toFixed(1)} km)`}
                onClick={() => setSelectedId(place.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(place.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {isSelected && (
                  <circle
                    cx={x}
                    cy={y}
                    r="15"
                    className="fill-accent/20 stroke-accent"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? '9' : '7'}
                  className={cn(
                    'stroke-surface transition-all',
                    isMosque ? 'fill-accent' : 'fill-gold-decor',
                  )}
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-pill bg-accent" aria-hidden="true" />
          {isId ? 'Masjid' : 'Mosque'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-pill bg-gold-decor" aria-hidden="true" />
          {isId ? 'Kuliner Halal' : 'Halal Food'}
        </span>
      </div>

      {selectedPlace && (
        <div className="rounded-lg border border-border bg-surface-low p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-text">{selectedPlace.name}</p>
              <p className="text-xs text-text-muted">{selectedPlace.address}</p>
            </div>
            <span className="shrink-0 rounded-pill bg-surface-container px-2.5 py-0.5 font-mono text-xs font-semibold text-accent mp-tabular">
              {selectedPlace.distanceKm.toFixed(1)} km
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={getOsmUrl(selectedPlace)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-pill border border-border-input bg-surface px-3 text-xs font-semibold text-text hover:border-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              OpenStreetMap
            </a>
            <a
              href={getDirectionsUrl(selectedPlace)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-pill bg-accent px-3 text-xs font-semibold text-on-accent hover:bg-accent-hover"
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              {isId ? 'Rute' : 'Directions'}
            </a>
          </div>
        </div>
      )}
    </Card>
  );

  const listPanel = (
    <div className="space-y-3">
      {filteredPlaces.map((place) => {
        const isSelected = selectedPlace?.id === place.id;
        const isMosque = place.category === 'mosque';
        return (
          <Card
            key={place.id}
            variant="surface"
            elevated={isSelected}
            className={cn(
              'p-4 transition-colors cursor-pointer',
              isSelected ? 'border-accent ring-1 ring-accent' : 'hover:border-accent',
            )}
            onClick={() => setSelectedId(place.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={cn(
                    'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md',
                    isMosque
                      ? 'bg-accent/12 text-accent'
                      : 'bg-gold/15 text-gold',
                  )}
                  aria-hidden="true"
                >
                  {isMosque ? <Building2 className="h-5 w-5" /> : <Utensils className="h-5 w-5" />}
                </span>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-sm sm:text-base font-bold text-text">{place.name}</h2>
                  <p className="text-xs text-text-muted leading-snug">{place.address}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="rounded-pill bg-surface-container px-2 py-0.5 font-mono text-[11px] font-semibold text-text-muted">
                      {isMosque ? (isId ? 'Masjid' : 'Mosque') : (isId ? 'Halal (OSM)' : 'Halal (OSM)')}
                    </span>
                    {place.tags.cuisine && (
                      <span className="rounded-pill bg-surface-low border border-border px-2 py-0.5 font-mono text-[11px] text-text-muted capitalize">
                        {place.tags.cuisine.replace('_', ' ')}
                      </span>
                    )}
                    {place.tags['diet:halal'] && (
                      <span className="rounded-pill border border-gold/40 bg-gold/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-gold">
                        diet:halal={place.tags['diet:halal']}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span className="shrink-0 font-mono text-sm font-bold text-accent mp-tabular">
                {place.distanceKm.toFixed(1)} km
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <a
                href={getOsmUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-pill border border-border bg-surface-low px-3 text-xs font-semibold text-text hover:border-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Lihat di Peta' : 'View on Map'}
              </a>
              <a
                href={getDirectionsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-pill bg-accent px-3 text-xs font-semibold text-on-accent hover:bg-accent-hover"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                {isId ? 'Arah' : 'Directions'}
              </a>
            </div>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5">
        <Eyebrow>{isId ? 'Pencarian Sekitar' : 'Nearby Finder'}</Eyebrow>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text">
              {isId ? 'Masjid & Kuliner Halal' : 'Mosques & Halal Places'}
            </h1>
            <p className="mt-1 text-sm sm:text-base text-text-muted">
              {isId
                ? `Mencari di sekitar ${activeLocation.label} (${activeLocation.latitude.toFixed(3)}, ${activeLocation.longitude.toFixed(3)}).`
                : `Searching around ${activeLocation.label} (${activeLocation.latitude.toFixed(3)}, ${activeLocation.longitude.toFixed(3)}).`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={isLoadingPlaces}
              onClick={handleManualRefresh}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {isId ? 'Segarkan' : 'Refresh'}
            </Button>
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-low px-3 py-1 font-mono text-xs font-semibold text-accent mp-tabular">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {filteredPlaces.length} {isId ? 'hasil' : 'found'}
            </span>
          </div>
        </div>
      </header>

      {/* Live / Cache / Stale / Fallback Status Banner */}
      {isLoadingPlaces && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-border bg-surface-low px-4 py-3 text-sm text-text-muted"
        >
          <Loader2 className="h-4 w-4 animate-spin text-accent motion-reduce:animate-none" aria-hidden="true" />
          <span>
            {isId
              ? `Memuat data OpenStreetMap di sekitar ${activeLocation.label}…`
              : `Querying OpenStreetMap places around ${activeLocation.label}…`}
          </span>
        </div>
      )}

      {!isLoadingPlaces && (isStale || placesSource === 'seed') && (
        <StatusBanner
          variant="offline"
          title={
            isStale
              ? isId
                ? `Menampilkan cache lama${cacheTimestampText ? ` (${cacheTimestampText})` : ''}`
                : `Showing stale cache${cacheTimestampText ? ` (${cacheTimestampText})` : ''}`
              : isId
                ? 'Fallback sampel OSM offline'
                : 'Offline OSM sample fallback'
          }
          description={
            isStale
              ? isId
                ? 'Server Overpass API sedang sibuk (HTTP 429/504) atau perangkat offline. Data sebelumnya tetap dapat dilihat.'
                : 'Overpass API appears busy (HTTP 429/504) or offline. Showing your previously cached results.'
              : isId
                ? 'Tidak dapat terhubung ke Overpass API (offline atau rate-limit HTTP 429/504). Menampilkan data sampel lokal OpenStreetMap.'
                : 'Could not reach Overpass API (offline or HTTP 429/504 rate limit). Showing bundled local OpenStreetMap sample data.'
          }
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {isId ? 'Coba Lagi' : 'Retry'}
            </Button>
          }
        />
      )}

      {!isLoadingPlaces && !isStale && (placesSource === 'network' || placesSource === 'cache') && (
        <StatusBanner
          variant="info"
          title={
            placesSource === 'network'
              ? isId
                ? 'Data langsung OpenStreetMap (Overpass API)'
                : 'Live OpenStreetMap data (Overpass API)'
              : isId
                ? `Cache lokal IndexedDB (TTL 24 jam)`
                : `Local IndexedDB cache (24h TTL)`
          }
          description={
            cacheTimestampText
              ? isId
                ? `Terakhir diperbarui: ${cacheTimestampText}. Tekan Segarkan untuk mengambil data terbaru.`
                : `Last updated: ${cacheTimestampText}. Click Refresh to fetch the latest data.`
              : isId
                ? 'Hasil disusun berdasarkan jarak dari lokasi aktif Anda.'
                : 'Sorted by distance from your active location.'
          }
        />
      )}

      {/* Community halal disclaimer */}
      <StatusBanner
        variant="warning"
        title={
          isId
            ? 'Disclaimer akurasi tag halal komunitas'
            : 'Community halal accuracy disclaimer'
        }
        description={
          isId
            ? 'Label halal berasal dari kontributor sukarelawan OpenStreetMap (diet:halal). Selalu verifikasi sertifikasi halal resmi secara langsung di lokasi sebelum memesan.'
            : 'Halal labels come from OpenStreetMap community contributors (diet:halal). Always verify official halal certification directly at the venue.'
        }
      />

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchBar
          value={query}
          onChange={setQuery}
          label={isId ? 'Cari masjid atau restoran halal' : 'Search mosque or halal restaurant'}
          placeholder={isId ? 'Cari nama masjid, restoran, atau masakan…' : 'Search mosque, restaurant, or cuisine…'}
          clearLabel={isId ? 'Hapus pencarian' : 'Clear search'}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterChips
            variant="tags"
            ariaLabel={isId ? 'Filter kategori tempat' : 'Filter place category'}
            options={[
              { value: 'all', label: isId ? 'Semua' : 'All' },
              { value: 'mosque', label: isId ? 'Masjid' : 'Mosques' },
              { value: 'halal_restaurant', label: isId ? 'Kuliner Halal' : 'Halal Food' },
            ]}
            selected={[category]}
            onChange={(vals) => {
              if (vals[0]) {
                const picked = vals.find((v) => v !== category) ?? vals[0];
                setCategory(picked as CategoryFilter);
              }
            }}
          />

          <div className="flex items-center gap-2">
            <FilterChips
              variant="segmented"
              ariaLabel={isId ? 'Radius pencarian' : 'Search radius'}
              options={RADIUS_OPTIONS.map((r) => ({ value: String(r), label: `${r} km` }))}
              selected={[String(radiusKm)]}
              onChange={(vals) => {
                if (vals[0]) setRadiusKm(Number(vals[0]));
              }}
            />

            <div
              role="group"
              aria-label={isId ? 'Mode tampilan' : 'View mode'}
              className="inline-flex lg:hidden items-center rounded-pill border border-border bg-surface-container p-1"
            >
              <button
                type="button"
                aria-pressed={mobileView === 'list'}
                aria-label={isId ? 'Tampilan daftar' : 'List view'}
                onClick={() => setMobileView('list')}
                className={cn(
                  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-pill cursor-pointer',
                  mobileView === 'list' ? 'bg-surface text-accent shadow-card' : 'text-text-muted',
                )}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={mobileView === 'map'}
                aria-label={isId ? 'Tampilan peta radar' : 'Radar map view'}
                onClick={() => setMobileView('map')}
                className={cn(
                  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-pill cursor-pointer',
                  mobileView === 'map' ? 'bg-surface text-accent shadow-card' : 'text-text-muted',
                )}
              >
                <MapIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results / Empty State */}
      {filteredPlaces.length === 0 ? (
        <StatusBanner
          variant="empty"
          title={
            isId
              ? `Tidak ada tempat dalam radius ${radiusKm} km`
              : `No places found within ${radiusKm} km`
          }
          description={
            isId
              ? 'Coba perluas radius ke 10 km, hapus kata kunci pencarian, atau pindah kota sampel di Pengaturan.'
              : 'Try expanding the radius to 10 km, clearing the search filter, or switching to a sample city in Settings.'
          }
          action={
            <div className="flex flex-wrap gap-2">
              {radiusKm < 10 && (
                <Button variant="primary" size="sm" onClick={() => setRadiusKm(10)}>
                  {isId ? 'Perluas ke 10 km' : 'Expand to 10 km'}
                </Button>
              )}
              {(query || category !== 'all') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                  }}
                >
                  {isId ? 'Reset Filter' : 'Reset Filters'}
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <>
          {/* Mobile toggle view */}
          <div className="lg:hidden">
            {mobileView === 'list' ? listPanel : radarPanel}
          </div>

          {/* Desktop split view */}
          <div className="hidden lg:grid lg:grid-cols-[1fr_380px] lg:items-start lg:gap-6">
            {listPanel}
            <div className="sticky top-20">{radarPanel}</div>
          </div>
        </>
      )}

      {/* Required OSM ODbL Attribution */}
      <footer className="border-t border-border pt-4 text-center text-xs text-text-muted">
        <p>
          Data ©{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-accent hover:underline"
          >
            OpenStreetMap contributors
          </a>{' '}
          (ODbL).
        </p>
      </footer>
    </div>
  );
}

export default PlacesFinderPage;
