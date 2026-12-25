import { useCallback, useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string | HTMLElement,
        config: {
          width?: string | number;
          height?: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayer }) => void;
            onStateChange?: (event: { data: number; target: YTPlayer }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getIframe: () => HTMLIFrameElement;
  destroy: () => void;
}

export interface UseYouTubePlayerResult {
  containerRef: React.RefObject<HTMLDivElement | null>;
  isReady: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  hasError: boolean;
  errorMessage: string | null;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (vol: number) => void;
  seekTo: (seconds: number) => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve();
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('Could not load YouTube IFrame API'));
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export function useYouTubePlayer(videoId: string): UseYouTubePlayerResult {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const userPausedRef = useRef(false);
  const pendingPlayRef = useRef(true);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(80);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startPlaybackNow = useCallback((p: YTPlayer | null) => {
    if (!p) return;
    try {
      p.unMute();
      p.setVolume(80);
      setIsMuted(false);
      p.playVideo();
    } catch {
      // ignore if browser blocks before user gesture
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeAPI()
      .then(() => {
        if (cancelled || !containerRef.current || !window.YT?.Player) return;

        const mountEl = document.createElement('div');
        containerRef.current.innerHTML = '';
        containerRef.current.appendChild(mountEl);

        playerRef.current = new window.YT.Player(mountEl, {
          width: '100%',
          height: '100%',
          videoId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            loop: 1,
            playlist: videoId,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const iframe = event.target.getIframe?.();
              if (iframe) {
                iframe.setAttribute(
                  'allow',
                  'autoplay; encrypted-media; picture-in-picture'
                );
              }

              setIsReady(true);
              setHasError(false);
              setErrorMessage(null);
              event.target.setVolume(80);
              const dur = event.target.getDuration();
              if (dur > 0) setDuration(dur);

              if (pendingPlayRef.current && !userPausedRef.current) {
                startPlaybackNow(event.target);
              }
            },
            onStateChange: (event) => {
              if (cancelled || !window.YT) return;
              const state = event.data;
              if (state === window.YT.PlayerState.PLAYING) {
                pendingPlayRef.current = false;
                setIsPlaying(true);
                setHasError(false);
                const dur = event.target.getDuration();
                if (dur > 0) setDuration(dur);
              } else if (
                state === window.YT.PlayerState.PAUSED ||
                state === window.YT.PlayerState.ENDED
              ) {
                setIsPlaying(false);
              }
            },
            onError: (event) => {
              if (cancelled) return;
              setHasError(true);
              setIsPlaying(false);
              if (event.data === 101 || event.data === 150) {
                setErrorMessage('Embedded playback is restricted for this video.');
              } else {
                setErrorMessage('Unable to play right now. Open on YouTube below.');
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setHasError(true);
          setErrorMessage('YouTube player could not load.');
        }
      });

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        playerRef.current = null;
      }
    };
  }, [videoId, startPlaybackNow]);

  // If browser autoplay policy blocked initial playback, automatically start on the very first user gesture anywhere on the page
  useEffect(() => {
    if (isPlaying || userPausedRef.current) return;

    const unlockOnGesture = () => {
      if (userPausedRef.current) return;
      pendingPlayRef.current = true;
      const p = playerRef.current;
      if (p && isReady) {
        startPlaybackNow(p);
      }
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('click', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('click', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [isPlaying, isReady, startPlaybackNow]);

  // Poll playback progress while playing
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        const ct = p.getCurrentTime();
        const dur = p.getDuration();
        if (Number.isFinite(ct)) setCurrentTime(ct);
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
      } catch {
        // ignore transient iframe errors
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const play = useCallback(() => {
    userPausedRef.current = false;
    pendingPlayRef.current = true;
    const p = playerRef.current;
    if (!p || !isReady) return;
    startPlaybackNow(p);
  }, [isReady, startPlaybackNow]);

  const pause = useCallback(() => {
    userPausedRef.current = true;
    pendingPlayRef.current = false;
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      p.pauseVideo();
    } catch {
      // ignore
    }
  }, [isReady]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  const toggleMute = useCallback(() => {
    const p = playerRef.current;
    if (!p || !isReady) return;
    try {
      if (p.isMuted()) {
        p.unMute();
        setIsMuted(false);
      } else {
        p.mute();
        setIsMuted(true);
      }
    } catch {
      // ignore
    }
  }, [isReady]);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(vol)));
      setVolumeState(clamped);
      const p = playerRef.current;
      if (!p || !isReady) return;
      try {
        p.setVolume(clamped);
        if (clamped === 0) {
          p.mute();
          setIsMuted(true);
        } else if (p.isMuted()) {
          p.unMute();
          setIsMuted(false);
        }
      } catch {
        // ignore
      }
    },
    [isReady]
  );

  const seekTo = useCallback(
    (seconds: number) => {
      setCurrentTime(seconds);
      const p = playerRef.current;
      if (!p || !isReady) return;
      try {
        p.seekTo(seconds, true);
      } catch {
        // ignore
      }
    },
    [isReady]
  );

  return {
    containerRef,
    isReady,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    hasError,
    errorMessage,
    play,
    pause,
    togglePlay,
    toggleMute,
    setVolume,
    seekTo,
  };
}
