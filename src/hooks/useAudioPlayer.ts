import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseAudioPlayerResult {
  isReady: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  hasError: boolean;
  needsInteraction: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setVolume: (vol: number) => void;
  seekTo: (seconds: number) => void;
}

export function useAudioPlayer(src: string): UseAudioPlayerResult {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(80);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  const attemptPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || userPausedRef.current) return;
    audio.muted = false;
    setIsMuted(false);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
          setHasError(false);
        })
        .catch(() => {
          // Browser autoplay policy blocked unmuted playback before first interaction
          setNeedsInteraction(true);
          setIsPlaying(false);
        });
    }
  }, []);

  useEffect(() => {
    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.8;
    audioRef.current = audio;

    const onLoadedMetadata = () => {
      setIsReady(true);
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    const onPlay = () => {
      setIsPlaying(true);
      setNeedsInteraction(false);
    };
    const onPause = () => {
      setIsPlaying(false);
    };
    const onError = () => {
      setHasError(true);
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);

    // Attempt immediate automatic playback as soon as the site opens
    attemptPlay();

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audioRef.current = null;
    };
  }, [src, attemptPlay]);

  // If browser blocked autoplay on load, automatically unlock & start on the very first click, tap, or keypress
  useEffect(() => {
    if (!needsInteraction || userPausedRef.current) return;

    const unlock = () => {
      if (userPausedRef.current) return;
      attemptPlay();
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [needsInteraction, attemptPlay]);

  const play = useCallback(() => {
    userPausedRef.current = false;
    attemptPlay();
  }, [attemptPlay]);

  const pause = useCallback(() => {
    userPausedRef.current = true;
    audioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    setVolumeState(clamped);
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = clamped / 100;
    if (clamped === 0) {
      audio.muted = true;
      setIsMuted(true);
    } else if (audio.muted) {
      audio.muted = false;
      setIsMuted(false);
    }
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setCurrentTime(seconds);
  }, []);

  return {
    isReady,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    hasError,
    needsInteraction,
    play,
    pause,
    togglePlay,
    toggleMute,
    setVolume,
    seekTo,
  };
}
