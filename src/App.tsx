import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Monitor, PanelRight, Search, SlidersHorizontal, Trash2, WifiOff } from 'lucide-react';
import { HeroBanner } from './components/HeroBanner';
import { MarketplaceView } from './components/MarketplaceView';
import { PlayerBar } from './components/PlayerBar';
import { PWAInstallButton } from './components/PWAInstallButton';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { WidgetDock } from './components/WidgetDock';
import { FloatingDesktopWidget } from './components/widgets/FloatingDesktopWidget';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  ACCENT_PALETTES,
  DEFAULT_EQ,
  DEFAULT_FLOATING_WIDGET,
  DEFAULT_THEME_SETTINGS,
  DEFAULT_WIDGETS,
  FEATURED_MIX_COVER,
  THEME_PRESETS,
} from './data/themes';
import { useAudioEngine } from './hooks/useAudioEngine';
import type {
  ActiveView,
  EqSettings,
  FloatingWidgetConfig,
  Playlist,
  ThemeSettings,
  Track,
  WidgetId,
  WidgetItem,
} from './types';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DISCOVER_GENRES = [
  { id: '', label: 'Top Hits' },
  { id: 'Pop', label: 'Pop' },
  { id: 'Hindi', label: 'Hindi' },
  { id: 'Punjabi', label: 'Punjabi' },
  { id: 'Electronic', label: 'Electronic' },
  { id: 'Hip-Hop/Rap', label: 'Hip-Hop' },
  { id: 'Lo-Fi', label: 'Lo-Fi' },
  { id: 'Alternative', label: 'Indie' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Persisted Customization States
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() =>
    loadStored('vesper_theme', DEFAULT_THEME_SETTINGS)
  );
  const [widgets, setWidgets] = useState<WidgetItem[]>(() =>
    loadStored('vesper_widgets', DEFAULT_WIDGETS)
  );
  const [floatingWidget, setFloatingWidget] = useState<FloatingWidgetConfig>(() =>
    loadStored('vesper_floating_widget', DEFAULT_FLOATING_WIDGET)
  );
  const [eqSettings, setEqSettings] = useState<EqSettings>(() =>
    loadStored('vesper_eq', DEFAULT_EQ)
  );
  const [dockOpen, setDockOpen] = useState<boolean>(() =>
    loadStored('vesper_dock_open', true)
  );

  // Persisted Library States
  const [likedTracks, setLikedTracks] = useState<Track[]>(() =>
    loadStored('vesper_liked', [])
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    loadStored('vesper_playlists', [
      {
        id: 'late_night_focus',
        name: 'Late Night Focus',
        description: 'Curated ad-free instrumental and chill electronics.',
        coverUrl: FEATURED_MIX_COVER,
        tracks: [],
        createdAt: Date.now(),
      },
    ])
  );

  // Catalog & Search States
  const [discoverGenre, setDiscoverGenre] = useState('');
  const [discoverTracks, setDiscoverTracks] = useState<Track[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchSort, setSearchSort] = useState<'relevance' | 'popular' | 'longest'>('relevance');
  const [searchTracks, setSearchTracks] = useState<Track[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  // Persist user settings to localStorage
  useEffect(() => {
    localStorage.setItem('vesper_theme', JSON.stringify(themeSettings));
  }, [themeSettings]);

  useEffect(() => {
    localStorage.setItem('vesper_widgets', JSON.stringify(widgets));
  }, [widgets]);

  useEffect(() => {
    localStorage.setItem('vesper_floating_widget', JSON.stringify(floatingWidget));
  }, [floatingWidget]);

  useEffect(() => {
    localStorage.setItem('vesper_eq', JSON.stringify(eqSettings));
  }, [eqSettings]);

  useEffect(() => {
    localStorage.setItem('vesper_dock_open', JSON.stringify(dockOpen));
  }, [dockOpen]);

  useEffect(() => {
    localStorage.setItem('vesper_liked', JSON.stringify(likedTracks));
  }, [likedTracks]);

  useEffect(() => {
    // Filter out ephemeral blob: URLs before persisting playlists
    const serializable = playlists.map((pl) => ({
      ...pl,
      tracks: pl.tracks.filter((t) => !t.streamUrl.startsWith('blob:')),
    }));
    localStorage.setItem('vesper_playlists', JSON.stringify(serializable));
  }, [playlists]);

  const audio = useAudioEngine({ eqSettings });
  const isOnline = useOnlineStatus();
  const activeTabKey = `${activeView}:${selectedPlaylistId ?? ''}`;

  // Fetch Discover feed when genre changes
  useEffect(() => {
    let cancelled = false;
    setDiscoverLoading(true);
    const url = discoverGenre
      ? `/api/discover?genre=${encodeURIComponent(discoverGenre)}`
      : '/api/discover';

    fetch(url)
      .then((res) => res.json())
      .then((data: { tracks?: Track[] }) => {
        if (!cancelled) {
          setDiscoverTracks(Array.isArray(data.tracks) ? data.tracks : []);
        }
      })
      .catch(() => {
        if (!cancelled) setDiscoverTracks([]);
      })
      .finally(() => {
        if (!cancelled) setDiscoverLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [discoverGenre]);

  // Debounced Search API
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchTracks([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    const timer = setTimeout(() => {
      fetch(
        `/api/search?q=${encodeURIComponent(q)}&sort=${encodeURIComponent(searchSort)}`
      )
        .then((res) => res.json())
        .then((data: { tracks?: Track[] }) => {
          if (!cancelled) {
            setSearchTracks(Array.isArray(data.tracks) ? data.tracks : []);
          }
        })
        .catch(() => {
          if (!cancelled) setSearchTracks([]);
        })
        .finally(() => {
          if (!cancelled) setSearchLoading(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, searchSort]);

  const likedIds = useMemo(
    () => new Set(likedTracks.map((t) => t.id)),
    [likedTracks]
  );

  const toggleLike = useCallback(
    (track: Track) => {
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        if (exists) {
          showToast(`Removed "${track.title}" from Liked Songs`);
          return prev.filter((t) => t.id !== track.id);
        }
        showToast(`Saved "${track.title}" to Liked Songs`);
        return [track, ...prev];
      });
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    (name: string) => {
      const id = `pl_${Date.now()}`;
      const newPl: Playlist = {
        id,
        name,
        description: 'Custom ad-free playlist',
        coverUrl: FEATURED_MIX_COVER,
        tracks: [],
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [...prev, newPl]);
      setActiveView('playlist');
      setSelectedPlaylistId(id);
      showToast(`Created playlist "${name}"`);
    },
    [showToast]
  );

  const addToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      setPlaylists((prev) =>
        prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.tracks.some((t) => t.id === track.id)) return pl;
          return {
            ...pl,
            coverUrl: track.artwork || pl.coverUrl,
            tracks: [...pl.tracks, track],
          };
        })
      );
      showToast(`Added "${track.title}" to playlist`);
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      setActiveView('home');
      setSelectedPlaylistId(null);
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const handleImportFiles = useCallback(
    (files: FileList) => {
      const imported: Track[] = Array.from(files).map((file, idx) => {
        const cleanName = file.name.replace(/\.[^/.]+$/, '');
        return {
          id: `local_${Date.now()}_${idx}_${file.name}`,
          title: cleanName,
          artist: 'Local Library',
          album: 'Imported Audio',
          artwork: FEATURED_MIX_COVER,
          duration: 0,
          streamUrl: URL.createObjectURL(file),
          genre: 'Local File',
          source: 'local',
          provider: 'Local',
        };
      });

      if (imported.length === 0) return;

      setPlaylists((prev) => {
        const existing = prev.find((p) => p.id === 'local_imports');
        if (existing) {
          return prev.map((p) =>
            p.id === 'local_imports'
              ? { ...p, tracks: [...imported, ...p.tracks] }
              : p
          );
        }
        return [
          ...prev,
          {
            id: 'local_imports',
            name: 'Local Files',
            description: 'Audio files imported from your device.',
            coverUrl: FEATURED_MIX_COVER,
            tracks: imported,
            createdAt: Date.now(),
          },
        ];
      });

      setActiveView('playlist');
      setSelectedPlaylistId('local_imports');
      audio.playTrack(imported[0], imported);
      showToast(`Imported ${imported.length} local audio file${imported.length > 1 ? 's' : ''}`);
    },
    [audio, showToast]
  );

  // Widget Management
  const toggleWidgetEnabled = useCallback((id: WidgetId) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w))
    );
  }, []);

  const toggleWidgetExpanded = useCallback((id: WidgetId) => {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, expanded: !w.expanded } : w))
    );
  }, []);

  const moveWidget = useCallback((id: WidgetId, dir: 'up' | 'down') => {
    setWidgets((prev) => {
      const active = [...prev]
        .filter((w) => w.enabled)
        .sort((a, b) => a.order - b.order);
      const idx = active.findIndex((w) => w.id === id);
      if (idx < 0) return prev;
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= active.length) return prev;

      const tempOrder = active[idx].order;
      active[idx] = { ...active[idx], order: active[swapIdx].order };
      active[swapIdx] = { ...active[swapIdx], order: tempOrder };

      const orderMap = new Map(active.map((w) => [w.id, w.order]));
      return prev.map((w) =>
        orderMap.has(w.id) ? { ...w, order: orderMap.get(w.id)! } : w
      );
    });
  }, []);

  const resetAllCustomization = useCallback(() => {
    setThemeSettings(DEFAULT_THEME_SETTINGS);
    setWidgets(DEFAULT_WIDGETS);
    setFloatingWidget(DEFAULT_FLOATING_WIDGET);
    setEqSettings(DEFAULT_EQ);
    setDockOpen(true);
    showToast('Restored default theme and widgets');
  }, [showToast]);

  // Active Theme & Glass Style
  const activePreset = useMemo(
    () =>
      THEME_PRESETS.find((t) => t.id === themeSettings.themeId) ||
      THEME_PRESETS[0],
    [themeSettings.themeId]
  );
  const palette = ACCENT_PALETTES[themeSettings.accent];

  const dynamicBackdropUrl =
    themeSettings.dynamicAlbumBackdrop && audio.currentTrack?.artwork
      ? audio.currentTrack.artwork
      : activePreset.backdropUrl;

  const glassSurfaceStyle: React.CSSProperties = {
    backgroundColor: `rgba(11, 15, 22, ${themeSettings.surfaceOpacity / 100})`,
    backdropFilter: `blur(${themeSettings.blurPx}px)`,
    WebkitBackdropFilter: `blur(${themeSettings.blurPx}px)`,
  };

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === selectedPlaylistId) || null,
    [playlists, selectedPlaylistId]
  );

  const playContextAll = (tracks: Track[], shuffleFirst = false) => {
    if (tracks.length === 0) return;
    if (shuffleFirst) {
      audio.setShuffle(true);
      const rand = tracks[Math.floor(Math.random() * tracks.length)];
      audio.playTrack(rand, tracks);
    } else {
      audio.playTrack(tracks[0], tracks);
    }
  };

  return (
    <div
      style={{ backgroundColor: activePreset.baseBg }}
      className="relative h-screen w-screen overflow-hidden text-slate-100 flex flex-col p-2.5 sm:p-3 gap-2.5 sm:gap-3"
    >
      {/* Dynamic Atmospheric Wallpaper Layer */}
      {dynamicBackdropUrl && (
        <img
          src={dynamicBackdropUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="fixed inset-0 w-full h-full object-cover scale-105 transition-all duration-700 pointer-events-none select-none"
        />
      )}
      <div
        className={`fixed inset-0 bg-gradient-to-br ${activePreset.tintOverlay} pointer-events-none`}
      />

      {/* Main Workspace Row */}
      <div className="relative z-10 flex-1 min-h-0 flex gap-2.5 sm:gap-3">
        <Sidebar
          activeView={activeView}
          selectedPlaylistId={selectedPlaylistId}
          playlists={playlists}
          likedCount={likedTracks.length}
          accent={themeSettings.accent}
          surfaceStyle={glassSurfaceStyle}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onNavigate={(view, playlistId = null) => {
            setActiveView(view);
            setSelectedPlaylistId(playlistId);
          }}
          onCreatePlaylist={createPlaylist}
          onImportFiles={handleImportFiles}
        />

        {/* Center Main Viewport */}
        <main
          style={glassSurfaceStyle}
          className="flex-1 min-w-0 h-full rounded-2xl border border-white/10 flex flex-col overflow-hidden"
        >
          {/* Top Search & Action Bar */}
          <header className="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 border-b border-white/10">
            <div className="flex items-center gap-3 flex-1 max-w-xl">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded-xl bg-white/10 text-slate-200 hover:text-white"
              >
                <Menu size={18} />
              </button>

              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim()) setActiveView('search');
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (val.trim() && activeView !== 'search') {
                      setActiveView('search');
                    }
                  }}
                  placeholder="Search any song, artist, or genre..."
                  className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-black/35 border border-white/10 text-white placeholder:text-slate-400 focus:outline-none focus:border-white/30"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton />

              <button
                type="button"
                onClick={() =>
                  setFloatingWidget((f) => ({ ...f, enabled: !f.enabled }))
                }
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  floatingWidget.enabled
                    ? `${palette.softBgClass} border-white/25 ${palette.textClass}`
                    : 'bg-white/8 border-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <Monitor size={14} />
                <span>Mini Widget</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('studio')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'studio'
                    ? `${palette.bgClass} text-slate-950`
                    : 'bg-white/10 hover:bg-white/15 text-white border border-white/10'
                }`}
              >
                <SlidersHorizontal size={14} />
                <span>Customize</span>
              </button>

              {!dockOpen && (
                <button
                  type="button"
                  onClick={() => setDockOpen(true)}
                  aria-label="Open widget dock"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/15 text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <PanelRight size={14} />
                  <span>Widgets</span>
                </button>
              )}
            </div>
          </header>

          {/* Scrollable View Body with Smooth Motion-Blue Tab Transition */}
          <div className="relative flex-1 overflow-y-auto overflow-x-hidden">
            {/* Motion-Blue ambient sweep triggered on every tab change */}
            <motion.div
              key={`blue-sweep-${activeTabKey}`}
              initial={{ opacity: 0.9, y: -24, scale: 0.96 }}
              animate={{ opacity: 0.22, y: 0, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.28),rgba(37,99,235,0.10)_50%,transparent_80%)]"
            />

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTabKey}
                initial={{ opacity: 0, y: 10, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 min-h-full"
              >
            {activeView === 'home' && (
              <div className="p-4 sm:p-6 space-y-6">
                {/* Genre Filter Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {DISCOVER_GENRES.map((g) => {
                    const active = discoverGenre === g.id;
                    return (
                      <button
                        key={g.id || 'trending'}
                        type="button"
                        onClick={() => setDiscoverGenre(g.id)}
                        className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'text-white font-semibold'
                            : 'bg-white/8 text-slate-300 hover:bg-white/14 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="discover-genre-pill"
                            transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                            className="absolute inset-0 rounded-lg bg-sky-500/25 border border-sky-400/40 shadow-[0_0_14px_rgba(56,189,248,0.25)] pointer-events-none"
                          />
                        )}
                        <span className="relative z-10">{g.label}</span>
                      </button>
                    );
                  })}
                </div>

                {themeSettings.showHeroBanner && (
                  <HeroBanner
                    title={
                      discoverGenre
                        ? `${discoverGenre} Mix`
                        : audio.currentTrack
                          ? audio.currentTrack.title
                          : 'Evening Soundscape'
                    }
                    subtitle={
                      audio.currentTrack
                        ? `${audio.currentTrack.artist} · ${audio.currentTrack.album}`
                        : 'Zero ads · Full-length tracks starting from 0:00'
                    }
                    artwork={
                      audio.currentTrack?.artwork || discoverTracks[0]?.artwork
                    }
                    trackCount={discoverTracks.length}
                    isPlayingCurrentContext={
                      audio.isPlaying &&
                      discoverTracks.some((t) => t.id === audio.currentTrack?.id)
                    }
                    accent={themeSettings.accent}
                    onPlayAll={() => {
                      if (
                        audio.currentTrack &&
                        discoverTracks.some((t) => t.id === audio.currentTrack?.id)
                      ) {
                        audio.togglePlayPause();
                      } else {
                        playContextAll(discoverTracks, false);
                      }
                    }}
                    onShufflePlay={() => playContextAll(discoverTracks, true)}
                  />
                )}

                <section className="space-y-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-lg font-semibold text-white">
                      {discoverGenre ? `${discoverGenre} Releases` : 'Popular & Trending'}
                    </h2>
                    <span className="text-xs text-slate-400">
                      Ad-free instant playback
                    </span>
                  </div>

                  <TrackList
                    tracks={discoverTracks}
                    currentTrackId={audio.currentTrack?.id ?? null}
                    isPlaying={audio.isPlaying}
                    likedIds={likedIds}
                    playlists={playlists}
                    accent={themeSettings.accent}
                    compact={themeSettings.compactRows}
                    loading={discoverLoading}
                    emptyMessage="Unable to load tracks right now. Try searching above or importing local audio."
                    onPlayTrack={(t) => audio.playTrack(t, discoverTracks)}
                    onTogglePlayPause={audio.togglePlayPause}
                    onToggleLike={toggleLike}
                    onAddToQueue={(t) => {
                      audio.addToQueue(t);
                      showToast(`Queued "${t.title}"`);
                    }}
                    onAddToPlaylist={addToPlaylist}
                  />
                </section>
              </div>
            )}

            {activeView === 'search' && (
              <div className="p-4 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-white">
                      {searchQuery.trim()
                        ? `Results for "${searchQuery.trim()}"`
                        : 'Search Any Song'}
                    </h1>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Streams full-length songs from the beginning with zero ads.
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
                    {(
                      [
                        { id: 'relevance', label: 'Best Match' },
                        { id: 'popular', label: 'Most Played' },
                        { id: 'longest', label: 'Longest' },
                      ] as const
                    ).map((tab) => {
                      const active = searchSort === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSearchSort(tab.id)}
                          className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="search-source-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute inset-0 rounded-lg bg-sky-500/25 border border-sky-400/35 pointer-events-none"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <TrackList
                  tracks={searchTracks}
                  currentTrackId={audio.currentTrack?.id ?? null}
                  isPlaying={audio.isPlaying}
                  likedIds={likedIds}
                  playlists={playlists}
                  accent={themeSettings.accent}
                  compact={themeSettings.compactRows}
                  loading={searchLoading}
                  emptyMessage={
                    searchQuery.trim()
                      ? `No songs matched "${searchQuery}". Try another artist or song title.`
                      : 'Type a song title, artist, or genre in the search bar above.'
                  }
                  onPlayTrack={(t) => audio.playTrack(t, searchTracks)}
                  onTogglePlayPause={audio.togglePlayPause}
                  onToggleLike={toggleLike}
                  onAddToQueue={(t) => {
                    audio.addToQueue(t);
                    showToast(`Queued "${t.title}"`);
                  }}
                  onAddToPlaylist={addToPlaylist}
                />
              </div>
            )}

            {activeView === 'library' && (
              <div className="p-4 sm:p-6 space-y-6">
                <HeroBanner
                  title="Liked Songs"
                  subtitle="Your saved ad-free tracks synced locally in your browser."
                  artwork={likedTracks[0]?.artwork || FEATURED_MIX_COVER}
                  trackCount={likedTracks.length}
                  isPlayingCurrentContext={
                    audio.isPlaying &&
                    likedTracks.some((t) => t.id === audio.currentTrack?.id)
                  }
                  accent={themeSettings.accent}
                  onPlayAll={() => playContextAll(likedTracks, false)}
                  onShufflePlay={() => playContextAll(likedTracks, true)}
                />

                <TrackList
                  tracks={likedTracks}
                  currentTrackId={audio.currentTrack?.id ?? null}
                  isPlaying={audio.isPlaying}
                  likedIds={likedIds}
                  playlists={playlists}
                  accent={themeSettings.accent}
                  compact={themeSettings.compactRows}
                  emptyMessage="Tap the heart icon on any song to save it here."
                  onPlayTrack={(t) => audio.playTrack(t, likedTracks)}
                  onTogglePlayPause={audio.togglePlayPause}
                  onToggleLike={toggleLike}
                  onAddToQueue={(t) => {
                    audio.addToQueue(t);
                    showToast(`Queued "${t.title}"`);
                  }}
                  onAddToPlaylist={addToPlaylist}
                />
              </div>
            )}

            {activeView === 'playlist' && activePlaylist && (
              <div className="p-4 sm:p-6 space-y-6">
                <div className="relative">
                  <HeroBanner
                    title={activePlaylist.name}
                    subtitle={activePlaylist.description}
                    artwork={
                      activePlaylist.tracks[0]?.artwork || activePlaylist.coverUrl
                    }
                    trackCount={activePlaylist.tracks.length}
                    isPlayingCurrentContext={
                      audio.isPlaying &&
                      activePlaylist.tracks.some(
                        (t) => t.id === audio.currentTrack?.id
                      )
                    }
                    accent={themeSettings.accent}
                    onPlayAll={() => playContextAll(activePlaylist.tracks, false)}
                    onShufflePlay={() =>
                      playContextAll(activePlaylist.tracks, true)
                    }
                  />
                  {activePlaylist.id !== 'late_night_focus' && (
                    <button
                      type="button"
                      onClick={() => deletePlaylist(activePlaylist.id)}
                      aria-label="Delete playlist"
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 size={14} />
                      <span>Delete Playlist</span>
                    </button>
                  )}
                </div>

                <TrackList
                  tracks={activePlaylist.tracks}
                  currentTrackId={audio.currentTrack?.id ?? null}
                  isPlaying={audio.isPlaying}
                  likedIds={likedIds}
                  playlists={playlists}
                  accent={themeSettings.accent}
                  compact={themeSettings.compactRows}
                  emptyMessage="This playlist is empty. Click + on any track to add songs here."
                  onPlayTrack={(t) => audio.playTrack(t, activePlaylist.tracks)}
                  onTogglePlayPause={audio.togglePlayPause}
                  onToggleLike={toggleLike}
                  onAddToQueue={(t) => {
                    audio.addToQueue(t);
                    showToast(`Queued "${t.title}"`);
                  }}
                  onAddToPlaylist={addToPlaylist}
                />
              </div>
            )}

            {activeView === 'studio' && (
              <MarketplaceView
                themeSettings={themeSettings}
                widgets={widgets}
                floatingWidget={floatingWidget}
                onUpdateTheme={(next) =>
                  setThemeSettings((prev) => ({ ...prev, ...next }))
                }
                onToggleWidget={toggleWidgetEnabled}
                onUpdateFloating={(next) =>
                  setFloatingWidget((prev) => ({ ...prev, ...next }))
                }
                onResetDefaults={resetAllCustomization}
              />
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        {/* Right Customizable Widget Dock */}
        {dockOpen && (
          <div className="hidden md:block h-full">
            <WidgetDock
              widgets={widgets}
              surfaceStyle={glassSurfaceStyle}
              accent={themeSettings.accent}
              currentTrack={audio.currentTrack}
              isPlaying={audio.isPlaying}
              currentTime={audio.currentTime}
              duration={audio.duration}
              isLiked={
                audio.currentTrack ? likedIds.has(audio.currentTrack.id) : false
              }
              analyser={audio.analyser}
              eqSettings={eqSettings}
              queue={audio.queue}
              currentIndex={audio.currentIndex}
              onToggleExpand={toggleWidgetExpanded}
              onRemoveWidget={toggleWidgetEnabled}
              onMoveWidget={moveWidget}
              onOpenStudio={() => setActiveView('studio')}
              onTogglePlay={audio.togglePlayPause}
              onNext={audio.nextTrack}
              onPrev={audio.prevTrack}
              onToggleLike={toggleLike}
              onSeek={audio.seekTo}
              onChangeEq={setEqSettings}
              onPausePlayback={audio.pausePlayback}
              onSelectQueueIndex={audio.playIndex}
              onRemoveQueueIndex={audio.removeFromQueue}
            />
          </div>
        )}
      </div>

      {/* Bottom Playback Bar */}
      <div className="relative z-10">
        <PlayerBar
          track={audio.currentTrack}
          isPlaying={audio.isPlaying}
          isBuffering={audio.isBuffering}
          currentTime={audio.currentTime}
          duration={audio.duration}
          volume={audio.volume}
          isMuted={audio.isMuted}
          shuffle={audio.shuffle}
          repeat={audio.repeat}
          isLiked={
            audio.currentTrack ? likedIds.has(audio.currentTrack.id) : false
          }
          dockOpen={dockOpen}
          floatingEnabled={floatingWidget.enabled}
          accent={themeSettings.accent}
          surfaceStyle={glassSurfaceStyle}
          onTogglePlay={audio.togglePlayPause}
          onNext={audio.nextTrack}
          onPrev={audio.prevTrack}
          onSeek={audio.seekTo}
          onVolumeChange={audio.setVolume}
          onToggleMute={audio.toggleMute}
          onToggleShuffle={() => audio.setShuffle((s) => !s)}
          onCycleRepeat={() =>
            audio.setRepeat((r) =>
              r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'
            )
          }
          onToggleLike={toggleLike}
          onToggleDock={() => setDockOpen((d) => !d)}
          onToggleFloating={() =>
            setFloatingWidget((f) => ({ ...f, enabled: !f.enabled }))
          }
        />
      </div>

      {/* Draggable Floating Desktop Widget */}
      <FloatingDesktopWidget
        config={floatingWidget}
        track={audio.currentTrack}
        isPlaying={audio.isPlaying}
        currentTime={audio.currentTime}
        duration={audio.duration}
        accent={themeSettings.accent}
        analyser={audio.analyser}
        onUpdateConfig={(next) =>
          setFloatingWidget((prev) => ({ ...prev, ...next }))
        }
        onTogglePlay={audio.togglePlayPause}
        onNext={audio.nextTrack}
        onPrev={audio.prevTrack}
        onSeek={audio.seekTo}
      />

      {/* Ephemeral Toast / Error / Offline Feedback */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-24 right-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/90 text-xs font-semibold text-slate-950 shadow-xl backdrop-blur-lg"
        >
          <WifiOff size={14} />
          <span>Offline mode — Local audio &amp; cached library active</span>
        </div>
      )}

      {(toast || audio.audioError) && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900/95 border border-white/15 text-xs font-medium text-white shadow-xl backdrop-blur-lg"
        >
          {audio.audioError || toast}
        </div>
      )}
    </div>
  );
}
