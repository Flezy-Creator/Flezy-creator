import { useEffect, useState } from 'react';
import { ACCENT_PALETTES, formatTime } from '../../data/themes';
import type { AccentColorId } from '../../types';

interface ClockFocusWidgetProps {
  accent: AccentColorId;
  onTimerComplete: () => void;
}

export function ClockFocusWidget({
  accent,
  onTimerComplete,
}: ClockFocusWidgetProps) {
  const [now, setNow] = useState(() => new Date());
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const palette = ACCENT_PALETTES[accent];

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running || remainingSec <= 0) return;
    const id = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onTimerComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [onTimerComplete, remainingSec, running]);

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const startTimer = (minutes: number) => {
    setRemainingSec(minutes * 60);
    setRunning(true);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl font-mono font-semibold tabular-nums text-white tracking-tight">
          {timeString}
        </span>
        <span className="text-xs text-slate-400">{dateString}</span>
      </div>

      <div className="pt-2 border-t border-white/10 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300">Sleep / Focus Timer</span>
          <span className={`font-mono tabular-nums ${palette.textClass}`}>
            {remainingSec > 0 ? formatTime(remainingSec) : 'Off'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[15, 25, 45].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => startTimer(mins)}
              className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 transition-colors whitespace-nowrap"
            >
              {mins}m
            </button>
          ))}
          {remainingSec > 0 && (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRemainingSec(0);
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
