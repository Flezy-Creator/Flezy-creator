import type {
  AccentColorId,
  EqSettings,
  FloatingWidgetConfig,
  ThemePreset,
  ThemeSettings,
  WidgetId,
  WidgetItem,
} from '../types';

export const FEATURED_MIX_COVER = '/src/assets/images/cover_late_night_1796484157061.jpg';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'twilight_forest',
    name: 'Twilight Woods',
    description: 'Deep emerald dusk and misty indigo forest glow',
    backdropUrl: '/src/assets/images/theme_twilight_forest_1796484155699.jpg',
    baseBg: '#070f14',
    tintOverlay: 'from-emerald-950/65 via-[#070f14]/75 to-[#060a0e]/95',
    defaultAccent: 'emerald',
  },
  {
    id: 'midnight_ocean',
    name: 'Midnight Horizon',
    description: 'Calm nocturnal ocean waves under soft aurora light',
    backdropUrl: '/src/assets/images/theme_midnight_ocean_1796484157254.jpg',
    baseBg: '#060c14',
    tintOverlay: 'from-sky-950/60 via-[#070e17]/75 to-[#05080d]/95',
    defaultAccent: 'sky',
  },
  {
    id: 'vinyl_studio',
    name: 'Analog Studio',
    description: 'Warm walnut listening room with tube amplifier amber',
    backdropUrl: '/src/assets/images/theme_vinyl_studio_1796484156419.jpg',
    baseBg: '#100c09',
    tintOverlay: 'from-amber-950/55 via-[#120d0a]/75 to-[#090705]/95',
    defaultAccent: 'amber',
  },
  {
    id: 'alpine_mist',
    name: 'Alpine Dusk',
    description: 'Silver mist drifting across slate mountain peaks',
    backdropUrl: '/src/assets/images/theme_alpine_mist_1796484158780.jpg',
    baseBg: '#090d12',
    tintOverlay: 'from-slate-900/65 via-[#0a0f16]/75 to-[#06090d]/95',
    defaultAccent: 'silver',
  },
  {
    id: 'obsidian_clean',
    name: 'Obsidian Clean',
    description: 'Minimalist distraction-free deep charcoal canvas',
    backdropUrl: '',
    baseBg: '#090b0f',
    tintOverlay: 'from-neutral-950 via-[#090b0f] to-[#06080b]',
    defaultAccent: 'emerald',
  },
];

export const ACCENT_PALETTES: Record<
  AccentColorId,
  {
    label: string;
    primaryHex: string;
    bgClass: string;
    bgHoverClass: string;
    textClass: string;
    ringClass: string;
    softBgClass: string;
  }
> = {
  emerald: {
    label: 'Sage Emerald',
    primaryHex: '#10b981',
    bgClass: 'bg-emerald-500',
    bgHoverClass: 'hover:bg-emerald-400',
    textClass: 'text-emerald-400',
    ringClass: 'focus-visible:ring-emerald-400',
    softBgClass: 'bg-emerald-500/15',
  },
  sky: {
    label: 'Aurora Sky',
    primaryHex: '#38bdf8',
    bgClass: 'bg-sky-500',
    bgHoverClass: 'hover:bg-sky-400',
    textClass: 'text-sky-400',
    ringClass: 'focus-visible:ring-sky-400',
    softBgClass: 'bg-sky-500/15',
  },
  amber: {
    label: 'Tube Amber',
    primaryHex: '#f59e0b',
    bgClass: 'bg-amber-500',
    bgHoverClass: 'hover:bg-amber-400',
    textClass: 'text-amber-400',
    ringClass: 'focus-visible:ring-amber-400',
    softBgClass: 'bg-amber-500/15',
  },
  rose: {
    label: 'Crimson Rose',
    primaryHex: '#f43f5e',
    bgClass: 'bg-rose-500',
    bgHoverClass: 'hover:bg-rose-400',
    textClass: 'text-rose-400',
    ringClass: 'focus-visible:ring-rose-400',
    softBgClass: 'bg-rose-500/15',
  },
  silver: {
    label: 'Nordic Silver',
    primaryHex: '#e2e8f0',
    bgClass: 'bg-slate-200',
    bgHoverClass: 'hover:bg-white',
    textClass: 'text-slate-200',
    ringClass: 'focus-visible:ring-slate-300',
    softBgClass: 'bg-white/15',
  },
};

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  themeId: 'twilight_forest',
  dynamicAlbumBackdrop: true,
  accent: 'emerald',
  blurPx: 20,
  surfaceOpacity: 62,
  compactRows: false,
  showHeroBanner: true,
};

export const WIDGET_CATALOG: Record<
  WidgetId,
  {
    title: string;
    description: string;
    category: 'Playback' | 'Audio' | 'Utility';
  }
> = {
  now_playing: {
    title: 'Now Playing Card',
    description: 'Large artwork display with tactile quick playback controls.',
    category: 'Playback',
  },
  visualizer: {
    title: 'Live Spectrum Visualizer',
    description: 'Real-time 60fps frequency bars and waveform driven by audio.',
    category: 'Audio',
  },
  lyrics: {
    title: 'Synced Lyrics',
    description: 'Time-aligned lyrics with click-to-seek navigation.',
    category: 'Playback',
  },
  equalizer: {
    title: '5-Band Equalizer',
    description: 'Live Web Audio frequency shaping and acoustic presets.',
    category: 'Audio',
  },
  clock_focus: {
    title: 'Clock & Focus Timer',
    description: 'Desktop timepiece with optional auto-pause listening timer.',
    category: 'Utility',
  },
  queue: {
    title: 'Up Next Queue',
    description: 'Manage upcoming tracks and reorder your listening session.',
    category: 'Playback',
  },
};

export const DEFAULT_WIDGETS: WidgetItem[] = [
  { id: 'now_playing', enabled: true, expanded: true, order: 0 },
  { id: 'visualizer', enabled: true, expanded: true, order: 1 },
  { id: 'lyrics', enabled: true, expanded: true, order: 2 },
  { id: 'equalizer', enabled: false, expanded: true, order: 3 },
  { id: 'clock_focus', enabled: false, expanded: true, order: 4 },
  { id: 'queue', enabled: true, expanded: false, order: 5 },
];

export const DEFAULT_FLOATING_WIDGET: FloatingWidgetConfig = {
  enabled: false,
  x: 24,
  y: 96,
  opacity: 88,
  showVisualizer: true,
  compact: false,
};

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;
export const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '14k'] as const;

export const EQ_PRESETS: Record<string, [number, number, number, number, number]> = {
  Flat: [0, 0, 0, 0, 0],
  'Bass Boost': [6, 4, 0, 1, 2],
  'Vocal Clarity': [-2, -1, 3, 5, 2],
  'Late Night': [3, 1, 0, -2, -3],
  Club: [5, 3, -1, 3, 4],
};

export const DEFAULT_EQ: EqSettings = {
  preset: 'Flat',
  bands: [0, 0, 0, 0, 0],
};

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
