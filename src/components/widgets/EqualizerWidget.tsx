import { ACCENT_PALETTES, EQ_LABELS, EQ_PRESETS } from '../../data/themes';
import type { AccentColorId, EqSettings } from '../../types';

interface EqualizerWidgetProps {
  eqSettings: EqSettings;
  accent: AccentColorId;
  onChange: (next: EqSettings) => void;
}

export function EqualizerWidget({
  eqSettings,
  accent,
  onChange,
}: EqualizerWidgetProps) {
  const palette = ACCENT_PALETTES[accent];

  const handlePreset = (presetName: string) => {
    const bands = EQ_PRESETS[presetName];
    if (!bands) return;
    onChange({ preset: presetName, bands: [...bands] as EqSettings['bands'] });
  };

  const handleBand = (index: number, db: number) => {
    const next = [...eqSettings.bands] as EqSettings['bands'];
    next[index] = db;
    onChange({ preset: 'Custom', bands: next });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {Object.keys(EQ_PRESETS).map((preset) => {
          const active = eqSettings.preset === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => handlePreset(preset)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? `${palette.bgClass} text-slate-950 font-semibold`
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-5 gap-2 pt-1">
        {EQ_LABELS.map((label, idx) => {
          const db = eqSettings.bands[idx];
          return (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-mono tabular-nums text-slate-400">
                {db > 0 ? `+${db}` : db}dB
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={db}
                aria-label={`${label} equalizer gain`}
                onChange={(e) => handleBand(idx, Number(e.target.value))}
                className="h-20 w-1.5 accent-emerald-400 cursor-pointer [writing-mode:vertical-lr] [direction:rtl]"
              />
              <span className="text-[10px] font-mono text-slate-400">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
