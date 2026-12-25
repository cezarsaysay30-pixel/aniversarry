import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Heart } from 'lucide-react';
import { anniversaryConfig } from '../data/configuration';
import { MaskedHeading, MOTION } from '../lib/motion';

interface FinalSurpriseProps {
  imageSrc: string;
  imageAlt: string;
  objectPosition?: string;
}

export function FinalSurprise({
  imageSrc,
  imageAlt,
  objectPosition = 'center 35%',
}: FinalSurpriseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end end'],
  });

  const bgScale = useTransform(scrollYProgress, [0, 1], [1.12, 1.02]);

  return (
    <section
      id="forever"
      ref={sectionRef}
      className="film-grain relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#492A35] px-6 py-28 text-center text-[#FFF8F5]"
    >
      {/* Fullscreen background photograph with scroll-linked slow reveal & vignette */}
      <motion.div
        style={{ scale: bgScale }}
        className="absolute inset-0 overflow-hidden"
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          loading="lazy"
          style={{ objectPosition }}
          className="animate-ken-burns h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(73,42,53,0.42) 0%, rgba(36,19,25,0.86) 100%), linear-gradient(180deg, rgba(73,42,53,0.72) 0%, rgba(73,42,53,0.52) 45%, rgba(36,19,25,0.92) 100%)',
          }}
        />
      </motion.div>

      {/* Movie-ending emotional climax */}
      <div className="relative z-10 mx-auto max-w-3xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.9, ease: MOTION.ease.cinematic }}
          className="mb-8 inline-flex items-center justify-center"
        >
          <motion.span
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-[#F4DDE2]/35 bg-[#713B4B]/55 backdrop-blur-sm shadow-[0_0_32px_rgba(232,185,196,0.28)]"
          >
            <Heart className="h-5 w-5 fill-[#F4DDE2] text-[#F4DDE2]" />
          </motion.span>
        </motion.div>

        <h2 className="font-serif text-4xl sm:text-6xl md:text-7xl font-light italic text-[#FFF8F5]">
          <MaskedHeading delay={0.1}>
            {anniversaryConfig.finalSurprise.heading}
          </MaskedHeading>
        </h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.05, delay: 0.28, ease: MOTION.ease.cinematic }}
          className="mt-7 font-serif text-xl sm:text-2xl md:text-3xl font-light leading-relaxed text-[#FFF1E9]/95"
        >
          {anniversaryConfig.finalSurprise.message}
        </motion.p>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.9, delay: 0.48, ease: MOTION.ease.cinematic }}
          className="mx-auto my-9 h-px w-24 bg-[#E8B9C4]/65"
        />

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.9, delay: 0.56, ease: MOTION.ease.cinematic }}
          className="text-xs sm:text-sm uppercase tracking-[0.28em] text-[#F4DDE2]"
        >
          {anniversaryConfig.finalSurprise.anniversaryLine}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.9, delay: 0.72, ease: MOTION.ease.cinematic }}
          className="mt-4 mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-[#FFF1E9]/85"
        >
          {anniversaryConfig.finalSurprise.closingLine}
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.0, delay: 0.92, ease: MOTION.ease.cinematic }}
          className="mt-9 font-script text-3xl sm:text-4xl text-[#F4DDE2]"
        >
          {anniversaryConfig.finalSurprise.signature}
        </motion.p>
      </div>
    </section>
  );
}
