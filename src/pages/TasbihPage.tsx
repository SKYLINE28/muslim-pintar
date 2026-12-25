import { useCallback, useEffect, useRef, useState } from 'react';
import {
  History,
  RotateCcw,
  Trash2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import {
  useAppStore,
  type TasbihPresetKey,
  type TasbihSessionRecord,
} from '../store/appStore';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  SettingsRow,
  StatusBanner,
  Toast,
  cn,
} from '../components/ui';

interface TasbihPresetDef {
  key: TasbihPresetKey;
  label: string;
  arabic: string;
  meaningId: string;
  meaningEn: string;
  defaultTarget: number;
}

const TASBIH_PRESETS: readonly TasbihPresetDef[] = [
  {
    key: 'subhanallah',
    label: 'Subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    meaningId: 'Mahasuci Allah',
    meaningEn: 'Glory be to Allah',
    defaultTarget: 33,
  },
  {
    key: 'alhamdulillah',
    label: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    meaningId: 'Segala puji bagi Allah',
    meaningEn: 'All praise is for Allah',
    defaultTarget: 33,
  },
  {
    key: 'allahuakbar',
    label: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    meaningId: 'Allah Mahabesar',
    meaningEn: 'Allah is the Greatest',
    defaultTarget: 34,
  },
  {
    key: 'custom',
    label: 'Custom',
    arabic: '',
    meaningId: 'Dzikir pilihan Anda',
    meaningEn: 'Your custom remembrance',
    defaultTarget: 33,
  },
];

const TARGET_OPTIONS: readonly { value: number | null; label: string }[] = [
  { value: 33, label: '33' },
  { value: 99, label: '99' },
  { value: 100, label: '100' },
  { value: null, label: '∞' },
];

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TasbihPage() {
  const { language } = useI18n();
  const isId = language === 'id';

  const current = useAppStore((s) => s.tasbihCurrent);
  const history = useAppStore((s) => s.tasbihHistory);
  const hapticsEnabled = useAppStore((s) => s.preferences.tasbihHaptics);
  const soundEnabled = useAppStore((s) => s.preferences.tasbihSound);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const incrementTasbih = useAppStore((s) => s.incrementTasbih);
  const resetTasbih = useAppStore((s) => s.resetTasbih);
  const setTasbihPreset = useAppStore((s) => s.setTasbihPreset);
  const clearTasbihHistory = useAppStore((s) => s.clearTasbihHistory);

  const [customLabel, setCustomLabel] = useState(
    current.presetKey === 'custom' ? current.label : '',
  );
  const [pulse, setPulse] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    session: TasbihSessionRecord;
    prevHistoryLength: number;
  } | null>(null);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const activePresetDef = TASBIH_PRESETS.find((p) => p.key === current.presetKey);

  const playClickTone = useCallback((isCycleComplete: boolean) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = isCycleComplete ? 880 : 520;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isCycleComplete ? 0.14 : 0.045));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (isCycleComplete ? 0.16 : 0.06));
    } catch {
      // Ignore Web Audio errors when blocked by autoplay policies
    }
  }, [soundEnabled]);

  const triggerCount = useCallback(() => {
    const target = current.targetCount;
    const willCompleteCycle =
      target !== null && target > 0 && current.currentCount + 1 >= target;

    incrementTasbih();
    playClickTone(willCompleteCycle);

    if (
      hapticsEnabled &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(willCompleteCycle ? [35, 35, 60] : 16);
      } catch {
        // Ignore haptics errors
      }
    }

    setPulse(true);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => setPulse(false), 140);
  }, [current.currentCount, current.targetCount, hapticsEnabled, incrementTasbih, playClickTone]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  // Desktop Space / Enter keyboard counting, explicitly guarding against double-triggering focused controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (clearModalOpen) return;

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
          Boolean(target.closest('button, a, input, textarea, select, [role="switch"], [role="dialog"]'))
        ) {
          return;
        }
      }

      e.preventDefault();
      triggerCount();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearModalOpen, triggerCount]);

  const handleSelectPreset = (key: TasbihPresetKey) => {
    if (key === current.presetKey) return;
    if (current.totalCount > 0) {
      resetTasbih(true);
    }
    const def = TASBIH_PRESETS.find((p) => p.key === key);
    const label =
      key === 'custom'
        ? customLabel.trim() || (isId ? 'Dzikir Kustom' : 'Custom Dhikr')
        : def?.label ?? 'Subhanallah';
    setTasbihPreset(key, label, key === 'custom' ? current.targetCount ?? 33 : def?.defaultTarget ?? 33);
  };

  const handleTargetSelect = (target: number | null) => {
    if (target === current.targetCount) return;
    if (current.totalCount > 0) {
      resetTasbih(true);
    }
    setTasbihPreset(current.presetKey, current.label, target);
  };

  const handleCustomLabelCommit = () => {
    const trimmed = customLabel.trim() || (isId ? 'Dzikir Kustom' : 'Custom Dhikr');
    useAppStore.setState((state) => ({
      tasbihCurrent: {
        ...state.tasbihCurrent,
        presetKey: 'custom',
        label: trimmed,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleReset = () => {
    if (current.totalCount === 0 && current.currentCount === 0) return;
    const snapshot: TasbihSessionRecord = { ...current };
    const prevHistoryLength = history.length;
    setUndoSnapshot({ session: snapshot, prevHistoryLength });
    resetTasbih(true);
    setToastMessage(
      isId
        ? `Hitungan ${snapshot.totalCount} disimpan ke riwayat.`
        : `Session of ${snapshot.totalCount} saved to history.`,
    );
    setToastOpen(true);
  };

  const handleUndoReset = () => {
    if (!undoSnapshot) return;
    useAppStore.setState((state) => ({
      tasbihCurrent: undoSnapshot.session,
      tasbihHistory:
        state.tasbihHistory.length > undoSnapshot.prevHistoryLength
          ? state.tasbihHistory.slice(1)
          : state.tasbihHistory,
    }));
    setUndoSnapshot(null);
  };

  const target = current.targetCount;
  const isInfinite = target === null || target <= 0;
  const progressRatio = isInfinite
    ? (current.currentCount % 33) / 33
    : Math.min(1, current.currentCount / target);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(isId ? 'id-ID' : 'en-US', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="space-y-1.5">
        <Eyebrow>{isId ? 'Dzikir Digital' : 'Digital Dhikr Counter'}</Eyebrow>
        <h1 className="text-2xl sm:text-3xl font-bold text-text">
          {isId ? 'Tasbih Digital' : 'Digital Tasbih'}
        </h1>
        <p className="text-sm sm:text-base text-text-muted">
          {isId
            ? 'Ketuk lingkaran atau tekan tombol Spasi / Enter untuk menghitung dzikir dengan tenang.'
            : 'Tap the circle or press Space / Enter to count remembrance calmly.'}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        {/* Main Counter Card */}
        <Card variant="surface" radius="xl" elevated className="p-5 sm:p-7 space-y-6">
          {/* Preset selector */}
          <div className="space-y-3">
            <FilterChips
              ariaLabel={isId ? 'Pilih bacaan dzikir' : 'Select dhikr preset'}
              variant="segmented"
              options={TASBIH_PRESETS.map((p) => ({
                value: p.key,
                label: p.key === 'custom' ? (isId ? 'Kustom' : 'Custom') : p.label,
              }))}
              selected={[current.presetKey]}
              onChange={(vals) => {
                if (vals[0]) handleSelectPreset(vals[0] as TasbihPresetKey);
              }}
              className="w-full justify-between"
            />

            {current.presetKey === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="tasbih-custom-label" className="sr-only">
                  {isId ? 'Nama dzikir kustom' : 'Custom dhikr label'}
                </label>
                <input
                  id="tasbih-custom-label"
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  onBlur={handleCustomLabelCommit}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleCustomLabelCommit();
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  placeholder={isId ? 'Tulis bacaan dzikir (mis. Istighfar)…' : 'Enter dhikr label (e.g. Istighfar)…'}
                  className="h-11 flex-1 min-w-[200px] rounded-md border border-border-input bg-surface-low px-3.5 text-sm text-text placeholder:text-text-muted focus:border-accent"
                />
                <Button variant="secondary" size="md" onClick={handleCustomLabelCommit}>
                  {isId ? 'Terapkan' : 'Apply'}
                </Button>
              </div>
            )}

            {/* Target selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Target Putaran' : 'Cycle Target'}
              </span>
              <div className="inline-flex items-center gap-1.5" role="group" aria-label={isId ? 'Pilih target' : 'Select target'}>
                {TARGET_OPTIONS.map((opt) => {
                  const active = current.targetCount === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleTargetSelect(opt.value)}
                      className={cn(
                        'min-h-[44px] min-w-[44px] md:min-h-[34px] md:min-w-[44px] rounded-pill border px-3 font-mono text-xs font-bold mp-tabular transition-colors cursor-pointer',
                        active
                          ? 'border-accent bg-accent text-on-accent'
                          : 'border-border bg-surface-low text-text-muted hover:text-text hover:bg-surface-container',
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Active phrase display */}
          <div className="text-center space-y-1 min-h-[68px] flex flex-col justify-center">
            {activePresetDef?.arabic && (
              <p dir="rtl" lang="ar" className="font-arabic text-3xl sm:text-4xl text-text leading-normal">
                {activePresetDef.arabic}
              </p>
            )}
            <p className="text-base font-bold text-text">{current.label}</p>
            <p className="text-xs sm:text-sm text-text-muted">
              {isId ? activePresetDef?.meaningId : activePresetDef?.meaningEn}
            </p>
          </div>

          {/* Ergonomic Circular TasbihRingButton */}
          <div className="flex flex-col items-center justify-center py-2">
            <button
              type="button"
              onClick={triggerCount}
              aria-label={
                isId
                  ? `Hitung tasbih ${current.label}, saat ini ${current.currentCount}`
                  : `Count tasbih ${current.label}, currently ${current.currentCount}`
              }
              className={cn(
                'relative inline-flex h-[264px] w-[264px] sm:h-[288px] sm:w-[288px] items-center justify-center rounded-pill',
                'bg-surface-low border border-border shadow-card select-none cursor-pointer',
                'transition-transform duration-150 ease-out hover:border-accent',
                'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent',
                pulse ? 'scale-[0.96]' : 'scale-100',
              )}
            >
              <svg
                viewBox="0 0 260 260"
                className="absolute inset-0 h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="130"
                  cy="130"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-surface-container"
                />
                <circle
                  cx="130"
                  cy="130"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  className={cn(
                    'transition-[stroke-dashoffset] duration-150 ease-out',
                    current.completedCycles > 0 && current.currentCount === 0
                      ? 'stroke-gold-decor'
                      : 'stroke-accent',
                  )}
                />
              </svg>

              <div className="relative z-10 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-6xl sm:text-7xl font-bold tracking-tight text-text mp-tabular leading-none">
                  {current.currentCount}
                </span>
                <span className="mt-2 font-mono text-sm font-semibold text-text-muted mp-tabular">
                  {isInfinite ? '/ ∞' : `/ ${target}`}
                </span>
                <span className="mt-3 rounded-pill bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                  {isId ? 'Ketuk untuk hitung' : 'Tap to count'}
                </span>
              </div>
            </button>
          </div>

          {/* Stats pills */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-surface-low px-4 py-3 text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Putaran Selesai' : 'Completed Cycles'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-gold mp-tabular">
                {current.completedCycles}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-surface-low px-4 py-3 text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Total Sesi' : 'Session Total'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-text mp-tabular">
                {current.totalCount}
              </p>
            </div>
          </div>

          {/* Reset & Keyboard hint */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="hidden sm:inline-flex items-center gap-1.5 text-xs text-text-muted">
              <kbd className="rounded border border-border bg-surface-container px-1.5 py-0.5 font-mono text-[11px] font-semibold text-text">
                Space
              </kbd>
              <span>/</span>
              <kbd className="rounded border border-border bg-surface-container px-1.5 py-0.5 font-mono text-[11px] font-semibold text-text">
                Enter
              </kbd>
              <span>{isId ? 'untuk menghitung' : 'to count'}</span>
            </p>

            <Button
              variant="outline"
              size="md"
              onClick={handleReset}
              disabled={current.totalCount === 0 && current.currentCount === 0}
              leftIcon={<RotateCcw className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              {isId ? 'Reset & Simpan' : 'Reset & Save'}
            </Button>
          </div>
        </Card>

        {/* Right Column: Feedback Toggles + Session History */}
        <div className="space-y-5">
          <Card variant="surface" radius="xl" className="overflow-hidden">
            <div className="border-b border-border bg-surface-low px-4 py-3">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                {isId ? 'Umpan Balik' : 'Feedback'}
              </p>
            </div>
            <div className="divide-y divide-border">
              <SettingsRow
                icon={<Vibrate className="h-4 w-4" />}
                title={isId ? 'Getar Haptik' : 'Haptic Vibration'}
                description={
                  isId
                    ? 'Getar lembut saat menghitung (dukungan perangkat).'
                    : 'Subtle vibration per tap on supported devices.'
                }
                checked={hapticsEnabled}
                onCheckedChange={(checked) => updatePreferences({ tasbihHaptics: checked })}
              />
              <SettingsRow
                icon={soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                title={isId ? 'Suara Klik Lembut' : 'Subtle Click Sound'}
                description={
                  isId
                    ? 'Bunyi audio sintetis ringan tanpa file eksternal.'
                    : 'Gentle synthesized tick generated locally.'
                }
                checked={soundEnabled}
                onCheckedChange={(checked) => updatePreferences({ tasbihSound: checked })}
              />
            </div>
          </Card>

          <Card variant="surface" radius="xl" className="overflow-hidden">
            <div className="border-b border-border bg-surface-low px-4 py-3 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <History className="h-4 w-4 text-accent" aria-hidden="true" />
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {isId ? 'Riwayat Sesi' : 'Session History'}
                </p>
              </div>
              {history.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setClearModalOpen(true)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                  className="text-danger"
                >
                  {isId ? 'Hapus' : 'Clear'}
                </Button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="p-4">
                <StatusBanner
                  variant="empty"
                  title={isId ? 'Belum ada riwayat' : 'No saved sessions yet'}
                  description={
                    isId
                      ? 'Sesi yang direset akan tercatat otomatis di sini.'
                      : 'Resetting an active session saves it automatically here.'
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-border max-h-[380px] overflow-y-auto">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text truncate">{item.label}</p>
                      <p className="text-xs text-text-muted">
                        {formatTimestamp(item.updatedAt)}
                        {item.targetCount ? ` · Target ${item.targetCount}` : ' · ∞'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-base font-bold text-accent mp-tabular">
                        {item.totalCount}x
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-text-muted mp-tabular">
                        {item.completedCycles} {isId ? 'putaran' : 'cycles'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title={isId ? 'Hapus semua riwayat tasbih?' : 'Clear all tasbih history?'}
        description={
          isId
            ? 'Tindakan ini menghapus daftar sesi tersimpan dan tidak dapat dibatalkan.'
            : 'This removes your saved session history and cannot be undone.'
        }
        closeLabel={isId ? 'Tutup' : 'Close'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearModalOpen(false)}>
              {isId ? 'Batal' : 'Cancel'}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clearTasbihHistory();
                setClearModalOpen(false);
              }}
            >
              {isId ? 'Hapus Riwayat' : 'Clear History'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">
          {isId
            ? `Total ${history.length} sesi tersimpan akan dihapus.`
            : `${history.length} saved session(s) will be removed.`}
        </p>
      </Modal>

      <Toast
        open={toastOpen}
        message={toastMessage}
        variant="info"
        durationMs={5000}
        actionLabel={undoSnapshot ? (isId ? 'Urungkan' : 'Undo') : undefined}
        onAction={handleUndoReset}
        onDismiss={() => setToastOpen(false)}
        dismissLabel={isId ? 'Tutup notifikasi' : 'Dismiss notification'}
      />
    </div>
  );
}

export default TasbihPage;
