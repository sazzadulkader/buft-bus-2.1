import { AlertCircle, ChevronRight, Crosshair, Footprints, Navigation } from 'lucide-react';
import { useMemo } from 'react';
import { getStatusLabel, type Translations } from '../i18n';
import type { FleetVehicle, UserLocation } from '../types';
import { estimateWalkMinutes, formatDistance, haversineKm } from '../utils/geo';

interface NearMePanelProps {
  vehicles: FleetVehicle[];
  userLocation: UserLocation | null;
  gpsError: string | null;
  isLocating: boolean;
  onRequestLocate: () => void;
  onSelectBus: (busId: string) => void;
  t: Translations;
}

export function NearMePanel({
  vehicles,
  userLocation,
  gpsError,
  isLocating,
  onRequestLocate,
  onSelectBus,
  t,
}: NearMePanelProps) {
  const nearby = useMemo(() => {
    if (!userLocation) return [];
    return vehicles
      .filter((v): v is FleetVehicle & { lat: number; lng: number } => v.hasFix && v.lat !== null && v.lng !== null)
      .map((v) => {
        const distKm = haversineKm(userLocation.lat, userLocation.lng, v.lat, v.lng);
        return {
          vehicle: v,
          distKm,
          walkMin: estimateWalkMinutes(distKm),
        };
      })
      .sort((a, b) => a.distKm - b.distKm);
  }, [vehicles, userLocation]);

  const closest = nearby[0] ?? null;

  return (
    <div className="custom-scroll flex h-full flex-col overflow-y-auto p-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t.nearMeTitle}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{t.nearMeDesc}</p>

        <button
          type="button"
          onClick={onRequestLocate}
          disabled={isLocating}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Crosshair className={`h-4 w-4 ${isLocating ? 'animate-spin' : ''}`} />
          {isLocating ? t.updatingGps : t.shareGps}
        </button>

        {gpsError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}

        {userLocation && (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-700 dark:text-blue-400">
              <Navigation className="h-3.5 w-3.5" />
              {t.gpsActive}
            </span>
            <span className="font-mono tabular-nums">
              {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)} (±{Math.round(userLocation.accuracy)}m)
            </span>
          </div>
        )}
      </div>

      {userLocation && (
        <div className="mt-5">
          {closest ? (
            <>
              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/70 dark:bg-teal-950/35">
                <div className="text-xs font-medium text-teal-800 dark:text-teal-300">{t.closestBus}</div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <h3 className="truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                    {closest.vehicle.vehicleName}
                  </h3>
                  <span className="font-mono text-base font-bold tabular-nums text-teal-800 dark:text-teal-300">
                    {formatDistance(closest.distKm)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>{getStatusLabel(closest.vehicle.status, t)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Footprints className="h-3.5 w-3.5" />
                    ~{closest.walkMin}m {t.walkEstimate}
                  </span>
                  {closest.vehicle.speed !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{closest.vehicle.speed} {t.speedUnit}</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBus(closest.vehicle.id)}
                  className="mt-3 flex min-h-[40px] w-full items-center justify-center rounded-xl bg-white text-xs font-semibold text-teal-800 border border-teal-200 transition hover:bg-teal-100/60 dark:bg-slate-900 dark:text-teal-300 dark:border-teal-800 dark:hover:bg-slate-800"
                >
                  {t.centerOnBus}
                </button>
              </div>

              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {nearby.slice(1, 10).map(({ vehicle, distKm, walkMin }) => (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => onSelectBus(vehicle.id)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2.5 text-left hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {vehicle.vehicleName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {getStatusLabel(vehicle.status, t)}
                        {vehicle.location ? ` · ${vehicle.location}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-right">
                      <div>
                        <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatDistance(distKm)}
                        </div>
                        <div className="font-mono text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
                          ~{walkMin}m
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              {t.noLiveBusesForNear}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
