import { AlertTriangle, ChevronRight, Search, X } from 'lucide-react';
import { getStatusLabel, type Translations } from '../i18n';
import type { CampusInfo, FleetDiagnostics, FleetVehicle, StatusFilter } from '../types';
import { formatClockTime, formatDistance, haversineKm, parseBusDisplayInfo } from '../utils/geo';

interface FleetListPanelProps {
  vehicles: FleetVehicle[];
  diagnostics: FleetDiagnostics | null;
  syncedAt: string | null;
  campus: CampusInfo;
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  selectedBusId: string | null;
  onSelectBus: (busId: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  t: Translations;
}

export function FleetListPanel({
  vehicles,
  diagnostics,
  syncedAt,
  campus,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  selectedBusId,
  onSelectBus,
  isLoading,
  error,
  onRetry,
  t,
}: FleetListPanelProps) {
  const visibleVehicles = vehicles.filter((v) => v.status !== 'offline');
  const q = search.trim().toLowerCase();
  const filtered = visibleVehicles.filter((v) => {
    if (statusFilter !== 'all' && statusFilter !== 'offline' && v.status !== statusFilter) return false;
    if (!q) return true;
    return (
      v.vehicleName.toLowerCase().includes(q) ||
      v.location.toLowerCase().includes(q) ||
      v.driverName.toLowerCase().includes(q) ||
      String(v.index).includes(q) ||
      v.linkId.toLowerCase().includes(q)
    );
  });

  // Sort: Running first, then Stopped; within status keep bus index order
  const rank: Record<FleetVehicle['status'], number> = { active: 0, inactive: 1, offline: 2 };
  const sorted = [...filtered].sort((a, b) => rank[a.status] - rank[b.status] || a.index - b.index);

  const runningCount = diagnostics?.running ?? visibleVehicles.filter((v) => v.status === 'active').length;
  const stoppedCount = diagnostics?.stopped ?? visibleVehicles.filter((v) => v.status === 'inactive').length;

  const filterButtons: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'all', label: t.filterAll, count: visibleVehicles.length },
    { key: 'active', label: t.filterRunning, count: runningCount },
    { key: 'inactive', label: t.filterStopped, count: stoppedCount },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Unboxed summary row */}
      <div className="px-4 pt-3 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-green-700 dark:text-green-400 font-semibold">
              {runningCount} {t.statusRunning}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-600 dark:text-slate-400 font-semibold">
              {stoppedCount} {t.statusStopped}
            </span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {t.syncedLabel} {formatClockTime(syncedAt)}
          </span>
        </div>

        {/* Search input */}
        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Status segmented filter buttons */}
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          {filterButtons.map((btn) => {
            const active = statusFilter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => onStatusFilterChange(btn.key)}
                className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {btn.label}
                <span className="ml-1 font-mono text-[10px] tabular-nums opacity-70">{btn.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable fleet rows */}
      <div className="custom-scroll flex-1 overflow-y-auto">
        {error && (
          <div className="m-3 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
            <span className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="truncate">{error}</span>
            </span>
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 font-semibold underline hover:no-underline"
            >
              {t.retry}
            </button>
          </div>
        )}

        {isLoading && vehicles.length === 0 ? (
          <div className="space-y-1 p-3">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60"
              />
            ))}
            <p className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">{t.loadingFleet}</p>
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{t.noMatchingBuses}</p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onStatusFilterChange('all');
              }}
              className="mt-3 rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/50"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sorted.map((v) => {
              const isSelected = v.id === selectedBusId;
              const statusColor =
                v.status === 'active'
                  ? 'text-green-700 dark:text-green-400'
                  : 'text-slate-600 dark:text-slate-400';
              const distKm =
                v.hasFix && v.lat !== null && v.lng !== null
                  ? haversineKm(v.lat, v.lng, campus.lat, campus.lng)
                  : null;

              const info = parseBusDisplayInfo(v.vehicleName, v.index);

              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => onSelectBus(v.id)}
                    className={`flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                      isSelected
                        ? 'bg-teal-50/90 dark:bg-teal-950/40'
                        : info.isHired
                        ? 'bg-rose-50/40 hover:bg-rose-50/75 dark:bg-rose-950/15 dark:hover:bg-rose-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Prominent Bus Number / Hired Bus Badge */}
                    <div
                      className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border font-mono text-xs font-bold leading-none tabular-nums shadow-sm"
                      style={
                        v.status === 'inactive'
                          ? {
                              backgroundColor: '#64748b',
                              borderColor: info.isHired ? '#dc2626' : '#475569',
                              color: '#ffffff',
                            }
                          : info.isHired
                          ? {
                              backgroundColor: '#b91c1c',
                              borderColor: '#4ade80',
                              color: '#ffffff',
                            }
                          : { backgroundColor: '#16a34a', borderColor: '#14532d', color: '#ffffff' }
                      }
                    >
                      <span>{info.isHired ? info.busNumber.slice(-2) : info.busNumber}</span>
                      {info.isHired && (
                        <span className="mt-0.5 text-[8px] font-bold tracking-tight opacity-95">
                          {info.hireTag}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {v.vehicleName}
                        </span>
                        <span className={`shrink-0 text-xs font-semibold ${statusColor}`}>
                          {getStatusLabel(v.status, t)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          {info.isHired && (
                            <span className="mr-1.5 font-semibold text-red-700 dark:text-red-400">
                              {info.hireTag} ·
                            </span>
                          )}
                          {v.location
                            ? v.location
                            : v.diagnostic.ok
                            ? t.noLocationReported
                            : `${v.diagnostic.error || v.diagnostic.stage}`}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums">
                          {v.speed !== null ? `${v.speed} km/h` : ''}
                          {v.speed !== null && distKm !== null ? ' · ' : ''}
                          {distKm !== null ? formatDistance(distKm) : ''}
                        </span>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
