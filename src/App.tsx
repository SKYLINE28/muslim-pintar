import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell, useThemeSync } from './components/layout/AppShell';
import { AudioMiniPlayer } from './components/audio/AudioMiniPlayer';
import { useAppStore } from './store/appStore';

const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
);
const PrayerSettingsPage = lazy(() =>
  import('./pages/PrayerSettingsPage').then((m) => ({ default: m.PrayerSettingsPage })),
);
const QuranIndexPage = lazy(() =>
  import('./pages/QuranIndexPage').then((m) => ({ default: m.QuranIndexPage })),
);
const QuranReaderPage = lazy(() =>
  import('./pages/QuranReaderPage').then((m) => ({ default: m.QuranReaderPage })),
);
const QiblaPage = lazy(() =>
  import('./pages/QiblaPage').then((m) => ({ default: m.QiblaPage })),
);
const DuasLibraryPage = lazy(() =>
  import('./pages/DuasLibraryPage').then((m) => ({ default: m.DuasLibraryPage })),
);
const DuaDetailPage = lazy(() =>
  import('./pages/DuaDetailPage').then((m) => ({ default: m.DuaDetailPage })),
);
const TasbihPage = lazy(() =>
  import('./pages/TasbihPage').then((m) => ({ default: m.TasbihPage })),
);
const HijriCalendarPage = lazy(() =>
  import('./pages/HijriCalendarPage').then((m) => ({ default: m.HijriCalendarPage })),
);
const AsmaulHusnaPage = lazy(() =>
  import('./pages/AsmaulHusnaPage').then((m) => ({ default: m.AsmaulHusnaPage })),
);
const RamadanPage = lazy(() =>
  import('./pages/RamadanPage').then((m) => ({ default: m.RamadanPage })),
);
const PlacesFinderPage = lazy(() =>
  import('./pages/PlacesFinderPage').then((m) => ({ default: m.PlacesFinderPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const DesignShowcase = lazy(() =>
  import('./pages/DesignShowcase').then((m) => ({ default: m.DesignShowcase })),
);
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[240px] flex-col items-center justify-center gap-3 px-4 py-12 text-text-muted"
    >
      <Loader2
        className="h-6 w-6 animate-spin text-accent motion-reduce:animate-none"
        aria-hidden="true"
      />
      <span className="text-sm font-medium">Loading…</span>
    </div>
  );
}

function FullscreenOnboarding() {
  useThemeSync();
  return (
    <div className="min-h-screen bg-bg text-text">
      <Suspense fallback={<RouteLoadingFallback />}>
        <OnboardingPage />
      </Suspense>
    </div>
  );
}

function FullscreenPublicPage({ children }: { children: ReactNode }) {
  useThemeSync();
  return (
    <div className="min-h-screen bg-bg text-text">
      <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
    </div>
  );
}

/**
 * Persistent layout route keeping AppShell and AudioMiniPlayer mounted across S02–S14.
 * AudioMiniPlayer is docked in bottomSlot only while a track is active (zero space when idle).
 */
function PersistentShellLayout() {
  const hasActiveTrack = useAppStore((s) => Boolean(s.audioPlayer.activeTrack));
  return (
    <AppShell bottomSlot={hasActiveTrack ? <AudioMiniPlayer /> : undefined}>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        {/* S01: Fullscreen onboarding outside AppShell */}
        <Route path="/onboarding" element={<FullscreenOnboarding />} />

        {/* Public marketing & privacy pages outside AppShell */}
        <Route
          path="/landing"
          element={
            <FullscreenPublicPage>
              <LandingPage />
            </FullscreenPublicPage>
          }
        />
        <Route
          path="/privacy"
          element={
            <FullscreenPublicPage>
              <PrivacyPage />
            </FullscreenPublicPage>
          }
        />

        {/* S02–S14 & Design System inside persistent AppShell + AudioMiniPlayer */}
        <Route element={<PersistentShellLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/settings/prayer" element={<PrayerSettingsPage />} />
          <Route path="/quran" element={<QuranIndexPage />} />
          <Route path="/quran/surah/:id" element={<QuranReaderPage />} />
          <Route path="/qibla" element={<QiblaPage />} />
          <Route path="/duas" element={<DuasLibraryPage />} />
          <Route path="/duas/:categoryId/:duaId" element={<DuaDetailPage />} />
          <Route path="/tasbih" element={<TasbihPage />} />
          <Route path="/calendar" element={<HijriCalendarPage />} />
          <Route path="/names" element={<AsmaulHusnaPage />} />
          <Route path="/ramadan" element={<RamadanPage />} />
          <Route path="/places" element={<PlacesFinderPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/design" element={<DesignShowcase />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
