import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Clock,
  Contrast,
  Database,
  Download,
  Globe,
  HardDrive,
  Info,
  MapPin,
  Palette,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { CITIES_SEED } from '../data/cities';
import { matchesSearch } from '../engines/arabicSearch';
import { useI18n } from '../i18n/useI18n';
import {
  searchCitiesNominatim,
  type CityRecord,
} from '../services/api/nominatimApi';
import {
  clearAudioBlobsCache,
  clearPlacesCache,
  getRealStorageUsage,
} from '../services/storage/indexedDbStorage';
import type { StorageUsageBreakdown } from '../services/storage/types';
import {
  useAppStore,
  type AppLanguage,
  type BackupValidationResult,
  type ThemeMode,
} from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  SearchBar,
  SettingsRow,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';

type SettingsTab = 'appearance' | 'locations' | 'storage' | 'about';

export function SettingsPage() {
  const { language, setLanguage } = useI18n();
  const isId = language === 'id';
  const navigate = useNavigate();

  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const setTheme = useAppStore((s) => s.setTheme);
  const setHighContrast = useAppStore((s) => s.setHighContrast);
  const updatePreferences = useAppStore((s) => s.updatePreferences);

  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const setActiveLocation = useAppStore((s) => s.setActiveLocation);
  const upsertLocation = useAppStore((s) => s.upsertLocation);
  const removeLocation = useAppStore((s) => s.removeLocation);

  const bookmarks = useAppStore((s) => s.bookmarks);
  const tasbihHistory = useAppStore((s) => s.tasbihHistory);
  const ramadanFastLogs = useAppStore((s) => s.ramadanFastLogs);
  const audioCache = useAppStore((s) => s.audioCache);
  const cachedPlaces = useAppStore((s) => s.cachedPlaces);
  const clearAudioCache = useAppStore((s) => s.clearAudioCache);
  const clearCachedPlaces = useAppStore((s) => s.clearCachedPlaces);

  const exportBackupJson = useAppStore((s) => s.exportBackupJson);
  const validateBackupJson = useAppStore((s) => s.validateBackupJson);
  const importBackupJson = useAppStore((s) => s.importBackupJson);
  const wipeAllUserData = useAppStore((s) => s.wipeAllUserData);

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [onlineCityResults, setOnlineCityResults] = useState<CityRecord[]>([]);
  const [onlineCityLoading, setOnlineCityLoading] = useState(false);
  const [onlineCityError, setOnlineCityError] = useState<string | null>(null);
  const [onlineCitySearched, setOnlineCitySearched] = useState(false);
  const [clearCacheOpen, setClearCacheOpen] = useState(false);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [idbUsage, setIdbUsage] = useState<StorageUsageBreakdown | null>(null);

  const refreshIdbUsage = useCallback(() => {
    getRealStorageUsage()
      .then((usage) => setIdbUsage(usage))
      .catch(() => {
        // Ignore storage inspection failures in restricted environments
      });
  }, []);

  useEffect(() => {
    refreshIdbUsage();
  }, [refreshIdbUsage, activeTab]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importRaw, setImportRaw] = useState<string | null>(null);
  const [importValidation, setImportValidation] = useState<BackupValidationResult | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [toast, setToast] = useState<{ open: boolean; message: string; variant: 'info' | 'success' | 'error' }>({
    open: false,
    message: '',
    variant: 'info',
  });

  const showToast = (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
    setToast({ open: true, message, variant });
  };

  const filteredCities = useMemo(() => {
    if (!cityQuery.trim()) return CITIES_SEED;
    return CITIES_SEED.filter((c) =>
      matchesSearch(`${c.name} ${c.admin1Name} ${c.countryName} ${c.countryCode}`, cityQuery),
    );
  }, [cityQuery]);

  const storageStats = useMemo(() => {
    const metadataAudioBytes = audioCache.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);
    const effectiveAudioBytes = idbUsage ? idbUsage.audioBytes : metadataAudioBytes;
    return {
      bookmarksCount: bookmarks.length,
      tasbihHistoryCount: tasbihHistory.length,
      ramadanLogsCount: Object.keys(ramadanFastLogs).length,
      cachedSurahsCount: idbUsage?.quranChaptersCount ?? 0,
      cachedPlacesCells: idbUsage?.placesCellsCount ?? 0,
      cachedPlacesCount: cachedPlaces.items.length,
      audioItemsCount: idbUsage ? idbUsage.audioBlobsCount : audioCache.length,
      audioSizeMb: (effectiveAudioBytes / (1024 * 1024)).toFixed(2),
      quranSizeKb: Math.round((idbUsage?.quranBytes ?? 0) / 1024),
      backend: idbUsage?.backend ?? 'indexeddb',
    };
  }, [audioCache, bookmarks.length, cachedPlaces.items.length, idbUsage, ramadanFastLogs, tasbihHistory.length]);

  const handleSearchOnlineCity = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 2) {
      setOnlineCityError(
        isId ? 'Masukkan minimal 2 karakter lalu tekan Enter.' : 'Enter at least 2 characters, then press Enter.',
      );
      return;
    }
    setOnlineCityLoading(true);
    setOnlineCityError(null);
    setOnlineCitySearched(true);
    try {
      const results = await searchCitiesNominatim(trimmed);
      setOnlineCityResults(results);
    } catch (err) {
      setOnlineCityResults([]);
      setOnlineCityError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Pencarian online gagal.'
            : 'Online city search failed.',
      );
    } finally {
      setOnlineCityLoading(false);
    }
  };

  const guessTzForNominatim = (city: CityRecord): string => {
    if (city.countryCode === 'ID') {
      if (city.longitude < 115) return 'Asia/Jakarta';
      if (city.longitude < 125) return 'Asia/Makassar';
      return 'Asia/Jayapura';
    }
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  };

  const handleAddOnlineCity = (city: CityRecord) => {
    upsertLocation(
      {
        id: city.id,
        label: city.name,
        countryCode: city.countryCode || 'XX',
        latitude: Number(city.latitude.toFixed(4)),
        longitude: Number(city.longitude.toFixed(4)),
        elevationM: 0,
        timezoneIana: guessTzForNominatim(city),
        source: 'nominatim',
        isActive: true,
      },
      true,
    );
    setCityModalOpen(false);
    setCityQuery('');
    setOnlineCityResults([]);
    setOnlineCitySearched(false);
    setOnlineCityError(null);
    showToast(
      isId ? `${city.name} (Nominatim) disimpan dan diaktifkan.` : `${city.name} (Nominatim) saved and set active.`,
      'success',
    );
  };

  const handleAddCity = (city: (typeof CITIES_SEED)[number]) => {
    upsertLocation(
      {
        id: `city-${city.geonameId}`,
        label: city.name,
        countryCode: city.countryCode,
        latitude: city.latitude,
        longitude: city.longitude,
        elevationM: 0,
        timezoneIana: city.timezoneIana,
        source: 'offline_city',
        isActive: true,
      },
      true,
    );
    setCityModalOpen(false);
    setCityQuery('');
    showToast(
      isId ? `${city.name} ditambahkan dan diaktifkan.` : `${city.name} added and set active.`,
      'success',
    );
  };

  const handleExportJson = () => {
    try {
      const json = exportBackupJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `muslim-pintar-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(isId ? 'Cadangan JSON berhasil diunduh.' : 'JSON backup downloaded.', 'success');
    } catch {
      showToast(isId ? 'Gagal mengekspor cadangan.' : 'Failed to export backup.', 'error');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const validation = validateBackupJson(text);
      setImportRaw(text);
      setImportValidation(validation);
      setImportModalOpen(true);
    };
    reader.onerror = () => {
      showToast(isId ? 'Gagal membaca file.' : 'Could not read selected file.', 'error');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!importRaw || !importValidation?.valid) return;
    const res = importBackupJson(importRaw);
    setImportModalOpen(false);
    setImportRaw(null);
    if (res.valid) {
      showToast(isId ? 'Data cadangan berhasil dipulihkan.' : 'Backup restored successfully.', 'success');
    } else {
      showToast(res.error ?? (isId ? 'Gagal memulihkan cadangan.' : 'Import failed.'), 'error');
    }
  };

  const handleClearAudioCacheOnly = async () => {
    try {
      await clearAudioBlobsCache();
    } catch {
      // Best-effort cleanup
    }
    clearAudioCache();
    refreshIdbUsage();
    showToast(isId ? 'Cache audio offline dibersihkan.' : 'Offline audio cache cleared.', 'info');
  };

  const handleClearPlacesCacheOnly = async () => {
    try {
      await clearPlacesCache();
    } catch {
      // Best-effort cleanup
    }
    clearCachedPlaces();
    refreshIdbUsage();
    showToast(isId ? 'Cache tempat OSM dibersihkan.' : 'OSM places cache cleared.', 'info');
  };

  const handleClearCaches = async () => {
    try {
      await Promise.all([clearAudioBlobsCache(), clearPlacesCache()]);
    } catch {
      // Best-effort cleanup
    }
    clearAudioCache();
    clearCachedPlaces();
    setClearCacheOpen(false);
    refreshIdbUsage();
    showToast(isId ? 'Cache audio dan lokasi dibersihkan.' : 'Audio and places caches cleared.', 'info');
  };

  const handleWipeAll = () => {
    wipeAllUserData();
    setWipeModalOpen(false);
    showToast(isId ? 'Semua data pengguna telah direset.' : 'All user data has been reset.', 'info');
  };

  const handleReplayOnboarding = () => {
    updatePreferences({ onboardingCompleted: false });
    navigate('/onboarding');
  };

  const tabs: readonly { id: SettingsTab; labelId: string; labelEn: string; Icon: typeof Palette }[] = [
    { id: 'appearance', labelId: 'Tampilan & Bahasa', labelEn: 'Appearance & Language', Icon: Palette },
    { id: 'locations', labelId: 'Lokasi & Shalat', labelEn: 'Locations & Prayer', Icon: MapPin },
    { id: 'storage', labelId: 'Penyimpanan & Cadangan', labelEn: 'Storage & Backup', Icon: Database },
    { id: 'about', labelId: 'Privasi & Lisensi', labelEn: 'Privacy & About', Icon: ShieldCheck },
  ];

  const appearanceSection = (
    <Card variant="surface" radius="xl" className="overflow-hidden">
      <div className="border-b border-border bg-surface-low px-4 py-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
          {isId ? 'Tampilan & Bahasa' : 'Appearance & Language'}
        </p>
      </div>
      <div className="divide-y divide-border">
        <SettingsRow
          icon={<Globe className="h-4 w-4" />}
          title={isId ? 'Bahasa Antarmuka' : 'Interface Language'}
          description={isId ? 'Pilih Bahasa Indonesia atau Inggris.' : 'Choose Indonesian or English.'}
          trailing={
            <FilterChips
              variant="segmented"
              ariaLabel={isId ? 'Pilih bahasa' : 'Select language'}
              options={[
                { value: 'id', label: 'ID' },
                { value: 'en', label: 'EN' },
              ]}
              selected={[language]}
              onChange={(vals) => {
                if (vals[0]) setLanguage(vals[0] as AppLanguage);
              }}
            />
          }
        />

        <SettingsRow
          icon={<Palette className="h-4 w-4" />}
          title={isId ? 'Tema Aplikasi' : 'Color Theme'}
          description={isId ? 'Terang, gelap midnight-navy, atau ikuti sistem.' : 'Light, midnight-navy dark, or follow system.'}
          trailing={
            <FilterChips
              variant="segmented"
              ariaLabel={isId ? 'Pilih tema' : 'Select theme'}
              options={[
                { value: 'light', label: isId ? 'Terang' : 'Light' },
                { value: 'dark', label: isId ? 'Gelap' : 'Dark' },
                { value: 'system', label: isId ? 'Sistem' : 'System' },
              ]}
              selected={[theme]}
              onChange={(vals) => {
                if (vals[0]) setTheme(vals[0] as ThemeMode);
              }}
            />
          }
        />

        <SettingsRow
          icon={<Contrast className="h-4 w-4" />}
          title={isId ? 'Mode Kontras Tinggi' : 'High-Contrast Mode'}
          description={
            isId
              ? 'Opsi aksesibilitas dengan batas tegas dan rasio kontras maksimal.'
              : 'Accessibility option with sharp borders and maximum color contrast.'
          }
          checked={highContrast}
          onCheckedChange={setHighContrast}
        />

        <SettingsRow
          icon={<RotateCcw className="h-4 w-4" />}
          title={isId ? 'Ulangi Panduan Awal' : 'Replay Onboarding'}
          description={isId ? 'Buka kembali wizard perkenalan & pengaturan awal.' : 'Re-open the initial setup walkthrough.'}
          onClick={handleReplayOnboarding}
        />
      </div>
    </Card>
  );

  const locationsSection = (
    <div className="space-y-4">
      <Card variant="surface" radius="xl" className="overflow-hidden">
        <div className="border-b border-border bg-surface-low px-4 py-3 flex items-center justify-between gap-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            {isId ? 'Lokasi Tersimpan' : 'Saved Locations'}
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCityModalOpen(true)}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            {isId ? 'Tambah Kota' : 'Add City'}
          </Button>
        </div>

        <ul className="divide-y divide-border">
          {locations.map((loc) => {
            const isActive = loc.id === activeLocationId;
            return (
              <li
                key={loc.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-text truncate">{loc.label}</p>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-accent/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {isId ? 'Aktif' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-text-muted mp-tabular">
                    {loc.countryCode} · {loc.latitude.toFixed(3)}, {loc.longitude.toFixed(3)} · {loc.timezoneIana}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isActive && (
                    <Button variant="secondary" size="sm" onClick={() => setActiveLocation(loc.id)}>
                      {isId ? 'Pilih' : 'Set Active'}
                    </Button>
                  )}
                  <Button
                    variant="icon"
                    size="sm"
                    disabled={locations.length <= 1}
                    aria-label={isId ? `Hapus ${loc.label}` : `Remove ${loc.label}`}
                    onClick={() => removeLocation(loc.id)}
                  >
                    <Trash2 className={cn('h-4 w-4', locations.length > 1 && 'text-danger')} />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card variant="surface" radius="xl" className="overflow-hidden">
        <SettingsRow
          icon={<Clock className="h-4 w-4" />}
          title={isId ? 'Pengaturan Waktu Shalat' : 'Prayer Time Calculation'}
          description={
            isId
              ? 'Metode hisab, mazhab Ashar, lintang tinggi, koreksi menit, & notifikasi adzan.'
              : 'Calculation method, Asr madhhab, high-latitude rule, minute offsets, and adhan alerts.'
          }
          onClick={() => navigate('/settings/prayer')}
        />
      </Card>
    </div>
  );

  const storageSection = (
    <div className="space-y-4">
      <Card variant="surface" radius="xl" className="overflow-hidden">
        <div className="border-b border-border bg-surface-low px-4 py-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            {isId ? 'Penyimpanan Offline & Cache' : 'Offline Storage & Cache'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-text mp-tabular">{storageStats.cachedSurahsCount}</p>
            <p className="text-xs text-text-muted">
              {isId ? `Surah di Cache (${storageStats.quranSizeKb} KB)` : `Cached Surahs (${storageStats.quranSizeKb} KB)`}
            </p>
          </div>
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-accent mp-tabular">{storageStats.audioSizeMb} MB</p>
            <p className="text-xs text-text-muted">
              {isId ? `Audio Offline (${storageStats.audioItemsCount})` : `Offline Audio (${storageStats.audioItemsCount})`}
            </p>
          </div>
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-text mp-tabular">{storageStats.cachedPlacesCells}</p>
            <p className="text-xs text-text-muted">{isId ? 'Sel Cache OSM' : 'OSM Cache Cells'}</p>
          </div>
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-text mp-tabular">{storageStats.bookmarksCount}</p>
            <p className="text-xs text-text-muted">{isId ? 'Favorit' : 'Bookmarks'}</p>
          </div>
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-text mp-tabular">{storageStats.tasbihHistoryCount}</p>
            <p className="text-xs text-text-muted">{isId ? 'Sesi Tasbih' : 'Tasbih Logs'}</p>
          </div>
          <div className="rounded-md bg-surface-low p-3 text-center">
            <p className="font-mono text-xl font-bold text-text mp-tabular">{storageStats.ramadanLogsCount}</p>
            <p className="text-xs text-text-muted">{isId ? 'Log Puasa' : 'Fast Logs'}</p>
          </div>
        </div>

        <div className="divide-y divide-border border-t border-border">
          <SettingsRow
            icon={<HardDrive className="h-4 w-4" />}
            title={isId ? 'Bersihkan Cache Audio' : 'Clear Audio Cache'}
            description={
              isId
                ? `${storageStats.audioItemsCount} berkas audio tersimpan (${storageStats.audioSizeMb} MB di ${storageStats.backend}).`
                : `${storageStats.audioItemsCount} cached audio blob(s) (${storageStats.audioSizeMb} MB in ${storageStats.backend}).`
            }
            trailing={
              <Button variant="outline" size="sm" onClick={handleClearAudioCacheOnly}>
                {isId ? 'Hapus Audio' : 'Clear Audio'}
              </Button>
            }
          />
          <SettingsRow
            icon={<MapPin className="h-4 w-4" />}
            title={isId ? 'Bersihkan Cache Tempat OSM' : 'Clear Places Cache'}
            description={
              isId
                ? `${storageStats.cachedPlacesCells} sel Overpass (${storageStats.cachedPlacesCount} tempat aktif).`
                : `${storageStats.cachedPlacesCells} Overpass cell(s) (${storageStats.cachedPlacesCount} active places).`
            }
            trailing={
              <Button variant="outline" size="sm" onClick={handleClearPlacesCacheOnly}>
                {isId ? 'Hapus Tempat' : 'Clear Places'}
              </Button>
            }
          />
          <SettingsRow
            icon={<Database className="h-4 w-4" />}
            title={isId ? 'Bersihkan Semua Cache' : 'Clear All Caches'}
            description={
              isId
                ? 'Hapus cache audio & tempat OSM sekaligus. Favorit & log Anda tetap aman.'
                : 'Removes audio and OSM places caches together. Bookmarks and logs remain intact.'
            }
            trailing={
              <Button variant="secondary" size="sm" onClick={() => setClearCacheOpen(true)}>
                {isId ? 'Bersihkan' : 'Clear All'}
              </Button>
            }
          />
        </div>
      </Card>

      <Card variant="surface" radius="xl" className="overflow-hidden">
        <div className="border-b border-border bg-surface-low px-4 py-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
            {isId ? 'Cadangan Lokal (JSON)' : 'Local Backup (JSON)'}
          </p>
        </div>
        <div className="divide-y divide-border">
          <SettingsRow
            icon={<Download className="h-4 w-4" />}
            title={isId ? 'Ekspor Cadangan JSON' : 'Export JSON Backup'}
            description={isId ? 'Unduh preferensi, lokasi, favorit, tasbih, & log puasa.' : 'Download preferences, locations, bookmarks, tasbih, and fasting logs.'}
            trailing={
              <Button variant="primary" size="sm" onClick={handleExportJson}>
                {isId ? 'Ekspor' : 'Export'}
              </Button>
            }
          />
          <SettingsRow
            icon={<Upload className="h-4 w-4" />}
            title={isId ? 'Impor Cadangan JSON' : 'Import JSON Backup'}
            description={isId ? 'Validasi dan pratinjau isi file sebelum memulihkan.' : 'Validate and preview contents before committing.'}
            trailing={
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                  {isId ? 'Pilih File' : 'Choose File'}
                </Button>
              </>
            }
          />
          <SettingsRow
            icon={<Trash2 className="h-4 w-4" />}
            title={isId ? 'Hapus Semua Data Pengguna' : 'Wipe All User Data'}
            description={isId ? 'Mengembalikan seluruh aplikasi ke kondisi awal.' : 'Resets every preference, bookmark, location, and log.'}
            destructive
            trailing={
              <Button variant="danger" size="sm" onClick={() => setWipeModalOpen(true)}>
                {isId ? 'Hapus Semua' : 'Wipe Data'}
              </Button>
            }
          />
        </div>
      </Card>
    </div>
  );

  const aboutSection = (
    <div className="space-y-4">
      <Card variant="surface" radius="xl" className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-success">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-bold text-text">
            {isId ? 'Jaminan Privasi 100% Lokal' : '100% Local-First Privacy Guarantee'}
          </h2>
        </div>
        <p className="text-sm text-text-muted leading-relaxed">
          {isId
            ? 'Muslim Pintar dibangun tanpa iklan, tanpa pelacak pihak ketiga, dan tanpa telemetri analitik. Seluruh jadwal shalat, kalender Hijriah, tasbih, favorit, dan log puasa dihitung serta disimpan langsung di perangkat Anda.'
            : 'Muslim Pintar ships with zero ads, zero third-party trackers, and zero analytics telemetry. Prayer calculations, Hijri dates, tasbih sessions, bookmarks, and fasting logs live strictly on your device.'}
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/privacy"
            className="text-sm font-semibold text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isId ? 'Kebijakan Privasi' : 'Privacy Policy'}
          </Link>
          <span className="text-border" aria-hidden="true">·</span>
          <Link
            to="/landing"
            className="text-sm font-semibold text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isId ? 'Halaman Utama Web' : 'Product Overview'}
          </Link>
        </div>
      </Card>

      <Card variant="surface" radius="xl" className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-accent">
          <Info className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-bold text-text">
            {isId ? 'Tentang & Lisensi Sumber Terbuka' : 'About & Open-Source Licenses'}
          </h2>
        </div>

        <ul className="space-y-3 text-sm text-text-muted">
          <li className="border-b border-border pb-2.5">
            <p className="font-semibold text-text">Muslim Pintar (Clean-Room Build)</p>
            <p className="text-xs mt-0.5">
              {isId ? 'Lisensi Aplikasi: GNU GPL-3.0.' : 'Application License: GNU GPL-3.0.'}
            </p>
          </li>
          <li className="border-b border-border pb-2.5">
            <p className="font-semibold text-text">Tanzil Project (Teks Al-Qur&apos;an)</p>
            <p className="text-xs mt-0.5">
              {isId
                ? 'CC BY 3.0 — Teks dipertahankan verbatim (tidak dimodifikasi) untuk penggunaan non-komersial dengan atribusi sumber.'
                : 'CC BY 3.0 — Quranic text kept verbatim (unmodified) for non-commercial use with attribution.'}
            </p>
          </li>
          <li className="border-b border-border pb-2.5">
            <p className="font-semibold text-text">GeoNames City Gazetteer</p>
            <p className="text-xs mt-0.5">
              {isId
                ? 'CC BY 4.0 — Referensi koordinat kota offline & zona waktu IANA.'
                : 'CC BY 4.0 — Offline city coordinates & IANA timezone references.'}
            </p>
          </li>
          <li className="border-b border-border pb-2.5">
            <p className="font-semibold text-text">OpenStreetMap Contributors</p>
            <p className="text-xs mt-0.5">
              ODbL — Data komunitas masjid & kuliner halal ({isId ? 'selalu verifikasi sertifikasi resmi' : 'always verify official certification'}).
            </p>
          </li>
          <li>
            <p className="font-semibold text-text">Pustaka MIT & OFL</p>
            <p className="text-xs mt-0.5">
              React, Vite, Tailwind CSS, Zustand, Adhan, Lucide Icons (MIT) · Plus Jakarta Sans, Inter, JetBrains Mono, Amiri, Scheherazade New (SIL OFL).
            </p>
          </li>
        </ul>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5">
        <Eyebrow>{isId ? 'Preferensi Aplikasi' : 'App Preferences'}</Eyebrow>
        <h1 className="text-2xl sm:text-3xl font-bold text-text">
          {isId ? 'Pengaturan' : 'Settings'}
        </h1>
        <p className="text-sm sm:text-base text-text-muted">
          {isId
            ? 'Atur tampilan, bahasa, lokasi kota, cadangan lokal, dan informasi privasi.'
            : 'Manage appearance, language, saved cities, local backups, and privacy details.'}
        </p>
      </header>

      {/* Mobile: grouped stacked layout */}
      <div className="lg:hidden space-y-5">
        {appearanceSection}
        {locationsSection}
        {storageSection}
        {aboutSection}
      </div>

      {/* Desktop: tabbed layout */}
      <div className="hidden lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-6">
        <Card variant="surface" radius="xl" className="p-2 space-y-1 sticky top-20">
          {tabs.map(({ id, labelId, labelEn, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer text-left',
                  active
                    ? 'bg-accent text-on-accent'
                    : 'text-text-muted hover:bg-surface-low hover:text-text',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isId ? labelId : labelEn}</span>
              </button>
            );
          })}
        </Card>

        <div className="min-w-0">
          {activeTab === 'appearance' && appearanceSection}
          {activeTab === 'locations' && locationsSection}
          {activeTab === 'storage' && storageSection}
          {activeTab === 'about' && aboutSection}
        </div>
      </div>

      {/* Add City Modal */}
      <Modal
        open={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        title={isId ? 'Tambah Kota' : 'Add City'}
        description={
          isId
            ? 'Pilih dari 48 kota offline, atau tekan Enter untuk mencari online via OpenStreetMap Nominatim.'
            : 'Pick from 48 offline cities, or press Enter to search online via OpenStreetMap Nominatim.'
        }
        closeLabel={isId ? 'Tutup' : 'Close'}
      >
        <div className="space-y-3">
          <SearchBar
            value={cityQuery}
            onChange={setCityQuery}
            onSubmit={handleSearchOnlineCity}
            loading={onlineCityLoading}
            label={isId ? 'Cari kota' : 'Search city'}
            placeholder={isId ? 'Ketik kota lalu tekan Enter untuk cari online…' : 'Type city and press Enter to search online…'}
            clearLabel={isId ? 'Hapus' : 'Clear'}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
            <span>
              {isId
                ? 'Pencarian online hanya berjalan saat Anda menekan Enter atau tombol Cari.'
                : 'Online search only runs when you press Enter or click Search online.'}
            </span>
            <Button
              variant="secondary"
              size="sm"
              loading={onlineCityLoading}
              onClick={() => handleSearchOnlineCity(cityQuery)}
              leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {isId ? 'Cari online' : 'Search online'}
            </Button>
          </div>

          {onlineCityError && (
            <p role="alert" className="text-xs font-medium text-warning">
              {onlineCityError}
            </p>
          )}

          {onlineCitySearched && !onlineCityLoading && onlineCityResults.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                {isId ? 'Hasil Online (Nominatim)' : 'Online Results (Nominatim)'}
              </p>
              <ul className="max-h-[180px] overflow-y-auto divide-y divide-border rounded-md border border-accent/40 bg-surface-low">
                {onlineCityResults.map((city) => (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() => handleAddOnlineCity(city)}
                      className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface-container cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text truncate">{city.name}</p>
                        <p className="text-xs text-text-muted truncate">{city.displayName}</p>
                      </div>
                      <span className="font-mono text-[11px] text-accent shrink-0">
                        {city.countryCode || 'OSM'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-text-muted">
                © OpenStreetMap contributors (Nominatim)
              </p>
            </div>
          )}

          {onlineCitySearched && !onlineCityLoading && !onlineCityError && onlineCityResults.length === 0 && (
            <p className="text-xs text-text-muted">
              {isId ? 'Tidak ada hasil online ditemukan.' : 'No online results found.'}
            </p>
          )}

          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted pt-1">
            {isId ? 'Daftar Offline (48 kota)' : 'Offline List (48 cities)'}
          </p>
          <ul className="max-h-[240px] overflow-y-auto divide-y divide-border rounded-md border border-border">
            {filteredCities.map((city) => (
              <li key={city.geonameId}>
                <button
                  type="button"
                  onClick={() => handleAddCity(city)}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-surface-low cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text truncate">{city.name}</p>
                    <p className="text-xs text-text-muted truncate">
                      {city.admin1Name}, {city.countryName}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-text-muted shrink-0">
                    {city.countryCode}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Modal>

      {/* Clear Cache Confirmation Modal */}
      <Modal
        open={clearCacheOpen}
        onClose={() => setClearCacheOpen(false)}
        title={isId ? 'Bersihkan cache lokal?' : 'Clear local caches?'}
        description={
          isId
            ? 'Menghapus metadata cache audio dan hasil lokasi OSM. Favorit, jadwal, serta log puasa tetap tersimpan.'
            : 'Removes audio cache metadata and cached OSM places. Bookmarks, schedules, and fasting logs stay safe.'
        }
        closeLabel={isId ? 'Tutup' : 'Close'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearCacheOpen(false)}>
              {isId ? 'Batal' : 'Cancel'}
            </Button>
            <Button variant="primary" onClick={handleClearCaches}>
              {isId ? 'Bersihkan Cache' : 'Clear Cache'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">
          {isId
            ? `${storageStats.audioItemsCount} entri audio (${storageStats.audioSizeMb} MB) & ${storageStats.cachedPlacesCount} tempat tersimpan.`
            : `${storageStats.audioItemsCount} audio entry (${storageStats.audioSizeMb} MB) & ${storageStats.cachedPlacesCount} cached place(s).`}
        </p>
      </Modal>

      {/* Import Backup Validation Preview Modal */}
      <Modal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title={isId ? 'Pratinjau Impor Cadangan' : 'Import Backup Preview'}
        closeLabel={isId ? 'Tutup' : 'Close'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportModalOpen(false)}>
              {isId ? 'Batal' : 'Cancel'}
            </Button>
            {importValidation?.valid && (
              <Button variant="primary" onClick={handleConfirmImport}>
                {isId ? 'Pulihkan Sekarang' : 'Restore Now'}
              </Button>
            )}
          </>
        }
      >
        {importValidation?.valid && importValidation.summary ? (
          <div className="space-y-3 text-sm">
            <StatusBanner
              variant="info"
              title={isId ? 'File cadangan valid' : 'Backup file is valid'}
              description={
                isId
                  ? 'Memulihkan akan menggantikan data lokal Anda saat ini.'
                  : 'Restoring will replace your current local data.'
              }
            />
            <dl className="grid grid-cols-2 gap-2.5 rounded-md border border-border bg-surface-low p-3 font-mono text-xs">
              <div>
                <dt className="text-text-muted">{isId ? 'Lokasi' : 'Locations'}</dt>
                <dd className="text-base font-bold text-text">{importValidation.summary.locationsCount}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{isId ? 'Favorit' : 'Bookmarks'}</dt>
                <dd className="text-base font-bold text-text">{importValidation.summary.bookmarksCount}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{isId ? 'Riwayat Tasbih' : 'Tasbih History'}</dt>
                <dd className="text-base font-bold text-text">{importValidation.summary.tasbihHistoryCount}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{isId ? 'Log Puasa' : 'Fasting Logs'}</dt>
                <dd className="text-base font-bold text-text">{importValidation.summary.ramadanLogsCount}</dd>
              </div>
            </dl>
            {importValidation.summary.exportedAt && (
              <p className="text-xs text-text-muted">
                {isId ? 'Diekspor pada:' : 'Exported at:'} {importValidation.summary.exportedAt}
              </p>
            )}
          </div>
        ) : (
          <StatusBanner
            variant="error"
            title={isId ? 'File cadangan tidak valid' : 'Invalid backup file'}
            description={
              importValidation?.error ??
              (isId ? 'Pastikan file berasal dari ekspor Muslim Pintar v1.' : 'Ensure the file is a valid Muslim Pintar v1 export.')
            }
          />
        )}
      </Modal>

      {/* Wipe All User Data Danger Modal */}
      <Modal
        open={wipeModalOpen}
        onClose={() => setWipeModalOpen(false)}
        title={isId ? 'Hapus permanen semua data?' : 'Permanently wipe all data?'}
        description={
          isId
            ? 'Semua preferensi, lokasi tersimpan, favorit, riwayat tasbih, dan log Ramadhan akan direset.'
            : 'Every preference, saved location, bookmark, tasbih session, and Ramadan log will be wiped.'
        }
        closeLabel={isId ? 'Tutup' : 'Close'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWipeModalOpen(false)}>
              {isId ? 'Batal' : 'Cancel'}
            </Button>
            <Button variant="danger" onClick={handleWipeAll}>
              {isId ? 'Ya, Hapus Semua' : 'Yes, Wipe Everything'}
            </Button>
          </>
        }
      >
        <StatusBanner
          variant="error"
          title={isId ? 'Tindakan tidak dapat dibatalkan' : 'This cannot be undone'}
          description={
            isId
              ? 'Ekspor cadangan JSON terlebih dahulu bila Anda ingin menyimpan data Anda.'
              : 'Export a JSON backup first if you want to keep a copy of your data.'
          }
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

export default SettingsPage;
