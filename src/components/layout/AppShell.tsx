import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Contrast,
  Grid2X2,
  HeartHandshake,
  Home,
  MapPin,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button, Modal, cn } from '../ui';
import { useAppStore } from '../../store/appStore';
import { useI18n } from '../../i18n/useI18n';
import type { TranslationKey } from '../../i18n/translations';
import { checkAndFireWebNotification } from '../../services/notifications/notificationScheduler';

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  Icon: typeof Home;
  matchPrefix?: string;
}

const PRIMARY_MOBILE_NAV: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.home', Icon: Home },
  { to: '/quran', labelKey: 'nav.quran', Icon: BookOpen, matchPrefix: '/quran' },
  { to: '/qibla', labelKey: 'nav.qibla', Icon: Compass, matchPrefix: '/qibla' },
  { to: '/duas', labelKey: 'nav.duas', Icon: HeartHandshake, matchPrefix: '/duas' },
] as const;

const SIDEBAR_NAV: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.home', Icon: Home },
  { to: '/quran', labelKey: 'nav.quran', Icon: BookOpen, matchPrefix: '/quran' },
  { to: '/qibla', labelKey: 'nav.qibla', Icon: Compass, matchPrefix: '/qibla' },
  { to: '/duas', labelKey: 'nav.duas', Icon: HeartHandshake, matchPrefix: '/duas' },
  { to: '/tasbih', labelKey: 'nav.tasbih', Icon: Radio, matchPrefix: '/tasbih' },
  { to: '/calendar', labelKey: 'nav.calendar', Icon: CalendarDays, matchPrefix: '/calendar' },
  { to: '/names', labelKey: 'nav.names', Icon: Sparkles, matchPrefix: '/names' },
  { to: '/ramadan', labelKey: 'nav.ramadan', Icon: Moon, matchPrefix: '/ramadan' },
  { to: '/places', labelKey: 'nav.places', Icon: MapPin, matchPrefix: '/places' },
  { to: '/settings', labelKey: 'nav.settings', Icon: Settings, matchPrefix: '/settings' },
] as const;

const MORE_SHEET_NAV: readonly NavItem[] = [
  { to: '/settings/prayer', labelKey: 'nav.prayerSettings', Icon: SlidersHorizontal },
  { to: '/tasbih', labelKey: 'nav.tasbih', Icon: Radio },
  { to: '/calendar', labelKey: 'nav.calendar', Icon: CalendarDays },
  { to: '/names', labelKey: 'nav.names', Icon: Sparkles },
  { to: '/ramadan', labelKey: 'nav.ramadan', Icon: Moon },
  { to: '/places', labelKey: 'nav.places', Icon: MapPin },
  { to: '/settings', labelKey: 'nav.settings', Icon: Settings },
  { to: '/design', labelKey: 'nav.design', Icon: Palette },
] as const;

function isRouteActive(pathname: string, item: NavItem): boolean {
  if (item.to === '/') return pathname === '/';
  if (item.to === '/settings' && pathname === '/settings/prayer') return false;
  if (item.matchPrefix) return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
  return pathname === item.to;
}

/** Sync persisted theme, high-contrast mode, Arabic font scale, and language onto `<html>`. */
export function useThemeSync(): void {
  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const arabicFontScale = useAppStore((s) => s.preferences.arabicFontScale);
  const language = useAppStore((s) => s.preferences.language);
  const applyThemeToDom = useAppStore((s) => s.applyThemeToDom);

  useEffect(() => {
    applyThemeToDom();
  }, [theme, highContrast, arabicFontScale, language, applyThemeToDom]);

  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyThemeToDom();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [theme, applyThemeToDom]);
}

export interface AppShellProps {
  children: ReactNode;
  /** Optional persistent slot docked above the mobile bottom nav / at the bottom of desktop pane. */
  bottomSlot?: ReactNode;
}

export function AppShell({ children, bottomSlot }: AppShellProps) {
  useThemeSync();
  const { pathname } = useLocation();
  const { language, setLanguage, t } = useI18n();
  const theme = useAppStore((s) => s.preferences.theme);
  const highContrast = useAppStore((s) => s.preferences.highContrast);
  const onboardingCompleted = useAppStore((s) => s.preferences.onboardingCompleted);
  const setTheme = useAppStore((s) => s.setTheme);
  const setHighContrast = useAppStore((s) => s.setHighContrast);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const firedNotificationKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  // Idempotent 30s web notification check while permission is granted
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const runCheck = () => {
      if (Notification.permission !== 'granted') return;
      const state = useAppStore.getState();
      const loc = state.getActiveLocation();
      const cfg = state.getActivePrayerConfig();
      if (!loc || !cfg) return;
      checkAndFireWebNotification(
        {
          id: loc.id,
          label: loc.label,
          latitude: loc.latitude,
          longitude: loc.longitude,
          timezoneIana: loc.timezoneIana,
        },
        cfg,
        new Date(),
        firedNotificationKeysRef.current,
      );
    };

    runCheck();
    const intervalId = window.setInterval(runCheck, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const cycleDisplayMode = () => {
    if (!highContrast && theme !== 'dark') {
      setTheme('dark');
      setHighContrast(false);
    } else if (!highContrast && theme === 'dark') {
      setHighContrast(true);
    } else {
      setHighContrast(false);
      setTheme('light');
    }
  };

  const DisplayIcon = highContrast ? Contrast : theme === 'dark' ? Moon : Sun;
  const displayLabel = highContrast
    ? t('theme.highContrast')
    : theme === 'dark'
      ? t('theme.dark')
      : t('theme.light');

  const activeNavLabel = (() => {
    if (pathname === '/settings/prayer') return t('nav.prayerSettings');
    if (pathname === '/design') return t('nav.design');
    const found = SIDEBAR_NAV.find((item) => isRouteActive(pathname, item));
    return found ? t(found.labelKey) : t('app.name');
  })();

  const isMoreRouteActive = MORE_SHEET_NAV.some((item) => item.to !== '/' && pathname.startsWith(item.to));

  return (
    <div className="flex min-h-screen bg-bg text-text">
      {/* Tablet icon rail (md..lg) & Desktop collapsible sidebar (lg+) */}
      <aside
        aria-label={t('app.name')}
        className={cn(
          'hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen md:shrink-0',
          'border-r border-border bg-surface-low transition-[width] duration-200',
          sidebarCollapsed ? 'md:w-[72px]' : 'md:w-[72px] lg:w-[244px]',
        )}
      >
        <div className="flex h-[var(--mp-header-height)] items-center justify-between gap-2 border-b border-border px-3">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1 hover:bg-surface-container"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent font-mono text-sm font-bold text-on-accent"
              aria-hidden="true"
            >
              MP
            </span>
            <span
              className={cn(
                'truncate text-sm font-bold tracking-tight text-text',
                sidebarCollapsed ? 'hidden' : 'hidden lg:inline',
              )}
            >
              {t('app.name')}
            </span>
          </Link>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
            className="hidden lg:inline-flex shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Primary">
          <ul className="space-y-1">
            {SIDEBAR_NAV.map((item) => {
              const active = isRouteActive(pathname, item);
              const Icon = item.Icon;
              const label = t(item.labelKey);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    title={label}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-10 items-center gap-3 rounded-md px-2.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-accent text-on-accent'
                        : 'text-text-muted hover:bg-surface-container hover:text-text',
                      sidebarCollapsed && 'justify-center px-0',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className={cn('truncate', sidebarCollapsed ? 'hidden' : 'hidden lg:inline')}>
                      {label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border p-2">
          <Link
            to="/design"
            title={t('nav.design')}
            aria-current={pathname === '/design' ? 'page' : undefined}
            className={cn(
              'flex h-9 items-center gap-3 rounded-md px-2.5 text-xs font-medium transition-colors',
              pathname === '/design'
                ? 'bg-surface-container text-text'
                : 'text-text-muted hover:bg-surface-container hover:text-text',
              sidebarCollapsed && 'justify-center px-0',
            )}
          >
            <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={cn('truncate', sidebarCollapsed ? 'hidden' : 'hidden lg:inline')}>
              {t('nav.design')}
            </span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Frosted Top Bar */}
        <header className="mp-frosted flex items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent font-mono text-xs font-bold text-on-accent md:hidden"
              aria-label={t('app.name')}
            >
              MP
            </Link>
            <span className="truncate text-sm md:text-base font-bold text-text">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* ID / EN Switcher */}
            <div
              role="group"
              aria-label={t('lang.toggleLabel')}
              className="inline-flex rounded-pill border border-border bg-surface-low p-0.5"
            >
              <button
                type="button"
                onClick={() => setLanguage('id')}
                aria-pressed={language === 'id'}
                className={cn(
                  'rounded-pill px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                  language === 'id' ? 'bg-accent text-on-accent' : 'text-text-muted hover:text-text',
                )}
              >
                {t('lang.id')}
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={cn(
                  'rounded-pill px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                  language === 'en' ? 'bg-accent text-on-accent' : 'text-text-muted hover:text-text',
                )}
              >
                {t('lang.en')}
              </button>
            </div>

            {/* Light / Dark / High-Contrast quick toggle */}
            <Button
              variant="secondary"
              size="sm"
              onClick={cycleDisplayMode}
              aria-label={`${t('theme.toggleLabel')}: ${displayLabel}`}
              leftIcon={<DisplayIcon className="h-3.5 w-3.5" aria-hidden="true" />}
              touchTarget={false}
              className="h-8 px-2.5 text-xs"
            >
              <span className="hidden sm:inline">{displayLabel}</span>
            </Button>
          </div>
        </header>

        {/* Non-blocking first-run onboarding pill on Home */}
        {pathname === '/' && !onboardingCompleted && (
          <div className="border-b border-border bg-surface-low px-4 py-2 md:px-6">
            <div className="mx-auto flex max-w-[var(--mp-container-max)] flex-wrap items-center justify-between gap-2 text-xs md:text-sm">
              <span className="text-text-muted">{t('nav.setupBanner')}</span>
              <Link
                to="/onboarding"
                className="font-semibold text-accent underline-offset-2 hover:underline"
              >
                {t('nav.setupAction')}
              </Link>
            </div>
          </div>
        )}

        {/* Active route view */}
        <main className={cn('mx-auto w-full max-w-[var(--mp-container-max)] flex-1 px-4 py-5 md:px-6 md:py-6', bottomSlot ? 'pb-36 md:pb-24' : 'pb-24 md:pb-8')}>
          {children}
        </main>

        {/* Persistent optional bottom slot (e.g. AudioMiniPlayer) */}
        {bottomSlot && (
          <div className="fixed bottom-16 left-0 right-0 z-30 md:sticky md:bottom-0 md:left-auto md:right-auto">
            {bottomSlot}
          </div>
        )}

        {/* Mobile Bottom 5-Tab Bar (<768px) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-stretch justify-around border-t border-border bg-surface px-1 md:hidden"
        >
          {PRIMARY_MOBILE_NAV.map((item) => {
            const active = isRouteActive(pathname, item);
            const Icon = item.Icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                  active ? 'text-accent' : 'text-text-muted hover:text-text',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{t(item.labelKey)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={cn(
              'flex min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer',
              isMoreRouteActive ? 'text-accent' : 'text-text-muted hover:text-text',
            )}
          >
            <Grid2X2 className="h-5 w-5" aria-hidden="true" />
            <span>{t('nav.more')}</span>
          </button>
        </nav>

        {/* Mobile "More" Tools Sheet */}
        <Modal
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          title={t('nav.moreTitle')}
          description={t('nav.moreSubtitle')}
          closeLabel={t('common.close')}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {MORE_SHEET_NAV.map((item) => {
              const Icon = item.Icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    'flex min-h-[56px] items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors',
                    active
                      ? 'border-accent bg-surface-container text-accent'
                      : 'border-border bg-surface-low text-text hover:bg-surface-container',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </div>
        </Modal>
      </div>
    </div>
  );
}
