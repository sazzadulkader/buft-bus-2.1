import type { CampusInfo } from '../types';

export const DEFAULT_CAMPUS: CampusInfo = {
  name: 'BUFT Campus',
  nameBn: 'বিইউএফটি ক্যাম্পাস',
  address: 'Nishatnagar, Turag, Dhaka 1230',
  addressBn: 'নিশাত নগর, তুরাগ, ঢাকা ১২৩০',
  lat: 23.8848,
  lng: 90.3608,
};

export const OFFICIAL_PORTAL_URL = 'https://sms.buft.ac.bd/index.php?ctg=tracking';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function estimateEtaMinutes(distanceKm: number, liveSpeedKmh: number | null): number {
  // Apply Dhaka urban road detour multiplier (~1.3x straight-line distance)
  const roadKm = distanceKm * 1.3;
  // Clamp usable speed between realistic Dhaka bus speed bounds
  const effectiveSpeed =
    liveSpeedKmh !== null && liveSpeedKmh >= 8 ? Math.min(liveSpeedKmh, 55) : 18;
  return Math.max(1, Math.round((roadKm / effectiveSpeed) * 60));
}

export function estimateWalkMinutes(distanceKm: number): number {
  return Math.max(1, Math.round((distanceKm / 4.6) * 60));
}

export function formatClockTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatRelativeTime(iso: string): string {
  const ms = Date.now() - Date.parse(iso);
  if (Number.isNaN(ms) || ms < 0) return 'just now';
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.floor(hr / 24)}d ago`;
}

export function sanitizeTelHref(phone: string): string | null {
  const cleaned = phone.replace(/[^0-9+]/g, '');
  if (cleaned.length < 6) return null;
  return `tel:${cleaned}`;
}

export function isSafeQuickviewUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'app.bongoiot.com';
  } catch {
    return false;
  }
}

export function compassDirection(angle: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((angle % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface BusDisplayInfo {
  /** Short prominent number shown on the bus roof (e.g. "03", "25", "5925") */
  busNumber: string;
  /** True when the vehicle name indicates a rented/hired/BRTC bus */
  isHired: boolean;
  /** Badge label for hired buses ("BRTC" or "HIRE") */
  hireTag: 'BRTC' | 'HIRE' | null;
  /** Extracted license plate if present (e.g. "DM SA 12-0042") */
  plate: string;
  /** Compact map label shown below the bus icon */
  mapLabel: string;
}

export function parseBusDisplayInfo(vehicleName: string, fallbackIndex: number): BusDisplayInfo {
  const name = vehicleName.trim();
  const isBrtc = /\bbrtc\b/i.test(name);
  const isHired = isBrtc || /\b(rent|rented|hire|hired|contract|charter)\b/i.test(name);
  const hireTag: BusDisplayInfo['hireTag'] = isHired ? (isBrtc ? 'BRTC' : 'HIRE') : null;

  // Match Dhaka Metro plate patterns like "DM SA 12-0042" or "DM BA 15-5925"
  const plateMatch = name.match(/(DM[\s\-]*[A-Z]{1,3}[\s\-]*\d{2}[\s\-]*\d{4})/i);
  const plate = plateMatch ? plateMatch[1].replace(/\s+/g, ' ').trim() : '';

  if (isHired) {
    // Use last 4 digits of plate for quick recognition on hired/BRTC buses
    const tailMatch = plate.match(/(\d{4})$/) || name.match(/(\d{3,4})\b/);
    const num = tailMatch ? tailMatch[1] : String(fallbackIndex).padStart(2, '0');
    return {
      busNumber: num,
      isHired: true,
      hireTag,
      plate,
      mapLabel: `${hireTag} ${num}`,
    };
  }

  // Extract explicit BUFT fleet number, e.g. "03-TATA", "Fuel -25-Volvo Eicher", "BUFT Bus #13"
  const fleetNumMatch =
    name.match(/^\s*(\d{1,2})\s*[-–]/) ||
    name.match(/(?:fuel|bus|no)[\s\-–#]*(\d{1,2})\b/i) ||
    name.match(/#\s*(\d{1,2})\b/);

  const busNumber = fleetNumMatch
    ? fleetNumMatch[1].padStart(2, '0')
    : String(fallbackIndex).padStart(2, '0');

  return {
    busNumber,
    isHired: false,
    hireTag: null,
    plate,
    mapLabel: `Bus ${busNumber}`,
  };
}

