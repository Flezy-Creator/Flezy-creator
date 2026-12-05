import { useEffect, useRef, useState } from 'react';
import { ACCENT_PALETTES } from '../../data/themes';
import type { AccentColorId, VisualizerStyle } from '../../types';

interface VisualizerWidgetProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  accent: AccentColorId;
}

export function VisualizerWidget({
  analyser,
  isPlaying,
  accent,
}: VisualizerWidgetProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [style, setStyle] = useState<VisualizerStyle>('bars');
  const palette = ACCENT_PALETTES[accent];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bufferLen = analyser ? analyser.frequencyBinCount : 48;
    const dataArray = new Uint8Array(bufferLen);
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        phase += 0.04;
        for (let i = 0; i < bufferLen; i++) {
          dataArray[i] = isPlaying
            ? Math.floor(80 + 60 * Math.sin(phase + i * 0.35))
            : Math.floor(14 + 8 * Math.sin(phase * 0.5 + i * 0.25));
        }
      }

      const barCount = Math.min(32, bufferLen);
      ctx.fillStyle = palette.primaryHex;
      ctx.strokeStyle = palette.primaryHex;

      if (style === 'bars') {
        const gap = 3;
        const barW = Math.max(2, (width - gap * (barCount - 1)) / barCount);
        for (let i = 0; i < barCount; i++) {
          const val = dataArray[i] / 255;
          const barH = Math.max(3, val * (height - 8));
          const x = i * (barW + gap);
          const y = height - barH;
          ctx.globalAlpha = 0.35 + val * 0.65;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, 2);
          ctx.fill();
        }
      } else if (style === 'mirror') {
        const gap = 3;
        const barW = Math.max(2, (width - gap * (barCount - 1)) / barCount);
        const midY = height / 2;
        for (let i = 0; i < barCount; i++) {
          const val = dataArray[i] / 255;
          const halfH = Math.max(2, val * (midY - 4));
          const x = i * (barW + gap);
          ctx.globalAlpha = 0.4 + val * 0.6;
          ctx.beginPath();
          ctx.roundRect(x, midY - halfH, barW, halfH * 2, 2);
          ctx.fill();
        }
      } else {
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        for (let i = 0; i < barCount; i++) {
          const x = (i / (barCount - 1)) * width;
          const val = dataArray[i] / 255;
          const y = height - 8 - val * (height - 16);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [analyser, isPlaying, palette.primaryHex, style]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">
          {isPlaying ? 'Audio-reactive FFT' : 'Standby'}
        </span>
        <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-lg border border-white/10">
          {(['bars', 'mirror', 'wave'] as VisualizerStyle[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setStyle(mode)}
              className={`px-2 py-1 text-[11px] font-medium capitalize rounded-md transition-colors whitespace-nowrap shrink-0 ${
                style === mode
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="h-24 w-full rounded-xl bg-black/35 border border-white/10 px-2.5 py-2 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
}
