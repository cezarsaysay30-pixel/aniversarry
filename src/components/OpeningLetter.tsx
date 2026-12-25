import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Heart } from 'lucide-react';
import { anniversaryConfig } from '../data/configuration';
import { MOTION } from '../lib/motion';

interface OpeningLetterProps {
  onOpenEnvelope: () => void;
  onEnterSite: () => void;
}

type EnvelopeState = 'CLOSED' | 'OPENING' | 'OPENED';
type OpeningStep = 'idle' | 'unseal' | 'flap' | 'slide' | 'done';

const PETALS = [
  { left: '7%', size: 15, dur: '21s', delay: '0s', sway: '30px', color: '#E8C5CC', opacity: 0.48 },
  { left: '25%', size: 12, dur: '24s', delay: '4.2s', sway: '-24px', color: '#D9AEB5', opacity: 0.4 },
  { left: '48%', size: 14, dur: '22s', delay: '8.5s', sway: '22px', color: '#E8D6C4', opacity: 0.42 },
  { left: '72%', size: 16, dur: '19s', delay: '2.0s', sway: '-32px', color: '#E8C5CC', opacity: 0.46 },
  { left: '88%', size: 13, dur: '25s', delay: '6.8s', sway: '20px', color: '#D9AEB5', opacity: 0.4 },
];

const MOTES = [
  { left: '15%', top: '24%', size: 3.5, dur: '10s', delay: '0s' },
  { left: '82%', top: '26%', size: 4, dur: '12s', delay: '1.6s' },
  { left: '26%', top: '74%', size: 3, dur: '9s', delay: '0.8s' },
  { left: '75%', top: '70%', size: 3.5, dur: '11s', delay: '2.4s' },
];

function BotanicalSprig({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 220"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M14 204 C48 158, 92 114, 174 44"
        stroke="#713D4C"
        strokeOpacity="0.22"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M52 162 C44 134, 54 108, 78 96 C74 124, 68 144, 52 162 Z"
        stroke="#713D4C"
        strokeOpacity="0.2"
        fill="#D9AEB5"
        fillOpacity="0.16"
        strokeWidth="0.9"
      />
      <path
        d="M84 128 C110 124, 134 114, 150 96 C126 94, 102 106, 84 128 Z"
        stroke="#713D4C"
        strokeOpacity="0.2"
        fill="#E8D6C4"
        fillOpacity="0.2"
        strokeWidth="0.9"
      />
      <path
        d="M112 98 C106 74, 114 54, 132 42 C132 64, 126 84, 112 98 Z"
        stroke="#713D4C"
        strokeOpacity="0.2"
        fill="#D9AEB5"
        fillOpacity="0.15"
        strokeWidth="0.9"
      />
      <path
        d="M138 74 C158 72, 178 66, 194 54 C174 50, 154 58, 138 74 Z"
        stroke="#713D4C"
        strokeOpacity="0.18"
        fill="#E8D6C4"
        fillOpacity="0.18"
        strokeWidth="0.9"
      />
      <circle cx="178" cy="40" r="3.2" fill="#D9AEB5" fillOpacity="0.45" />
      <circle cx="96" cy="144" r="2" fill="#E8D6C4" fillOpacity="0.55" />
    </svg>
  );
}

export function OpeningLetter({
  onOpenEnvelope,
  onEnterSite,
}: OpeningLetterProps) {
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>('CLOSED');
  const [step, setStep] = useState<OpeningStep>('idle');
  const [flapBehind, setFlapBehind] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const isClosed = envelopeState === 'CLOSED';
  const isOpened = envelopeState === 'OPENED';
  const isFlapRotated = step === 'flap' || step === 'slide' || step === 'done';
  const isLetterSliding = step === 'slide';

  const handleOpen = () => {
    if (envelopeState !== 'CLOSED') return;

    // Start background music immediately inside the direct click gesture
    onOpenEnvelope();

    // State -> OPENING, Step A: Unseal
    setEnvelopeState('OPENING');
    setStep('unseal');

    // Step B: Rotate top flap open around its top hinge
    timersRef.current.push(
      window.setTimeout(() => {
        setStep('flap');
      }, 380)
    );

    // Drop flap z-index behind the letter cleanly at the 90deg midpoint
    timersRef.current.push(
      window.setTimeout(() => {
        setFlapBehind(true);
      }, 780)
    );

    // Step C: Slide letter vertically upward out from behind the front pocket
    timersRef.current.push(
      window.setTimeout(() => {
        setStep('slide');
      }, 1060)
    );

    // Step D: State -> OPENED, letter settles cleanly above the open envelope & expands
    timersRef.current.push(
      window.setTimeout(() => {
        setStep('done');
        setEnvelopeState('OPENED');
      }, 1920)
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.02,
        transition: { duration: 0.95, ease: MOTION.ease.cinematic },
      }}
      transition={{ duration: 0.85, ease: MOTION.ease.cinematic }}
      className="film-grain fixed inset-0 z-50 flex min-h-[100svh] flex-col items-center justify-between overflow-y-auto overflow-x-hidden px-5 py-6 sm:px-8 sm:py-9"
      style={{
        background:
          'linear-gradient(160deg, #FFF9F5 0%, #FDF2EE 44%, #F8E8E8 100%)',
      }}
    >
      {/* Layered Romantic Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Warm champagne ambient halo behind the envelope */}
        <div
          className="absolute left-1/2 top-1/2 h-[420px] w-[420px] sm:h-[560px] sm:w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255,252,248,0.92) 0%, rgba(232,214,196,0.34) 45%, rgba(217,174,181,0.14) 75%, transparent 100%)',
          }}
        />
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#D9AEB5]/24 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#E8D6C4]/34 blur-3xl" />

        <BotanicalSprig className="absolute -left-4 -top-4 h-44 w-44 sm:h-60 sm:w-60 rotate-90 opacity-80" />
        <BotanicalSprig className="absolute -bottom-4 -right-4 h-44 w-44 sm:h-60 sm:w-60 -rotate-90 opacity-80" />

        <div className="hidden sm:block absolute inset-5 rounded-xl border border-[#E8D6C4]/60" />

        {PETALS.map((petal, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="animate-petal absolute top-0"
            style={{
              left: petal.left,
              width: petal.size,
              height: petal.size,
              ['--dur' as string]: petal.dur,
              ['--delay' as string]: petal.delay,
              ['--sway' as string]: petal.sway,
              ['--petal-opacity' as string]: petal.opacity,
            }}
          >
            <path
              d="M12 2 C17 4, 21 10, 17 17 C14 21, 8 22, 5 17 C2 12, 6 4, 12 2 Z"
              fill={petal.color}
            />
          </svg>
        ))}

        {MOTES.map((mote, i) => (
          <span
            key={i}
            className="animate-mote absolute rounded-full bg-[#E8D6C4] shadow-[0_0_8px_rgba(232,214,196,0.9)]"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              ['--dur' as string]: mote.dur,
              ['--delay' as string]: mote.delay,
            }}
          />
        ))}
      </div>

      {/* Top Anniversary Stationery Stamp */}
      {anniversaryConfig.anniversaryLabel ? (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.1 }}
          className="relative z-10 flex items-center gap-2.5 sm:gap-3 pt-1"
        >
          <span className="h-px w-5 sm:w-10 bg-[#D9AEB5]/70" />
          <span className="whitespace-nowrap text-[9px] sm:text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.32em] text-[#713D4C]/70">
            {anniversaryConfig.anniversaryLabel}
          </span>
          <span className="h-px w-5 sm:w-10 bg-[#D9AEB5]/70" />
        </motion.div>
      ) : (
        <div className="h-2" />
      )}

      {/* Main Centered Composition */}
      <div className="relative z-10 my-auto flex w-full max-w-xl flex-col items-center py-4 text-center">
        {/* Introductory Text & Main Heading — fades smoothly away as soon as OPENING begins so the rising flap & letter have a clean canvas */}
        <motion.div
          animate={
            isClosed
              ? { opacity: 1, y: 0 }
              : { opacity: 0, y: -18 }
          }
          transition={{ duration: 0.45, ease: MOTION.ease.cinematic }}
          className={`flex flex-col items-center overflow-hidden ${
            isOpened ? 'h-0' : ''
          }`}
        >
          {anniversaryConfig.opening.eyebrow && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.15 }}
              className="text-[11px] sm:text-xs uppercase tracking-[0.32em] text-[#713D4C]/80"
            >
              {anniversaryConfig.opening.eyebrow}
            </motion.p>
          )}

          {anniversaryConfig.opening.recipient && (
            <div className="mt-2.5 overflow-hidden px-2">
              <motion.h1
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.95, delay: 0.28, ease: MOTION.ease.cinematic }}
                className="font-serif text-[2.15rem] leading-[1.15] sm:text-5xl font-light italic tracking-wide text-[#572D3B]"
              >
                {anniversaryConfig.opening.recipient}
              </motion.h1>
            </div>
          )}

          {anniversaryConfig.opening.handwrittenAccent && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.45 }}
              className="mt-1.5 font-script text-xl sm:text-2xl text-[#713D4C]/75"
            >
              {anniversaryConfig.opening.handwrittenAccent}
            </motion.p>
          )}
        </motion.div>

        {/* ============================================================
            PHYSICAL LAYERED ENVELOPE + LETTER STAGE
            (Isolated 3D perspective strictly on the top flap hinge!)
            ============================================================ */}
        <div
          className={`relative flex flex-col items-center transition-[margin] duration-700 ease-out ${
            isOpened ? 'mt-44 sm:mt-52 mb-4' : 'mt-9 mb-9'
          }`}
        >
          <motion.div
            animate={
              isClosed
                ? { y: [0, -6, 0] }
                : { y: 0 }
            }
            transition={
              isClosed
                ? { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.4 }
            }
            whileHover={isClosed ? { y: -9 } : undefined}
            onClick={isClosed ? handleOpen : undefined}
            role={isClosed ? 'button' : undefined}
            tabIndex={isClosed ? 0 : -1}
            onKeyDown={(e) => {
              if (isClosed && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                handleOpen();
              }
            }}
            aria-label={isClosed ? 'Open your letter' : undefined}
            className={`group relative h-[190px] w-[300px] sm:h-[250px] sm:w-[400px] ${
              isClosed ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            {/* 1. ENVELOPE SHADOW */}
            <div className="pointer-events-none absolute inset-x-4 -bottom-6 h-10 rounded-full bg-[#572D3B]/18 blur-2xl transition-all duration-500 group-hover:inset-x-2 group-hover:bg-[#572D3B]/25" />

            {/* 2. ENVELOPE BACK PANEL (z-0) */}
            <div
              className="absolute inset-0 z-0 rounded-[6px] border border-[#E2CEBE] shadow-[0_24px_54px_-22px_rgba(87,45,59,0.34),0_4px_12px_rgba(87,45,59,0.08)]"
              style={{
                background:
                  'linear-gradient(180deg, #EBDCD1 0%, #F5EAE1 38%, #FAF3EC 100%)',
              }}
            />

            {/* 7. TOP CLOSING FLAP WITH DEDICATED TOP HINGE
                z-30 when CLOSED -> z-1 when OPENED (strictly behind the letter!) */}
            <div
              style={{
                perspective: '1100px',
                zIndex: flapBehind ? 1 : 30,
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-[58%]"
            >
              <motion.div
                initial={{ rotateX: 0 }}
                animate={{ rotateX: isFlapRotated ? -180 : 0 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: '50% 0%',
                  transformStyle: 'preserve-3d',
                }}
                className="relative h-full w-full"
              >
                {/* Outer front face of closed flap */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0"
                >
                  <svg
                    viewBox="0 0 400 145"
                    className="h-full w-full drop-shadow-[0_5px_9px_rgba(87,45,59,0.13)]"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="flapOuterGrad" x1="0.5" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor="#FFFDFB" />
                        <stop offset="100%" stopColor="#F5E8DE" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0 0 L 400 0 L 200 142 Z"
                      fill="url(#flapOuterGrad)"
                      stroke="#D9B7BE"
                      strokeOpacity="0.48"
                      strokeWidth="1"
                    />
                  </svg>
                </div>

                {/* Inner lined face of opened flap (base glued at hinge, tip pointing UP when rotated -180deg) */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateX(180deg)',
                  }}
                  className="absolute inset-0"
                >
                  <svg
                    viewBox="0 0 400 145"
                    className="h-full w-full"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="flapInnerGrad" x1="0.5" y1="1" x2="0.5" y2="0">
                        <stop offset="0%" stopColor="#EFE0D5" />
                        <stop offset="100%" stopColor="#E4D0C3" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0 145 L 400 145 L 200 3 Z"
                      fill="url(#flapInnerGrad)"
                      stroke="#D9B7BE"
                      strokeOpacity="0.38"
                      strokeWidth="1"
                    />
                  </svg>
                </div>
              </motion.div>
            </div>

            {/* 3. LETTER INSIDE THE ENVELOPE
                Completely hidden in CLOSED; slides vertically upward behind the z-20 front pocket in OPENING;
                settles unobstructed at z-40 above the open envelope in OPENED */}
            <motion.div
              initial={{ y: 14, rotate: 0, opacity: 0 }}
              animate={
                isOpened
                  ? { y: -210, rotate: 0, opacity: 1 }
                  : isLetterSliding
                    ? { y: -112, rotate: -1, opacity: 1 }
                    : { y: 14, rotate: 0, opacity: 0 }
              }
              transition={{
                duration: isOpened ? 0.85 : 0.88,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                zIndex: isOpened ? 40 : 10,
              }}
              className={`absolute left-1/2 -translate-x-1/2 top-3 transition-[width] duration-700 ease-out ${
                isOpened
                  ? 'w-[calc(100vw-2.25rem)] max-w-[480px]'
                  : 'w-[86%] pointer-events-none'
              }`}
            >
              <div
                className={`paper-surface relative rounded-[6px] border border-[#E8D6C4] text-left shadow-[0_24px_58px_-22px_rgba(87,45,59,0.34)] transition-all duration-700 ${
                  isOpened
                    ? 'p-6 sm:p-9 max-h-[62svh] overflow-y-auto'
                    : 'h-[164px] sm:h-[214px] p-5 overflow-hidden'
                }`}
              >
                {/* Thin inner border */}
                <div className="pointer-events-none absolute inset-2.5 sm:inset-3 rounded-[4px] border border-[#D9AEB5]/45" />

                <div className="relative z-10">
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#713D4C]/65">
                    December 26, 2026
                  </p>

                  <h2 className="mt-2 font-script text-2xl sm:text-3xl text-[#713D4C]">
                    {anniversaryConfig.opening.letterGreeting}
                  </h2>

                  {/* Letter message fades in smoothly after the letter settles */}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={
                      isOpened
                        ? { opacity: 1, y: 0 }
                        : { opacity: 0, y: 8 }
                    }
                    transition={{
                      duration: 0.7,
                      delay: isOpened ? 0.25 : 0,
                      ease: MOTION.ease.cinematic,
                    }}
                  >
                    <p className="mt-3.5 font-serif text-base sm:text-lg leading-relaxed text-[#572D3B]/90 italic">
                      {anniversaryConfig.opening.letterPreview}
                    </p>

                    <p className="mt-4 font-script text-xl sm:text-2xl text-[#713D4C]">
                      {anniversaryConfig.opening.letterClosing}
                    </p>

                    <div className="mt-6 flex justify-end">
                      <motion.button
                        type="button"
                        whileHover={{ y: -1.5 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEnterSite();
                        }}
                        className="group inline-flex items-center gap-2 rounded-full border border-[#E8D6C4]/40 bg-gradient-to-b from-[#7E4555] to-[#572D3B] px-6 py-2.5 text-[11px] uppercase tracking-[0.2em] text-[#FFF9F5] shadow-[0_10px_24px_-8px_rgba(87,45,59,0.55)] transition-all hover:shadow-[0_14px_30px_-6px_rgba(113,61,76,0.68)] cursor-pointer"
                      >
                        <span>{anniversaryConfig.opening.enterButtonLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </motion.button>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>

            {/* 4, 5, 6. SIDE FOLDS + OPAQUE FRONT POCKET + BOTTOM POCKET EDGE (z-20)
                Physically hides the lower portion of the letter while it slides upward */}
            <svg
              viewBox="0 0 400 250"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full rounded-[6px]"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="sideFoldL" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FBF3EC" />
                  <stop offset="100%" stopColor="#F2E4DA" />
                </linearGradient>
                <linearGradient id="sideFoldR" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FAF1E9" />
                  <stop offset="100%" stopColor="#EFE0D5" />
                </linearGradient>
                <linearGradient id="bottomPocketGrad" x1="0.5" y1="0" x2="0.5" y2="1">
                  <stop offset="0%" stopColor="#FFFBF7" />
                  <stop offset="100%" stopColor="#F6E9E0" />
                </linearGradient>
              </defs>

              {/* Left & Right triangular side folds meeting cleanly at envelope corners */}
              <path d="M 0 0 L 200 132 L 0 250 Z" fill="url(#sideFoldL)" />
              <path d="M 400 0 L 200 132 L 400 250 Z" fill="url(#sideFoldR)" />
              <line x1="0" y1="0" x2="200" y2="132" stroke="#D9B7BE" strokeOpacity="0.4" strokeWidth="1" />
              <line x1="400" y1="0" x2="200" y2="132" stroke="#D9B7BE" strokeOpacity="0.4" strokeWidth="1" />

              {/* Bottom triangular pocket */}
              <path d="M 0 250 L 200 116 L 400 250 Z" fill="url(#bottomPocketGrad)" />
              <polyline
                points="0,250 200,116 400,250"
                fill="none"
                stroke="#713D4C"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
            </svg>

            {/* Handwritten front address & postmark on pocket */}
            {anniversaryConfig.opening.envelopeNote && (
              <span className="pointer-events-none absolute bottom-3 left-4 sm:bottom-3.5 sm:left-5 z-20 font-script text-sm sm:text-lg text-[#713D4C]/65">
                {anniversaryConfig.opening.envelopeNote}
              </span>
            )}
            <span className="pointer-events-none absolute bottom-3 right-4 sm:bottom-3.5 sm:right-5 z-20 text-[8px] sm:text-[9px] uppercase tracking-[0.22em] text-[#713D4C]/40">
              DEC 26
            </span>

            {/* 8. BURGUNDY HEART WAX SEAL (z-35) */}
            <motion.div
              initial={{ scale: 1, opacity: 1, y: 0, rotate: 0 }}
              animate={
                isClosed
                  ? { scale: 1, opacity: 1, y: 0, rotate: 0 }
                  : { scale: 1.12, opacity: 0, y: -10, rotate: 10 }
              }
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              style={{ zIndex: 35 }}
              className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative flex h-13 w-13 sm:h-[58px] sm:w-[58px] items-center justify-center rounded-full bg-gradient-to-br from-[#8D4B5D] via-[#713D4C] to-[#4A2230] shadow-[0_8px_18px_rgba(87,45,59,0.42),inset_0_2px_3px_rgba(255,249,245,0.35),inset_0_-3px_6px_rgba(40,16,24,0.45)] ring-[3px] ring-[#713D4C]/30 transition-transform duration-300 group-hover:scale-108">
                <span
                  aria-hidden="true"
                  className="absolute inset-[5px] rounded-full border border-[#FFF9F5]/22"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/10 to-white/35 opacity-60 transition-opacity duration-300 group-hover:opacity-95"
                />
                <Heart className="relative z-10 h-5 w-5 fill-[#F8E8E8] text-[#F8E8E8]" />
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Opening Button — always visible in CLOSED, smoothly fades out during OPENING */}
        <motion.div
          animate={
            isClosed
              ? { opacity: 1, y: 0, height: 'auto' }
              : { opacity: 0, y: 12, height: 0 }
          }
          transition={{ duration: 0.45, ease: MOTION.ease.cinematic }}
          className="overflow-visible"
        >
          <motion.button
            type="button"
            disabled={!isClosed}
            onClick={handleOpen}
            whileHover={{ y: -2.5 }}
            whileTap={{ scale: 0.975 }}
            className="group inline-flex items-center gap-2.5 rounded-full border border-[#E8D6C4]/40 bg-gradient-to-b from-[#7E4555] via-[#713D4C] to-[#572D3B] px-8 py-3.5 text-xs sm:text-[13px] font-medium uppercase tracking-[0.22em] text-[#FFF9F5] shadow-[0_14px_32px_-10px_rgba(87,45,59,0.55),inset_0_1px_1px_rgba(255,249,245,0.28)] transition-all duration-300 hover:shadow-[0_18px_38px_-8px_rgba(113,61,76,0.68),0_0_24px_rgba(217,174,181,0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#713D4C] disabled:pointer-events-none cursor-pointer"
          >
            <span>{anniversaryConfig.opening.buttonLabel}</span>
            <Heart className="h-3.5 w-3.5 fill-[#F8E8E8] text-[#F8E8E8] transition-transform duration-300 group-hover:scale-115" />
          </motion.button>
        </motion.div>
      </div>

      {/* Subtle Bottom Editorial Caption */}
      {anniversaryConfig.opening.bottomCaption ? (
        <motion.div
          animate={{ opacity: isOpened ? 0 : 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 flex flex-col items-center gap-2 px-12 sm:px-4 pb-1 text-center"
        >
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#D9AEB5]/65" />
            <span className="text-[10px] text-[#713D4C]/55">♡</span>
            <span className="h-px w-6 bg-[#D9AEB5]/65" />
          </div>
          <p className="max-w-md font-serif text-sm sm:text-base italic text-[#713D4C]/75">
            {anniversaryConfig.opening.bottomCaption}
          </p>
        </motion.div>
      ) : (
        <div className="h-2" />
      )}
    </motion.div>
  );
}
