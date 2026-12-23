import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { AlertTriangle, Crosshair, ExternalLink, Maximize2, School, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n';
import { getStatusLabel } from '../i18n';
import type { CampusInfo, FleetVehicle, Language, UserLocation } from '../types';
import { OFFICIAL_PORTAL_URL, formatDistance, haversineKm, parseBusDisplayInfo } from '../utils/geo';

interface FleetMapProps {
  campus: CampusInfo;
  vehicles: FleetVehicle[];
  selectedBusId: string | null;
  onSelectBus: (busId: string) => void;
  userLocation: UserLocation | null;
  onRequestLocate: () => void;
  isLocating: boolean;
  isDark: boolean;
  lang: Language;
  t: Translations;
  hasSyncedOnce: boolean;
  focusTrigger: { type: 'campus' | 'fit' | 'user' | 'bus'; busId?: string; nonce: number } | null;
}

type LiveVehicle = FleetVehicle & { lat: number; lng: number };

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function getTopDownPalette(status: FleetVehicle['status'], isHired: boolean) {
  // Stopped / inactive buses (both own BUFT and hired/BRTC) use metallic ash gray
  if (status === 'inactive' || status === 'offline') {
    return {
      edge: '#5b6472',
      mid: '#94a3b8',
      shine: '#cbd5e1',
      stroke: isHired ? '#9f1239' : '#334155',
      acBay: '#334155',
      acFan: '#1e293b',
      hatch: '#64748b',
      rearGlass: '#334155',
      frontGlass: '#475569',
      headlight: '#e2e8f0',
      beam: false,
      ring: '#64748b',
      badgeBg: '#475569',
      badgeText: '#f1f5f9',
    };
  }

  if (isHired) {
    // Active hired/BRTC bus: bold red coach with green running highlight ring
    return {
      edge: '#991b1b',
      mid: '#dc2626',
      shine: '#f87171',
      stroke: '#14532d',
      acBay: '#450a0a',
      acFan: '#1f2937',
      hatch: '#b91c1c',
      rearGlass: '#450a0a',
      frontGlass: '#fca5a5',
      headlight: '#fef08a',
      beam: true,
      ring: '#22c55e',
      badgeBg: '#14532d',
      badgeText: '#dcfce7',
    };
  }

  // Own BUFT fleet active/running: metallic Green
  return {
    edge: '#15803d',
    mid: '#22c55e',
    shine: '#86efac',
    stroke: '#14532d',
    acBay: '#1e293b',
    acFan: '#0f172a',
    hatch: '#16a34a',
    rearGlass: '#1e293b',
    frontGlass: '#334155',
    headlight: '#fef9c3',
    beam: true,
    ring: '#16a34a',
    badgeBg: '#052e16',
    badgeText: '#bbf7d0',
  };
}

export function TopDownBusSvg({
  status,
  isHired,
  angle = 0,
  width = 24,
  horizontal = false,
}: {
  status: FleetVehicle['status'];
  isHired: boolean;
  angle?: number;
  width?: number;
  horizontal?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const p = getTopDownPalette(status, isHired);
  const height = Math.round((width * 88) / 38);

  return (
    <svg
      width={horizontal ? height : width}
      height={horizontal ? width : height}
      viewBox={horizontal ? '0 0 88 38' : '0 0 38 88'}
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
      style={
        horizontal
          ? { filter: 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.25))' }
          : {
              transform: `rotate(${angle}deg)`,
              transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              filter: 'drop-shadow(0 3px 6px rgba(15, 23, 42, 0.42))',
            }
      }
    >
      <defs>
        <linearGradient id={`body-${uid}`} x1="7.5" y1="0" x2="30.5" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.edge} />
          <stop offset="18%" stopColor={p.mid} />
          <stop offset="48%" stopColor={p.shine} stopOpacity="0.92" />
          <stop offset="82%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.edge} />
        </linearGradient>
        <linearGradient id={`ac-${uid}`} x1="10.2" y1="24" x2="27.8" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.edge} />
          <stop offset="28%" stopColor={p.mid} />
          <stop offset="52%" stopColor={p.shine} stopOpacity="0.9" />
          <stop offset="76%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.edge} />
        </linearGradient>
        <linearGradient id={`visor-${uid}`} x1="19" y1="5.5" x2="19" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="45%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={`beam-l-${uid}`} x1="11" y1="7" x2="11" y2="-10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fef08a" stopOpacity="0.88" />
          <stop offset="1" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`beam-r-${uid}`} x1="27" y1="7" x2="27" y2="-10" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fef08a" stopOpacity="0.88" />
          <stop offset="1" stopColor="#fef08a" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g transform={horizontal ? 'rotate(90 44 19) translate(25 -25)' : undefined}>
        {/* Headlight cones when moving */}
        {p.beam && (
          <g opacity="0.44">
            <path d="M12 7L5 -10H16L14 7Z" fill={`url(#beam-l-${uid})`} />
            <path d="M26 7L24 -10H33L24 7Z" fill={`url(#beam-r-${uid})`} />
          </g>
        )}

        {/* Chunky dark forward-projecting wing mirrors */}
        <path
          d="M8.6 13.8L5.2 11.4C4.2 10.6 3.7 8.4 4.1 6.0C4.2 5.0 5.3 4.8 5.9 5.6L9.4 10.4Z"
          fill="#334155"
          stroke="#0f172a"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        <rect x="3.9" y="5.4" width="1.9" height="4.8" rx="0.8" fill="#1e293b" />

        <path
          d="M29.4 13.8L32.8 11.4C33.8 10.6 34.3 8.4 33.9 6.0C33.8 5.0 32.7 4.8 32.1 5.6L28.6 10.4Z"
          fill="#334155"
          stroke="#0f172a"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        <rect x="32.2" y="5.4" width="1.9" height="4.8" rx="0.8" fill="#1e293b" />

        {/* Modern straight-sided touring coach body shell */}
        <path
          d="M10.2 6.0C14.8 5.1 23.2 5.1 27.8 6.0C29.6 6.4 30.5 7.9 30.5 9.8V80.2C30.5 81.9 29.3 83.0 27.6 83.0H10.4C8.7 83.0 7.5 81.9 7.5 80.2V9.8C7.5 7.9 8.4 6.4 10.2 6.0Z"
          fill={`url(#body-${uid})`}
          stroke={p.stroke}
          strokeWidth="0.9"
        />

        {/* Wide dark smoked panoramic front windshield visor cap */}
        <path
          d="M10.2 6.0C14.8 5.1 23.2 5.1 27.8 6.0C29.6 6.4 30.5 7.9 30.5 9.8V15.4H7.5V9.8C7.5 7.9 8.4 6.4 10.2 6.0Z"
          fill={`url(#visor-${uid})`}
        />
        {/* Curved front windshield glass reflection sheen */}
        <path
          d="M9.6 11.2C10.8 8.0 13.8 6.8 19.0 6.8C24.2 6.8 27.2 8.0 28.4 11.2C24.8 9.8 13.2 9.8 9.6 11.2Z"
          fill="#94a3b8"
          opacity="0.28"
        />
        {/* Thin front nose headlights */}
        <rect x="10.0" y="6.1" width="4.2" height="1.5" rx="0.75" fill={p.headlight} opacity="0.92" />
        <rect x="23.8" y="6.1" width="4.2" height="1.5" rx="0.75" fill={p.headlight} opacity="0.92" />
        {/* Crisp seam separating windshield cap from roof */}
        <line x1="7.8" y1="15.4" x2="30.2" y2="15.4" stroke="#0f172a" strokeOpacity="0.5" strokeWidth="0.6" />

        {/* Full-width dark rear glass / tailcap strip */}
        <path
          d="M7.5 79.4H30.5V80.2C30.5 81.9 29.3 83.0 27.6 83.0H10.4C8.7 83.0 7.5 81.9 7.5 80.2V79.4Z"
          fill="#263142"
        />
        <line x1="7.8" y1="79.4" x2="30.2" y2="79.4" stroke="#0f172a" strokeOpacity="0.45" strokeWidth="0.55" />

        {/* Subtle roof side bevel lines */}
        <line x1="8.7" y1="16.2" x2="8.7" y2="78.8" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.6" />
        <line x1="29.3" y1="16.2" x2="29.3" y2="78.8" stroke="#0f172a" strokeOpacity="0.22" strokeWidth="0.6" />

        {/* Front recessed emergency roof hatch */}
        <rect
          x="15.5"
          y="17.2"
          width="7.0"
          height="5.4"
          rx="0.9"
          fill={p.hatch}
          stroke={p.edge}
          strokeWidth="0.55"
          opacity="0.72"
        />

        {/* Rear recessed emergency roof hatch */}
        <rect
          x="15.5"
          y="58.6"
          width="7.0"
          height="5.8"
          rx="0.9"
          fill={p.hatch}
          stroke={p.edge}
          strokeWidth="0.55"
          opacity="0.72"
        />

        {/* Twin raised dark longitudinal fairing rails flanking the AC unit */}
        <rect x="9.0" y="22.4" width="1.35" height="29.0" rx="0.65" fill="#334155" stroke="#0f172a" strokeWidth="0.3" />
        <rect x="27.65" y="22.4" width="1.35" height="29.0" rx="0.65" fill="#334155" stroke="#0f172a" strokeWidth="0.3" />

        {/* Signature forward-positioned raised AC condenser pod */}
        <rect
          x="10.4"
          y="24.2"
          width="17.2"
          height="23.4"
          rx="2.3"
          fill={`url(#ac-${uid})`}
          stroke={p.edge}
          strokeWidth="0.75"
        />

        {/* Thin ribbed metallic vent louver strip in front of the 3 fans */}
        <rect x="11.8" y="25.8" width="14.4" height="1.8" rx="0.5" fill="#334155" opacity="0.88" />
        {[14.2, 16.6, 19.0, 21.4, 23.8].map((lx) => (
          <line
            key={lx}
            x1={lx}
            y1="25.9"
            x2={lx}
            y2="27.5"
            stroke="#cbd5e1"
            strokeOpacity="0.4"
            strokeWidth="0.35"
          />
        ))}

        {/* 3 transverse circular cooling fans across the front of the AC pod */}
        {[13.9, 19.0, 24.1].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={30.8} r="2.05" fill="#0f172a" stroke="#64748b" strokeWidth="0.45" />
            <circle cx={cx} cy={30.8} r="1.45" fill={p.acFan} />
            <path
              d={`M${cx} 29.2L${cx} 32.4M${cx - 1.6} 30.8L${cx + 1.6} 30.8`}
              stroke="#475569"
              strokeWidth="0.4"
            />
            <circle cx={cx} cy={30.8} r="0.55" fill="#94a3b8" />
          </g>
        ))}

        {/* Subtle recessed rear intake deck & central dark rectangular vent slot */}
        <rect
          x="12.2"
          y="34.2"
          width="13.6"
          height="11.6"
          rx="1.2"
          fill={p.edge}
          fillOpacity="0.16"
          stroke={p.edge}
          strokeOpacity="0.32"
          strokeWidth="0.45"
        />
        <rect
          x="16.7"
          y="35.3"
          width="4.6"
          height="9.2"
          rx="0.8"
          fill="#0f172a"
          stroke="#475569"
          strokeWidth="0.45"
        />
        {/* Crisp inner louver notch lines inside central slot */}
        <line x1="17.2" y1="37.4" x2="20.8" y2="37.4" stroke="#334155" strokeWidth="0.35" />
        <line x1="17.2" y1="42.4" x2="20.8" y2="42.4" stroke="#334155" strokeWidth="0.35" />

        {/* Hired/BRTC distinct double highlight stripe on the clean rear deck */}
        {isHired && status !== 'offline' && (
          <>
            <rect
              x="7.9"
              y="69.2"
              width="22.2"
              height="2.4"
              fill={status === 'active' ? '#ffffff' : '#dc2626'}
              opacity="0.92"
            />
            <rect
              x="7.9"
              y="72.2"
              width="22.2"
              height="1.4"
              fill={status === 'active' ? '#fef08a' : '#f1f5f9'}
              opacity="0.92"
            />
          </>
        )}
      </g>
    </svg>
  );
}

function BusMarkerItem({
  vehicle,
  isSelected,
  campus,
  t,
  onSelect,
}: {
  vehicle: LiveVehicle;
  isSelected: boolean;
  campus: CampusInfo;
  t: Translations;
  onSelect: (busId: string) => void;
}) {
  const info = parseBusDisplayInfo(vehicle.vehicleName, vehicle.index);
  const palette = getTopDownPalette(vehicle.status, info.isHired);
  const busWidth = isSelected ? 30 : 25;
  const distKm = haversineKm(vehicle.lat, vehicle.lng, campus.lat, campus.lng);
  const statusText = getStatusLabel(vehicle.status, t);

  const handleClick = useCallback(() => {
    onSelect(vehicle.id);
  }, [onSelect, vehicle.id]);

  return (
    <AdvancedMarker
      position={{ lat: vehicle.lat, lng: vehicle.lng }}
      onClick={handleClick}
      zIndex={isSelected ? 500 : info.isHired ? 180 : vehicle.status === 'active' ? 120 : 60}
      title={`${vehicle.vehicleName}${info.isHired ? ` (${info.hireTag})` : ''} — ${statusText} · ${
        vehicle.speed !== null ? `${vehicle.speed} ${t.speedUnit}` : '—'
      } · ${formatDistance(distKm)} · (${vehicle.lat.toFixed(5)}, ${vehicle.lng.toFixed(5)})`}
    >
      {/* Zero-size anchor box keeps the exact center of the bus pixel-aligned on {lat, lng} */}
      <div className="group relative h-0 w-0 cursor-pointer select-none">
        {/* Exact GPS center dot when selected */}
        {isSelected && (
          <span
            className="pointer-events-none absolute left-0 top-0 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{
              borderColor: vehicle.status === 'active' ? '#16a34a' : info.isHired ? '#dc2626' : '#64748b',
              backgroundColor:
                vehicle.status === 'active'
                  ? 'rgba(34,197,94,0.16)'
                  : info.isHired
                  ? 'rgba(220,38,38,0.12)'
                  : 'rgba(100,116,139,0.18)',
            }}
          />
        )}

        {/* Live ground pulse ring centered strictly on the vehicle's GPS point */}
        {vehicle.status === 'active' && (
          <span
            className="buft-live-ring pointer-events-none absolute left-0 top-0 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ borderColor: '#22c55e' }}
          />
        )}

        {/* Luxury top-down coach centered precisely at (0, 0) */}
        <div className="absolute left-0 top-0 z-10 -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 group-hover:scale-110">
          <TopDownBusSvg
            status={vehicle.status}
            isHired={info.isHired}
            angle={vehicle.angle}
            width={busWidth}
          />
        </div>

        {/* Highlighted label tag positioned below the rotated bus footprint */}
        <span
          className="pointer-events-none absolute left-0 z-30 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none shadow-md"
          style={{
            top: isSelected ? 34 : 28,
            backgroundColor:
              vehicle.status === 'inactive'
                ? isSelected
                  ? '#334155'
                  : 'rgba(71,85,105,0.92)'
                : info.isHired
                ? '#b91c1c'
                : '#14532d',
            color:
              vehicle.status === 'inactive'
                ? '#f1f5f9'
                : info.isHired
                ? '#ffffff'
                : '#dcfce7',
            border:
              vehicle.status === 'inactive'
                ? info.isHired
                  ? '1px solid #f87171'
                  : '1px solid #cbd5e1'
                : info.isHired
                ? '1px solid #fca5a5'
                : '1px solid #4ade80',
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: palette.ring }} />
          {info.mapLabel}
        </span>
      </div>
    </AdvancedMarker>
  );
}

function CampusMarker({ campus, lang }: { campus: CampusInfo; lang: Language }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  const campusTitle = lang === 'bn' ? campus.nameBn : campus.name;
  const campusAddr = lang === 'bn' ? campus.addressBn : campus.address;
  const shortTag = lang === 'bn' ? 'বিইউএফটি' : 'BUFT';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: campus.lat, lng: campus.lng }}
        zIndex={200}
        onClick={() => setOpen((prev) => !prev)}
        title={campusTitle}
      >
        <div className="relative h-0 w-0 cursor-pointer">
          <div className="absolute left-0 top-0 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl border-[2.5px] border-white bg-teal-700 shadow-lg shadow-teal-900/35">
            <School className="h-5 w-5 text-white" />
          </div>
          <span className="absolute left-0 top-6 -translate-x-1/2 whitespace-nowrap rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow">
            {shortTag}
          </span>
        </div>
      </AdvancedMarker>

      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)} maxWidth={240}>
          <div className="p-1 text-xs leading-relaxed text-slate-800">
            <div className="text-sm font-bold text-slate-900">{campusTitle}</div>
            <div className="mt-0.5 text-slate-600">{campusAddr}</div>
            <div className="mt-1 font-mono text-[10px] text-slate-500">
              {campus.lat.toFixed(4)}, {campus.lng.toFixed(4)}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function UserLocationOverlay({ userLocation }: { userLocation: UserLocation | null }) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  useEffect(() => {
    if (!map || !userLocation) {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
      return;
    }

    const clampedRadius = Math.min(Math.max(userLocation.accuracy || 25, 15), 500);
    const center = { lat: userLocation.lat, lng: userLocation.lng };

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center,
        radius: clampedRadius,
        strokeColor: '#2563eb',
        strokeOpacity: 0.75,
        strokeWeight: 1,
        fillColor: '#3b82f6',
        fillOpacity: 0.14,
      });
    } else {
      circleRef.current.setCenter(center);
      circleRef.current.setRadius(clampedRadius);
      circleRef.current.setMap(map);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, userLocation]);

  if (!userLocation) return null;

  return (
    <AdvancedMarker
      position={{ lat: userLocation.lat, lng: userLocation.lng }}
      zIndex={300}
      title="Your location"
    >
      <div className="relative h-0 w-0">
        <span className="buft-live-ring absolute left-0 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/30" />
        <span className="absolute left-0 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white bg-blue-600 shadow-md shadow-blue-700/45" />
      </div>
    </AdvancedMarker>
  );
}

function MapCameraController({
  campus,
  liveVehicles,
  userLocation,
  focusTrigger,
}: {
  campus: CampusInfo;
  liveVehicles: LiveVehicle[];
  userLocation: UserLocation | null;
  focusTrigger: FleetMapProps['focusTrigger'];
}) {
  const map = useMap();
  const hasAutoFittedRef = useRef(false);

  const fitBoundsToAll = useCallback(() => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: campus.lat, lng: campus.lng });
    for (const v of liveVehicles) {
      bounds.extend({ lat: v.lat, lng: v.lng });
    }
    if (userLocation) {
      bounds.extend({ lat: userLocation.lat, lng: userLocation.lng });
    }
    map.fitBounds(bounds, { top: 64, right: 64, bottom: 64, left: 64 });
    const currentZoom = map.getZoom();
    if (currentZoom !== undefined && currentZoom > 15) {
      map.setZoom(15);
    }
  }, [map, campus, liveVehicles, userLocation]);

  // Fit bounds once on first successful live GPS fix load
  useEffect(() => {
    if (!map || hasAutoFittedRef.current || liveVehicles.length === 0) return;
    hasAutoFittedRef.current = true;
    fitBoundsToAll();
  }, [map, liveVehicles, fitBoundsToAll]);

  // Handle explicit focus actions from toolbar / list / detail card
  const triggerNonce = focusTrigger?.nonce ?? null;
  const triggerType = focusTrigger?.type ?? null;
  const triggerBusId = focusTrigger?.busId ?? null;

  useEffect(() => {
    if (!map || triggerNonce === null || !triggerType) return;

    if (triggerType === 'campus') {
      map.panTo({ lat: campus.lat, lng: campus.lng });
      map.setZoom(15);
    } else if (triggerType === 'user' && userLocation) {
      map.panTo({ lat: userLocation.lat, lng: userLocation.lng });
      map.setZoom(15);
    } else if (triggerType === 'bus' && triggerBusId) {
      const bus = liveVehicles.find((v) => v.id === triggerBusId);
      if (bus) {
        map.panTo({ lat: bus.lat, lng: bus.lng });
        map.setZoom(15);
      }
    } else if (triggerType === 'fit') {
      fitBoundsToAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, triggerNonce, triggerType, triggerBusId]);

  return null;
}

function FleetMapInner({
  campus,
  vehicles,
  selectedBusId,
  onSelectBus,
  userLocation,
  onRequestLocate,
  isLocating,
  isDark,
  lang,
  t,
  hasSyncedOnce,
  focusTrigger,
}: FleetMapProps) {
  const status = useApiLoadingStatus();
  const map = useMap();

  const liveVehicles = useMemo(
    () =>
      vehicles.filter(
        (v): v is LiveVehicle =>
          v.status !== 'offline' && v.hasFix && v.lat !== null && v.lng !== null
      ),
    [vehicles]
  );

  const handleFitAll = useCallback(() => {
    if (!map) return;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: campus.lat, lng: campus.lng });
    for (const v of liveVehicles) {
      bounds.extend({ lat: v.lat, lng: v.lng });
    }
    if (userLocation) {
      bounds.extend({ lat: userLocation.lat, lng: userLocation.lng });
    }
    map.fitBounds(bounds, { top: 64, right: 64, bottom: 64, left: 64 });
  }, [map, campus, liveVehicles, userLocation]);

  const handleCenterCampus = useCallback(() => {
    if (!map) return;
    map.panTo({ lat: campus.lat, lng: campus.lng });
    map.setZoom(15);
  }, [map, campus]);

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-center dark:bg-slate-900">
        <div className="max-w-sm rounded-2xl border border-amber-300 bg-white p-5 shadow-sm dark:border-amber-800 dark:bg-slate-950">
          <AlertTriangle className="mx-auto h-6 w-6 text-amber-600 dark:text-amber-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Unable to load Google Maps
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Please verify your network connection and Google Maps API key configuration.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        defaultCenter={{ lat: campus.lat, lng: campus.lng }}
        defaultZoom={12}
        colorScheme={isDark ? ColorScheme.DARK : ColorScheme.LIGHT}
        gestureHandling="greedy"
        streetViewControl={false}
        fullscreenControl={false}
        mapTypeControl={false}
        zoomControl={true}
        style={{ width: '100%', height: '100%' }}
      >
        <CampusMarker campus={campus} lang={lang} />
        <UserLocationOverlay userLocation={userLocation} />

        {liveVehicles.map((vehicle) => (
          <BusMarkerItem
            key={vehicle.id}
            vehicle={vehicle}
            isSelected={vehicle.id === selectedBusId}
            campus={campus}
            t={t}
            onSelect={onSelectBus}
          />
        ))}

        <MapCameraController
          campus={campus}
          liveVehicles={liveVehicles}
          userLocation={userLocation}
          focusTrigger={focusTrigger}
        />
      </GoogleMap>

      {/* Minimal map action controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleFitAll}
          title={t.fitFleet}
          aria-label={t.fitFleet}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/95 text-slate-700 shadow-md backdrop-blur-sm transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700/80 dark:bg-slate-900/92 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleCenterCampus}
          title={t.centerCampus}
          aria-label={t.centerCampus}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/95 text-teal-700 shadow-md backdrop-blur-sm transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700/80 dark:bg-slate-900/92 dark:text-teal-400 dark:hover:bg-slate-800"
        >
          <School className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onRequestLocate}
          title={t.locateMe}
          aria-label={t.locateMe}
          disabled={isLocating}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-md backdrop-blur-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            userLocation
              ? 'border-blue-500/50 bg-blue-600 text-white hover:bg-blue-700'
              : 'border-slate-200/80 bg-white/95 text-slate-700 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-900/92 dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <Crosshair className={`h-4 w-4 ${isLocating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Compact legend (desktop/tablet) */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 hidden sm:flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white/92 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/88 dark:text-slate-200">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-4 rounded-sm bg-green-500 border border-green-800/60" />
          {t.statusRunning}
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-4 rounded-sm bg-slate-400 border border-slate-600/60" />
          {t.statusStopped}
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-4 rounded-sm bg-red-600 border border-red-900/60" />
          {lang === 'bn' ? 'ভাড়া / BRTC' : 'Hire / BRTC'}
        </span>
      </div>

      {/* Honest diagnostic overlay when no valid live GPS fix is currently available */}
      {hasSyncedOnce && liveVehicles.length === 0 && (
        <div className="absolute left-3 right-14 sm:right-auto sm:max-w-sm top-3 sm:top-14 z-20 rounded-xl border border-amber-300/70 bg-white/95 p-3.5 text-slate-800 shadow-lg backdrop-blur-md dark:border-amber-700/60 dark:bg-slate-900/95 dark:text-slate-100">
          <div className="flex items-start gap-2.5">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0">
              <p className="text-xs font-semibold">{t.noSignalBannerTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t.noSignalBannerBody}
              </p>
              <a
                href={OFFICIAL_PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                {t.openPortal}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FleetMap(props: FleetMapProps) {
  const [apiKey, setApiKey] = useState<string>(MAPS_API_KEY);
  const [checkedRuntimeConfig, setCheckedRuntimeConfig] = useState<boolean>(Boolean(MAPS_API_KEY));

  useEffect(() => {
    if (apiKey || checkedRuntimeConfig) return;
    let active = true;
    fetch('/api/config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') ?? '';
        if (!ct.includes('application/json')) return null;
        return (await res.json()) as { mapsApiKey?: string };
      })
      .then((data) => {
        if (!active) return;
        const runtimeKey = typeof data?.mapsApiKey === 'string' ? data.mapsApiKey.trim() : '';
        if (runtimeKey) setApiKey(runtimeKey);
      })
      .catch(() => {
        // Keep apiKey empty if /api/config is unreachable
      })
      .finally(() => {
        if (active) setCheckedRuntimeConfig(true);
      });
    return () => {
      active = false;
    };
  }, [apiKey, checkedRuntimeConfig]);

  if (!apiKey) {
    if (!checkedRuntimeConfig) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-slate-100 dark:bg-slate-900">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600 dark:border-slate-700 dark:border-t-teal-400" />
        </div>
      );
    }

    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-center dark:bg-slate-900">
        <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
          <AlertTriangle className="mx-auto h-6 w-6 text-amber-600 dark:text-amber-400" />
          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Google Maps API key not configured
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Set <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> in your hosting environment variables and restart or redeploy to enable the live Google Map.
          </p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker']}
      language={props.lang === 'bn' ? 'bn' : 'en'}
      region="BD"
    >
      <FleetMapInner {...props} />
    </APIProvider>
  );
}
