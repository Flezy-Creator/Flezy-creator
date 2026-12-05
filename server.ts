import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Readable } from 'stream';
import type { ReadableStream as WebReadableStream } from 'stream/web';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface NormalizedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  duration: number;
  streamUrl: string;
  youtubeVideoId?: string;
  genre: string;
  source: 'full';
  provider: 'Global' | 'Audius' | 'JioSaavn';
  plays?: number;
}

// Caches for fast direct audio startup
const audiusStreamCache = new Map<string, { url: string; expiresAt: number }>();
const saavnEncCache = new Map<string, string>();
const saavnStreamCache = new Map<string, { url: string; expiresAt: number }>();
const STREAM_CACHE_TTL_MS = 15 * 60 * 1000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function resolveAudiusStreamUrl(trackId: string): Promise<string> {
  const cached = audiusStreamCache.get(trackId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const endpoint = `https://api.audius.co/v1/tracks/${encodeURIComponent(trackId)}/stream`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
    });
    const location = res.headers.get('location');
    if (res.body) {
      await res.body.cancel().catch(() => undefined);
    }
    if (location) {
      audiusStreamCache.set(trackId, {
        url: location,
        expiresAt: Date.now() + STREAM_CACHE_TTL_MS,
      });
      return location;
    }
    return endpoint;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveSaavnStreamUrl(songId: string): Promise<string | null> {
  const cached = saavnStreamCache.get(songId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  let enc = saavnEncCache.get(songId);
  if (!enc) {
    const details = (await fetchJsonWithTimeout(
      `https://www.jiosaavn.com/api.php?__call=song.getDetails&_format=json&_marker=0&pids=${encodeURIComponent(songId)}`,
      5000
    )) as Record<string, { encrypted_media_url?: string }>;
    enc = details?.[songId]?.encrypted_media_url;
    if (enc) saavnEncCache.set(songId, enc);
  }

  if (!enc) return null;

  const authJson = (await fetchJsonWithTimeout(
    `https://www.jiosaavn.com/api.php?__call=song.generateAuthToken&url=${encodeURIComponent(enc)}&bitrate=320&api_version=4&_format=json&_marker=0`,
    5000
  )) as { auth_url?: string };

  const authUrl = authJson?.auth_url;
  if (!authUrl) return null;

  let finalUrl = authUrl;
  try {
    const headRes = await fetch(authUrl, { method: 'GET', redirect: 'manual' });
    const loc = headRes.headers.get('location');
    if (headRes.body) await headRes.body.cancel().catch(() => undefined);
    if (loc) finalUrl = loc;
  } catch {
    // Fallback to signed authUrl
  }

  saavnStreamCache.set(songId, {
    url: finalUrl,
    expiresAt: Date.now() + STREAM_CACHE_TTL_MS,
  });
  return finalUrl;
}

function prefetchDirectTracks(tracks: NormalizedTrack[]): void {
  const top = tracks.filter((t) => t.provider !== 'Global').slice(0, 6);
  for (const t of top) {
    if (t.provider === 'Audius') {
      const rawId = t.id.replace(/^audius_/, '');
      if (!audiusStreamCache.has(rawId)) {
        void resolveAudiusStreamUrl(rawId).catch(() => undefined);
      }
    } else if (t.provider === 'JioSaavn') {
      const rawId = t.id.replace(/^saavn_/, '');
      if (!saavnStreamCache.has(rawId)) {
        void resolveSaavnStreamUrl(rawId).catch(() => undefined);
      }
    }
  }
}

function mapPipedMusicTrack(item: Record<string, unknown>, genreLabel = 'Global'): NormalizedTrack | null {
  const url = typeof item.url === 'string' ? item.url : '';
  const match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  const videoId = match?.[1];
  const title = typeof item.title === 'string' ? item.title.trim() : null;
  if (!videoId || !title) return null;

  const duration = typeof item.duration === 'number' ? Math.round(item.duration) : 0;
  // Individual full songs only (exclude short clips and 1-hour mixes)
  if (duration < 45 || duration > 660) return null;

  const artist =
    typeof item.uploaderName === 'string' && item.uploaderName
      ? item.uploaderName.replace(/\s*-\s*Topic$/i, '').trim()
      : 'Artist';

  return {
    id: `yt_${videoId}`,
    title: decodeHtmlEntities(title),
    artist: decodeHtmlEntities(artist),
    album: 'Global Catalog',
    artwork: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    duration,
    streamUrl: '',
    youtubeVideoId: videoId,
    genre: genreLabel,
    source: 'full',
    provider: 'Global',
    plays: typeof item.views === 'number' && item.views > 0 ? item.views : undefined,
  };
}

function mapAudiusTrack(item: Record<string, unknown>): NormalizedTrack | null {
  const id = typeof item.id === 'string' ? item.id : null;
  const title = typeof item.title === 'string' ? item.title : null;
  if (!id || !title) return null;

  const duration = typeof item.duration === 'number' ? Math.round(item.duration) : 0;
  if (duration < 45 || duration > 660) return null;

  const user = (item.user ?? {}) as Record<string, unknown>;
  const artist =
    typeof user.name === 'string'
      ? user.name
      : typeof user.handle === 'string'
        ? user.handle
        : 'Independent Artist';

  const artworkObj = (item.artwork ?? {}) as Record<string, unknown>;
  const artwork =
    (typeof artworkObj['480x480'] === 'string' && artworkObj['480x480']) ||
    (typeof artworkObj['1000x1000'] === 'string' && artworkObj['1000x1000']) ||
    (typeof artworkObj['150x150'] === 'string' && artworkObj['150x150']) ||
    '';

  const genre = typeof item.genre === 'string' && item.genre ? item.genre : 'Electronic';
  const plays = typeof item.play_count === 'number' ? item.play_count : undefined;

  return {
    id: `audius_${id}`,
    title: decodeHtmlEntities(title),
    artist: decodeHtmlEntities(artist),
    album: typeof item.mood === 'string' && item.mood ? `${item.mood} Single` : 'Full Release',
    artwork,
    duration,
    streamUrl: `/api/stream/audius/${encodeURIComponent(id)}`,
    genre,
    source: 'full',
    provider: 'Audius',
    plays,
  };
}

function mapSaavnTrack(item: Record<string, unknown>): NormalizedTrack | null {
  const id = typeof item.id === 'string' ? item.id : null;
  const rawTitle = typeof item.song === 'string' ? item.song : null;
  const enc = typeof item.encrypted_media_url === 'string' ? item.encrypted_media_url : null;
  if (!id || !rawTitle || !enc) return null;

  const title = decodeHtmlEntities(rawTitle);
  if (/karaoke/i.test(title)) return null;

  const duration = Number(item.duration);
  if (!Number.isFinite(duration) || duration < 45 || duration > 660) return null;

  saavnEncCache.set(id, enc);

  const rawArtist =
    typeof item.primary_artists === 'string' && item.primary_artists
      ? item.primary_artists
      : typeof item.singers === 'string' && item.singers
        ? item.singers
        : 'Artist';
  const rawAlbum = typeof item.album === 'string' && item.album ? item.album : 'Single';
  const rawImage = typeof item.image === 'string' ? item.image : '';
  const artwork = rawImage ? rawImage.replace('150x150', '500x500') : '';
  const plays = item.play_count ? Number(item.play_count) : undefined;

  return {
    id: `saavn_${id}`,
    title,
    artist: decodeHtmlEntities(rawArtist),
    album: decodeHtmlEntities(rawAlbum),
    artwork,
    duration: Math.round(duration),
    streamUrl: `/api/stream/saavn/${encodeURIComponent(id)}`,
    genre: typeof item.language === 'string' && item.language ? item.language : 'Pop',
    source: 'full',
    provider: 'JioSaavn',
    plays: Number.isFinite(plays) ? plays : undefined,
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function pipeAudioResponse(
  upstreamUrl: string,
  req: Request,
  res: Response
): Promise<void> {
  const forwardHeaders: Record<string, string> = {};
  if (typeof req.headers.range === 'string') {
    forwardHeaders.Range = req.headers.range;
  }

  const upstream = await fetch(upstreamUrl, {
    headers: forwardHeaders,
    redirect: 'follow',
  });

  if (!upstream.ok && upstream.status !== 206) {
    res.status(upstream.status).json({ error: 'Audio stream unavailable' });
    return;
  }

  res.status(upstream.status);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
  res.setHeader(
    'Content-Type',
    upstream.headers.get('content-type') || 'audio/mpeg'
  );
  res.setHeader('Cache-Control', 'public, max-age=600');
  const contentLength = upstream.headers.get('content-length');
  if (contentLength) res.setHeader('Content-Length', contentLength);
  const contentRange = upstream.headers.get('content-range');
  if (contentRange) res.setHeader('Content-Range', contentRange);
  res.flushHeaders();

  if (!upstream.body) {
    res.end();
    return;
  }

  const nodeStream = Readable.fromWeb(upstream.body as unknown as WebReadableStream);
  req.on('close', () => {
    nodeStream.destroy();
  });
  nodeStream.on('error', () => {
    if (!res.headersSent) res.status(502);
    res.end();
  });
  nodeStream.pipe(res);
}

function parseLrc(lrcText: string): Array<{ time: number; text: string }> {
  const lines = lrcText.split(/\r?\n/);
  const result: Array<{ time: number; text: string }> = [];
  const regex = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/;

  for (const line of lines) {
    const match = regex.exec(line.trim());
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const msRaw = match[3] || '0';
    const ms = Number(msRaw.padEnd(3, '0').slice(0, 3));
    const time = min * 60 + sec + ms / 1000;
    const text = match[4].trim();
    if (text) {
      result.push({ time, text });
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

function dedupeAndMerge(lists: NormalizedTrack[][]): NormalizedTrack[] {
  const seen = new Set<string>();
  const merged: NormalizedTrack[] = [];
  const maxLen = Math.max(...lists.map((l) => l.length), 0);

  for (let i = 0; i < maxLen; i++) {
    for (const list of lists) {
      const item = list[i];
      if (!item) continue;
      const key = `${item.title.toLowerCase()}::${item.artist.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

const GENRE_GLOBAL_QUERIES: Record<string, string> = {
  '': 'top billboard global hits official song',
  Pop: 'top pop songs taylor swift the weeknd dua lipa',
  Hindi: 'top hindi bollywood hits arijit singh',
  Punjabi: 'top punjabi hits diljit dosanjh ap dhillon',
  Electronic: 'daft punk calvin harris electronic dance hits',
  'Hip-Hop/Rap': 'kendrick lamar drake travis scott hip hop',
  'Lo-Fi': 'lofi hip hop chill beats instrumental',
  Alternative: 'tame impala arctic monkeys indie rock hits',
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // Discover trending full-length tracks across Global Music + JioSaavn + Audius
  app.get('/api/discover', async (req: Request, res: Response) => {
    const genre = typeof req.query.genre === 'string' ? req.query.genre : '';
    try {
      const globalQuery =
        GENRE_GLOBAL_QUERIES[genre] || `${genre} top hits song`;
      const globalUrl = `https://api.piped.private.coffee/search?q=${encodeURIComponent(globalQuery)}&filter=music_songs`;

      const audiusUrl =
        genre && genre !== 'Top Hits'
          ? `https://api.audius.co/v1/tracks/trending?genre=${encodeURIComponent(genre)}&limit=18`
          : 'https://api.audius.co/v1/tracks/trending?limit=18';

      const saavnUrl =
        !genre || genre === 'Top Hits'
          ? 'https://www.jiosaavn.com/api.php?__call=playlist.getDetails&_format=json&_marker=0&listid=1134548194'
          : `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&n=20&q=${encodeURIComponent(genre + ' hits')}`;

      const [globalRes, saavnRes, audiusRes] = await Promise.allSettled([
        fetchJsonWithTimeout(globalUrl, 6500),
        fetchJsonWithTimeout(saavnUrl, 6000),
        fetchJsonWithTimeout(audiusUrl, 6000),
      ]);

      const globalTracks: NormalizedTrack[] = [];
      if (globalRes.status === 'fulfilled') {
        const items = (globalRes.value as { items?: Record<string, unknown>[] })?.items;
        if (Array.isArray(items)) {
          for (const item of items) {
            const mapped = mapPipedMusicTrack(item, genre || 'Pop');
            if (mapped) globalTracks.push(mapped);
          }
        }
      }

      const saavnTracks: NormalizedTrack[] = [];
      if (saavnRes.status === 'fulfilled') {
        const payload = saavnRes.value as {
          songs?: Record<string, unknown>[];
          results?: Record<string, unknown>[];
        };
        const rawList = Array.isArray(payload?.songs)
          ? payload.songs
          : Array.isArray(payload?.results)
            ? payload.results
            : [];
        for (const item of rawList) {
          const mapped = mapSaavnTrack(item);
          if (mapped) saavnTracks.push(mapped);
        }
      }

      const audiusTracks: NormalizedTrack[] = [];
      if (audiusRes.status === 'fulfilled') {
        const data = (audiusRes.value as { data?: Record<string, unknown>[] })?.data;
        if (Array.isArray(data)) {
          for (const item of data) {
            const mapped = mapAudiusTrack(item);
            if (mapped) audiusTracks.push(mapped);
          }
        }
      }

      const tracks = dedupeAndMerge([globalTracks, saavnTracks, audiusTracks]);
      prefetchDirectTracks(tracks);

      res.json({ tracks });
    } catch {
      res.status(500).json({ error: 'Failed to load discovery feed', tracks: [] });
    }
  });

  // Global full-song search across YouTube Music catalog + JioSaavn + Audius
  app.get('/api/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';

    if (!q) {
      res.json({ tracks: [] });
      return;
    }

    try {
      const [globalRes, saavnRes, audiusRes] = await Promise.allSettled([
        fetchJsonWithTimeout(
          `https://api.piped.private.coffee/search?q=${encodeURIComponent(q)}&filter=music_songs`,
          6500
        ),
        fetchJsonWithTimeout(
          `https://www.jiosaavn.com/api.php?__call=search.getResults&_format=json&_marker=0&n=20&q=${encodeURIComponent(q)}`,
          6000
        ),
        fetchJsonWithTimeout(
          `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=18`,
          6000
        ),
      ]);

      const globalTracks: NormalizedTrack[] = [];
      if (globalRes.status === 'fulfilled') {
        const items = (globalRes.value as { items?: Record<string, unknown>[] })?.items;
        if (Array.isArray(items)) {
          for (const item of items) {
            const mapped = mapPipedMusicTrack(item, 'Global');
            if (mapped) globalTracks.push(mapped);
          }
        }
      }

      const saavnTracks: NormalizedTrack[] = [];
      if (saavnRes.status === 'fulfilled') {
        const results = (saavnRes.value as { results?: Record<string, unknown>[] })?.results;
        if (Array.isArray(results)) {
          for (const item of results) {
            const mapped = mapSaavnTrack(item);
            if (mapped) saavnTracks.push(mapped);
          }
        }
      }

      const audiusTracks: NormalizedTrack[] = [];
      if (audiusRes.status === 'fulfilled') {
        const data = (audiusRes.value as { data?: Record<string, unknown>[] })?.data;
        if (Array.isArray(data)) {
          for (const item of data) {
            const mapped = mapAudiusTrack(item);
            if (mapped) audiusTracks.push(mapped);
          }
        }
      }

      // Prioritize exact global matches first, then JioSaavn & Audius
      const tracks = dedupeAndMerge([globalTracks, saavnTracks, audiusTracks]);

      if (sort === 'popular') {
        tracks.sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
      } else if (sort === 'longest') {
        tracks.sort((a, b) => b.duration - a.duration);
      }

      prefetchDirectTracks(tracks);

      res.json({ tracks });
    } catch {
      res.status(500).json({ error: 'Search failed', tracks: [] });
    }
  });

  // Real-time synced LRC lyrics lookup
  app.get('/api/lyrics', async (req: Request, res: Response) => {
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
    const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';

    if (!title) {
      res.json({ found: false, synced: [], plain: null });
      return;
    }

    try {
      const cleanTitle = title.replace(/\s*\(.*?\)\s*/g, ' ').trim();
      const query = artist ? `${artist} ${cleanTitle}` : cleanTitle;
      const data = (await fetchJsonWithTimeout(
        `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`,
        5000
      )) as Array<{
        trackName?: string;
        artistName?: string;
        syncedLyrics?: string;
        plainLyrics?: string;
      }>;

      if (Array.isArray(data) && data.length > 0) {
        const best =
          data.find((d) => Boolean(d.syncedLyrics)) ||
          data.find((d) => Boolean(d.plainLyrics)) ||
          data[0];
        const synced = best.syncedLyrics ? parseLrc(best.syncedLyrics) : [];
        res.json({
          found: synced.length > 0 || Boolean(best.plainLyrics),
          synced,
          plain: best.plainLyrics || null,
          trackName: best.trackName,
          artistName: best.artistName,
        });
        return;
      }

      res.json({ found: false, synced: [], plain: null });
    } catch {
      res.json({ found: false, synced: [], plain: null });
    }
  });

  // Fast cached Audius full-track stream proxy
  app.get('/api/stream/audius/:id', async (req: Request, res: Response) => {
    const trackId = req.params.id;
    if (!trackId || !/^[a-zA-Z0-9_-]+$/.test(trackId)) {
      res.status(400).json({ error: 'Invalid track ID' });
      return;
    }

    try {
      const resolvedUrl = await resolveAudiusStreamUrl(trackId);
      await pipeAudioResponse(resolvedUrl, req, res);
    } catch {
      audiusStreamCache.delete(trackId);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to stream audio' });
      }
    }
  });

  // Fast cached JioSaavn 320kbps full-track stream proxy
  app.get('/api/stream/saavn/:id', async (req: Request, res: Response) => {
    const songId = req.params.id;
    if (!songId || !/^[a-zA-Z0-9_-]+$/.test(songId)) {
      res.status(400).json({ error: 'Invalid song ID' });
      return;
    }

    try {
      const resolvedUrl = await resolveSaavnStreamUrl(songId);
      if (!resolvedUrl) {
        res.status(404).json({ error: 'Stream unavailable' });
        return;
      }
      await pipeAudioResponse(resolvedUrl, req, res);
    } catch {
      saavnStreamCache.delete(songId);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to stream audio' });
      }
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vesper music server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
