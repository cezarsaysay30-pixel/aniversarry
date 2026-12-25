import { motion } from 'framer-motion';
import { anniversaryConfig } from '../data/configuration';
import { useAnniversaryCounter } from '../hooks/useAnniversaryCounter';
import { MaskedHeading, MOTION } from '../lib/motion';

export function AnniversaryCounter() {
  const elapsed = useAnniversaryCounter(anniversaryConfig.anniversaryDate);

  const units = [
    { label: elapsed.years === 1 ? 'Year' : 'Years', value: elapsed.years },
    { label: elapsed.months === 1 ? 'Month' : 'Months', value: elapsed.months },
    { label: elapsed.days === 1 ? 'Day' : 'Days', value: elapsed.days },
    { label: 'Hours', value: elapsed.hours },
    { label: 'Minutes', value: elapsed.minutes },
    { label: 'Seconds', value: elapsed.seconds },
  ];

  return (
    <section
      id="counter"
      className="relative overflow-hidden bg-[#F8E8E8] py-24 sm:py-32 px-5 sm:px-8 border-t border-[#E8D6C4]/70"
    >
      <div className="mx-auto max-w-5xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION.viewport}
          transition={{ duration: MOTION.duration.reveal }}
          className="text-xs uppercase tracking-[0.28em] text-[#713D4C]/75"
        >
          Since December 26, 2025
        </motion.p>

        <h2 className="mt-3 font-serif text-4xl sm:text-5xl font-light text-[#572D3B]">
          <MaskedHeading delay={0.08}>
            {anniversaryConfig.counter.sectionTitle}
          </MaskedHeading>
        </h2>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: MOTION.duration.section, delay: 0.14, ease: MOTION.ease.cinematic }}
          className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 sm:gap-5"
        >
          {units.map((unit) => (
            <div
              key={unit.label}
              className="paper-surface flex flex-col items-center justify-center rounded-md border border-[#E8D6C4] px-4 py-7 shadow-[0_14px_32px_-22px_rgba(87,45,59,0.2)]"
            >
              <span className="font-serif text-4xl sm:text-5xl font-light tabular-nums text-[#713D4C] transition-opacity duration-200">
                {String(unit.value).padStart(2, '0')}
              </span>
              <span className="mt-2.5 text-[10px] uppercase tracking-[0.26em] text-[#49343A]/65">
                {unit.label}
              </span>
            </div>
          ))}
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, delay: 0.25 }}
          className="mt-12 font-serif text-xl sm:text-2xl italic text-[#713D4C]/90"
        >
          {anniversaryConfig.counter.footerMessage}
        </motion.p>
      </div>
    </section>
  );
}
