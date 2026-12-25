import { motion } from 'framer-motion';
import { MaskedHeading, MaskedImage, MOTION } from '../lib/motion';

export interface MilestoneItem {
  id: string;
  date: string;
  title: string;
  description: string;
  image?: string;
  video?: string;
  videoPoster?: string;
  caption: string;
}

interface StoryTimelineProps {
  milestones: MilestoneItem[];
}

export function StoryTimeline({ milestones }: StoryTimelineProps) {
  return (
    <section
      id="story"
      className="relative bg-[#FFF8F5] py-24 sm:py-32 px-5 sm:px-8 overflow-hidden"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Heading */}
        <div className="mx-auto mb-20 max-w-2xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal }}
            className="text-xs uppercase tracking-[0.28em] text-[#713B4B]/75"
          >
            Our Story
          </motion.p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl md:text-6xl font-light text-[#492A35]">
            <MaskedHeading delay={0.08}>
              Every love story has a beginning.
            </MaskedHeading>
          </h2>
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={MOTION.viewport}
            transition={{ duration: 0.75, delay: 0.2, ease: MOTION.ease.cinematic }}
            className="mx-auto mt-6 h-px w-16 bg-[#E8B9C4]"
          />
        </div>

        {/* Timeline container */}
        <div className="relative">
          {/* Vertical hairline spine */}
          <div
            aria-hidden="true"
            className="absolute left-4 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#E8B9C4] to-transparent md:left-1/2 md:-translate-x-px"
          />

          <div className="space-y-16 sm:space-y-24">
            {milestones.map((item, idx) => {
              const isEven = idx % 2 === 0;
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  className="relative grid grid-cols-1 gap-8 pl-12 md:grid-cols-2 md:gap-14 md:pl-0 items-center"
                >
                  {/* Timeline dot indicator */}
                  <div
                    aria-hidden="true"
                    className="absolute left-[11px] top-6 z-10 flex h-3 w-3 items-center justify-center rounded-full bg-[#FFF8F5] ring-2 ring-[#713B4B] md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#713B4B]" />
                  </div>

                  {/* Text column */}
                  <div
                    className={`${
                      isEven
                        ? 'md:pr-10 md:text-right'
                        : 'md:order-2 md:pl-10 md:text-left'
                    }`}
                  >
                    <span className="inline-block text-[11px] uppercase tracking-[0.26em] text-[#713B4B]/75">
                      {item.date}
                    </span>
                    <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-[#492A35]">
                      {item.title}
                    </h3>
                    <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#49343A]/80">
                      {item.description}
                    </p>
                  </div>

                  {/* Visual column */}
                  <div className={`${isEven ? 'md:pl-10' : 'md:order-1 md:pr-10'}`}>
                    <div
                      className={`polaroid-frame rounded-sm p-3 pb-5 transition-transform duration-500 hover:rotate-0 ${
                        isEven ? 'md:rotate-[1deg]' : 'md:-rotate-[1deg]'
                      }`}
                    >
                      {item.video ? (
                        <video
                          src={item.video}
                          poster={item.videoPoster}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full max-h-[420px] rounded-[2px] bg-[#492A35]/5 object-contain"
                        />
                      ) : item.image ? (
                        <MaskedImage delay={0.1}>
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-auto max-h-[460px] rounded-[2px] object-cover object-top transition-transform duration-700 hover:scale-[1.03]"
                          />
                        </MaskedImage>
                      ) : null}

                      <p className="mt-3.5 text-center font-script text-xl sm:text-2xl text-[#713B4B]/90">
                        {item.caption}
                      </p>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
