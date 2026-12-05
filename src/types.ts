export type TrackSource = 'full' | 'preview' | 'local';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  duration: number; // seconds
  streamUrl: string;
  youtubeVideoId?: string;
  genre: string;
  source: TrackSource;
  provider: 'Global' | 'Audius' | 'JioSaavn' | 'Local';
  plays?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  tracks: Track[];
  createdAt: number;
}

export type WidgetId =
  | 'now_playing'
  | 'lyrics'
  | 'visualizer'
  | 'equalizer'
  | 'clock_focus'
  | 'queue';

export interface WidgetItem {
  id: WidgetId;
  enabled: boolean;
  expanded: boolean;
  order: number;
}

export interface FloatingWidgetConfig {
  enabled: boolean;
  x: number;
  y: number;
  opacity: number;
  showVisualizer: boolean;
  compact: boolean;
}

export type AccentColorId = 'emerald' | 'sky' | 'amber' | 'rose' | 'silver';

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  backdropUrl: string;
  baseBg: string;
  tintOverlay: string;
  defaultAccent: AccentColorId;
}

export interface ThemeSettings {
  themeId: string;
  dynamicAlbumBackdrop: boolean;
  accent: AccentColorId;
  blurPx: number;
  surfaceOpacity: number;
  compactRows: boolean;
  showHeroBanner: boolean;
}

export type VisualizerStyle = 'bars' | 'wave' | 'mirror';

export interface EqSettings {
  preset: string;
  bands: [number, number, number, number, number]; // dB for 60, 230, 910, 3600, 14000 Hz
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface LyricsResponse {
  found: boolean;
  synced: LyricLine[];
  plain: string | null;
  trackName?: string;
  artistName?: string;
}

export type ActiveView = 'home' | 'search' | 'library' | 'playlist' | 'studio';
export type RepeatMode = 'off' | 'all' | 'one';
