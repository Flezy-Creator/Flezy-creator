import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCENT_PALETTES } from '../../data/themes';
import type { AccentColorId, LyricsResponse, Track } from '../../types';

interface LyricsWidgetProps {
  track: Track | null;
  currentTime: number;
  accent: AccentColorId;
  onSeek: (time: number) => void;
}

export function LyricsWidget({
  track,
  currentTime,
  accent,
  onSeek,
}: LyricsWidgetProps) {
  const [lyrics, setLyrics] = useState<LyricsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement | null>(null);
  const palette = ACCENT_PALETTES[accent];

  useEffect(() => {
    if (!track) {
      setLyrics(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const params = new URLSearchParams({
      artist: track.artist,
      title: track.title,
    });

    fetch(`/api/lyrics?${params.toString()}`)
      .then((res) => res.json())
      .then((data: LyricsResponse) => {
        if (!cancelled) {
          setLyrics(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLyrics({ found: false, synced: [], plain: null });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [track]);

  const activeIndex = useMemo(() => {
    if (!lyrics || lyrics.synced.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.synced.length; i++) {
      if (currentTime >= lyrics.synced[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [currentTime, lyrics]);

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      });
    }
  }, [activeIndex]);

  if (!track) {
    return (
      <p className="text-xs text-slate-400 py-4">
        Play a track to fetch synchronized lyrics.
      </p>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2 py-2">
        <div className="h-3.5 w-3/4 rounded bg-white/10 animate-pulse" />
        <div className="h-3.5 w-5/6 rounded bg-white/10 animate-pulse" />
        <div className="h-3.5 w-2/3 rounded bg-white/10 animate-pulse" />
      </div>
    );
  }

  if (!lyrics?.found) {
    return (
      <p className="text-xs text-slate-400 py-3 leading-relaxed">
        No synchronized lyrics found for &ldquo;{track.title}&rdquo;. Instrumental or independent release.
      </p>
    );
  }

  if (lyrics.synced.length > 0) {
    return (
      <div className="max-h-56 overflow-y-auto pr-1 space-y-1.5">
        {lyrics.synced.map((line, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={`${line.time}-${idx}`}
              ref={isActive ? activeLineRef : null}
              type="button"
              onClick={() => onSeek(line.time)}
              className={`block w-full text-left text-xs leading-relaxed px-2 py-1 rounded-md transition-colors ${
                isActive
                  ? `${palette.textClass} font-semibold bg-white/10`
                  : idx < activeIndex
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-300 hover:text-white'
              }`}
            >
              {line.text}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="max-h-56 overflow-y-auto pr-1 text-xs text-slate-300 whitespace-pre-line leading-relaxed">
      {lyrics.plain}
    </div>
  );
}
