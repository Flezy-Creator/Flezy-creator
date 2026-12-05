import {
  AudioWaveform,
  Check,
  Clock,
  Disc3,
  LayoutGrid,
  ListMusic,
  Mic2,
  Monitor,
  Palette,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  ACCENT_PALETTES,
  DEFAULT_THEME_SETTINGS,
  THEME_PRESETS,
  WIDGET_CATALOG,
} from '../data/themes';
import type {
  AccentColorId,
  FloatingWidgetConfig,
  ThemeSettings,
  WidgetId,
  WidgetItem,
} from '../types';

interface MarketplaceViewProps {
  themeSettings: ThemeSettings;
  widgets: WidgetItem[];
  floatingWidget: FloatingWidgetConfig;
  onUpdateTheme: (next: Partial<ThemeSettings>) => void;
  onToggleWidget: (id: WidgetId) => void;
  onUpdateFloating: (next: Partial<FloatingWidgetConfig>) => void;
  onResetDefaults: () => void;
}

const WIDGET_ICONS: Record<WidgetId, React.ReactNode> = {
  now_playing: <Disc3 size={18} />,
  visualizer: <AudioWaveform size={18} />,
  lyrics: <Mic2 size={18} />,
  equalizer: <Sliders size={18} />,
  clock_focus: <Clock size={18} />,
  queue: <ListMusic size={18} />,
};

export function MarketplaceView({
  themeSettings,
  widgets,
  floatingWidget,
  onUpdateTheme,
  onToggleWidget,
  onUpdateFloating,
  onResetDefaults,
}: MarketplaceViewProps) {
  const palette = ACCENT_PALETTES[themeSettings.accent];

  return (
    <div className="p-6 space-y-10 max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Theme &amp; Widget Studio
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Customize your dynamic backdrop, frosted glass panels, desktop floating widget, and docked modules.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw size={14} />
          <span>Reset Layout</span>
        </button>
      </div>

      {/* Section 1: Dynamic Theme & Backdrop Marketplace */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Palette size={17} className={palette.textClass} />
            <h2 className="text-lg font-semibold text-white">Dynamic Themes</h2>
          </div>

          <label className="inline-flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={themeSettings.dynamicAlbumBackdrop}
              onChange={(e) =>
                onUpdateTheme({ dynamicAlbumBackdrop: e.target.checked })
              }
              className="sr-only"
            />
            <span
              className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                themeSettings.dynamicAlbumBackdrop ? palette.bgClass : 'bg-white/20'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  themeSettings.dynamicAlbumBackdrop ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
            <span>Dynamic album art backdrop</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {THEME_PRESETS.map((preset) => {
            const active = themeSettings.themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateTheme({
                    themeId: preset.id,
                    accent: preset.defaultAccent,
                  })
                }
                className={`group text-left rounded-xl overflow-hidden border transition-all ${
                  active
                    ? 'border-white/50 ring-1 ring-white/30 bg-white/10'
                    : 'border-white/10 bg-black/25 hover:border-white/25'
                }`}
              >
                <div className="relative h-28 w-full overflow-hidden bg-slate-950">
                  {preset.backdropUrl ? (
                    <img
                      src={preset.backdropUrl}
                      alt={preset.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-neutral-900 to-black" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  {active && (
                    <span
                      className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center text-slate-950 ${palette.bgClass}`}
                    >
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-semibold text-white">{preset.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Surface Glass & Accent Controls */}
      <section className="space-y-4 pt-2 border-t border-white/10">
        <h2 className="text-lg font-semibold text-white">Appearance &amp; Surface Controls</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-xl border border-white/10 bg-black/25 p-5">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Glass Backdrop Blur</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {themeSettings.blurPx}px
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={36}
                step={2}
                value={themeSettings.blurPx}
                onChange={(e) => onUpdateTheme({ blurPx: Number(e.target.value) })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Panel Opacity</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {themeSettings.surfaceOpacity}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={92}
                step={2}
                value={themeSettings.surfaceOpacity}
                onChange={(e) =>
                  onUpdateTheme({ surfaceOpacity: Number(e.target.value) })
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-300 block">
                Accent Color
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(ACCENT_PALETTES) as AccentColorId[]).map((id) => {
                  const p = ACCENT_PALETTES[id];
                  const selected = themeSettings.accent === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateTheme({ accent: id })}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                        selected
                          ? 'border-white/50 bg-white/15 text-white'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: p.primaryHex }}
                      />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={themeSettings.compactRows}
                  onChange={(e) => onUpdateTheme({ compactRows: e.target.checked })}
                  className="rounded border-white/20 bg-white/10 accent-emerald-400"
                />
                <span>Compact track rows</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={themeSettings.showHeroBanner}
                  onChange={(e) =>
                    onUpdateTheme({
                      showHeroBanner: e.target.checked ?? DEFAULT_THEME_SETTINGS.showHeroBanner,
                    })
                  }
                  className="rounded border-white/20 bg-white/10 accent-emerald-400"
                />
                <span>Show atmospheric hero banner</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Floating Desktop Widget */}
      <section className="space-y-4 pt-2 border-t border-white/10">
        <div className="flex items-center gap-2">
          <Monitor size={17} className={palette.textClass} />
          <h2 className="text-lg font-semibold text-white">Floating Desktop Widget</h2>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/25 p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1 max-w-xl">
            <p className="text-sm font-semibold text-white">
              Draggable Mini-Player Overlay
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Pin a translucent Windows-style mini player widget anywhere over your workspace with quick transport controls and a mini frequency strip.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span>Opacity</span>
              <input
                type="range"
                min={45}
                max={96}
                value={floatingWidget.opacity}
                onChange={(e) =>
                  onUpdateFloating({ opacity: Number(e.target.value) })
                }
                className="w-24 accent-emerald-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateFloating({ enabled: !floatingWidget.enabled })
              }
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                floatingWidget.enabled
                  ? 'bg-white/15 text-white border border-white/25 hover:bg-white/20'
                  : `${palette.bgClass} ${palette.bgHoverClass} text-slate-950`
              }`}
            >
              {floatingWidget.enabled ? 'Hide Floating Widget' : 'Launch Floating Widget'}
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Dockable Widget Marketplace */}
      <section className="space-y-4 pt-2 border-t border-white/10">
        <div className="flex items-center gap-2">
          <LayoutGrid size={17} className={palette.textClass} />
          <h2 className="text-lg font-semibold text-white">Workspace Widget Modules</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {widgets.map((w) => {
            const info = WIDGET_CATALOG[w.id];
            return (
              <div
                key={w.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                  w.enabled
                    ? 'border-white/25 bg-white/10'
                    : 'border-white/10 bg-black/25'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="p-2 rounded-lg bg-white/10 text-slate-200">
                      {WIDGET_ICONS[w.id]}
                    </span>
                    <span className="text-xs text-slate-400">{info.category}</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{info.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {info.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWidget(w.id)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                    w.enabled
                      ? 'bg-white/15 hover:bg-rose-500/20 text-white hover:text-rose-200 border border-white/15'
                      : `${palette.bgClass} ${palette.bgHoverClass} text-slate-950`
                  }`}
                >
                  {w.enabled ? 'Remove from Dock' : 'Add to Dock'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
