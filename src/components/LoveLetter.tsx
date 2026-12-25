import { motion } from 'framer-motion';
import { loveLetterContent } from '../data/loveLetter';
import { MaskedHeading, MOTION } from '../lib/motion';

export function LoveLetter() {
  return (
    <section
      id="letter"
      className="relative overflow-hidden bg-[#F9EAE8] py-24 sm:py-32 px-5 sm:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(255, 248, 245, 0.85) 0%, transparent 65%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-3xl">
        {/* Section Header */}
        <div className="mb-12 text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal }}
            className="text-xs uppercase tracking-[0.28em] text-[#713B4B]/75"
          >
            A Love Letter
          </motion.p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl font-light italic text-[#492A35]">
            <MaskedHeading delay={0.08}>
              {loveLetterContent.sectionTitle}
            </MaskedHeading>
          </h2>
        </div>

        {/* Warm Cream Keepsake Paper Sheet */}
        <motion.article
          initial={{ opacity: 0, y: 34, rotate: -0.4 }}
          whileInView={{ opacity: 1, y: 0, rotate: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: MOTION.duration.section, ease: MOTION.ease.cinematic }}
          className="paper-surface relative rounded-md border border-[#713B4B]/12 px-7 py-11 sm:px-14 sm:py-16 shadow-[0_28px_68px_-28px_rgba(73,42,53,0.24)]"
        >
          {/* Inner hairline border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 sm:inset-5 rounded-sm border border-[#E8B9C4]/45"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between border-b border-[#713B4B]/10 pb-5">
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.7, ease: MOTION.ease.cinematic }}
                className="font-script text-2xl sm:text-3xl text-[#713B4B]"
              >
                {loveLetterContent.salutation}
              </motion.span>
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#49343A]/55">
                {loveLetterContent.dateLabel}
              </span>
            </div>

            <div className="mt-8 space-y-6 font-serif text-lg sm:text-[1.28rem] leading-[1.9] text-[#49343A]/90">
              {loveLetterContent.paragraphs.map((paragraph, idx) => (
                <motion.p
                  key={idx}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{
                    duration: 0.78,
                    delay: idx * 0.1,
                    ease: MOTION.ease.cinematic,
                  }}
                >
                  {paragraph}
                </motion.p>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.45 }}
              transition={{ duration: 0.85, delay: 0.15, ease: MOTION.ease.cinematic }}
              className="mt-12 pt-6 border-t border-[#713B4B]/10 text-right"
            >
              <p className="font-serif italic text-base text-[#49343A]/75">
                {loveLetterContent.closing}
              </p>
              <motion.p
                initial={{ opacity: 0, x: 10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.85, delay: 0.28, ease: MOTION.ease.cinematic }}
                className="mt-1 font-script text-3xl sm:text-4xl text-[#713B4B]"
              >
                {loveLetterContent.signature}
              </motion.p>
            </motion.div>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
