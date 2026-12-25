import { motion } from 'framer-motion';
import { anniversaryConfig } from '../data/configuration';
import { useAnniversaryCounter } from '../hooks/useAnniversaryCounter';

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
      className="relative overflow-hidden bg-[#F9EAE8] py-24 sm:py-32 px-5 sm:px-8 border-t border-[#713B4B]/10"
    >
      <div className="mx-auto max-w-5xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-xs uppercase tracking-[0.28em] text-[#713B4B]/75">
            Since December 26, 2025
          </p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl font-light text-[#492A35]">
            {anniversaryConfig.counter.sectionTitle}
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, delay: 0.12 }}
          className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 sm:gap-5"
        >
          {units.map((unit) => (
            <div
              key={unit.label}
              className="paper-surface flex flex-col items-center justify-center rounded-lg border border-[#713B4B]/12 px-4 py-7 shadow-[0_14px_32px_-22px_rgba(73,42,53,0.2)]"
            >
              <span className="font-serif text-4xl sm:text-5xl font-light tabular-nums text-[#713B4B]">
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
          className="mt-12 font-serif text-xl sm:text-2xl italic text-[#713B4B]/90"
        >
          {anniversaryConfig.counter.footerMessage}
        </motion.p>
      </div>
    </section>
  );
}
