export type VehicleStatus = 'active' | 'inactive' | 'offline';
export type StatusFilter = 'all' | VehicleStatus;
export type DrawerTab = 'fleet' | 'near' | 'board';
export type Language = 'en' | 'bn';
export type SightingTag = 'moving' | 'stopped' | 'crowded' | 'delay' | 'notice';

export interface CampusInfo {
  name: string;
  nameBn: string;
  address: string;
  addressBn: string;
  lat: number;
  lng: number;
}

export interface FleetVehicle {
  id: string;
  index: number;
  linkId: string;
  imeiNo: string;
  vehicleType: string;
  vehicleName: string;
  quickviewUrl: string;
  status: VehicleStatus;
  rawStatus: string;
  hasFix: boolean;
  lat: number | null;
  lng: number | null;
  speed: number | null;
  angle: number;
  location: string;
  since: string;
  dataInsertedTime: string;
  driverName: string;
  driverMobile: string;
  diagnostic: {
    ok: boolean;
    stage: 'ok' | 'bootstrap' | 'telemetry' | 'parse' | 'no_fix';
    httpStatus?: number;
    error?: string;
    latencyMs: number;
    cachedSession: boolean;
    checkedAt: string;
  };
}

export interface FleetDiagnostics {
  total: number;
  running: number;
  stopped: number;
  offline: number;
  withGpsFix: number;
  bootstrapErrors: number;
  telemetryErrors: number;
  timeouts: number;
  durationMs: number;
  cacheHit: boolean;
  snapshotTtlMs: number;
  sessionTtlMs: number;
  portalUrl: string;
  error?: string;
}

export interface FleetLiveResponse {
  ok: boolean;
  vehicles: FleetVehicle[];
  diagnostics: FleetDiagnostics;
  syncedAt: string;
  campus: CampusInfo;
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
  updatedAt: number;
}

export interface SightingItem {
  id: string;
  busId: string;
  busLabel: string;
  spot: string;
  note: string;
  tag: SightingTag;
  author: string;
  createdAt: string;
  source: 'community' | 'official';
}
