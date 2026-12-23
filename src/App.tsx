import { Bus, ChevronDown, ChevronUp, MessageSquare, Moon, Navigation, RefreshCw, Sun } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BusDetailCard } from './components/BusDetailCard';
import { FleetListPanel } from './components/FleetListPanel';
import { FleetMap } from './components/FleetMap';
import { NearMePanel } from './components/NearMePanel';
import { SightingsBoardPanel } from './components/SightingsBoardPanel';
import { getTranslations } from './i18n';
import type {
  CampusInfo,
  DrawerTab,
  FleetDiagnostics,
  FleetLiveResponse,
  FleetVehicle,
  Language,
  SightingItem,
  SightingTag,
  StatusFilter,
  UserLocation,
} from './types';
import { DEFAULT_CAMPUS } from './utils/geo';

const POLL_INTERVAL_MS = 12_000;
const STORAGE_THEME_KEY = 'buft-tracker-theme';
const STORAGE_LANG_KEY = 'buft-tracker-lang';
const STORAGE_SIGHTINGS_KEY = 'buft-tracker-sightings-v1';

function loadLocalSightings(): SightingItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_SIGHTINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SightingItem[]) : [];
  } catch {
    return [];
  }
}

function saveLocalSightings(items: SightingItem[]): void {
  try {
    const trimmed = items.filter((i) => i.source === 'community').slice(0, 40);
    localStorage.setItem(STORAGE_SIGHTINGS_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeSightings(serverItems: SightingItem[], localItems: SightingItem[]): SightingItem[] {
  const byId = new Map<string, SightingItem>();
  for (const item of [...localItems, ...serverItems]) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values()).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [campus, setCampus] = useState<CampusInfo>(DEFAULT_CAMPUS);
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [diagnostics, setDiagnostics] = useState<FleetDiagnostics | null>(null);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [hasSyncedOnce, setHasSyncedOnce] = useState(false);

  const [activeTab, setActiveTab] = useState<DrawerTab>('fleet');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [sightings, setSightings] = useState<SightingItem[]>(() => loadLocalSightings());
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState<{
    type: 'campus' | 'fit' | 'user' | 'bus';
    busId?: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const t = useMemo(() => getTranslations(lang), [lang]);
  const isMountedRef = useRef(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const fetchFleet = useCallback(async (force = false, attempt = 0): Promise<void> => {
    if (force) {
      setIsRefreshing(true);
    }
    try {
      const endpoint = force ? '/api/fleet/live?refresh=1' : '/api/fleet/live';
      const res = await fetch(endpoint, { cache: 'no-store' });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      if (!contentType.includes('application/json')) {
        throw new Error('NON_JSON');
      }
      const data = (await res.json()) as FleetLiveResponse;
      if (!isMountedRef.current) return;

      setVehicles(Array.isArray(data.vehicles) ? data.vehicles : []);
      setDiagnostics(data.diagnostics ?? null);
      setSyncedAt(data.syncedAt ?? new Date().toISOString());
      if (data.campus) setCampus(data.campus);
      setFetchError(null);
      setHasSyncedOnce(true);
    } catch (err) {
      if (!isMountedRef.current) return;
      if (attempt < 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        if (isMountedRef.current) {
          await fetchFleet(force, attempt + 1);
        }
        return;
      }
      const code = err instanceof Error ? err.message : '';
      if (code === 'NON_JSON') {
        setFetchError(`${t.networkError} (API route returned HTML instead of JSON)`);
      } else if (code.startsWith('HTTP ')) {
        setFetchError(`${t.networkError} (${code})`);
      } else {
        setFetchError(t.networkError);
      }
      setHasSyncedOnce(true);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [t.networkError]);

  const fetchSightings = useCallback(async () => {
    try {
      const res = await fetch('/api/sightings', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; items?: SightingItem[] };
      if (!isMountedRef.current || !Array.isArray(data.items)) return;
      setSightings((prev) => mergeSightings(data.items ?? [], prev));
    } catch {
      // Local storage sightings continue working offline
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void fetchFleet(false);
    void fetchSightings();

    const timer = setInterval(() => {
      void fetchFleet(false);
    }, POLL_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      clearInterval(timer);
    };
  }, [fetchFleet, fetchSightings]);

  const handleSelectBus = useCallback((busId: string) => {
    setSelectedBusId(busId);
    setMobileSheetOpen(false);
    setFocusTrigger({ type: 'bus', busId, nonce: Date.now() });
  }, []);

  const handleRequestLocate = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError(t.gpsErrorUnavailable);
      return;
    }
    setIsLocating(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          updatedAt: Date.now(),
        });
        setIsLocating(false);
        setFocusTrigger({ type: 'user', nonce: Date.now() });
      },
      (err) => {
        setIsLocating(false);
        setGpsError(err.code === err.PERMISSION_DENIED ? t.gpsErrorDenied : t.gpsErrorUnavailable);
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
    );
  }, [t.gpsErrorDenied, t.gpsErrorUnavailable]);

  const handlePostSighting = useCallback(
    async (payload: {
      busId: string;
      busLabel: string;
      spot: string;
      note: string;
      author: string;
      tag: SightingTag;
    }): Promise<boolean> => {
      const localFallback: SightingItem = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        busId: payload.busId,
        busLabel: payload.busLabel,
        spot: payload.spot,
        note: payload.note,
        tag: payload.tag,
        author: payload.author || 'Student',
        createdAt: new Date().toISOString(),
        source: 'community',
      };

      try {
        const res = await fetch('/api/sightings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as { item?: SightingItem };
          const saved = data.item ?? localFallback;
          setSightings((prev) => {
            const next = mergeSightings([saved], prev);
            saveLocalSightings(next);
            return next;
          });
          return true;
        }
      } catch {
        // Fall through to local persistence so student updates never fail silently
      }

      setSightings((prev) => {
        const next = mergeSightings([localFallback], prev);
        saveLocalSightings(next);
        return next;
      });
      return true;
    },
    []
  );

  const onlineVehicles = useMemo(
    () => vehicles.filter((v) => v.status !== 'offline'),
    [vehicles]
  );

  useEffect(() => {
    if (selectedBusId && !onlineVehicles.some((v) => v.id === selectedBusId)) {
      setSelectedBusId(null);
    }
  }, [onlineVehicles, selectedBusId]);

  const selectedVehicle = useMemo(
    () => onlineVehicles.find((v) => v.id === selectedBusId) ?? null,
    [onlineVehicles, selectedBusId]
  );

  const tabs: Array<{ id: DrawerTab; label: string; icon: typeof Bus }> = [
    { id: 'fleet', label: t.tabFleet, icon: Bus },
    { id: 'near', label: t.tabNear, icon: Navigation },
    { id: 'board', label: t.tabBoard, icon: MessageSquare },
  ];

  const renderDrawerBody = () => {
    if (activeTab === 'near') {
      return (
        <NearMePanel
          vehicles={onlineVehicles}
          userLocation={userLocation}
          gpsError={gpsError}
          isLocating={isLocating}
          onRequestLocate={handleRequestLocate}
          onSelectBus={handleSelectBus}
          t={t}
        />
      );
    }
    if (activeTab === 'board') {
      return (
        <SightingsBoardPanel
          vehicles={onlineVehicles}
          items={sightings}
          onSubmit={handlePostSighting}
          t={t}
        />
      );
    }
    return (
      <FleetListPanel
        vehicles={onlineVehicles}
        diagnostics={diagnostics}
        syncedAt={syncedAt}
        campus={campus}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        selectedBusId={selectedBusId}
        onSelectBus={handleSelectBus}
        isLoading={isLoading}
        error={fetchError}
        onRetry={() => void fetchFleet(true)}
        t={t}
      />
    );
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Compact Top Bar (<= 56px) */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setFocusTrigger({ type: 'fit', nonce: Date.now() });
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          {t.appName}
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'en' ? 'bn' : 'en'))}
            aria-label="Toggle language"
            className="min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            title={isDark ? t.lightMode : t.darkMode}
            aria-label={isDark ? t.lightMode : t.darkMode}
            className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => void fetchFleet(true)}
            disabled={isRefreshing}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isRefreshing ? t.syncing : t.refreshNow}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-[390px] xl:w-[410px] shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-2 dark:border-slate-800">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      active
                        ? 'bg-white text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1">{renderDrawerBody()}</div>
        </aside>

        {/* Map Canvas */}
        <main className="relative min-w-0 flex-1">
          <FleetMap
            campus={campus}
            vehicles={onlineVehicles}
            selectedBusId={selectedBusId}
            onSelectBus={handleSelectBus}
            userLocation={userLocation}
            onRequestLocate={handleRequestLocate}
            isLocating={isLocating}
            isDark={isDark}
            lang={lang}
            t={t}
            hasSyncedOnce={hasSyncedOnce}
            focusTrigger={focusTrigger}
          />

          {/* Selected Bus Detail Card (desktop floating card) */}
          {selectedVehicle && (
            <div className="hidden lg:block absolute bottom-4 right-4 z-[450] w-[390px]">
              <BusDetailCard
                vehicle={selectedVehicle}
                campus={campus}
                t={t}
                onClose={() => setSelectedBusId(null)}
                onFocusOnMap={() =>
                  setFocusTrigger({ type: 'bus', busId: selectedVehicle.id, nonce: Date.now() })
                }
              />
            </div>
          )}

          {/* Selected Bus Detail Bottom Sheet (mobile) */}
          {selectedVehicle && !mobileSheetOpen && (
            <div className="lg:hidden absolute bottom-0 left-0 right-0 z-[450]">
              <BusDetailCard
                vehicle={selectedVehicle}
                campus={campus}
                t={t}
                onClose={() => setSelectedBusId(null)}
                onFocusOnMap={() =>
                  setFocusTrigger({ type: 'bus', busId: selectedVehicle.id, nonce: Date.now() })
                }
              />
            </div>
          )}

          {/* Mobile Expandable Drawer Overlay */}
          {mobileSheetOpen && (
            <div className="lg:hidden absolute inset-x-0 bottom-0 top-10 z-[440] flex flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300"
              >
                <span>
                  {tabs.find((tab) => tab.id === activeTab)?.label} · {onlineVehicles.length}
                </span>
                <ChevronDown className="h-4 w-4" />
              </button>
              <div className="min-h-0 flex-1">{renderDrawerBody()}</div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (56px, combined with 56px top bar stays under 15% of mobile viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden z-30 grid h-14 shrink-0 grid-cols-3 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = mobileSheetOpen && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (mobileSheetOpen && activeTab === tab.id) {
                  setMobileSheetOpen(false);
                } else {
                  setActiveTab(tab.id);
                  setMobileSheetOpen(true);
                }
              }}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <div className="flex items-center gap-1">
                <Icon className="h-4 w-4" />
                {active && <ChevronUp className="h-3 w-3 rotate-180" />}
              </div>
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
