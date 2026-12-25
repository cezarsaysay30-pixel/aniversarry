import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * Consistent editorial motion timing & easing tokens.
 * Microinteractions: 150–250ms
 * Small reveals: 400–600ms
 * Image transitions: 700–1000ms
 * Section transitions: 700–1200ms
 * Major cinematic sequences: 1200–1800ms
 */
export const MOTION = {
  ease: {
    cinematic: [0.22, 1, 0.36, 1] as const,
    silk: [0.16, 1, 0.3, 1] as const,
    soft: [0.4, 0, 0.2, 1] as const,
  },
  duration: {
    micro: 0.2,
    reveal: 0.55,
    image: 0.85,
    section: 1.0,
    cinematic: 1.45,
  },
  viewport: {
    once: true,
    amount: 0.22 as const,
  },
};

/**
 * Masked bottom-up editorial typography reveal.
 */
export function MaskedHeading({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={`block overflow-hidden pb-1 ${className}`}>
      <motion.span
        className="block"
        initial={{ y: '105%', opacity: 0.001 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{
          duration: MOTION.duration.section,
          delay,
          ease: MOTION.ease.cinematic,
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Elegant image reveal with subtle clip-path curtain + soft focus-to-sharp settle.
 */
export function MaskedImage({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={`overflow-hidden ${className}`}
      initial={{
        clipPath: 'inset(8% 0% 0% 0% round 4px)',
        opacity: 0,
        scale: 1.04,
      }}
      whileInView={{
        clipPath: 'inset(0% 0% 0% 0% round 4px)',
        opacity: 1,
        scale: 1,
      }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{
        duration: MOTION.duration.image,
        delay,
        ease: MOTION.ease.cinematic,
      }}
    >
      {children}
    </motion.div>
  );
}
