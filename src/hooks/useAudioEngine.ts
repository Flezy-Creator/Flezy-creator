import { useCallback, useEffect, useRef, useState } from 'react';
import { EQ_FREQUENCIES } from '../data/themes';
import type { EqSettings, RepeatMode, Track } from '../types';

interface YTPlayerInstance {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      width?: number | string;
      height?: number | string;
      host?: string;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: (e: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API failed to initialize'));
      }
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Failed to load YouTube API'));
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface UseAudioEngineOptions {
  eqSettings: EqSettings;
}

export function useAudioEngine({ eqSettings }: UseAudioEngineOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytInitPromiseRef = useRef<Promise<YTPlayerInstance> | null>(null);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [audioError, setAudioError] = useState<string | null>(null);

  const currentTrack: Track | null =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const isYouTubeActive = Boolean(currentTrack?.youtubeVideoId);

  // Refs for stable event callbacks
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const currentTrackRef = useRef(currentTrack);
  currentTrackRef.current = currentTrack;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const nextTrackRef = useRef<() => void>(() => {});
  const lastSeekAtRef = useRef(0);

  // Initialize hidden <audio> and hidden YT host element
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    audio.volume = 0.8;
    audioRef.current = audio;

    const ytDiv = document.createElement('div');
    ytDiv.id = 'vesper-yt-host';
    ytDiv.style.position = 'fixed';
    ytDiv.style.left = '-9999px';
    ytDiv.style.top = '-9999px';
    ytDiv.style.width = '240px';
    ytDiv.style.height = '180px';
    ytDiv.style.opacity = '0';
    ytDiv.style.pointerEvents = 'none';
    document.body.appendChild(ytDiv);
    ytHostRef.current = ytDiv;

    return () => {
      audio.pause();
      audio.src = '';
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      ytDiv.remove();
    };
  }, []);

  // Lazily wire Web Audio API graph on first direct audio playback
  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      try {
        const src = ctx.createMediaElementSource(audio);
        sourceNodeRef.current = src;

        const filters = EQ_FREQUENCIES.map((freq, idx) => {
          const filter = ctx.createBiquadFilter();
          filter.type =
            idx === 0
              ? 'lowshelf'
              : idx === EQ_FREQUENCIES.length - 1
                ? 'highshelf'
                : 'peaking';
          filter.frequency.value = freq;
          filter.Q.value = 1.0;
          filter.gain.value = eqSettings.bands[idx] ?? 0;
          return filter;
        });
        filtersRef.current = filters;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.82;
        analyserRef.current = analyser;

        let prev: AudioNode = src;
        for (const filter of filters) {
          prev.connect(filter);
          prev = filter;
        }
        prev.connect(analyser);
        analyser.connect(ctx.destination);
      } catch {
        // Fallback: native audio element continues cleanly
      }
    }

    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
  }, [eqSettings.bands]);

  // Lazily initialize hidden YouTube IFrame Player
  const ensureYouTubePlayer = useCallback(async (): Promise<YTPlayerInstance> => {
    if (ytPlayerRef.current) return ytPlayerRef.current;
    if (ytInitPromiseRef.current) return ytInitPromiseRef.current;

    ytInitPromiseRef.current = (async () => {
      const YT = await loadYouTubeIframeApi();
      const hostEl = ytHostRef.current;
      if (!hostEl) throw new Error('Player host missing');

      const inner = document.createElement('div');
      hostEl.innerHTML = '';
      hostEl.appendChild(inner);

      return await new Promise<YTPlayerInstance>((resolve) => {
        const player = new YT.Player(inner, {
          width: 240,
          height: 180,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              ytPlayerRef.current = e.target;
              e.target.setVolume(Math.round(volumeRef.current * 100));
              if (isMutedRef.current) e.target.mute();
              resolve(e.target);
            },
            onStateChange: (e) => {
              // Only react if current active track is YouTube
              if (!currentTrackRef.current?.youtubeVideoId) return;
              const state = e.data;
              if (state === 1) {
                setIsPlaying(true);
                setIsBuffering(false);
                setAudioError(null);
              } else if (state === 2) {
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (state === 3) {
                setIsBuffering(true);
              } else if (state === 0) {
                setIsPlaying(false);
                nextTrackRef.current();
              }
            },
            onError: () => {
              if (!currentTrackRef.current?.youtubeVideoId) return;
              setIsBuffering(false);
              setIsPlaying(false);
              setAudioError('This version cannot be embedded. Trying another track...');
              if (queueRef.current.length > 1) {
                setTimeout(() => nextTrackRef.current(), 700);
              }
            },
          },
        });
      });
    })();

    return ytInitPromiseRef.current;
  }, []);

  // Keep EQ filter gains synced with state
  useEffect(() => {
    filtersRef.current.forEach((filter, idx) => {
      filter.gain.value = eqSettings.bands[idx] ?? 0;
    });
  }, [eqSettings.bands]);

  // Poll YouTube player currentTime while active
  useEffect(() => {
    if (!isYouTubeActive || !isPlaying) return;
    const id = setInterval(() => {
      if (Date.now() - lastSeekAtRef.current < 800) return;
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const t = player.getCurrentTime();
        if (Number.isFinite(t) && t >= 0) {
          setCurrentTime(t);
        }
        const known = currentTrackRef.current?.duration ?? 0;
        if (known === 0) {
          const d = player.getDuration();
          if (Number.isFinite(d) && d > 1) setDuration(d);
        }
      } catch {
        // Ignore transient read errors
      }
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, isYouTubeActive]);

  // Play specific track index inside queue starting cleanly at 0:00
  const startPlaybackAt = useCallback(
    (targetQueue: Track[], index: number) => {
      const track = targetQueue[index];
      const audio = audioRef.current;
      if (!track) return;

      setAudioError(null);
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (track.youtubeVideoId) {
        // Pause direct HTMLAudioElement
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
        }
        const vid = track.youtubeVideoId;
        void ensureYouTubePlayer()
          .then((player) => {
            if (currentTrackRef.current?.youtubeVideoId !== vid) return;
            player.setVolume(Math.round(volumeRef.current * 100));
            if (isMutedRef.current) player.mute();
            else player.unMute();
            player.loadVideoById({ videoId: vid, startSeconds: 0 });
          })
          .catch(() => {
            setIsBuffering(false);
            setIsPlaying(false);
            setAudioError('Could not initialize global player.');
          });
      } else if (audio) {
        // Pause YouTube player
        try {
          ytPlayerRef.current?.pauseVideo();
        } catch {
          // Ignore
        }

        ensureAudioGraph();
        audio.pause();
        audio.src = track.streamUrl;
        audio.currentTime = 0;

        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setIsBuffering(false);
            const next = targetQueue[index + 1];
            if (next && !next.youtubeVideoId && next.streamUrl.startsWith('/api/')) {
              void fetch(next.streamUrl, {
                headers: { Range: 'bytes=0-1024' },
              }).catch(() => undefined);
            }
          })
          .catch(() => {
            setIsBuffering(false);
            setIsPlaying(false);
            setAudioError('Playback paused or stream blocked. Click play to retry.');
          });
      }
    },
    [ensureAudioGraph, ensureYouTubePlayer]
  );

  const playTrack = useCallback(
    (track: Track, contextList?: Track[]) => {
      const list = contextList && contextList.length > 0 ? contextList : [track];
      const idx = list.findIndex((t) => t.id === track.id);
      const nextQueue = idx >= 0 ? list : [track, ...list];
      const nextIdx = idx >= 0 ? idx : 0;
      setQueue(nextQueue);
      setCurrentIndex(nextIdx);
      currentTrackRef.current = nextQueue[nextIdx];
      startPlaybackAt(nextQueue, nextIdx);
    },
    [startPlaybackAt]
  );

  const playIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      setCurrentIndex(index);
      currentTrackRef.current = queue[index];
      startPlaybackAt(queue, index);
    },
    [queue, startPlaybackAt]
  );

  const togglePlayPause = useCallback(() => {
    const track = currentTrackRef.current;
    if (!track) return;

    if (track.youtubeVideoId) {
      const player = ytPlayerRef.current;
      if (!player) {
        startPlaybackAt(queueRef.current, currentIndexRef.current);
        return;
      }
      if (isPlaying) {
        player.pauseVideo();
        setIsPlaying(false);
      } else {
        player.playVideo();
        setIsPlaying(true);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    ensureAudioGraph();

    if (audio.paused) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioError(null);
        })
        .catch(() => {
          setAudioError('Unable to resume playback.');
        });
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [ensureAudioGraph, isPlaying, startPlaybackAt]);

  const pausePlayback = useCallback(() => {
    if (audioRef.current) audioRef.current.pause();
    try {
      ytPlayerRef.current?.pauseVideo();
    } catch {
      // Ignore
    }
    setIsPlaying(false);
  }, []);

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    if (q.length === 0) return;

    if (repeat === 'one') {
      startPlaybackAt(q, idx);
      return;
    }

    let nextIdx: number;
    if (shuffle && q.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * q.length);
      } while (nextIdx === idx);
    } else {
      nextIdx = idx + 1;
      if (nextIdx >= q.length) {
        if (repeat === 'all') {
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          setIsBuffering(false);
          return;
        }
      }
    }
    setCurrentIndex(nextIdx);
    currentTrackRef.current = q[nextIdx];
    startPlaybackAt(q, nextIdx);
  }, [repeat, shuffle, startPlaybackAt]);

  nextTrackRef.current = nextTrack;

  const prevTrack = useCallback(() => {
    const q = queueRef.current;
    const idx = currentIndexRef.current;
    if (q.length === 0) return;

    if (currentTime > 3) {
      if (currentTrackRef.current?.youtubeVideoId) {
        ytPlayerRef.current?.seekTo(0, true);
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
      }
      setCurrentTime(0);
      return;
    }

    const prevIdx =
      idx - 1 < 0 ? (repeat === 'all' ? q.length - 1 : 0) : idx - 1;
    setCurrentIndex(prevIdx);
    currentTrackRef.current = q[prevIdx];
    startPlaybackAt(q, prevIdx);
  }, [currentTime, repeat, startPlaybackAt]);

  const seekTo = useCallback((timeSec: number) => {
    if (!Number.isFinite(timeSec)) return;
    const maxDur = duration || currentTrackRef.current?.duration || timeSec;
    const clamped = Math.max(0, Math.min(timeSec, maxDur));

    if (currentTrackRef.current?.youtubeVideoId) {
      lastSeekAtRef.current = Date.now();
      ytPlayerRef.current?.seekTo(clamped, true);
      setCurrentTime(clamped);
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      audioRef.current.muted = clamped === 0;
    }
    try {
      if (ytPlayerRef.current) {
        ytPlayerRef.current.setVolume(Math.round(clamped * 100));
        if (clamped === 0) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      }
    } catch {
      // Ignore
    }
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
    try {
      if (ytPlayerRef.current) {
        if (nextMuted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      }
    } catch {
      // Ignore
    }
  }, [isMuted]);

  const addToQueue = useCallback((track: Track) => {
    setQueue((prev) => (prev.length === 0 ? [track] : [...prev, track]));
  }, []);

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => {
        const next = prev.filter((_, idx) => idx !== index);
        if (index < currentIndex) {
          setCurrentIndex((ci) => Math.max(0, ci - 1));
        } else if (index === currentIndex) {
          if (next.length === 0) {
            setCurrentIndex(-1);
            pausePlayback();
          } else {
            const clamped = Math.min(index, next.length - 1);
            setCurrentIndex(clamped);
            currentTrackRef.current = next[clamped];
            startPlaybackAt(next, clamped);
          }
        }
        return next;
      });
    },
    [currentIndex, pausePlayback, startPlaybackAt]
  );

  // Attach HTMLAudioElement listeners for direct audio tracks
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (currentTrackRef.current?.youtubeVideoId) return;
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      if (currentTrackRef.current?.youtubeVideoId) return;
      const known = currentTrackRef.current?.duration ?? 0;
      if (
        Number.isFinite(audio.duration) &&
        audio.duration > 1 &&
        (known === 0 || Math.abs(audio.duration - known) < 5)
      ) {
        setDuration(audio.duration);
      } else if (known > 0) {
        setDuration(known);
      }
      setIsBuffering(false);
    };
    const handleWaiting = () => {
      if (!currentTrackRef.current?.youtubeVideoId) setIsBuffering(true);
    };
    const handleCanPlay = () => {
      if (!currentTrackRef.current?.youtubeVideoId) setIsBuffering(false);
    };
    const handlePlaying = () => {
      if (currentTrackRef.current?.youtubeVideoId) return;
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const handlePause = () => {
      if (!currentTrackRef.current?.youtubeVideoId) setIsPlaying(false);
    };
    const handleEnded = () => {
      if (!currentTrackRef.current?.youtubeVideoId) nextTrackRef.current();
    };
    const handleError = () => {
      if (currentTrackRef.current?.youtubeVideoId || !audio.getAttribute('src')) return;
      setIsBuffering(false);
      setIsPlaying(false);
      setAudioError('Could not load this stream. Try another track.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Global keyboard shortcuts (Space, Left/Right seek, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        seekTo(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        seekTo(currentTime - 5);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime, seekTo, toggleMute, togglePlayPause]);

  return {
    queue,
    currentIndex,
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    audioError,
    analyser: isYouTubeActive ? null : analyserRef.current,
    playTrack,
    playIndex,
    togglePlayPause,
    pausePlayback,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    setShuffle,
    setRepeat,
    addToQueue,
    removeFromQueue,
  };
}
