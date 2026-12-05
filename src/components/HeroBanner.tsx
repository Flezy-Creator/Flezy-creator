import { Pause, Play, Shuffle } from 'lucide-react';
import { ACCENT_PALETTES, FEATURED_MIX_COVER } from '../data/themes';
import type { AccentColorId, Track } from '../types';
import { ArtworkImage } from './ArtworkImage';

interface HeroBannerProps {
  title: string;
  subtitle: string;
  artwork?: string;
  trackCount: number;
  isPlayingCurrentContext: boolean;
  accent: AccentColorId;
  onPlayAll: () => void;
  onShufflePlay: () => void;
}

export function HeroBanner({
  title,
  subtitle,
  artwork,
  trackCount,
  isPlayingCurrentContext,
  accent,
  onPlayAll,
  onShufflePlay,
}: HeroBannerProps) {
  const palette = ACCENT_PALETTES[accent];
  const heroArt = artwork || FEATURED_MIX_COVER;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-white/10 min-h-[210px] flex items-end">
      {/* Blurred atmospheric backdrop inside hero */}
      <img
        src={heroArt}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25 pointer-events-none" />

      <div className="relative z-10 w-full p-6 flex flex-col sm:flex-row sm:items-end gap-5">
        <ArtworkImage
          src={heroArt}
          alt={title}
          className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl border border-white/15 shadow-xl shrink-0"
          iconSize={36}
        />

        <div className="flex-1 min-w-0 space-y-2">
          <p className="text-xs font-medium text-slate-300">
            Ad-Free Listening · <span className="font-mono tabular-nums">{trackCount}</span> tracks
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance truncate">
            {title}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl line-clamp-1">
            {subtitle}
          </p>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={trackCount === 0}
              onClick={onPlayAll}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-slate-950 transition-transform active:scale-95 disabled:opacity-40 whitespace-nowrap shrink-0 ${palette.bgClass} ${palette.bgHoverClass}`}
            >
              {isPlayingCurrentContext ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
              <span>{isPlayingCurrentContext ? 'Pause' : 'Play All'}</span>
            </button>

            <button
              type="button"
              disabled={trackCount === 0}
              onClick={onShufflePlay}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Shuffle size={14} />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
