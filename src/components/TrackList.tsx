import { useEffect, useState } from 'react';
import {
  Heart,
  ListPlus,
  Pause,
  Play,
  Plus,
} from 'lucide-react';
import { ACCENT_PALETTES, formatTime } from '../data/themes';
import type { AccentColorId, Playlist, Track } from '../types';
import { ArtworkImage } from './ArtworkImage';

interface TrackListProps {
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  playlists: Playlist[];
  accent: AccentColorId;
  compact: boolean;
  loading?: boolean;
  emptyMessage?: string;
  onPlayTrack: (track: Track) => void;
  onTogglePlayPause: () => void;
  onToggleLike: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, track: Track) => void;
}

export function TrackList({
  tracks,
  currentTrackId,
  isPlaying,
  likedIds,
  playlists,
  accent,
  compact,
  loading = false,
  emptyMessage = 'No tracks found.',
  onPlayTrack,
  onTogglePlayPause,
  onToggleLike,
  onAddToQueue,
  onAddToPlaylist,
}: TrackListProps) {
  const [menuTrackId, setMenuTrackId] = useState<string | null>(null);
  const palette = ACCENT_PALETTES[accent];

  useEffect(() => {
    if (!menuTrackId) return;
    const handleClose = () => setMenuTrackId(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuTrackId(null);
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuTrackId]);

  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-14 w-full rounded-xl bg-white/5 animate-pulse border border-white/5"
          />
        ))}
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="py-12 text-center rounded-xl border border-white/10 bg-black/20">
        <p className="text-sm text-slate-300">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/5">
      <div className="hidden md:grid grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_110px_110px_64px] items-center gap-3 px-3 pb-2 text-xs font-medium text-slate-400">
        <span className="text-center">#</span>
        <span>Title</span>
        <span>Album</span>
        <span>Stream</span>
        <span className="text-right">Actions</span>
        <span className="text-right">Time</span>
      </div>

      {tracks.map((track, idx) => {
        const isCurrent = track.id === currentTrackId;
        const isLiked = likedIds.has(track.id);
        const menuOpen = menuTrackId === track.id;

        return (
          <div
            key={track.id}
            className={`group relative grid grid-cols-[28px_minmax(0,1fr)_auto] md:grid-cols-[36px_minmax(0,2fr)_minmax(0,1.2fr)_110px_110px_64px] items-center gap-3 px-3 transition-colors rounded-xl ${
              compact ? 'py-1.5' : 'py-2.5'
            } ${isCurrent ? 'bg-white/12' : 'hover:bg-white/8'}`}
          >
            {/* Index / Play button */}
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() =>
                  isCurrent ? onTogglePlayPause() : onPlayTrack(track)
                }
                aria-label={
                  isCurrent && isPlaying
                    ? `Pause ${track.title}`
                    : `Play ${track.title}`
                }
                className="w-7 h-7 flex items-center justify-center rounded-md text-slate-300 hover:text-white"
              >
                <span className="group-hover:hidden text-xs font-mono tabular-nums">
                  {isCurrent ? (
                    <span className={palette.textClass}>
                      {isPlaying ? '▶' : '❚❚'}
                    </span>
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className="hidden group-hover:inline-flex">
                  {isCurrent && isPlaying ? (
                    <Pause size={14} fill="currentColor" />
                  ) : (
                    <Play size={14} fill="currentColor" />
                  )}
                </span>
              </button>
            </div>

            {/* Artwork + Title + Artist */}
            <button
              type="button"
              onClick={() =>
                isCurrent ? onTogglePlayPause() : onPlayTrack(track)
              }
              className="flex items-center gap-3 min-w-0 text-left"
            >
              <ArtworkImage
                src={track.artwork}
                alt={track.title}
                className={`${
                  compact ? 'w-8 h-8' : 'w-10 h-10'
                } rounded-lg shrink-0 border border-white/10`}
                iconSize={16}
              />
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    isCurrent ? palette.textClass : 'text-white'
                  }`}
                >
                  {track.title}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {track.artist}
                </p>
              </div>
            </button>

            {/* Album */}
            <p className="hidden md:block text-xs text-slate-400 truncate">
              {track.album}
            </p>

            {/* Unboxed Stream Metadata */}
            <p className="hidden md:block text-xs text-slate-400 truncate">
              {track.source === 'local' ? 'Local Audio' : 'Full Track'}
            </p>

            {/* Actions */}
            <div className="flex items-center justify-end gap-1 relative">
              <button
                type="button"
                onClick={() => onToggleLike(track)}
                aria-label={isLiked ? 'Unlike song' : 'Like song'}
                className={`p-1.5 rounded-lg transition-colors ${
                  isLiked
                    ? palette.textClass
                    : 'text-slate-400 hover:text-white opacity-70 group-hover:opacity-100'
                }`}
              >
                <Heart size={15} fill={isLiked ? 'currentColor' : 'none'} />
              </button>

              <button
                type="button"
                onClick={() => onAddToQueue(track)}
                title="Add to queue"
                aria-label={`Add ${track.title} to queue`}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white opacity-70 group-hover:opacity-100 transition-colors"
              >
                <ListPlus size={15} />
              </button>

              {playlists.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuTrackId(menuOpen ? null : track.id);
                  }}
                  title="Add to playlist"
                  aria-label={`Add ${track.title} to playlist`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white opacity-70 group-hover:opacity-100 transition-colors"
                >
                  <Plus size={15} />
                </button>
              )}

              {menuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-white/15 bg-[#0e141c]/95 backdrop-blur-xl shadow-2xl p-1.5 space-y-0.5"
                >
                  <p className="px-2 py-1 text-[11px] font-medium text-slate-400">
                    Add to playlist
                  </p>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddToPlaylist(pl.id, track);
                        setMenuTrackId(null);
                      }}
                      className="w-full text-left px-2 py-1.5 text-xs text-slate-200 hover:bg-white/10 rounded-lg truncate"
                    >
                      {pl.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Duration */}
            <span className="hidden md:block text-right text-xs font-mono tabular-nums text-slate-400">
              {formatTime(track.duration)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
