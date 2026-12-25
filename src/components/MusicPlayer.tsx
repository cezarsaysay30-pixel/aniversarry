import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Music, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { anniversaryConfig } from '../data/configuration';
import { media } from '../data/memories';
import type { UseAudioPlayerResult } from '../hooks/useAudioPlayer';

interface MusicPlayerProps {
  player: UseAudioPlayerResult;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicPlayer({ player }: MusicPlayerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const progress =
    player.duration > 0
      ? Math.min(100, (player.currentTime / player.duration) * 100)
      : 0;

  return (
    <div className="fixed bottom-4 right-4 z-[60]">
      <AnimatePresence mode="wait">
        {!isOpen ? (
          <motion.button
            key="mini-trigger"
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            whileHover={{ scale: 1.07, y: -1 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsOpen(true)}
            aria-label="Open music controls"
            title={`${anniversaryConfig.song.title} — ${anniversaryConfig.song.artist}`}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8D6C4]/45 bg-gradient-to-b from-[#7C4454] to-[#572D3B] text-[#FFF9F5] shadow-[0_12px_28px_-8px_rgba(87,45,59,0.55),inset_0_1px_1px_rgba(255,249,245,0.28)] backdrop-blur-md transition-shadow hover:shadow-[0_14px_32px_-6px_rgba(113,61,76,0.65)] cursor-pointer"
          >
            {player.isPlaying ? (
              <div className="flex h-3.5 items-end gap-[2px]">
                <span
                  className="eq-bar w-[2px] h-full rounded-full bg-[#FFF8F5]"
                  style={{ ['--eq-dur' as string]: '0.75s', ['--eq-delay' as string]: '0s' }}
                />
                <span
                  className="eq-bar w-[2px] h-full rounded-full bg-[#F4DDE2]"
                  style={{ ['--eq-dur' as string]: '0.55s', ['--eq-delay' as string]: '0.18s' }}
                />
                <span
                  className="eq-bar w-[2px] h-full rounded-full bg-[#FFF1E9]"
                  style={{ ['--eq-dur' as string]: '0.85s', ['--eq-delay' as string]: '0.1s' }}
                />
              </div>
            ) : (
              <Music className="h-4 w-4 text-[#F4DDE2]" />
            )}
          </motion.button>
        ) : (
          <motion.div
            key="expanded-player"
            initial={{ opacity: 0, y: 14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-[calc(100vw-2rem)] max-w-[310px] overflow-hidden rounded-2xl border border-[#F4DDE2]/30 bg-[#492A35]/95 p-3.5 text-[#FFF8F5] shadow-[0_20px_50px_-16px_rgba(46,25,32,0.65)] backdrop-blur-xl"
          >
            <div className="flex items-center gap-3">
              {/* Album-art-style couple thumbnail + live audio visualizer */}
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#E8B9C4]/30 bg-[#713B4B]">
                <img
                  src={media.hero.src}
                  alt="Our song cover"
                  className="h-full w-full object-cover opacity-80"
                />
                {player.isPlaying && (
                  <div
                    aria-label="Music playing"
                    className="absolute inset-0 flex items-end justify-center gap-[2.5px] bg-[#492A35]/40 pb-2"
                  >
                    <span
                      className="eq-bar w-[2.5px] h-4 rounded-full bg-[#FFF8F5]"
                      style={{ ['--eq-dur' as string]: '0.75s', ['--eq-delay' as string]: '0s' }}
                    />
                    <span
                      className="eq-bar w-[2.5px] h-4 rounded-full bg-[#F4DDE2]"
                      style={{ ['--eq-dur' as string]: '0.55s', ['--eq-delay' as string]: '0.18s' }}
                    />
                    <span
                      className="eq-bar w-[2.5px] h-4 rounded-full bg-[#FFF1E9]"
                      style={{ ['--eq-dur' as string]: '0.85s', ['--eq-delay' as string]: '0.1s' }}
                    />
                    <span
                      className="eq-bar w-[2.5px] h-4 rounded-full bg-[#F4DDE2]"
                      style={{ ['--eq-dur' as string]: '0.65s', ['--eq-delay' as string]: '0.28s' }}
                    />
                  </div>
                )}
              </div>

              {/* Song Info */}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E8B9C4]/90">
                  {player.isPlaying
                    ? 'Now Playing'
                    : player.needsInteraction
                      ? 'Tap to Play'
                      : 'Our Song'}
                </p>
                <p className="truncate font-serif text-base leading-tight text-[#FFF8F5]">
                  {anniversaryConfig.song.title} — {anniversaryConfig.song.artist}
                </p>
              </div>

              {/* Play / Pause */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={player.togglePlay}
                aria-label={player.isPlaying ? 'Pause song' : 'Play song'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF8F5] text-[#492A35] shadow-sm transition-colors hover:bg-[#F4DDE2] cursor-pointer"
              >
                {player.isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </motion.button>

              {/* Hide / Collapse button */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Hide music player"
                title="Hide player"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#F4DDE2]/75 transition-colors hover:bg-white/10 hover:text-[#FFF8F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Seek Bar + Timestamps */}
            {!player.hasError ? (
              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 text-[10px] tabular-nums text-[#FFF1E9]/65">
                    {formatTime(player.currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={player.duration || 100}
                    value={player.currentTime}
                    onChange={(e) => player.seekTo(Number(e.target.value))}
                    aria-label="Seek song position"
                    className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[#FFF8F5]/20 accent-[#F4DDE2]"
                    style={{
                      background: `linear-gradient(to right, #E8B9C4 ${progress}%, rgba(255,248,245,0.18) ${progress}%)`,
                    }}
                  />
                  <span className="w-8 text-right text-[10px] tabular-nums text-[#FFF1E9]/65">
                    {formatTime(player.duration)}
                  </span>
                </div>

                {/* Mute + Volume */}
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={player.toggleMute}
                      aria-label={player.isMuted ? 'Unmute song' : 'Mute song'}
                      className="text-[#F4DDE2]/80 hover:text-[#FFF8F5] transition-colors cursor-pointer"
                    >
                      {player.isMuted || player.volume === 0 ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={player.isMuted ? 0 : player.volume}
                      onChange={(e) => player.setVolume(Number(e.target.value))}
                      aria-label="Volume"
                      className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-[#FFF8F5]/20 accent-[#E8B9C4]"
                    />
                  </div>

                  <span className="text-[10px] tracking-[0.18em] uppercase text-[#E8B9C4]/70">
                    ♡
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-2.5 text-center text-[11px] text-[#F4DDE2]/80">
                Audio unavailable — tap play to retry.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
