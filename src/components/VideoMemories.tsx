import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { videoMemories, type VideoMemoryItem } from '../data/videoMemories';
import { MaskedHeading, MOTION } from '../lib/motion';
import { VideoPlaybackTracker } from '../lib/videoTracker';

export type MemoryVideo = VideoMemoryItem;

interface VideoMemoriesProps {
  visitorUuid?: string;
  sessionUuid?: string;
  onVideoPlay?: () => void;
  onVideoPauseOrEnd?: () => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Silent, muted in-view video preview so memories gently come alive
 * while keeping background music uninterrupted.
 */
function AmbientVideoPreview({
  src,
  poster,
  className = '',
}: {
  src: string;
  poster: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.play().catch(() => {});
          } else {
            el.pause();
          }
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      el.pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      className={className}
    />
  );
}

/**
 * Asymmetrical editorial grid layout presets for the 12 portrait memories.
 * Creates an intentional magazine spread rhythm (duos + staggered trios).
 */
function getEditorialSlotClass(index: number): {
  colClass: string;
  aspectClass: string;
} {
  const pattern = index % 7;
  switch (pattern) {
    case 0:
      // Large editorial left anchor
      return { colClass: 'lg:col-span-7', aspectClass: 'aspect-[4/5]' };
    case 1:
      // Offset companion right frame
      return { colClass: 'lg:col-span-5 lg:mt-24', aspectClass: 'aspect-[3/4]' };
    case 2:
      // Staggered trio left
      return { colClass: 'lg:col-span-4', aspectClass: 'aspect-[3/4]' };
    case 3:
      // Staggered trio center (offset down)
      return { colClass: 'lg:col-span-4 lg:mt-16', aspectClass: 'aspect-[4/5]' };
    case 4:
      // Staggered trio right
      return { colClass: 'lg:col-span-4 lg:mt-6', aspectClass: 'aspect-[3/4]' };
    case 5:
      // Reversed duo left (offset companion)
      return { colClass: 'lg:col-span-5 lg:mt-20', aspectClass: 'aspect-[3/4]' };
    case 6:
    default:
      // Reversed duo right (large editorial anchor)
      return { colClass: 'lg:col-span-7', aspectClass: 'aspect-[4/5]' };
  }
}

export function VideoMemories({
  visitorUuid,
  sessionUuid,
  onVideoPlay,
  onVideoPauseOrEnd,
}: VideoMemoriesProps) {
  // Feature our widescreen landscape video prominently; keep all remaining 12 as the editorial collection
  const featuredMemory =
    videoMemories.find((v) => v.orientation === 'landscape') ?? videoMemories[0];
  const collectionMemories = videoMemories.filter(
    (v) => v.id !== featuredMemory.id
  );

  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalStageRef = useRef<HTMLDivElement | null>(null);
  const trackerRef = useRef<VideoPlaybackTracker | null>(null);

  const [activeMemory, setActiveMemory] = useState<VideoMemoryItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const openMemory = useCallback(
    (memory: VideoMemoryItem) => {
      setActiveMemory(memory);
      setCurrentTime(0);
      setDuration(memory.durationSeconds);
      setIsBuffering(true);
      if (visitorUuid && sessionUuid) {
        trackerRef.current = new VideoPlaybackTracker(
          visitorUuid,
          sessionUuid,
          memory.id,
          memory.durationSeconds
        );
      } else {
        trackerRef.current = null;
      }
      onVideoPlay?.();
    },
    [onVideoPlay, sessionUuid, visitorUuid]
  );

  const closeModal = useCallback(() => {
    const vid = modalVideoRef.current;
    if (trackerRef.current) {
      trackerRef.current.flushOnClose(vid?.currentTime ?? 0);
      trackerRef.current = null;
    }
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    setActiveMemory(null);
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    onVideoPauseOrEnd?.();
  }, [onVideoPauseOrEnd]);

  // Autoplay the selected video immediately when the modal opens (triggered by direct user click)
  useEffect(() => {
    if (!activeMemory) return;
    const vid = modalVideoRef.current;
    if (!vid) return;

    vid.volume = volume;
    vid.muted = isMuted;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsBuffering(false);
        });
    }
  }, [activeMemory]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard Escape to close, Space to play/pause, and lock background scroll while modal is open
  useEffect(() => {
    if (!activeMemory) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        const vid = modalVideoRef.current;
        if (!vid) return;
        if (vid.paused) vid.play().catch(() => {});
        else vid.pause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeMemory, closeModal]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const togglePlay = () => {
    const vid = modalVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      onVideoPlay?.();
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const handleSeek = (val: number) => {
    const vid = modalVideoRef.current;
    if (!vid) return;
    vid.currentTime = val;
    setCurrentTime(val);
  };

  const toggleMute = () => {
    const vid = modalVideoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const vid = modalVideoRef.current;
    if (!vid) return;
    vid.volume = val;
    if (val === 0) {
      vid.muted = true;
      setIsMuted(true);
    } else if (vid.muted) {
      vid.muted = false;
      setIsMuted(false);
    }
  };

  const toggleFullscreen = () => {
    const el = modalStageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="movie"
      className="relative overflow-hidden bg-[#FFF9F5] py-28 sm:py-36 px-5 sm:px-8 text-[#49343A] border-t border-[#E8D6C4]/65"
    >
      {/* Soft blush editorial backdrop band behind upper section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-[#FAF0EB]/75 via-[#FFF9F5]/40 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* 2. EDITORIAL SECTION INTRODUCTION */}
        <div className="mx-auto mb-20 sm:mb-24 max-w-3xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal }}
            className="text-[11px] uppercase tracking-[0.32em] text-[#713D4C]/75"
          >
            CHAPTER 03 — OUR MEMORIES IN MOTION
          </motion.p>

          <h2 className="mt-4 font-serif text-5xl sm:text-6xl md:text-7xl font-light tracking-tight text-[#492A35]">
            <MaskedHeading delay={0.08}>Our Little Movie</MaskedHeading>
          </h2>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal, delay: 0.2 }}
            className="mt-5 font-serif text-xl sm:text-2xl font-light italic text-[#713D4C]/85"
          >
            Every little moment deserves its own place in my heart.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={MOTION.viewport}
            transition={{ duration: 0.8, delay: 0.32 }}
            className="mt-6 flex items-center justify-center gap-4"
          >
            <span className="h-px w-12 bg-[#D9AEB5]/80" />
            <span className="font-script text-xl text-[#713D4C]/75">
              a journal of moving memories ♡
            </span>
            <span className="h-px w-12 bg-[#D9AEB5]/80" />
          </motion.div>
        </div>

        {/* 3. FEATURED MEMORY — LARGE EDITORIAL PRESENTATION (~65% VIDEO / ~35% TEXT) */}
        <motion.article
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: MOTION.duration.section, ease: MOTION.ease.cinematic }}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 items-center"
        >
          {/* Prominent 65% Video Stage */}
          <div
            onClick={() => openMemory(featuredMemory)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openMemory(featuredMemory);
              }
            }}
            aria-label={`Watch featured memory: ${featuredMemory.title}`}
            className="group relative lg:col-span-8 overflow-hidden bg-[#F4E6E1] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#713D4C]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <AmbientVideoPreview
                src={featuredMemory.src}
                poster={featuredMemory.poster}
                className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.035]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#492A35]/15 transition-colors duration-500 group-hover:bg-[#492A35]/28"
              />

              {/* Subtle centered play button */}
              <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#FFF9F5]/80 bg-[#FFF9F5]/20 text-[#FFF9F5] backdrop-blur-md transition-all duration-400 group-hover:scale-110 group-hover:bg-[#713D4C]/85">
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </span>

              <span className="absolute bottom-4 right-4 bg-[#FFF9F5]/85 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#492A35] backdrop-blur-sm">
                {formatClock(featuredMemory.durationSeconds)}
              </span>
            </div>
          </div>

          {/* Editorial Text Column (~35%) */}
          <div className="lg:col-span-4 flex flex-col items-start text-left lg:pl-2">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#713D4C]/75">
              FEATURED MEMORY · NO. {featuredMemory.memoryNumber}
            </span>

            <div className="my-4 h-px w-12 bg-[#D9AEB5]" />

            <h3 className="font-serif text-3xl sm:text-4xl font-light text-[#492A35] leading-tight">
              {featuredMemory.title}
            </h3>

            <p className="mt-4 font-serif text-lg italic leading-relaxed text-[#49343A]/80">
              {featuredMemory.caption}
            </p>

            <button
              type="button"
              onClick={() => openMemory(featuredMemory)}
              className="group mt-7 inline-flex items-center gap-3 border-b border-[#713D4C]/40 pb-1.5 text-xs uppercase tracking-[0.24em] text-[#713D4C] transition-colors hover:border-[#492A35] hover:text-[#492A35] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:translate-x-0.5" />
              <span>Watch memory with sound</span>
            </button>
          </div>
        </motion.article>

        {/* Editorial Divider */}
        <div className="my-24 sm:my-28 flex items-center gap-6">
          <div className="h-px flex-1 bg-[#E8D6C4]" />
          <span className="font-script text-2xl text-[#713D4C]/65">♡</span>
          <div className="h-px flex-1 bg-[#E8D6C4]" />
        </div>

        {/* 4. THE MEMORY COLLECTION — ASYMMETRICAL EDITORIAL LAYOUT */}
        <div className="mb-16 sm:mb-20 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#713D4C]/70">
              Archive · {collectionMemories.length} Scenes
            </p>
            <h3 className="mt-2 font-serif text-4xl sm:text-5xl font-light text-[#492A35]">
              <MaskedHeading delay={0.05}>Little Moments, Forever.</MaskedHeading>
            </h3>
          </div>
          <p className="max-w-sm font-serif text-lg italic text-[#49343A]/75 sm:text-right">
            A collection of moments I never want to forget.
          </p>
        </div>

        {/* Controlled 12-Column Asymmetrical Magazine Grid */}
        <div className="grid grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-12 lg:gap-y-20 items-start">
          {collectionMemories.map((item, idx) => {
            const { colClass, aspectClass } = getEditorialSlotClass(idx);
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{
                  duration: MOTION.duration.image,
                  delay: (idx % 3) * 0.08,
                  ease: MOTION.ease.cinematic,
                }}
                onClick={() => openMemory(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openMemory(item);
                  }
                }}
                aria-label={`Watch Memory No. ${item.memoryNumber}: ${item.title}`}
                className={`group flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#713D4C] ${colClass}`}
              >
                {/* Clean borderless editorial portrait frame */}
                <div
                  className={`relative w-full overflow-hidden bg-[#F4E6E1] ${aspectClass}`}
                >
                  <AmbientVideoPreview
                    src={item.src}
                    poster={item.poster}
                    className="h-full w-full object-cover object-top transition-transform duration-1000 ease-out group-hover:scale-[1.04]"
                  />

                  {/* Soft veil on hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#492A35]/10 transition-colors duration-500 group-hover:bg-[#492A35]/28"
                  />

                  {/* Centered delicate play button */}
                  <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#FFF9F5]/80 bg-[#FFF9F5]/20 text-[#FFF9F5] opacity-85 backdrop-blur-md transition-all duration-400 group-hover:scale-110 group-hover:bg-[#713D4C]/85 group-hover:opacity-100">
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </span>

                  {/* Minimal duration stamp */}
                  <span className="absolute bottom-3.5 right-3.5 bg-[#FFF9F5]/85 px-2.5 py-0.5 text-[10px] tabular-nums tracking-[0.2em] text-[#492A35] backdrop-blur-sm">
                    {formatClock(item.durationSeconds)}
                  </span>
                </div>

                {/* Editorial Typography Beneath Each Frame */}
                <div className="mt-5 flex items-start gap-4">
                  <span className="pt-1 font-serif text-sm tracking-[0.2em] text-[#713D4C]/65">
                    {item.memoryNumber}
                  </span>
                  <div className="min-w-0 flex-1 border-t border-[#E8D6C4] pt-3">
                    <h4 className="font-serif text-2xl sm:text-[1.7rem] font-light text-[#492A35] transition-colors duration-300 group-hover:text-[#713D4C]">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 font-serif text-base italic leading-relaxed text-[#49343A]/75">
                      {item.caption}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* 8. CLOSING COMPOSITION */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: MOTION.duration.section, ease: MOTION.ease.cinematic }}
          className="mx-auto mt-28 sm:mt-32 max-w-2xl text-center"
        >
          <div className="mx-auto mb-8 h-12 w-px bg-[#D9AEB5]/80" />
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#713D4C]/75">
            SOME MOMENTS PASS...
          </p>
          <p className="mt-4 font-serif text-3xl sm:text-5xl font-light italic text-[#492A35] leading-snug">
            But the memories stay with us forever.
          </p>
        </motion.div>
      </div>

      {/* 5. INDEPENDENT CINEMATIC VIDEO MODAL */}
      <AnimatePresence>
        {activeMemory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={closeModal}
            role="dialog"
            aria-modal="true"
            aria-label={`Watching Memory No. ${activeMemory.memoryNumber}: ${activeMemory.title}`}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#211117]/92 p-4 sm:p-8 backdrop-blur-md"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close video player"
              className="absolute right-4 top-4 sm:right-7 sm:top-7 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-[#FFF9F5]/20 bg-[#FFF9F5]/10 text-[#FFF9F5] backdrop-blur-sm transition-colors hover:bg-[#FFF9F5]/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.div
              ref={modalStageRef}
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.36, ease: MOTION.ease.cinematic }}
              onClick={(e) => e.stopPropagation()}
              className={`relative flex flex-col overflow-hidden rounded-xl border border-[#F4DDE2]/20 bg-[#1B0D12] shadow-[0_36px_90px_rgba(0,0,0,0.85)] ${
                activeMemory.orientation === 'landscape'
                  ? 'w-full max-w-4xl'
                  : 'w-full max-w-[430px]'
              }`}
            >
              {/* Video canvas preserving exact aspect ratio */}
              <div className="relative flex items-center justify-center bg-black">
                <video
                  ref={modalVideoRef}
                  src={activeMemory.src}
                  poster={activeMemory.poster}
                  playsInline
                  preload="auto"
                  onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d) && d > 0) {
                      setDuration(d);
                      trackerRef.current?.setDuration(d);
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const t = e.currentTarget.currentTime;
                    setCurrentTime(t);
                    trackerRef.current?.onTimeUpdate(t);
                  }}
                  onPlay={(e) => {
                    setIsPlaying(true);
                    setIsBuffering(false);
                    trackerRef.current?.onPlay(e.currentTarget.currentTime);
                    onVideoPlay?.();
                  }}
                  onPause={(e) => {
                    setIsPlaying(false);
                    if (!e.currentTarget.ended) {
                      trackerRef.current?.onPause(e.currentTarget.currentTime);
                    }
                  }}
                  onEnded={(e) => {
                    setIsPlaying(false);
                    trackerRef.current?.onEnded(e.currentTarget.currentTime);
                  }}
                  onWaiting={() => setIsBuffering(true)}
                  onCanPlay={() => setIsBuffering(false)}
                  onClick={togglePlay}
                  className="max-h-[70vh] w-full object-contain cursor-pointer"
                />

                {!isPlaying && !isBuffering && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label="Play video"
                    className="absolute inset-0 flex items-center justify-center bg-[#1B0D12]/30 transition-colors hover:bg-[#1B0D12]/15 cursor-pointer"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#FFF9F5]/60 bg-[#713D4C]/85 text-[#FFF9F5] backdrop-blur-md">
                      <Play className="h-6 w-6 fill-current ml-1" />
                    </span>
                  </button>
                )}

                {isBuffering && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E8B9C4]/30 border-t-[#FFF9F5]" />
                  </div>
                )}
              </div>

              {/* Clean minimal controls & memory title */}
              <div className="border-t border-[#F4DDE2]/12 bg-[#26131A] px-5 py-4 text-[#FFF9F5]">
                <div className="mb-3 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#E8B9C4]/80">
                      MEMORY NO. {activeMemory.memoryNumber}
                    </span>
                    <h4 className="truncate font-serif text-xl font-light text-[#FFF9F5]">
                      {activeMemory.title}
                    </h4>
                  </div>
                  <span className="shrink-0 text-[11px] tabular-nums text-[#FFF1E9]/70">
                    {formatClock(currentTime)} / {formatClock(duration)}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="relative mb-3.5">
                  <div className="h-1.5 w-full rounded-full bg-[#FFF9F5]/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D9AEB5] to-[#FFF9F5]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={duration || 1}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    aria-label="Seek video"
                    className="absolute inset-0 -top-1.5 h-4 w-full cursor-pointer opacity-0"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Pause video' : 'Play video'}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF9F5] text-[#492A35] transition-transform hover:scale-105 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                      className="text-[#F4DDE2]/80 hover:text-[#FFF9F5] transition-colors cursor-pointer"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Video volume"
                      className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-[#FFF9F5]/25 accent-[#F4DDE2]"
                    />
                  </div>

                  <div className="flex items-center gap-3 min-w-0">
                    <p className="hidden sm:block truncate font-serif text-xs italic text-[#F4DDE2]/75">
                      {activeMemory.caption}
                    </p>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                      className="shrink-0 text-[#F4DDE2]/80 hover:text-[#FFF9F5] transition-colors cursor-pointer"
                    >
                      {isFullscreen ? (
                        <Minimize className="h-4 w-4" />
                      ) : (
                        <Maximize className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
