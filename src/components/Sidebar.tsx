import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  FolderUp,
  Heart,
  Home,
  ListMusic,
  Palette,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { ACCENT_PALETTES } from '../data/themes';
import type { AccentColorId, ActiveView, Playlist } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  selectedPlaylistId: string | null;
  playlists: Playlist[];
  likedCount: number;
  accent: AccentColorId;
  surfaceStyle: React.CSSProperties;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (view: ActiveView, playlistId?: string | null) => void;
  onCreatePlaylist: (name: string) => void;
  onImportFiles: (files: FileList) => void;
}

export function Sidebar({
  activeView,
  selectedPlaylistId,
  playlists,
  likedCount,
  accent,
  surfaceStyle,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  onCreatePlaylist,
  onImportFiles,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const palette = ACCENT_PALETTES[accent];

  const handleSubmitPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewName('');
    setCreating(false);
  };

  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'home', label: 'Discover', icon: <Home size={17} /> },
    { id: 'search', label: 'Search', icon: <Search size={17} /> },
    { id: 'library', label: 'Liked Songs', icon: <Heart size={17} /> },
    { id: 'studio', label: 'Theme & Widgets', icon: <Palette size={17} /> },
  ];

  const renderSidebarContent = (layoutScope: 'desktop' | 'mobile') => (
    <aside
      style={surfaceStyle}
      className="w-64 shrink-0 h-full rounded-2xl border border-white/10 flex flex-col overflow-hidden"
    >
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <span className="font-display text-lg font-bold tracking-tight text-white">
          Vesper
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X size={16} />
        </button>
      </div>

      {/* Primary Nav */}
      <nav aria-label="Main navigation" className="p-3 space-y-1">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id, null);
                onCloseMobile();
              }}
              className={`relative w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/6'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`sidebar-active-${layoutScope}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-sky-500/25 via-blue-500/15 to-sky-400/5 border border-sky-400/35 shadow-[0_0_20px_rgba(56,189,248,0.2)] pointer-events-none"
                />
              )}
              <span className="relative z-10 flex items-center gap-3 min-w-0">
                <span className={active ? 'text-sky-300' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'library' && (
                <span className="relative z-10 text-xs font-mono tabular-nums text-slate-400">
                  {likedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Playlists */}
      <div className="flex-1 flex flex-col min-h-0 border-t border-white/10 mt-1">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-semibold text-slate-300">Playlists</span>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            aria-label="New playlist"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Plus size={15} />
          </button>
        </div>

        {creating && (
          <form onSubmit={handleSubmitPlaylist} className="px-3 pb-2.5 flex gap-1.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Playlist name..."
              autoFocus
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg bg-black/40 border border-white/15 text-white placeholder:text-slate-500 focus:outline-none focus:border-white/40"
            />
            <button
              type="submit"
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg text-slate-950 ${palette.bgClass}`}
            >
              Add
            </button>
          </form>
        )}

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {playlists.map((pl) => {
            const active =
              activeView === 'playlist' && selectedPlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  onNavigate('playlist', pl.id);
                  onCloseMobile();
                }}
                className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/6'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`sidebar-active-${layoutScope}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-sky-500/25 via-blue-500/15 to-sky-400/5 border border-sky-400/35 shadow-[0_0_20px_rgba(56,189,248,0.2)] pointer-events-none"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <ListMusic
                    size={15}
                    className={active ? 'text-sky-300 shrink-0' : 'text-slate-400 shrink-0'}
                  />
                  <span className="text-xs font-medium truncate">{pl.name}</span>
                </span>
                <span className="relative z-10 text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                  {pl.tracks.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Local Audio Import */}
      <div className="p-3 border-t border-white/10">
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportFiles(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
        >
          <FolderUp size={15} />
          <span>Import Local Audio</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{renderSidebarContent('desktop')}</div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-3 flex">
          {renderSidebarContent('mobile')}
        </div>
      )}
    </>
  );
}
