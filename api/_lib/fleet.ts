export type VehicleStatus = 'active' | 'inactive' | 'offline';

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
}

export interface FleetLiveResponse {
  ok: boolean;
  vehicles: FleetVehicle[];
  diagnostics: FleetDiagnostics;
  syncedAt: string;
  campus: CampusInfo;
}

export const BUFT_CAMPUS: CampusInfo = {
  name: 'BUFT Campus',
  nameBn: 'বিইউএফটি ক্যাম্পাস',
  address: 'Nishatnagar, Turag, Dhaka 1230',
  addressBn: 'নিশাত নগর, তুরাগ, ঢাকা ১২৩০',
  lat: 23.8848,
  lng: 90.3608,
};

export const OFFICIAL_PORTAL_URL = 'https://sms.buft.ac.bd/index.php?ctg=tracking';
const BONGOIOT_TELEMETRY_URL = 'https://app.bongoiot.com/GenerateJSON?method=getVehicleStatus';
const REQUEST_TIMEOUT_MS = 4000;
const SNAPSHOT_TTL_MS = 10_000;
const SESSION_TTL_MS = 25 * 60_000;

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const BONGOIOT_QUICKVIEW_URLS: readonly string[] = [
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjM2JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjM1JkRlZmF1bHQmRU4mc2VydmVyUHVzaEZsYWc9dHJ1ZQ==',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjM3JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQyJkRlZmF1bHQmRU4mc2VydmVyUHVzaEZsYWc9dHJ1ZQ==',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQzJkRlZmF1bHQmRU4mc2VydmVyUHVzaEZsYWc9dHJ1ZQ==',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjUzJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjU0JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1Njc1JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1Njc3JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQxJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjUxJkRlZmF1bHQmRU4mc2VydmVyUHVzaEZsYWc9dHJ1ZQ==',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQ5JkRlZmF1bHQmRU4mc2VydmVyUHVzaEZsYWc9dHJ1ZQ==',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjM0JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjkwJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjgxJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjgzJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjU2JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjU3JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQ4JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjU1JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjM5JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjU4JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjUyJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjQ2JkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
  'https://app.bongoiot.com/jsp/quickview.jsp?param=NDE1NjUwJkJ1cyZFTiZzZXJ2ZXJQdXNoRmxhZz10cnVl',
];

interface DecodedParam {
  linkId: string;
  vehicleType: string;
  language: string;
}

interface FeedSession {
  cookieHeader: string;
  linkId: string;
  imeiNo: string;
  vehicleName: string;
  userId: string;
  projectId: string;
  vehicleType: string;
  expiresAt: number;
}

interface CacheState {
  snapshot: FleetLiveResponse | null;
  snapshotExpiresAt: number;
  inFlight: Promise<FleetLiveResponse> | null;
  sessions: Map<string, FeedSession>;
}

const globalKey = '__buftBusTrackerCacheV1';
const cacheState: CacheState =
  (globalThis as unknown as Record<string, CacheState>)[globalKey] ??
  (() => {
    const fresh: CacheState = {
      snapshot: null,
      snapshotExpiresAt: 0,
      inFlight: null,
      sessions: new Map<string, FeedSession>(),
    };
    (globalThis as unknown as Record<string, CacheState>)[globalKey] = fresh;
    return fresh;
  })();

export function decodeQuickviewParam(quickviewUrl: string, fallbackIndex: number): DecodedParam {
  try {
    const parsed = new URL(quickviewUrl);
    const param = parsed.searchParams.get('param') ?? '';
    const decoded = Buffer.from(param, 'base64').toString('utf8');
    // Typical decoded format: "415636&Bus&EN&serverPushFlag=true"
    const parts = decoded.split('&');
    const linkId = (parts[0] ?? '').replace(/[^a-zA-Z0-9_-]/g, '') || String(fallbackIndex);
    const rawType = (parts[1] ?? '').trim();
    const vehicleType = rawType === 'Default' ? 'Default' : rawType || 'Bus';
    const language = (parts[2] ?? 'EN').trim() || 'EN';
    return { linkId, vehicleType, language };
  } catch {
    return { linkId: String(fallbackIndex), vehicleType: 'Bus', language: 'EN' };
  }
}

export const KNOWN_BUS_IDS: ReadonlySet<string> = new Set(
  BONGOIOT_QUICKVIEW_URLS.map((url, idx) => `bus-${decodeQuickviewParam(url, idx + 1).linkId}`)
);

function extractCookies(headers: Headers): string {
  const cookiePairs = new Map<string, string>();
  const getSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  let rawCookies: string[] = [];

  if (typeof getSetCookie === 'function') {
    rawCookies = getSetCookie.call(headers);
  } else {
    const combined = headers.get('set-cookie');
    if (combined) {
      // Split on comma only when followed by a cookie name=value token (avoids splitting Expires dates)
      rawCookies = combined.split(/,(?=\s*[^;=,\s]+=)/g);
    }
  }

  for (const entry of rawCookies) {
    const firstPart = entry.split(';')[0]?.trim();
    if (!firstPart) continue;
    const eqIdx = firstPart.indexOf('=');
    if (eqIdx <= 0) continue;
    const name = firstPart.slice(0, eqIdx).trim();
    const value = firstPart.slice(eqIdx + 1).trim();
    if (name) {
      cookiePairs.set(name, value);
    }
  }

  return Array.from(cookiePairs.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function extractScriptVar(html: string, names: string[]): string {
  for (const name of names) {
    // Match: var sLinkId = "415636"; | sLinkId='...' | sLinkId = 415636 | "sLinkId":"..."
    const patterns = [
      new RegExp(`\\b(?:var|let|const)?\\s*${name}\\s*=\\s*["']([^"'\\r\\n]*)["']`, 'i'),
      new RegExp(`\\b(?:var|let|const)?\\s*${name}\\s*=\\s*(\\d+)\\b`, 'i'),
      new RegExp(`["']${name}["']\\s*:\\s*["']([^"'\\r\\n]*)["']`, 'i'),
      new RegExp(`["']${name}["']\\s*:\\s*(\\d+)\\b`, 'i'),
      new RegExp(`<input[^>]*id=["']${name}["'][^>]*value=["']([^"']*)["']`, 'i'),
      new RegExp(`<input[^>]*name=["']${name}["'][^>]*value=["']([^"']*)["']`, 'i'),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match && match[1] !== undefined) {
        const cleaned = decodeHtmlEntities(match[1].trim());
        if (cleaned.length > 0) return cleaned;
      }
    }
  }
  return '';
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function sanitizeText(value: unknown, maxLen = 180): string {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/\s+/g, ' ').trim();
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.\-]/g, '').trim();
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isValidCoordinate(lat: number | null, lng: number | null): lat is number {
  if (lat === null || lng === null) return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function normalizeStatus(rawStatus: string, hasFix: boolean, speed: number | null): VehicleStatus {
  const s = rawStatus.toLowerCase();
  if (s.includes('run') || s.includes('mov') || s.includes('active') || s.includes('live')) {
    return hasFix ? 'active' : 'offline';
  }
  if (s.includes('stop') || s.includes('idle') || s.includes('park') || s.includes('halt') || s.includes('inactive')) {
    return hasFix ? 'inactive' : 'offline';
  }
  if (hasFix && speed !== null && speed > 1) return 'active';
  if (hasFix) return 'inactive';
  return 'offline';
}

function formatErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.message.toLowerCase().includes('abort')) {
      return 'Timeout (4s)';
    }
    return sanitizeText(err.message, 90) || 'Network error';
  }
  return 'Upstream error';
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const safeTimeout = Math.max(400, Math.min(timeoutMs, REQUEST_TIMEOUT_MS));
  const timer = setTimeout(() => controller.abort(), safeTimeout);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function bootstrapSession(
  quickviewUrl: string,
  decoded: DecodedParam
): Promise<{ session: FeedSession | null; httpStatus?: number; error?: string }> {
  try {
    const response = await fetchWithTimeout(quickviewUrl, {
      method: 'GET',
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
        Referer: OFFICIAL_PORTAL_URL,
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      return {
        session: null,
        httpStatus: response.status,
        error: `Quickview HTTP ${response.status}`,
      };
    }

    const html = await response.text();
    const cookieHeader = extractCookies(response.headers);

    const sLinkId = extractScriptVar(html, ['sLinkId', 'link_id', 'linkId']) || decoded.linkId;
    const imeiNo = extractScriptVar(html, ['sImeiNo', 'imei_no', 'imeiNo', 'imei']);
    const vehicleName = extractScriptVar(html, ['sVehicleName', 'vehicle_name', 'vehicleName']);
    const userId = extractScriptVar(html, ['userId', 'user_id', 'iUserId']);
    const projectId = extractScriptVar(html, ['projectId', 'project_id', 'iProjectId']);

    if (!sLinkId || (!imeiNo && !userId && !projectId)) {
      const blockedHint = /captcha|access denied|cloudflare|login/i.test(html)
        ? 'Blocked or login required'
        : 'Session vars not found';
      return {
        session: null,
        httpStatus: response.status,
        error: blockedHint,
      };
    }

    const session: FeedSession = {
      cookieHeader,
      linkId: sLinkId,
      imeiNo,
      vehicleName,
      userId,
      projectId,
      vehicleType: decoded.vehicleType,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };

    cacheState.sessions.set(quickviewUrl, session);
    return { session, httpStatus: response.status };
  } catch (err) {
    return { session: null, error: formatErrorMessage(err) };
  }
}

function extractLooseField(raw: string, key: string): string | undefined {
  // Matches unquoted or quoted keys with single-quoted, double-quoted, or bare values
  // e.g. latitude  : '23.7650483' | "name":'Tracking Md. Obaidul' | speed: 24
  const quotedPattern = new RegExp(
    `(?:^|[{,\\s])["']?${key}["']?\\s*:\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`
  );
  const qMatch = raw.match(quotedPattern);
  if (qMatch && qMatch[2] !== undefined) {
    return qMatch[2].replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\').trim();
  }

  const barePattern = new RegExp(`(?:^|[{,\\s])["']?${key}["']?\\s*:\\s*(-?\\d+(?:\\.\\d+)?)\\b`);
  const bMatch = raw.match(barePattern);
  if (bMatch && bMatch[1] !== undefined) {
    return bMatch[1].trim();
  }

  return undefined;
}

function parseRelaxedBongoIoTRecord(raw: string): Record<string, unknown> | null {
  if (!raw.includes(':') || (!/latitude|longitude|sts|vehicle_name|vehicle_no/i.test(raw))) {
    return null;
  }

  const record: Record<string, unknown> = {};
  const scalarKeys = [
    'sts',
    'status',
    'vehicle_status',
    'latitude',
    'lat',
    'longitude',
    'lng',
    'lon',
    'speed',
    'angle',
    'course',
    'heading',
    'location',
    'address',
    'since',
    'vehicle_name',
    'vehicle_no',
    'vehicle_type',
    'imeino',
    'data_inserted_time',
    'data_inserted_time_mili',
    'speed_unit',
    'mobile_no',
  ];

  for (const key of scalarKeys) {
    const val = extractLooseField(raw, key);
    if (val !== undefined && val !== '' && val !== 'null') {
      record[key] = val;
    }
  }

  // Explicitly pull nested driver_json block so driver name never collides with extraData[].name
  const driverBlockMatch = raw.match(/["']?driver_json["']?\s*:\s*\{([^}]*)\}/i);
  if (driverBlockMatch && driverBlockMatch[1]) {
    const drvName = extractLooseField(driverBlockMatch[1], 'name');
    const drvMobile = extractLooseField(driverBlockMatch[1], 'mobile_no');
    record.driver = {
      name: drvName ?? '',
      mobile_no: drvMobile ?? '',
    };
  }

  return Object.keys(record).length > 0 ? record : null;
}

function unwrapTelemetryRecord(payload: unknown): Record<string, unknown> | null {
  let current: unknown = payload;

  if (typeof current === 'string') {
    const trimmed = current.trim();
    if (!trimmed) return null;
    try {
      current = JSON.parse(trimmed);
    } catch {
      return parseRelaxedBongoIoTRecord(trimmed);
    }
  }

  // Unwrap nested arrays such as root: [[{ ... }]]
  let depth = 0;
  while (Array.isArray(current) && depth < 5) {
    current = current.find((item) => item !== null && item !== undefined);
    depth += 1;
  }

  if (current && typeof current === 'object') {
    const obj = current as Record<string, unknown>;
    for (const key of ['root', 'data', 'obj', 'result', 'vehicle', 'vehicles', 'aaData', 'response']) {
      if (obj[key] !== undefined && obj[key] !== null) {
        const unwrapped = unwrapTelemetryRecord(obj[key]);
        if (unwrapped) return unwrapped;
      }
    }
    return obj;
  }

  return null;
}

function pickField(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null && String(record[key]).trim() !== '') {
      return record[key];
    }
  }
  // Check nested driver / driver_json object if present
  for (const nestedKey of ['driver', 'driver_json']) {
    const drvRaw = record[nestedKey];
    if (drvRaw && typeof drvRaw === 'object') {
      const drv = drvRaw as Record<string, unknown>;
      for (const key of keys) {
        if (drv[key] !== undefined && drv[key] !== null && String(drv[key]).trim() !== '') {
          return drv[key];
        }
      }
    }
  }
  return undefined;
}

async function fetchTelemetryWithSession(
  quickviewUrl: string,
  session: FeedSession,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<{ record: Record<string, unknown> | null; httpStatus?: number; error?: string; expired?: boolean }> {
  try {
    const body = new URLSearchParams({
      javaclassmethodname: 'getVehicleStatus',
      javaclassname: 'com.uffizio.tools.projectmanager.GenerateJSONAjax',
      link_id: session.linkId,
      sImeiNo: session.imeiNo,
      user_id: session.userId,
      project_id: session.projectId,
      vehicleType: session.vehicleType,
      userDateTimeFormat: 'dd-MM-yyyy hh:mm:ss a',
      timezone: '-360',
      lInActiveTolrance: '0',
      Flag: '',
    });

    const headers: Record<string, string> = {
      'User-Agent': BROWSER_USER_AGENT,
      Accept: 'application/json, text/javascript, */*; q=0.01',
      'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest',
      Origin: 'https://app.bongoiot.com',
      Referer: quickviewUrl,
    };

    if (session.cookieHeader) {
      headers.Cookie = session.cookieHeader;
    }

    const response = await fetchWithTimeout(
      BONGOIOT_TELEMETRY_URL,
      {
        method: 'POST',
        headers,
        body: body.toString(),
      },
      timeoutMs
    );

    if (response.status === 401 || response.status === 403) {
      return { record: null, httpStatus: response.status, error: `Telemetry HTTP ${response.status}`, expired: true };
    }

    if (!response.ok) {
      return { record: null, httpStatus: response.status, error: `Telemetry HTTP ${response.status}` };
    }

    const rawText = await response.text();
    if (!rawText || !rawText.trim()) {
      return { record: null, httpStatus: response.status, error: 'Empty telemetry response', expired: true };
    }

    const lower = rawText.toLowerCase();
    if (lower.includes('<html') || lower.includes('session expired') || lower.includes('login')) {
      return { record: null, httpStatus: response.status, error: 'Session expired', expired: true };
    }

    const record = unwrapTelemetryRecord(rawText);
    if (!record) {
      return { record: null, httpStatus: response.status, error: 'Unreadable telemetry JSON' };
    }

    return { record, httpStatus: response.status };
  } catch (err) {
    return { record: null, error: formatErrorMessage(err) };
  }
}

function makeFallbackVehicle(
  quickviewUrl: string,
  index: number,
  decoded: DecodedParam,
  session: FeedSession | null,
  stage: FleetVehicle['diagnostic']['stage'],
  error: string,
  latencyMs: number,
  cachedSession: boolean,
  httpStatus?: number
): FleetVehicle {
  return {
    id: `bus-${decoded.linkId}`,
    index,
    linkId: decoded.linkId,
    imeiNo: session?.imeiNo ?? '',
    vehicleType: decoded.vehicleType,
    vehicleName: session?.vehicleName || `BUFT Bus #${String(index).padStart(2, '0')}`,
    quickviewUrl,
    status: 'offline',
    rawStatus: 'Offline',
    hasFix: false,
    lat: null,
    lng: null,
    speed: null,
    angle: 0,
    location: '',
    since: '',
    dataInsertedTime: '',
    driverName: '',
    driverMobile: '',
    diagnostic: {
      ok: false,
      stage,
      httpStatus,
      error,
      latencyMs,
      cachedSession,
      checkedAt: new Date().toISOString(),
    },
  };
}

async function fetchSingleBus(quickviewUrl: string, index: number): Promise<FleetVehicle> {
  const startedAt = Date.now();
  const deadline = startedAt + 4300;
  const remaining = () => Math.max(400, deadline - Date.now());
  const decoded = decodeQuickviewParam(quickviewUrl, index);

  const existing = cacheState.sessions.get(quickviewUrl);
  let session: FeedSession | null = existing && existing.expiresAt > Date.now() ? existing : null;
  const cachedSession = Boolean(session);

  if (!session) {
    const boot = await bootstrapSession(quickviewUrl, decoded);
    if (!boot.session) {
      return makeFallbackVehicle(
        quickviewUrl,
        index,
        decoded,
        null,
        'bootstrap',
        boot.error ?? 'Session bootstrap failed',
        Date.now() - startedAt,
        false,
        boot.httpStatus
      );
    }
    session = boot.session;
  }

  let telemetry = await fetchTelemetryWithSession(quickviewUrl, session, remaining());

  // One quick retry if a cached session went stale and enough time remains in the 4.3s budget
  if (!telemetry.record && telemetry.expired && cachedSession && Date.now() + 900 < deadline) {
    cacheState.sessions.delete(quickviewUrl);
    const refreshed = await bootstrapSession(quickviewUrl, decoded);
    if (refreshed.session) {
      session = refreshed.session;
      telemetry = await fetchTelemetryWithSession(quickviewUrl, session, remaining());
    }
  }

  if (!telemetry.record) {
    return makeFallbackVehicle(
      quickviewUrl,
      index,
      decoded,
      session,
      'telemetry',
      telemetry.error ?? 'Telemetry unavailable',
      Date.now() - startedAt,
      cachedSession,
      telemetry.httpStatus
    );
  }

  const record = telemetry.record;
  const lat = toFiniteNumber(pickField(record, ['latitude', 'lat', 'dLatitude', 'gps_lat']));
  const lng = toFiniteNumber(pickField(record, ['longitude', 'lng', 'lon', 'long', 'dLongitude', 'gps_lng']));
  const hasFix = isValidCoordinate(lat, lng);

  const speed = toFiniteNumber(pickField(record, ['speed', 'dSpeed', 'velocity']));
  const rawAngle = toFiniteNumber(pickField(record, ['angle', 'course', 'heading', 'direction', 'dAngle']));
  const angle = rawAngle !== null ? ((rawAngle % 360) + 360) % 360 : 0;

  const rawStatus = sanitizeText(pickField(record, ['sts', 'status', 'vehicle_status', 'state']), 40) || 'Offline';
  const status = normalizeStatus(rawStatus, hasFix, speed);

  const vehicleName =
    sanitizeText(pickField(record, ['vehicle_name', 'vehicleName', 'veh_name', 'plate_no']), 80) ||
    session.vehicleName ||
    `BUFT Bus #${String(index).padStart(2, '0')}`;

  const location = sanitizeText(pickField(record, ['location', 'address', 'landmark', 'sLocation']), 200);
  const since = sanitizeText(pickField(record, ['since', 'status_since', 'duration']), 80);
  const dataInsertedTime = sanitizeText(
    pickField(record, ['data_inserted_time', 'gps_time', 'last_updated', 'datetime', 'time']),
    80
  );
  const driverName = sanitizeText(pickField(record, ['name', 'driver_name', 'driverName']), 80);
  const driverMobile = sanitizeText(pickField(record, ['mobile_no', 'driver_mobile', 'mobile', 'phone']), 32).replace(
    /[^0-9+\-\s()]/g,
    ''
  );

  return {
    id: `bus-${decoded.linkId}`,
    index,
    linkId: session.linkId || decoded.linkId,
    imeiNo: session.imeiNo,
    vehicleType: session.vehicleType || decoded.vehicleType,
    vehicleName,
    quickviewUrl,
    status,
    rawStatus,
    hasFix,
    lat: hasFix ? lat : null,
    lng: hasFix ? lng : null,
    speed: speed !== null && speed >= 0 ? Math.round(speed * 10) / 10 : null,
    angle: Math.round(angle),
    location,
    since,
    dataInsertedTime,
    driverName,
    driverMobile,
    diagnostic: {
      ok: hasFix,
      stage: hasFix ? 'ok' : 'no_fix',
      httpStatus: telemetry.httpStatus,
      error: hasFix ? undefined : 'No valid GPS coordinates reported',
      latencyMs: Date.now() - startedAt,
      cachedSession,
      checkedAt: new Date().toISOString(),
    },
  };
}

export async function getLiveFleetSnapshot(forceRefresh = false): Promise<FleetLiveResponse> {
  const now = Date.now();

  if (!forceRefresh && cacheState.snapshot && cacheState.snapshotExpiresAt > now) {
    return {
      ...cacheState.snapshot,
      diagnostics: {
        ...cacheState.snapshot.diagnostics,
        cacheHit: true,
      },
    };
  }

  if (cacheState.inFlight) {
    return cacheState.inFlight;
  }

  const run = async (): Promise<FleetLiveResponse> => {
    const startedAt = Date.now();

    const settled = await Promise.all(
      BONGOIOT_QUICKVIEW_URLS.map((url, idx) =>
        fetchSingleBus(url, idx + 1).catch((err) => {
          const decoded = decodeQuickviewParam(url, idx + 1);
          return makeFallbackVehicle(
            url,
            idx + 1,
            decoded,
            null,
            'parse',
            formatErrorMessage(err),
            Date.now() - startedAt,
            false
          );
        })
      )
    );

    const running = settled.filter((v) => v.status === 'active').length;
    const stopped = settled.filter((v) => v.status === 'inactive').length;
    const offline = settled.filter((v) => v.status === 'offline').length;
    const withGpsFix = settled.filter((v) => v.hasFix).length;
    const bootstrapErrors = settled.filter((v) => v.diagnostic.stage === 'bootstrap').length;
    const telemetryErrors = settled.filter((v) => v.diagnostic.stage === 'telemetry').length;
    const timeouts = settled.filter((v) => (v.diagnostic.error ?? '').toLowerCase().includes('timeout')).length;

    const payload: FleetLiveResponse = {
      ok: true,
      vehicles: settled,
      diagnostics: {
        total: settled.length,
        running,
        stopped,
        offline,
        withGpsFix,
        bootstrapErrors,
        telemetryErrors,
        timeouts,
        durationMs: Date.now() - startedAt,
        cacheHit: false,
        snapshotTtlMs: SNAPSHOT_TTL_MS,
        sessionTtlMs: SESSION_TTL_MS,
        portalUrl: OFFICIAL_PORTAL_URL,
      },
      syncedAt: new Date().toISOString(),
      campus: BUFT_CAMPUS,
    };

    cacheState.snapshot = payload;
    cacheState.snapshotExpiresAt = Date.now() + SNAPSHOT_TTL_MS;
    return payload;
  };

  cacheState.inFlight = run().finally(() => {
    cacheState.inFlight = null;
  });

  return cacheState.inFlight;
}
