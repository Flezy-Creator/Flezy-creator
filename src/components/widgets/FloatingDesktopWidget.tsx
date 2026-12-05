import { useEffect, useRef, useState } from 'react';
import {
  GripHorizontal,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { ACCENT_PALETTES, formatTime } from '../../data/themes';
import type { AccentColorId, FloatingWidgetConfig, Track } from '../../types';
import { ArtworkImage } from '../ArtworkImage';

interface FloatingDesktopWidgetProps {
  config: FloatingWidgetConfig;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  accent: AccentColorId;
  analyser: AnalyserNode | null;
  onUpdateConfig: (next: Partial<FloatingWidgetConfig>) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (time: number) => void;
}

export function FloatingDesktopWidget({
  config,
  track,
  isPlaying,
  currentTime,
  duration,
  accent,
  analyser,
  onUpdateConfig,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
}: FloatingDesktopWidgetProps) {
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: config.x,
    origY: config.y,
  });

  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pos, setPos] = useState({ x: config.x, y: config.y });
  const palette = ACCENT_PALETTES[accent];

  useEffect(() => {
    setPos({ x: config.x, y: config.y });
  }, [config.x, config.y]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const maxX = Math.max(16, window.innerWidth - 336);
      const maxY = Math.max(16, window.innerHeight - 160);
      const nx = Math.max(12, Math.min(maxX, dragRef.current.origX + dx));
      const ny = Math.max(12, Math.min(maxY, dragRef.current.origY + dy));
      setPos({ x: nx, y: ny });
    };

    const onPointerUp = () => {
      if (!dragRef.current.dragging) return;
      dragRef.current.dragging = false;
      setPos((latest) => {
        onUpdateConfig({ x: latest.x, y: latest.y });
        return latest;
      });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onUpdateConfig]);

  useEffect(() => {
    if (!config.enabled || !config.showVisualizer || config.compact) return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const bins = new Uint8Array(analyser ? analyser.frequencyBinCount : 24);
    let tick = 0;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(bins);
      } else {
        tick += 0.05;
        for (let i = 0; i < bins.length; i++) {
          bins[i] = isPlaying ? 75 + 45 * Math.sin(tick + i * 0.4) : 12;
        }
      }

      const count = 20;
      const gap = 2;
      const bw = Math.max(2, (w - gap * (count - 1)) / count);
      ctx.fillStyle = palette.primaryHex;
      for (let i = 0; i < count; i++) {
        const v = bins[i] / 255;
        const bh = Math.max(2, v * h);
        ctx.globalAlpha = 0.4 + v * 0.6;
        ctx.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [analyser, config.compact, config.enabled, config.showVisualizer, isPlaying, palette.primaryHex]);

  if (!config.enabled) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <aside
      aria-label="Floating desktop widget"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        backgroundColor: `rgba(11, 16, 23, ${config.opacity / 100})`,
      }}
      className="fixed top-0 left-0 z-50 w-80 rounded-2xl border border-white/15 backdrop-blur-2xl shadow-2xl text-slate-100 select-none"
    >
      {/* Drag Handle Bar */}
      <div
        onPointerDown={(e) => {
          dragRef.current = {
            dragging: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className="flex items-center justify-between px-3 py-2 border-b border-white/10 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
          <GripHorizontal size={14} className="text-slate-400" />
          <span>Desktop Mini Widget</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdateConfig({ compact: !config.compact })}
            aria-label={config.compact ? 'Expand floating widget' : 'Minimize floating widget'}
            className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            {config.compact ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
          </button>
          <button
            type="button"
            onClick={() => onUpdateConfig({ enabled: false })}
            aria-label="Close floating widget"
            className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="flex items-center gap-3">
          <ArtworkImage
            src={track?.artwork}
            alt={track?.title || 'No track selected'}
            className="w-12 h-12 rounded-lg shrink-0 border border-white/10"
            iconSize={18}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {track ? track.title : 'Ready to play'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {track ? track.artist : 'Choose a song from library or search'}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <SkipBack size={14} />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`p-2 rounded-full text-slate-950 ${palette.bgClass} ${palette.bgHoverClass}`}
            >
              {isPlaying ? (
                <Pause size={13} fill="currentColor" />
              ) : (
                <Play size={13} fill="currentColor" className="ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <SkipForward size={14} />
            </button>
          </div>
        </div>

        {!config.compact && (
          <>
            {config.showVisualizer && (
              <div className="h-7 w-full rounded-md bg-black/30 px-2 py-1 border border-white/5">
                <canvas ref={miniCanvasRef} className="w-full h-full block" />
              </div>
            )}

            <div className="space-y-1">
              <div
                role="slider"
                aria-label="Seek floating widget"
                aria-valuemin={0}
                aria-valuemax={duration || 100}
                aria-valuenow={Math.floor(currentTime)}
                tabIndex={0}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  onSeek(ratio * duration);
                }}
                className="h-1 w-full rounded-full bg-white/15 cursor-pointer overflow-hidden"
              >
                <div
                  className={`h-full ${palette.bgClass}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
