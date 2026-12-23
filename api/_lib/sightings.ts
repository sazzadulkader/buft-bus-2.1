import { KNOWN_BUS_IDS } from './fleet';

export type SightingTag = 'moving' | 'stopped' | 'crowded' | 'delay' | 'notice';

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

const MAX_SIGHTINGS = 60;
const ALLOWED_TAGS = new Set<SightingTag>(['moving', 'stopped', 'crowded', 'delay', 'notice']);

interface SightingStore {
  items: SightingItem[];
}

const globalKey = '__buftSightingsStoreV1';
const store: SightingStore =
  (globalThis as unknown as Record<string, SightingStore>)[globalKey] ??
  (() => {
    const initial: SightingStore = {
      items: [
        {
          id: 'official-portal-notice',
          busId: 'all',
          busLabel: 'All Buses',
          spot: 'Nishatnagar Campus',
          note: 'Live coordinates are fetched directly from the official BUFT BongoIoT tracking links. If any bus shows Offline, use the Quickview link on its card to verify directly.',
          tag: 'notice',
          author: 'Transport Desk Reference',
          createdAt: new Date().toISOString(),
          source: 'official',
        },
      ],
    };
    (globalThis as unknown as Record<string, SightingStore>)[globalKey] = initial;
    return initial;
  })();

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function listSightings(): SightingItem[] {
  return [...store.items].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function addSighting(input: Record<string, unknown>): { item?: SightingItem; error?: string } {
  const spot = cleanString(input.spot, 80);
  const note = cleanString(input.note, 280);
  const author = cleanString(input.author, 40) || 'Student';
  const rawBusId = cleanString(input.busId, 40) || 'all';
  const busId = rawBusId === 'all' || KNOWN_BUS_IDS.has(rawBusId) ? rawBusId : 'all';
  const busLabel = cleanString(input.busLabel, 60) || (busId === 'all' ? 'All Buses' : busId.replace('bus-', 'Bus '));
  const rawTag = cleanString(input.tag, 20) as SightingTag;
  const tag: SightingTag = ALLOWED_TAGS.has(rawTag) ? rawTag : 'moving';

  if (!spot || spot.length < 2) {
    return { error: 'Please enter a valid location or stop name.' };
  }

  const item: SightingItem = {
    id: `sg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    busId,
    busLabel,
    spot,
    note,
    tag,
    author,
    createdAt: new Date().toISOString(),
    source: 'community',
  };

  store.items.unshift(item);
  if (store.items.length > MAX_SIGHTINGS) {
    // Keep official notices from being evicted first
    const officials = store.items.filter((s) => s.source === 'official');
    const community = store.items.filter((s) => s.source === 'community').slice(0, MAX_SIGHTINGS - officials.length);
    store.items = [...community, ...officials];
  }

  return { item };
}
