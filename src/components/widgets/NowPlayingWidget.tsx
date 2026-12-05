import { Heart, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { ACCENT_PALETTES, formatTime } from '../../data/themes';
import type { AccentColorId, Track } from '../../types';
import { ArtworkImage } from '../ArtworkImage';

interface NowPlayingWidgetProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLiked: boolean;
  accent: AccentColorId;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleLike: (track: Track) => void;
  onSeek: (time: number) => void;
}

export function NowPlayingWidget({
  track,
  isPlaying,
  currentTime,
  duration,
  isLiked,
  accent,
  onTogglePlay,
  onNext,
  onPrev,
  onToggleLike,
  onSeek,
}: NowPlayingWidgetProps) {
  const palette = ACCENT_PALETTES[accent];
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (!track) {
    return (
      <div className="py-6 text-center text-sm text-slate-400">
        Select any track to start ad-free playback.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl aspect-square w-full bg-black/40 border border-white/10">
        <ArtworkImage
          src={track.artwork}
          alt={`${track.title} artwork`}
          className="w-full h-full"
          iconSize={40}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {track.title}
            </p>
            <p className="text-xs text-slate-300 truncate">{track.artist}</p>
          </div>
          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={isLiked ? 'Remove from liked songs' : 'Like song'}
            className={`p-2 rounded-lg transition-colors shrink-0 ${
              isLiked
                ? `${palette.textClass} bg-white/10`
                : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div
          role="slider"
          aria-label="Seek playback position"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={Math.floor(currentTime)}
          tabIndex={0}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            onSeek(ratio * duration);
          }}
          className="group relative h-1.5 w-full rounded-full bg-white/15 cursor-pointer overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-100 ${palette.bgClass}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
          <span>{formatTime(currentTime)}</span>
          <span>
            {track.source === 'full'
              ? 'Full Track'
              : track.source === 'local'
                ? 'Local File'
                : '30s Preview'}
            {' · '}
            {formatTime(duration)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous track"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <SkipBack size={18} />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className={`flex items-center justify-center w-10 h-10 rounded-full text-slate-950 transition-transform active:scale-95 ${palette.bgClass} ${palette.bgHoverClass}`}
        >
          {isPlaying ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" className="ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Next track"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <SkipForward size={18} />
        </button>
      </div>
    </div>
  );
}
