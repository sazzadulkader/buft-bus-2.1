import {
  AlertCircle,
  Clock,
  Compass,
  ExternalLink,
  Gauge,
  LocateFixed,
  MapPin,
  Phone,
  Route,
  X,
} from 'lucide-react';
import { getStatusLabel, type Translations } from '../i18n';
import type { CampusInfo, FleetVehicle } from '../types';
import {
  compassDirection,
  estimateEtaMinutes,
  formatDistance,
  haversineKm,
  isSafeQuickviewUrl,
  parseBusDisplayInfo,
  sanitizeTelHref,
} from '../utils/geo';
import { TopDownBusSvg } from './FleetMap';

interface BusDetailCardProps {
  vehicle: FleetVehicle;
  campus: CampusInfo;
  t: Translations;
  onClose: () => void;
  onFocusOnMap: () => void;
}

export function BusDetailCard({ vehicle, campus, t, onClose, onFocusOnMap }: BusDetailCardProps) {
  const statusText = getStatusLabel(vehicle.status, t);
  const statusDot = vehicle.status === 'active' ? 'bg-green-600' : 'bg-slate-500';
  const statusTextColor =
    vehicle.status === 'active'
      ? 'text-green-700 dark:text-green-400'
      : 'text-slate-600 dark:text-slate-400';

  const hasCoords = vehicle.hasFix && vehicle.lat !== null && vehicle.lng !== null;
  const distKm = hasCoords ? haversineKm(vehicle.lat!, vehicle.lng!, campus.lat, campus.lng) : null;
  const etaMin = distKm !== null ? estimateEtaMinutes(distKm, vehicle.speed) : null;
  const telHref = sanitizeTelHref(vehicle.driverMobile);
  const safeQuickview = isSafeQuickviewUrl(vehicle.quickviewUrl);

  const info = parseBusDisplayInfo(vehicle.vehicleName, vehicle.index);

  return (
    <div
      role="dialog"
      aria-label={vehicle.vehicleName}
      className="w-full max-w-md rounded-t-2xl lg:rounded-2xl border border-slate-200 bg-white/98 p-4 shadow-2xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/98"
    >
      {/* Mobile grab affordance */}
      <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 lg:hidden" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex shrink-0 flex-col items-center justify-center">
            <TopDownBusSvg status={vehicle.status} isHired={info.isHired} width={28} horizontal />
            <span
              className="mt-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums"
              style={{
                backgroundColor:
                  vehicle.status === 'inactive'
                    ? '#475569'
                    : info.isHired
                    ? '#b91c1c'
                    : '#14532d',
                color:
                  vehicle.status === 'inactive'
                    ? '#f1f5f9'
                    : info.isHired
                    ? '#ffffff'
                    : '#dcfce7',
              }}
            >
              {info.isHired ? info.mapLabel : `Bus ${info.busNumber}`}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${statusTextColor}`}>
                <span className={`h-2 w-2 rounded-full ${statusDot}`} />
                {statusText}
              </span>
              {info.isHired && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    {info.hireTag} / Hired Bus
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{vehicle.vehicleType}</span>
            </div>
            <h2 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-slate-100">
              {vehicle.vehicleName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasCoords && (
            <button
              type="button"
              onClick={onFocusOnMap}
              title={t.centerOnBus}
              aria-label={t.centerOnBus}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title={t.close}
            aria-label={t.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Telemetry grid */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Gauge className="h-3.5 w-3.5" />
            <span>{vehicle.speed !== null ? t.speedUnit : 'Speed'}</span>
          </div>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {vehicle.speed !== null ? `${vehicle.speed}` : '—'}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Route className="h-3.5 w-3.5" />
            <span>{t.toCampus}</span>
          </div>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {distKm !== null ? formatDistance(distKm) : '—'}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            <span>{t.etaCampus}</span>
          </div>
          <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {etaMin !== null ? `~${etaMin}m` : '—'}
          </p>
        </div>
      </div>

      {/* Address & timing details */}
      <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="leading-relaxed">
            {vehicle.location || t.noLocationReported}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Compass className="h-3.5 w-3.5" />
            {vehicle.angle}° {compassDirection(vehicle.angle)}
          </span>
          {hasCoords && (
            <a
              href={`https://www.google.com/maps?q=${vehicle.lat},${vehicle.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono tabular-nums text-teal-700 hover:underline dark:text-teal-400"
            >
              {vehicle.lat!.toFixed(5)}, {vehicle.lng!.toFixed(5)}
            </a>
          )}
          {vehicle.dataInsertedTime && (
            <span className="font-mono tabular-nums">
              {t.lastUpdated}: {vehicle.dataInsertedTime}
            </span>
          )}
          {vehicle.since && (
            <span>
              {t.sinceLabel}: {vehicle.since}
            </span>
          )}
        </div>

        {/* Driver info */}
        {(vehicle.driverName || vehicle.driverMobile) && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="truncate text-slate-700 dark:text-slate-200">
              {t.driver}: <strong className="font-semibold">{vehicle.driverName || '—'}</strong>
            </span>
            {vehicle.driverMobile && (
              <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {vehicle.driverMobile}
              </span>
            )}
          </div>
        )}

        {/* Diagnostic note if offline or upstream issue */}
        {!vehicle.diagnostic.ok && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0 leading-relaxed">
              <span className="font-semibold">{t.diagnosticNote}: </span>
              <span>{vehicle.diagnostic.error || vehicle.diagnostic.stage}</span>
              <span className="ml-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                ({vehicle.diagnostic.latencyMs}ms{vehicle.diagnostic.httpStatus ? ` · HTTP ${vehicle.diagnostic.httpStatus}` : ''})
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {telHref ? (
          <a
            href={telHref}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white transition hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap"
          >
            <Phone className="h-3.5 w-3.5" />
            {t.callDriver}
          </a>
        ) : (
          <span className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500 whitespace-nowrap">
            <Phone className="h-3.5 w-3.5" />
            {t.noDriverPhone}
          </span>
        )}

        {safeQuickview && (
          <a
            href={vehicle.quickviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {t.openQuickview}
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        )}
      </div>
    </div>
  );
}
