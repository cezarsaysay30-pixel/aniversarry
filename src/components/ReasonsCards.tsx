import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, MailOpen } from 'lucide-react';
import { reasonsData } from '../data/reasons';
import { MaskedHeading, MOTION } from '../lib/motion';

export function ReasonsCards() {
  const [openedIds, setOpenedIds] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setOpenedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openAll = () => {
    const all: Record<string, boolean> = {};
    reasonsData.forEach((r) => {
      all[r.id] = true;
    });
    setOpenedIds(all);
  };

  const openedCount = Object.values(openedIds).filter(Boolean).length;

  return (
    <section
      id="reasons"
      className="relative bg-[#FFF8F5] py-24 sm:py-32 px-5 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal }}
            className="text-xs uppercase tracking-[0.28em] text-[#713B4B]/75"
          >
            Little Notes For You
          </motion.p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl font-light text-[#492A35]">
            <MaskedHeading delay={0.08}>
              Reasons why you&apos;re my favorite person.
            </MaskedHeading>
          </h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal, delay: 0.2 }}
            className="mt-4 text-sm text-[#49343A]/70"
          >
            Tap any sealed note to unfold it.
          </motion.p>

          {openedCount < reasonsData.length && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={openAll}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#713B4B]/20 bg-[#FFF1E9] px-5 py-2 text-[11px] uppercase tracking-[0.2em] text-[#713B4B] transition-colors hover:bg-[#F4DDE2]/60 cursor-pointer"
            >
              <MailOpen className="h-3.5 w-3.5" />
              <span>Open all notes</span>
            </motion.button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reasonsData.map((item, idx) => {
            const isOpen = !!openedIds[item.id];
            return (
              <motion.button
                key={item.id}
                type="button"
                layout
                onClick={() => toggleCard(item.id)}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{
                  duration: MOTION.duration.reveal,
                  delay: (idx % 3) * 0.08,
                  ease: MOTION.ease.cinematic,
                }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.985 }}
                aria-expanded={isOpen}
                className={`group relative min-h-[204px] w-full overflow-hidden rounded-lg border text-left transition-shadow duration-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#713B4B] cursor-pointer [perspective:900px] ${
                  isOpen
                    ? 'paper-surface border-[#713B4B]/25 shadow-[0_22px_44px_-22px_rgba(73,42,53,0.26)]'
                    : 'border-[#713B4B]/12 bg-[#FFF1E9] shadow-[0_10px_28px_-18px_rgba(73,42,53,0.18)] hover:border-[#713B4B]/25'
                }`}
              >
                <AnimatePresence mode="wait">
                  {!isOpen ? (
                    <motion.div
                      key="sealed"
                      initial={{ opacity: 0, rotateX: -12 }}
                      animate={{ opacity: 1, rotateX: 0 }}
                      exit={{ opacity: 0, rotateX: 20, scale: 0.96 }}
                      transition={{ duration: 0.28, ease: MOTION.ease.cinematic }}
                      className="relative flex h-full min-h-[204px] flex-col items-center justify-center p-6 text-center"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 300 180"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
                        preserveAspectRatio="none"
                      >
                        <polyline
                          points="0,0 150,96 300,0"
                          fill="none"
                          stroke="#713B4B"
                          strokeOpacity="0.16"
                          strokeWidth="1"
                        />
                      </svg>

                      <span className="text-[11px] uppercase tracking-[0.25em] text-[#713B4B]/60 mb-3">
                        Note {item.number}
                      </span>

                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#87475A] to-[#492A35] text-[#FFF8F5] shadow-[0_6px_14px_rgba(113,59,75,0.32)] transition-transform duration-300 group-hover:scale-110">
                        <Heart className="h-4 w-4 fill-[#F4DDE2] text-[#F4DDE2]" />
                      </div>

                      <span className="mt-4 font-serif italic text-base text-[#492A35]/80">
                        {item.label}
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="opened"
                      initial={{ opacity: 0, rotateX: -22, y: 8 }}
                      animate={{ opacity: 1, rotateX: 0, y: 0 }}
                      exit={{ opacity: 0, rotateX: 14, y: -6 }}
                      transition={{ duration: 0.42, ease: MOTION.ease.cinematic }}
                      style={{ transformOrigin: 'top center' }}
                      className="relative flex h-full min-h-[204px] flex-col justify-between p-6"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.24em] text-[#713B4B]/65">
                          Reason {item.number}
                        </span>
                        <Heart className="h-3.5 w-3.5 fill-[#E8B9C4] text-[#713B4B]" />
                      </div>

                      <p className="my-4 font-serif text-lg leading-relaxed text-[#492A35] italic">
                        {item.message}
                      </p>

                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#49343A]/45">
                        Tap to fold back
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
