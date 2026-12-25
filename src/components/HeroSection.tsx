import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { anniversaryConfig } from '../data/configuration';
import { MOTION } from '../lib/motion';

interface HeroSectionProps {
  imageSrc: string;
  imageAlt: string;
  objectPosition?: string;
}

export function HeroSection({
  imageSrc,
  imageAlt,
  objectPosition = 'center 42%',
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Subtle parallax depth & graceful fade-out as user scrolls into Our Story
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);

  const scrollToNext = () => {
    const next = document.getElementById('story');
    if (next) next.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      className="film-grain relative flex min-h-[100svh] w-full flex-col items-center justify-between overflow-hidden bg-[#492A35]"
    >
      {/* 1. Background image: gentle focus-to-sharp entrance + slow Ken Burns + scroll parallax */}
      <motion.div
        style={{ y: imageY }}
        initial={{ opacity: 0, scale: 1.07, filter: 'blur(6px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        transition={{ duration: MOTION.duration.cinematic, ease: MOTION.ease.cinematic }}
        className="absolute inset-0 overflow-hidden"
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          style={{ objectPosition }}
          className="animate-ken-burns h-full w-full object-cover"
        />
        {/* Soft cinematic vignette & upper-sky scrim so faces remain 100% clear and unobstructed */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 62%, transparent 32%, rgba(46,25,32,0.44) 100%), linear-gradient(180deg, rgba(64,34,44,0.68) 0%, rgba(73,42,53,0.42) 34%, rgba(73,42,53,0.12) 60%, rgba(52,27,36,0.62) 100%)',
          }}
        />
      </motion.div>

      {/* 2. Choreographed Editorial Typography positioned gracefully in the upper sky */}
      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-28 sm:pt-32 text-center"
      >
        {/* Decorative date rules */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.35, ease: MOTION.ease.cinematic }}
          className="mb-4 inline-flex items-center gap-3"
        >
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.45, ease: MOTION.ease.cinematic }}
            className="h-px w-8 origin-right bg-[#F4DDE2]/75"
          />
          <span className="text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#FFF1E9]/90">
            {anniversaryConfig.hero.label}
          </span>
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.45, ease: MOTION.ease.cinematic }}
            className="h-px w-8 origin-left bg-[#F4DDE2]/75"
          />
        </motion.div>

        {/* Masked Main Title */}
        <div className="overflow-hidden pb-2">
          <motion.h1
            initial={{ y: '105%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 1.1, delay: 0.52, ease: MOTION.ease.cinematic }}
            className="font-serif text-[2.75rem] leading-[1.06] sm:text-7xl md:text-8xl font-light tracking-tight text-[#FFF8F5] drop-shadow-[0_6px_28px_rgba(73,42,53,0.4)]"
          >
            {anniversaryConfig.hero.title}
          </motion.h1>
        </div>

        {/* Supporting Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.82, ease: MOTION.ease.cinematic }}
          className="mt-4 max-w-xl font-serif text-lg sm:text-2xl font-light italic text-[#FFF1E9]/92 leading-relaxed drop-shadow-[0_2px_12px_rgba(46,25,32,0.35)]"
        >
          {anniversaryConfig.hero.subtitle}
        </motion.p>
      </motion.div>

      {/* Scroll Indicator — pinned cleanly at bottom */}
      <motion.button
        type="button"
        onClick={scrollToNext}
        aria-label="Scroll to our story"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.25, duration: 0.8, ease: MOTION.ease.cinematic }}
        className="relative z-10 mb-8 flex flex-col items-center gap-2 text-[#FFF1E9]/85 hover:text-[#FFF8F5] transition-colors cursor-pointer"
      >
        <span className="text-[10px] uppercase tracking-[0.28em]">Scroll</span>
        <motion.span
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </motion.button>
    </section>
  );
}
