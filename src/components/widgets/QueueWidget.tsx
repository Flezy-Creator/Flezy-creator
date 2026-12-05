import { X } from 'lucide-react';
import { ACCENT_PALETTES, formatTime } from '../../data/themes';
import type { AccentColorId, Track } from '../../types';
import { ArtworkImage } from '../ArtworkImage';

interface QueueWidgetProps {
  queue: Track[];
  currentIndex: number;
  accent: AccentColorId;
  onSelectIndex: (index: number) => void;
  onRemoveIndex: (index: number) => void;
}

export function QueueWidget({
  queue,
  currentIndex,
  accent,
  onSelectIndex,
  onRemoveIndex,
}: QueueWidgetProps) {
  const palette = ACCENT_PALETTES[accent];

  if (queue.length === 0) {
    return (
      <p className="text-xs text-slate-400 py-3">
        Your queue is empty. Play or add tracks to queue them up.
      </p>
    );
  }

  return (
    <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
      {queue.map((track, idx) => {
        const isCurrent = idx === currentIndex;
        return (
          <div
            key={`${track.id}-${idx}`}
            className={`group flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-colors ${
              isCurrent ? 'bg-white/12' : 'hover:bg-white/8'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectIndex(idx)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
            >
              <ArtworkImage
                src={track.artwork}
                alt={track.title}
                className="w-8 h-8 rounded shrink-0"
                iconSize={14}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs font-medium truncate ${
                    isCurrent ? palette.textClass : 'text-slate-100'
                  }`}
                >
                  {track.title}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {track.artist} · <span className="font-mono">{formatTime(track.duration)}</span>
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onRemoveIndex(idx)}
              aria-label={`Remove ${track.title} from queue`}
              className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-white transition-opacity"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
