import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MaskedHeading, MOTION } from '../lib/motion';

export interface MemoryPhoto {
  id: string;
  src: string;
  caption: string;
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape' | 'square';
  original?: string;
}

interface MemoryGalleryProps {
  photos: MemoryPhoto[];
}

const ROTATIONS = [
  'sm:rotate-[-1.25deg]',
  'sm:rotate-[0.95deg]',
  'sm:rotate-[-0.65deg]',
  'sm:rotate-[1.35deg]',
  'sm:rotate-[0deg]',
  'sm:rotate-[-0.9deg]',
];

export function MemoryGallery({ photos }: MemoryGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(0);

  const closeLightbox = useCallback(() => setSelectedIndex(null), []);

  const showPrev = useCallback(() => {
    setDirection(-1);
    setSelectedIndex((prev) =>
      prev === null ? null : (prev - 1 + photos.length) % photos.length
    );
  }, [photos.length]);

  const showNext = useCallback(() => {
    setDirection(1);
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + 1) % photos.length
    );
  }, [photos.length]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -55 || info.velocity.x < -450) {
      showNext();
    } else if (info.offset.x > 55 || info.velocity.x > 450) {
      showPrev();
    }
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex, closeLightbox, showPrev, showNext]);

  const activePhoto = selectedIndex !== null ? photos[selectedIndex] : null;

  return (
    <section
      id="memories"
      className="relative bg-[#F9EAE8] py-24 sm:py-32 px-5 sm:px-8 border-t border-[#713B4B]/10"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Heading with Masked Reveal */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal }}
            className="text-xs uppercase tracking-[0.28em] text-[#713B4B]/75"
          >
            Our Scrapbook
          </motion.p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl md:text-6xl font-light text-[#492A35]">
            <MaskedHeading delay={0.08}>
              Little moments, forever memories.
            </MaskedHeading>
          </h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={MOTION.viewport}
            transition={{ duration: MOTION.duration.reveal, delay: 0.2 }}
            className="mt-4 text-sm text-[#49343A]/70"
          >
            Tap any photograph to step inside the memory.
          </motion.p>
        </div>

        {/* Editorial Asymmetrical Scrapbook Masonry */}
        <div className="columns-1 gap-6 space-y-7 sm:columns-2 lg:columns-3">
          {photos.map((photo, idx) => {
            const rotClass = ROTATIONS[idx % ROTATIONS.length];
            return (
              <motion.figure
                key={photo.id}
                initial={{ opacity: 0, y: 28, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  duration: MOTION.duration.image,
                  delay: (idx % 3) * 0.07,
                  ease: MOTION.ease.cinematic,
                }}
                onClick={() => {
                  setDirection(0);
                  setSelectedIndex(idx);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDirection(0);
                    setSelectedIndex(idx);
                  }
                }}
                aria-label={`View photograph: ${photo.caption}`}
                className={`polaroid-frame group break-inside-avoid rounded-sm p-3 pb-4 transition-all duration-500 ease-out hover:rotate-0 hover:-translate-y-2 hover:shadow-[0_26px_54px_-18px_rgba(73,42,53,0.3)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#713B4B] cursor-pointer ${rotClass}`}
              >
                <div className="relative overflow-hidden rounded-[2px] bg-[#FFF1E9]">
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    className="block w-full h-auto transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                  />
                  {/* Subtle vintage film frame corner index on hover */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-2.5 rounded-full bg-[#492A35]/65 px-2 py-0.5 text-[9px] tracking-[0.2em] text-[#FFF8F5] opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100"
                  >
                    #{String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <figcaption className="mt-3 flex items-center justify-between px-1">
                  <span className="font-script text-xl text-[#713B4B]/85 transition-colors duration-300 group-hover:text-[#492A35]">
                    {photo.caption}
                  </span>
                  <span className="text-[10px] tracking-[0.22em] text-[#49343A]/40">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </figcaption>
              </motion.figure>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Lightbox with Touch Swipe & Keyboard Navigation */}
      <AnimatePresence>
        {activePhoto && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={closeLightbox}
            role="dialog"
            aria-modal="true"
            aria-label="Photograph lightbox"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#241319]/94 backdrop-blur-md p-4 sm:p-8"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close lightbox"
              className="absolute right-4 top-4 sm:right-6 sm:top-6 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF8F5]/10 text-[#FFF8F5] backdrop-blur-sm transition-colors hover:bg-[#FFF8F5]/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Counter */}
            <div className="absolute left-5 top-6 z-20 text-xs uppercase tracking-[0.26em] text-[#FFF1E9]/75">
              {selectedIndex + 1} / {photos.length}
            </div>

            {/* Prev button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              aria-label="Previous photograph"
              className="absolute left-3 sm:left-6 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF8F5]/10 text-[#FFF8F5] backdrop-blur-sm transition-colors hover:bg-[#FFF8F5]/25 cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            {/* Next button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              aria-label="Next photograph"
              className="absolute right-3 sm:right-6 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF8F5]/10 text-[#FFF8F5] backdrop-blur-sm transition-colors hover:bg-[#FFF8F5]/25 cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            {/* Swipeable Image Frame */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activePhoto.id}
                custom={direction}
                initial={{
                  opacity: 0,
                  x: direction === 0 ? 0 : direction > 0 ? 50 : -50,
                  scale: 0.96,
                }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  x: direction === 0 ? 0 : direction > 0 ? -50 : 50,
                  scale: 0.96,
                }}
                transition={{ duration: 0.32, ease: MOTION.ease.cinematic }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragEnd={handleDragEnd}
                onClick={(e) => e.stopPropagation()}
                className="relative flex max-h-[88vh] max-w-[92vw] sm:max-w-4xl flex-col items-center touch-pan-y cursor-grab active:cursor-grabbing"
              >
                <div className="polaroid-frame rounded-sm p-2.5 sm:p-3.5 pb-4 sm:pb-5">
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.caption}
                    draggable={false}
                    className="max-h-[72vh] w-auto max-w-full rounded-[2px] object-contain select-none"
                  />
                  <p className="mt-3 text-center font-script text-2xl sm:text-3xl text-[#713B4B]">
                    {activePhoto.caption}
                  </p>
                </div>
                <span className="mt-3 text-[10px] uppercase tracking-[0.22em] text-[#FFF1E9]/45 sm:hidden">
                  Swipe left or right
                </span>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
