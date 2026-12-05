import {
  Heart,
  Monitor,
  PanelRight,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACCENT_PALETTES, formatTime } from '../data/themes';
import type { AccentColorId, RepeatMode, Track } from '../types';
import { ArtworkImage } from './ArtworkImage';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isLiked: boolean;
  dockOpen: boolean;
  floatingEnabled: boolean;
  accent: AccentColorId;
  surfaceStyle: React.CSSProperties;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: (track: Track) => void;
  onToggleDock: () => void;
  onToggleFloating: () => void;
}

export function PlayerBar({
  track,
  isPlaying,
  isBuffering,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeat,
  isLiked,
  dockOpen,
  floatingEnabled,
  accent,
  surfaceStyle,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onToggleDock,
  onToggleFloating,
}: PlayerBarProps) {
  const palette = ACCENT_PALETTES[accent];
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <footer
      style={surfaceStyle}
      className="h-20 shrink-0 rounded-2xl border border-white/10 px-4 flex items-center justify-between gap-4"
    >
      {/* Left: Track Info */}
      <div className="flex items-center gap-3 w-56 lg:w-72 min-w-0">
        <ArtworkImage
          src={track?.artwork}
          alt={track?.title || 'No track selected'}
          className="w-12 h-12 rounded-lg shrink-0 border border-white/10"
          iconSize={18}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate">
            {track ? track.title : 'Vesper Player'}
          </p>
          <p className="text-xs text-slate-400 truncate">
            {track
              ? `${track.artist} · ${
                  track.source === 'full'
                    ? 'Full Track'
                    : track.source === 'local'
                      ? 'Local'
                      : 'Preview'
                }`
              : 'Ad-free music workspace'}
          </p>
        </div>
        {track && (
          <button
            type="button"
            onClick={() => onToggleLike(track)}
            aria-label={isLiked ? 'Remove from liked songs' : 'Like song'}
            className={`p-1.5 rounded-lg transition-colors shrink-0 ${
              isLiked
                ? palette.textClass
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {/* Center: Transport + Seek Bar */}
      <div className="flex-1 max-w-xl flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            className={`p-1.5 rounded-lg transition-colors ${
              shuffle ? palette.textClass : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shuffle size={15} />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            <SkipBack size={18} />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!track}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className={`w-9 h-9 rounded-full flex items-center justify-center text-slate-950 transition-transform active:scale-95 disabled:opacity-40 ${palette.bgClass} ${palette.bgHoverClass}`}
          >
            {isBuffering ? (
              <span className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
            ) : isPlaying ? (
              <Pause size={17} fill="currentColor" />
            ) : (
              <Play size={17} fill="currentColor" className="ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white transition-colors"
          >
            <SkipForward size={18} />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label="Cycle repeat mode"
            className={`p-1.5 rounded-lg transition-colors ${
              repeat !== 'off'
                ? palette.textClass
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {repeat === 'one' ? <Repeat1 size={15} /> : <Repeat size={15} />}
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5">
          <span className="text-[11px] font-mono tabular-nums text-slate-400 w-9 text-right">
            {formatTime(currentTime)}
          </span>
          <div
            role="slider"
            aria-label="Seek audio position"
            aria-valuemin={0}
            aria-valuemax={duration || 100}
            aria-valuenow={Math.floor(currentTime)}
            tabIndex={0}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / rect.width)
              );
              onSeek(ratio * duration);
            }}
            className="flex-1 h-1.5 rounded-full bg-white/15 cursor-pointer overflow-hidden"
          >
            <div
              className={`h-full rounded-full ${palette.bgClass}`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-400 w-9">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Right: Volume + Widget Toggles */}
      <div className="hidden sm:flex items-center justify-end gap-2 w-56 lg:w-64 shrink-0">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white transition-colors"
        >
          {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={isMuted ? 0 : volume}
          aria-label="Volume"
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          className="w-20 accent-emerald-400 cursor-pointer"
        />

        <div className="h-5 w-px bg-white/10 mx-1" />

        <button
          type="button"
          onClick={onToggleFloating}
          title="Toggle Floating Desktop Widget"
          aria-label="Toggle Floating Desktop Widget"
          className={`p-2 rounded-lg transition-colors ${
            floatingEnabled
              ? `${palette.softBgClass} ${palette.textClass}`
              : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <Monitor size={16} />
        </button>

        <button
          type="button"
          onClick={onToggleDock}
          title="Toggle Widget Dock"
          aria-label="Toggle Widget Dock"
          className={`p-2 rounded-lg transition-colors ${
            dockOpen
              ? `${palette.softBgClass} ${palette.textClass}`
              : 'text-slate-300 hover:text-white hover:bg-white/10'
          }`}
        >
          <PanelRight size={16} />
        </button>
      </div>
    </footer>
  );
}
