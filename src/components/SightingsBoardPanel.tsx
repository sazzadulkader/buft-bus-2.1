import { ExternalLink, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Translations } from '../i18n';
import type { FleetVehicle, SightingItem, SightingTag } from '../types';
import { OFFICIAL_PORTAL_URL, formatRelativeTime } from '../utils/geo';

interface SightingsBoardPanelProps {
  vehicles: FleetVehicle[];
  items: SightingItem[];
  onSubmit: (payload: {
    busId: string;
    busLabel: string;
    spot: string;
    note: string;
    author: string;
    tag: SightingTag;
  }) => Promise<boolean>;
  t: Translations;
}

const TAG_OPTIONS: SightingTag[] = ['moving', 'stopped', 'crowded', 'delay', 'notice'];

export function SightingsBoardPanel({ vehicles, items, onSubmit, t }: SightingsBoardPanelProps) {
  const [busId, setBusId] = useState('all');
  const [spot, setSpot] = useState('');
  const [note, setNote] = useState('');
  const [author, setAuthor] = useState('');
  const [tag, setTag] = useState<SightingTag>('moving');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedSpot = spot.trim();
    if (cleanedSpot.length < 2) {
      setFeedback({ kind: 'err', text: t.sightingError });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const matchedBus = vehicles.find((v) => v.id === busId);
    const busLabel = matchedBus ? matchedBus.vehicleName : t.allBusesOption;

    const ok = await onSubmit({
      busId,
      busLabel,
      spot: cleanedSpot,
      note: note.trim(),
      author: author.trim(),
      tag,
    });

    setSubmitting(false);
    if (ok) {
      setSpot('');
      setNote('');
      setFeedback({ kind: 'ok', text: t.sightingPosted });
    } else {
      setFeedback({ kind: 'err', text: t.sightingError });
    }
  };

  return (
    <div className="custom-scroll flex h-full flex-col overflow-y-auto p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{t.boardTitle}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{t.boardSubtitle}</p>
        </div>
      </div>

      {/* Official tracking link */}
      <a
        href={OFFICIAL_PORTAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-[42px] items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-teal-800 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-teal-300 dark:hover:bg-slate-800"
      >
        <span>{t.officialRef}</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>

      {/* Sighting composer */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-2.5 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <label className="sr-only" htmlFor="sighting-bus">
            {t.selectBus}
          </label>
          <select
            id="sighting-bus"
            value={busId}
            onChange={(e) => setBusId(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">{t.allBusesOption}</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                #{String(v.index).padStart(2, '0')} — {v.vehicleName}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          value={spot}
          onChange={(e) => setSpot(e.target.value)}
          placeholder={t.spotPlaceholder}
          maxLength={80}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t.notePlaceholder}
          maxLength={280}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder={t.authorPlaceholder}
          maxLength={40}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        <div className="flex flex-wrap gap-1.5">
          {TAG_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setTag(opt)}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition ${
                tag === opt
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {t.tags[opt]}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Send className="h-4 w-4" />
          {submitting ? t.posting : t.postSighting}
        </button>

        {feedback && (
          <p
            className={`text-xs font-medium ${
              feedback.kind === 'ok'
                ? 'text-green-700 dark:text-green-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>

      {/* Feed */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">{t.recentUpdates}</span>
          <span className="font-mono tabular-nums">{items.length}</span>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {item.busLabel}
                </span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {t.tags[item.tag]} · {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-teal-800 dark:text-teal-300">{item.spot}</p>
              {item.note && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{item.note}</p>
              )}
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.author}</p>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">{t.localOnlyHint}</p>
      </div>
    </div>
  );
}
