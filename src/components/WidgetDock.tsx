import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { WIDGET_CATALOG } from '../data/themes';
import type {
  AccentColorId,
  EqSettings,
  Track,
  WidgetId,
  WidgetItem,
} from '../types';
import { ClockFocusWidget } from './widgets/ClockFocusWidget';
import { EqualizerWidget } from './widgets/EqualizerWidget';
import { LyricsWidget } from './widgets/LyricsWidget';
import { NowPlayingWidget } from './widgets/NowPlayingWidget';
import { QueueWidget } from './widgets/QueueWidget';
import { VisualizerWidget } from './widgets/VisualizerWidget';

interface WidgetDockProps {
  widgets: WidgetItem[];
  surfaceStyle: React.CSSProperties;
  accent: AccentColorId;
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLiked: boolean;
  analyser: AnalyserNode | null;
  eqSettings: EqSettings;
  queue: Track[];
  currentIndex: number;
  onToggleExpand: (id: WidgetId) => void;
  onRemoveWidget: (id: WidgetId) => void;
  onMoveWidget: (id: WidgetId, dir: 'up' | 'down') => void;
  onOpenStudio: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleLike: (track: Track) => void;
  onSeek: (time: number) => void;
  onChangeEq: (next: EqSettings) => void;
  onPausePlayback: () => void;
  onSelectQueueIndex: (index: number) => void;
  onRemoveQueueIndex: (index: number) => void;
}

export function WidgetDock({
  widgets,
  surfaceStyle,
  accent,
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  isLiked,
  analyser,
  eqSettings,
  queue,
  currentIndex,
  onToggleExpand,
  onRemoveWidget,
  onMoveWidget,
  onOpenStudio,
  onTogglePlay,
  onNext,
  onPrev,
  onToggleLike,
  onSeek,
  onChangeEq,
  onPausePlayback,
  onSelectQueueIndex,
  onRemoveQueueIndex,
}: WidgetDockProps) {
  const activeWidgets = [...widgets]
    .filter((w) => w.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <aside
      style={surfaceStyle}
      className="w-80 xl:w-[340px] shrink-0 h-full rounded-2xl border border-white/10 flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={15} className="text-slate-300" />
          <h2 className="text-sm font-semibold text-white">Active Widgets</h2>
        </div>
        <button
          type="button"
          onClick={onOpenStudio}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={13} />
          <span>Customize</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-white/10">
        {activeWidgets.length === 0 ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm text-slate-300 font-medium">No widgets docked</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Add a spectrum visualizer, synced lyrics, 5-band equalizer, or focus timer from the studio.
            </p>
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-white text-slate-950 hover:bg-slate-200 transition-colors"
            >
              Add Widgets
            </button>
          </div>
        ) : (
          activeWidgets.map((widget, idx) => {
            const meta = WIDGET_CATALOG[widget.id];
            return (
              <section key={widget.id} className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleExpand(widget.id)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors min-w-0"
                  >
                    {widget.expanded ? (
                      <ChevronDown size={14} className="text-slate-400 shrink-0" />
                    ) : (
                      <ChevronUp size={14} className="text-slate-400 shrink-0" />
                    )}
                    <span className="truncate">{meta.title}</span>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveWidget(widget.id, 'up')}
                      aria-label={`Move ${meta.title} up`}
                      className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeWidgets.length - 1}
                      onClick={() => onMoveWidget(widget.id, 'down')}
                      aria-label={`Move ${meta.title} down`}
                      className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveWidget(widget.id)}
                      aria-label={`Remove ${meta.title} widget`}
                      className="p-1 rounded text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                {widget.expanded && (
                  <div>
                    {widget.id === 'now_playing' && (
                      <NowPlayingWidget
                        track={currentTrack}
                        isPlaying={isPlaying}
                        currentTime={currentTime}
                        duration={duration}
                        isLiked={isLiked}
                        accent={accent}
                        onTogglePlay={onTogglePlay}
                        onNext={onNext}
                        onPrev={onPrev}
                        onToggleLike={onToggleLike}
                        onSeek={onSeek}
                      />
                    )}
                    {widget.id === 'visualizer' && (
                      <VisualizerWidget
                        analyser={analyser}
                        isPlaying={isPlaying}
                        accent={accent}
                      />
                    )}
                    {widget.id === 'lyrics' && (
                      <LyricsWidget
                        track={currentTrack}
                        currentTime={currentTime}
                        accent={accent}
                        onSeek={onSeek}
                      />
                    )}
                    {widget.id === 'equalizer' && (
                      <EqualizerWidget
                        eqSettings={eqSettings}
                        accent={accent}
                        onChange={onChangeEq}
                      />
                    )}
                    {widget.id === 'clock_focus' && (
                      <ClockFocusWidget
                        accent={accent}
                        onTimerComplete={onPausePlayback}
                      />
                    )}
                    {widget.id === 'queue' && (
                      <QueueWidget
                        queue={queue}
                        currentIndex={currentIndex}
                        accent={accent}
                        onSelectIndex={onSelectQueueIndex}
                        onRemoveIndex={onRemoveQueueIndex}
                      />
                    )}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>
    </aside>
  );
}
